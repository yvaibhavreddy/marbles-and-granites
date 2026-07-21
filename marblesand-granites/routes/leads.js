const express = require('express');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

const VALID_STATUSES = ['new', 'contacted', 'quoted', 'closed'];

// Basic abuse protection on the public submission endpoint.
const leadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this device. Please try again later.' }
});

const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/leads  (public — contact / quote form submission)
router.post('/', leadLimiter, (req, res) => {
  const { name, phone, email = '', material_interest = '', message = '' } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'A valid name is required.' });
  }
  if (!phone || !PHONE_RE.test(phone)) {
    return res.status(400).json({ error: 'A valid phone number is required.' });
  }
  if (email && !EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Email address looks invalid.' });
  }

  const info = db.prepare(`
    INSERT INTO leads (name, phone, email, material_interest, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(name.trim(), phone.trim(), email.trim(), material_interest.trim(), message.trim());

  const created = db.prepare('SELECT * FROM leads WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ data: created, message: 'Thanks — we will get back to you shortly.' });
});

// GET /api/leads  (admin — list, optional ?status= filter)
router.get('/', requireAdmin, (req, res) => {
  const { status } = req.query;

  let rows;
  if (status) {
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(', ')}` });
    }
    rows = db.prepare('SELECT * FROM leads WHERE status = ? ORDER BY created_at DESC').all(status);
  } else {
    rows = db.prepare('SELECT * FROM leads ORDER BY created_at DESC').all();
  }

  res.json({ data: rows });
});

// PATCH /api/leads/:id  (admin — update status)
router.patch('/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Lead not found.' });

  const { status } = req.body;
  if (!status || !VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(', ')}` });
  }

  db.prepare(`UPDATE leads SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(status, req.params.id);

  const updated = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
  res.json({ data: updated });
});

// DELETE /api/leads/:id  (admin)
router.delete('/:id', requireAdmin, (req, res) => {
  const info = db.prepare('DELETE FROM leads WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Lead not found.' });
  res.status(204).send();
});

module.exports = router;
