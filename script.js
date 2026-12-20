// HINDSIGHT concept page. Content works without this file; it adds the 3D mirror, the nav,
// the foils, the gallery and the booking note.

// Compass Digital's own contact details (Harsha, 2026-12-13). Empty strings show "to be added".
const CONFIG = {
  whatsapp: '94763651998',
  whatsappDisplay: '+94 76 365 1998',
  email: 'info@compassdigital.space',
  phone: '+94763651998',
  phoneDisplay: '+94 76 365 1998',
  address: 'Colombo, Sri Lanka',
};

const unsplash = (id, w, h) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=75`;
// One photo per chapter, in story order: look, wash, cut, colour, blow-dry, the back.
const PHOTOS = [
  'photo-1769029257460-7052dc5c1731',
  'photo-1717160675643-53a7a2ebaa9f',
  'photo-1700760934268-8aa0ef52ce0a',
  'photo-1492106087820-71f1a00d2b11',
  'photo-1580618672591-eb180b1a973f',
  'photo-1571291903893-c6152b2efc22',
].map((id) => unsplash(id, 1200, 1650));

const LENGTHS = [
  { label: 'Chin', y: 284 },
  { label: 'Neck', y: 340 },
  { label: 'Shoulder', y: 420 },
  { label: 'Mid-back', y: 478 },
  { label: 'Long, just a trim', y: 520 },
];

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- contacts ---------- */
function fillContacts() {
  const set = (key, text, href) => {
    $$(`[data-contact="${key}"]`).forEach((el) => {
      if (!text) { el.textContent = 'to be added'; el.classList.add('is-missing'); el.removeAttribute('href'); return; }
      el.textContent = text;
      if (href && el.tagName === 'A') el.href = href;
    });
  };
  set('whatsapp', CONFIG.whatsapp && CONFIG.whatsappDisplay, `https://wa.me/${CONFIG.whatsapp}`);
  set('email', CONFIG.email, `mailto:${CONFIG.email}`);
  set('phone', CONFIG.phone && CONFIG.phoneDisplay, `tel:${CONFIG.phone}`);
  set('address', CONFIG.address);
}

/* ---------- nav: the hair swatch fan ---------- */
const fan = $('.fan');
const fanLinks = $$('.fan-list a');
const navTargets = fanLinks.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
function setupFan() {
  fanLinks.forEach((a, i) => a.style.setProperty('--i', i));
  const ring = $('.fan-ring');
  ring.addEventListener('click', () => {
    const open = !fan.classList.contains('is-open');
    fan.classList.toggle('is-open', open);
    ring.setAttribute('aria-expanded', String(open));
  });
  fanLinks.forEach((a) => a.addEventListener('click', () => {
    fan.classList.remove('is-open'); ring.setAttribute('aria-expanded', 'false');
  }));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && fan.classList.contains('is-open')) { fan.classList.remove('is-open'); ring.setAttribute('aria-expanded', 'false'); ring.focus(); }
  });
}
let currentNav = -1;
function updateFan() {
  const mid = innerHeight * 0.45;
  let idx = 0;
  navTargets.forEach((el, i) => { if (el && el.getBoundingClientRect().top <= mid) idx = i; });
  if (idx !== currentNav) {
    currentNav = idx;
    fanLinks.forEach((a, i) => a.setAttribute('aria-current', i === idx ? 'true' : 'false'));
  }
  fan.classList.toggle('is-past', idx >= 7);
}

/* ---------- services: foils that open ---------- */
function setupFoils() {
  $$('.foil > button').forEach((b) => b.addEventListener('click', () => {
    b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
  }));
}

/* ---------- past work: photos tucked in a mirror ---------- */
function setupGallery() {
  const dialog = $('.viewer'); const img = $('img', dialog);
  $$('.tucked button').forEach((b) => b.addEventListener('click', () => {
    const thumb = $('img', b);
    img.src = b.dataset.full; img.alt = thumb.alt;
    if (typeof dialog.showModal === 'function') dialog.showModal(); else window.open(b.dataset.full, '_blank', 'noopener');
  }));
  $('.viewer-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  const mirror = $('.big-mirror');
  if (reduceMotion.matches) return;
  mirror.addEventListener('pointermove', (e) => {
    const r = mirror.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5; const y = (e.clientY - r.top) / r.height - 0.5;
    mirror.style.setProperty('--ty', `${x * 8}deg`); mirror.style.setProperty('--tx', `${4 - y * 6}deg`);
  });
  mirror.addEventListener('pointerleave', () => { mirror.style.removeProperty('--ty'); mirror.style.removeProperty('--tx'); });
}
function updateGalleryTilt() {
  const mirror = $('.big-mirror'); if (!mirror || reduceMotion.matches || mirror.matches(':hover')) return;
  const r = mirror.getBoundingClientRect();
  const p = clamp(1 - (r.top + r.height / 2) / innerHeight, 0, 1);
  mirror.style.setProperty('--tx', `${(1 - p) * 16 - 2}deg`);
}

/* ---------- booking: the length line ---------- */
function setupForm() {
  const form = $('.lengthline');
  const range = form.elements.namedItem("hairlength");
  const out = $('#len-out'); const rect = $('#len-rect'); const line = $('#len-line'); const snips = $('#len-scissors');
  const svg = $('.profile svg');
  const day = form.elements.day;
  const today = new Date(); const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  day.min = iso(today);
  const max = new Date(today); max.setDate(max.getDate() + 90); day.max = iso(max);

  function showLength() {
    const L = LENGTHS[Number(range.value)];
    out.textContent = L.label;
    rect.setAttribute('height', String(L.y));
    line.setAttribute('y1', String(L.y)); line.setAttribute('y2', String(L.y));
    snips.setAttribute('transform', `translate(300 ${L.y})`);
  }
  range.addEventListener('input', showLength);
  showLength();

  // drag straight on the drawing to move the cut line
  let dragging = false;
  const fromPointer = (e) => {
    const r = svg.getBoundingClientRect(); const y = ((e.clientY - r.top) / r.height) * 520;
    let best = 0; LENGTHS.forEach((L, i) => { if (Math.abs(L.y - y) < Math.abs(LENGTHS[best].y - y)) best = i; });
    if (String(best) !== range.value) { range.value = String(best); showLength(); }
  };
  svg.addEventListener('pointerdown', (e) => { dragging = true; svg.setPointerCapture(e.pointerId); fromPointer(e); });
  svg.addEventListener('pointermove', (e) => { if (dragging) fromPointer(e); });
  svg.addEventListener('pointerup', () => { dragging = false; });

  // colour strands tint the drawing
  $$('input[name="colour"]', form).forEach((input) => input.addEventListener('change', () => {
    const lab = input.closest('label'); const cs = getComputedStyle(lab);
    svg.style.setProperty('--hair', cs.getPropertyValue('--c').trim());
    svg.style.setProperty('--hair-2', cs.getPropertyValue('--c2').trim());
  }));

  const errorEl = $('.form-error', form);
  const wrap = $('.note-wrap'); const noteText = $('.note-text'); const note = $('.note');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorEl.textContent = '';
    const bad = [];
    const services = $$('input[name="service"]:checked', form).map((i) => i.value);
    [form.elements.day, form.elements.name, form.elements.phone].forEach((el) => {
      const ok = el.value.trim() !== '' && (el !== form.elements.phone || /[0-9]{7,}/.test(el.value.replace(/\D/g, '')));
      el.setAttribute('aria-invalid', ok ? 'false' : 'true'); if (!ok) bad.push(el);
    });
    if (!services.length) { errorEl.textContent = 'Pick at least one service.'; $('input[name="service"]', form).focus(); return; }
    if (bad.length) { errorEl.textContent = 'Add a day, your name and a phone number we can reply to.'; bad[0].focus(); return; }
    const when = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(form.elements.day.value + 'T12:00:00'));
    const lines = [
      'Hello, I would like to request a chair at HINDSIGHT (Compass Digital concept page).',
      `Services: ${services.join(', ')}`,
      `Length after the cut: ${LENGTHS[Number(range.value)].label}`,
      `Colour: ${form.elements.colour.value}`,
      `Stylist: ${form.elements.stylist.value}`,
      `Day: ${when}, ${form.elements.when.value.toLowerCase()}`,
      `Name: ${form.elements.name.value.trim()}`,
      `Phone: ${form.elements.phone.value.trim()}`,
    ];
    if (form.elements.note.value.trim()) lines.push(`Note: ${form.elements.note.value.trim()}`);
    lines.push('This is a request, not a confirmed booking.');
    const text = lines.join('\n');
    noteText.textContent = text;
    const wa = $('[data-send="wa"]'); const mail = $('[data-send="mail"]');
    if (CONFIG.whatsapp) wa.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`; else wa.hidden = true;
    if (CONFIG.email) mail.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent('Chair request: HINDSIGHT concept')}&body=${encodeURIComponent(text)}`; else mail.hidden = true;
    wrap.hidden = false;
    note.focus({ preventScroll: true });
    wrap.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
  });
  $('.note-edit').addEventListener('click', () => { wrap.hidden = true; form.elements.name.focus(); });
}

/* ---------- still mode: open the CSS hero mirror once ---------- */
function openStillHero() {
  requestAnimationFrame(() => $('.trip-hero')?.classList.add('is-open'));
}

/* ---------- 3D mode ---------- */
function canUse3D() {
  if (reduceMotion.matches) return false;
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4 && Math.min(screen.width, screen.height) < 500;
  if (lowPower) return false;
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

const story = $('#story');
const chapters = $$('.ch');
let mirror = null;
let progress = 0;

function storyProgress() {
  const r = story.getBoundingClientRect();
  const unit = innerHeight * 1.4; // each chapter is 140svh tall
  return clamp(-r.top / unit, 0, chapters.length);
}
function updateCopy(t) {
  chapters.forEach((ch, k) => {
    const f = t - k; const copy = $('.copy', ch);
    let o;
    if (k === 0) o = 1 - clamp((f - 0.66) / 0.14);
    else if (k === chapters.length - 1) o = clamp((f - 0.12) / 0.14);
    else o = clamp((f - 0.12) / 0.14) * (1 - clamp((f - 0.7) / 0.12));
    copy.style.opacity = o.toFixed(3);
    copy.style.visibility = o < 0.02 ? 'hidden' : 'visible';
  });
}

async function start3D() {
  const canvas = $('#gl');
  root.classList.add('is-3d');
  let mod;
  try { mod = await import('./assets/js/scene.js'); } catch (err) { root.classList.remove('is-3d'); openStillHero(); return; }
  try { await document.fonts.load('italic 500 92px "Playfair Display"'); } catch { /* the wordmark falls back to Georgia */ }
  try {
    mirror = mod.createScene(canvas, { photos: PHOTOS, label: 'HINDSIGHT' });
  } catch (err) { root.classList.remove('is-3d'); openStillHero(); return; }

  const size = () => { const r = canvas.getBoundingClientRect(); mirror.resize(Math.max(1, r.width), Math.max(1, r.height)); };
  size(); addEventListener('resize', size);
  if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas);

  // pointer parallax and drag-to-turn
  let downX = null;
  canvas.addEventListener('pointerdown', (e) => { downX = e.clientX; canvas.classList.add('is-dragging'); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    const x = e.clientX / innerWidth - 0.5; const y = e.clientY / innerHeight - 0.5;
    mirror.setPointer(x, -y);
    if (downX !== null) mirror.setDrag((e.clientX - downX) / 320);
  });
  const release = () => { downX = null; canvas.classList.remove('is-dragging'); mirror.setDrag(0); };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);

  // render only while the story is on screen
  new IntersectionObserver(([en]) => { if (en.isIntersecting) mirror.start(); else mirror.stop(); }).observe(story);
  mirror.setProgress(progress); mirror.start();
}

function onScroll() {
  progress = storyProgress();
  if (mirror) { mirror.setProgress(progress); updateCopy(progress); }
  updateFan();
  updateGalleryTilt();
}

let ticking = false;
function requestTick() { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; onScroll(); }); } }

function start() {
  fillContacts();
  setupFan();
  setupFoils();
  setupGallery();
  setupForm();
  addEventListener('scroll', requestTick, { passive: true });
  addEventListener('resize', requestTick);
  if (canUse3D()) start3D().then(onScroll); else openStillHero();
  onScroll();
}

start();
