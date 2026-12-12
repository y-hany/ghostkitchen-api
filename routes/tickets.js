// routes/tickets.js
//
// GET   /api/tickets              — attendee's own tickets (what tickets.html displays)
// POST  /api/tickets              — attendee reserves seats at an event
// PATCH /api/tickets/:id/checkin  — chef toggles door check-in for a ticket
'use strict';
const router = require('express').Router();
const pool   = require('../db/pool');
const { verifyToken, requireRole } = require('../middleware/auth');
const { validateUUID, sanitizeText } = require('../middleware/validate');

// ── GET /api/tickets ──────────────────────────────────────────────────────────
// Returns everything tickets.html needs in one query:
//   ref_no, event title, starts_at, kitchen name + address,
//   quantity, unit_price, total_price, dietary_notes, checked_in
router.get('/', verifyToken, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         t.id,
         t.ref_no,
         t.quantity,
         t.unit_price,
         t.total_price,
         t.dietary_notes,
         t.checked_in,
         t.created_at,
         e.id          AS event_id,
         e.title       AS event_title,
         e.starts_at,
         k.name        AS kitchen_name,
         k.address     AS kitchen_address,
         s.start_time,
         s.end_time,
         u.name        AS chef_name
       FROM tickets  t
       JOIN events   e ON e.id  = t.event_id
       JOIN bookings b ON b.id  = e.booking_id
       JOIN slots    s ON s.id  = b.slot_id
       JOIN kitchens k ON k.id  = s.kitchen_id
       JOIN users    u ON u.id  = b.chef_id
       WHERE t.attendee_id = $1
       ORDER BY t.created_at DESC`,
      [req.user.id]
    );
    return res.json({ tickets: rows });
  } catch (err) {
    console.error('GET /api/tickets:', err.message);
    return res.status(500).json({ error: 'Could not fetch your tickets.' });
  }
});

// ── POST /api/tickets ─────────────────────────────────────────────────────────
// The DB trigger (trg_tickets_before_write) handles:
//   - setting unit_price from events.ticket_price
//   - capacity check (raises exception if sold out)
router.post('/', verifyToken, requireRole('attendee', 'chef', 'host'), validateUUID('event_id'), async (req, res) => {
  const { event_id, quantity, dietary_notes } = req.body;

  // Validate before taking a pool client so invalid requests never hold a
  // connection during busy traffic.
  const errors = [];
  if (!event_id) errors.push('event_id is required.');
  const qty = parseInt(quantity, 10);
  if (isNaN(qty) || qty < 1 || qty > 10)
    errors.push('quantity must be between 1 and 10 seats per booking.');
  if (errors.length) return res.status(400).json({ error: errors.join(' ') });

  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');

    // Event must exist, be verified, non-private, and its booking must be approved (FOR UPDATE lock)
    const { rows: evRows } = await client.query(
      `SELECT e.id, e.capacity, e.ticket_price, e.starts_at, e.verification_status, e.is_private,
              b.status AS booking_status, b.chef_id
       FROM events e
       JOIN bookings b ON b.id = e.booking_id
       WHERE e.id = $1
       FOR UPDATE`,
      [event_id]
    );
    if (!evRows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Event not found.' });
    }
    const ev = evRows[0];
    if (ev.is_private) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'This is a private dinner and is not open for public ticket reservations.' });
    }
    if (ev.verification_status !== 'verified') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'This supper club has not been approved by platform administration.' });
    }
    if (ev.booking_status !== 'approved') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'That event is not yet live (booking not approved).' });
    }
    if (ev.starts_at && new Date(ev.starts_at) <= new Date()) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Cannot purchase tickets for an event that has already passed.' });
    }
    if (ev.chef_id === req.user.id) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Chefs cannot purchase tickets to their own hosted supper clubs.' });
    }

    const cleanNotes = dietary_notes ? sanitizeText(String(dietary_notes), 300) : null;

    // Insert — the DB trigger fills unit_price and enforces capacity
    const { rows } = await client.query(
      `INSERT INTO tickets (event_id, attendee_id, quantity, dietary_notes)
       VALUES ($1, $2, $3, $4)
       RETURNING id, ref_no, event_id, attendee_id, quantity, unit_price, total_price, dietary_notes, created_at`,
      [event_id, req.user.id, qty, cleanNotes]
    );

    await client.query('COMMIT');
    return res.status(201).json({ ticket: rows[0] });

  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    // Surface the DB trigger's "Not enough seats left" message
    if (err.message && err.message.includes('Not enough seats'))
      return res.status(409).json({ error: 'Not enough seats left for this event.' });
    console.error('POST /api/tickets:', err.message);
    return res.status(500).json({ error: 'Could not reserve tickets.' });
  } finally {
    if (client) client.release();
  }
});

// ── PATCH /api/tickets/:id/checkin ───────────────────────────────────────────
router.patch('/:id/checkin', verifyToken, validateUUID(), async (req, res) => {
  try {
    const { rows: tRows } = await pool.query(
      `SELECT t.id, t.checked_in, b.chef_id
       FROM tickets t
       JOIN events e ON e.id = t.event_id
       JOIN bookings b ON b.id = e.booking_id
       WHERE t.id = $1`,
      [req.params.id]
    );
    if (!tRows.length) return res.status(404).json({ error: 'Ticket pass not found.' });
    if (tRows[0].chef_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only the hosting chef can check in guests.' });
    }

    const nextState = !tRows[0].checked_in;
    const { rows } = await pool.query(
      `UPDATE tickets
       SET checked_in = $1, checked_in_at = CASE WHEN $1 = true THEN NOW() ELSE NULL END
       WHERE id = $2
       RETURNING *`,
      [nextState, req.params.id]
    );
    return res.json({ ticket: rows[0] });
  } catch (err) {
    console.error('PATCH /api/tickets/:id/checkin:', err.message);
    return res.status(500).json({ error: 'Could not update door check-in.' });
  }
});

module.exports = router;
