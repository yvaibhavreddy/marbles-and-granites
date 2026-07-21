require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

require('./db'); // initializes the database and applies schema on boot

const materialsRouter = require('./routes/materials');
const galleryRouter = require('./routes/gallery');
const leadsRouter = require('./routes/leads');
const adminRouter = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3001;

// Frontend and API are served from the same origin, so CORS is only needed
// if you ever split them again (e.g. a separate dev server on another port).
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);

if (allowedOrigins.length) {
  app.use(cors({ origin: allowedOrigins }));
}

app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Each router mixes public and admin-only endpoints; admin routes are
// individually protected by requireAdmin inside the router itself.
app.use('/api/materials', materialsRouter);
app.use('/api/gallery', galleryRouter);
app.use('/api/leads', leadsRouter);
app.use('/api/admin', adminRouter); // POST /api/admin/login

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found.' });
  next();
});

// eslint-disable-next-line no-unused-vars
app.use('/api', (err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

// Serve the website itself (index.html, admin.html, styles, scripts).
app.use(express.static(path.join(__dirname, 'public')));

if (!process.env.JWT_SECRET || !process.env.ADMIN_PASSWORD_HASH) {
  console.warn('\n⚠️  Missing JWT_SECRET or ADMIN_PASSWORD_HASH in .env — admin login will fail. See .env.example.\n');
}

app.listen(PORT, () => {
  console.log(`Maheshwari Marbles & Granites running at http://localhost:${PORT}`);
  console.log(`Staff dashboard at http://localhost:${PORT}/admin.html`);
});
