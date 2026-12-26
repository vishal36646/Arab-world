// Tours & Travel entrance: the button's picture grows into the travel opening screen, in the same tab.
const KEY = 'awb-travel-enter';
const reduced = () => document.documentElement.dataset.motion === 'reduced';
const isTravel = (url) => url.pathname.replace(/\/?$/, '/') === '/tours-travel/';

function cover(from) {
  const el = document.createElement('div');
  el.className = 'travel-cover flagblend';
  el.setAttribute('aria-hidden', 'true');
  if (from) el.style.clipPath = from;
  document.body.append(el);
  return el;
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
  const url = new URL(a.href);
  if (url.origin !== location.origin || !isTravel(url) || isTravel(location) || reduced()) return; // reduced motion: the normal crossfade
  e.preventDefault();
  const r = a.getBoundingClientRect();
  const el = cover(`inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px)`);
  const frame = a.querySelector('[data-frame].is-on img');
  if (frame) el.style.backgroundImage = `url("${frame.src}")`;
  sessionStorage.setItem(KEY, '1');
  el.getBoundingClientRect();
  el.style.clipPath = 'inset(0px 0px 0px 0px)';
  setTimeout(() => { location.href = a.href; }, 620);
});

// Arriving: start covered, then lift.
try {
  if (isTravel(location) && sessionStorage.getItem(KEY)) {
    sessionStorage.removeItem(KEY);
    const el = cover();
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-leaving')));
    setTimeout(() => el.remove(), 800);
  }
} catch {}
// Back button restores the previous page from cache: clear any cover.
window.addEventListener('pageshow', (e) => { if (e.persisted) document.querySelectorAll('.travel-cover').forEach((c) => c.remove()); });
