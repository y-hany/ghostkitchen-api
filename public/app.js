(function(){
'use strict';

var API = (window.location.origin && window.location.origin !== 'null' && window.location.protocol.indexOf('http') === 0) ? window.location.origin + '/api' : 'http://localhost:3000/api';
var K = 'gk_state_v4';

var DEMO_USERS = {
  host:     { name: 'Layla Host',       email: 'host@demo.eg',     role: 'host' },
  chef:     { name: 'Omar Hassan',      email: 'chef@demo.eg',     role: 'chef' },
  attendee: { name: 'Mariam Adel',      email: 'attendee@demo.eg', role: 'attendee' },
  admin:    { name: 'Platform Admin',   email: 'admin@demo.eg',    role: 'admin' }
};

var DISTRICTS = ['All', 'Dokki', 'Zamalek', 'Maadi', 'Heliopolis', 'Garden City', 'New Cairo', 'Sheikh Zayed'];
var DINER_DISTRICTS = ['All Cairo', 'Dokki', 'Zamalek', 'Maadi', 'New Cairo', 'Heliopolis'];
var SETUPS = ['All Setups', 'Hot Cooking Line', 'Bakery Deck', 'Supper Club (Kitchen+Dining)', 'Cold Prep'];
var RATES = ['All Rates', '< 300 EGP', '300–350 EGP', '350+ EGP'];
var EQUIP = ['Walk-in chiller', 'Convection ovens', 'Gas range', 'Induction hobs'];

var KITCHEN_PHOTOS = [
  'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1578474846511-04ba529f0b88?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1581299894007-aaa50297cf16?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1541544741938-0af808871cc0?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1556912173-3bb406ef7e77?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1595278069441-2cf29f8005a4?auto=format&fit=crop&w=800&q=80'
];

var EVENT_PHOTOS = [
  'https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80'
];

var S, flash = null;
var authFailHandled = false;
var bootReady = false;
// Incremented on every route change. Async render functions capture it and
// bail out before touching the DOM if a newer route has already started.
var viewEpoch = 0, currentRenderEpoch = 0;
var lastAuthState = null;
function renderIsCurrent(epoch) { return epoch === currentRenderEpoch; }
var $ = (s, r) => [].slice.call((r || document).querySelectorAll(s)), $1 = (s, r) => (r || document).querySelector(s);
var $$ = s => [].slice.call(document.querySelectorAll(s));
var fmt = n => { var v = Number(n || 0); return (Number.isFinite(v) ? v : 0).toLocaleString('en-US') + ' EGP'; };
var esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
var by = (a, id) => a.filter(x => x.id === id)[0];

function formatMenu(desc) {
  if (!desc) return '';
  var raw = desc.split(/[•;\n]+/).map(s => s.trim()).filter(Boolean);
  if (raw.length <= 1 && desc.indexOf(',') > -1) {
    raw = desc.split(',').map(s => s.trim()).filter(Boolean);
  }
  if (raw.length > 1) {
    return `
      <div class="menu-courses">
        ${raw.map((item, idx) => `
          <div class="menu-course-row">
            <span class="course-num">Course ${idx + 1}</span>
            <span class="course-name">${esc(item)}</span>
          </div>
        `).join('')}
      </div>
    `;
  }
  return `<p class="menu" style="margin:8px 0 14px;color:var(--text);font-size:14.5px">${esc(desc)}</p>`;
}

// ── VECTOR SVG ICONS ────────────────────────────────────────────────────────
var ICONS = {
  pin: '<svg class="inline-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  cal: '<svg class="inline-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  chef: '<svg class="inline-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 13.8V4a2 2 0 0 1 4 0v9.8"/><path d="M14 13.8V4a2 2 0 0 1 4 0v9.8"/><path d="M10 10.5V4a2 2 0 0 1 4 0v6.5"/><path d="M19 14a6 6 0 1 1-14 0"/><path d="M5 14h14v7H5z"/></svg>',
  shield: '<svg class="inline-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
  ticket: '<svg class="inline-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z"/></svg>',
  navDinner: '<svg class="nav-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>',
  navKitchen: '<svg class="nav-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 13.8V4a2 2 0 0 1 4 0v9.8"/><path d="M14 13.8V4a2 2 0 0 1 4 0v9.8"/><path d="M10 10.5V4a2 2 0 0 1 4 0v6.5"/><path d="M19 14a6 6 0 1 1-14 0"/><path d="M5 14h14v7H5z"/></svg>',
  navTicket: '<svg class="nav-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z"/></svg>',
  navBookings: '<svg class="nav-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/></svg>',
  navHub: '<svg class="nav-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
  navAdmin: '<svg class="nav-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
  navLogin: '<svg class="nav-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>',
  sun: '<svg class="theme-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>',
  moon: '<svg class="theme-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  heartOutline: '<svg class="inline-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
  heartFilled: '<svg class="inline-ico" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
  star: '<svg class="inline-ico" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  share: '<svg class="inline-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
  qr: '<svg class="inline-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
  navAbout: '<svg class="nav-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
};

// ── THEME MANAGER ───────────────────────────────────────────────────────────
function initTheme() {
  var saved = localStorage.getItem('gk_theme') || ((window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light');
  setTheme(saved);
}

function setTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem('gk_theme', t);
  var btn = $1('#themeToggle');
  if (btn) {
    btn.innerHTML = t === 'dark' ? ICONS.sun : ICONS.moon;
    btn.setAttribute('title', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    btn.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
  }
}

function toggleTheme() {
  var cur = document.documentElement.getAttribute('data-theme') || 'light';
  setTheme(cur === 'dark' ? 'light' : 'dark');
}

function setRoute(h) {
  if (location.hash === h) {
    route();
  } else {
    location.hash = h;
  }
}

// ── API CLIENT ─────────────────────────────────────────────────────────────
async function api(method, path, body, authToken) {
  // authToken is used for one-shot privileged actions (e.g. quick admin
  // verification) so we never swap the user's token in localStorage.
  var token = authToken || localStorage.getItem('gk_token');
  var headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  try {
    var fetchOptions = {
      method: method,
      headers: headers,
      body: body ? JSON.stringify(body) : undefined
    };
    // Never serve stale database data from the browser cache for API reads.
    if (method === 'GET') fetchOptions.cache = 'no-store';
    var res = await fetch(API + path, fetchOptions);
    var data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      var isAuthEndpoint = path === '/login' || path === '/register' || path === '/demo-login';
      if (!isAuthEndpoint && !authFailHandled) {
        // Several requests can fail together; only handle the expiry once.
        authFailHandled = true;
        if (!authToken) {
          localStorage.removeItem('gk_token');
          localStorage.removeItem(K);
          if (S) S.session = null;
        }
        updateNav();
        toast('Session expired. Please sign in again.');
        setRoute('#events');
        showWelcomeModal();
      }
      throw new Error(data.error || 'Invalid credentials or session expired.');
    }
    if (res.status === 429) {
      var msg = data.error || 'Too many requests. Please wait a few moments before trying again.';
      toast(msg);
      throw new Error(msg);
    }
    if (!res.ok) {
      throw new Error(data.error || 'Request failed (' + res.status + ')');
    }
    return data;
  } catch (err) {
    if (err.message.indexOf('Failed to fetch') > -1) {
      toast('Cannot connect to API service.');
    }
    throw err;
  }
}

// ── STATE & PERSISTENCE ─────────────────────────────────────────────────────
function initSession() {
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(K)); } catch(e){}
  var token = localStorage.getItem('gk_token');
  var validSession = (token && saved && saved.session) ? saved.session : null;
  S = {
    session: validSession,
    filters: [],
    district: 'All',
    setup: 'All Setups',
    maxRate: 'All Rates',
    searchQuery: '',
    kitchens: [],
    slots: [],
    bookings: [],
    events: [],
    tickets: [],
    privateRequests: [],
    chefPrivateOnly: false,
    stats: null
  };
}

async function verifyTokenOnStartup() {
  var token = localStorage.getItem('gk_token');
  if (!token) return;
  try {
    var res = await api('GET', '/me');
    if (res && res.user) {
      S.session = res.user;
      saveSession();
      updateNav();
    }
  } catch (err) {
    // Session expired or invalid; api() cleared state
  }
}

function saveSession() {
  authFailHandled = false;
  try {
    localStorage.setItem(K, JSON.stringify({ session: S.session }));
  } catch(e){}
}

var role = () => S.session ? S.session.role : 'guest';
var me = () => S.session ? S.session.name : 'Guest';

function toast(m, type){
  var t = $1('#toast');
  if(!t){
    t = document.createElement('div');
    t.id = 'toast';
    document.body.appendChild(t);
  }
  var isErr = type === 'err' || /error|failed|invalid|denied|cannot/i.test(m);
  var icon = isErr
    ? '<svg class="toast-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
    : '<svg class="toast-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>';
  t.innerHTML = icon + '<span>' + esc(m) + '</span>';
  t.className = 'show' + (isErr ? ' err' : '');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.className = '', 3400);
}

function getSaved(type) {
  try {
    return JSON.parse(localStorage.getItem('gk_saved_' + type)) || [];
  } catch(e) { return []; }
}

function isSaved(type, id) {
  return getSaved(type).indexOf(id) > -1;
}

function toggleSaved(type, id) {
  var list = getSaved(type);
  var idx = list.indexOf(id);
  var added = false;
  if (idx > -1) {
    list.splice(idx, 1);
  } else {
    list.push(id);
    added = true;
  }
  localStorage.setItem('gk_saved_' + type, JSON.stringify(list));
  return added;
}

function formatCountdown(dateStr) {
  if (!dateStr) return '';
  var target = new Date(dateStr);
  if (isNaN(target.getTime())) return 'Date TBD';
  var now = new Date();
  var diffMs = target - now;
  if (diffMs <= 0) return 'Happening now';
  var diffHours = Math.floor(diffMs / 36e5);
  var diffDays = Math.floor(diffHours / 24);
  if (diffDays === 0) {
    return diffHours <= 1 ? 'Starts in 1 hr or less' : `Starts in ${diffHours} hrs`;
  }
  if (diffDays === 1) {
    return `Tomorrow at ${target.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  }
  return `In ${diffDays} days (${target.toLocaleDateString('en-GB', { weekday: 'short' })} ${target.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })})`;
}

function animateStats() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('.stat b, .bn-g b').forEach(el => {
    var raw = el.textContent.trim().replace(/,/g, '');
    var target = parseInt(el.getAttribute('data-target') || raw, 10);
    if (isNaN(target) || target <= 0) return;
    // Keep the real target: a restarted animation may otherwise read an
    // intermediate number from textContent and settle on the wrong value.
    el.setAttribute('data-target', String(target));
    // A fast route change can restart the animation; cancel the old one so
    // two loops never write to the same number at the same time.
    if (el._statFrame) cancelAnimationFrame(el._statFrame);
    var duration = 400;
    var startTime = null;
    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      var cur = Math.floor(progress * target);
      el.textContent = cur;
      if (progress < 1) {
        el._statFrame = requestAnimationFrame(step);
      } else {
        el.textContent = target;
        el._statFrame = null;
      }
    }
    el._statFrame = requestAnimationFrame(step);
  });
}

function B(st, txt){
  var m = { verified: 'approved', approved: 'approved', pending: 'pending', booked: 'pending', rejected: 'declined', declined: 'declined' };
  return '<span class="badge ' + (m[st] || '') + '">' + esc(txt || st) + '</span>';
}

// Work out where a private-chef request will actually happen so chefs and
// hosts can tell a home dinner, a private kitchen venue and a commercial
// kitchen request apart at a glance.
function venueInfo(r) {
  var type = r.venue_type;
  if (!type) {
    if (!r.kitchen_id) type = 'private_home';
    else if (r.kitchen_is_private) type = 'private_kitchen';
    else type = 'commercial_kitchen';
  }
  if (type === 'private_home') {
    return { type: type, isPrivate: true, badge: '🔒 Private Home Dinner', title: 'Private Home Dinner', short: 'Private Home' };
  }
  if (type === 'private_kitchen') {
    return { type: type, isPrivate: true, badge: '🔒 Private Kitchen Dinner', title: 'Private Kitchen Dinner', short: 'Private Kitchen' };
  }
  return { type: 'commercial_kitchen', isPrivate: false, badge: '🏢 Commercial Kitchen Venue', title: 'Private Chef Request', short: 'Commercial Kitchen' };
}

function hostPrivateRequestCard(r) {
  var vi = venueInfo(r);
  var statusBadge = r.status === 'pending'
    ? B('pending', 'Awaiting Chef')
    : r.status === 'accepted'
    ? B('approved', 'Chef Accepted: ' + (r.chef_name || 'Chef'))
    : B('approved', r.status.toUpperCase());
  var venueLine = vi.type === 'private_home'
    ? '🔒 Private home / custom address'
    : 'Venue: <b>' + esc(r.kitchen_name || 'Kitchen') + '</b> (' + (vi.type === 'private_kitchen' ? '🔒 Private Kitchen' : '🏢 Commercial Kitchen') + ')';
  return `
    <div class="card">
      <div class="row" style="align-items:flex-start">
        <div>
          <span class="badge ${vi.isPrivate ? 'approved' : 'pending'}" style="margin-bottom:6px">${vi.badge}</span>
          <b class="kt" style="font-size:17px;display:block">${vi.title} #${r.request_no || r.id.slice(0, 6)} · ${esc(r.cuisine_preference)}</b>
          <div class="muted" style="margin:4px 0 0;font-size:13px">${ICONS.pin} ${esc(r.address)} (${esc(r.district)})</div>
        </div>
        ${statusBadge}
      </div>
      <div class="muted" style="margin:8px 0;font-size:13px">
        ${ICONS.cal} <b>${fmtDt(r.event_date)}</b> · Guests: <b>${r.guest_count}</b>
        ${r.budget_offer ? ' · Budget: <b>' + fmt(r.budget_offer) + '</b>' : ''}
      </div>
      <div class="private-request-note">🔒 <b>PRIVATE REQUEST</b> — this booking is private and never shown to normal diners.</div>
      <div class="muted" style="font-size:12.5px;margin-top:6px">${venueLine}</div>
      ${r.dietary_notes ? `<div class="muted" style="font-size:12.5px;margin-top:4px">Notes: ${esc(r.dietary_notes)}</div>` : ''}
      <div class="row act" style="margin-top:12px;gap:8px">
        ${r.status === 'pending' ? `<button class="bad" data-act="cancel-private-request" data-id="${r.id}">Cancel Request</button>` : ''}
        ${r.status === 'accepted' ? `<button class="ghost" data-act="complete-private-request" data-id="${r.id}">✓ Mark Completed</button>` : ''}
      </div>
    </div>
  `;
}

function fmtSlot(s) {
  if (!s.start_time) return 'Shift details';
  var a = new Date(s.start_time), z = new Date(s.end_time || s.start_time);
  if (isNaN(a.getTime())) return 'Shift details';
  if (isNaN(z.getTime())) z = a;
  var day = a.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  var from = a.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  var to = z.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return day + ' · ' + from + '–' + to;
}

function fmtDt(iso) {
  if (!iso) return 'Date TBD';
  var d = new Date(iso);
  if (isNaN(d.getTime())) return 'Date TBD';
  var day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  var tm  = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return day + ' · ' + tm;
}

function slotHours(s) {
  if (!s.start_time || !s.end_time) return 4;
  var start = new Date(s.start_time), end = new Date(s.end_time);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 4;
  var hours = (end - start) / 36e5;
  if (!Number.isFinite(hours)) return 4;
  return Math.max(1, Math.round(hours));
}

function hashPhoto(str, list) {
  var h = 0;
  for (var i = 0; i < str.length; i++) h = (h << 5) - h + str.charCodeAt(i);
  return list[Math.abs(h) % list.length];
}

// ── SKELETON LOADERS ────────────────────────────────────────────────────────
function skeletonCards(n) {
  var h = '';
  for (var i = 0; i < (n || 3); i++) {
    h += `
      <div class="card skeleton-card">
        <div class="skeleton skeleton-img"></div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line sm"></div>
      </div>
    `;
  }
  return h;
}

// ── MODAL SYSTEM ────────────────────────────────────────────────────────────
function openModal(title, contentHtml) {
  var m = $1('#modalContainer');
  m.innerHTML = `
    <div class="modal-box" role="dialog" aria-modal="true">
      <div class="modal-drag-handle"></div>
      <div class="modal-header">
        <h3 class="modal-title">${esc(title)}</h3>
        <button class="modal-close" data-act="modal-close" aria-label="Close dialog">✕</button>
      </div>
      <div>${contentHtml}</div>
    </div>
  `;
  m.hidden = false;
  document.body.classList.add('locked');
}

function openQRModal(refNo, title, chef, addr, qty) {
  openModal(`Admission Pass #T-${refNo}`, `
    <div class="qr-fullscreen-modal">
      <h3 style="margin:0 0 4px;font-size:18px">${esc(title)}</h3>
      <div class="muted" style="font-size:13px">${ICONS.chef} Hosted by Chef ${esc(chef)} · ${qty} Reserved Seat${qty > 1 ? 's' : ''}</div>
      
      <svg viewBox="0 0 100 100" width="180" height="180">
        <rect width="100" height="100" fill="#fff"/>
        <rect x="10" y="10" width="24" height="24" fill="#111"/>
        <rect x="14" y="14" width="16" height="16" fill="#fff"/>
        <rect x="18" y="18" width="8" height="8" fill="#111"/>
        <rect x="66" y="10" width="24" height="24" fill="#111"/>
        <rect x="70" y="14" width="16" height="16" fill="#fff"/>
        <rect x="74" y="18" width="8" height="8" fill="#111"/>
        <rect x="10" y="66" width="24" height="24" fill="#111"/>
        <rect x="14" y="70" width="16" height="16" fill="#fff"/>
        <rect x="18" y="74" width="8" height="8" fill="#111"/>
        <rect x="42" y="14" width="8" height="8" fill="#111"/>
        <rect x="54" y="24" width="8" height="8" fill="#111"/>
        <rect x="42" y="42" width="16" height="16" fill="#111"/>
        <rect x="66" y="46" width="8" height="16" fill="#111"/>
        <rect x="78" y="66" width="12" height="8" fill="#111"/>
        <rect x="46" y="68" width="12" height="18" fill="#111"/>
        <rect x="66" y="78" width="20" height="8" fill="#111"/>
      </svg>

      <div style="background:var(--card-subtle);border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin:12px 0;text-align:left">
        <div style="font-size:11px;color:var(--accent);font-weight:700">DOOR FAST-TRACK ADMISSION</div>
        <div style="font-size:14px;font-weight:700;color:var(--text);margin-top:2px">${ICONS.pin} ${esc(addr)}</div>
        <div class="muted" style="font-size:12px;margin-top:2px">Present this screen to the host chef at the entrance for instant check-in.</div>
      </div>
      <button class="nav-cta" data-act="modal-close" style="width:100%">Close Pass</button>
    </div>
  `);
}

function closeModal() {
  var m = $1('#modalContainer');
  if (m) {
    m.hidden = true;
    m.innerHTML = '';
  }
  document.body.classList.remove('locked');
}

// ── DYNAMIC RBAC NAVIGATION ─────────────────────────────────────────────────
function navItem(href, routeKey, cur, iconSvg, label, count) {
  var isActive = cur === routeKey;
  var badge = (count && count > 0) ? `<span class="nav-count-badge">${count}</span>` : '';
  return `
    <a href="${href}" class="${isActive ? 'on' : ''}">
      <span class="nav-ico-wrap">${iconSvg}${badge}</span>
      <span class="nav-label">${label}</span>
    </a>
  `;
}

function updateNav() {
  var r = role();
  var navLinks = $1('#navLinks');
  var userAction = $1('#navUserAction');
  var cur = getActiveRoute();

  var linksHtml = '';
  if (r === 'guest') {
    linksHtml = [
      navItem('#about', 'about', cur, ICONS.navAbout, 'Guide'),
      navItem('#events', 'events', cur, ICONS.navDinner, 'Supper Clubs'),
      navItem('#kitchens', 'kitchens', cur, ICONS.navKitchen, 'Spaces'),
      navItem('#login', 'login', cur, ICONS.navLogin, 'Sign In')
    ].join('');
    userAction.innerHTML = `<button class="nav-cta" data-act="open-cook-host">Cook / Host</button>`;
  } else if (r === 'attendee') {
    var ticketCount = (S.tickets || []).length;
    linksHtml = [
      navItem('#about', 'about', cur, ICONS.navAbout, 'Guide'),
      navItem('#events', 'events', cur, ICONS.navDinner, 'Supper Clubs'),
      navItem('#tickets', 'tickets', cur, ICONS.navTicket, 'My Passes', ticketCount)
    ].join('');
    userAction.innerHTML = `
      <div class="user-menu">
        <span class="role-chip" title="${esc(me())}">${esc(me().split(' ')[0])} · Diner</span>
        <button class="logout-btn" data-act="logout">Sign out</button>
      </div>
    `;
  } else if (r === 'chef') {
    linksHtml = [
      navItem('#about', 'about', cur, ICONS.navAbout, 'Guide'),
      navItem('#kitchens', 'kitchens', cur, ICONS.navKitchen, 'Spaces'),
      navItem('#chef-bookings', 'chef', cur, ICONS.navBookings, 'My Shifts'),
      navItem('#events', 'events', cur, ICONS.navDinner, 'Supper Clubs')
    ].join('');
    userAction.innerHTML = `
      <div class="user-menu">
        <button class="nav-cta" data-act="modal-event">+ Pop-up</button>
        <span class="role-chip" title="${esc(me())}">${esc(me().split(' ')[0])} · Chef</span>
        <button class="logout-btn" data-act="logout">Sign out</button>
      </div>
    `;
  } else if (r === 'host') {
    linksHtml = [
      navItem('#about', 'about', cur, ICONS.navAbout, 'Guide'),
      navItem('#host-dashboard', 'host', cur, ICONS.navHub, 'Kitchen Hub'),
      navItem('#kitchens', 'kitchens', cur, ICONS.navKitchen, 'Spaces')
    ].join('');
    userAction.innerHTML = `
      <div class="user-menu">
        <button class="nav-cta" data-act="modal-kitchen">+ Kitchen</button>
        <span class="role-chip" title="${esc(me())}">${esc(me().split(' ')[0])} · Host</span>
        <button class="logout-btn" data-act="logout">Sign out</button>
      </div>
    `;
  } else if (r === 'admin') {
    linksHtml = [
      navItem('#about', 'about', cur, ICONS.navAbout, 'Guide'),
      navItem('#admin-console', 'admin', cur, ICONS.navAdmin, 'Verifications'),
      navItem('#kitchens', 'kitchens', cur, ICONS.navKitchen, 'Kitchens')
    ].join('');
    userAction.innerHTML = `
      <div class="user-menu">
        <span class="role-chip">Admin</span>
        <button class="logout-btn" data-act="logout">Sign out</button>
      </div>
    `;
  }

  if (navLinks) navLinks.innerHTML = linksHtml;
  var bottomNav = $1('#bottomNav');
  if (bottomNav) bottomNav.innerHTML = linksHtml;

  $$('.demo-role-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.role === r);
  });
}

function getActiveRoute() {
  var h = (location.hash || '').slice(1).toLowerCase();
  var p = location.pathname.replace(/^\//, '').toLowerCase();
  var target = h || p || 'events';
  var base = target.split('-')[0];
  if (base === 'about' || base === 'overview' || base === 'guide' || base === 'info') return 'about';
  return base;
}

// ── VIEW 0: ABOUT & PLATFORM GUIDE (Brand / Main Explainer Landing) ─────────
function renderAboutView() {
  var view = $1('#appView');
  view.innerHTML = `
    <div class="about-hero">
      <div class="about-pill">
        <span class="about-pill-dot"></span>
        <span>Egypt's First Licensed Shared Culinary Platform</span>
      </div>
      <h1 class="about-hero-title">Commercial Kitchens &amp; Secret Supper Clubs</h1>
      <p class="about-hero-sub">
        GhostKitchen Cairo bridges the gap between Ministry of Health-licensed commercial kitchen spaces and culinary talent — allowing guest chefs to launch pop-ups without million-pound investments, while licensed facilities monetize off-peak shifts.
      </p>

      <div class="about-quick-actions">
        <a href="#events" class="btn btn-primary about-cta-btn">
          <span>🍽️ Browse Supper Clubs</span>
        </a>
        <a href="#kitchens" class="btn btn-ghost about-cta-btn">
          <span>👨‍🍳 Commercial Kitchens</span>
        </a>
        <button type="button" class="btn btn-ghost about-cta-btn" data-act="open-tester-tour">
          <span>⚡ Try Tester Mode</span>
        </button>
      </div>
    </div>

    <!-- Live Platform Impact Stats -->
    <div class="about-stats-grid">
      <div class="about-stat-card">
        <div class="stat-number">100%</div>
        <div class="stat-title">MOH Licensed</div>
        <div class="stat-desc">Inspected spaces with commercial hood suppression &amp; grease traps</div>
      </div>
      <div class="about-stat-card">
        <div class="stat-number">4–8h</div>
        <div class="stat-title">Flexible Shifts</div>
        <div class="stat-desc">Rent by the shift without multi-million EGP leases or buildout costs</div>
      </div>
      <div class="about-stat-card">
        <div class="stat-number">250+</div>
        <div class="stat-title">Seats Hosted</div>
        <div class="stat-desc">Pop-up dinners, private chef tastings, and secret supper clubs</div>
      </div>
      <div class="about-stat-card">
        <div class="stat-number">100%</div>
        <div class="stat-title">Escrow Protected</div>
        <div class="stat-desc">Guaranteed payouts and digital QR verification for guests</div>
      </div>
    </div>

    <!-- The 3 Pillars: Diners, Chefs, Hosts -->
    <div class="about-section-header">
      <h2>How the Platform Empowers Everyone</h2>
      <p>A three-sided culinary ecosystem built for Egypt's thriving gastronomic scene.</p>
    </div>

    <div class="about-pillars-grid">
      <!-- Pillar 1: Diners -->
      <div class="card about-pillar-card">
        <div class="pillar-icon-badge diner-badge">🍽️</div>
        <h3>For Diners &amp; Food Lovers</h3>
        <p class="pillar-lead">Experience intimate culinary residencies you won't find in ordinary restaurants.</p>
        <ul class="pillar-list">
          <li><strong>Secret Supper Clubs:</strong> Exclusive one-night-only tasting menus crafted by Cairo's most innovative independent chefs.</li>
          <li><strong>Verified Food Safety:</strong> Every event is hosted in an official, licensed commercial facility with rigorous hygiene standards.</li>
          <li><strong>Digital Dining Passes:</strong> Instant ticket confirmation with dynamic QR code entry and simple dietary restriction notes.</li>
        </ul>
        <div class="pillar-footer">
          <a href="#events" class="btn btn-sm btn-primary">Browse Upcoming Dinners →</a>
        </div>
      </div>

      <!-- Pillar 2: Chefs -->
      <div class="card about-pillar-card">
        <div class="pillar-icon-badge chef-badge">👨‍🍳</div>
        <h3>For Guest Chefs &amp; Bakers</h3>
        <p class="pillar-lead">Launch restaurant pop-ups and test new culinary concepts with zero capital risk.</p>
        <ul class="pillar-list">
          <li><strong>Hourly Shift Rentals:</strong> Book off-peak shifts in licensed commercial facilities starting from 150–350 EGP/hour.</li>
          <li><strong>Commercial Equipment:</strong> Access convection ovens, bakery decks, walk-in chillers, and 6-burner ranges ready to fire.</li>
          <li><strong>Built-in Ticket Sales:</strong> Publish your supper club, set your ticket price and seat capacity, and sell tickets directly.</li>
        </ul>
        <div class="pillar-footer">
          <button type="button" class="btn btn-sm btn-primary" data-act="demo" data-role="chef">Experience as Chef Omar →</button>
        </div>
      </div>

      <!-- Pillar 3: Hosts -->
      <div class="card about-pillar-card">
        <div class="pillar-icon-badge host-badge">🏠</div>
        <h3>For Commercial Kitchen Hosts</h3>
        <p class="pillar-lead">Monetize idle dark kitchen hours without adding operational complexity.</p>
        <ul class="pillar-list">
          <li><strong>Dark Hours Monetization:</strong> Turn idle early mornings, late evenings, or quiet days into steady recurring revenue.</li>
          <li><strong>Total Booking Control:</strong> Review incoming chef portfolios, menus, and food safety certifications before approving.</li>
          <li><strong>Fast Payouts:</strong> Automated escrow settlement for completed shifts with host verification tools.</li>
        </ul>
        <div class="pillar-footer">
          <button type="button" class="btn btn-sm btn-primary" data-act="demo" data-role="host">Experience as Host Layla →</button>
        </div>
      </div>
    </div>

    <!-- Step by Step Workflow -->
    <div class="about-workflow-card card">
      <div class="about-section-header in-card">
        <h2>The 5-Step Platform Journey</h2>
        <p>From kitchen verification to the final dessert course.</p>
      </div>

      <div class="workflow-steps-list">
        <div class="workflow-step">
          <div class="step-num">1</div>
          <div class="step-content">
            <h4>Commercial Facility Verification</h4>
            <p>Hosts submit their commercial kitchen with MOH licenses and equipment specs. Platform Admin audits credentials.</p>
          </div>
        </div>

        <div class="workflow-step">
          <div class="step-num">2</div>
          <div class="step-content">
            <h4>Shift Availability Published</h4>
            <p>Hosts set open shift slots (e.g. 18:00–23:00) with custom hourly rates. Shifts appear on the chef booking directory.</p>
          </div>
        </div>

        <div class="workflow-step">
          <div class="step-num">3</div>
          <div class="step-content">
            <h4>Chef Shift &amp; Pop-up Booking</h4>
            <p>Guest chefs reserve the shift, submit their tasting menu and ticket pricing. Host approves the booking.</p>
          </div>
        </div>

        <div class="workflow-step">
          <div class="step-num">4</div>
          <div class="step-content">
            <h4>Diners Book Seats &amp; Get QR Passes</h4>
            <p>Food lovers discover the pop-up, reserve seats, specify dietary requirements, and receive a secure QR dining pass.</p>
          </div>
        </div>

        <div class="workflow-step">
          <div class="step-num">5</div>
          <div class="step-content">
            <h4>Event Execution &amp; Check-In</h4>
            <p>Chefs cook in the licensed facility, scan diner QR passes at the door, and payouts are automatically released.</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Interactive Persona Switcher Test Drive -->
    <div class="card about-simulator-card">
      <div class="about-section-header in-card">
        <h2>Interactive Platform Simulator</h2>
        <p>Switch between all 4 personas with 1 click to test the full ecosystem in action:</p>
      </div>

      <div class="simulator-grid">
        <button type="button" class="sim-role-card" data-act="demo" data-role="attendee">
          <div class="sim-icon">🍽️</div>
          <div class="sim-role-name">Diner (Mariam)</div>
          <div class="sim-role-sub">Browse secret supper clubs &amp; view digital QR passes</div>
          <span class="sim-btn-pill">Test as Diner →</span>
        </button>

        <button type="button" class="sim-role-card" data-act="demo" data-role="chef">
          <div class="sim-icon">👨‍🍳</div>
          <div class="sim-role-name">Chef (Omar)</div>
          <div class="sim-role-sub">Browse kitchen slots, book shifts &amp; publish pop-ups</div>
          <span class="sim-btn-pill">Test as Chef →</span>
        </button>

        <button type="button" class="sim-role-card" data-act="demo" data-role="host">
          <div class="sim-icon">🏠</div>
          <div class="sim-role-name">Host (Layla)</div>
          <div class="sim-role-sub">List commercial kitchens, add shifts &amp; approve bookings</div>
          <span class="sim-btn-pill">Test as Host →</span>
        </button>

        <button type="button" class="sim-role-card" data-act="demo" data-role="admin">
          <div class="sim-icon">⚙️</div>
          <div class="sim-role-name">Platform Admin</div>
          <div class="sim-role-sub">Verify facility licenses, audit food safety &amp; approve pop-ups</div>
          <span class="sim-btn-pill">Test as Admin →</span>
        </button>
      </div>
    </div>

    <!-- FAQ Accordion -->
    <div class="about-faq-section">
      <div class="about-section-header">
        <h2>Frequently Asked Questions</h2>
        <p>Everything you need to know about GhostKitchen Cairo.</p>
      </div>

      <div class="faq-list">
        <details class="faq-item card">
          <summary class="faq-summary">
            <span>Are these commercial kitchens officially licensed?</span>
            <span class="faq-icon">▼</span>
          </summary>
          <div class="faq-body">
            Yes. Every host facility on the GhostKitchen platform must submit their official commercial food preparation permit or Ministry of Health inspection documentation. Our platform administration team audits all documents before facilities are activated.
          </div>
        </details>

        <details class="faq-item card">
          <summary class="faq-summary">
            <span>How do secret supper club locations work?</span>
            <span class="faq-icon">▼</span>
          </summary>
          <div class="faq-body">
            To preserve the exclusive atmosphere and guest privacy, the general district (e.g. Zamalek, Maadi, Dokki) is displayed publicly. The exact address and arrival instructions are unlocked on your Digital Pass immediately after reserving.
          </div>
        </details>

        <details class="faq-item card">
          <summary class="faq-summary">
            <span>Can independent home cooks or caterers rent kitchen shifts?</span>
            <span class="faq-icon">▼</span>
          </summary>
          <div class="faq-body">
            Absolutely. GhostKitchen Cairo was created specifically to eliminate barriers for talented culinarians. As long as you follow basic food safety protocols, you can rent commercial facilities by the shift to prepare catering orders, bake goods, or host pop-up dinners.
          </div>
        </details>

        <details class="faq-item card">
          <summary class="faq-summary">
            <span>How does payment and escrow protection work?</span>
            <span class="faq-icon">▼</span>
          </summary>
          <div class="faq-body">
            All ticket reservations and shift fees are handled securely. Diner ticket payments are held in escrow and released to the guest chef upon event check-in, ensuring diners only pay for verified experiences and chefs receive their earnings reliably.
          </div>
        </details>
      </div>
    </div>

    <!-- Final CTA Banner -->
    <div class="about-bottom-cta">
      <h3>Ready to experience Cairo's underground dining scene?</h3>
      <p>Explore upcoming pop-ups or test drive any persona in one tap.</p>
      <div class="about-quick-actions">
        <a href="#events" class="btn btn-primary">Browse Supper Clubs</a>
        <a href="#login" class="btn btn-ghost">Sign In / Register</a>
      </div>
    </div>
  `;
}

// ── VIEW 1: SUPPER CLUBS & POP-UP DINING (Default Diner Landing) ────────────
async function renderEventsView() {
  var epoch = currentRenderEpoch;
  var view = $1('#appView');
  view.innerHTML = `
    <div class="hero">
      <h1>Cairo Pop-ups & Supper Clubs</h1>
      <p>Exclusive tasting menus, guest chef residencies, and intimate supper clubs hosted inside licensed commercial kitchens across Cairo.</p>
    </div>

    <!-- Hospitality Trust Signals -->
    <div class="trust-bar">
      <div class="trust-item">
        <div class="trust-icon">${ICONS.shield}</div>
        <div>
          <div class="trust-title">MOH Licensed Kitchens</div>
          <div class="trust-sub">Inspected commercial food preparation facilities</div>
        </div>
      </div>
      <div class="trust-item">
        <div class="trust-icon">${ICONS.chef}</div>
        <div>
          <div class="trust-title">Curated Guest Chefs</div>
          <div class="trust-sub">Artisanal concepts from Egypt's top culinary talent</div>
        </div>
      </div>
      <div class="trust-item">
        <div class="trust-icon">${ICONS.ticket}</div>
        <div>
          <div class="trust-title">Intimate Seating</div>
          <div class="trust-sub">Exact street addresses revealed upon confirmed booking</div>
        </div>
      </div>
    </div>

    <!-- Supper Clubs Toolbar: Real-time Search & Sort -->
    <div class="events-toolbar">
      <div class="search-box">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" class="search-ico"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="search" id="evSearch" placeholder="Search by chef, menu, dish, or district..." value="${esc(S.eventSearchQuery || '')}" autocomplete="off">
      </div>
      <div class="toolbar-selects">
        <select id="evSortSelect" class="filter-select">
          <option value="soonest"${(S.eventSort || 'soonest') === 'soonest' ? ' selected' : ''}>Sort: Soonest Date</option>
          <option value="popular"${S.eventSort === 'popular' ? ' selected' : ''}>Sort: Most Popular</option>
          <option value="price-asc"${S.eventSort === 'price-asc' ? ' selected' : ''}>Sort: Price (Low → High)</option>
          <option value="price-desc"${S.eventSort === 'price-desc' ? ' selected' : ''}>Sort: Price (High → Low)</option>
        </select>
      </div>
    </div>

    <div class="diner-filters">
      <h2 style="margin:0;font-size:20px">Upcoming Pop-up Dinners</h2>
      <div id="dinerDistrictChips" class="diner-district-chips"></div>
    </div>

    <div id="chefEventsNotice"></div>
    <div id="eventGrid" role="status" aria-live="polite" aria-busy="true">${skeletonCards(2)}</div>
  `;

  updateDinerFiltersUI();

  try {
    var fetches = [api('GET', '/events')];
    if (role() === 'attendee') {
      fetches.push(api('GET', '/tickets'));
    } else if (role() === 'chef') {
      fetches.push(api('GET', '/events/mine').catch(() => ({ events: [] })));
    }
    var results = await Promise.all(fetches);
    if (!renderIsCurrent(epoch)) return;
    var eData = results[0];
    S.events = eData.events || [];
    if (role() === 'attendee' && results[1] && results[1].tickets) {
      S.tickets = results[1].tickets;
      updateNav();
    }
    S.chefPendingEvents = [];
    if (role() === 'chef' && results[1] && results[1].events) {
      S.chefPendingEvents = results[1].events.filter(e => e.verification_status === 'pending');
    }
    renderFilteredEvents();
  } catch(err) {
    if (!renderIsCurrent(epoch)) return;
    var g = $1('#eventGrid');
    if (g) g.innerHTML = '<div class="card empty"><p>Unable to load supper clubs at this moment.</p></div>';
  }
}

function updateDinerFiltersUI() {
  var el = $1('#dinerDistrictChips');
  if (!el) return;
  var savedCount = getSaved('event').length;
  var savedBtn = `<button type="button" class="district-chip bookmark-filter-chip${S.dinerOnlySaved ? ' on' : ''}" data-act="diner-toggle-saved">❤️ Saved (${savedCount})</button>`;
  el.innerHTML = DINER_DISTRICTS.map(d =>
    `<button type="button" class="district-chip${(!S.dinerOnlySaved && (S.dinerDistrict || 'All Cairo') === d) ? ' on' : ''}" data-act="diner-district" data-district="${d}">${d}</button>`
  ).join('') + savedBtn;
}

function renderFilteredEvents() {
  var grid = $1('#eventGrid');
  if (!grid) return;
  grid.setAttribute('aria-busy', 'false');

  var noticeEl = $1('#chefEventsNotice');
  if (noticeEl) {
    if (S.chefPendingEvents && S.chefPendingEvents.length > 0) {
      noticeEl.innerHTML = `
        <div class="banner" style="margin-bottom:20px;border-left:4px solid var(--accent);background:rgba(245,158,11,0.08);padding:14px 16px;border-radius:12px;border:1px solid rgba(245,158,11,0.25)">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
            <div>
              <div style="font-weight:700;color:var(--accent);font-size:14px">⏳ Chef Notice: ${S.chefPendingEvents.length} Pop-up Dinner Awaiting Admin Verification</div>
              <div class="muted" style="font-size:12.5px;margin-top:2px">Your dinner <b>"${esc(S.chefPendingEvents[0].title)}"</b> requires Platform Admin verification before appearing publicly to diners.</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <a class="btn" href="#chef-bookings" style="height:32px;line-height:30px;padding:0 12px;font-size:12px">Chef Hub</a>
              <button class="nav-cta" data-act="demo" data-role="admin" style="height:32px;padding:0 14px;font-size:12px;background:#10b981;border-color:#10b981;color:#fff;font-weight:700">Switch to Admin & Approve</button>
            </div>
          </div>
        </div>
      `;
    } else {
      noticeEl.innerHTML = '';
    }
  }

  var events = S.events || [];
  var dFilter = S.dinerDistrict || 'All Cairo';
  var q = (S.eventSearchQuery || '').trim().toLowerCase();
  var sort = S.eventSort || 'soonest';
  var onlySaved = S.dinerOnlySaved;

  var filtered = events.filter(ev => {
    if (onlySaved && !isSaved('event', ev.id)) return false;
    if (dFilter !== 'All Cairo') {
      var addr = ((ev.address || '') + ' ' + (ev.kitchen_name || '')).toLowerCase();
      if (addr.indexOf(dFilter.toLowerCase()) === -1) return false;
    }
    if (q) {
      var matchTitle = (ev.title || '').toLowerCase().indexOf(q) > -1;
      var matchChef = (ev.chef_name || '').toLowerCase().indexOf(q) > -1;
      var matchKitchen = (ev.kitchen_name || '').toLowerCase().indexOf(q) > -1;
      var matchMenu = (ev.menu_description || '').toLowerCase().indexOf(q) > -1;
      if (!matchTitle && !matchChef && !matchKitchen && !matchMenu) return false;
    }
    return true;
  });

  // Sort logic
  filtered.sort((a, b) => {
    if (sort === 'price-asc') return (Number(a.ticket_price) || 0) - (Number(b.ticket_price) || 0);
    if (sort === 'price-desc') return (Number(b.ticket_price) || 0) - (Number(a.ticket_price) || 0);
    if (sort === 'popular') {
      var soldA = (a.capacity || 20) - (a.seats_left != null ? a.seats_left : a.capacity || 20);
      var soldB = (b.capacity || 20) - (b.seats_left != null ? b.seats_left : b.capacity || 20);
      return soldB - soldA;
    }
    var timeA = new Date(a.starts_at || a.start_time || 0).getTime();
    var timeB = new Date(b.starts_at || b.start_time || 0).getTime();
    return timeA - timeB;
  });

  // Prepend chef's pending preview events if logged in as chef
  if (S.chefPendingEvents && S.chefPendingEvents.length > 0) {
    var previews = S.chefPendingEvents.map(e => Object.assign({}, e, { isPendingPreview: true }));
    filtered = previews.concat(filtered);
  }

  if (!filtered.length) {
    var emptyTitle = onlySaved ? 'No Saved Supper Clubs' : `No Dinners Found in ${esc(dFilter)}`;
    var emptySub = onlySaved ? 'Tap the heart icon on any supper club card to save it to your wishlist.' : 'Try adjusting your search terms or switching Cairo districts.';
    grid.innerHTML = `
      <div class="card empty" style="text-align:center;padding:44px 20px;grid-column: 1 / -1;">
        <div style="font-size:38px;margin-bottom:12px">🍽️</div>
        <h2>${emptyTitle}</h2>
        <p class="muted" style="max-width:440px;margin:0 auto 16px">${emptySub}</p>
        <button type="button" class="ghost" data-act="reset-diner-filters">Reset All Filters</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map((ev, idx) => {
    var left = Math.max(0, Number(ev.seats_left != null ? ev.seats_left : ev.capacity || 0) || 0);
    var total = Math.max(0, Number(ev.capacity || 0) || 0);
    var sold = Math.max(0, total - left);
    var pct = total > 0 ? Math.max(0, Math.min(100, Math.round((sold / total) * 100))) : 0;
    var photo = EVENT_PHOTOS[idx % EVENT_PHOTOS.length];
    var dateStr = (ev.starts_at || ev.start_time) ? new Date(ev.starts_at || ev.start_time).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Upcoming Date';
    var f = flash && flash.id === ev.id;
    var cleanChef = (ev.chef_name || me() || 'Guest Chef').replace(/^chef\s+/i, '').trim();
    var district = (ev.address || '').split(',')[1] || (ev.kitchen_name || '').split('–')[1] || 'Dokki';
    var saved = isSaved('event', ev.id);

    if (ev.isPendingPreview) {
      return `
        <div class="card lift" style="border:2px dashed rgba(245,158,11,0.7);background:rgba(245,158,11,0.02)">
          <div class="card-media">
            <img class="card-img" src="${photo}" alt="${esc(ev.title)}" loading="lazy">
            <div class="card-badge-top" style="background:#f59e0b;color:#000;font-weight:800">⏳ Your Pop-up · Pending Admin Review</div>
            <div class="card-badge-bottom">${ICONS.pin} ${esc(ev.kitchen_name || 'Kitchen')}</div>
          </div>
          
          <div class="row" style="margin-bottom:4px">
            <b class="kt" style="font-size:19px">${esc(ev.title)}</b>
            <div class="price" style="font-size:19px">${fmt(ev.ticket_price)} <span class="muted" style="font-size:12px">/ seat</span></div>
          </div>

          <div class="muted" style="margin:4px 0 10px;font-size:13px">${ICONS.chef} Hosted by You (Chef ${esc(cleanChef)}) · ${ICONS.cal} ${dateStr}</div>

          <div class="seat-progress-area">
            <div class="seat-progress-info">
              <span class="seat-claimed-label"><b>0</b> of ${total} seats claimed</span>
              <span class="seat-left-pct" style="color:var(--accent)">Pending Admin Approval</span>
            </div>
            <div class="seat-progress-bar">
              <div class="seat-progress-fill" style="width:0%"></div>
            </div>
          </div>

          ${formatMenu(ev.menu_description)}

          <div style="margin-top:14px;padding:12px 14px;background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.25);border-radius:10px">
            <div style="font-size:12.5px;color:var(--text);margin-bottom:10px">
              <b>Pop-up Pending Verification:</b> Only visible to you. Diners cannot see or book seats until approved.
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <button class="nav-cta" data-act="quick-verify-event" data-id="${ev.id}" style="height:32px;padding:0 14px;font-size:12px;background:#10b981;border-color:#10b981;color:#fff;font-weight:700">⚡ Quick-Approve (Demo)</button>
              <button class="btn" data-act="demo" data-role="admin" style="height:32px;padding:0 12px;font-size:12px">Admin Console</button>
              <a class="btn ghost" href="#chef-bookings" style="height:32px;line-height:30px;padding:0 12px;font-size:12px">View in Chef Hub</a>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="card lift">
        <div class="card-media">
          <button type="button" class="card-bookmark-btn${saved ? ' saved' : ''}" data-act="toggle-save-event" data-id="${ev.id}" title="${saved ? 'Remove from saved' : 'Save supper club'}" aria-label="${saved ? 'Remove from saved' : 'Save supper club'}" aria-pressed="${saved}">
            ${saved ? ICONS.heartFilled : ICONS.heartOutline}
          </button>
          <img class="card-img" src="${photo}" alt="${esc(ev.title)}" loading="lazy">
          <div class="card-badge-countdown">${ICONS.cal} ${esc(formatCountdown(ev.starts_at || ev.start_time))}</div>
          <div class="card-badge-top">${left > 5 ? left + ' seats left' : left > 0 ? 'Only ' + left + ' left' : 'Sold out'}</div>
          <div class="card-badge-bottom">${ICONS.pin} Secret Venue · ${esc(district.trim())}</div>
        </div>
        
        <div class="row" style="margin-bottom:4px">
          <b class="kt" style="font-size:19px">${esc(ev.title)}</b>
          <div class="price" style="font-size:19px">${fmt(ev.ticket_price)} <span class="muted" style="font-size:12px">/ seat</span></div>
        </div>

        <div class="muted" style="margin:4px 0 6px;font-size:13px">${ICONS.chef} Hosted by Chef ${esc(cleanChef)} · ${ICONS.cal} ${dateStr}</div>

        <!-- Social Proof Badges -->
        <div class="social-proof-row">
          ${pct >= 50 ? `<span class="social-proof-tag flame">🔥 ${pct}% Claimed</span>` : ''}
          ${left <= 4 && left > 0 ? `<span class="social-proof-tag urgent">⚡ Only ${left} Left</span>` : ''}
          <span class="social-proof-tag rating">★ 4.9 · Curated Residency</span>
          <span class="social-proof-tag culinary">MOH Certified Facility</span>
        </div>

        <div class="seat-progress-area">
          <div class="seat-progress-info">
            <span class="seat-claimed-label"><b>${sold}</b> of ${total} seats claimed</span>
            <span class="seat-left-pct">${pct}% claimed</span>
          </div>
          <div class="seat-progress-bar" title="${sold} of ${total} seats claimed">
            <div class="seat-progress-fill" style="width:${pct}%"></div>
          </div>
        </div>

        ${formatMenu(ev.menu_description)}

        <form novalidate data-form="reserve" data-id="${ev.id}" data-price="${ev.ticket_price}" data-left="${left}">
          <input type="hidden" name="event_id" value="${ev.id}">
          <div class="msg err" role="alert" hidden></div>
          ${f ? '<div class="msg ok" role="status"><b>Reservation Confirmed!</b> ' + esc(flash.text) + ' <a href="#tickets">View My Tickets</a></div>' : ''}
          <div class="booking-row">
            <div class="stepper-box">
              <button type="button" class="stepper-btn" data-act="step-down" disabled>−</button>
              <input name="quantity" class="stepper-val" type="number" min="1" max="${left}" value="${left > 0 ? '1' : '0'}" readonly>
              <button type="button" class="stepper-btn" data-act="step-up" ${left > 1 ? '' : 'disabled'}>+</button>
            </div>
            <button type="submit" class="btn-reserve" ${left ? '' : 'disabled'}>
              ${left ? `Reserve · <span class="total">${fmt(ev.ticket_price)}</span>` : 'Sold Out'}
            </button>
          </div>
          <input name="dietary_notes" type="text" placeholder="Dietary notes / allergies (optional)" style="width:100%;font-size:12px;padding:7px 12px;margin-top:8px;border-radius:8px;border:1px solid var(--line);background:var(--card-subtle);color:var(--text);font-family:inherit">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px">
            <button type="button" data-act="share-event" data-id="${ev.id}" data-title="${esc(ev.title)}" style="background:none;border:none;color:var(--muted);cursor:pointer;padding:0;font-size:12px;display:inline-flex;align-items:center;gap:4px">
              ${ICONS.share} Share Supper Club
            </button>
            <span class="muted" style="font-size:11.5px">InstaPay · Cards · Wallets</span>
          </div>
        </form>
      </div>
    `;
  }).join('');

  flash = null; // Clear flash banner after rendering
}

// ── VIEW 2: COMMERCIAL KITCHENS MARKETPLACE ─────────────────────────────────
async function renderKitchensView() {
  var epoch = currentRenderEpoch;
  var view = $1('#appView');
  view.innerHTML = `
    <div class="dashboard-header">
      <div class="dashboard-title-area">
        <h1>Cairo Commercial Kitchen Spaces</h1>
        <p class="sub">Verified licensed commissary kitchens, bakery prep decks, and supper club venues available for hourly shift rental.</p>
        <button type="button" class="hiw-toggle-pill" data-act="toggle-hiw">
          <span>How shift rental works</span>
          <svg class="hiw-chevron" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
      </div>
      ${role() === 'host' ? '<button class="btn-primary-action" data-act="modal-kitchen">+ List a Kitchen</button>' : ''}
    </div>

    <!-- Educational "How Commercial Kitchen Rental Works" Section (Collapsible) -->
    <section class="how-it-works collapsed" id="hiwSection">
      <div class="hiw-header">
        <span class="hiw-badge">How It Works for Chefs & Food Entrepreneurs</span>
        <h2>Flexible Commercial Shifts with Zero Long-term Lease</h2>
        <p class="muted">Rent licensed commercial kitchen infrastructure by the hour for prep, production, or live pop-up dinner services.</p>
      </div>
      <div class="hiw-grid">
        <div class="hiw-step">
          <div class="hiw-num">01</div>
          <h3>MOH Health Licensed</h3>
          <p>Every commercial facility in our network holds active Ministry of Health permits and commercial operating licenses.</p>
        </div>
        <div class="hiw-step">
          <div class="hiw-num">02</div>
          <h3>Flexible Off-Peak Shifts</h3>
          <p>Book morning prep, afternoon bakery runs, or late-night dinners with transparent rates starting from 240 EGP/hour.</p>
        </div>
        <div class="hiw-step">
          <div class="hiw-num">03</div>
          <h3>Turnkey Equipment</h3>
          <p>Walk-in chillers, convection ovens, 6-burner gas ranges, stainless steel stations, and optional guest dining rooms.</p>
        </div>
        <div class="hiw-step">
          <div class="hiw-num">04</div>
          <h3>Verified Host Confirmation</h3>
          <p>Request open shift slots directly. Kitchen hosts confirm bookings within 24 hours with standard deposit escrow protection.</p>
        </div>
      </div>
    </section>

    <!-- Search Bar & Dropdown Filter Toolbar in One Compact Row -->
    <div class="kitchen-toolbar">
      <div class="search-box">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" class="search-ico"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="search" id="kSearch" placeholder="Search by kitchen name, equipment, or district..." autocomplete="off">
      </div>
      <div class="toolbar-selects">
        <select id="kSetupSelect" class="filter-select">
          <option value="All Setups">All Setups</option>
          <option value="Hot Cooking Line">Hot Cooking Line</option>
          <option value="Bakery Deck">Bakery Deck</option>
          <option value="Supper Club (Kitchen+Dining)">Supper Club Studio</option>
          <option value="Cold Prep">Cold Prep</option>
        </select>
        <select id="kRateSelect" class="filter-select">
          <option value="All Rates">All Rates</option>
          <option value="< 300 EGP">&lt; 300 EGP / hr</option>
          <option value="300–350 EGP">300–350 EGP / hr</option>
          <option value="350+ EGP">350+ EGP / hr</option>
        </select>
        <select id="kEquipSelect" class="filter-select">
          <option value="All Equipment">All Equipment</option>
          <option value="Walk-in chiller">Walk-in chiller</option>
          <option value="Convection ovens">Convection ovens</option>
          <option value="Gas range">Gas range</option>
          <option value="Induction hobs">Induction hobs</option>
        </select>
      </div>
    </div>

    <!-- Quick-tap District Chips -->
    <div class="district-row">
      <div id="districtChips" class="district-chips"></div>
    </div>

    <p class="muted" id="count" role="status" aria-live="polite" style="font-size:13.5px;font-weight:600;margin:12px 0 14px"></p>
    <div id="kitchenList" role="status" aria-live="polite" aria-busy="true">${skeletonCards(2)}</div>
  `;

  updateKitchenFiltersUI();

  try {
    var fetches = [api('GET', '/kitchens'), api('GET', '/slots')];
    if (role() === 'chef') {
      fetches.push(api('GET', '/bookings'));
    }
    var results = await Promise.all(fetches);
    if (!renderIsCurrent(epoch)) return;
    S.kitchens = results[0].kitchens || [];
    S.slots = results[1].slots || [];
    if (results[2] && results[2].bookings) {
      S.bookings = results[2].bookings;
    }

    renderFilteredKitchens();
  } catch(err) {
    if (!renderIsCurrent(epoch)) return;
    var kl = $1('#kitchenList');
    if (kl) kl.innerHTML = '<div class="card empty"><p>Unable to load kitchens.</p></div>';
  }
}

function updateKitchenFiltersUI() {
  var dEl = $1('#districtChips');
  if (dEl) {
    var savedCount = getSaved('kitchen').length;
    var savedBtn = `<button type="button" class="district-chip bookmark-filter-chip${S.kitchenOnlySaved ? ' on' : ''}" data-act="kitchen-toggle-saved">❤️ Saved (${savedCount})</button>`;
    dEl.innerHTML = DISTRICTS.map(d =>
      `<button type="button" class="district-chip${(!S.kitchenOnlySaved && S.district === d) ? ' on' : ''}" data-act="district" data-district="${d}">${d}</button>`
    ).join('') + savedBtn + ((S.district !== 'All' || S.setup !== 'All Setups' || (S.maxRate && S.maxRate !== 'All Rates') || (S.equipFilter && S.equipFilter !== 'All Equipment') || S.searchQuery || S.kitchenOnlySaved) ? '<button type="button" class="district-chip" data-act="clearfilter" style="border-style:dashed">Reset All</button>' : '');
  }

  var sSel = $1('#kSetupSelect');
  if (sSel) sSel.value = S.setup || 'All Setups';
  var rSel = $1('#kRateSelect');
  if (rSel) rSel.value = S.maxRate || 'All Rates';
  var eSel = $1('#kEquipSelect');
  if (eSel) eSel.value = S.equipFilter || 'All Equipment';
}

function renderFilteredKitchens() {
  var list = S.kitchens || [];
  var klForA11y = $1('#kitchenList');
  if (klForA11y) klForA11y.setAttribute('aria-busy', 'false');
  var q = (S.searchQuery || '').trim().toLowerCase();

  var filtered = list.filter(function(k) {
    // Bookmarked filter
    if (S.kitchenOnlySaved && !isSaved('kitchen', k.id)) return false;
    // District
    if (S.district && S.district !== 'All') {
      if (!k.address || k.address.toLowerCase().indexOf(S.district.toLowerCase()) === -1) {
        return false;
      }
    }
    // Setup Type
    if (S.setup && S.setup !== 'All Setups') {
      var sLow = S.setup.toLowerCase();
      var kNameLow = (k.name || '').toLowerCase();
      var kEquipLow = (k.equipment || k.equip || []).join(' ').toLowerCase();
      if (sLow.indexOf('bakery') > -1 && kNameLow.indexOf('baker') === -1 && kEquipLow.indexOf('convection') === -1) return false;
      if (sLow.indexOf('supper') > -1 && kEquipLow.indexOf('induction') === -1 && kNameLow.indexOf('studio') === -1 && kNameLow.indexOf('dining') === -1) return false;
      if (sLow.indexOf('hot') > -1 && kEquipLow.indexOf('gas range') === -1) return false;
      if (sLow.indexOf('cold') > -1 && kEquipLow.indexOf('chiller') === -1 && kEquipLow.indexOf('fridge') === -1) return false;
    }
    // Rates
    if (S.maxRate && S.maxRate !== 'All Rates') {
      var rateNum = Number(k.hourly_rate || 0);
      if (S.maxRate === '< 300 EGP' && rateNum >= 300) return false;
      if (S.maxRate === '300–350 EGP' && (rateNum < 300 || rateNum > 350)) return false;
      if (S.maxRate === '350+ EGP' && rateNum < 350) return false;
    }
    // Equipment
    if (S.equipFilter && S.equipFilter !== 'All Equipment') {
      var kEquipArr = (k.equipment || k.equip || []).map(e => e.toLowerCase());
      if (!kEquipArr.some(e => e.indexOf(S.equipFilter.toLowerCase()) > -1)) return false;
    }
    // Equipment
    if (S.filters && S.filters.length) {
      var kEquip = (k.equipment || k.equip || []).map(e => e.toLowerCase());
      var hasAll = S.filters.every(f => kEquip.some(ke => ke.indexOf(f.toLowerCase()) > -1));
      if (!hasAll) return false;
    }
    // Text search query
    if (q) {
      var matchName = (k.name || '').toLowerCase().indexOf(q) > -1;
      var matchAddr = (k.address || '').toLowerCase().indexOf(q) > -1;
      var matchEquip = (k.equipment || k.equip || []).some(e => e.toLowerCase().indexOf(q) > -1);
      if (!matchName && !matchAddr && !matchEquip) return false;
    }
    return true;
  });

  var countEl = $1('#count');
  if (countEl) countEl.textContent = 'Showing ' + filtered.length + ' of ' + list.length + ' verified commercial kitchens';

  var kl = $1('#kitchenList');
  if (!kl) return;

  if (!filtered.length) {
    kl.innerHTML = `
      <div class="card empty" style="text-align:center;padding:40px 20px">
        <h2>No Commercial Kitchens Found</h2>
        <p class="muted">Try adjusting your district or setup filters.</p>
        <button class="ghost" data-act="clearfilter" style="margin-top:12px">Reset All Filters</button>
      </div>
    `;
    return;
  }

  kl.innerHTML = filtered.map((k, idx) => {
    var sl = S.slots.filter(s => s.kitchen_id === k.id);
    var st = k.verification_status || k.status || 'pending';
    var equip = k.equipment || k.equip || [];
    var photo = KITCHEN_PHOTOS[idx % KITCHEN_PHOTOS.length];
    var openSlots = sl.filter(s => s.status !== 'booked');
    var saved = isSaved('kitchen', k.id);

    return `
      <div class="card lift">
        <div class="card-media">
          <button type="button" class="card-bookmark-btn${saved ? ' saved' : ''}" data-act="toggle-save-kitchen" data-id="${k.id}" title="${saved ? 'Remove from saved' : 'Save kitchen'}" aria-label="${saved ? 'Remove from saved' : 'Save kitchen space'}" aria-pressed="${saved}">
            ${saved ? ICONS.heartFilled : ICONS.heartOutline}
          </button>
          <img class="card-img" src="${photo}" alt="${esc(k.name)}" loading="lazy">
          <div class="card-badge-top">${st === 'verified' ? '✓ Licensed & Inspected' : 'Pending Verification'}</div>
          <div class="card-badge-bottom">${ICONS.pin} ${esc(k.address)}</div>
        </div>

        <div class="row">
          <div>
            <b class="kt" style="font-size:20px">${esc(k.name)}</b>
            <div class="muted" style="font-size:13px;margin-top:2px">MOH Permit: ${esc(k.license_info)}</div>
          </div>
          <div style="text-align:right">
            <div class="price" style="font-size:22px">${fmt(k.hourly_rate)}</div>
            <span class="muted" style="font-size:12px">hourly shift rate</span>
          </div>
        </div>

        <!-- Spec Badges -->
        <div class="social-proof-row" style="margin:8px 0 6px">
          <span class="social-proof-tag rating">★ 4.9 (24 shifts)</span>
          <span class="social-proof-tag culinary">100% Health Code Score</span>
        </div>

        <!-- Spec Pills -->
        <div class="chips sm" style="margin:6px 0 10px">
          ${equip.map(e => '<span class="chip">' + esc(e) + '</span>').join('')}
        </div>

        <!-- Shift Slot Availability Preview -->
        <div class="slot-preview-box">
          <div class="slot-preview-title">
            <span>Next Open Shift Slots</span>
            <span style="color:var(--accent);font-weight:700">${openSlots.length} available</span>
          </div>
          ${openSlots.length ? openSlots.slice(0, 3).map(s => {
            var hrs = slotHours(s);
            var cost = hrs * (k.hourly_rate || 250);
            return `
              <div class="slot-preview-item">
                <span>${ICONS.cal} ${fmtSlot(s)} (${hrs} hrs)</span>
                <b>${fmt(cost)}</b>
              </div>
            `;
          }).join('') : '<div class="muted" style="font-size:12.5px">No open shifts scheduled right now.</div>'}
        </div>

        <div class="row" style="margin-top:14px;gap:8px">
          <button class="ghost" data-act="kitchen-detail" data-id="${k.id}" data-photo="${photo}" style="flex:1">View Details & Rules</button>
          <button data-act="kitchen-detail" data-id="${k.id}" data-photo="${photo}" style="flex:1">Request Shift Booking</button>
        </div>
      </div>
    `;
  }).join('');
}

// ── KITCHEN DETAIL DRAWER / MODAL ───────────────────────────────────────────
function openKitchenDetail(kId, cardPhoto) {
  var k = by(S.kitchens, kId);
  if (!k) return;

  var sl = S.slots.filter(s => s.kitchen_id === k.id);
  var photo1 = cardPhoto || hashPhoto(k.name || k.id, KITCHEN_PHOTOS);
  var photoIdx = KITCHEN_PHOTOS.indexOf(photo1);
  if (photoIdx === -1) photoIdx = 0;
  var photo2 = KITCHEN_PHOTOS[(photoIdx + 2) % KITCHEN_PHOTOS.length];
  var photo3 = KITCHEN_PHOTOS[(photoIdx + 4) % KITCHEN_PHOTOS.length];

  var equip = k.equipment || k.equip || [];
  var st = k.verification_status || k.status || 'pending';
  var openSlots = sl.filter(s => s.status !== 'booked');

  var isChef = role() === 'chef';
  var authPromptHtml = '';
  if (!isChef) {
    authPromptHtml = `
      <div style="background:var(--warn-bg);border:1px solid var(--warn-border);padding:14px;border-radius:12px;margin:16px 0">
        <b style="color:var(--warn);font-size:13px">Guest Chef Account Required to Request Shifts</b>
        <p class="muted" style="font-size:12px;margin:4px 0 10px">Sign in as a Chef to submit shift booking requests to this kitchen host.</p>
        <button class="demo-role-btn active" data-act="demo" data-role="chef" style="font-size:12px">⚡ 1-Click Continue as Chef Omar</button>
      </div>
    `;
  }

  var slotsHtml = '';
  if (!openSlots.length) {
    slotsHtml = '<div class="muted" style="padding:14px 0">No open shift slots available for this kitchen at this time.</div>';
  } else {
    slotsHtml = openSlots.map(s => {
      var hrs = slotHours(s);
      var cost = hrs * (k.hourly_rate || 250);
      var mine = (S.bookings || []).find(b => b.slot_id === s.id && (!b.chef_id || b.chef_id === S.session?.id));
      var btnHtml = '';

      if (mine) {
        btnHtml = B(mine.status, 'Request ' + mine.status);
      } else if (isChef) {
        btnHtml = `<button data-act="request" data-id="${s.id}" style="padding:6px 14px;font-size:13px">Request Shift</button>`;
      } else {
        btnHtml = `<button data-act="demo" data-role="chef" style="padding:6px 14px;font-size:12px">Sign in to Book</button>`;
      }

      return `
        <div class="shift-select-card">
          <div>
            <div style="font-weight:700;font-size:14px">${ICONS.cal} ${fmtSlot(s)}</div>
            <div class="muted" style="font-size:12px">${hrs} Hours Shift · Total: <b>${fmt(cost)}</b></div>
          </div>
          ${btnHtml}
        </div>
      `;
    }).join('');
  }

  var modalHtml = `
    <div class="kitchen-detail-modal">
      <div class="detail-gallery">
        <img class="detail-img-banner" id="kitchenDetailMainImg" src="${photo1}" alt="${esc(k.name)}">
        <div class="gallery-thumbs">
          <button type="button" class="thumb-btn on" data-act="switch-gallery-img" data-src="${photo1}">Main Space</button>
          <button type="button" class="thumb-btn" data-act="switch-gallery-img" data-src="${photo2}">Prep Stations</button>
          <button type="button" class="thumb-btn" data-act="switch-gallery-img" data-src="${photo3}">Plating & Dining</button>
        </div>
      </div>
      
      <div class="row" style="margin-bottom:8px">
        <div>
          <span class="ticket-badge">${st === 'verified' ? '✓ MOH Licensed Commercial Space' : 'Pending License Verification'}</span>
          <h2 style="margin:4px 0 0;font-size:22px;font-weight:800">${esc(k.name)}</h2>
        </div>
        <div style="text-align:right">
          <div class="price" style="font-size:22px">${fmt(k.hourly_rate)}</div>
          <span class="muted" style="font-size:12px">hourly rate</span>
        </div>
      </div>

      <div class="muted" style="font-size:14px;margin-bottom:16px">${ICONS.pin} ${esc(k.address)} · Permit #${esc(k.license_info)}</div>

      <div class="detail-section-title">Commercial Equipment & Stations</div>
      <div class="spec-grid">
        ${equip.map(e => '<div class="spec-item"><span style="color:var(--ok)">✓</span> <b>' + esc(e) + '</b></div>').join('')}
        <div class="spec-item"><span style="color:var(--ok)">✓</span> Stainless Steel Prep Island</div>
        <div class="spec-item"><span style="color:var(--ok)">✓</span> Grease Trap & Extraction Hood</div>
        <div class="spec-item"><span style="color:var(--ok)">✓</span> 3-Compartment Sanitizing Sink</div>
      </div>

      <div class="detail-section-title">House Rules & Food Safety Standards</div>
      <ul class="rule-list">
        <li class="rule-item"><span class="rule-icon">✓</span> Hairnets, clean chef uniform, and pre-shift walk-in temperature log mandatory.</li>
        <li class="rule-item"><span class="rule-icon">✓</span> Complete station sanitization and oil waste disposal required prior to checkout.</li>
        <li class="rule-item"><span class="rule-icon">✓</span> Supper club dining room access permitted for approved tasting menus.</li>
        <li class="rule-item"><span class="rule-icon">✓</span> 100% refundable security deposit returned within 24 hours of inspection.</li>
      </ul>

      <div class="host-badge-box">
        <div>
          <div style="font-weight:700;font-size:13.5px">Commercial Kitchen Host · ${esc(k.host_name || 'Verified Host')}</div>
          <div class="muted" style="font-size:12px">Host average booking confirmation time: Under 2 hours</div>
        </div>
        <span class="badge approved">Verified Operator</span>
      </div>

      <div class="detail-section-title">Available Shift Slots</div>
      ${slotsHtml}
      ${authPromptHtml}
    </div>
  `;

  openModal(k.name, modalHtml);
}

// ── CHEF GUEST MANIFEST MODAL ────────────────────────────────────────────────
async function openManifestModal(eventId, eventTitle) {
  openModal(`Guest Manifest · ${esc(eventTitle)}`, `<div class="card empty">${skeletonCards(2)}</div>`);
  try {
    var data = await api('GET', '/events/' + eventId + '/manifest');
    var list = data.manifest || [];
    var totalDiners = list.reduce((sum, item) => sum + item.quantity, 0);
    var checkedInDiners = list.filter(item => item.checked_in).reduce((sum, item) => sum + item.quantity, 0);

    var html = `
      <div style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;background:var(--card-subtle);padding:12px 16px;border-radius:10px;border:1px solid var(--line)">
        <div>
          <b style="font-size:16px">${totalDiners} Confirmed Diners</b>
          <div class="muted" style="font-size:12px">${checkedInDiners} arrived at the door (${Math.round((checkedInDiners / (totalDiners || 1)) * 100)}%)</div>
        </div>
        <span class="badge ${checkedInDiners === totalDiners && totalDiners > 0 ? 'approved' : 'pending'}">${checkedInDiners} / ${totalDiners} checked in</span>
      </div>

      <div style="max-height:360px;overflow-y:auto;display:flex;flex-direction:column;gap:10px">
    `;

    if (!list.length) {
      html += '<div class="card empty"><p class="muted">No guest reservations for this pop-up dinner yet.</p></div>';
    } else {
      html += list.map(m => `
        <div class="card" style="margin:0;padding:14px;border:1px solid var(--line);background:var(--card)">
          <div class="row" style="align-items:center">
            <div>
              <b style="font-size:15px">${esc(m.guest_name)}</b>
              <div class="muted" style="font-size:12px">${esc(m.guest_email)} · Pass #T-${m.ref_no}</div>
            </div>
            <div style="text-align:right">
              <span class="chip" style="font-weight:700">${m.quantity} seat${m.quantity > 1 ? 's' : ''}</span>
            </div>
          </div>
          <div class="row" style="margin-top:10px;align-items:center;justify-content:space-between">
            <div>
              ${m.dietary_notes ? `<span class="badge warning" style="font-size:11px">⚠️ ${esc(m.dietary_notes)}</span>` : '<span class="muted" style="font-size:12px">No dietary restrictions</span>'}
            </div>
            <button type="button" class="${m.checked_in ? 'ghost' : ''}" data-act="checkin-guest" data-event-id="${eventId}" data-ticket-id="${m.id}" data-event-title="${esc(eventTitle)}" style="font-size:12px;padding:5px 14px">
              ${m.checked_in ? '✓ Checked In' : 'Mark Arrived'}
            </button>
          </div>
        </div>
      `).join('');
    }

    html += '</div>';
    var mc = $1('#modalContent');
    if (mc) mc.innerHTML = html;

  } catch (err) {
    var mc = $1('#modalContent');
    if (mc) mc.innerHTML = `<div class="card empty"><p class="err">${esc(err.message)}</p></div>`;
  }
}

// ── VIEW 3: DINER TICKETS & RESERVATIONS ────────────────────────────────────
async function renderTicketsView() {
  var epoch = currentRenderEpoch;
  if (role() === 'guest') {
    location.replace('#login');
    return;
  }

  var view = $1('#appView');
  view.innerHTML = `
    <div class="hero">
      <h1>My Pop-up Reservations</h1>
      <p>Your confirmed supper club admissions and admission ticket stubs.</p>
    </div>
    <div id="ticketFeed">${skeletonCards(2)}</div>
  `;

  try {
    var data = await api('GET', '/tickets');
    if (!renderIsCurrent(epoch)) return;
    var tickets = data.tickets || [];
    var feed = $1('#ticketFeed');
    if (!feed) return;

    if (!tickets.length) {
      feed.innerHTML = `
        <div class="card empty" style="text-align:center;padding:48px 20px">
          <div style="font-size:36px;margin-bottom:12px">🎟️</div>
          <h2>No Upcoming Reservations Yet</h2>
          <p class="muted" style="max-width:400px;margin:0 auto 16px">Browse Cairo's exclusive guest chef supper clubs to reserve your seat at the table.</p>
          <a class="nav-cta" href="#events" style="display:inline-block">Explore Cairo Supper Clubs</a>
        </div>
      `;
      return;
    }

    feed.innerHTML = tickets.map(t => {
      var dateStr = t.starts_at ? new Date(t.starts_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Confirmed date';
      var mapsQuery = encodeURIComponent((t.kitchen_name ? t.kitchen_name + ', ' : '') + (t.kitchen_address || 'Cairo'));
      return `
        <div class="card ticket-card">
          <div class="row" style="margin-bottom:6px">
            <div>
              <span class="ticket-badge">DINING ADMISSION PASS</span>
              <h3 style="margin:4px 0 0;font-size:19px;font-weight:800">${esc(t.event_title)}</h3>
            </div>
            ${B('approved', t.checked_in ? '✓ Checked In' : 'Confirmed')}
          </div>
          <div class="ticket-divider"></div>
          <div class="ticket-body">
            <div class="ticket-info">
              <span>Date & Time</span>
              <b>${ICONS.cal} ${dateStr}</b>
            </div>
            <div class="ticket-info">
              <span>Host Chef</span>
              <b>${ICONS.chef} Chef ${esc(t.chef_name)}</b>
              <div class="muted" style="font-size:12px;margin-top:2px">${esc(t.kitchen_name)}</div>
            </div>
            <div class="ticket-info">
              <span>Reserved Seats</span>
              <b>${t.quantity} seat${t.quantity > 1 ? 's' : ''} (${fmt(t.unit_price)}/seat)</b>
            </div>
            <div class="ticket-info">
              <span>Total Paid</span>
              <b class="price" style="font-size:18px">${fmt(t.total_price)}</b>
            </div>
            <div class="ticket-info" style="grid-column: 1 / -1;margin-top:6px;padding-top:8px;border-top:1px solid var(--line-subtle)">
              <span style="display:flex;align-items:center;gap:6px">
                <span class="badge approved" style="font-size:10px;padding:2px 7px">Revealed Venue Street Address</span>
              </span>
              <div style="font-size:14px;color:var(--text);font-weight:700;margin-top:3px">
                ${ICONS.pin} ${esc(t.kitchen_address || t.kitchen_name)}
              </div>
              <a href="https://www.google.com/maps/search/?api=1&query=${mapsQuery}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:4px;font-size:12px;color:var(--accent);text-decoration:none;margin-top:4px;font-weight:600">
                Open in Google Maps ↗
              </a>
              ${t.dietary_notes ? `<div class="muted" style="font-size:12px;margin-top:4px">Dietary notes: <i>${esc(t.dietary_notes)}</i></div>` : ''}
            </div>
          </div>
          <div class="ticket-qr-section">
            <svg viewBox="0 0 100 100" width="64" height="64" style="background:#fff;padding:4px;border-radius:6px;flex-shrink:0">
              <rect width="100" height="100" fill="#fff"/>
              <rect x="10" y="10" width="24" height="24" fill="#111"/>
              <rect x="14" y="14" width="16" height="16" fill="#fff"/>
              <rect x="18" y="18" width="8" height="8" fill="#111"/>
              <rect x="66" y="10" width="24" height="24" fill="#111"/>
              <rect x="70" y="14" width="16" height="16" fill="#fff"/>
              <rect x="74" y="18" width="8" height="8" fill="#111"/>
              <rect x="10" y="66" width="24" height="24" fill="#111"/>
              <rect x="14" y="70" width="16" height="16" fill="#fff"/>
              <rect x="18" y="74" width="8" height="8" fill="#111"/>
              <rect x="42" y="14" width="8" height="8" fill="#111"/>
              <rect x="54" y="24" width="8" height="8" fill="#111"/>
              <rect x="42" y="42" width="16" height="16" fill="#111"/>
              <rect x="66" y="46" width="8" height="16" fill="#111"/>
              <rect x="78" y="66" width="12" height="8" fill="#111"/>
              <rect x="46" y="68" width="12" height="18" fill="#111"/>
              <rect x="66" y="78" width="20" height="8" fill="#111"/>
            </svg>
            <div style="font-size:12.5px">
              <b>Fast-Track Door Check-in</b>
              <div class="muted" style="margin-top:2px">Present this admission pass & QR code to Chef ${esc(t.chef_name)} at the entrance.</div>
            </div>
          </div>
          <div class="ticket-footer">
            <span class="ticket-ref">PASS #T-${t.ref_no}</span>
            <div style="display:flex;gap:8px">
              <button type="button" class="ghost" data-act="view-qr-modal" data-ref="${t.ref_no}" data-title="${esc(t.event_title)}" data-chef="${esc(t.chef_name)}" data-addr="${esc(t.kitchen_address || t.kitchen_name)}" data-qty="${t.quantity}" style="font-size:12px;padding:5px 12px">📱 QR Pass</button>
              <button type="button" class="ghost" data-act="print-ticket" style="font-size:12px;padding:5px 12px">Print / Save</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

  } catch(err) {
    if (!renderIsCurrent(epoch)) return;
    var f = $1('#ticketFeed');
    if (f) f.innerHTML = '<div class="card empty"><p>Unable to load reservations.</p></div>';
  }
}

// ── VIEW 4: CHEF DASHBOARD ──────────────────────────────────────────────────
async function renderChefView() {
  var epoch = currentRenderEpoch;
  if (role() !== 'chef') {
    toast('Chef account required to access Chef Hub.');
    location.replace('#login');
    return;
  }

  var view = $1('#appView');
  view.innerHTML = `
    <div class="dashboard-header">
      <div class="dashboard-title-area">
        <h1>Chef Culinary Hub</h1>
        <p class="sub">See private requests sent by hosts, manage kitchen slot bookings, and publish supper clubs.</p>
      </div>
      <button class="btn-primary-action" data-act="modal-event">+ Host a Pop-up</button>
    </div>

    <div id="chefStats"></div>

    <div class="host-feed-header" style="margin-top:24px">
      <h2 style="margin:0">Private Chef Requests <span id="chefPrivateCount" class="badge pending">…</span></h2>
      <button type="button" class="btn-slot-shortcut${S.chefPrivateOnly ? ' active' : ''}" data-act="chef-toggle-private-only" aria-pressed="${S.chefPrivateOnly ? 'true' : 'false'}" title="Show only private home and private kitchen dinners">
        ${S.chefPrivateOnly ? '🔒 Private only: ON' : '🔒 Private only'}
      </button>
    </div>
    <p class="muted" style="font-size:12.5px;margin:6px 0 12px">
      Hosts send these requests directly to you. Each card is marked <b>🔒 PRIVATE REQUEST</b> and labelled <b>🔒 Private Home Dinner</b>, <b>🔒 Private Kitchen Dinner</b> or <b>🏢 Commercial Kitchen Venue</b>.
    </p>
    <div id="chefPrivateRequestsFeed">${skeletonCards(1)}</div>

    <h2 style="margin-top:32px">My Kitchen Slot Bookings</h2>
    <div id="chefBookingsFeed">${skeletonCards(2)}</div>

    <h2 style="margin-top:32px">My Published Pop-up Dinners</h2>
    <div id="chefEventsFeed">${skeletonCards(1)}</div>
  `;

  try {
    var [bData, evData, prData] = await Promise.all([
      api('GET', '/bookings').catch(() => ({ bookings: [] })),
      api('GET', '/events/mine').catch(() => ({ events: [] })),
      api('GET', '/private-requests').catch(() => ({ requests: [] }))
    ]);
    if (!renderIsCurrent(epoch)) return;
    S.bookings = bData.bookings || [];
    S.events = evData.events || [];
    S.privateRequests = prData.requests || [];

    var pcBadge = $1('#chefPrivateCount');
    if (pcBadge) {
      pcBadge.textContent = S.privateRequests.length;
      pcBadge.className = 'badge ' + (S.privateRequests.length ? 'pending' : 'approved');
    }

    var pCount = S.bookings.filter(b => b.status === 'pending').length;
    var aCount = S.bookings.filter(b => b.status === 'approved').length;
    var cs = $1('#chefStats');
    if (cs) cs.innerHTML = `
      <div class="stats">
        <div class="stat"><b>${S.privateRequests.length}</b><span>Private Requests</span></div>
        <div class="stat"><b>${pCount}</b><span>Pending Bookings</span></div>
        <div class="stat"><b>${aCount}</b><span>Approved Kitchens</span></div>
        <div class="stat"><b>${S.events.length}</b><span>Active Dinners</span></div>
      </div>
    `;
    animateStats();

    var bf = $1('#chefBookingsFeed');
    if (!S.bookings.length) {
      bf.innerHTML = `
        <div class="card empty" style="text-align:center;padding:32px 20px">
          <p class="muted">You have no active kitchen booking requests.</p>
          <a class="btn" href="#kitchens" style="margin-top:10px">Find a Commercial Kitchen</a>
        </div>
      `;
    } else {
      bf.innerHTML = S.bookings.map(b => bCard(b, false)).join('');
    }

    var prf = $1('#chefPrivateRequestsFeed');
    if (prf) {
      var visiblePrivateRequests = (S.privateRequests || []).filter(r => !S.chefPrivateOnly || venueInfo(r).isPrivate);
      if (!visiblePrivateRequests.length) {
        prf.innerHTML = `
          <div class="card empty" style="text-align:center;padding:28px 20px">
            <p class="muted">${S.chefPrivateOnly ? 'No private home or private kitchen requests right now.' : 'No private chef requests from hosts right now.'}</p>
          </div>
        `;
      } else {
        prf.innerHTML = visiblePrivateRequests.map(r => {
          var vi = venueInfo(r);
          var statusBadge = r.status === 'pending'
            ? B('pending', 'Open Request')
            : r.status === 'accepted'
            ? B('approved', 'Accepted by You')
            : B('approved', r.status.toUpperCase());
          var venueLine = vi.type === 'private_home'
            ? 'Venue: <b>Private home / custom address</b>'
            : 'Venue: <b>' + esc(r.kitchen_name || 'Kitchen') + '</b> (' + (vi.type === 'private_kitchen' ? '🔒 Private Kitchen' : '🏢 Commercial Kitchen') + ')';
          return `
            <div class="card">
              <div class="row" style="align-items:flex-start">
                <div>
                  <span class="badge approved" style="margin-bottom:6px;font-weight:800">🔒 PRIVATE REQUEST</span>
                  <span class="badge ${vi.isPrivate ? 'approved' : 'pending'}" style="margin-bottom:6px">${vi.badge}</span>
                  <b class="kt" style="font-size:17px;display:block">${vi.title} #${r.request_no || r.id.slice(0, 6)} · ${esc(r.cuisine_preference)}</b>
                  <div class="muted" style="margin:4px 0 0;font-size:13px">${ICONS.pin} ${esc(r.district)}${r.status !== 'pending' ? ' — ' + esc(r.address) : ' (Exact address unlocked on accept)'}</div>
                </div>
                ${statusBadge}
              </div>
              <div class="muted" style="margin:10px 0 6px;font-size:13px">
                ${ICONS.cal} <b>${fmtDt(r.event_date)}</b> · Guests: <b>${r.guest_count}</b>
                ${r.budget_offer ? ' · Budget: <b>' + fmt(r.budget_offer) + '</b>' : ''}
              </div>
              <div class="private-request-note">🔒 <b>PRIVATE REQUEST</b> — this booking is private and never shown to normal diners.</div>
              <div class="muted" style="font-size:12.5px;margin-top:6px">${venueLine}</div>
              ${r.host_name ? `<div class="muted" style="font-size:12.5px;margin-top:4px">Host: <b>${esc(r.host_name)}</b></div>` : ''}
              ${r.dietary_notes ? `<div class="muted" style="font-size:12.5px;margin-top:4px">Dietary / Notes: ${esc(r.dietary_notes)}</div>` : ''}
              <div class="row act" style="margin-top:12px;gap:8px">
                ${r.status === 'pending' ? `<button class="nav-cta" data-act="accept-private-request" data-id="${r.id}" style="background:#10b981;border-color:#10b981;color:#fff;font-weight:700">🍳 Accept ${vi.isPrivate ? 'Private Dinner' : 'Chef Request'}</button>` : ''}
                ${r.status === 'accepted' ? `<button class="ghost" data-act="complete-private-request" data-id="${r.id}">✓ Mark Dinner Completed</button>` : ''}
              </div>
            </div>
          `;
        }).join('');
      }
    }

    var ef = $1('#chefEventsFeed');
    if (!S.events.length) {
      ef.innerHTML = `
        <div class="card empty" style="text-align:center;padding:32px 20px">
          <p class="muted">No pop-up events published yet.</p>
          <button class="nav-cta" data-act="modal-event" style="margin-top:10px">+ Host Your First Pop-up</button>
        </div>
      `;
    } else {
      ef.innerHTML = S.events.map(ev => `
        <div class="card">
          <div class="row">
            <b class="kt" style="font-size:18px">${esc(ev.title)}</b>
            ${ev.verification_status === 'verified' ? B('approved', 'Live on Marketplace') : B('pending', 'Awaiting Admin Review')}
          </div>
          <div class="muted" style="margin:4px 0 8px">${ICONS.pin} ${esc(ev.kitchen_name)}</div>
          <div class="row">
            <span>Ticket Price: <b>${fmt(ev.ticket_price)}</b></span>
            <span class="muted">${ev.seats_sold || 0} of ${ev.capacity} seats sold</span>
          </div>
          ${ev.verification_status === 'pending' ? `
            <div style="margin-top:12px;padding:12px 14px;background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.25);border-radius:10px">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
                <div>
                  <b style="color:var(--accent);font-size:13px">⏳ Awaiting Platform Admin Verification</b>
                  <div class="muted" style="font-size:12px;margin-top:2px">New pop-ups are reviewed by Admin before appearing on the public diner marketplace.</div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <button class="nav-cta" data-act="quick-verify-event" data-id="${ev.id}" style="height:32px;padding:0 12px;font-size:12px;background:#10b981;border-color:#10b981;color:#fff;font-weight:700">⚡ Quick-Approve (Demo)</button>
                  <button class="btn" data-act="demo" data-role="admin" style="height:32px;padding:0 12px;font-size:12px">Switch to Admin</button>
                </div>
              </div>
            </div>
          ` : `
            <div style="margin-top:12px;padding:8px 12px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.25);border-radius:8px;font-size:12.5px;color:var(--ok);font-weight:700">
              ✓ Published Live on Diner Marketplace (<a href="#events" style="color:var(--ok);text-decoration:underline">View on Marketplace</a>)
            </div>
          `}
          <div class="row act" style="margin-top:12px;gap:8px">
            <button class="ghost" data-act="view-manifest" data-id="${ev.id}" data-title="${esc(ev.title)}">📋 Guest Manifest & Check-in</button>
          </div>
        </div>
      `).join('');
    }

  } catch(err) {
    if (renderIsCurrent(epoch)) toast(err.message);
  }
}

// ── VIEW 5: HOST DASHBOARD ──────────────────────────────────────────────────
async function renderHostView() {
  var epoch = currentRenderEpoch;
  if (role() !== 'host') {
    toast('Kitchen Host account required.');
    location.replace('#login');
    return;
  }

  var view = $1('#appView');
  view.innerHTML = `
    <div class="dashboard-header">
      <div class="dashboard-title-area">
        <h1>Kitchen Host Hub</h1>
        <p class="sub">Signed in as <b>${esc(me())}</b>. Manage commercial listings, shift availability, and chef booking requests.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn-primary-action" data-act="modal-private-request" style="background:var(--accent);color:#fff">👨‍🍳 Request Private Chef</button>
        <button class="btn-primary-action" data-act="modal-slot">+ Add Shift Slot</button>
      </div>
    </div>

    <div id="hostStats"></div>

    <div class="host-feed-header">
      <h2 style="margin:0">Private Chef Requests</h2>
      <button class="btn-slot-shortcut" data-act="modal-private-request">+ New Chef Request</button>
    </div>
    <p class="muted" style="font-size:12.5px;margin:6px 0 12px">
      Every request is marked <b>🔒 PRIVATE REQUEST</b> and tagged <b>🔒 Private Home Dinner</b>, <b>🔒 Private Kitchen Dinner</b> or <b>🏢 Commercial Kitchen Venue</b>.
    </p>
    <div id="hostPrivateRequestsFeed">${skeletonCards(1)}</div>

    <div class="host-feed-header" style="margin-top:36px">
      <h2 style="margin:0">Incoming Booking Requests</h2>
      <div class="host-filter-tabs" id="hostFilterTabs">
        <button class="host-tab-btn on" data-act="filter-host-requests" data-tab="pending">Pending</button>
        <button class="host-tab-btn" data-act="filter-host-requests" data-tab="approved">Approved</button>
        <button class="host-tab-btn" data-act="filter-host-requests" data-tab="all">All</button>
      </div>
    </div>
    <div id="hostRequestsFeed">${skeletonCards(2)}</div>

    <div class="host-feed-header" style="margin-top:36px">
      <h2 style="margin:0">My Listed Kitchens</h2>
    </div>
    <div id="hostKitchensFeed">${skeletonCards(1)}</div>
  `;

  try {
    var [bData, kData, sData, prData] = await Promise.all([
      api('GET', '/bookings').catch(() => ({ bookings: [] })),
      api('GET', '/kitchens/mine').catch(() => api('GET', '/kitchens')).catch(() => ({ kitchens: [] })),
      api('GET', '/slots').catch(() => ({ slots: [] })),
      api('GET', '/private-requests').catch(() => ({ requests: [] }))
    ]);
    if (!renderIsCurrent(epoch)) return;
    S.bookings = bData.bookings || [];
    var hostId = S.session ? S.session.id : null;
    S.kitchens = (kData.kitchens || []).filter(k => !hostId || !k.host_id || k.host_id === hostId);
    S.slots = sData.slots || [];
    S.privateRequests = prData.requests || [];

    var pCount = S.bookings.filter(b => b.status === 'pending').length;
    var aCount = S.bookings.filter(b => b.status === 'approved').length;

    var hs = $1('#hostStats');
    if (hs) hs.innerHTML = `
      <div class="stats">
        <div class="stat"><b>${pCount}</b><span>Pending Requests</span></div>
        <div class="stat"><b>${aCount}</b><span>Approved Shifts</span></div>
        <div class="stat"><b>${S.kitchens.length}</b><span>Kitchens Listed</span></div>
      </div>
    `;
    animateStats();

    // Render filter tabs with live counts
    var curTab = S.hostBookingTab || (pCount > 0 ? 'pending' : 'all');
    S.hostBookingTab = curTab;
    $1('#hostFilterTabs').innerHTML = `
      <button class="host-tab-btn ${curTab === 'pending' ? 'on' : ''}" data-act="filter-host-requests" data-tab="pending">Pending (${pCount})</button>
      <button class="host-tab-btn ${curTab === 'approved' ? 'on' : ''}" data-act="filter-host-requests" data-tab="approved">Approved (${aCount})</button>
      <button class="host-tab-btn ${curTab === 'all' ? 'on' : ''}" data-act="filter-host-requests" data-tab="all">All (${S.bookings.length})</button>
    `;

    renderHostRequestsFeed();

    var hprf = $1('#hostPrivateRequestsFeed');
    if (hprf) {
      if (!S.privateRequests.length) {
        hprf.innerHTML = `
          <div class="card empty" style="text-align:center;padding:28px 20px">
            <p class="muted">No private chef requests yet. Create a private kitchen or request a chef to cook at your home or private dinner (never shown to normal diners).</p>
            <button class="nav-cta" data-act="modal-private-request" style="margin-top:10px">👨‍🍳 Request a Private Chef</button>
          </div>
        `;
      } else {
        hprf.innerHTML = S.privateRequests.map(hostPrivateRequestCard).join('');
      }
    }

    var kf = $1('#hostKitchensFeed');
    if (!S.kitchens.length) {
      kf.innerHTML = `
        <div class="card empty" style="text-align:center;padding:32px 20px">
          <p class="muted">You have not listed any commercial kitchens yet.</p>
          <button class="nav-cta" data-act="modal-kitchen" style="margin-top:10px">+ List Your Kitchen</button>
        </div>
      `;
    } else {
      kf.innerHTML = S.kitchens.map(k => {
        var licStr = esc(k.license_info || 'MOH Licensed');
        if (k.verification_status === 'verified') {
          licStr = licStr.replace(/\s*·\s*submitted for review/i, '').replace(/submitted for review/i, '').trim();
        }
        var openSlots = (S.slots || []).filter(s => s.kitchen_id === k.id && s.status === 'open');
        var openCount = openSlots.length;
        var slotBadgeClass = openCount > 0 ? 'approved' : 'pending';
        var slotBadgeText = openCount > 0 ? `${openCount} open shift${openCount > 1 ? 's' : ''}` : '0 open slots';

        return `
          <div class="card host-kitchen-card">
            <div class="row" style="align-items:flex-start">
              <div>
                <b class="kt" style="font-size:18px">${esc(k.name)}</b>
                <div class="muted" style="margin:4px 0 0;font-size:13px">${ICONS.pin} ${esc(k.address)}</div>
              </div>
              <div style="text-align:right;display:flex;flex-direction:column;gap:4px;align-items:flex-end">
                ${k.is_private
                  ? '<span class="badge" style="background:rgba(139,92,246,0.14);color:#7c3aed;border:1px solid rgba(139,92,246,0.3)">🔒 Private · Hidden from Diners</span>'
                  : B(k.verification_status, k.verification_status === 'verified' ? 'Verified License' : 'Pending Review')}
              </div>
            </div>
            <div class="muted" style="margin:8px 0;font-size:13px">
              ${k.is_private ? 'Type: <b>Private Home / Dinner Venue</b>' : `Rate: <b>${fmt(k.hourly_rate)} / hr</b> · License: <b>${licStr}</b>`}
            </div>
            <div class="host-kitchen-actions">
              <div style="display:flex;gap:8px;align-items:center">
                ${k.is_private
                  ? '<span class="muted" style="font-size:12px">Private venue — only visible to you &amp; invited chefs</span>'
                  : `<span class="badge ${slotBadgeClass}">${slotBadgeText}</span>` + (openCount === 0 ? '<span class="muted" style="font-size:12px">Add availability so chefs can book shifts</span>' : '')}
              </div>
              <div style="display:flex;gap:8px">
                ${k.is_private
                  ? (k.verification_status === 'verified'
                    ? `<button class="btn-slot-shortcut" data-act="modal-private-request" data-kitchen-id="${k.id}">👨‍🍳 Request Chef Here</button>`
                    : `<button class="btn-slot-shortcut" disabled>⏳ Pending Admin Approval</button>`)
                  : `<button class="btn-slot-shortcut" data-act="modal-slot" data-kitchen-id="${k.id}">+ Add Shift Slot</button>`}
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

  } catch(err) {
    if (renderIsCurrent(epoch)) toast(err.message);
  }
}

function renderHostRequestsFeed() {
  var rf = $1('#hostRequestsFeed');
  if (!rf) return;
  var curTab = S.hostBookingTab || 'all';
  var list = S.bookings || [];
  if (curTab === 'pending') {
    list = list.filter(b => b.status === 'pending');
  } else if (curTab === 'approved') {
    list = list.filter(b => b.status === 'approved');
  }

  // Sync button classes
  $$('.host-tab-btn').forEach(btn => {
    btn.classList.toggle('on', btn.dataset.tab === curTab);
  });

  if (!list.length) {
    var emptyMsg = curTab === 'pending'
      ? 'No pending booking requests from chefs right now.'
      : curTab === 'approved'
      ? 'No approved shifts scheduled yet.'
      : 'No booking requests from chefs yet.';
    rf.innerHTML = `<div class="card empty"><p class="muted">${emptyMsg}</p></div>`;
  } else {
    rf.innerHTML = list.map(b => bCard(b, true)).join('');
  }
}

// ── VIEW 6: ADMIN CONSOLE (RBAC Guarded) ────────────────────────────────────
async function renderAdminView() {
  var epoch = currentRenderEpoch;
  if (role() !== 'admin') {
    toast('Access denied. Administrator privileges required.');
    location.replace('#events');
    return;
  }

  var view = $1('#appView');
  view.innerHTML = `
    <div class="dashboard-header">
      <div class="dashboard-title-area">
        <h1>Platform Administration Console</h1>
        <p class="sub">Verify commercial kitchen facilities, approve supper club pop-ups, and audit marketplace compliance.</p>
      </div>
    </div>

    <div id="adminStatsFeed">${skeletonCards(1)}</div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin:32px 0 14px">
      <div style="display:flex;align-items:center;gap:10px">
        <h2 style="margin:0">Commercial Kitchens Awaiting Verification</h2>
        <span id="kitchenPendingCount" class="badge">Checking...</span>
      </div>
    </div>
    <div id="adminPendingFeed">${skeletonCards(1)}</div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin:36px 0 14px">
      <div style="display:flex;align-items:center;gap:10px">
        <h2 style="margin:0">Supper Club & Pop-up Events Awaiting Verification</h2>
        <span id="eventPendingCount" class="badge">Checking...</span>
      </div>
    </div>
    <div id="adminEventsPendingFeed">${skeletonCards(1)}</div>
  `;

  try {
    var [sData, kData, eData] = await Promise.all([
      api('GET', '/admin/stats'),
      api('GET', '/admin/kitchens?status=pending'),
      api('GET', '/admin/events?status=pending')
    ]);
    if (!renderIsCurrent(epoch)) return;
    var st = sData.stats || {};
    var asf = $1('#adminStatsFeed');
    if (asf) asf.innerHTML = `
      <div class="banner">
        <div class="bn-h">${ICONS.shield} Marketplace Compliance & Platform Health <span class="badge">Live Production</span></div>
        <div class="bn-g">
          <div><b>${st.kitchens_verified || 0}</b><span>Verified Kitchens</span></div>
          <div><b>${st.kitchens_pending || 0}</b><span>Kitchens Pending</span></div>
          <div><b>${st.events_verified || 0}</b><span>Verified Pop-ups</span></div>
          <div><b>${st.events_pending || 0}</b><span>Pop-ups Pending</span></div>
          <div><b>${st.total_bookings || 0}</b><span>Shift Bookings</span></div>
          <div><b>${st.seats_sold || 0}</b><span>Tickets Sold</span></div>
        </div>
        <div class="bn-f">Total Marketplace Ticket Revenue: <b>${fmt(st.revenue_egp)}</b></div>
      </div>
    `;
    animateStats();

    var pendingKitchens = kData.kitchens || [];
    var kBadge = $1('#kitchenPendingCount');
    if (kBadge) {
      kBadge.className = 'badge ' + (pendingKitchens.length ? 'pending' : 'approved');
      kBadge.textContent = pendingKitchens.length + ' pending';
    }

    var pf = $1('#adminPendingFeed');
    if (!pendingKitchens.length) {
      pf.innerHTML = '<div class="card empty"><p class="muted">All commercial kitchen licenses are verified and up to date.</p></div>';
    } else {
      pf.innerHTML = pendingKitchens.map(k => `
        <div class="card">
          <div class="row" style="align-items:flex-start">
            <div>
              <b class="kt" style="font-size:18px">${esc(k.name)}</b>
              <div class="muted" style="margin:3px 0 0;font-size:13px">${ICONS.pin} ${esc(k.address)}</div>
            </div>
            ${B('pending', 'Pending MOH Review')}
          </div>
          <div class="muted" style="margin:8px 0;font-size:13px">
            Host: <b>${esc(k.host_name || 'Host')}</b> (${esc(k.host_email || '')}) · Rate: <b>${fmt(k.hourly_rate)} / hr</b>
          </div>
          <div class="muted" style="font-size:13px">
            License Info: <b>${esc(k.license_info)}</b>
            ${k.equipment && k.equipment.length ? ` · Equipment: ${esc(k.equipment.join(', '))}` : ''}
          </div>
          <div class="row act" style="margin-top:14px;gap:8px">
            <button data-act="verify-kitchen" data-id="${k.id}" style="background:#10b981;border-color:#10b981;color:#fff;font-weight:700">Approve Kitchen License</button>
            <button class="bad" data-act="reject-kitchen" data-id="${k.id}">Reject</button>
          </div>
        </div>
      `).join('');
    }

    var pendingEvents = eData.events || [];
    var eBadge = $1('#eventPendingCount');
    if (eBadge) {
      eBadge.className = 'badge ' + (pendingEvents.length ? 'pending' : 'approved');
      eBadge.textContent = pendingEvents.length + ' pending';
    }

    var epf = $1('#adminEventsPendingFeed');
    if (!pendingEvents.length) {
      epf.innerHTML = '<div class="card empty"><p class="muted">All chef supper club pop-ups are verified and published.</p></div>';
    } else {
      epf.innerHTML = pendingEvents.map(ev => `
        <div class="card">
          <div class="row" style="align-items:flex-start">
            <div>
              <b class="kt" style="font-size:18px">${esc(ev.title)}</b>
              <div class="muted" style="margin:3px 0 0;font-size:13px">
                ${ICONS.chef} Chef: <b>${esc(ev.chef_name)}</b> (${esc(ev.chef_email || '')}) · ${ICONS.pin} ${esc(ev.kitchen_name)} (${esc(ev.address)})
              </div>
            </div>
            ${B('pending', 'Pending Event Approval')}
          </div>

          <div style="margin:10px 0;font-size:13px;display:flex;gap:14px;flex-wrap:wrap">
            <span>Ticket Price: <b>${fmt(ev.ticket_price)}</b></span>
            <span>Capacity: <b>${ev.capacity} seats</b></span>
            <span>Booking: <b>#${ev.booking_no || 'Shift'}</b></span>
            ${ev.starts_at ? `<span>${ICONS.cal} <b>${new Date(ev.starts_at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</b></span>` : ''}
          </div>

          <div style="font-size:13px;background:var(--surface);padding:10px 14px;border-radius:8px;margin:8px 0;border:1px solid var(--border)">
            <b style="color:var(--accent)">Tasting Menu Preview:</b>
            <div style="margin-top:4px;color:var(--text);line-height:1.4">${esc(ev.menu_description)}</div>
          </div>

          <div class="row act" style="margin-top:14px;gap:8px">
            <button data-act="verify-event" data-id="${ev.id}" style="background:#10b981;border-color:#10b981;color:#fff;font-weight:700">Approve Pop-up Event</button>
            <button class="bad" data-act="reject-event" data-id="${ev.id}">Reject</button>
          </div>
        </div>
      `).join('');
    }

  } catch(err) {
    if (renderIsCurrent(epoch)) toast(err.message);
  }
}

// ── VIEW 7: SIGN IN / REGISTER ──────────────────────────────────────────────
function renderLoginView() {
  var view = $1('#appView');
  view.innerHTML = `
    <div class="hero">
      <h1>Account &amp; Security Portal</h1>
      <p>Connect with Cairo's culinary creators, commercial kitchen network, and secret supper clubs.</p>
    </div>

    ${S.session ? `
      <div class="card row" style="margin-bottom:20px; align-items:center; justify-content:space-between;">
        <div>
          <div class="muted" style="font-size:12px; font-weight:700;">CURRENTLY SIGNED IN AS</div>
          <b style="font-size:18px;">${esc(me())}</b> ${B('approved', role())}
          <div class="muted" style="font-size:12px; margin-top:2px;">Email: ${esc(S.session.email || '')}</div>
        </div>
        <button class="logout-btn" data-act="logout">Sign out</button>
      </div>
    ` : ''}

    <div class="card" style="max-width:480px; margin:0 auto; padding:28px 22px;">
      <!-- Toggle Tabs -->
      <div class="auth-tabs" id="pageAuthTabs">
        <button type="button" class="auth-tab active" data-act="switch-page-auth" data-mode="login">Sign In</button>
        <button type="button" class="auth-tab" data-act="switch-page-auth" data-mode="register">Create Account</button>
      </div>

      <!-- Sign In Form -->
      <form novalidate data-form="page-login" id="pageLoginForm">
        <h2 style="font-size:19px; margin-bottom:4px;">Sign in to your account</h2>
        <p class="muted" style="font-size:13px; margin-bottom:16px;">Access your supper club passes, kitchen shift bookings, or hosting dashboard.</p>

        <label class="auth-field-label">Email Address</label>
        <input name="email" type="email" autocomplete="email" placeholder="you@example.com" required style="margin-bottom:12px;">

        <label class="auth-field-label">Password</label>
        <input name="password" type="password" autocomplete="current-password" placeholder="••••••••" required style="margin-bottom:14px;">

        <div class="msg err" role="alert" hidden></div>
        <button type="submit" class="btn btn-primary" style="width:100%; min-height:46px; font-size:15px; font-weight:700;">Sign In</button>

        <!-- Quick 1-click Demo Accounts Filler -->
        <div class="login-quick-demo-bar">
          <div class="login-quick-demo-title">Or 1-click fill demo credentials:</div>
          <div class="login-quick-demo-btns">
            <button type="button" class="quick-demo-chip" data-act="fill-demo" data-email="attendee@demo.eg" data-pw="password123" title="Fill Diner Mariam">🍽️ Diner</button>
            <button type="button" class="quick-demo-chip" data-act="fill-demo" data-email="chef@demo.eg" data-pw="password123" title="Fill Chef Omar">👨‍🍳 Chef</button>
            <button type="button" class="quick-demo-chip" data-act="fill-demo" data-email="host@demo.eg" data-pw="password123" title="Fill Host Layla">🏠 Host</button>
            <button type="button" class="quick-demo-chip" data-act="fill-demo" data-email="admin@demo.eg" data-pw="password123" title="Fill Platform Admin">⚙️ Admin</button>
          </div>
        </div>
      </form>

      <!-- Register Form -->
      <form novalidate data-form="page-register" id="pageRegisterForm" hidden>
        <h2 style="font-size:19px; margin-bottom:4px;">Create a new account</h2>
        <p class="muted" style="font-size:13px; margin-bottom:16px;">Join Egypt's official shared culinary marketplace.</p>

        <label class="auth-field-label">Full Name</label>
        <input name="name" type="text" autocomplete="name" placeholder="e.g. Layla Hassan" required style="margin-bottom:12px;">

        <label class="auth-field-label">Email Address</label>
        <input name="email" type="email" autocomplete="email" placeholder="you@example.com" required style="margin-bottom:12px;">

        <label class="auth-field-label">Password (min 8 characters)</label>
        <input name="password" type="password" autocomplete="new-password" placeholder="At least 8 characters" required style="margin-bottom:14px;">

        <label class="auth-field-label">I am joining primarily as a:</label>
        <div class="auth-role-picker" style="margin-bottom:16px;">
          <label class="auth-role-opt">
            <input type="radio" name="role" value="attendee" checked>
            <span>🍽️ Diner</span>
          </label>
          <label class="auth-role-opt">
            <input type="radio" name="role" value="chef">
            <span>👨‍🍳 Chef</span>
          </label>
          <label class="auth-role-opt">
            <input type="radio" name="role" value="host">
            <span>🏠 Host</span>
          </label>
        </div>

        <div class="msg err" role="alert" hidden></div>
        <button type="submit" class="btn btn-primary" style="width:100%; min-height:46px; font-size:15px; font-weight:700;">Create Account</button>
      </form>
    </div>
  `;
}

function bCard(b, isHost) {
  var s = by(S.slots, b.slot_id) || { start_time: b.start_time, end_time: b.end_time };
  var kName = b.kitchen_name || (by(S.kitchens, s.kitchen_id || b.kitchen_id) || {}).name || 'Commercial Kitchen Space';
  var num = b.booking_no ? '#' + b.booking_no : '#' + (b.id || '').slice(0, 6);
  var chefLabel = (b.chef_name || b.chef || 'Chef').replace(/^chef\s+/i, '');
  var hrs = slotHours(s);
  var rate = Number(b.hourly_rate || (by(S.kitchens, b.kitchen_id || s.kitchen_id) || {}).hourly_rate || 300);
  var totalPayout = hrs * rate;

  return `
    <div class="card booking-card">
      <div class="row" style="align-items:center">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <b style="font-size:16px">Booking ${num}</b>
          <span class="booking-payout-pill">${hrs} hrs × ${rate} EGP = <b>${fmt(totalPayout)}</b></span>
        </div>
        ${B(b.status)}
      </div>
      <div class="muted" style="margin:8px 0 4px;font-size:13px">
        ${isHost ? `${ICONS.chef} <b>Chef ${esc(chefLabel)}</b> · ` : ''}${ICONS.pin} ${esc(kName)}
      </div>
      <div style="font-size:14px;color:var(--text);margin-top:2px">
        ${ICONS.cal} <b>${fmtSlot(s)}</b> <span class="muted">(${hrs}-hour prep block)</span>
      </div>
      ${isHost && b.status === 'pending' ? `
        <div class="row act" style="margin-top:14px;gap:8px">
          <button data-act="approve" data-id="${b.id}" style="background:#10b981;border-color:#10b981;color:#fff;font-weight:700">Approve Request</button>
          <button class="bad" data-act="decline" data-id="${b.id}">Decline</button>
        </div>
      ` : (!isHost && b.status === 'pending' ? `
        <div style="margin-top:12px;padding:10px 14px;background:var(--card-subtle);border:1px solid var(--line);border-radius:10px;font-size:12.5px">
          <div style="color:var(--warn);font-weight:700;display:flex;align-items:center;gap:6px">
            ⏳ Awaiting Host Approval
          </div>
          <div style="margin-top:4px;color:var(--muted);line-height:1.4">
            The kitchen host reviews and approves requests. <b style="color:var(--text)">Testing the app?</b> Switch to <b>Host</b> in <b>Tester Mode</b> (bottom-right corner) to approve this shift!
          </div>
        </div>
      ` : (!isHost && b.status === 'approved' ? `
        <div style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:10px 14px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.25);border-radius:10px">
          <span style="font-size:12.5px;color:var(--ok);font-weight:700">✓ Shift Approved & Ready for Supper Club</span>
          <button class="nav-cta" data-act="modal-event" style="height:32px;padding:0 14px;font-size:12px">+ Host Pop-up</button>
        </div>
      ` : ''))}
    </div>
  `;
}

// ── ROUTER ──────────────────────────────────────────────────────────────────
function route() {
  var r = getActiveRoute();
  currentRenderEpoch = ++viewEpoch;
  updateNav();

  // Only open the welcome gate on the signed-in → signed-out transition.
  // Re-opening it on every route reset the Register tab while typing.
  var signedIn = !!S.session;
  if (!signedIn && lastAuthState !== false) showWelcomeModal();
  lastAuthState = signedIn;

  var titles = {
    about: 'Platform Guide & About — GhostKitchen Cairo',
    events: 'Pop-ups & Supper Clubs — GhostKitchen Cairo',
    kitchens: 'Commercial Kitchens & Spaces — GhostKitchen Cairo',
    tickets: 'My Dining Passes — GhostKitchen Cairo',
    chef: 'Chef Culinary Hub — GhostKitchen Cairo',
    host: 'Kitchen Host Hub — GhostKitchen Cairo',
    admin: 'Platform Admin Console — GhostKitchen Cairo',
    login: 'Sign In / Register — GhostKitchen Cairo'
  };
  document.title = titles[r] || 'GhostKitchen & Supper Club Cairo';

  if (r === 'about') {
    renderAboutView();
  } else if (r === 'events') {
    renderEventsView();
  } else if (r === 'kitchens') {
    renderKitchensView();
  } else if (r === 'tickets') {
    renderTicketsView();
  } else if (r === 'chef') {
    renderChefView();
  } else if (r === 'host') {
    renderHostView();
  } else if (r === 'admin') {
    renderAdminView();
  } else if (r === 'login') {
    renderLoginView();
  } else {
    renderEventsView();
  }
}

// ── AUTHENTICATION ──────────────────────────────────────────────────────────
async function loginUser(email, password) {
  if (!email || !email.trim()) throw new Error('Please enter your email address.');
  if (!password) throw new Error('Please enter your password.');

  var cleanEmail = email.trim().toLowerCase();
  var data = await api('POST', '/login', { email: cleanEmail, password: password });

  localStorage.setItem('gk_token', data.token);
  S.session = data.user;
  saveSession();
  updateNav();
  toast('Welcome back, ' + data.user.name + '!');

  var modal = document.getElementById('welcomeModal');
  if (modal) modal.classList.add('hidden');

  redirectAfterAuth(data.user.role);
  return data.user;
}

async function registerUser(name, email, password, role) {
  if (!name || name.trim().length < 2) throw new Error('Full name must be at least 2 characters.');
  if (!email || !email.trim()) throw new Error('Please enter your email address.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error('Please enter a valid email address.');
  if (!password || password.length < 8) throw new Error('Password must be at least 8 characters.');

  var cleanEmail = email.trim().toLowerCase();
  var cleanName = name.trim();
  var r = role || 'attendee';

  var data = await api('POST', '/register', {
    name: cleanName,
    email: cleanEmail,
    password: password,
    role: r
  });

  localStorage.setItem('gk_token', data.token);
  S.session = data.user;
  saveSession();
  updateNav();
  toast('Account created! Signed in as ' + data.user.name);

  var modal = document.getElementById('welcomeModal');
  if (modal) modal.classList.add('hidden');

  redirectAfterAuth(data.user.role);
  return data.user;
}

async function loginOrRegister(name, email, password, r) {
  if (name && name.trim()) {
    return registerUser(name, email, password, r);
  }
  return loginUser(email, password);
}

function redirectAfterAuth(r) {
  if (r === 'host') setRoute('#host-dashboard');
  else if (r === 'chef') setRoute('#chef-bookings');
  else if (r === 'admin') setRoute('#admin-console');
  else setRoute('#events');
}

// ── EVENT LISTENERS (CLICKS & ACTIONS) ──────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!S.session) return;
    closeModal();
  }
});

document.addEventListener('click', async e => {
  // Theme toggle
  if (e.target.closest('#themeToggle')) {
    e.preventDefault();
    toggleTheme();
    return;
  }

  // Demo drawer toggle (minimize / expand)
  if (e.target.closest('#demoToggle')) {
    e.preventDefault();
    var d = $1('#demoDrawer');
    if (d) d.classList.toggle('minimized');
    return;
  }
  if (e.target.closest('[data-act="close-demo"]')) {
    e.preventDefault();
    var d = $1('#demoDrawer');
    if (d) d.classList.add('minimized');
    return;
  }
  if (e.target.closest('[data-act="open-tester-tour"]')) {
    e.preventDefault();
    var d = $1('#demoDrawer');
    if (d) {
      d.classList.remove('minimized');
      d.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
    toast('Tester mode active! Pick a persona to explore.');
    return;
  }

  // Switch auth mode on #login page
  if (e.target.closest('[data-act="switch-page-auth"]')) {
    e.preventDefault();
    var authBtn = e.target.closest('[data-act="switch-page-auth"]');
    var authMode = authBtn.dataset.mode;
    document.querySelectorAll('[data-act="switch-page-auth"]').forEach(b => b.classList.toggle('active', b === authBtn));
    var loginF = document.getElementById('pageLoginForm');
    var regF = document.getElementById('pageRegisterForm');
    if (authMode === 'register') {
      if (loginF) loginF.hidden = true;
      if (regF) regF.hidden = false;
    } else {
      if (loginF) loginF.hidden = false;
      if (regF) regF.hidden = true;
    }
    return;
  }

  // 1-click fill demo credentials on #login page
  if (e.target.closest('[data-act="fill-demo"]')) {
    e.preventDefault();
    var demoBtn = e.target.closest('[data-act="fill-demo"]');
    var form = document.getElementById('pageLoginForm');
    if (form) {
      form.email.value = demoBtn.dataset.email;
      form.password.value = demoBtn.dataset.pw;
      toast('Loaded demo credentials for ' + demoBtn.dataset.email.split('@')[0] + '. Click Sign In!');
    }
    return;
  }

  // Toggle "How shift rental works"
  if (e.target.closest('[data-act="toggle-hiw"]')) {
    e.preventDefault();
    var hiw = $1('#hiwSection');
    var btn = e.target.closest('[data-act="toggle-hiw"]');
    if (hiw) {
      hiw.classList.toggle('collapsed');
      if (btn) btn.classList.toggle('active', !hiw.classList.contains('collapsed'));
    }
    return;
  }

  // Modal close
  if (e.target.closest('[data-act="modal-close"]') || e.target.id === 'modalContainer') {
    closeModal();
    return;
  }

  // Print ticket
  if (e.target.closest('[data-act="print-ticket"]')) {
    window.print();
    return;
  }

  var b = e.target.closest('[data-act]');
  if (!b) return;
  var a = b.dataset.act;
  var id = b.dataset.id;

  // Reviewer Demo Persona Switching
  if (a === 'demo') {
    var dRole = b.dataset.role;
    var d = DEMO_USERS[dRole];
    if (d) {
      toast('Switching persona to ' + d.name + ' (' + d.role + ')...');
      try {
        var res = await api('POST', '/demo-login', { role: dRole });
        localStorage.setItem('gk_token', res.token);
        S.session = res.user;
        saveSession();
        updateNav();
        redirectAfterAuth(res.user.role);
      } catch (err) {
        toast('Demo switch failed: ' + err.message);
      }
    }
    return;
  }

  // Diner District Filter
  if (a === 'diner-district') {
    S.dinerDistrict = b.dataset.district;
    updateDinerFiltersUI();
    renderFilteredEvents();
    return;
  }

  // Seat Stepper
  if (a === 'step-down' || a === 'step-up') {
    var stepForm = b.closest('form');
    if (!stepForm) return;
    var inp = stepForm.querySelector('.stepper-val');
    var val = parseInt(inp.value, 10) || 1;
    var max = parseInt(inp.max, 10) || 1;
    if (a === 'step-down' && val > 1) val--;
    if (a === 'step-up' && val < max) val++;
    inp.value = val;
    var btnDown = stepForm.querySelector('[data-act="step-down"]');
    var btnUp = stepForm.querySelector('[data-act="step-up"]');
    if (btnDown) btnDown.disabled = val <= 1;
    if (btnUp) btnUp.disabled = val >= max;
    var tot = stepForm.querySelector('.total');
    if (tot) tot.textContent = fmt(val * (+stepForm.dataset.price || 0));
    return;
  }

  // Cook or Host Call to Action
  if (a === 'open-cook-host') {
    setRoute('#login');
    return;
  }

  // Logout
  if (a === 'logout') {
    localStorage.removeItem('gk_token');
    S.session = null;
    saveSession();
    updateNav();
    toast('Signed out. Please sign in or choose a demo persona.');
    setRoute('#events');
    showWelcomeModal();
    return;
  }

  // Kitchen Filters
  if (a === 'district') {
    S.district = b.dataset.district;
    renderFilteredKitchens();
    updateKitchenFiltersUI();
    return;
  }
  if (a === 'setup') {
    S.setup = b.dataset.setup;
    renderFilteredKitchens();
    updateKitchenFiltersUI();
    return;
  }
  if (a === 'rate') {
    S.maxRate = b.dataset.rate;
    renderFilteredKitchens();
    updateKitchenFiltersUI();
    return;
  }
  if (a === 'filter') {
    var i = S.filters.indexOf(b.dataset.tag);
    i > -1 ? S.filters.splice(i, 1) : S.filters.push(b.dataset.tag);
    renderFilteredKitchens();
    updateKitchenFiltersUI();
    return;
  }
  if (a === 'clearfilter') {
    S.filters = [];
    S.district = 'All';
    S.setup = 'All Setups';
    S.maxRate = 'All Rates';
    S.equipFilter = 'All Equipment';
    S.searchQuery = '';
    var si = $1('#kSearch');
    if (si) si.value = '';
    renderFilteredKitchens();
    updateKitchenFiltersUI();
    return;
  }

  // Kitchen Detail Drawer
  if (a === 'kitchen-detail') {
    openKitchenDetail(id, b.dataset.photo);
    return;
  }

  // Share Event (Native Mobile Web Share API + Clipboard Fallback)
  if (a === 'share-event') {
    var shareTitle = b.dataset.title || 'Cairo Pop-up Supper Club';
    var shareUrl = location.origin + location.pathname + '#events';
    if (navigator.share) {
      navigator.share({
        title: shareTitle,
        text: 'Join me for "' + shareTitle + '" — an exclusive Cairo pop-up supper club:',
        url: shareUrl
      }).catch(() => {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        toast('Supper club link copied to clipboard!');
      }).catch(() => {
        toast('Share link: ' + shareUrl);
      });
    } else {
      toast('Share link: ' + shareUrl);
    }
    return;
  }

  // Toggle Save Event (Bookmark)
  if (a === 'toggle-save-event') {
    e.stopPropagation();
    var addedEv = toggleSaved('event', id);
    toast(addedEv ? 'Saved dinner to your bookmarks!' : 'Removed from saved dinners.');
    renderFilteredEvents();
    updateDinerFiltersUI();
    return;
  }

  // Toggle Saved Diner Filter
  if (a === 'diner-toggle-saved') {
    S.dinerOnlySaved = !S.dinerOnlySaved;
    updateDinerFiltersUI();
    renderFilteredEvents();
    return;
  }

  // Reset All Diner Filters
  if (a === 'reset-diner-filters') {
    S.dinerDistrict = 'All Cairo';
    S.dinerOnlySaved = false;
    S.eventSearchQuery = '';
    S.eventSort = 'soonest';
    var es = $1('#evSearch');
    if (es) es.value = '';
    var ess = $1('#evSortSelect');
    if (ess) ess.value = 'soonest';
    updateDinerFiltersUI();
    renderFilteredEvents();
    return;
  }

  // Toggle Save Kitchen (Bookmark)
  if (a === 'toggle-save-kitchen') {
    e.stopPropagation();
    var addedKt = toggleSaved('kitchen', id);
    toast(addedKt ? 'Saved kitchen to your bookmarks!' : 'Removed from saved kitchens.');
    renderFilteredKitchens();
    updateKitchenFiltersUI();
    return;
  }

  // Toggle Saved Kitchen Filter
  if (a === 'kitchen-toggle-saved') {
    S.kitchenOnlySaved = !S.kitchenOnlySaved;
    updateKitchenFiltersUI();
    renderFilteredKitchens();
    return;
  }

  // View QR Code Modal
  if (a === 'view-qr-modal') {
    openQRModal(b.dataset.ref, b.dataset.title, b.dataset.chef, b.dataset.addr, b.dataset.qty);
    return;
  }

  // Switch Gallery Image in Kitchen Detail Modal
  if (a === 'switch-gallery-img') {
    var src = b.dataset.src;
    var mainImg = $1('#kitchenDetailMainImg');
    if (mainImg && src) {
      mainImg.src = src;
      $$('.gallery-thumbs .thumb-btn').forEach(btn => btn.classList.remove('on'));
      b.classList.add('on');
    }
    return;
  }

  // View Chef Manifest
  if (a === 'view-manifest') {
    openManifestModal(b.dataset.id, b.dataset.title);
    return;
  }

  // Check in guest at the door
  if (a === 'checkin-guest') {
    var tid = b.dataset.ticketId;
    var eid = b.dataset.eventId;
    var etitle = b.dataset.eventTitle;
    try {
      await api('PATCH', '/tickets/' + tid + '/checkin');
      toast('Door check-in status updated!');
      openManifestModal(eid, etitle);
    } catch (err) {
      toast('Check-in error: ' + err.message);
    }
    return;
  }

  // Open Creation Modals
  if (a === 'modal-kitchen') {
    openModal('List a Kitchen Space', `
      <form class="card" novalidate data-form="kitchen" style="border:none;box-shadow:none;padding:0;margin:0">
        <label>Listing Visibility &amp; Type</label>
        <div class="seg" style="margin-bottom:14px">
          <label><input type="radio" name="is_private" value="false" checked><span>🏢 Public Commercial</span></label>
          <label><input type="radio" name="is_private" value="true"><span>🔒 Private Home / Dinner</span></label>
        </div>
        <p id="kitchenPrivacyNote" class="muted" style="font-size:12px;margin:-6px 0 12px">
          Public commercial kitchens require MOH license verification. Private kitchens stay hidden from diners but still require admin approval before chef requests.
        </p>

        <label>Kitchen / Home Venue Name</label>
        <input name="name" type="text" placeholder="e.g. Nile Artisan Culinary Hub or Layla's Zamalek Home" required>

        <label>Street Address &amp; District</label>
        <input name="address" type="text" placeholder="e.g. 14 Kasr El Aini, Garden City, Cairo" required>

        <div class="grid2" id="commercialKitchenFields">
          <div>
            <label>MOH Permit / License</label>
            <input name="license_info" type="text" placeholder="e.g. LIC-9281 · Health Ministry" required>
          </div>
          <div>
            <label>Hourly Rate (EGP)</label>
            <input name="hourly_rate" type="number" placeholder="320" min="150" value="300" required>
          </div>
        </div>

        <label>Available Equipment (comma separated)</label>
        <input name="equip" type="text" placeholder="Gas range, Oven, Prep counter, Walk-in chiller">

        <div class="msg err" role="alert" hidden></div>
        <button type="submit" id="kitchenSubmitBtn" style="width:100%;margin-top:10px">Submit for License Verification</button>
      </form>
    `);
    return;
  }

  if (a === 'modal-private-request') {
    var allK = S.kitchens || [];
    var privK = allK.filter(k => k.is_private && k.verification_status === 'verified');
    var preKId = b.dataset.kitchenId || (privK[0] ? privK[0].id : '');
    var preKitchen = allK.find(k => k.id === preKId);

    var d = new Date();
    d.setDate(d.getDate() + 2);
    var defDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T19:00`;

    openModal('Request a Private Chef (Home / Private Dinner)', `
      <form class="card" novalidate data-form="private-request" style="border:none;box-shadow:none;padding:0;margin:0">
        <p class="muted" style="font-size:12.5px;margin:0 0 12px;padding:8px 10px;background:rgba(139,92,246,0.08);border:1px solid rgba(139,92,246,0.25);border-radius:8px">
          🔒 <b>Private Listing:</b> This request is visible only to you and verified Guest Chefs — it will <b>never</b> appear to normal diners.
        </p>

        ${privK.length ? `
          <label>Select Your Private Kitchen (Optional)</label>
          <select name="kitchen_id" id="privReqKitchenSelect">
            <option value="">-- Enter Custom Home / Venue Address --</option>
            ${privK.map(k => '<option value="' + k.id + '" data-addr="' + esc(k.address) + '"' + (k.id === preKId ? ' selected' : '') + '>🔒 ' + esc(k.name) + '</option>').join('')}
          </select>
        ` : '<input type="hidden" name="kitchen_id" value="">'}

        <div class="grid2">
          <div>
            <label>Dinner Date &amp; Time</label>
            <input name="event_date" type="datetime-local" value="${defDate}" required>
          </div>
          <div>
            <label>Number of Guests</label>
            <input name="guest_count" type="number" value="8" min="1" max="100" required>
          </div>
        </div>

        <div class="grid2">
          <div>
            <label>District</label>
            <input name="district" type="text" placeholder="e.g. Zamalek, Maadi, New Cairo" value="${preKitchen ? esc((preKitchen.address.split(',').slice(-2, -1)[0] || 'Cairo').trim()) : ''}" required>
          </div>
          <div>
            <label>Budget Offer (EGP, optional)</label>
            <input name="budget_offer" type="number" placeholder="e.g. 4500" min="200">
          </div>
        </div>

        <label>Full Home / Private Venue Address</label>
        <input name="address" type="text" placeholder="e.g. 12 Brazil St, Apt 4, Zamalek, Cairo" value="${preKitchen ? esc(preKitchen.address) : ''}" required>

        <label>Cuisine &amp; Menu Preference</label>
        <input name="cuisine_preference" type="text" placeholder="e.g. 5-Course Modern Levantine Tasting Menu" required>

        <label>Dietary Notes / Special Instructions (Optional)</label>
        <textarea name="dietary_notes" rows="2" placeholder="e.g. 2 vegetarian guests, no shellfish, kitchen has 4-burner gas stove"></textarea>

        <div class="msg err" role="alert" hidden></div>
        <button type="submit" style="width:100%;margin-top:10px">Send Private Chef Request</button>
      </form>
    `);
    return;
  }

  if (a === 'modal-slot') {
    var kitchens = S.kitchens || [];
    if (!kitchens.length) {
      toast('Please list a kitchen before scheduling availability slots.');
      return;
    }
    var preselectedKitchenId = b.dataset.kitchenId || (kitchens[0] ? kitchens[0].id : '');

    // Default to tomorrow 10:00 to 14:00 (clean top-of-hour block)
    var d = new Date();
    d.setDate(d.getDate() + 1);
    var yyyy = d.getFullYear();
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    var defStart = `${yyyy}-${mm}-${dd}T10:00`;
    var defEnd = `${yyyy}-${mm}-${dd}T14:00`;

    openModal('Add Availability Shift Slot', `
      <form class="card" novalidate data-form="slot" style="border:none;box-shadow:none;padding:0;margin:0">
        <label>Select Commercial Kitchen</label>
        <select name="kitchen_id">
          ${kitchens.map(k => '<option value="' + k.id + '"' + (k.id === preselectedKitchenId ? ' selected' : '') + '>' + esc(k.name) + '</option>').join('')}
        </select>

        <div class="grid2">
          <div>
            <label>Start Time (Shift Start)</label>
            <input name="start_time" type="datetime-local" value="${defStart}" required>
          </div>
          <div>
            <label>End Time (Shift End)</label>
            <input name="end_time" type="datetime-local" value="${defEnd}" required>
          </div>
        </div>

        <div class="msg err" role="alert" hidden></div>
        <button type="submit" style="width:100%;margin-top:14px">Publish Availability Slot</button>
      </form>
    `);
    return;
  }

  if (a === 'filter-host-requests') {
    S.hostBookingTab = b.dataset.tab;
    renderHostRequestsFeed();

    var hprf = $1('#hostPrivateRequestsFeed');
    if (hprf) {
      if (!S.privateRequests.length) {
        hprf.innerHTML = `
          <div class="card empty" style="text-align:center;padding:28px 20px">
            <p class="muted">No private chef requests yet. Create a private kitchen or request a chef to cook at your home or private dinner (never shown to normal diners).</p>
            <button class="nav-cta" data-act="modal-private-request" style="margin-top:10px">👨‍🍳 Request a Private Chef</button>
          </div>
        `;
      } else {
        hprf.innerHTML = S.privateRequests.map(hostPrivateRequestCard).join('');
      }
    }
    return;
  }

  if (a === 'modal-event') {
    if (!S.bookings || !S.bookings.length) {
      try {
        var bRes = await api('GET', '/bookings');
        S.bookings = bRes.bookings || [];
      } catch (err) {}
    }
    var approvedBookings = (S.bookings || []).filter(b => b.status === 'approved');
    if (!approvedBookings.length) {
      toast('You need an approved kitchen shift before publishing a pop-up dinner.');
      setRoute('#kitchens');
      return;
    }
    openModal('Publish Pop-up Supper Club Dinner', `
      <form class="card" novalidate data-form="event" style="border:none;box-shadow:none;padding:0;margin:0">
        <label>Select Approved Kitchen Shift</label>
        <select name="booking_id">
          ${approvedBookings.map(b => '<option value="' + b.id + '">#' + (b.booking_no || b.id.slice(0, 6)) + ' · ' + esc(b.kitchen_name || 'Kitchen') + '</option>').join('')}
        </select>

        <label>Pop-up Title & Theme</label>
        <input name="title" type="text" placeholder="e.g. Modern Cairo: 5-Course Nile Tasting Menu" required>

        <label>Menu Description & Concept</label>
        <textarea name="menu_description" rows="3" placeholder="Describe the courses, seasonal ingredients, and atmosphere..." required></textarea>

        <div class="grid2">
          <div>
            <label>Ticket Price (EGP)</label>
            <input name="ticket_price" type="number" value="450" min="50" required>
          </div>
          <div>
            <label>Guest Capacity (Seats)</label>
            <input name="capacity" type="number" value="16" min="1" required>
          </div>
        </div>

        <div class="msg err" role="alert" hidden></div>
        <button type="submit" style="width:100%;margin-top:10px">Publish Pop-up Event</button>
      </form>
    `);
    return;
  }

  // Live Backend Mutations
  try {
    if (a === 'request') {
      if (b.disabled) return;
      b.disabled = true;
      var origText = b.textContent;
      b.textContent = 'Requesting…';
      try {
        if (role() !== 'chef') {
          toast('Chef account required. Switching to Chef persona...');
          var demoRes = await api('POST', '/demo-login', { role: 'chef' });
          localStorage.setItem('gk_token', demoRes.token);
          S.session = demoRes.user;
          saveSession();
          updateNav();
        }
        var bkRes = await api('POST', '/bookings', { slot_id: id });
        if (bkRes && bkRes.booking) {
          S.bookings = (S.bookings || []).concat([bkRes.booking]);
        }
        toast('Booking request sent! Host can now approve it.');
        closeModal();
        route();
      } catch (reqErr) {
        if (reqErr.message && reqErr.message.toLowerCase().includes('already requested')) {
          try {
            var latestB = await api('GET', '/bookings');
            S.bookings = latestB.bookings || S.bookings;
          } catch (_) {}
          var existingBk = (S.bookings || []).find(x => x.slot_id === id);
          var st = existingBk ? existingBk.status : 'pending';
          b.outerHTML = B(st, 'Request ' + st);
          toast('You already requested this shift (Status: ' + st + ').');
        } else {
          b.disabled = false;
          b.textContent = origText;
          toast('Action error: ' + reqErr.message);
        }
      }
    } else if (a === 'approve' && role() === 'host') {
      await api('PATCH', '/bookings/' + id + '/approve');
      toast('Chef booking approved!');
      route();
    } else if (a === 'decline' && role() === 'host') {
      await api('PATCH', '/bookings/' + id + '/decline');
      toast('Booking declined.');
      route();
    } else if ((a === 'verify' || a === 'verify-kitchen') && role() === 'admin') {
      await api('PATCH', '/kitchens/' + id + '/verify');
      toast('Commercial kitchen license approved!');
      route();
    } else if ((a === 'reject' || a === 'reject-kitchen') && role() === 'admin') {
      await api('PATCH', '/kitchens/' + id + '/reject');
      toast('Kitchen license rejected.');
      route();
    } else if (a === 'verify-event' && role() === 'admin') {
      await api('PATCH', '/events/' + id + '/verify');
      toast('Supper club pop-up approved and published!');
      route();
    } else if (a === 'reject-event' && role() === 'admin') {
      await api('PATCH', '/events/' + id + '/reject');
      toast('Pop-up event rejected.');
      route();
    } else if (a === 'quick-verify-event') {
      try {
        toast('Approving pop-up event via admin credentials...');
        var adminAuth = await api('POST', '/demo-login', { role: 'admin' });
        await api('PATCH', '/events/' + id + '/verify', null, adminAuth.token);
        toast('Supper club pop-up approved and published live!');
        route();
      } catch (err) {
        toast('Quick approve error: ' + err.message);
      }
    } else if (a === 'chef-toggle-private-only' && role() === 'chef') {
      S.chefPrivateOnly = !S.chefPrivateOnly;
      renderChefView();
    } else if (a === 'accept-private-request' && role() === 'chef') {
      await api('PATCH', '/private-requests/' + id + '/accept', {});
      toast('Private dinner accepted! Full venue address is now unlocked.');
      route();
    } else if (a === 'complete-private-request') {
      await api('PATCH', '/private-requests/' + id + '/complete', {});
      toast('Private dinner marked as completed!');
      route();
    } else if (a === 'cancel-private-request' && role() === 'host') {
      await api('DELETE', '/private-requests/' + id);
      toast('Private chef request cancelled.');
      route();
    } else if (a === 'quick-verify-kitchen') {
      try {
        toast('Verifying kitchen license via admin credentials...');
        var adminAuth = await api('POST', '/demo-login', { role: 'admin' });
        await api('PATCH', '/kitchens/' + id + '/verify', null, adminAuth.token);
        toast('Kitchen license verified and listed publicly!');
        route();
      } catch (err) {
        toast('Quick verify error: ' + err.message);
      }
    }
  } catch (err) {
    toast('Action error: ' + err.message);
  }
});

// ── FORM SUBMISSIONS ────────────────────────────────────────────────────────
function fail(f, m, el) {
  var er = $1('.msg.err', f);
  if (er) { er.textContent = m; er.hidden = false; }
  toast(m);
  if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); }
}

document.addEventListener('submit', async e => {
  var f = e.target.closest('form');
  if (!f) return;
  // The welcome modal has its own async submit handler. Running the global
  // handler too re-enables its button while login is still in flight.
  if (f.closest('#welcomeModal')) return;
  e.preventDefault();

  var subBtn = f.querySelector('button[type="submit"]');
  if (subBtn) {
    subBtn.disabled = true;
    subBtn.style.opacity = '0.6';
  }

  var er = $1('.msg.err', f);
  if (er) er.hidden = true;
  f.querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));

  var t = f.dataset.form, x = f.elements, v = n => (x[n] ? x[n].value.trim() : '');

  try {
    if (t === 'login' || t === 'page-login') {
      if (!v('email')) return fail(f, 'Please enter your email.', x.email);
      if (!v('password')) return fail(f, 'Please enter your password.', x.password);
      await loginUser(v('email'), v('password'));
    }
    else if (t === 'page-register') {
      if (!v('name') || v('name').length < 2) return fail(f, 'Please enter your full name (min 2 characters).', x.name);
      if (!v('email')) return fail(f, 'Please enter your email.', x.email);
      if (!v('password') || v('password').length < 8) return fail(f, 'Password must be at least 8 characters.', x.password);
      var r = f.querySelector('input[name="role"]:checked')?.value || 'attendee';
      await registerUser(v('name'), v('email'), v('password'), r);
    }
    else if (t === 'kitchen') {
      var isPriv = f.querySelector('input[name="is_private"]:checked')?.value === 'true';
      if (!v('name') || v('name').length < 4) return fail(f, 'Kitchen name must be at least 4 characters.', x.name);
      if (!v('address') || v('address').length < 8) return fail(f, 'Full street address and district required (min 8 chars).', x.address);
      if (!isPriv) {
        if (!v('license_info') || v('license_info').length < 4) return fail(f, 'MOH License/permit must be at least 4 characters.', x.license_info);
        if (!(+x.hourly_rate.value >= 150)) return fail(f, 'Hourly rate must be at least 150 EGP for commercial facilities.', x.hourly_rate);
      }

      var equipArr = v('equip') ? v('equip').split(',').map(s => s.trim()).filter(Boolean) : [];
      await api('POST', '/kitchens', {
        name: v('name'),
        address: v('address'),
        hourly_rate: isPriv ? (+x.hourly_rate.value || 250) : +x.hourly_rate.value,
        license_info: isPriv ? (v('license_info') || 'Private Residence / Home Kitchen') : v('license_info'),
        equipment: equipArr,
        is_private: isPriv
      });
      closeModal();
      toast(isPriv
        ? 'Private kitchen submitted! Awaiting admin approval before chef requests.'
        : 'Kitchen submitted! Awaiting administrator license verification before public listing.');
      route();
    }
    else if (t === 'private-request') {
      if (!x.event_date.value) return fail(f, 'Choose a dinner date and time.', x.event_date);
      var reqDate = new Date(x.event_date.value);
      if (isNaN(reqDate.getTime()) || reqDate <= new Date()) return fail(f, 'Dinner date must be in the future.', x.event_date);
      if (!(+x.guest_count.value >= 1)) return fail(f, 'Guest count must be at least 1.', x.guest_count);
      if (!v('district') || v('district').length < 2) return fail(f, 'District is required.', x.district);
      if (!v('address') || v('address').length < 6) return fail(f, 'Full address is required (min 6 chars).', x.address);
      if (!v('cuisine_preference') || v('cuisine_preference').length < 3) return fail(f, 'Cuisine preference is required.', x.cuisine_preference);

      await api('POST', '/private-requests', {
        kitchen_id: x.kitchen_id && x.kitchen_id.value ? x.kitchen_id.value : null,
        event_date: reqDate.toISOString(),
        guest_count: parseInt(x.guest_count.value, 10),
        district: v('district'),
        address: v('address'),
        cuisine_preference: v('cuisine_preference'),
        dietary_notes: v('dietary_notes') || null,
        budget_offer: x.budget_offer && x.budget_offer.value ? +x.budget_offer.value : null
      });
      closeModal();
      toast('Private chef request sent! Guest chefs can now accept your dinner.');
      route();
    }
    else if (t === 'slot') {
      if (!x.start_time.value || !x.end_time.value) return fail(f, 'Choose start and end times.');
      var a = new Date(x.start_time.value), z = new Date(x.end_time.value);
      if (z <= a) return fail(f, 'End time must be after start time.', x.end_time);

      await api('POST', '/slots', {
        kitchen_id: x.kitchen_id.value,
        start_time: a.toISOString(),
        end_time: z.toISOString()
      });
      closeModal();
      toast('Availability slot published!');
      route();
    }
    else if (t === 'event') {
      if (!v('title')) return fail(f, 'Event title is required.', x.title);
      if (!v('menu_description')) return fail(f, 'Menu description is required.', x.menu_description);
      if (!(+x.ticket_price.value > 0)) return fail(f, 'Enter a valid ticket price.', x.ticket_price);
      if (!(+x.capacity.value >= 1)) return fail(f, 'Capacity must be at least 1.', x.capacity);

      await api('POST', '/events', {
        booking_id: x.booking_id.value,
        title: v('title'),
        menu_description: v('menu_description'),
        ticket_price: +x.ticket_price.value,
        capacity: +x.capacity.value
      });
      closeModal();
      toast('Pop-up dinner published! Check Supper Clubs to view it live.');
      setRoute('#chef-bookings');
    }
    else if (t === 'reserve') {
      if (role() === 'guest') {
        toast('Please sign in or select a guest demo role to reserve.');
        setRoute('#login');
        return;
      }
      var q = x.quantity, n = parseInt(q.value, 10), left = +f.dataset.left;
      if (!q.value.trim() || isNaN(n) || n < 1) return fail(f, 'Enter how many seats you would like to reserve.', q);
      if (n > left) return fail(f, 'Only ' + left + ' seats remain.', q);

      var notes = x.dietary_notes ? x.dietary_notes.value.trim() : '';
      var res = await api('POST', '/tickets', {
        event_id: f.dataset.id,
        quantity: n,
        dietary_notes: notes || null
      });
      flash = { id: f.dataset.id, text: n + (n > 1 ? ' seats' : ' seat') + ' for ' + fmt(res.ticket.total_price) };
      toast('Seats reserved! Ticket confirmation #T-' + res.ticket.ref_no);
      route();
    }
  } catch (err) {
    fail(f, err.message);
  } finally {
    if (subBtn) {
      subBtn.disabled = false;
      subBtn.style.opacity = '';
    }
  }
});

// ── REAL-TIME SEARCH & TICKET PRICING ───────────────────────────────────────
var searchTimeout = null;
document.addEventListener('input', e => {
  if (e.target.id === 'evSearch') {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      S.eventSearchQuery = e.target.value;
      renderFilteredEvents();
    }, 150);
    return;
  }

  if (e.target.id === 'kSearch') {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      S.searchQuery = e.target.value;
      renderFilteredKitchens();
    }, 150);
    return;
  }

  var q = e.target;
  if (q.name !== 'quantity') return;
  var f = q.form, n = Math.max(0, parseInt(q.value, 10) || 0);
  var tot = $1('.total', f);
  if (tot) tot.textContent = fmt(n * (+f.dataset.price || 0));
  q.removeAttribute('aria-invalid');
  var er = $1('.msg.err', f);
  if (er) er.hidden = true;
});

document.addEventListener('change', e => {
  if (e.target.id === 'evSortSelect') {
    S.eventSort = e.target.value;
    renderFilteredEvents();
    return;
  } else if (e.target.id === 'kSetupSelect') {
    S.setup = e.target.value;
    renderFilteredKitchens();
    updateKitchenFiltersUI();
  } else if (e.target.id === 'kRateSelect') {
    S.maxRate = e.target.value;
    renderFilteredKitchens();
    updateKitchenFiltersUI();
  } else if (e.target.id === 'kEquipSelect') {
    S.equipFilter = e.target.value;
    renderFilteredKitchens();
    updateKitchenFiltersUI();
  } else if (e.target.name === 'is_private') {
    var isPriv = e.target.value === 'true';
    var commFields = $1('#commercialKitchenFields');
    var note = $1('#kitchenPrivacyNote');
    var subBtn = $1('#kitchenSubmitBtn');
    if (commFields) commFields.style.display = isPriv ? 'none' : '';
    if (note) {
      note.textContent = isPriv
        ? 'Private home/dinner kitchens are hidden from normal diners and require admin approval before requesting a private chef.'
        : 'Public commercial kitchens require MOH license verification and appear in the Chef directory.';
    }
    if (subBtn) subBtn.textContent = isPriv ? 'Create Private Kitchen' : 'Submit for License Verification';
  } else if (e.target.id === 'privReqKitchenSelect') {
    var opt = e.target.selectedOptions && e.target.selectedOptions[0];
    var f = e.target.form;
    if (opt && opt.dataset.addr && f) {
      f.address.value = opt.dataset.addr;
      var parts = opt.dataset.addr.split(',');
      if (parts.length > 1) {
        f.district.value = (parts[parts.length - 2] || parts[parts.length - 1] || '').trim();
      }
    }
  }
});

// ── WELCOME MODAL ───────────────────────────────────────────────────────────
function showWelcomeModal(force) {
  var modal = document.getElementById('welcomeModal');
  if (!modal) return;
  // Don't wipe the form a guest is typing in when another route event fires.
  if (!force && !modal.classList.contains('hidden')) return;
  modal.classList.remove('hidden');

  // Reset error alerts
  modal.querySelectorAll('.welcome-err').forEach(el => { el.hidden = true; el.textContent = ''; });

  // Default to Sign In tab
  var loginTab = modal.querySelector('[data-auth-tab="login"]');
  var regTab = modal.querySelector('[data-auth-tab="register"]');
  var loginF = document.getElementById('welcomeLoginForm');
  var regF = document.getElementById('welcomeRegisterForm');
  if (loginTab) loginTab.classList.add('active');
  if (regTab) regTab.classList.remove('active');
  if (loginF) loginF.hidden = false;
  if (regF) regF.hidden = true;
}

function initWelcomeModal() {
  var modal = document.getElementById('welcomeModal');
  if (!modal) return;

  // Only show when there is no active session
  if (S.session) {
    modal.classList.add('hidden');
    return;
  }
  showWelcomeModal();

  // Backdrop click feedback when unauthenticated (forces user to choose an option)
  modal.addEventListener('click', function(e) {
    if (e.target === modal && !S.session) {
      var card = modal.querySelector('.welcome-card');
      if (card) {
        card.classList.remove('shake-attention');
        void card.offsetWidth;
        card.classList.add('shake-attention');
      }
    }
  });

  // Handle Tab Switch (Sign In vs Create Account)
  modal.querySelectorAll('.welcome-tab').forEach(tab => {
    tab.addEventListener('click', function() {
      var mode = this.dataset.authTab;
      modal.querySelectorAll('.welcome-tab').forEach(t => t.classList.toggle('active', t === this));
      var loginF = document.getElementById('welcomeLoginForm');
      var regF = document.getElementById('welcomeRegisterForm');
      if (mode === 'register') {
        if (loginF) loginF.hidden = true;
        if (regF) regF.hidden = false;
      } else {
        if (loginF) loginF.hidden = false;
        if (regF) regF.hidden = true;
      }
    });
  });

  // Sign-in and Register form submission
  modal.addEventListener('submit', async function(e) {
    var f = e.target;
    var t = f.dataset.form;
    if (t !== 'welcome-login' && t !== 'welcome-register') return;
    e.preventDefault();

    var errEl = f.querySelector('.welcome-err');
    var subBtn = f.querySelector('.welcome-submit');

    if (t === 'welcome-login') {
      var email = f.email.value.trim();
      var password = f.password.value;

      if (!email) { showWelcomeErr(errEl, 'Please enter your email.'); return; }
      if (!password) { showWelcomeErr(errEl, 'Please enter your password.'); return; }

      subBtn.disabled = true;
      subBtn.textContent = 'Signing in…';
      errEl.hidden = true;

      try {
        await loginUser(email, password);
        modal.classList.add('hidden');
      } catch (err) {
        showWelcomeErr(errEl, err.message || 'Invalid email or password.');
      } finally {
        subBtn.disabled = false;
        subBtn.textContent = 'Sign In';
      }
    } else if (t === 'welcome-register') {
      var name = f.name.value.trim();
      var regEmail = f.email.value.trim();
      var regPw = f.password.value;
      var roleEl = f.querySelector('input[name="welcomeRole"]:checked');
      var r = roleEl ? roleEl.value : 'attendee';

      if (!name || name.length < 2) { showWelcomeErr(errEl, 'Please enter your full name (min 2 chars).'); return; }
      if (!regEmail) { showWelcomeErr(errEl, 'Please enter your email.'); return; }
      if (!regPw || regPw.length < 8) { showWelcomeErr(errEl, 'Password must be at least 8 characters.'); return; }

      subBtn.disabled = true;
      subBtn.textContent = 'Creating account…';
      errEl.hidden = true;

      try {
        await registerUser(name, regEmail, regPw, r);
        modal.classList.add('hidden');
      } catch (err) {
        showWelcomeErr(errEl, err.message || 'Registration failed.');
      } finally {
        subBtn.disabled = false;
        subBtn.textContent = 'Create Account';
      }
    }
  });

  // Click handlers (demo personas)
  modal.addEventListener('click', async function(e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var act = btn.dataset.act;

    // Demo persona buttons
    if (act === 'welcome-demo') {
      var dRole = btn.dataset.role;
      var d = DEMO_USERS[dRole];
      if (!d) return;

      btn.classList.add('loading');
      var labelEl = btn.querySelector('.demo-label');
      if (labelEl) labelEl.textContent = '…';

      try {
        var res = await api('POST', '/demo-login', { role: dRole });
        localStorage.setItem('gk_token', res.token);
        S.session = res.user;
        saveSession();
        updateNav();
        modal.classList.add('hidden');
        toast('Welcome, ' + res.user.name + '! Exploring as ' + d.role + '.');
        redirectAfterAuth(res.user.role);
      } catch (err) {
        toast('Demo login failed: ' + err.message, 'err');
      } finally {
        btn.classList.remove('loading');
        if (labelEl) labelEl.textContent = d.role.charAt(0).toUpperCase() + d.role.slice(1);
      }
    }
  });
}

function showWelcomeErr(el, msg) {
  el.textContent = msg;
  el.hidden = false;
}

// ── INITIALIZE ──────────────────────────────────────────────────────────────
initSession();
initTheme();
initWelcomeModal();

// The saved session in localStorage can be stale (e.g. after switching demo
// roles in another tab). Wait for /me to confirm who is actually signed in
// before routing, otherwise role guards redirect to the wrong page.
window.addEventListener('hashchange', () => { if (bootReady) route(); });
window.addEventListener('popstate', () => { if (bootReady) route(); });
var storageTimer;
window.addEventListener('storage', e => {
  if (e.key && e.key.indexOf('gk_') !== 0) return;
  // gk_token and gk_state_v4 are written together; coalesce the two events.
  clearTimeout(storageTimer);
  storageTimer = setTimeout(() => { initSession(); if (bootReady) route(); }, 80);
});

verifyTokenOnStartup().finally(() => {
  bootReady = true;
  route();
});

})();
