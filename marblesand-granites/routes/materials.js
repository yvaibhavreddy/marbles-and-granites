const express = require('express');
const db = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

const VALID_CATEGORIES = ['marble', 'granite'];

// GET /api/materials?category=marble
router.get('/', (req, res) => {
  const { category } = req.query;

  let rows;
  if (category) {
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
    }
    rows = db.prepare('SELECT * FROM materials WHERE category = ? ORDER BY sort_order, id').all(category);
  } else {
    rows = db.prepare('SELECT * FROM materials ORDER BY sort_order, id').all();
  }

  res.json({ data: rows });
});

// GET /api/materials/:id
router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM materials WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Material not found.' });
  res.json({ data: row });
});

// POST /api/materials  (admin)
router.post('/', requireAdmin, (req, res) => {
  const { name, category, origin = '', description = '', image_url = '', featured = 0, sort_order = 0 } = req.body;

  if (!name || !category) {
    return res.status(400).json({ error: 'name and category are required.' });
  }
  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
  }

  const info = db.prepare(`
    INSERT INTO materials (name, category, origin, description, image_url, featured, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(name, category, origin, description, image_url, featured ? 1 : 0, sort_order);

  const created = db.prepare('SELECT * FROM materials WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ data: created });
});

// PUT /api/materials/:id  (admin)
router.put('/:id', requireAdmin, (req, res) => {
  const existing = db.prepare('SELECT * FROM materials WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Material not found.' });

  const {
    name = existing.name,
    category = existing.category,
    origin = existing.origin,
    description = existing.description,
    image_url = existing.image_url,
    featured = existing.featured,
    sort_order = existing.sort_order
  } = req.body;

  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
  }

  db.prepare(`
    UPDATE materials
    SET name = ?, category = ?, origin = ?, description = ?, image_url = ?, featured = ?, sort_order = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(name, category, origin, description, image_url, featured ? 1 : 0, sort_order, req.params.id);

  const updated = db.prepare('SELECT * FROM materials WHERE id = ?').get(req.params.id);
  res.json({ data: updated });
});

// DELETE /api/materials/:id  (admin)
router.delete('/:id', requireAdmin, (req, res) => {
  const info = db.prepare('DELETE FROM materials WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Material not found.' });
  res.status(204).send();
});

module.exports = router;
