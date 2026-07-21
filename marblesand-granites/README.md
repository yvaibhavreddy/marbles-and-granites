# Maheshwari Marbles & Granites — Website

One project, one server: the site (frontend), the API (backend), and the
database all run together with a single command.

```
maheshwari-marbles-granites/
├── server.js         Express server — serves the site AND the API
├── db/                Database setup, schema, and seed data
├── routes/            API endpoints (materials, gallery, leads, admin login)
├── middleware/         Admin auth check
├── public/             The website itself (index.html, admin.html, css, js)
├── package.json
└── .env.example
```

## Setup (do this once)

Open a terminal **in this folder** and run:

```bash
npm install
```

Then copy the example environment file:

- **Mac/Linux:** `cp .env.example .env`
- **Windows (PowerShell):** `copy .env.example .env`

Open the new `.env` file and set two things:

1. **`JWT_SECRET`** — a random string used to sign login sessions. Generate
   one by running:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   Copy the output into `.env` as `JWT_SECRET=...`.

2. **`ADMIN_PASSWORD_HASH`** — the `.env.example` file ships with a default
   hash for the password `changeme123`, so you can start with that and
   change it later. To set your own password, run:
   ```bash
   node -e "console.log(require('bcryptjs').hashSync('your-new-password', 10))"
   ```
   and paste the result in as `ADMIN_PASSWORD_HASH=...`.

Load the starter content into the database (materials + gallery placeholders):

```bash
npm run seed
```

## Run it

```bash
npm start
```

Then open your browser to:

- **http://localhost:3001** — the public website
- **http://localhost:3001/admin.html** — the staff dashboard (also linked
  from the site's footer as "Staff login")

Log in to the dashboard with the username from `.env` (default `admin`) and
whichever password matches your `ADMIN_PASSWORD_HASH`.

To stop the server, go back to the terminal and press `Ctrl+C`.

### While developing

`npm run dev` restarts the server automatically whenever you edit a file —
useful if you're making changes, not needed for normal day-to-day use.

## What's in the database

- **Materials** — marble, granite, quartz, tile listings shown on the
  Materials section, filterable by category.
- **Gallery** — photos of finished work shown in the Gallery section.
- **Leads** — every quote request submitted through the site's contact
  form, viewable and manageable from the staff dashboard.

The database is a single file at `data/maheshwari.db`, created
automatically the first time the server runs. It's local to your machine —
back it up like any other file if you want to keep the data safe.

## Before this goes live for real customers

- Replace the placeholder phone number (`+910000000000`) in
  `public/index.html` with the real shop number — it's used for both the
  "Call the shop" button and the WhatsApp link.
- Add real photos: update the materials/gallery entries with real image
  URLs once you have product and project photos hosted somewhere online.
- Set your own `ADMIN_PASSWORD_HASH` and a fresh `JWT_SECRET` (see Setup
  above) — don't keep the example values.
- If you host this somewhere other than your own computer, make sure it's
  served over HTTPS.

## API reference

All endpoints are under `/api`.

**Public**
- `GET /api/materials` — list materials (`?category=marble|granite|quartz|tile`)
- `GET /api/materials/:id`
- `GET /api/gallery` — list gallery items (`?category=residential|commercial|temple|slab|general`)
- `POST /api/leads` — submit a quote request `{ name, phone, email?, material_interest?, message? }`
- `GET /api/health`

**Admin** (require `Authorization: Bearer <token>` from `/api/admin/login`)
- `POST /api/admin/login` — `{ username, password }` → `{ token }`
- `GET /api/leads` — list all leads (`?status=` filter)
- `PATCH /api/leads/:id` — update status `{ status }`
- `DELETE /api/leads/:id`
- `POST /api/materials`, `PUT /api/materials/:id`, `DELETE /api/materials/:id`
- `POST /api/gallery`, `DELETE /api/gallery/:id`
