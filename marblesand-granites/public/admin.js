const API_BASE_URL = window.API_BASE_URL || '/api';

// Token lives only in memory for this tab session — no localStorage/sessionStorage,
// so refreshing the page requires logging in again. Simple and avoids storing a
// bearer token in browser storage.
let authToken = null;
let allLeads = [];
let activeStatus = '';

const loginView = document.getElementById('loginView');
const dashView = document.getElementById('dashView');
const loginForm = document.getElementById('loginForm');
const loginStatus = document.getElementById('loginStatus');
const leadTableBody = document.getElementById('leadTableBody');
const adminStats = document.getElementById('adminStats');
const statusTabs = document.getElementById('statusTabs');
const refreshBtn = document.getElementById('refreshBtn');
const logoutBtn = document.getElementById('logoutBtn');

/* ---------- Login ---------- */
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = loginForm.querySelector('.admin-login__submit');
  const username = loginForm.username.value.trim();
  const password = loginForm.password.value;

  submitBtn.disabled = true;
  submitBtn.querySelector('.btn-label').textContent = 'Logging in…';
  setLoginStatus('', '');

  try {
    const res = await fetch(`${API_BASE_URL}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const body = await res.json();

    if (!res.ok) throw new Error(body.error || 'Login failed.');

    authToken = body.token;
    loginForm.reset();
    showDashboard();
    loadLeads();
  } catch (err) {
    setLoginStatus(err.message, 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.querySelector('.btn-label').textContent = 'Log in';
  }
});

function setLoginStatus(message, kind) {
  loginStatus.textContent = message;
  loginStatus.className = 'quote-form__status' + (kind ? ` quote-form__status--${kind}` : '');
}

function showDashboard() {
  loginView.hidden = true;
  dashView.hidden = false;
}

logoutBtn.addEventListener('click', () => {
  authToken = null;
  allLeads = [];
  dashView.hidden = true;
  loginView.hidden = false;
});

/* ---------- Authenticated fetch helper ---------- */
async function authFetch(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${authToken}`
    }
  });

  if (res.status === 401) {
    // Token expired or invalid — send back to login.
    authToken = null;
    dashView.hidden = true;
    loginView.hidden = false;
    setLoginStatus('Your session expired. Please log in again.', 'error');
    throw new Error('Unauthorized');
  }

  return res;
}

/* ---------- Load + render leads ---------- */
async function loadLeads() {
  leadTableBody.innerHTML = '<tr><td colspan="8" class="loading-note">Loading leads…</td></tr>';
  try {
    const res = await authFetch('/leads');
    if (!res.ok) throw new Error('Failed to load leads.');
    const { data } = await res.json();
    allLeads = data;
    renderStats(allLeads);
    renderLeads(filteredLeads());
  } catch (err) {
    if (err.message !== 'Unauthorized') {
      leadTableBody.innerHTML = `<tr><td colspan="8" class="loading-note">${escapeHtml(err.message)}</td></tr>`;
    }
  }
}

function filteredLeads() {
  return activeStatus ? allLeads.filter(l => l.status === activeStatus) : allLeads;
}

function renderStats(leads) {
  const counts = { new: 0, contacted: 0, quoted: 0, closed: 0 };
  leads.forEach(l => { counts[l.status] = (counts[l.status] || 0) + 1; });

  adminStats.innerHTML = `
    <div class="admin-stat"><span class="admin-stat__num">${leads.length}</span><span class="admin-stat__lbl">Total leads</span></div>
    <div class="admin-stat"><span class="admin-stat__num">${counts.new}</span><span class="admin-stat__lbl">New</span></div>
    <div class="admin-stat"><span class="admin-stat__num">${counts.contacted}</span><span class="admin-stat__lbl">Contacted</span></div>
    <div class="admin-stat"><span class="admin-stat__num">${counts.quoted}</span><span class="admin-stat__lbl">Quoted</span></div>
  `;
}

function renderLeads(leads) {
  if (leads.length === 0) {
    leadTableBody.innerHTML = '<tr><td colspan="8" class="loading-note">No leads in this view yet.</td></tr>';
    return;
  }

  leadTableBody.innerHTML = leads.map(lead => `
    <tr data-id="${lead.id}">
      <td class="cell-muted">${formatDate(lead.created_at)}</td>
      <td>${escapeHtml(lead.name)}</td>
      <td><a href="tel:${escapeHtml(lead.phone)}">${escapeHtml(lead.phone)}</a></td>
      <td>${lead.email ? `<a href="mailto:${escapeHtml(lead.email)}">${escapeHtml(lead.email)}</a>` : '<span class="cell-muted">—</span>'}</td>
      <td>${lead.material_interest ? escapeHtml(capitalize(lead.material_interest)) : '<span class="cell-muted">—</span>'}</td>
      <td class="cell-message">${lead.message ? escapeHtml(lead.message) : '<span class="cell-muted">—</span>'}</td>
      <td>
        <select class="status-select" data-status="${lead.status}" data-id="${lead.id}">
          <option value="new" ${lead.status === 'new' ? 'selected' : ''}>New</option>
          <option value="contacted" ${lead.status === 'contacted' ? 'selected' : ''}>Contacted</option>
          <option value="quoted" ${lead.status === 'quoted' ? 'selected' : ''}>Quoted</option>
          <option value="closed" ${lead.status === 'closed' ? 'selected' : ''}>Closed</option>
        </select>
      </td>
      <td>
        <button class="row-delete" data-id="${lead.id}" title="Delete lead" aria-label="Delete lead">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
        </button>
      </td>
    </tr>
  `).join('');
}

function formatDate(isoLike) {
  // SQLite CURRENT_TIMESTAMP format: "YYYY-MM-DD HH:MM:SS" (UTC)
  const d = new Date(isoLike.replace(' ', 'T') + 'Z');
  if (isNaN(d)) return isoLike;
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function capitalize(str) { return str.charAt(0).toUpperCase() + str.slice(1); }

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

/* ---------- Status tabs ---------- */
statusTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('.admin-tab');
  if (!btn) return;
  statusTabs.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('is-active'));
  btn.classList.add('is-active');
  activeStatus = btn.dataset.status;
  renderLeads(filteredLeads());
});

/* ---------- Status change (event delegation) ---------- */
leadTableBody.addEventListener('change', async (e) => {
  const select = e.target.closest('.status-select');
  if (!select) return;

  const id = select.dataset.id;
  const newStatus = select.value;
  select.disabled = true;

  try {
    const res = await authFetch(`/leads/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    if (!res.ok) throw new Error('Could not update status.');

    const lead = allLeads.find(l => String(l.id) === String(id));
    if (lead) lead.status = newStatus;
    select.dataset.status = newStatus;
    renderStats(allLeads);
  } catch (err) {
    if (err.message !== 'Unauthorized') alert(err.message);
    loadLeads();
  } finally {
    select.disabled = false;
  }
});

/* ---------- Delete (event delegation) ---------- */
leadTableBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('.row-delete');
  if (!btn) return;

  const id = btn.dataset.id;
  if (!confirm('Delete this lead? This cannot be undone.')) return;

  try {
    const res = await authFetch(`/leads/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error('Could not delete lead.');

    allLeads = allLeads.filter(l => String(l.id) !== String(id));
    renderStats(allLeads);
    renderLeads(filteredLeads());
  } catch (err) {
    if (err.message !== 'Unauthorized') alert(err.message);
  }
});

/* ---------- Refresh ---------- */
refreshBtn.addEventListener('click', loadLeads);
