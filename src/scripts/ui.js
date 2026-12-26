// Small site-wide behaviours: sticky header state, menu.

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
header?.querySelectorAll('#primary-nav a').forEach((a) => a.addEventListener('click', () => { header.dataset.open = 'false'; toggle?.setAttribute('aria-expanded', 'false'); }));

