const API_BASE_URL = window.API_BASE_URL || '/api';

/* ---------- Mobile menu ---------- */
const burger = document.getElementById('burger');
const mobileMenu = document.getElementById('mobileMenu');

burger.addEventListener('click', () => {
  burger.classList.toggle('open');
  mobileMenu.classList.toggle('open');
  burger.setAttribute('aria-expanded', mobileMenu.classList.contains('open'));
});

mobileMenu.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    burger.classList.remove('open');
    mobileMenu.classList.remove('open');
  });
});

/* ---------- Scroll reveal ---------- */
function observeReveal(selector) {
  const els = document.querySelectorAll(selector);
  els.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(14px)';
    el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  els.forEach(el => observer.observe(el));
  return els;
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function skipRevealIfReducedMotion(els) {
  if (reducedMotion) {
    els.forEach(el => {
      el.style.transition = 'none';
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
  }
}

skipRevealIfReducedMotion(observeReveal('.fact'));

/* ---------- Materials: fetch + render + filter ---------- */
const materialGrid = document.getElementById('materialGrid');
const materialFilters = document.getElementById('materialFilters');
let allMaterials = [];

const SWATCH_CLASS = {
  marble: 'material-card__swatch--marble',
  granite: 'material-card__swatch--granite'
};

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

function renderMaterials(materials) {
  if (materials.length === 0) {
    materialGrid.innerHTML = '<p class="loading-note">No materials in this category yet.</p>';
    return;
  }

  materialGrid.innerHTML = materials.map(m => `
    <article class="material-card">
      <div class="material-card__swatch ${SWATCH_CLASS[m.category] || ''}"
           ${m.image_url ? `style="background-image:url('${escapeHtml(m.image_url)}');background-size:cover;background-position:center;"` : ''}>
      </div>
      <h3>${escapeHtml(m.name)}</h3>
      <p>${escapeHtml(m.description)}</p>
      ${m.origin ? `<p class="material-card__origin">${escapeHtml(m.origin)}</p>` : ''}
    </article>
  `).join('');

  skipRevealIfReducedMotion(observeReveal('.material-card'));
}

async function loadMaterials() {
  try {
    const res = await fetch(`${API_BASE_URL}/materials`);
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    const { data } = await res.json();
    allMaterials = data;
    renderMaterials(allMaterials);
  } catch (err) {
    materialGrid.innerHTML = '<p class="loading-note">Could not load materials right now. Please call the shop for the current range.</p>';
    console.error('Failed to load materials:', err);
  }
}

materialFilters.addEventListener('click', (e) => {
  const btn = e.target.closest('.filter-chip');
  if (!btn) return;

  materialFilters.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('is-active'));
  btn.classList.add('is-active');

  const category = btn.dataset.category;
  const filtered = category ? allMaterials.filter(m => m.category === category) : allMaterials;
  renderMaterials(filtered);
});

loadMaterials();

/* ---------- Gallery: fetch + render ---------- */
const galleryGrid = document.getElementById('galleryGrid');

function renderGallery(items) {
  if (!items.length) {
    galleryGrid.innerHTML = '<p class="loading-note loading-note--light">Gallery coming soon — visit us to see our stone collection in person.</p>';
    return;
  }

  galleryGrid.innerHTML = items.map((item, i) => {
    const sizeClass = i === 0 || i === 3 ? 'gallery-tile--tall' : '';
    const wideClass = i === 1 ? 'gallery-tile--wide' : '';
    return `
      <div class="gallery-tile ${sizeClass} ${wideClass}">
        <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.title)}" loading="lazy">
      </div>
    `;
  }).join('');
}

async function loadGallery() {
  try {
    const res = await fetch(`${API_BASE_URL}/gallery`);
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    const { data } = await res.json();
    // Only show marble & granite related items (filter by stone-relevant categories)
    const stoneItems = data.filter(item =>
      item.category === 'residential' || item.category === 'commercial' || item.category === 'temple' || item.category === 'slab'
    );
    renderGallery(stoneItems);
  } catch (err) {
    galleryGrid.innerHTML = '<p class="loading-note loading-note--light">Could not load gallery right now. Visit our shop to see our work.</p>';
    console.error('Failed to load gallery:', err);
  }
}

loadGallery();

/* ---------- Quote form ---------- */
const quoteForm = document.getElementById('quoteForm');
const quoteFormStatus = document.getElementById('quoteFormStatus');

function setStatus(message, kind) {
  quoteFormStatus.textContent = message;
  quoteFormStatus.className = 'quote-form__status' + (kind ? ` quote-form__status--${kind}` : '');
}

quoteForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const submitBtn = quoteForm.querySelector('.quote-form__submit');
  const payload = {
    name: quoteForm.name.value.trim(),
    phone: quoteForm.phone.value.trim(),
    email: quoteForm.email.value.trim(),
    material_interest: quoteForm.material_interest.value,
    message: quoteForm.message.value.trim()
  };

  if (payload.name.length < 2) {
    setStatus('Please enter your name.', 'error');
    quoteForm.name.focus();
    return;
  }
  if (payload.phone.length < 7) {
    setStatus('Please enter a valid phone number.', 'error');
    quoteForm.phone.focus();
    return;
  }

  submitBtn.disabled = true;
  submitBtn.querySelector('.btn-label').textContent = 'Sending…';
  setStatus('', '');

  try {
    const res = await fetch(`${API_BASE_URL}/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const body = await res.json();

    if (!res.ok) {
      throw new Error(body.error || 'Something went wrong.');
    }

    setStatus('Thanks — we\u2019ve received your request and will call you back shortly.', 'success');
    quoteForm.reset();
  } catch (err) {
    setStatus(err.message || 'Could not send your request. Please call the shop directly.', 'error');
    console.error('Lead submission failed:', err);
  } finally {
    submitBtn.disabled = false;
    submitBtn.querySelector('.btn-label').textContent = 'Send request';
  }
});
