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
  const d = 1.22 / Math.tan(hHalf);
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
  const top = box(1.7, 0.045, 0.82, mat.desk, 0.012);
  top.position.set(0, DESK_Y - 0.0225, -0.39);
  scene.add(top);
  for (const [x, z] of [[-0.79, -0.74], [0.79, -0.74], [-0.79, -0.05], [0.79, -0.05]]) {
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

// ---------- desk mat (topographic) ----------
{
  const pad = box(1.24, 0.003, 0.42, new THREE.MeshStandardMaterial({ map: T.topoMat(), roughness: 0.92 }), 0.0012);
  pad.position.set(-0.06, DESK_Y + 0.0015, -0.2);
  pad.castShadow = false;
  scene.add(pad);
}
const MAT_Y = DESK_Y + 0.003;

// ---------- monitors on a dual arm ----------
const monitors = {};
const backBox = (w, h) => box(w, h, 0.04, mat.plastic, 0.01);

// Curved 34" ultrawide (21:9, 1500R). Built from cylinder segments; we look at the inside face.
function makeUltrawide(key, texture) {
  const W = 0.8, H = 0.335, R = 1.5, L = W / R;
  const g = new THREE.Group();
  const seg = (r, h, l) => new THREE.CylinderGeometry(r, r, h, 64, 1, true, Math.PI - l / 2, l);
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.x = -1;
  const screenMat = new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, toneMapped: false });
  screenMat.color.setScalar(0.9);
  const screen = new THREE.Mesh(seg(R, H, L), screenMat);
  screen.position.z = R;
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.5, side: THREE.DoubleSide });
  const bez = 0.008;
  const frame = mesh(seg(R + 0.002, H + bez * 2 + 0.012, L + (bez * 2) / R), shellMat);
  frame.position.z = R;
  const shell = mesh(seg(R + 0.028, H + bez * 2 + 0.012, L + (bez * 2) / R), shellMat);
  shell.position.z = R;
  const capGeo = new THREE.RingGeometry(R + 0.002, R + 0.028, 64, 1, Math.PI / 2 - L / 2 - bez / R, L + (bez * 2) / R);
  for (const s of [1, -1]) {
    const cap = mesh(capGeo, shellMat);
    cap.rotation.x = -Math.PI / 2;
    cap.position.set(0, s * (H / 2 + bez + 0.006), R);
    g.add(cap);
  }
  for (const s of [1, -1]) {
    const th = Math.PI + s * (L / 2 + bez / R);
    const end = box(0.004, H + bez * 2 + 0.012, 0.028, shellMat);
    end.position.set(Math.sin(th) * (R + 0.015), 0, R + Math.cos(th) * (R + 0.015));
    end.rotation.y = th;
    g.add(end);
  }
  const hump = backBox(0.22, 0.16);
  hump.position.z = -0.05;
  g.add(screen, frame, shell, hump);
  g.position.set(-0.3, DESK_Y + 0.33, -0.53);
  g.rotation.y = 0.1;
  scene.add(g);
  tagHot(g, key);
  monitors[key] = { group: g, screen, screenMat, w: 0.79, h: H, center: () => g.getWorldPosition(new V3()), normal: () => new V3(0, 0, 1).applyQuaternion(g.quaternion), hump };
}

// 27" flat 16:9 with a thin bezel and a chin.
function makeFlat(key, texture) {
  const W = 0.597, H = 0.336;
  const g = new THREE.Group();
  const bezel = box(W + 0.014, H + 0.034, 0.02, mat.plastic, 0.004);
  bezel.position.y = -0.01;
  const screenMat = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  screenMat.color.setScalar(0.9);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), screenMat);
  screen.position.z = 0.0105;
  const hump = backBox(0.16, 0.14);
  hump.position.z = -0.025;
  g.add(bezel, screen, hump);
  g.position.set(0.47, DESK_Y + 0.355, -0.47);
  g.rotation.y = -0.38;
  scene.add(g);
  tagHot(g, key);
  monitors[key] = { group: g, screen, screenMat, w: W, h: H, center: () => screen.getWorldPosition(new V3()), normal: () => new V3(0, 0, 1).applyQuaternion(g.quaternion), hump };
}
makeUltrawide('github', T.githubScreen(CONFIG, 1680, 700));
makeFlat('linkedin', T.linkedinScreen(CONFIG));

for (const k in monitors) {
  const light = new THREE.PointLight(k === 'github' ? 0x6f8cff : 0xdfe8ff, 0.7, 1.4, 2);
  light.position.copy(monitors[k].center()).addScaledVector(monitors[k].normal(), 0.25);
  scene.add(light);
}

// Dual monitor arm: desk clamp, pole, two articulated arms with gas springs.
{
  const armMat = new THREE.MeshStandardMaterial({ color: 0x18191c, metalness: 0.5, roughness: 0.4 });
  const beam = (a, b, r) => {
    const m = mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 14), armMat);
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize());
    scene.add(m);
  };
  const joint = (p, r = 0.018) => {
    const j = mesh(new THREE.CylinderGeometry(r, r, 0.04, 16), armMat);
    j.position.copy(p);
    scene.add(j);
  };
  const base = new V3(0.08, DESK_Y, -0.76);
  const clamp = box(0.09, 0.03, 0.1, armMat, 0.006);
  clamp.position.set(base.x, DESK_Y + 0.015, base.z);
  scene.add(clamp);
  const poleTop = base.clone().setY(DESK_Y + 0.26);
  beam(base, poleTop, 0.017);
  scene.updateMatrixWorld(true);
  for (const [key, elbow] of [['github', new V3(-0.16, DESK_Y + 0.27, -0.74)], ['linkedin', new V3(0.32, DESK_Y + 0.27, -0.73)]]) {
    const mount = monitors[key].hump.getWorldPosition(new V3());
    const back = mount.clone().add(new V3(0, 0, -0.05).applyQuaternion(monitors[key].group.quaternion));
    beam(poleTop, elbow, 0.014);
    beam(poleTop.clone().setY(poleTop.y - 0.05), elbow.clone().setY(elbow.y - 0.03), 0.007);
    beam(elbow, back, 0.014);
    beam(back, mount, 0.012);
    joint(elbow);
    joint(back, 0.014);
  }
  joint(poleTop, 0.022);
}

// ---------- 75% keyboard: white case, cream alphas, grey mods, dark space ----------
{
  const U = 0.0195;
  const rows = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1],
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 1],
    [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25, 1],
    [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75, 1, 1],
    [1.25, 1.25, 1.25, 6.25, 1, 1, 1, 1, 1, 1],
  ];
  const cream = new THREE.Color(0xefebe2);
  const grey = new THREE.Color(0x8e9196);
  const dark = new THREE.Color(0x34363b);
  const colorFor = (r, i, w, n) => {
    if (r === 5 && w > 6) return dark;
    if (r === 0) return i === 0 ? grey : cream;
    if (w > 1.2) return grey;
    if (i === n - 1) return grey;
    if ((r === 4 && i === n - 2) || (r === 5 && i >= n - 3)) return grey;
    return cream;
  };
  const caseW = 16 * U + 0.018;
  const caseD = 6 * U + 0.018;
  const g = new THREE.Group();
  const kcase = box(caseW, 0.026, caseD, new THREE.MeshStandardMaterial({ color: 0xe9e7e1, roughness: 0.45 }), 0.006);
  kcase.position.y = 0.013;
  g.add(kcase);
  const count = rows.reduce((a, r) => a + r.length, 0);
  const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.12), new THREE.MeshStandardMaterial({ roughness: 0.55 }), count);
  const m4 = new THREE.Matrix4();
  const q = new Q();
  let n = 0;
  rows.forEach((row, r) => {
    let x = -8 * U;
    row.forEach((w, i) => {
      const cx = x + (w * U) / 2;
      const cz = -2.5 * U + r * U;
      m4.compose(new V3(cx, 0.033 - r * 0.0006, cz), q, new V3(w * U - 0.0025, 0.012, U - 0.0025));
      keys.setMatrixAt(n, m4);
      keys.setColorAt(n, colorFor(r, i, w, row.length));
      n++;
      x += w * U;
    });
  });
  keys.castShadow = true;
  g.add(keys);
  const knob = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 24), new THREE.MeshStandardMaterial({ color: 0xc9c9c9, metalness: 0.9, roughness: 0.25 }));
  knob.position.set(8 * U - U / 2 + 0.002, 0.036, -2.5 * U);
  g.add(knob);
  g.position.set(-0.24, MAT_Y, -0.15);
  g.rotation.y = 0.04;
  scene.add(g);
}

// ---------- white ergonomic mouse with thumb rest ----------
{
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f1ee, roughness: 0.35 });
  const g = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(1, 32, 20), white);
  body.scale.set(0.034, 0.021, 0.064);
  body.position.y = 0.006;
  const thumb = mesh(new THREE.SphereGeometry(1, 24, 12), white);
  thumb.scale.set(0.018, 0.006, 0.034);
  thumb.position.set(-0.034, 0.004, 0.01);
  const wheel = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 20), new THREE.MeshStandardMaterial({ color: 0x3a3b3f, roughness: 0.6 }));
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 0.026, -0.03);
  const split = box(0.001, 0.004, 0.03, new THREE.MeshStandardMaterial({ color: 0xbdbcb8 }));
  split.position.set(0, 0.025, -0.045);
  const side = new THREE.MeshStandardMaterial({ color: 0xd0cfcb, roughness: 0.4 });
  for (const z of [-0.012, 0.006]) {
    const b = box(0.004, 0.006, 0.014, side, 0.002);
    b.position.set(-0.032, 0.016, z);
    g.add(b);
  }
  g.add(body, thumb, wheel, split);
  g.position.set(0.16, MAT_Y, -0.14);
  g.rotation.y = -0.08;
  scene.add(g);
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
  g.position.set(-0.74, DESK_Y + 0.05, -0.22);
  g.rotation.y = 0.6;
  scene.add(g);
}

// ---------- pendant light (warm key light from above, out of frame) ----------
{
  const shade = mesh(new THREE.CylinderGeometry(0.05, 0.13, 0.12, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.5, side: THREE.DoubleSide }));
  shade.position.set(-0.15, 2.05, -0.15);
  const cord = mesh(new THREE.CylinderGeometry(0.003, 0.003, 1.2, 6), mat.plastic);
  cord.position.set(-0.15, 2.7, -0.15);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffe0a8 }));
  bulb.position.set(-0.15, 2.0, -0.15);
  scene.add(shade, cord, bulb);
  const spot = new THREE.SpotLight(0xffc98f, 9, 4, 0.75, 0.7, 2);
  spot.position.set(-0.15, 1.99, -0.15);
  spot.target.position.set(-0.1, DESK_Y, -0.25);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0004;
  scene.add(spot, spot.target);
}

let pcFan = null;
// ---------- side table + PC (white dual-chamber case, glass side and front) ----------
{
  const blk = new THREE.MeshStandardMaterial({ color: 0x141518, metalness: 0.4, roughness: 0.55 });
  const TT = 0.52;
  const table = new THREE.Group();
  const top = box(0.44, 0.022, 0.38, blk, 0.004);
  top.position.y = TT - 0.011;
  table.add(top);
  for (const [x, z] of [[-0.2, -0.17], [0.2, -0.17], [-0.2, 0.17], [0.2, 0.17]]) {
    const leg = box(0.025, TT - 0.04, 0.025, blk);
    leg.position.set(x, (TT - 0.04) / 2 + 0.02, z);
    table.add(leg);
    const wheel = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 16), mat.plastic);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, 0.02, z);
    table.add(wheel);
  }
  const rail = box(0.42, 0.02, 0.02, blk);
  rail.position.set(0, 0.1, 0.17);
  table.add(rail);
  table.position.set(1.1, 0, -0.6);
  table.rotation.y = -0.35;
  scene.add(table);

  // Case: x = length (rear -> front), y = height, z = width (back wall -> glass side).
  const L = 0.415, Hc = 0.435, Wc = 0.29;
  const white = new THREE.MeshStandardMaterial({ color: 0xeeedea, roughness: 0.6 });
  const inner = new THREE.MeshStandardMaterial({ color: 0xf2f1ee, roughness: 0.75, emissive: 0x2a2f55, emissiveIntensity: 0.25 });
  const pc = new THREE.Group();
  const add = (o, x, y, z) => { o.position.set(x, y, z); pc.add(o); return o; };

  add(box(L, 0.055, Wc, white, 0.006), 0, 0.0275, 0);
  const topPanel = box(L, 0.016, Wc, new THREE.MeshStandardMaterial({ map: T.topMesh(), roughness: 0.8 }), 0.004);
  add(topPanel, 0, Hc - 0.008, 0);
  add(box(L, Hc - 0.07, 0.008, inner), 0, Hc / 2, -Wc / 2 + 0.004);
  const rearMat = new THREE.MeshStandardMaterial({ map: T.hexPanel(), roughness: 0.7, emissive: 0x2a2f55, emissiveIntensity: 0.2 });
  add(box(0.008, Hc - 0.07, Wc - 0.01, rearMat), -L / 2 + 0.004, Hc / 2, 0);
  add(mesh(new THREE.PlaneGeometry(L - 0.02, Wc - 0.02), new THREE.MeshStandardMaterial({ map: T.slotGrille(), roughness: 0.8 })), 0, 0.0555, 0).rotation.x = -Math.PI / 2;
  for (const [x, z, w, d] of [[L / 2 - 0.006, Wc / 2 - 0.006, 0.012, 0.012], [-L / 2 + 0.006, Wc / 2 - 0.006, 0.012, 0.012], [L / 2 - 0.006, -Wc / 2 + 0.006, 0.012, 0.012]]) {
    add(box(w, Hc - 0.06, d, white), x, Hc / 2, z);
  }
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0, clearcoat: 1, depthWrite: false });
  add(new THREE.Mesh(new THREE.PlaneGeometry(L - 0.012, Hc - 0.07), glassMat), 0, Hc / 2, Wc / 2 - 0.002);
  const front = add(new THREE.Mesh(new THREE.PlaneGeometry(Wc - 0.012, Hc - 0.07), glassMat), L / 2 - 0.002, Hc / 2, 0);
  front.rotation.y = Math.PI / 2;

  // Front I/O strip on the glass side of the base, near the front.
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.0016, 10, 32), new THREE.MeshBasicMaterial({ color: 0x9fe8ff }));
  add(ring, L / 2 - 0.07, 0.028, Wc / 2 + 0.001);
  const portMat = new THREE.MeshStandardMaterial({ color: 0x222326 });
  for (const [x, w] of [[-0.02, 0.004], [0.0, 0.009], [0.02, 0.012]]) add(box(w, 0.004, 0.002, portMat), L / 2 - 0.16 + x, 0.028, Wc / 2 + 0.001);
  add(box(0.012, 0.009, 0.004, white, 0.002), L / 2 - 0.1, 0.028, Wc / 2 + 0.002);

  // Motherboard on the back wall.
  const pcb = new THREE.MeshStandardMaterial({ color: 0x1a1b1f, roughness: 0.6, metalness: 0.2 });
  add(box(0.25, 0.27, 0.006, pcb), -0.065, 0.27, -Wc / 2 + 0.012);
  add(box(0.06, 0.09, 0.02, new THREE.MeshStandardMaterial({ color: 0x2a2c31, metalness: 0.6, roughness: 0.35 })), -0.16, 0.36, -Wc / 2 + 0.024);
  // Vertical white cable cover toward the front.
  add(box(0.07, 0.29, 0.03, white, 0.006), L / 2 - 0.06, 0.205, -Wc / 2 + 0.05);

  // Top radiator with fans and a warm LED strip.
  add(box(0.32, 0.028, 0.125, new THREE.MeshStandardMaterial({ color: 0xe6e5e1, roughness: 0.6 })), 0.01, Hc - 0.035, -0.03);
  add(box(0.3, 0.004, 0.006, new THREE.MeshBasicMaterial({ color: 0xffc27a })), 0.01, Hc - 0.05, 0.035);

  // Rear exhaust fan.
  const fanMat = new THREE.MeshStandardMaterial({ color: 0xf4f3f0, roughness: 0.5 });
  const fan = add(new THREE.Group(), -L / 2 + 0.02, 0.33, -0.03);
  fan.add(box(0.012, 0.12, 0.12, fanMat, 0.01));
  const rotor = new THREE.Group();
  rotor.position.x = 0.006;
  fan.add(rotor);
  const hub = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 24), fanMat);
  hub.rotation.z = Math.PI / 2;
  rotor.add(hub);
  for (let i = 0; i < 7; i++) {
    const b = box(0.002, 0.045, 0.016, fanMat);
    const a = (i / 7) * Math.PI * 2;
    b.position.set(0, Math.cos(a) * 0.035, Math.sin(a) * 0.035);
    b.rotation.x = -a;
    b.rotation.y = 0.4;
    rotor.add(b);
  }

  // AIO pump head with round LCD and an amber ring.
  const pumpPos = new V3(-0.07, 0.3, -Wc / 2 + 0.05);
  const pump = add(mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 40), new THREE.MeshStandardMaterial({ color: 0xf0efec, roughness: 0.4 })), pumpPos.x, pumpPos.y, pumpPos.z);
  pump.rotation.x = Math.PI / 2;
  const lcd = add(new THREE.Mesh(new THREE.CircleGeometry(0.03, 48), new THREE.MeshBasicMaterial({ map: T.pumpScreen(26), toneMapped: false })), pumpPos.x, pumpPos.y, pumpPos.z + 0.0255);
  lcd.rotation.z = 0;
  add(new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0025, 12, 48), new THREE.MeshBasicMaterial({ color: 0xffb347 })), pumpPos.x, pumpPos.y, pumpPos.z + 0.025);

  // White sleeved tubes from pump up to the radiator.
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0xf3f2ef, roughness: 0.8 });
  for (const s of [0, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new V3(pumpPos.x + 0.012 + s * 0.016, pumpPos.y - 0.02, pumpPos.z + 0.01),
      new V3(pumpPos.x + 0.05 + s * 0.02, pumpPos.y - 0.07, pumpPos.z + 0.06 + s * 0.012),
      new V3(pumpPos.x + 0.1 + s * 0.018, pumpPos.y + 0.02, pumpPos.z + 0.07 + s * 0.012),
      new V3(0.14 + s * 0.016, Hc - 0.06, -0.01 + s * 0.012),
    ]);
    add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.0065, 10, false), tubeMat), 0, 0, 0);
  }

  // RAM with blue RGB.
  for (const dx of [0, 0.014]) {
    add(box(0.006, 0.13, 0.03, pcb), 0.0 + dx, 0.29, -Wc / 2 + 0.03);
    add(box(0.0065, 0.13, 0.004, new THREE.MeshBasicMaterial({ color: 0x5a6cff })), 0.0 + dx, 0.29, -Wc / 2 + 0.046);
  }

  // GPU, horizontal, black with a silver accent.
  const gpu = add(box(0.27, 0.05, 0.12, new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.45, metalness: 0.4 }), 0.006), -0.06, 0.18, -Wc / 2 + 0.075);
  add(box(0.2, 0.003, 0.004, new THREE.MeshStandardMaterial({ color: 0xb8bbc2, metalness: 0.9, roughness: 0.2 })), -0.06, 0.205, -Wc / 2 + 0.136);
  add(box(0.004, 0.03, 0.08, new THREE.MeshStandardMaterial({ color: 0x9ea2a8, metalness: 0.8, roughness: 0.3 })), -L / 2 + 0.012, 0.18, -Wc / 2 + 0.07);

  // Blue interior glow.
  const glow = new THREE.PointLight(0x6f78ff, 1.2, 1.4, 2);
  glow.position.set(0, 0.28, 0.02);
  pc.add(glow);
  const warm = new THREE.PointLight(0xffb070, 0.35, 0.6, 2);
  warm.position.set(0.02, Hc - 0.08, 0.04);
  pc.add(warm);

  pc.position.set(0, TT, 0);
  table.add(pc);
  pcFan = rotor;
}

// ---------- papers (résumé) ----------
const PAPER = { w: 0.216, h: 0.279 };
const paperSpot = new V3(0.64, DESK_Y, -0.17);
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
  pen.position.set(0.79, DESK_Y + 0.006, -0.14);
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
  for (let i = 0; i < n; i++) pos.set([-0.45 + r() * 0.6, DESK_Y + 0.15 + r() * 0.9, -0.5 + r() * 0.5], i * 3);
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
  const m = monitors[key];
  const center = m.center();
  const normal = m.normal();
  const { vHalf, hHalf } = halfAngles();
  const fitW = camera.aspect < 1 ? 0.94 : 0.8;
  const d = Math.max(m.w / fitW / 2 / Math.tan(hHalf), m.h / 0.78 / 2 / Math.tan(vHalf));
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

  if (pcFan && !reduceMotion) pcFan.rotation.x += dt * 9;
  const p = dust.geometry.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) {
    p[i] = dustBase[i] + Math.sin(t * 0.3 + i) * 0.01;
    p[i + 1] = dustBase[i + 1] + Math.sin(t * 0.2 + i * 0.7) * 0.015;
  }
  dust.geometry.attributes.position.needsUpdate = true;

  renderer.render(scene, camera);
});

ui.loading.classList.add('done');
