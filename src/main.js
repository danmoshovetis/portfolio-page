import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CONFIG } from './config.js';
import * as T from './textures.js';

const $ = (id) => document.getElementById(id);
const V3 = THREE.Vector3;
const Q = THREE.Quaternion;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPEED = reduceMotion ? 0.35 : 1;

await Promise.all(
  ['600 40px Inter', 'italic 30px "EB Garamond"', '30px "EB Garamond"', '90px "UnifrakturMaguntia"', '90px "Pinyon Script"'].map(
    (f) => document.fonts.load(f).catch(() => {})
  )
);

// ---------- renderer, scene, camera ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
$('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c0f14);

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.01, 30);
scene.add(camera);
const HOME = { pos: new V3(0, 1.3, 1.0), look: new V3(0, 1.1, -0.6) };
const view = { pos: HOME.pos.clone(), look: HOME.look.clone() };

function fitCamera() {
  const aspect = innerWidth / innerHeight;
  camera.aspect = aspect;
  const wantH = THREE.MathUtils.degToRad(33);
  let vHalf = Math.atan(Math.tan(wantH) / aspect);
  vHalf = THREE.MathUtils.clamp(vHalf, THREE.MathUtils.degToRad(23), THREE.MathUtils.degToRad(38));
  camera.fov = THREE.MathUtils.radToDeg(vHalf * 2);
  const hHalf = Math.atan(Math.tan(vHalf) * aspect);
  const d = 0.95 / Math.tan(hHalf);
  HOME.pos.set(0, 1.3, -0.52 + Math.max(1.45, d));
  camera.updateProjectionMatrix();
}
fitCamera();
view.pos.copy(HOME.pos);

const halfAngles = () => {
  const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
  return { vHalf, hHalf: Math.atan(Math.tan(vHalf) * camera.aspect) };
};

// The camera frame at rest (no parallax), used to place picked-up objects.
function baseFrame() {
  // Must be a Camera: Object3D.lookAt aims +Z at the target, cameras aim -Z.
  const o = new THREE.Camera();
  o.position.copy(view.pos);
  o.lookAt(view.look);
  const fwd = new V3(0, 0, -1).applyQuaternion(o.quaternion);
  return { pos: o.position.clone(), quat: o.quaternion.clone(), fwd };
}

// ---------- materials & helpers ----------
const mat = {
  desk: new THREE.MeshStandardMaterial({ map: T.wood('#7a5434', 7, [1.2, 1]), roughness: 0.5 }),
  floor: new THREE.MeshStandardMaterial({ map: T.wood('#3b271a', 19, [4, 6]), roughness: 0.7 }),
  frame: new THREE.MeshStandardMaterial({ map: T.wood('#3a2213', 29, [0.3, 0.3]), roughness: 0.45 }),
  wall: new THREE.MeshStandardMaterial({ map: T.wall(), roughness: 0.95 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x2b2e34, metalness: 0.75, roughness: 0.32 }),
  plastic: new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.45 }),
  key: new THREE.MeshStandardMaterial({ color: 0x23262c, roughness: 0.6 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.9, side: THREE.DoubleSide }),
  ceramic: new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.35 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x3f6b3a, roughness: 0.7 }),
  pot: new THREE.MeshStandardMaterial({ color: 0xb4643c, roughness: 0.8 }),
};

const mesh = (geo, m, { cast = true, receive = true } = {}) => {
  const o = new THREE.Mesh(geo, m);
  o.castShadow = cast;
  o.receiveShadow = receive;
  return o;
};
const box = (w, h, d, m, r = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), m);

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0x8fa3c8, 0x2a1d14, 0.55));
const fill = new THREE.DirectionalLight(0xffe2c4, 0.35);
fill.position.set(0.5, 2, 2);
scene.add(fill);
const moon = new THREE.DirectionalLight(0x9db4ff, 0.45);
moon.position.set(2, 2.5, 0.5);
scene.add(moon);

// ---------- room ----------
const DESK_Y = 0.75;
const WALL_Z = -0.86;
const backWall = mesh(new THREE.PlaneGeometry(7, 3.4), mat.wall, { cast: false });
backWall.position.set(0, 1.7, WALL_Z);
scene.add(backWall);
for (const s of [-1, 1]) {
  const side = mesh(new THREE.PlaneGeometry(4, 3.4), mat.wall, { cast: false });
  side.position.set(2.4 * s, 1.7, 1.1);
  side.rotation.y = -s * Math.PI / 2;
  scene.add(side);
}
const floor = mesh(new THREE.PlaneGeometry(7, 5), mat.floor, { cast: false });
floor.rotation.x = -Math.PI / 2;
floor.position.z = 1.2;
scene.add(floor);
const skirting = box(7, 0.09, 0.015, new THREE.MeshStandardMaterial({ color: 0x1d2320, roughness: 0.6 }));
skirting.position.set(0, 0.045, WALL_Z + 0.008);
scene.add(skirting);

// window
{
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.86), new THREE.MeshBasicMaterial({ map: T.windowNight(), toneMapped: false }));
  g.add(glass);
  const trim = new THREE.MeshStandardMaterial({ color: 0xd9d5cc, roughness: 0.6 });
  const t = 0.035;
  for (const [w, h, x, y] of [
    [0.69, t, 0, 0.448], [0.69, t, 0, -0.448], [t, 0.93, -0.328, 0], [t, 0.93, 0.328, 0], [0.62, 0.02, 0, 0], [0.02, 0.86, 0, 0],
  ]) {
    const b = box(w, h, 0.03, trim);
    b.position.set(x, y, 0.012);
    g.add(b);
  }
  const sill = box(0.78, 0.025, 0.09, trim);
  sill.position.set(0, -0.475, 0.04);
  g.add(sill);
  g.position.set(1.08, 1.55, WALL_Z + 0.002);
  scene.add(g);
  const glow = new THREE.PointLight(0x7f9cff, 0.6, 2.5, 2);
  glow.position.set(1.0, 1.5, -0.5);
  scene.add(glow);
}

// ---------- desk ----------
{
  const top = box(1.9, 0.045, 0.82, mat.desk, 0.012);
  top.position.set(0, DESK_Y - 0.0225, -0.39);
  scene.add(top);
  for (const [x, z] of [[-0.88, -0.74], [0.88, -0.74], [-0.88, -0.05], [0.88, -0.05]]) {
    const leg = box(0.045, DESK_Y - 0.045, 0.045, mat.metal);
    leg.position.set(x, (DESK_Y - 0.045) / 2, z);
    scene.add(leg);
  }
}

// ---------- interactive registry ----------
const hotMeshes = [];
const hover = { github: 0, linkedin: 0, resume: 0, degree: 0 };
const LABELS = { github: 'GitHub', linkedin: 'LinkedIn', resume: 'Résumé', degree: 'Degree' };
const tagHot = (obj, key) => obj.traverse((o) => { if (o.isMesh) { o.userData.hot = key; hotMeshes.push(o); } });

// ---------- monitors ----------
const monitors = {};
function makeMonitor(key, x, rotY, texture) {
  const g = new THREE.Group();
  const bezel = box(0.62, 0.37, 0.028, mat.plastic, 0.008);
  const screenMat = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  screenMat.color.setScalar(0.9);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.596, 0.336), screenMat);
  screen.position.z = 0.0145;
  const neck = box(0.04, 0.22, 0.03, mat.metal);
  neck.position.set(0, -0.2, -0.03);
  const base = box(0.22, 0.014, 0.16, mat.metal, 0.005);
  base.position.set(0, -0.31, -0.01);
  g.add(bezel, screen, neck, base);
  g.position.set(x, DESK_Y + 0.317, -0.52);
  g.rotation.y = rotY;
  scene.add(g);
  const light = new THREE.PointLight(key === 'github' ? 0x6f8cff : 0xdfe8ff, 0.7, 1.4, 2);
  light.position.set(x * 0.9, DESK_Y + 0.32, -0.3);
  scene.add(light);
  tagHot(g, key);
  monitors[key] = { group: g, screen, screenMat };
}
makeMonitor('github', -0.33, 0.2, T.githubScreen(CONFIG));
makeMonitor('linkedin', 0.33, -0.2, T.linkedinScreen(CONFIG));

// keyboard & mouse
{
  const kb = box(0.44, 0.022, 0.14, mat.plastic, 0.006);
  kb.position.set(-0.02, DESK_Y + 0.011, -0.16);
  scene.add(kb);
  const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(0.024, 0.01, 0.022, 2, 0.003), mat.key, 75);
  const m4 = new THREE.Matrix4();
  let i = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) {
    m4.makeTranslation(-0.02 - 0.196 + c * 0.028, DESK_Y + 0.026, -0.212 + r * 0.026);
    keys.setMatrixAt(i++, m4);
  }
  keys.castShadow = true;
  scene.add(keys);
  const mouse = mesh(new THREE.SphereGeometry(1, 24, 16), mat.plastic);
  mouse.scale.set(0.032, 0.017, 0.056);
  mouse.position.set(0.3, DESK_Y + 0.006, -0.15);
  scene.add(mouse);
}

// mug
{
  const g = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.1, 32), mat.ceramic);
  const coffee = mesh(new THREE.CircleGeometry(0.037, 32), new THREE.MeshStandardMaterial({ color: 0x2a160b, roughness: 0.2 }));
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.04;
  const handle = mesh(new THREE.TorusGeometry(0.027, 0.007, 12, 24, Math.PI), mat.ceramic);
  handle.rotation.z = -Math.PI / 2;
  handle.position.x = 0.04;
  g.add(body, coffee, handle);
  g.position.set(-0.45, DESK_Y + 0.05, -0.14);
  g.rotation.y = 0.6;
  scene.add(g);
}

// lamp
{
  const g = new THREE.Group();
  const base = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 32), mat.metal);
  base.position.y = 0.01;
  const arm1 = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 12), mat.metal);
  arm1.position.set(0.03, 0.19, 0);
  arm1.rotation.z = -0.18;
  const arm2 = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 12), mat.metal);
  arm2.position.set(0.15, 0.39, 0.0);
  arm2.rotation.z = -1.1;
  const head = mesh(new THREE.ConeGeometry(0.06, 0.1, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x1f3b33, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }));
  head.position.set(0.28, 0.43, 0);
  head.rotation.z = 0.55;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffe0a8 }));
  bulb.position.set(0.29, 0.415, 0);
  g.add(base, arm1, arm2, head, bulb);
  // Back-left corner, arm reaching toward the viewer so the head stays left of the monitor.
  g.position.set(-0.86, DESK_Y, -0.7);
  g.rotation.y = -1.35;
  scene.add(g);
  const spot = new THREE.SpotLight(0xffc98f, 7, 3, 0.75, 0.6, 2);
  bulb.updateWorldMatrix(true, false);
  spot.position.copy(bulb.getWorldPosition(new V3()));
  spot.target.position.set(-0.45, DESK_Y, -0.2);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0004;
  scene.add(spot, spot.target);
}

// plant
{
  const g = new THREE.Group();
  const pot = mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.1, 24), mat.pot);
  pot.position.y = 0.05;
  g.add(pot);
  for (let i = 0; i < 9; i++) {
    const leaf = mesh(new THREE.ConeGeometry(0.018, 0.16 + (i % 3) * 0.04, 8), mat.leaf);
    const a = (i / 9) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.02, 0.17, Math.sin(a) * 0.02);
    leaf.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
    g.add(leaf);
  }
  g.position.set(0.8, DESK_Y, -0.66);
  scene.add(g);
}

// ---------- papers (résumé) ----------
const PAPER = { w: 0.216, h: 0.279 };
const paperSpot = new V3(0.56, DESK_Y, -0.2);
for (let i = 0; i < 3; i++) {
  const s = mesh(new THREE.PlaneGeometry(PAPER.w, PAPER.h), mat.paper, { cast: false });
  s.rotation.set(-Math.PI / 2, 0, -0.18 + i * 0.07);
  s.position.set(paperSpot.x + (i - 1) * 0.006, DESK_Y + 0.001 + i * 0.0008, paperSpot.z + (i - 1) * 0.004);
  scene.add(s);
  tagHot(s, 'resume');
}
const resumeMat = new THREE.MeshStandardMaterial({ map: T.resume(CONFIG), roughness: 0.85 });
const sheet = new THREE.Mesh(new THREE.PlaneGeometry(PAPER.w, PAPER.h), resumeMat);
{
  // two-sided sheet: front shows résumé, back is plain paper
  const back = new THREE.Mesh(new THREE.PlaneGeometry(PAPER.w, PAPER.h), mat.paper);
  back.rotation.y = Math.PI;
  back.position.z = -0.0003;
  sheet.add(back);
}
sheet.receiveShadow = true;
sheet.rotation.set(-Math.PI / 2, 0, -0.08);
sheet.position.set(paperSpot.x, DESK_Y + 0.0045, paperSpot.z);
scene.add(sheet);
tagHot(sheet, 'resume');
const sheetRest = { pos: sheet.position.clone(), quat: sheet.quaternion.clone() };
// pen
{
  const pen = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0x1d2b4a, roughness: 0.3, metalness: 0.4 }));
  pen.rotation.set(Math.PI / 2, 0, 0.5);
  pen.position.set(0.72, DESK_Y + 0.006, -0.17);
  scene.add(pen);
}

if (CONFIG.resume.previewImage) {
  new THREE.TextureLoader().load(CONFIG.resume.previewImage, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    resumeMat.map = t;
    resumeMat.needsUpdate = true;
  });
}

// ---------- framed degree ----------
const FRAME = { w: 0.42, h: 0.33, d: 0.024, b: 0.032 };
const degree = new THREE.Group();
{
  const { w, h, d, b } = FRAME;
  for (const [pw, ph, x, y] of [
    [w, b, 0, h / 2 - b / 2], [w, b, 0, -h / 2 + b / 2], [b, h - 2 * b, -w / 2 + b / 2, 0], [b, h - 2 * b, w / 2 - b / 2, 0],
  ]) {
    const p = box(pw, ph, d, mat.frame, 0.004);
    p.position.set(x, y, 0);
    degree.add(p);
  }
  const matBoard = mesh(new THREE.PlaneGeometry(w - 2 * b + 0.002, h - 2 * b + 0.002), new THREE.MeshStandardMaterial({ color: 0x1e2a44, roughness: 0.9 }));
  matBoard.position.z = -0.004;
  degree.add(matBoard);
  const dipMat = new THREE.MeshStandardMaterial({ map: T.diploma(CONFIG), roughness: 0.8 });
  const dip = mesh(new THREE.PlaneGeometry(0.29, 0.2242), dipMat, { cast: false });
  dip.position.z = -0.003;
  degree.add(dip);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 2 * b + 0.004, h - 2 * b + 0.004),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0, clearcoat: 1 })
  );
  glass.position.z = 0.006;
  degree.add(glass);
  const backing = mesh(new THREE.PlaneGeometry(w - 0.004, h - 0.004), new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 1 }));
  backing.rotation.y = Math.PI;
  backing.position.z = -d / 2 + 0.001;
  degree.add(backing);
  const wire = mesh(new THREE.TorusGeometry(0.12, 0.0015, 6, 32, Math.PI * 0.7), mat.metal);
  wire.rotation.set(0, Math.PI, Math.PI * 0.15 + Math.PI);
  wire.position.set(0, 0.03, -d / 2 - 0.002);
  degree.add(wire);
  if (CONFIG.degree.image) {
    new THREE.TextureLoader().load(CONFIG.degree.image, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      dipMat.map = t;
      dipMat.needsUpdate = true;
      const aspect = t.image.width / t.image.height;
      const maxW = w - 2 * b - 0.03;
      const maxH = h - 2 * b - 0.03;
      const pw = Math.min(maxW, maxH * aspect);
      dip.geometry.dispose();
      dip.geometry = new THREE.PlaneGeometry(pw, pw / aspect);
    });
  }
}
degree.position.set(-0.6, 1.5, WALL_Z + FRAME.d / 2 + 0.003);
scene.add(degree);
tagHot(degree, 'degree');
const degreeRest = { pos: degree.position.clone(), quat: degree.quaternion.clone() };

// dust in the lamp light
const dust = (() => {
  const n = 160;
  const pos = new Float32Array(n * 3);
  const r = Math.random;
  for (let i = 0; i < n; i++) pos.set([-0.8 + r() * 0.6, DESK_Y + 0.05 + r() * 0.5, -0.65 + r() * 0.5], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.0035, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(pts);
  return pts;
})();

// dim plane that sits behind picked-up objects
const dim = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ color: 0x05070a, transparent: true, opacity: 0, depthWrite: false }));
dim.position.z = -0.9;
dim.renderOrder = 1;
camera.add(dim);

// ---------- tweens ----------
const tweens = [];
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
function tween(duration, update, done) {
  tweens.push({ t: 0, duration: Math.max(0.01, duration * SPEED), update, done });
}
function tweenView(toPos, toLook, duration, done) {
  const fp = view.pos.clone();
  const fl = view.look.clone();
  tween(duration, (k) => {
    view.pos.lerpVectors(fp, toPos, k);
    view.look.lerpVectors(fl, toLook, k);
  }, done);
}
function dimTo(v, duration = 0.6) {
  const from = dim.material.opacity;
  tween(duration, (k) => (dim.material.opacity = from + (v - from) * k));
}
const bezier = (a, c, b, k, out) =>
  out.set(0, 0, 0).addScaledVector(a, (1 - k) ** 2).addScaledVector(c, 2 * (1 - k) * k).addScaledVector(b, k * k);

// ---------- UI ----------
const ui = {
  panel: $('panel'), title: $('panel-title'), sub: $('panel-sub'), link: $('panel-link'),
  back: $('back'), hint: $('hint'), tip: $('tip'), loading: $('loading'),
};
const PANELS = {
  github: () => ({ title: 'GitHub', sub: CONFIG.github.url.replace('https://', ''), href: CONFIG.github.url, cta: 'Open GitHub' }),
  linkedin: () => CONFIG.linkedin.url
    ? { title: 'LinkedIn', sub: CONFIG.linkedin.url.replace('https://', '').replace('www.', ''), href: CONFIG.linkedin.url, cta: 'Open LinkedIn' }
    : { title: 'LinkedIn', sub: 'Add your profile URL to linkedin.url in src/config.js.' },
  resume: () => CONFIG.resume.pdf
    ? { title: 'Résumé', sub: 'Picked up from the desk.', href: CONFIG.resume.pdf, cta: 'Open PDF' }
    : { title: 'Résumé', sub: 'Preview drawn from config. Set resume.pdf to link the real file.' },
  degree: () => ({
    title: CONFIG.degree.title || 'Degree',
    sub: `${CONFIG.degree.school}. Drag to rotate, scroll to zoom.`,
    href: CONFIG.degree.link || CONFIG.degree.image || '',
    cta: 'Open full image',
  }),
};
function showPanel(key) {
  const p = PANELS[key]();
  ui.title.textContent = p.title;
  ui.sub.textContent = p.sub;
  if (p.href) {
    ui.link.href = p.href;
    ui.link.textContent = p.cta + ' ↗';
    ui.link.hidden = false;
  } else ui.link.hidden = true;
  ui.panel.hidden = false;
  requestAnimationFrame(() => ui.panel.classList.add('on'));
  ui.hint.classList.add('off');
}
function hidePanel() {
  ui.panel.classList.remove('on');
  ui.panel.hidden = true;
}

// ---------- state machine ----------
let mode = 'desk';
let busy = false;
const inspect = { yaw: 0, pitch: 0, vy: 0, vp: 0, zoom: 1, base: new Q(), pos: new V3(), fwd: new V3(), d: 0.6 };

function goTo(key) {
  if (busy) return;
  if (mode !== 'desk') return goBack(() => goTo(key));
  busy = true;
  mode = key;
  hover[key] = 0;
  ui.tip.classList.remove('on');
  if (key === 'github' || key === 'linkedin') leanIn(key);
  else if (key === 'resume') pickUpResume();
  else if (key === 'degree') inspectDegree();
}

function leanIn(key) {
  const { screen } = monitors[key];
  const center = screen.getWorldPosition(new V3());
  const normal = new V3(0, 0, 1).applyQuaternion(screen.getWorldQuaternion(new Q()));
  const { vHalf, hHalf } = halfAngles();
  const fitW = camera.aspect < 1 ? 0.94 : 0.72;
  const d = Math.max(0.596 / fitW / 2 / Math.tan(hHalf), 0.336 / 0.78 / 2 / Math.tan(vHalf));
  tweenView(center.clone().addScaledVector(normal, d), center, 1.25, () => {
    busy = false;
    showPanel(key);
  });
}

function pickUpResume() {
  const f = baseFrame();
  const { vHalf, hHalf } = halfAngles();
  const d = Math.max(PAPER.h / 0.84 / 2 / Math.tan(vHalf), PAPER.w / 0.9 / 2 / Math.tan(hHalf));
  const end = f.pos.clone().addScaledVector(f.fwd, d);
  const start = sheet.position.clone();
  const startQ = sheet.quaternion.clone();
  const ctrl = start.clone().lerp(end, 0.5);
  ctrl.y += 0.22;
  const flutter = new Q();
  const xAxis = new V3(1, 0, 0);
  dimTo(0.6, 0.9);
  tween(1.15, (k) => {
    bezier(start, ctrl, end, k, sheet.position);
    sheet.quaternion.slerpQuaternions(startQ, f.quat, k);
    flutter.setFromAxisAngle(xAxis, Math.sin(k * Math.PI) * 0.35);
    sheet.quaternion.multiply(flutter);
  }, () => {
    busy = false;
    showPanel('resume');
  });
}

function inspectDegree() {
  const f = baseFrame();
  const { vHalf, hHalf } = halfAngles();
  inspect.d = Math.max(FRAME.w / 0.62 / 2 / Math.tan(hHalf), FRAME.h / 0.66 / 2 / Math.tan(vHalf));
  inspect.base.copy(f.quat);
  inspect.pos.copy(f.pos);
  inspect.fwd.copy(f.fwd);
  inspect.yaw = inspect.pitch = inspect.vy = inspect.vp = 0;
  inspect.zoom = 1;
  const start = degree.position.clone();
  const startQ = degree.quaternion.clone();
  const end = f.pos.clone().addScaledVector(f.fwd, inspect.d);
  const ctrl = start.clone().lerp(end, 0.5);
  ctrl.z += 0.15;
  const spin = new Q();
  const yAxis = new V3(0, 1, 0);
  const target = new Q();
  dimTo(0.72, 0.9);
  tween(1.2, (k) => {
    bezier(start, ctrl, end, k, degree.position);
    spin.setFromAxisAngle(yAxis, -Math.PI * 2 * (1 - k) * 0.5);
    target.copy(f.quat).multiply(spin);
    degree.quaternion.slerpQuaternions(startQ, target, k);
  }, () => {
    busy = false;
    showPanel('degree');
    ui.hint.textContent = 'Drag to rotate. Scroll to zoom. Esc to put it back.';
    ui.hint.classList.remove('off');
  });
}

function goBack(then) {
  if (busy || mode === 'desk') return;
  busy = true;
  hidePanel();
  const was = mode;
  const finish = () => {
    mode = 'desk';
    busy = false;
    ui.hint.textContent = HINT;
    ui.hint.classList.remove('off');
    if (then) then();
  };
  if (was === 'github' || was === 'linkedin') {
    tweenView(HOME.pos.clone(), HOME.look.clone(), 1.0, finish);
  } else if (was === 'resume') {
    const start = sheet.position.clone();
    const startQ = sheet.quaternion.clone();
    const ctrl = start.clone().lerp(sheetRest.pos, 0.5);
    ctrl.y += 0.18;
    dimTo(0, 0.9);
    tween(1.0, (k) => {
      bezier(start, ctrl, sheetRest.pos, k, sheet.position);
      sheet.quaternion.slerpQuaternions(startQ, sheetRest.quat, k);
    }, finish);
  } else if (was === 'degree') {
    const start = degree.position.clone();
    const startQ = degree.quaternion.clone();
    const ctrl = start.clone().lerp(degreeRest.pos, 0.5);
    ctrl.z += 0.12;
    dimTo(0, 0.9);
    tween(1.0, (k) => {
      bezier(start, ctrl, degreeRest.pos, k, degree.position);
      degree.quaternion.slerpQuaternions(startQ, degreeRest.quat, k);
    }, finish);
  }
}

// ---------- input ----------
const HINT = ui.hint.textContent;
const pointer = new THREE.Vector2();
const pointerN = new THREE.Vector2();
const ray = new THREE.Raycaster();
let hovered = null;
let down = null;
let dragging = false;

function pick(e) {
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(pointer, camera);
  const hit = ray.intersectObjects(hotMeshes, false)[0];
  return hit ? hit.object.userData.hot : null;
}

const el = renderer.domElement;
el.addEventListener('pointermove', (e) => {
  pointerN.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (mode === 'degree' && !busy && down) {
    const dx = e.clientX - down.lx;
    const dy = e.clientY - down.ly;
    down.lx = e.clientX;
    down.ly = e.clientY;
    if (Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 4) dragging = true;
    inspect.vy = dx * 0.008;
    inspect.vp = dy * 0.006;
    inspect.yaw += inspect.vy;
    inspect.pitch = THREE.MathUtils.clamp(inspect.pitch + inspect.vp, -1.1, 1.1);
    return;
  }
  if (mode !== 'desk' || busy || e.pointerType === 'touch') return;
  hovered = pick(e);
  el.style.cursor = hovered ? 'pointer' : 'default';
  if (hovered) {
    ui.tip.textContent = LABELS[hovered];
    ui.tip.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 12}px)`;
    ui.tip.classList.add('on');
  } else ui.tip.classList.remove('on');
});
el.addEventListener('pointerdown', (e) => {
  down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY };
  dragging = false;
  if (mode === 'degree') el.setPointerCapture(e.pointerId);
});
el.addEventListener('pointerup', (e) => {
  const wasDrag = dragging;
  down = null;
  dragging = false;
  if (wasDrag || busy) return;
  const key = pick(e);
  if (mode === 'desk') {
    if (key) goTo(key);
  } else if (mode === 'github' || mode === 'linkedin') {
    if (key === mode && !ui.link.hidden) ui.link.click();
    else if (key !== mode) goBack();
  } else if (key !== mode) goBack();
});
el.addEventListener('pointerleave', () => {
  hovered = null;
  ui.tip.classList.remove('on');
  pointerN.set(0, 0);
});
el.addEventListener('wheel', (e) => {
  if (mode !== 'degree' || busy) return;
  e.preventDefault();
  inspect.zoom = THREE.MathUtils.clamp(inspect.zoom + e.deltaY * 0.0012, 0.6, 1.4);
}, { passive: false });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') goBack();
});
ui.back.addEventListener('click', () => goBack());
for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => goTo(b.dataset.go));

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  fitCamera();
  if (mode === 'desk' && !busy) view.pos.copy(HOME.pos);
});

// ---------- loop ----------
const clock = new THREE.Clock();
const parallax = new THREE.Vector2();
const tmpQ = new Q();
const tmpQ2 = new Q();
const xAxis = new V3(1, 0, 0);
const yAxis = new V3(0, 1, 0);
const dustBase = dust.geometry.attributes.position.array.slice();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t += dt;
    const k = Math.min(1, tw.t / tw.duration);
    tw.update(ease(k));
    if (k >= 1) {
      tweens.splice(i, 1);
      tw.done && tw.done();
    }
  }

  const amt = mode === 'desk' && !reduceMotion ? 1 : 0;
  parallax.lerp(new THREE.Vector2(pointerN.x * 0.05 * amt, pointerN.y * 0.025 * amt), 1 - Math.exp(-dt * 3));
  camera.position.copy(view.pos);
  camera.position.x += parallax.x;
  camera.position.y += parallax.y;
  camera.lookAt(view.look);

  for (const k in hover) {
    const on = hovered === k && mode === 'desk' && !busy ? 1 : 0;
    hover[k] += (on - hover[k]) * (1 - Math.exp(-dt * 10));
  }
  monitors.github.screenMat.color.setScalar(0.9 + 0.22 * hover.github);
  monitors.linkedin.screenMat.color.setScalar(0.9 + 0.22 * hover.linkedin);
  if (mode === 'desk' && !busy) {
    sheet.position.copy(sheetRest.pos);
    sheet.position.y += 0.014 * hover.resume;
    sheet.quaternion.copy(sheetRest.quat).multiply(tmpQ.setFromAxisAngle(xAxis, -0.12 * hover.resume));
    degree.position.copy(degreeRest.pos);
    degree.position.z += 0.02 * hover.degree;
    degree.quaternion.copy(degreeRest.quat).multiply(tmpQ.setFromAxisAngle(xAxis, -0.06 * hover.degree));
  }

  if (mode === 'degree' && !busy) {
    if (!down) {
      inspect.yaw += inspect.vy;
      inspect.pitch = THREE.MathUtils.clamp(inspect.pitch + inspect.vp, -1.1, 1.1);
      inspect.vy *= 0.93;
      inspect.vp *= 0.9;
      if (Math.abs(inspect.vp) < 0.001) inspect.pitch += (0 - inspect.pitch) * (1 - Math.exp(-dt * 1.5));
    }
    tmpQ.setFromAxisAngle(yAxis, inspect.yaw);
    tmpQ2.setFromAxisAngle(xAxis, inspect.pitch);
    degree.quaternion.copy(inspect.base).multiply(tmpQ2).multiply(tmpQ);
    const target = inspect.pos.clone().addScaledVector(inspect.fwd, inspect.d * inspect.zoom);
    degree.position.lerp(target, 1 - Math.exp(-dt * 10));
  }

  const p = dust.geometry.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) {
    p[i] = dustBase[i] + Math.sin(t * 0.3 + i) * 0.01;
    p[i + 1] = dustBase[i + 1] + Math.sin(t * 0.2 + i * 0.7) * 0.015;
  }
  dust.geometry.attributes.position.needsUpdate = true;

  renderer.render(scene, camera);
});

ui.loading.classList.add('done');
