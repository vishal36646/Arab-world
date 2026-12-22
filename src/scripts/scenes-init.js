// Finds every <canvas data-scene> on the page and mounts a 3D scene when it scrolls near the viewport.
// three.js is loaded with a dynamic import, so it never blocks the first paint.
import { getDesign, prefersReducedMotion } from './design.js';

const canvases = [...document.querySelectorAll('canvas[data-scene]')];
const mounted = new Map();

async function mount(canvas) {
  if (mounted.has(canvas)) return;
  mounted.set(canvas, null);
  try {
    const { mountScene } = await import('./scene.js');
    const d = getDesign();
    const switchable = canvas.dataset.switchable === 'true';
    const ctl = mountScene(canvas, {
      variant: switchable ? d.hero : canvas.dataset.scene,
      theme: d.theme,
      reduced: prefersReducedMotion(),
      offsetX: canvas.dataset.offset ? Number(canvas.dataset.offset) : undefined,
      onReady: () => canvas.closest('[data-scene-wrap]')?.setAttribute('data-ready', 'true'),
    });
    mounted.set(canvas, { ctl, switchable });
  } catch (err) {
    // No WebGL (or it failed): the static fallback artwork behind the canvas stays visible.
    canvas.closest('[data-scene-wrap]')?.setAttribute('data-failed', 'true');
    console.info('3D scene unavailable, showing the static artwork instead.', err?.message || '');
  }
}

if (canvases.length) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { mount(e.target); io.unobserve(e.target); }
  }, { rootMargin: '200px' });
  canvases.forEach((c) => io.observe(c));

  document.addEventListener('awb:design', (ev) => {
    const d = ev.detail;
    for (const { ctl, switchable } of [...mounted.values()].filter(Boolean)) {
      ctl.setTheme(d.theme);
      if (switchable) ctl.setVariant(d.hero);
      ctl.setReduced(prefersReducedMotion());
    }
  });
}
