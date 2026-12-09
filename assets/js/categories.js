/* MENUVERSE — categories.js
   Signature 3D coverflow category carousel:
   perspective transforms, pointer drag with velocity snap,
   keyboard navigation (RTL aware), prev/next, active highlight. */

import { faNum, esc, reducedMotion } from './utils.js';

export function initCategories(categories, products, productsAPI) {
  const stage = document.getElementById('catStage');
  const track = document.getElementById('catTrack');
  const counter = document.getElementById('catCounter');
  const progress = document.getElementById('catProgressFill');
  const btnPrev = document.getElementById('catPrev');
  const btnNext = document.getElementById('catNext');

  const ROT = 20;          // deg of side-card rotation
  const FAR = 2.35;        // |offset| beyond which cards fade out
  let spacing = 190;
  let active = 0;
  let cards = [];

  // products per category (for the card chip)
  const counts = {};
  categories.forEach((c) => { counts[c.id] = products.filter((p) => p.category === c.id).length; });

  /* ---------- build ---------- */
  function build() {
    track.innerHTML = categories.map((c) => {
      return `
      <button class="cat-card" role="tab" id="catTab-${esc(c.id)}"
              aria-selected="false" aria-controls="menu"
              data-cat="${esc(c.id)}" tabindex="-1"
              aria-label="نمایش دسته‌ی ${esc(c.name)}">
        <img src="${esc(c.image)}" alt="" loading="lazy" decoding="async" draggable="false">
        <div class="cat-card-inner">
          <span class="cat-count">${faNum(counts[c.id])} مورد</span>
          <h3 class="cat-name">${esc(c.name)}</h3>
          <p class="cat-desc">${esc(c.description || '')}</p>
        </div>
      </button>`;
    }).join('');
    cards = [...track.querySelectorAll('.cat-card')];
    cards.forEach((card, i) => {
      card.addEventListener('click', (e) => {
        if (drag.moved) { e.preventDefault(); e.stopPropagation(); return; }
        select(i, { scroll: true, user: true });
      });
    });
  }

  /* ---------- geometry ---------- */
  function measure() {
    const w = cards[0]?.offsetWidth || 300;
    spacing = Math.max(w * 0.62, 150);
  }

  function layout() {
    cards.forEach((card, i) => {
      const offset = i - active;
      const x = -offset * spacing;            // RTL: next index slides left
      const rot = offset * -ROT;              // sign tuned for RTL coverflow
      const scale = offset === 0 ? 1 : 0.86;
      const far = Math.abs(offset) > FAR;
      card.style.transform =
        `translate(-50%, 0) translateX(${x}px) rotateY(${rot}deg) scale(${scale})`;
      card.style.opacity = far ? 0 : (offset === 0 ? 1 : 0.5);
      card.style.zIndex = String(20 - Math.abs(offset));
      card.style.pointerEvents = far ? 'none' : 'auto';
      card.classList.toggle('is-active', offset === 0);
      card.classList.toggle('is-dim', offset !== 0);
      card.setAttribute('aria-selected', String(offset === 0));
      card.tabIndex = offset === 0 ? 0 : -1;
    });
    const cat = categories[active];
    counter.innerHTML = `<b>${faNum(active + 1)}</b> / ${faNum(categories.length)}`;
    if (progress) progress.style.width = `${((active + 1) / categories.length) * 100}%`;
  }

  function select(index, { scroll = false, user = false } = {}) {
    active = Math.max(0, Math.min(categories.length - 1, index));
    layout();
    const cat = categories[active];
    if (cat && productsAPI) productsAPI.setCategory(cat.id, { scroll });
    if (cat) stage.setAttribute('aria-activedescendant', `catTab-${cat.id}`);
  }

  /* ---------- pointer drag ---------- */
  const drag = { active: false, startX: 0, lastX: 0, lastT: 0, v: 0, moved: false, id: null };

  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.active = true; drag.moved = false;
    drag.startX = drag.lastX = e.clientX;
    drag.lastT = performance.now();
    drag.v = 0;
    drag.id = e.pointerId;
    stage.classList.add('dragging');
    try { stage.setPointerCapture?.(e.pointerId); } catch { /* synthetic/edge pointers */ }
    cards.forEach((c) => (c.style.transition = 'none'));
  }
  function onMove(e) {
    if (!drag.active) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 6) drag.moved = true;
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastT);
    drag.v = (e.clientX - drag.lastX) / dt;   // px per ms
    drag.lastX = e.clientX; drag.lastT = now;
    const x = -dx;                            // RTL: finger follows naturally
    cards.forEach((card, i) => {
      const offset = i - active - (-dx / spacing);  // shift virtual index with finger
      const posX = -offset * spacing;
      const far = Math.abs(offset) > FAR;
      card.style.transform =
        `translate(-50%, 0) translateX(${posX}px) rotateY(${offset * -ROT}deg) scale(${offset === 0 ? 1 : 0.86})`;
      card.style.opacity = far ? 0 : (Math.abs(offset) < 0.5 ? 1 : 0.5);
      card.style.zIndex = String(20 - Math.round(Math.abs(offset)));
    });
  }
  function onUp(e) {
    if (!drag.active) return;
    drag.active = false;
    stage.classList.remove('dragging');
    cards.forEach((c) => (c.style.transition = ''));
    const dx = e.clientX - drag.startX;
    let delta = Math.round(-dx / spacing);
    if (Math.abs(drag.v) > 0.5) delta += drag.v < 0 ? 1 : -1;  // velocity flick (RTL)
    if (drag.moved && delta !== 0) {
      select(active + delta, { scroll: true, user: true });
    } else {
      layout(); // snap back
    }
    drag.moved = false;
  }

  /* ---------- keyboard (RTL aware: ArrowLeft = next) ---------- */
  function onKeydown(e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); select(active + 1, { scroll: true, user: true }); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); select(active - 1, { scroll: true, user: true }); }
    else if (e.key === 'Home') { e.preventDefault(); select(0, { scroll: true, user: true }); }
    else if (e.key === 'End') { e.preventDefault(); select(categories.length - 1, { scroll: true, user: true }); }
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); select(active, { scroll: true, user: true });
    }
  }

  /* ---------- wiring ---------- */
  stage.addEventListener('pointerdown', onDown);
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerup', onUp);
  stage.addEventListener('pointercancel', onUp);
  stage.addEventListener('keydown', onKeydown);
  btnPrev.addEventListener('click', () => select(active - 1, { scroll: true, user: true }));
  btnNext.addEventListener('click', () => select(active + 1, { scroll: true, user: true }));

  let resizeT;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { measure(); layout(); }, 140);
  });

  /* ---------- boot ---------- */
  build();
  measure();
  layout();

  return { select };
}
