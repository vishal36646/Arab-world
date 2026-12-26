// Motion preference shared by the whole site. Read from the URL (?motion=reduced) or earlier saved choice.

const KEY = 'awb-design-v1';
const DEFAULTS = { motion: 'auto' };
const VALID = {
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
  root.dataset.motion = prefersReducedMotion() ? 'reduced' : 'full';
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
