const express = require('express');
const db = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

const VALID_CATEGORIES = ['residential', 'commercial', 'temple', 'slab', 'general'];

// GET /api/gallery?category=residential
router.get('/', (req, res) => {
  const { category } = req.query;

  let rows;
  if (category) {
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
    }
    rows = db.prepare('SELECT * FROM gallery WHERE category = ? ORDER BY sort_order, id').all(category);
  } else {
    rows = db.prepare('SELECT * FROM gallery ORDER BY sort_order, id').all();
  }

  res.json({ data: rows });
});

// POST /api/gallery  (admin)
router.post('/', requireAdmin, (req, res) => {
  const { title, category = 'general', image_url, sort_order = 0 } = req.body;

  if (!title || !image_url) {
    return res.status(400).json({ error: 'title and image_url are required.' });
  }
  if (!VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
  }

  const info = db.prepare(`
    INSERT INTO gallery (title, category, image_url, sort_order)
    VALUES (?, ?, ?, ?)
  `).run(title, category, image_url, sort_order);

  const created = db.prepare('SELECT * FROM gallery WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ data: created });
});

// DELETE /api/gallery/:id  (admin)
router.delete('/:id', requireAdmin, (req, res) => {
  const info = db.prepare('DELETE FROM gallery WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Gallery item not found.' });
  res.status(204).send();
});

module.exports = router;
