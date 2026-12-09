/* MENUVERSE — menu.js
   Toolbar wiring: search input, favorites filter, favorites counter badge. */

import { faNum, debounce } from './utils.js';

export function initMenu(productsAPI) {
  const searchInput = document.getElementById('searchInput');
  const favToggle = document.getElementById('favToggle');
  const favCount = document.getElementById('favCount');

  // live search across the whole menu
  searchInput.addEventListener('input', debounce(() => {
    productsAPI.setQuery(searchInput.value);
  }, 140));

  // favorites-only filter
  favToggle.addEventListener('click', () => {
    const on = favToggle.getAttribute('aria-pressed') !== 'true';
    favToggle.setAttribute('aria-pressed', String(on));
    productsAPI.setFavOnly(on);
  });

  // favorites counter (from any module)
  const syncCount = (n) => {
    favCount.textContent = faNum(n);
    favCount.hidden = n === 0;
  };
  syncCount(productsAPI.favoritesSize());
  window.addEventListener('mv:favchange', (e) => syncCount(e.detail.count));
}
