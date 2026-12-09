/* MENUVERSE — app.js
   Bootstrap: load JSON data, apply restaurant settings & theme,
   initialize all modules, run the cinematic entrance. */

import { initProducts } from './products.js';
import { initCategories } from './categories.js';
import { initMenu } from './menu.js';
import { initAnimations } from './animations.js';
import { esc, faNum } from './utils.js';

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`);
  return res.json();
}

/* ---------- theming ---------- */
function hexToRgbStr(hex, fallback = '217, 122, 50') {
  if (typeof hex !== 'string') return fallback;
  const m = hex.trim().match(/^#?([0-9a-fA-F]{6})$/);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}
function lighten(hex, amt = 0.16, fallback = '#E8893F') {
  if (typeof hex !== 'string' || !/^#?[0-9a-fA-F]{6}$/.test(hex.trim())) return fallback;
  const n = parseInt(hex.trim().slice(1), 16);
  const mix = (c) => Math.round(c + (255 - c) * amt);
  const r = mix((n >> 16) & 255), g = mix((n >> 8) & 255), b = mix(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
function applyTheme(theme) {
  const root = document.documentElement;
  const accent = theme?.accent || '#D97A32';
  const amber = theme?.amber || '#E9A23B';
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--accent-strong', lighten(accent));
  root.style.setProperty('--accent-rgb', hexToRgbStr(accent));
  root.style.setProperty('--amber', amber);
  root.style.setProperty('--amber-rgb', hexToRgbStr(amber));
}

/* ---------- content ---------- */
function highlightTitle(text) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  if (words.length < 3) return `<em>${esc(words.join(' '))}</em>`;
  const cut = words.length >= 5 ? 2 : 1;
  const head = esc(words.slice(0, words.length - cut).join(' '));
  const tail = esc(words.slice(words.length - cut).join(' '));
  return `${head} <em>${tail}</em>`;
}

function telHref(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return `tel:+98${digits.replace(/^0/, '')}`;
}

function applyRestaurant(r) {
  document.title = `${r.name || 'منو'} — ${r.tagline || 'منوی دیجیتال'}`;

  // header brand
  $('brandLogo').src = r.logo || 'assets/images/logo/logo.svg';
  $('brandLogo').alt = `لوگوی ${r.name || ''}`;
  $('brandName').textContent = r.name || '';
  $('brandLatin').textContent = r.latinName || '';
  $('footerBrandName').textContent = r.name || '';
  $('footerBrandLatin').textContent = r.latinName || '';
  $('footerLogo').src = r.logo || 'assets/images/logo/logo.svg';
  $('footerDesc').textContent = (r.aboutText || '').length > 150
    ? r.aboutText.slice(0, 148).trimEnd() + '…'
    : r.aboutText || '';

  // hero
  $('heroTagline').textContent = r.tagline || 'منوی دیجیتال رستوران';
  $('heroTitle').innerHTML = highlightTitle(r.heroTitle);
  $('heroSub').textContent = r.heroSub || '';
  const hours = r.hours || [];
  const heroMeta = $('heroMeta');
  heroMeta.innerHTML = `
    <span class="chip">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>
      ${hours.length ? `${esc(hours[0].days)}، ${esc(hours[0].time)}` : 'هر روز از ظهر تا شب'}
    </span>
    <a class="chip" href="${telHref(r.phone)}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z"/></svg>
      <span class="latin" style="letter-spacing:.04em">${esc(r.phone || '')}</span>
    </a>`;

  // about
  $('aboutTitle').textContent = r.aboutTitle || 'درباره ما';
  $('aboutText').textContent = r.aboutText || '';

  // footer: hours, contact, actions
  $('hoursList').innerHTML = hours.length
    ? hours.map((h) => `
        <div class="hours-row"><b>${esc(h.days)}</b><span>${esc(h.time)}</span></div>`).join('')
    : '<div class="hours-row"><b>هر روز</b><span>۱۲:۰۰ تا ۲۳:۰۰</span></div>';
  $('addressText').textContent = r.address || '';
  const tel = telHref(r.phone);
  const mapHref = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(r.lat)},${encodeURIComponent(r.lng)}`;
  $('footerCallBtn').href = tel;
  $('footerMapBtn').href = mapHref;
  $('headerCallBtn').href = tel;
  $('instagramLink').href = r.instagram || '#';
}

function showVeilError(err) {
  console.error('MENUVERSE failed to load:', err);
  const veil = $('loaderVeil');
  veil.classList.add('is-error');
  $('loaderText').innerHTML =
    'بارگذاری منو ممکن نشد.<br>اگر صفحه را مستقیم از سیستم باز کرده‌اید، یک سرور محلی راه‌اندازی کنید:<br>' +
    '<span class="latin" style="font-size:.72rem">python3 -m http.server</span>';
}

/* ---------- bestseller & chef strips ---------- */
function renderStrips(products, productsAPI) {
  const best = products.filter((p) => (p.badges || []).includes('bestseller'));
  const chef = products.filter((p) => p.featured);
  const card = (p) => `
    <button class="mini-card" data-open-modal="${esc(p.id)}" aria-label="جزئیات ${esc(p.name)}">
      <div class="card-media"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" decoding="async"></div>
      <div class="card-body">
        <h4 class="card-name">${esc(p.name)}</h4>
        <div class="card-foot">
          <div class="price-group">
            <strong class="price-now">${faNum(p.salePrice || p.price)}</strong>
            <span class="price-unit">تومان</span>
          </div>
        </div>
      </div>
    </button>`;
  $('bestsellerStrip').innerHTML = best.map(card).join('');
  $('chefStrip').innerHTML = chef.map(card).join('');
  document.querySelectorAll('[data-open-modal]').forEach((el) => {
    el.addEventListener('click', () => productsAPI.openModal(el.dataset.openModal));
  });
}

/* ---------- main ---------- */
async function main() {
  try {
    const [restaurant, categories, products] = await Promise.all([
      fetchJSON('data/restaurant.json'),
      fetchJSON('data/categories.json'),
      fetchJSON('data/products.json'),
    ]);
    if (!Array.isArray(categories) || !Array.isArray(products)) {
      throw new Error('categories.json / products.json must be JSON arrays');
    }

    applyTheme(restaurant.theme);
    applyRestaurant(restaurant);

    const productsAPI = initProducts({ products, categories });
    initCategories(categories, products, productsAPI);
    initMenu(productsAPI);
    renderStrips(products, productsAPI);
    initAnimations();

    // cinematic entrance once fonts are ready (with a sane timeout)
    await Promise.race([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      sleep(1800),
    ]);
    await sleep(350);
    document.body.classList.add('is-ready');
    setTimeout(() => $('loaderVeil').classList.add('is-done'), 300);
  } catch (err) {
    showVeilError(err);
  }
}

main();
