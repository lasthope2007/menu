/* MENUVERSE — utils.js — shared helpers */

/** Format a number with Persian digits and thousand separators */
export const faNum = (n) => {
  try { return new Intl.NumberFormat('fa-IR').format(Number(n) || 0); }
  catch { return String(n); }
};

/** Escape a value for safe HTML interpolation */
export const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Normalize Persian text for search: unify ي/ی ك/ک, strip diacritics, fold Persian digits */
export const normFa = (s) => String(s ?? '')
  .replace(/[يى]/g, 'ی')
  .replace(/ك/g, 'ک')
  .replace(/[أإآ]/g, 'ا')
  .replace(/ه\b/g, 'ه')
  .replace(/[\u064B-\u0652\u0670]/g, '')
  .replace(/[\u06F0-\u06F9]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0x06F0 + 48))
  .replace(/\s+/g, ' ')
  .toLowerCase()
  .trim();

export const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Discount percentage between list price and sale price */
export const discountPercent = (price, sale) => {
  if (!price || !sale || sale >= price) return 0;
  return Math.round((1 - sale / price) * 100);
};

export const debounce = (fn, ms = 150) => {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
};

/** Show the glass toast with a Persian message */
export const showToast = (el, msg, ms = 2200) => {
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove('show'), ms);
};
