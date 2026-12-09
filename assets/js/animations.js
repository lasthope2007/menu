/* MENUVERSE — animations.js
   Scroll & motion system: header state, hero parallax, IntersectionObserver
   reveals, nav spy, mobile nav, ribbon duplication, back-to-top.
   Uses IO over scroll math wherever possible; respects prefers-reduced-motion. */

import { reducedMotion } from './utils.js';

export function initAnimations() {
  const header = document.getElementById('siteHeader');
  const hero = document.getElementById('hero');
  const heroBg = document.querySelector('.hero-bg');
  const backTop = document.getElementById('backTop');
  const burger = document.getElementById('navBurger');
  const panel = document.getElementById('mobilePanel');
  const ribbonTrack = document.getElementById('ribbonTrack');

  const reduced = reducedMotion();

  /* ---------- header + back-to-top + parallax (one rAF-throttled scroll) ---------- */
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      header.classList.toggle('scrolled', y > 28);
      hero?.classList.toggle('is-passed', y > window.innerHeight * 0.55);
      backTop.classList.toggle('show', y > 640);
      if (!reduced && heroBg && y < window.innerHeight * 1.2) {
        heroBg.style.transform = `translate3d(0, ${y * 0.18}px, 0)`;
      }
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  backTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  });

  /* ---------- reveal on scroll (IntersectionObserver) ---------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-inview');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-inview'));
  }

  /* ---------- nav spy ---------- */
  const navLinks = [...document.querySelectorAll('.nav a[data-nav]')];
  const spyTargets = navLinks
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);
  if ('IntersectionObserver' in window && spyTargets.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) =>
          a.setAttribute('aria-current', String(a.getAttribute('href') === `#${entry.target.id}`))
        );
      });
    }, { rootMargin: '-38% 0px -55% 0px' });
    spyTargets.forEach((t) => spy.observe(t));
  }

  /* ---------- mobile nav panel ---------- */
  burger?.addEventListener('click', () => {
    const open = panel.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });
  panel?.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      panel.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('click', (e) => {
    if (!panel?.classList.contains('open')) return;
    if (!e.target.closest('#mobilePanel') && !e.target.closest('#navBurger')) {
      panel.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---------- ribbon: duplicate content for a seamless loop ---------- */
  if (ribbonTrack) {
    const original = ribbonTrack.innerHTML;
    ribbonTrack.innerHTML = original + original + original;
  }
}
