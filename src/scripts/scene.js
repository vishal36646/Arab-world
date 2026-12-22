// 3D scenes for the hero and a few supporting sections.
// Loaded lazily (dynamic import) so the page is readable and fast before three.js arrives.
//
// Variants:  'skyline' (Dubai-inspired towers) · 'globe' (dotted continents + business arcs) · 'metal' (abstract growth)
// Themes:    'bluegold' · 'bluewhite'   (only colours change)
//
// mountScene(canvas, { variant, theme, reduced, onReady }) → { setVariant, setTheme, setReduced, destroy }

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import landDots from '../data/land-dots.json';

const PALETTES = {
  bluegold: { fog: 0x111b2f, tower: 0x2d6b92, tower2: 0x1b4468, edge: 0xe7c98e, gold: 0xd5a75a, accent: 0x07b6d5, ground: 0x0f2036, dots: 0xe7c98e, sphere: 0x0e1829, envI: 0.55, dark: true },
  bluewhite: { fog: 0x111b2f, tower: 0x2d6b92, tower2: 0x1b4468, edge: 0x7fdcee, gold: 0x07b6d5, accent: 0x07b6d5, ground: 0x0f2036, dots: 0x7fdcee, sphere: 0x0e1829, envI: 0.55, dark: true },
};

// Business hubs for the globe (real city coordinates).
const HUBS = [
  { name: 'Dubai', lat: 25.2, lon: 55.27, home: true },
  { name: 'London', lat: 51.5, lon: -0.12 },
  { name: 'Mumbai', lat: 19.07, lon: 72.88 },
  { name: 'Singapore', lat: 1.35, lon: 103.82 },
  { name: 'New York', lat: 40.7, lon: -74.0 },
  { name: 'Hong Kong', lat: 22.3, lon: 114.17 },
  { name: 'Istanbul', lat: 41.0, lon: 28.97 },
  { name: 'Nairobi', lat: -1.29, lon: 36.82 },
  { name: 'Riyadh', lat: 24.7, lon: 46.7 },
];

function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function latLon(lat, lon, r) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
  });
}

function pushBoxEdges(arr, cx, cy, cz, w, h, d) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
  const e = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const [a, b] of e) arr.push(...c[a], ...c[b]);
}

// ── Skyline ──────────────────────────────────────────────────────────────────
function buildSkyline(P, small) {
  const group = new THREE.Group();
  const rand = mulberry32(20261219);
  const boxes = [];

  const count = small ? 34 : 80;
  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * 56;
    const z = -rand() * 36 + 2;
    if (Math.hypot(x - 7, z + 9) < 4.5) continue; // leave room for the landmark tower
    const centre = 1 - Math.min(1, Math.abs(x) / 30);
    let h = 3 + rand() * 10 * (0.45 + centre) + (rand() < 0.1 ? 8 : 0);
    const w = 1.4 + rand() * 2.2, d = 1.4 + rand() * 2.2;
    const tiers = 1 + (rand() < 0.55 ? 1 : 0) + (rand() < 0.25 ? 1 : 0);
    let y = 0, tw = w, td = d;
    for (let k = 0; k < tiers; k++) {
      const th = k === tiers - 1 ? h - y : h * (0.5 / (k + 1));
      boxes.push({ cx: x, cy: y + th / 2, cz: z, w: tw, h: th, d: td, shade: rand() });
      y += th; tw *= 0.78; td *= 0.78;
    }
  }

  // Landmark tower: stepped, tapering, with a spire (a nod to Dubai's skyline, not a copy of any building).
  const landmark = [];
  const widths = [3.2, 2.8, 2.4, 2.0, 1.65, 1.3, 1.0];
  const heights = [6, 5.5, 5, 4.5, 4, 3.5, 3];
  let ly = 0;
  widths.forEach((w, i) => { landmark.push({ cx: 7, cy: ly + heights[i] / 2, cz: -9, w, h: heights[i], d: w }); ly += heights[i]; });
  const spire = { cx: 7, cy: ly + 3.5, cz: -9, w: 0.22, h: 7, d: 0.22 };

  const all = [...boxes, ...landmark];
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.55, roughness: 0.4, envMapIntensity: 0.9 });
  const mesh = new THREE.InstancedMesh(geo, mat, all.length);
  const m = new THREE.Matrix4();
  const c1 = new THREE.Color(P.tower), c2 = new THREE.Color(P.tower2), tmp = new THREE.Color();
  all.forEach((b, i) => {
    m.compose(new THREE.Vector3(b.cx, b.cy, b.cz), new THREE.Quaternion(), new THREE.Vector3(b.w, b.h, b.d));
    mesh.setMatrixAt(i, m);
    tmp.copy(c2).lerp(c1, b.shade ?? 0.7);
    mesh.setColorAt(i, tmp);
  });
  group.add(mesh);

  const edges = [];
  all.forEach((b) => pushBoxEdges(edges, b.cx, b.cy, b.cz, b.w, b.h, b.d));
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.Float32BufferAttribute(edges, 3));
  group.add(new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: P.edge, transparent: true, opacity: P.dark ? 0.5 : 0.65 })));

  const sp = new THREE.Mesh(new THREE.BoxGeometry(spire.w, spire.h, spire.d), new THREE.MeshStandardMaterial({ color: P.gold, metalness: 1, roughness: 0.25, emissive: P.gold, emissiveIntensity: 0.35 }));
  sp.position.set(spire.cx, spire.cy, spire.cz);
  group.add(sp);

  // Lit windows: sparse gold dots on tower faces.
  const pts = [];
  all.forEach((b, i) => {
    if (rand() < 0.35) return;
    const n = Math.floor(4 + rand() * 9);
    for (let k = 0; k < n; k++) {
      const px = b.cx + (rand() - 0.5) * b.w * 0.8;
      const py = Math.max(0.6, Math.round((b.cy - b.h / 2 + rand() * b.h) * 2) / 2);
      pts.push(px, py, b.cz + b.d / 2 + 0.02);
    }
  });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const windows = new THREE.Points(pg, new THREE.PointsMaterial({ color: P.dark ? 0xf3d9a2 : 0xb58a45, size: small ? 0.16 : 0.12, transparent: true, opacity: 0.85, sizeAttenuation: true, depthWrite: false }));
  group.add(windows);

  // Ground: dark reflective plane + faint grid, fading into the fog.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ color: P.ground, metalness: 0.85, roughness: 0.28, envMapIntensity: 0.6 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  group.add(ground);
  const grid = new THREE.GridHelper(120, 60, P.edge, P.edge);
  grid.material.transparent = true; grid.material.opacity = P.dark ? 0.12 : 0.2;
  group.add(grid);

  return {
    group,
    fogRange: [26, 80],
    camera: (cam, aspect) => { cam.fov = 36; cam.position.set(0, 6.5, 30 + Math.max(0, 1.1 - aspect) * 18); cam.lookAt(2, 9, -9); },
    update(t, input) {
      group.rotation.y = Math.sin(t * 0.08) * 0.05 + input.x * 0.06;
      windows.material.opacity = 0.7 + Math.sin(t * 1.3) * 0.15;
    },
    cameraMove(cam, t, input) { cam.position.x = Math.sin(t * 0.09) * 2 + input.x * 3.2; cam.position.y = 6.5 + input.y * -1.1 - input.scroll * 3.5; cam.lookAt(2 + input.x * 0.8, 9 - input.scroll * 2, -9); },
  };
}

// ── Globe ────────────────────────────────────────────────────────────────────
function buildGlobe(P, small) {
  const R = 5;
  const group = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.rotation.z = THREE.MathUtils.degToRad(-14);
  tilt.rotation.x = THREE.MathUtils.degToRad(12);
  const spin = new THREE.Group();
  tilt.add(spin);
  group.add(tilt);

  // Hides dots on the far side so the globe reads as solid.
  spin.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.995, 48, 32), new THREE.MeshBasicMaterial({ color: P.sphere })));

  // Dotted continents from real land data.
  const stride = small ? 2 : 1;
  const pos = [];
  for (let i = 0; i < landDots.length; i += 2 * stride) pos.push(...latLon(landDots[i + 1] / 10, landDots[i] / 10, R).toArray());
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  spin.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: P.dots, size: small ? 0.075 : 0.062, sizeAttenuation: true, transparent: true, opacity: P.dark ? 0.9 : 0.8 })));

  // Faint graticule.
  const lines = [];
  for (let lat = -60; lat <= 60; lat += 30) { for (let lon = -180; lon < 180; lon += 6) lines.push(...latLon(lat, lon, R * 1.001).toArray(), ...latLon(lat, lon + 6, R * 1.001).toArray()); }
  for (let lon = -180; lon < 180; lon += 30) { for (let lat = -84; lat < 84; lat += 6) lines.push(...latLon(lat, lon, R * 1.001).toArray(), ...latLon(lat + 6, lon, R * 1.001).toArray()); }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  spin.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: P.accent, transparent: true, opacity: P.dark ? 0.16 : 0.22 })));

  // Hubs and arcs from Dubai.
  const home = HUBS[0];
  const a = latLon(home.lat, home.lon, 1).normalize();
  const pulses = [];
  const arcMat = new THREE.LineBasicMaterial({ color: P.gold, transparent: true, opacity: 0.85 });
  HUBS.forEach((h, i) => {
    const p = latLon(h.lat, h.lon, R);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(h.home ? 0.13 : 0.075, 16, 12), new THREE.MeshBasicMaterial({ color: h.home ? P.gold : P.edge }));
    dot.position.copy(p); spin.add(dot);
    if (h.home) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 40), new THREE.MeshBasicMaterial({ color: P.gold, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
      ring.position.copy(p.clone().multiplyScalar(1.004)); ring.lookAt(p.clone().multiplyScalar(2)); spin.add(ring); pulses.push({ ring });
      return;
    }
    const b = latLon(h.lat, h.lon, 1).normalize();
    const omega = Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1));
    const lift = 0.5 + omega * 1.1;
    const curve = [];
    for (let s = 0; s <= 48; s++) {
      const u = s / 48;
      const k0 = Math.sin((1 - u) * omega) / Math.sin(omega), k1 = Math.sin(u * omega) / Math.sin(omega);
      curve.push(a.clone().multiplyScalar(k0).add(b.clone().multiplyScalar(k1)).normalize().multiplyScalar(R + Math.sin(Math.PI * u) * lift));
    }
    spin.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve), arcMat));
    const runner = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: P.dark ? 0xffffff : P.accent }));
    spin.add(runner); pulses.push({ runner, curve, offset: i * 0.37 });
  });

  const homeAngle = Math.atan2(latLon(home.lat, home.lon, 1).x, latLon(home.lat, home.lon, 1).z);

  return {
    group,
    fogRange: null,
    camera: (cam, aspect) => { cam.fov = 34; cam.position.set(0, 0, 21 + Math.max(0, 1.1 - aspect) * 12); cam.lookAt(0, 0, 0); },
    update(t, input) {
      spin.rotation.y = -homeAngle + Math.sin(t * 0.12) * 0.85 + input.x * 0.25;
      tilt.rotation.x = THREE.MathUtils.degToRad(12) + input.y * 0.12;
      pulses.forEach((p) => {
        if (p.ring) { const s = 1 + ((t * 0.6) % 1) * 1.6; p.ring.scale.setScalar(s); p.ring.material.opacity = 0.8 * (1 - ((t * 0.6) % 1)); }
        else { const u = (t * 0.22 + p.offset) % 1; p.runner.position.copy(p.curve[Math.floor(u * (p.curve.length - 1))]); }
      });
    },
    cameraMove(cam, t, input) { cam.position.y = input.y * -0.6 - input.scroll * 1.2; cam.lookAt(0, 0, 0); },
  };
}

// ── Metal (abstract growth) ──────────────────────────────────────────────────
function buildMetal(P) {
  const group = new THREE.Group();
  const navy = new THREE.MeshStandardMaterial({ color: P.tower, metalness: 0.9, roughness: 0.3, envMapIntensity: 1.2 });
  const gold = new THREE.MeshStandardMaterial({ color: P.gold, metalness: 1, roughness: 0.22, envMapIntensity: 1.4 });
  const heights = [1.6, 2.6, 3.8, 5.2, 6.8];
  const bars = [];
  heights.forEach((h, i) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, h, 1.5), navy);
    bar.position.set((i - 2) * 1.9, h / 2 - 3.4, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 1.56), gold);
    cap.position.set(bar.position.x, h - 3.4 + 0.06, 0);
    group.add(bar, cap); bars.push(bar, cap);
  });
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.25, 0.34, 180, 24, 2, 3), gold);
  knot.position.set(3.4, 4.6, 1.5);
  group.add(knot);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.045, 12, 120), new THREE.MeshStandardMaterial({ color: P.edge, metalness: 1, roughness: 0.3 }));
  ring.position.set(-0.6, 1.6, -0.6); ring.rotation.x = Math.PI / 2.4;
  group.add(ring);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 0.18, 64), new THREE.MeshStandardMaterial({ color: P.ground, metalness: 0.9, roughness: 0.3 }));
  floor.position.y = -3.5;
  group.add(floor);

  return {
    group,
    fogRange: [30, 70],
    camera: (cam, aspect) => { cam.fov = 34; cam.position.set(0, 2.5, 24 + Math.max(0, 1.1 - aspect) * 14); cam.lookAt(0, 1, 0); },
    update(t, input) {
      group.rotation.y = Math.sin(t * 0.15) * 0.5 + input.x * 0.25;
      knot.rotation.x = t * 0.25; knot.rotation.y = t * 0.18;
      knot.position.y = 4.6 + Math.sin(t * 0.7) * 0.25;
      ring.rotation.z = t * 0.1;
    },
    cameraMove(cam, t, input) { cam.position.y = 2.5 + input.y * -0.8 - input.scroll * 1.5; cam.lookAt(0, 1, 0); },
  };
}

const BUILDERS = { skyline: buildSkyline, globe: buildGlobe, metal: buildMetal };

// ── Mount ────────────────────────────────────────────────────────────────────
export function mountScene(canvas, opts = {}) {
  const small = window.matchMedia('(max-width: 800px)').matches;
  let variant = BUILDERS[opts.variant] ? opts.variant : 'skyline';
  let theme = PALETTES[opts.theme] ? opts.theme : 'bluegold';
  let reduced = !!opts.reduced;
  const offsetX = opts.offsetX ?? 0.17; // shifts the scene to the right so the headline has room

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !small, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const hemi = new THREE.HemisphereLight(0xbcd0ff, 0x101830, 0.6);
  const key = new THREE.DirectionalLight(0xffe2b0, 2.2);
  key.position.set(14, 18, 12);
  scene.add(hemi, key);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 300);
  const input = { x: 0, y: 0, tx: 0, ty: 0, scroll: 0 };
  let current = null, width = 1, height = 1, raf = 0, visible = true, destroyed = false, clock = 0, last = performance.now(), firstFrame = false;

  function applyFog() {
    const P = PALETTES[theme];
    if (current?.fogRange) scene.fog = new THREE.Fog(P.fog, current.fogRange[0], current.fogRange[1]); else scene.fog = null;
    scene.environmentIntensity = P.envI;
    hemi.intensity = P.dark ? 0.6 : 0.9;
    key.intensity = P.dark ? 2.2 : 2.6;
  }

  function build() {
    if (current) { scene.remove(current.group); disposeTree(current.group); }
    current = BUILDERS[variant](PALETTES[theme], small);
    scene.add(current.group);
    applyFog();
    fit();
    renderOnce();
  }

  function fit() {
    const aspect = width / height;
    camera.aspect = aspect;
    current?.camera(camera, aspect);
    const shift = width > 800 ? offsetX : 0;
    camera.setViewOffset(width, height, -width * shift, 0, width, height);
    camera.updateProjectionMatrix();
  }

  function renderOnce() {
    if (destroyed) return;
    current?.update(clock, input);
    current?.cameraMove(camera, clock, input);
    renderer.render(scene, camera);
    if (!firstFrame) { firstFrame = true; opts.onReady?.(); }
  }

  function loop(now) {
    raf = 0;
    if (destroyed || reduced || !visible || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    input.x += (input.tx - input.x) * 0.06; input.y += (input.ty - input.y) * 0.06;
    renderOnce();
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && !reduced && visible && !document.hidden && !destroyed) { last = performance.now(); raf = requestAnimationFrame(loop); } }

  const ro = new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(r.width)); height = Math.max(1, Math.round(r.height));
    renderer.setSize(width, height, false);
    fit(); renderOnce();
  });
  ro.observe(canvas);

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { threshold: 0 });
  io.observe(canvas);

  const onMove = (e) => { input.tx = (e.clientX / window.innerWidth - 0.5) * 2; input.ty = (e.clientY / window.innerHeight - 0.5) * 2; };
  const onScroll = () => { const r = canvas.getBoundingClientRect(); input.scroll = THREE.MathUtils.clamp(-r.top / Math.max(1, r.height), 0, 1); if (reduced) renderOnce(); };
  const onVis = () => { if (!document.hidden) kick(); };
  if (!small) window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());

  build();
  kick();

  return {
    setVariant(v) { if (BUILDERS[v] && v !== variant) { variant = v; build(); kick(); } },
    setTheme(t) { if (PALETTES[t] && t !== theme) { theme = t; build(); kick(); } },
    setReduced(r) { reduced = !!r; if (reduced) { cancelAnimationFrame(raf); raf = 0; renderOnce(); } else kick(); },
    destroy() {
      destroyed = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      window.removeEventListener('pointermove', onMove); window.removeEventListener('scroll', onScroll); document.removeEventListener('visibilitychange', onVis);
      if (current) disposeTree(current.group);
      envTex.dispose(); pmrem.dispose(); renderer.dispose();
    },
  };
}
