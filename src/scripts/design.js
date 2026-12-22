// Design options shared by the whole site: colour theme, hero visual and motion.
// Stored in localStorage (best effort) and in the URL (?theme=bluewhite&hero=globe&motion=reduced) so a link can be shared.

import { THEMES, HEROES } from '../data/design-options.js';
export { THEMES, HEROES };

const KEY = 'awb-design-v1';
const DEFAULTS = { theme: 'bluegold', hero: 'skyline', motion: 'auto' };
const VALID = {
  theme: THEMES.map((t) => t.id),
  hero: HEROES.map((h) => h.id),
  motion: ['auto', 'full', 'reduced'],
};

function read() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* storage unavailable */ }
  const q = new URLSearchParams(location.search);
  const out = { ...DEFAULTS };
  for (const k of Object.keys(DEFAULTS)) {
    const v = q.get(k) ?? saved[k];
    if (VALID[k].includes(v)) out[k] = v;
  }
  return out;
}

let state = read();

export const getDesign = () => ({ ...state });

export function prefersReducedMotion() {
  if (state.motion === 'reduced') return true;
  if (state.motion === 'full') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function applyDesign() {
  const root = document.documentElement;
  root.dataset.theme = state.theme;
  root.dataset.motion = prefersReducedMotion() ? 'reduced' : 'full';
  root.dataset.hero = state.hero;
}

export function setDesign(patch) {
  const next = { ...state };
  for (const [k, v] of Object.entries(patch)) if (VALID[k]?.includes(v)) next[k] = v;
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  applyDesign();
  document.dispatchEvent(new CustomEvent('awb:design', { detail: getDesign() }));
}

applyDesign();
