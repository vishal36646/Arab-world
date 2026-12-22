// Small site-wide behaviours: sticky header state, scroll reveals, 3D tilt cards, animated counters, menu.
import { prefersReducedMotion } from './design.js';

// Header: border and shadow once the page scrolls.
const header = document.querySelector('.site-header');
const onScroll = () => header?.classList.toggle('is-stuck', window.scrollY > 12);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Mobile menu
const toggle = header?.querySelector('.site-header__toggle');
toggle?.addEventListener('click', () => {
  const open = header.dataset.open !== 'true';
  header.dataset.open = String(open);
  toggle.setAttribute('aria-expanded', String(open));
});
header?.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && header.dataset.open === 'true') { header.dataset.open = 'false'; toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
});
header?.querySelectorAll('#primary-nav a:not(.tt__box)').forEach((a) => a.addEventListener('click', () => { header.dataset.open = 'false'; toggle?.setAttribute('aria-expanded', 'false'); }));

// Reveal on scroll
const revealEls = [...document.querySelectorAll('[data-reveal]')];
if (revealEls.length) {
  if (!('IntersectionObserver' in window)) revealEls.forEach((el) => el.classList.add('is-in'));
  else {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => io.observe(el));
  }
}

// Animated counters: <span data-count="10">10</span>. Real numbers only (derived from the site's own content).
const counters = [...document.querySelectorAll('[data-count]')];
if (counters.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const target = Number(e.target.dataset.count);
      if (prefersReducedMotion() || !Number.isFinite(target)) { e.target.textContent = String(target); continue; }
      const t0 = performance.now(), dur = 1100;
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        e.target.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }, { threshold: 0.6 });
  counters.forEach((c) => { c.textContent = '0'; io.observe(c); });
}

// Subtle 3D tilt on selected cards (fine pointers only)
if (window.matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (prefersReducedMotion()) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(900px) rotateY(${x * 5}deg) rotateX(${y * -5}deg) translateZ(0)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

// Tabs (services overview on the home page). Without JavaScript every panel stays visible.
document.querySelectorAll('[data-tabs]').forEach((box) => {
  const tabs = [...box.querySelectorAll('[role="tab"]')];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  const select = (i, focus) => {
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; });
    panels.forEach((p, j) => { p.hidden = i !== j; });
    if (focus) tabs[i].focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) { e.preventDefault(); select((i + k + tabs.length) % tabs.length, true); }
      if (e.key === 'Home') { e.preventDefault(); select(0, true); }
      if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
    });
  });
  box.classList.add('is-tabs');
  select(0);
});
