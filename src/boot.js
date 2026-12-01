// Starts the show: loads the 3D library, makes the canvas behind the page, turns the scroll position into a
// position in the show and draws a frame for it.
const S = window.SHOW;
const BASE = './vendor/jsm/';
const ADDON_PATHS = {
  RoomEnvironment: 'environments/RoomEnvironment.js',
  Sky: 'objects/Sky.js',
  Reflector: 'objects/Reflector.js',
  EffectComposer: 'postprocessing/EffectComposer.js',
  RenderPass: 'postprocessing/RenderPass.js',
  ShaderPass: 'postprocessing/ShaderPass.js',
  UnrealBloomPass: 'postprocessing/UnrealBloomPass.js',
  OutputPass: 'postprocessing/OutputPass.js',
  BokehPass: 'postprocessing/BokehPass.js',
  SMAAPass: 'postprocessing/SMAAPass.js',
  FilmPass: 'postprocessing/FilmPass.js',
  AfterimagePass: 'postprocessing/AfterimagePass.js',
  FXAAShader: 'shaders/FXAAShader.js',
  RGBShiftShader: 'shaders/RGBShiftShader.js',
  VignetteShader: 'shaders/VignetteShader.js',
  CopyShader: 'shaders/CopyShader.js',
  RoundedBoxGeometry: 'geometries/RoundedBoxGeometry.js',
  BufferGeometryUtils: 'utils/BufferGeometryUtils.js',
  ImprovedNoise: 'math/ImprovedNoise.js',
  SimplexNoise: 'math/SimplexNoise.js',
  MeshSurfaceSampler: 'math/MeshSurfaceSampler.js',
  GPUComputationRenderer: 'misc/GPUComputationRenderer.js',
  Line2: 'lines/Line2.js',
  LineGeometry: 'lines/LineGeometry.js',
  LineMaterial: 'lines/LineMaterial.js',
  LineSegments2: 'lines/LineSegments2.js',
  LineSegmentsGeometry: 'lines/LineSegmentsGeometry.js'
};

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = window.matchMedia('(max-width: 720px)').matches;
const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
const forced = (location.hash.match(/quality-(high|low)/) || [])[1];
// Fixed for the visit: the number of points depends on it.
const quality = forced || (small || weak ? 'low' : 'high');

const debug = { ready: false, errors: [], quality };
window.__show = debug;

// The build's plan says in which order the scenes come and how many screens of scroll each one gets.
// It wins over whatever a scene file says about itself.
if (S.plan) {
  for (const sc of S.scenes) {
    const i = S.plan.findIndex((x) => x.id === sc.id);
    if (i >= 0) { sc.order = i; sc.screens = S.plan[i].screens; }
  }
}
const scenes = S.scenes.slice().sort((a, b) => a.order - b.order);
const host = document.getElementById('stage');
const holder = document.getElementById('scenes');
// The frames-per-second meter is for testing only: it shows when the address ends in #fps.
const meter = /fps/.test(location.hash) ? document.getElementById('meter') : null;

if (S.ui && S.ui.mount) S.ui.mount(scenes, holder);
// A scene without a section of its own gets a plain one, so that it has a stretch of scroll.
for (const sc of scenes) {
  if (!holder.querySelector('section.scene[data-scene="' + sc.id + '"]')) {
    const el = document.createElement('section');
    el.className = 'scene';
    el.dataset.scene = sc.id;
    holder.appendChild(el);
  }
}
const sections = scenes.map((sc) => holder.querySelector('section.scene[data-scene="' + sc.id + '"]'));
// On the plain page nothing else sets the sections' heights: one window height per screen.
if (!S.ui) sections.forEach((el, i) => { el.style.height = ((scenes[i].screens || 3) * 100) + 'vh'; });

// Where each scene's stretch of scroll starts and how long it is.
let tops = [], heights = [], viewW = 1, viewH = 1;
function measure() {
  const y = window.scrollY;
  tops = sections.map((el) => el.getBoundingClientRect().top + y);
  heights = sections.map((el) => Math.max(1, el.offsetHeight));
  viewW = Math.max(1, host.clientWidth);
  viewH = Math.max(1, host.clientHeight);
}
function wanted() {
  const y = window.scrollY, n = sections.length;
  for (let k = n - 1; k >= 0; k--) {
    if (y >= tops[k]) return Math.min(n, k + Math.min(1, (y - tops[k]) / heights[k]));
  }
  return 0;
}
// True while any part of the show is behind the window (the closing part of the page covers it afterwards).
function onScreen() {
  const n = sections.length;
  return window.scrollY < tops[n - 1] + heights[n - 1] + viewH * 0.5;
}

const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
}, { passive: true });

let engine = null, dirty = true, eased = null, last = 0, tick = 0, fps = 0;
const times = [];
const still = { x: 0, y: 0 };
const dprFor = () => Math.min(window.devicePixelRatio || 1, quality === 'low' ? 1.5 : 2);

function fail(err) {
  debug.errors.push(err && err.message ? err.message : String(err));
  document.documentElement.classList.add('no3d');
  console.error(err);
}

async function start() {
  // Without the engine the page still works as plain text over a dark ground.
  // The same happens when the address ends in #no3d, which is how the plain state is looked at.
  if (!S.engine || /no3d/.test(location.hash)) { document.documentElement.classList.add('no3d'); debug.no3d = true; debug.ready = true; return; }
  try {
    const THREE = await import('three');
    const names = new Set(S.engine.needs || []);
    for (const sc of scenes) for (const n of sc.needs || []) names.add(n);
    const addons = {};
    await Promise.all([...names].map(async (n) => {
      if (!ADDON_PATHS[n]) throw new Error('Unknown add-on: ' + n);
      const mod = await import(BASE + ADDON_PATHS[n]);
      addons[n] = mod[n] || mod;
    }));
    measure();
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);
    engine = S.engine.create({
      THREE, addons, canvas, width: viewW, height: viewH, dpr: dprFor(), quality, reducedMotion: reduced, scenes
    });
    document.documentElement.classList.add('has3d');
    if (S.ui && S.ui.attach) S.ui.attach(engine);
    dirty = true;
  } catch (err) { fail(err); }
}

window.addEventListener('resize', () => {
  const w = viewW, h = viewH;
  measure();
  if (engine && (w !== viewW || h !== viewH)) engine.resize(viewW, viewH, dprFor());
  dirty = true;
});
window.addEventListener('scroll', () => { dirty = true; }, { passive: true });
// The page grows when fonts arrive or when the text part lays itself out again.
new ResizeObserver(() => { measure(); dirty = true; }).observe(holder);

const t0 = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  pointer.x += (pointer.tx - pointer.x) * 0.08;
  pointer.y += (pointer.ty - pointer.y) * 0.08;
  if (!tops.length) measure();
  const want = wanted();
  // The show follows the scroll with a short glide, so a mouse wheel does not move the camera in jerks.
  // The page itself always scrolls at the visitor's own speed. With reduced motion there is no glide.
  if (reduced || eased === null || !last) eased = want;
  else {
    eased += (want - eased) * (1 - Math.exp(-(now - last) / 1000 * 9));
    if (Math.abs(want - eased) < 0.0002) eased = want;
  }
  const p = eased;
  debug.p = p;
  const time = reduced ? 0 : (now - t0) / 1000;
  // The 3D view is drawn first, so that words pinned to points in it are placed for the same frame.
  // With reduced motion the clock stands still and a frame is drawn only when something changed.
  let drew = false;
  if (engine && onScreen() && !(reduced && !dirty)) {
    dirty = false;
    try { engine.frame(time, p, reduced ? still : pointer); drew = true; }
    catch (err) { fail(err); try { engine.dispose(); } catch (e) { /* already broken */ } engine = null; }
  }
  if (S.ui && S.ui.update) S.ui.update(p, time);
  if (!drew) { if (!engine || !onScreen()) last = 0; return; }
  debug.ready = true;
  if (last) { times.push(now - last); if (times.length > 90) times.shift(); }
  last = now;
  // The frame rate is measured always (the screenshot tool reads it) and shown only when the meter is on.
  if (times.length >= 20 && Math.round(now / 500) !== tick) {
    tick = Math.round(now / 500);
    fps = 1000 / (times.reduce((a, v) => a + v, 0) / times.length);
    const info = engine.info ? engine.info() : null;
    if (meter) meter.innerHTML = '<b>' + Math.round(fps) + '</b> fps' +
      '<span class="extra">' + (info ? ' · ' + info.calls + ' calls · ' + Math.round(info.triangles / 1000) + 'k points' : '') +
      ' · ' + quality + '</span>';
  }
}

// For the screenshot tool: jump to a position in the show and read the numbers.
debug.go = (p) => {
  measure();
  const n = sections.length;
  const k = Math.min(n - 1, Math.max(0, Math.floor(p)));
  const u = Math.min(1, Math.max(0, p - k));
  document.documentElement.style.scrollBehavior = 'auto';
  window.scrollTo(0, Math.round(tops[k] + heights[k] * u));
};
debug.stats = () => ({ fps: Math.round(fps), p: debug.p, quality, info: engine && engine.info ? engine.info() : null, failed: debug.errors.length > 0 });

measure();
requestAnimationFrame(loop);
start();
