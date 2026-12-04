// routes/private-requests.js
//
// GET    /api/private-requests             — host sees own; chef sees open + own accepted; admin sees all (diners blocked)
// POST   /api/private-requests             — host requests a private chef for home or private kitchen dinner
// PATCH  /api/private-requests/:id/accept  — chef accepts a private dinner request
// PATCH  /api/private-requests/:id/complete — host or chef marks private dinner completed
// DELETE /api/private-requests/:id         — host cancels a pending request
'use strict';
const router = require('express').Router();
const pool   = require('../db/pool');
const { verifyToken, requireRole } = require('../middleware/auth');
const { validateUUID, sanitizeText } = require('../middleware/validate');

// ── GET /api/private-requests ─────────────────────────────────────────────────
router.get('/', verifyToken, async (req, res) => {
  try {
    let sql, params;

    if (req.user.role === 'host') {
      sql = `
        SELECT r.*,
               k.name AS kitchen_name, k.is_private AS kitchen_is_private,
               CASE WHEN r.kitchen_id IS NULL THEN 'private_home'
                    WHEN k.is_private THEN 'private_kitchen'
                    ELSE 'commercial_kitchen' END AS venue_type,
               CASE WHEN r.kitchen_id IS NULL OR k.is_private THEN true ELSE false END AS is_private_dinner,
               c.name AS chef_name, c.email AS chef_email
        FROM home_chef_requests r
        LEFT JOIN kitchens k ON k.id = r.kitchen_id
        LEFT JOIN users    c ON c.id = r.chef_id
        WHERE r.diner_id = $1
        ORDER BY r.created_at DESC`;
      params = [req.user.id];

    } else if (req.user.role === 'chef') {
      sql = `
        SELECT r.id, r.request_no, r.diner_id, r.chef_id, r.kitchen_id,
               r.event_date, r.guest_count, r.district,
               CASE WHEN r.chef_id = $1 THEN r.address ELSE 'Shared upon acceptance' END AS address,
               r.cuisine_preference, r.dietary_notes, r.budget_offer,
               r.status, r.ingredients_list, r.prep_instructions, r.chef_notes,
               r.responded_at, r.created_at, r.updated_at,
               h.name AS host_name, h.role AS diner_role,
               CASE WHEN r.chef_id = $1 THEN h.email ELSE NULL END AS host_email,
               k.name AS kitchen_name, k.is_private AS kitchen_is_private,
               CASE WHEN r.kitchen_id IS NULL THEN 'private_home'
                    WHEN k.is_private THEN 'private_kitchen'
                    ELSE 'commercial_kitchen' END AS venue_type,
               CASE WHEN r.kitchen_id IS NULL OR k.is_private THEN true ELSE false END AS is_private_dinner
        FROM home_chef_requests r
        JOIN users h ON h.id = r.diner_id
        LEFT JOIN kitchens k ON k.id = r.kitchen_id
        WHERE (r.status = 'pending' AND r.chef_id IS NULL)
           OR r.chef_id = $1
        ORDER BY (r.status = 'pending') DESC, r.event_date ASC`;
      params = [req.user.id];

    } else if (req.user.role === 'admin') {
      sql = `
        SELECT r.*,
               h.name AS host_name, h.email AS host_email, h.role AS diner_role,
               c.name AS chef_name,
               k.name AS kitchen_name, k.is_private AS kitchen_is_private,
               CASE WHEN r.kitchen_id IS NULL THEN 'private_home'
                    WHEN k.is_private THEN 'private_kitchen'
                    ELSE 'commercial_kitchen' END AS venue_type,
               CASE WHEN r.kitchen_id IS NULL OR k.is_private THEN true ELSE false END AS is_private_dinner
        FROM home_chef_requests r
        JOIN users h ON h.id = r.diner_id
        LEFT JOIN users c ON c.id = r.chef_id
        LEFT JOIN kitchens k ON k.id = r.kitchen_id
        ORDER BY r.created_at DESC`;
      params = [];

    } else {
      return res.status(403).json({ error: 'Private dinner requests are restricted to Hosts and Chefs.' });
    }

    const { rows } = await pool.query(sql, params);
    return res.json({ requests: rows });
  } catch (err) {
    console.error('GET /api/private-requests:', err.message);
    return res.status(500).json({ error: 'Could not fetch private chef requests.' });
  }
});

// ── POST /api/private-requests ────────────────────────────────────────────────
router.post('/', verifyToken, requireRole('host'), validateUUID('kitchen_id'), async (req, res) => {
  try {
    const {
      kitchen_id,
      event_date,
      guest_count,
      district,
      address,
      cuisine_preference,
      dietary_notes,
      budget_offer
    } = req.body;

    let resolvedAddress  = address ? sanitizeText(String(address), 250) : '';
    let resolvedDistrict = district ? sanitizeText(String(district), 80) : '';
    let validKitchenId   = null;

    if (kitchen_id) {
      const { rows: kRows } = await pool.query(
        'SELECT id, name, address, verification_status FROM kitchens WHERE id = $1 AND host_id = $2',
        [kitchen_id, req.user.id]
      );
      if (!kRows.length) {
        return res.status(403).json({ error: 'Selected kitchen not found or does not belong to you.' });
      }
      if (kRows[0].verification_status !== 'verified') {
        return res.status(409).json({ error: 'This kitchen must be approved by an admin before requesting a private chef.' });
      }
      validKitchenId = kRows[0].id;
      if (!resolvedAddress) resolvedAddress = kRows[0].address;
      if (!resolvedDistrict) {
        const parts = String(kRows[0].address).split(',');
        resolvedDistrict = sanitizeText(parts.length > 1 ? parts[parts.length - 1] : 'Cairo', 80);
      }
    }

    const errors = [];
    if (!event_date) errors.push('event_date is required.');
    const dt = new Date(event_date);
    if (event_date && (isNaN(dt.getTime()) || dt <= new Date())) {
      errors.push('event_date must be a valid future date and time.');
    }
    const guests = parseInt(guest_count, 10);
    if (isNaN(guests) || guests < 1 || guests > 100) {
      errors.push('guest_count must be between 1 and 100.');
    }
    if (!resolvedDistrict || resolvedDistrict.length < 2) {
      errors.push('district is required.');
    }
    if (!resolvedAddress || resolvedAddress.length < 6) {
      errors.push('Full home or private venue address is required (min 6 chars).');
    }
    const cleanCuisine = sanitizeText(String(cuisine_preference || ''), 200);
    if (!cleanCuisine || cleanCuisine.length < 3) {
      errors.push('cuisine_preference is required (min 3 chars).');
    }

    let budget = null;
    if (budget_offer !== undefined && budget_offer !== null && budget_offer !== '') {
      budget = parseFloat(budget_offer);
      if (isNaN(budget) || budget < 200 || budget > 250000) {
        errors.push('budget_offer must be between 200 and 250,000 EGP.');
      }
    }

    if (errors.length) {
      return res.status(400).json({ error: errors.join(' ') });
    }

    const cleanDietary = dietary_notes ? sanitizeText(String(dietary_notes), 500) : null;

    const { rows } = await pool.query(
      `INSERT INTO home_chef_requests
         (diner_id, kitchen_id, event_date, guest_count, district, address, cuisine_preference, dietary_notes, budget_offer, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending')
       RETURNING *`,
      [req.user.id, validKitchenId, dt.toISOString(), guests, resolvedDistrict, resolvedAddress, cleanCuisine, cleanDietary, budget]
    );

    return res.status(201).json({ request: rows[0] });
  } catch (err) {
    console.error('POST /api/private-requests:', err.message);
    return res.status(500).json({ error: 'Could not submit private chef request.' });
  }
});

// ── PATCH /api/private-requests/:id/accept ────────────────────────────────────
router.patch('/:id/accept', verifyToken, requireRole('chef'), validateUUID(), async (req, res) => {
  try {
    const chefNotes        = req.body.chef_notes ? sanitizeText(String(req.body.chef_notes), 500) : null;
    const ingredientsList  = req.body.ingredients_list ? sanitizeText(String(req.body.ingredients_list), 1000) : null;
    const prepInstructions = req.body.prep_instructions ? sanitizeText(String(req.body.prep_instructions), 1000) : null;

    const { rows } = await pool.query(
      `UPDATE home_chef_requests
       SET chef_id = $2,
           status = 'accepted',
           chef_notes = COALESCE($3, chef_notes),
           ingredients_list = COALESCE($4, ingredients_list),
           prep_instructions = COALESCE($5, prep_instructions),
           responded_at = NOW()
       WHERE id = $1 AND status = 'pending' AND chef_id IS NULL
       RETURNING *`,
      [req.params.id, req.user.id, chefNotes, ingredientsList, prepInstructions]
    );

    if (!rows.length) {
      return res.status(409).json({ error: 'Request not found or already accepted by another chef.' });
    }
    return res.json({ request: rows[0] });
  } catch (err) {
    console.error('PATCH /api/private-requests/:id/accept:', err.message);
    return res.status(500).json({ error: 'Could not accept private chef request.' });
  }
});

// ── PATCH /api/private-requests/:id/complete ──────────────────────────────────
router.patch('/:id/complete', verifyToken, validateUUID(), async (req, res) => {
  try {
    const { rows: existing } = await pool.query(
      'SELECT id, diner_id, chef_id, status FROM home_chef_requests WHERE id = $1',
      [req.params.id]
    );
    if (!existing.length) return res.status(404).json({ error: 'Private request not found.' });

    const r = existing[0];
    if (r.diner_id !== req.user.id && r.chef_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied.' });
    }
    if (r.status !== 'accepted' && r.status !== 'ingredients_sent') {
      return res.status(400).json({ error: 'Only accepted private dinners can be marked completed.' });
    }

    const { rows } = await pool.query(
      `UPDATE home_chef_requests SET status = 'completed' WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    return res.json({ request: rows[0] });
  } catch (err) {
    console.error('PATCH /api/private-requests/:id/complete:', err.message);
    return res.status(500).json({ error: 'Could not complete private request.' });
  }
});

// ── DELETE /api/private-requests/:id ──────────────────────────────────────────
router.delete('/:id', verifyToken, requireRole('host'), validateUUID(), async (req, res) => {
  try {
    const { rows } = await pool.query(
      `DELETE FROM home_chef_requests
       WHERE id = $1 AND diner_id = $2 AND status = 'pending'
       RETURNING id`,
      [req.params.id, req.user.id]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Pending request not found or cannot be cancelled.' });
    }
    return res.json({ deleted: true });
  } catch (err) {
    console.error('DELETE /api/private-requests/:id:', err.message);
    return res.status(500).json({ error: 'Could not cancel request.' });
  }
});

module.exports = router;
