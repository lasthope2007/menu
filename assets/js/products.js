/* MENUVERSE — products.js
   Product grid, favorites (localStorage), search/filter state, detail modal. */

import { faNum, esc, normFa, discountPercent, showToast } from './utils.js';

const FAV_KEY = 'menuverse:favorites:v1';

const BADGE_LABELS = {
  bestseller: { text: 'پرفروش', cls: 'badge--bestseller' },
  new:        { text: 'جدید', cls: 'badge--new' },
  chef:       { text: 'انتخاب سرآشپز', cls: 'badge--chef' },
};

const ICONS = {
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
};

export function initProducts(data) {
  const { products, categories } = data;
  const els = {
    grid: document.getElementById('productGrid'),
    title: document.getElementById('menuTitle'),
    note: document.getElementById('menuNote'),
    info: document.getElementById('resultsInfo'),
    empty: document.getElementById('emptyState'),
    emptyTitle: document.getElementById('emptyTitle'),
    emptySub: document.getElementById('emptySub'),
    toast: document.getElementById('toast'),
  };

  const state = { category: null, query: '', favOnly: false };
  let favorites = loadFavorites();
  let lastFocus = null;
  let activeProductId = null;

  /* ---------- favorites ---------- */
  function loadFavorites() {
    try { return new Set(JSON.parse(localStorage.getItem(FAV_KEY) || '[]')); }
    catch { return new Set(); }
  }
  function saveFavorites() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify([...favorites])); }
    catch { /* private mode — ignore */ }
  }
  function isFav(id) { return favorites.has(id); }
  function toggleFav(id, silent = false) {
    if (favorites.has(id)) { favorites.delete(id); }
    else { favorites.add(id); }
    saveFavorites();
    document.querySelectorAll(`[data-fav="${CSS.escape(id)}"]`).forEach((b) => {
      b.classList.toggle('is-active', favorites.has(id));
      b.setAttribute('aria-pressed', String(favorites.has(id)));
    });
    window.dispatchEvent(new CustomEvent('mv:favchange', { detail: { count: favorites.size } }));
    if (!silent) {
      showToast(els.toast, favorites.has(id) ? 'به علاقه‌مندی‌ها اضافه شد' : 'از علاقه‌مندی‌ها حذف شد');
      if (state.favOnly) render();
    }
  }

  /* ---------- helpers ---------- */
  const catById = (id) => categories.find((c) => c.id === id);
  const byId = (id) => products.find((p) => p.id === id);

  function filtered() {
    let list = products;
    if (state.query) {
      const q = normFa(state.query);
      list = products.filter((p) =>
        normFa(p.name).includes(q) ||
        normFa(p.latinName).includes(q) ||
        normFa(p.description).includes(q) ||
        (p.ingredients || []).some((i) => normFa(i).includes(q))
      );
    } else if (state.favOnly) {
      list = list.filter((p) => favorites.has(p.id));
    } else if (state.category) {
      list = list.filter((p) => p.category === state.category);
    }
    if (state.favOnly && !state.query) list = list.filter((p) => favorites.has(p.id));
    return list;
  }

  /* ---------- templates ---------- */
  function badgesHTML(p) {
    return (p.badges || []).map((b, i) => {
      const meta = BADGE_LABELS[b];
      return meta ? `<span class="badge ${meta.cls}" style="--i:${i}">${esc(meta.text)}</span>` : '';
    }).join('');
  }

  function priceHTML(p) {
    const sale = p.salePrice && p.salePrice < p.price ? p.salePrice : null;
    if (sale) {
      const pct = discountPercent(p.price, sale);
      return `<div class="price-group">
        <s class="price-old">${faNum(p.price)}</s>
        <strong class="price-now is-sale">${faNum(sale)}</strong>
        ${pct ? `<span class="discount-chip">${faNum(pct)}٪ تخفیف</span>` : ''}
        <span class="price-unit">تومان</span>
      </div>`;
    }
    return `<div class="price-group">
      <strong class="price-now">${faNum(p.price)}</strong>
      <span class="price-unit">تومان</span>
    </div>`;
  }

  function cardHTML(p, i) {
    const featured = !state.query && !state.favOnly && p.featured;
    const fav = isFav(p.id);
    return `
    <article class="product-card${featured ? ' featured' : ''}${!p.available ? ' is-unavailable' : ''}"
             style="--d:${Math.min(i * 45, 520)}ms"
             tabindex="0" role="button"
             aria-label="${esc(p.name)} — مشاهده جزئیات"
             data-open="${esc(p.id)}">
      <div class="card-media">
        <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" decoding="async">
        <div class="card-badges">${badgesHTML(p)}</div>
        <button class="heart-btn${fav ? ' is-active' : ''}" data-fav="${esc(p.id)}"
                aria-pressed="${fav}" aria-label="افزودن «${esc(p.name)}» به علاقه‌مندی‌ها">
          ${ICONS.heart}
        </button>
        ${!p.available ? '<div class="unavailable-overlay"><span>ناموجود</span></div>' : ''}
      </div>
      <div class="card-body">
        <h3 class="card-name">${esc(p.name)}</h3>
        <p class="card-desc">${esc(p.description)}</p>
        <div class="card-foot">
          ${priceHTML(p)}
          <span class="card-more">جزئیات ${ICONS.chevron}</span>
        </div>
      </div>
    </article>`;
  }

  /* ---------- rendering ---------- */
  function render() {
    const list = filtered();
    els.grid.innerHTML = list.map(cardHTML).join('');

    // empty state
    if (!list.length) {
      els.empty.hidden = false;
      if (state.query) {
        els.emptyTitle.textContent = 'چیزی پیدا نشد';
        els.emptySub.textContent = 'عبارت دیگری را جستجو کنید یا برای مرور دسته‌ها به پایین اسکرول کنید.';
      } else if (state.favOnly) {
        els.emptyTitle.textContent = 'هنوز علاقه‌مندی‌ای ندارید';
        els.emptySub.textContent = 'روی آیکن قلب هر محصول بزنید تا مورد علاقه‌هایتان اینجا ذخیره شود.';
      }
    } else {
      els.empty.hidden = true;
    }

    // title & meta
    if (state.query) {
      els.title.textContent = 'نتایج جستجو';
      els.note.textContent = `جستجوی «${state.query}» در کل منو`;
      els.info.textContent = `${faNum(list.length)} نتیجه برای «${state.query}»`;
    } else if (state.favOnly) {
      els.title.textContent = 'علاقه‌مندی‌های شما';
      els.note.textContent = 'محصولاتی که با قلب نشانه‌گذاری کرده‌اید';
      els.info.textContent = `${faNum(list.length)} مورد ذخیره‌شده`;
    } else {
      const cat = catById(state.category);
      els.title.textContent = cat ? cat.name : 'منوی کامل';
      els.note.textContent = cat ? (cat.description || '') : '';
      els.info.textContent = `${faNum(list.length)} محصول`;
    }

    // sweep animation on the title
    els.title.classList.remove('title-sweep');
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      void els.title.offsetWidth;
      els.title.classList.add('title-sweep');
    }
  }

  /* ---------- category / query / favorites API ---------- */
  function setCategory(id, { scroll = false } = {}) {
    state.category = id;
    if (!state.query && !state.favOnly) render();
    if (scroll) {
      const menu = document.getElementById('menu');
      menu.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    }
  }
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setQuery(q) {
    state.query = q.trim();
    render();
  }
  function setFavOnly(on) {
    state.favOnly = !!on;
    if (!state.query) render();
  }

  /* ---------- modal ---------- */
  const modal = {
    root: document.getElementById('modalRoot'),
    sheet: document.getElementById('modalSheet'),
    img: document.getElementById('modalImg'),
    imgWrap: document.getElementById('modalMedia'),
    badges: document.getElementById('modalBadges'),
    name: document.getElementById('modalName'),
    latin: document.getElementById('modalLatin'),
    desc: document.getElementById('modalDesc'),
    meta: document.getElementById('modalMeta'),
    ingWrap: document.getElementById('modalIngredientsWrap'),
    ing: document.getElementById('modalIngredients'),
    priceOld: document.getElementById('modalPriceOld'),
    price: document.getElementById('modalPrice'),
    fav: document.getElementById('modalFav'),
    close: document.getElementById('modalClose'),
  };

  function fillModal(p) {
    const sale = p.salePrice && p.salePrice < p.price ? p.salePrice : null;
    modal.img.src = p.image;
    modal.img.alt = p.name;
    modal.badges.innerHTML = badgesHTML(p);
    modal.name.textContent = p.name;
    modal.latin.textContent = p.latinName || '';
    modal.latin.hidden = !p.latinName;
    modal.desc.textContent = p.description;

    modal.meta.innerHTML = p.available
      ? `<span class="meta-chip">${ICONS.clock} ~${faNum(p.prepTime || 15)} دقیقه آماده‌سازی</span>
         <span class="meta-chip"><i style="width:8px;height:8px;border-radius:50%;background:var(--good);display:inline-block"></i> موجود در منو</span>`
      : `<span class="meta-chip">${ICONS.clock} ~${faNum(p.prepTime || 15)} دقیقه آماده‌سازی</span>
         <span class="meta-chip is-out"><i style="width:8px;height:8px;border-radius:50%;background:var(--bad);display:inline-block"></i> فعلاً ناموجود</span>`;

    const ing = p.ingredients || [];
    modal.ingWrap.hidden = !ing.length;
    modal.ing.innerHTML = ing.map((x) => `<span class="chip">${esc(x)}</span>`).join('');

    modal.priceOld.hidden = !sale;
    modal.priceOld.textContent = sale ? faNum(p.price) : '';
    modal.price.textContent = faNum(sale || p.price);
    modal.price.classList.toggle('is-sale', !!sale);

    modal.fav.classList.toggle('is-active', isFav(p.id));
    modal.fav.setAttribute('aria-pressed', String(isFav(p.id)));
    modal.fav.setAttribute('aria-label', `افزودن «${p.name}» به علاقه‌مندی‌ها`);
  }

  function openModal(id) {
    const p = byId(id);
    if (!p) return;
    activeProductId = id;
    fillModal(p);
    lastFocus = document.activeElement;
    modal.root.hidden = false;
    document.documentElement.classList.add('modal-open');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      modal.root.classList.add('is-open');
    }));
    setTimeout(() => modal.close.focus({ preventScroll: true }), 380);
    document.addEventListener('keydown', onModalKeydown);
  }

  function closeModal() {
    if (modal.root.hidden) return;
    modal.root.classList.remove('is-open');
    document.documentElement.classList.remove('modal-open');
    document.removeEventListener('keydown', onModalKeydown);
    const done = () => { modal.root.hidden = true; };
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? done()
      : setTimeout(done, 480);
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
    activeProductId = null;
  }

  function onModalKeydown(e) {
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key !== 'Tab') return;
    const focusables = modal.sheet.querySelectorAll(
      'button, [href], input, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  }

  /* swipe-down to close (mobile bottom sheet) */
  let swipeStartY = null;
  function onHandleDown(e) {
    swipeStartY = e.clientY;
    modal.sheet.style.transition = 'none';
    modal.sheet.setPointerCapture?.(e.pointerId);
  }
  function onHandleMove(e) {
    if (swipeStartY == null) return;
    const dy = Math.max(0, e.clientY - swipeStartY);
    modal.sheet.style.transform = `translateY(${dy}px)`;
  }
  function onHandleUp(e) {
    if (swipeStartY == null) return;
    const dy = e.clientY - swipeStartY;
    swipeStartY = null;
    modal.sheet.style.transition = '';
    modal.sheet.style.transform = '';
    if (dy > 90) closeModal();
  }

  /* ---------- events ---------- */
  els.grid.addEventListener('click', (e) => {
    const favBtn = e.target.closest('[data-fav]');
    if (favBtn) {
      e.stopPropagation();
      toggleFav(favBtn.dataset.fav);
      return;
    }
    const card = e.target.closest('[data-open]');
    if (card) openModal(card.dataset.open);
  });
  els.grid.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest('[data-open]');
    if (card && e.target === card) { e.preventDefault(); openModal(card.dataset.open); }
  });

  modal.close.addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', closeModal);
  modal.fav.addEventListener('click', () => {
    if (activeProductId) toggleFav(activeProductId);
  });

  const handle = document.getElementById('modalHandle');
  handle.addEventListener('pointerdown', onHandleDown);
  handle.addEventListener('pointermove', onHandleMove);
  handle.addEventListener('pointerup', onHandleUp);
  handle.addEventListener('pointercancel', onHandleUp);

  /* ---------- init ---------- */
  const firstCat = categories[0];
  state.category = firstCat ? firstCat.id : null;
  render();

  return { setCategory, setQuery, setFavOnly, toggleFav, isFav, favoritesSize: () => favorites.size, openModal };
}
