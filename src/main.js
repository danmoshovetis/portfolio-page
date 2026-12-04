import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CONFIG } from './config.js';
import * as T from './textures.js';
import { GitHubScreen } from './github-screen.js';
import { LinkedInScreen } from './linkedin-screen.js';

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
let pixelRatio = Math.min(devicePixelRatio, 1.5);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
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
  const d = 1.45 / Math.tan(hHalf);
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
const hover = { github: 0, linkedin: 0, resume: 0, degree: 0, nasa: 0, symbot: 0 };
const LABELS = { github: 'GitHub', linkedin: 'LinkedIn', resume: 'Résumé', degree: 'Degree', nasa: 'NASA internship', symbot: 'SymBot' };
// Objects that fly up to the camera and can be rotated: { obj, w, h, rest: { pos, quat }, hoverFx(h) }
const INSPECTABLE = {};
// Materials that glow evenly (matte, no shine) while their object is inspected, and how much.
const glowMats = {};
const GLOW = { degree: 0.45, nasa: 0.5 };
function glowTo(key, level, dur) {
  const mats = glowMats[key];
  if (!mats) return;
  const from = mats[0].emissiveIntensity;
  tween(dur, (k) => { for (const m of mats) m.emissiveIntensity = from + (level - from) * k; });
}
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
  const W = 0.884, H = 0.37, R = 1.5, L = W / R;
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
  const hump = backBox(0.24, 0.17);
  hump.position.z = -0.05;
  g.add(screen, frame, shell, hump);
  g.position.set(-0.345, DESK_Y + 0.345, -0.53);
  g.rotation.y = 0.1;
  scene.add(g);
  tagHot(g, key);
  monitors[key] = { group: g, screen, screenMat, w: 0.87, h: H, center: () => g.getWorldPosition(new V3()), normal: () => new V3(0, 0, 1).applyQuaternion(g.quaternion), hump };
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
  g.position.set(0.415, DESK_Y + 0.345, -0.445);
  g.rotation.y = -0.25;
  scene.add(g);
  tagHot(g, key);
  monitors[key] = { group: g, screen, screenMat, w: W, h: H, center: () => screen.getWorldPosition(new V3()), normal: () => new V3(0, 0, 1).applyQuaternion(g.quaternion), hump };
}
const gh = new GitHubScreen(CONFIG);
gh.load();
makeUltrawide('github', gh.texture);
const li = new LinkedInScreen(CONFIG);
li.load();
makeFlat('linkedin', li.texture);
// Monitors whose screens are interactive apps once you lean in.
const SCREENS = { github: gh, linkedin: li };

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
  for (const [key, elbow] of [['github', new V3(-0.2, DESK_Y + 0.27, -0.74)], ['linkedin', new V3(0.28, DESK_Y + 0.27, -0.73)]]) {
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

// ---------- white ergonomic mouse (right-handed, thumb rest) ----------
// Built as a dome over a custom footprint: steep sides, hump toward the rear-left,
// low nose, right flank sloping down, and a low flared thumb shelf on the left.
{
  const AX = 0.03, AZ = 0.065, HMAX = 0.041;
  const footprint = (ang) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    const z = AZ * s;
    const zN = z / AZ;
    const widthMod = 0.86 + 0.16 * (zN + 1) / 2 - 0.06 * zN * zN;
    let x = AX * c * widthMod;
    if (c < 0) x -= 0.011 * Math.exp(-(((z - 0.012) / 0.024) ** 2)) * Math.min(1, -c * 1.6);
    return [x, z];
  };
  const top = (x, z) => {
    const zN = z / AZ;
    let h = HMAX * (1 - 0.58 * Math.max(0, -zN - 0.05) ** 2 - 0.75 * Math.max(0, zN - 0.25) ** 2);
    h *= 1 - 0.16 * (x / AX);
    h *= 1 - 0.62 * THREE.MathUtils.clamp((-x - 0.026) / 0.014, 0, 1);
    return Math.max(h, 0.006);
  };
  const RINGS = 28, SEG = 96;
  const pos = [];
  const idx = [];
  for (let i = 0; i <= RINGS; i++) {
    const k = 1 - i / RINGS;
    for (let j = 0; j < SEG; j++) {
      const [fx, fz] = footprint((j / SEG) * Math.PI * 2);
      const x = fx * k, z = fz * k;
      const y = top(x, z) * Math.pow(1 - Math.pow(k, 4.5), 1 / 4.5);
      pos.push(x, y, z);
    }
  }
  for (let i = 0; i < RINGS; i++) {
    for (let j = 0; j < SEG; j++) {
      const a = i * SEG + j, b = i * SEG + ((j + 1) % SEG), c = (i + 1) * SEG + j, d = (i + 1) * SEG + ((j + 1) % SEG);
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const white = new THREE.MeshPhysicalMaterial({ color: 0xf3f2ef, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  const g = new THREE.Group();
  const shell = mesh(geo, white);
  shell.material.side = THREE.DoubleSide;
  g.add(shell);
  const surfY = (x, z) => {
    // height of the shell above a point on the centre line (x ~ 0)
    const k = Math.min(0.999, Math.abs(z) / AZ);
    return top(x, z) * Math.pow(1 - Math.pow(k, 4.5), 1 / 4.5);
  };
  const dark = new THREE.MeshStandardMaterial({ color: 0x2f3034, roughness: 0.6 });
  // button split
  const pts = [];
  for (let z = -0.062; z <= -0.012; z += 0.005) pts.push(new V3(0.001, surfY(0.001, z) + 0.0003, z));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.0006, 6, false), dark));
  // scroll wheel with a ribbed look
  const wz = -0.04;
  const wheel = mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.007, 28), new THREE.MeshStandardMaterial({ color: 0x3a3b40, roughness: 0.45, metalness: 0.3 }));
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0.001, surfY(0.001, wz) - 0.004, wz);
  const well = mesh(new THREE.BoxGeometry(0.011, 0.004, 0.022), dark);
  well.position.set(0.001, surfY(0.001, wz) - 0.0015, wz);
  g.add(well, wheel);
  // two side buttons above the thumb rest
  const side = new THREE.MeshStandardMaterial({ color: 0xdcdbd7, roughness: 0.35 });
  for (const [z, len] of [[-0.016, 0.016], [0.004, 0.018]]) {
    const b = mesh(new RoundedBoxGeometry(0.004, 0.006, len, 2, 0.0018), side);
    b.position.set(-0.0295, 0.022, z);
    b.rotation.z = 0.35;
    g.add(b);
  }
  // faint underglow strip on the left skirt
  const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.0015, 0.07), new THREE.MeshBasicMaterial({ color: 0x8fb8ff }));
  glowStrip.position.set(-0.038, 0.001, 0.01);
  g.add(glowStrip);
  g.position.set(0.16, MAT_Y, -0.13);
  g.rotation.y = -0.1;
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

// A 120 mm case fan: square frame with a round duct, curved blades on a hub inside the duct.
function makeFan(color = 0xf4f3f0) {
  const S = 0.12, FT = 0.025, RH = 0.0565;
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide });
  const g = new THREE.Group();
  const outline = new THREE.Shape();
  const r = 0.008, h = S / 2;
  outline.moveTo(-h + r, -h);
  outline.lineTo(h - r, -h);
  outline.quadraticCurveTo(h, -h, h, -h + r);
  outline.lineTo(h, h - r);
  outline.quadraticCurveTo(h, h, h - r, h);
  outline.lineTo(-h + r, h);
  outline.quadraticCurveTo(-h, h, -h, h - r);
  outline.lineTo(-h, -h + r);
  outline.quadraticCurveTo(-h, -h, -h + r, -h);
  const duct = new THREE.Path();
  duct.absarc(0, 0, RH, 0, Math.PI * 2, true);
  outline.holes.push(duct);
  for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const hole = new THREE.Path();
    hole.absarc(cx * (h - 0.0075), cy * (h - 0.0075), 0.0022, 0, Math.PI * 2, true);
    outline.holes.push(hole);
  }
  const frameGeo = new THREE.ExtrudeGeometry(outline, { depth: FT, bevelEnabled: false, curveSegments: 48 });
  frameGeo.translate(0, 0, -FT / 2);
  g.add(mesh(frameGeo, m));
  // four struts on the back side holding the motor
  for (let i = 0; i < 4; i++) {
    const st = box(0.003, RH, 0.003, m);
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    st.position.set(Math.cos(a) * RH / 2, Math.sin(a) * RH / 2, -FT / 2 + 0.002);
    st.rotation.z = a - Math.PI / 2;
    g.add(st);
  }
  const rotor = new THREE.Group();
  g.add(rotor);
  const hub = mesh(new THREE.CylinderGeometry(0.02, 0.02, FT * 0.8, 32), m);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);
  const blade = new THREE.Shape();
  blade.moveTo(0.019, -0.009);
  blade.quadraticCurveTo(0.04, -0.016, 0.0545, -0.006);
  blade.quadraticCurveTo(0.057, 0.01, 0.052, 0.02);
  blade.quadraticCurveTo(0.034, 0.012, 0.019, 0.009);
  blade.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(blade, { depth: 0.0012, bevelEnabled: false, curveSegments: 12 });
  bladeGeo.translate(0, 0, -0.0006);
  for (let i = 0; i < 9; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i / 9) * Math.PI * 2;
    const b = mesh(bladeGeo, m);
    b.rotation.x = 0.55;
    pivot.add(b);
    rotor.add(pivot);
  }
  return { group: g, rotor };
}
const pcFans = [];

// ---------- side table + PC (white dual-chamber case, glass side and front) ----------
{
  const blk = new THREE.MeshStandardMaterial({ color: 0x141518, metalness: 0.4, roughness: 0.55 });
  const TT = DESK_Y;
  const table = new THREE.Group();
  const top = box(0.4, 0.022, 0.5, blk, 0.004);
  top.position.y = TT - 0.011;
  table.add(top);
  for (const [x, z] of [[-0.18, -0.23], [0.18, -0.23], [-0.18, 0.23], [0.18, 0.23]]) {
    const leg = box(0.025, TT - 0.04, 0.025, blk);
    leg.position.set(x, (TT - 0.04) / 2 + 0.02, z);
    table.add(leg);
    const wheel = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 16), mat.plastic);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, 0.02, z);
    table.add(wheel);
  }
  const rail = box(0.38, 0.02, 0.02, blk);
  rail.position.set(0, 0.12, 0.23);
  table.add(rail);
  table.position.set(1.1, 0, -0.55);
  table.rotation.y = 0;
  scene.add(table);

  // Case, matched to the photos: all white. Local axes: x = width (left glass side at -x,
  // motherboard wall at +x), y = height, z = depth (rear at -z, front glass at +z).
  // Glass wraps the front and left side with no pillar; the front-right corner is a chamfered
  // perforated panel that runs into a perforated right side; the top is white perforated mesh.
  const Wc = 0.29, Hc = 0.435, D = 0.415, CH = 0.095;
  const white = new THREE.MeshStandardMaterial({ color: 0xf1f0ed, roughness: 0.55 });
  const perf = new THREE.MeshStandardMaterial({ map: T.topMesh('#efeeeb', '#cfcdc8'), roughness: 0.7 });
  const inner = new THREE.MeshStandardMaterial({ color: 0xf2f1ee, roughness: 0.75, emissive: 0x3a2f66, emissiveIntensity: 0.25 });
  const pc = new THREE.Group();
  const add = (o, x, y, z) => { o.position.set(x, y, z); pc.add(o); return o; };
  const BASE = 0.055, TOP = 0.016, GH = Hc - BASE - TOP;

  // Chamfered footprint, used for the base and the top.
  const shape = new THREE.Shape();
  shape.moveTo(-Wc / 2, -D / 2);
  shape.lineTo(Wc / 2, -D / 2);
  shape.lineTo(Wc / 2, D / 2 - CH);
  shape.lineTo(Wc / 2 - CH, D / 2);
  shape.lineTo(-Wc / 2, D / 2);
  shape.closePath();
  const slab = (h, m) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 });
    geo.rotateX(Math.PI / 2);
    const o = mesh(geo, m);
    return o;
  };
  add(slab(BASE - 0.006, white), 0, BASE - 0.003, 0);
  const topSlab = slab(TOP - 0.006, perf);
  add(topSlab, 0, Hc - 0.003, 0);

  // Right side (perforated) and the chamfer panel.
  const sideLen = D - CH;
  add(box(0.006, GH, sideLen, perf), Wc / 2 - 0.003, BASE + GH / 2, -CH / 2);
  const perfOpen = new THREE.MeshStandardMaterial({ map: T.topMesh('#efeeeb', '#cfcdc8'), alphaMap: T.topMesh('#ffffff', '#000000'), alphaTest: 0.5, roughness: 0.7, side: THREE.DoubleSide });
  const cham = add(box(0.004, GH, CH * Math.SQRT2, perfOpen), Wc / 2 - CH / 2 - 0.002, BASE + GH / 2, D / 2 - CH / 2 - 0.002);
  cham.rotation.y = -Math.PI / 4;

  // Rear: white hex-perforated panel.
  const rearMat = new THREE.MeshStandardMaterial({ map: T.hexPanel(), roughness: 0.7, emissive: 0x3a2f66, emissiveIntensity: 0.2 });
  add(box(Wc - 0.01, GH, 0.008, rearMat), 0, BASE + GH / 2, -D / 2 + 0.004);
  // Inner motherboard wall (white tray) set in from the right side.
  add(box(0.008, GH, D - CH - 0.02, inner), Wc / 2 - 0.075, BASE + GH / 2, -CH / 2 - 0.01);
  // Floor: white slotted grille.
  add(mesh(new THREE.PlaneGeometry(Wc - 0.09, D - 0.02), new THREE.MeshStandardMaterial({ map: T.slotGrille(), roughness: 0.8 })), -0.04, BASE + 0.001, 0).rotation.x = -Math.PI / 2;
  // White corner post at the rear-left and thin trim where the glass meets the base and top.
  add(box(0.012, GH, 0.012, white), -Wc / 2 + 0.006, BASE + GH / 2, -D / 2 + 0.006);

  // Wraparound glass: front (+z) and left side (-x).
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
  add(new THREE.Mesh(new THREE.PlaneGeometry(Wc - CH, GH), glassMat), -CH / 2, BASE + GH / 2, D / 2 - 0.002);
  const left = add(new THREE.Mesh(new THREE.PlaneGeometry(D - 0.012, GH), glassMat), -Wc / 2 + 0.002, BASE + GH / 2, 0);
  left.rotation.y = -Math.PI / 2;

  // Front I/O under the front glass: audio, USB-C, USB-A, reset, power ring.
  const portMat = new THREE.MeshStandardMaterial({ color: 0x222326 });
  const fz = D / 2 + 0.0035;
  for (const [x, w] of [[-0.1, 0.004], [-0.08, 0.009], [-0.058, 0.012]]) add(box(w, 0.004, 0.002, portMat), x, BASE / 2, fz);
  add(box(0.011, 0.012, 0.004, white, 0.002), -0.032, BASE / 2, fz);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.0017, 10, 32), new THREE.MeshBasicMaterial({ color: 0xe8f4ff })), -0.008, BASE / 2, fz);

  const mx = Wc / 2 - 0.08; // motherboard face x (facing -x, toward the left glass)
  const pcb = new THREE.MeshStandardMaterial({ color: 0x1a1b1f, roughness: 0.6, metalness: 0.2 });
  add(box(0.006, 0.27, 0.25, pcb), mx, 0.27, -0.06);
  add(box(0.02, 0.09, 0.06, new THREE.MeshStandardMaterial({ color: 0x2a2c31, metalness: 0.6, roughness: 0.35 })), mx - 0.012, 0.36, -0.16);
  // Top radiator under the perforated top, with a purple LED edge.
  add(box(0.125, 0.028, 0.27, new THREE.MeshStandardMaterial({ color: 0xe6e5e1, roughness: 0.6 })), -0.03, Hc - TOP - 0.02, -0.055);
  add(box(0.006, 0.004, 0.25, new THREE.MeshBasicMaterial({ color: 0xb47bff })), -0.095, Hc - TOP - 0.035, -0.055);

  // Rear exhaust fan.
  {
    const f = makeFan();
    f.group.position.set(-0.02, 0.33, -D / 2 + 0.022);
    pc.add(f.group);
    pcFans.push(f.rotor);
  }

  // Three intake fans stacked behind the chamfered front corner.
  {
    const n = new V3(1, 0, 1).normalize();
    const c = new V3(Wc / 2 - CH / 2, 0, D / 2 - CH / 2).addScaledVector(n, -0.019);
    for (let i = 0; i < 3; i++) {
      const f = makeFan();
      f.group.position.set(c.x, BASE + 0.062 + i * 0.12, c.z);
      f.group.rotation.y = Math.PI / 4;
      pc.add(f.group);
      pcFans.push(f.rotor);
    }
  }

  // AIO pump head: white body, round LCD facing the left glass, purple ring.
  const pumpPos = new V3(mx - 0.03, 0.3, -0.07);
  const pump = add(mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 40), new THREE.MeshStandardMaterial({ color: 0xf0efec, roughness: 0.4 })), pumpPos.x, pumpPos.y, pumpPos.z);
  pump.rotation.z = Math.PI / 2;
  const lcd = add(new THREE.Mesh(new THREE.CircleGeometry(0.03, 48), new THREE.MeshBasicMaterial({ map: T.pumpScreen(26), toneMapped: false })), pumpPos.x - 0.0255, pumpPos.y, pumpPos.z);
  lcd.rotation.y = -Math.PI / 2;
  const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0028, 12, 48), new THREE.MeshBasicMaterial({ color: 0xa25bff })), pumpPos.x - 0.025, pumpPos.y, pumpPos.z);
  ring.rotation.y = Math.PI / 2;

  // White sleeved tubes from the pump up to the radiator.
  const tubeMat = new THREE.MeshStandardMaterial({ color: 0xf3f2ef, roughness: 0.8 });
  for (const s of [0, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new V3(pumpPos.x - 0.01, pumpPos.y - 0.02, pumpPos.z + 0.012 + s * 0.016),
      new V3(pumpPos.x - 0.06 - s * 0.012, pumpPos.y - 0.07, pumpPos.z + 0.05 + s * 0.02),
      new V3(pumpPos.x - 0.07 - s * 0.012, pumpPos.y + 0.02, pumpPos.z + 0.1 + s * 0.018),
      new V3(-0.04 - s * 0.012, Hc - TOP - 0.04, 0.055 + s * 0.016),
    ]);
    add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.0065, 10, false), tubeMat), 0, 0, 0);
  }

  // RAM with blue RGB, to the front of the pump.
  for (const dz of [0, 0.014]) {
    add(box(0.03, 0.13, 0.006, pcb), mx - 0.018, 0.29, 0.0 + dz);
    add(box(0.004, 0.13, 0.0065, new THREE.MeshBasicMaterial({ color: 0x6a6cff })), mx - 0.034, 0.29, 0.0 + dz);
  }

  // GPU, horizontal under the CPU, black with a silver accent.
  add(box(0.12, 0.05, 0.27, new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.45, metalness: 0.4 }), 0.006), mx - 0.065, 0.18, -0.06);
  add(box(0.004, 0.003, 0.2, new THREE.MeshStandardMaterial({ color: 0xb8bbc2, metalness: 0.9, roughness: 0.2 })), mx - 0.126, 0.205, -0.06);

  // Interior light: cool blue-violet glow.
  const glow = new THREE.PointLight(0x7a6cff, 1.2, 1.4, 2);
  glow.position.set(-0.03, 0.28, 0.02);
  pc.add(glow);

  pc.position.set(0, TT, 0);
  table.add(pc);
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
// Matte paper: Lambert has no specular, so no glare. toneMapped off keeps black ink black and
// the paper white instead of ACES greying both. Emissive (0 on the desk) lights it evenly while held.
const resumeMat = new THREE.MeshLambertMaterial({ map: T.resume(CONFIG), emissive: 0xffffff, emissiveIntensity: 0, toneMapped: false });
resumeMat.emissiveMap = resumeMat.map;
// A gentle curve across the sheet (edges ~4 mm toward the viewer) so light falls off like real paper.
const paperGeo = new THREE.PlaneGeometry(PAPER.w, PAPER.h, 24, 1);
{
  const pos = paperGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / (PAPER.w / 2);
    pos.setZ(i, 0.004 * u * u);
  }
  paperGeo.computeVertexNormals();
}
const sheet = new THREE.Mesh(paperGeo, resumeMat);
{
  // back of the sheet: same curved surface seen from behind, plain paper
  const back = new THREE.Mesh(paperGeo, new THREE.MeshLambertMaterial({ color: 0xf2f0ea, side: THREE.BackSide }));
  sheet.add(back);
}
// Soft drop shadow behind the held page (invisible on the desk) so it reads as a sheet in space.
const paperShadow = (() => {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 320;
  const g = c.getContext('2d');
  g.filter = 'blur(14px)';
  g.fillStyle = 'rgba(0,0,0,1)';
  g.fillRect(34, 34, 188, 252);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(PAPER.w * 1.3, PAPER.h * 1.26), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  m.position.set(0.006, -0.008, -0.012);
  m.raycast = () => {}; // never part of the clickable area
  sheet.add(m);
  return m;
})();
// While held: no mipmap blending (the texture is about screen size, so that only blurs the text).
function setPaperSharp(on) {
  const t = resumeMat.map;
  if (!t || !t.isTexture || t.isCanvasTexture) return;
  t.minFilter = on ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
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
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    resumeMat.map = t;
    resumeMat.emissiveMap = t;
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
  const dipMat = new THREE.MeshLambertMaterial({ map: T.diploma(CONFIG), emissive: 0xffffff, emissiveIntensity: 0 });
  dipMat.emissiveMap = dipMat.map;
  glowMats.degree = [dipMat];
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
  // Hanging hardware on the back: a D-ring on each side rail and a wire that peaks in the
  // middle, the shape it takes when hung on a nail.
  const zb = -d / 2 - 0.003;
  const ringX = w / 2 - b / 2;
  const ringY = h * 0.18;
  for (const sx of [-1, 1]) {
    const ring = mesh(new THREE.TorusGeometry(0.007, 0.0016, 8, 20, Math.PI), mat.metal);
    ring.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
    ring.position.set(sx * ringX, ringY, zb);
    degree.add(ring);
    const plate = box(0.01, 0.018, 0.002, mat.metal);
    plate.position.set(sx * ringX, ringY, zb + 0.0015);
    degree.add(plate);
  }
  const wireCurve = new THREE.CatmullRomCurve3([
    new V3(-ringX + 0.006, ringY, zb),
    new V3(-ringX * 0.5, ringY + 0.03, zb - 0.001),
    new V3(0, ringY + 0.045, zb - 0.002),
    new V3(ringX * 0.5, ringY + 0.03, zb - 0.001),
    new V3(ringX - 0.006, ringY, zb),
  ]);
  degree.add(mesh(new THREE.TubeGeometry(wireCurve, 48, 0.0012, 6, false), mat.metal));
  if (CONFIG.degree.image) {
    new THREE.TextureLoader().load(CONFIG.degree.image, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      dipMat.map = t;
      dipMat.emissiveMap = t;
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
INSPECTABLE.degree = {
  obj: degree, w: FRAME.w, h: FRAME.h, rest: degreeRest,
  hoverFx: (h, o, q) => { o.position.z += 0.02 * h; o.quaternion.multiply(q.setFromAxisAngle(new V3(1, 0, 0), -0.06 * h)); },
};

// ---------- furniture for future objects ----------
// Surfaces other code can place things on: { y: top surface height, x: [min, max], z: centre }.
const SURFACES = {};
let symbotRig = null;
{
  const darkWood = new THREE.MeshStandardMaterial({ map: T.wood('#3a2416', 41, [0.6, 0.4]), roughness: 0.55 });

  // Floating wall shelf behind the monitors, on the right (opposite the degree).
  const SW = 0.62, SD = 0.17, ST = 0.032, SY = 1.43;
  // Centred between the degree frame's right edge and the window trim's left edge.
  const frameRight = -0.6 + 0.42 / 2;
  const windowLeft = 1.08 - 0.69 / 2;
  const SX = (frameRight + windowLeft) / 2;
  const shelf = box(SW, ST, SD, darkWood, 0.004);
  shelf.position.set(SX, SY - ST / 2, WALL_Z + SD / 2);
  scene.add(shelf);
  SURFACES.wallShelf = { y: SY, x: [SX - SW / 2 + 0.02, SX + SW / 2 - 0.02], z: WALL_Z + SD / 2 };

  // Desk-scale SymBot model on a wooden plinth with an engraved plaque.
  {
    const plinthMat = new THREE.MeshStandardMaterial({ map: T.wood('#8a5a32', 53, [0.25, 0.25]), roughness: 0.45 });
    const PW = 0.23, PH = 0.038, PD = 0.14; // tall enough for the three-line plaque
    const plinth = new THREE.Group();
    const block = box(PW, PH, PD, plinthMat, 0.004);
    block.position.y = PH / 2;
    plinth.add(block);
    const plaqueLines = ['Robotic Applications Engineer', 'Symbotic', '2025-Present'];
    const plaqueMat = new THREE.MeshStandardMaterial({ map: T.plaque(plaqueLines), metalness: 0.75, roughness: 0.32 });
    // plate height follows the texture's aspect so the lettering isn't stretched
    const plate = box(0.15, (0.15 * (110 + (plaqueLines.length - 1) * 52)) / 1024, 0.0016, plaqueMat);
    plate.position.set(0, PH / 2, PD / 2 + 0.0009);
    plinth.add(plate);
    for (const sx of [-1, 1]) {
      const screw = mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.0006, 10), new THREE.MeshStandardMaterial({ color: 0xbfc3c7, metalness: 0.9, roughness: 0.25 }));
      screw.rotation.x = Math.PI / 2;
      screw.position.set(sx * 0.071, PH / 2, PD / 2 + 0.0018); // plate side edges, mid-height
      plinth.add(screw);
    }

    // SymBot, current generation: green hood at the front (+x), smaller green cover at the rear,
    // aluminum lift masts at both ends of an open bay, flat telescoping tines that carry the case,
    // and big copper-tired drive wheels. x = length, z = width, y = up.
    const bot = new THREE.Group();
    const green = new THREE.MeshStandardMaterial({ color: 0x4fae2e, roughness: 0.38, metalness: 0.05 });
    const alu = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 0.85, roughness: 0.28 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.6, metalness: 0.2 });
    const BLEN = 0.2, BW2 = 0.078, FRONT = 0.1, REAR = -0.1;
    const add = (o, x, y, z) => { o.position.set(x, y, z); bot.add(o); return o; };

    // chassis rails and the retracted-finger "fence" along both sides of the bay
    for (const sz of [-1, 1]) {
      add(box(BLEN - 0.01, 0.007, 0.006, alu, 0.001), 0, 0.009, sz * BW2 / 2);
      for (let i = 0; i < 7; i++) add(box(0.007, 0.006, 0.004, alu), -0.06 + i * 0.014, 0.015, sz * (BW2 / 2 + 0.001));
    }
    // front hood
    const hood = add(box(0.062, 0.09, BW2 + 0.012, green, 0.02), FRONT - 0.031, 0.05, 0);
    hood.scale.y = 1;
    const faceZ = 0;
    for (const sz of [-1, 1]) {
      // headlight grilles with LEDs
      add(box(0.004, 0.014, 0.024, dark, 0.002), FRONT + 0.0005, 0.046, sz * 0.022);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.003, 10, 8), new THREE.MeshBasicMaterial({ color: 0xeaf6ff }));
      add(led, FRONT + 0.002, 0.046, sz * 0.016);
      // side vent
      add(box(0.024, 0.012, 0.003, dark, 0.002), FRONT - 0.03, 0.055, sz * (BW2 / 2 + 0.0065));
    }
    add(new THREE.Mesh(new THREE.SphereGeometry(0.0028, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffa040 })), FRONT - 0.003, 0.078, 0.026);
    add(box(0.003, 0.008, 0.018, new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 })), FRONT + 0.0005, 0.031, faceZ);
    // rear cover
    add(box(0.03, 0.062, BW2 + 0.008, green, 0.012), REAR + 0.015, 0.037, 0);
    // e-stops: red mushroom buttons on yellow collars, on top of the hood and the rear cover
    // built pointing up (+y), then turned so the button faces outward from the end face
    const estop = (x, y, z, dir) => {
      const g = new THREE.Group();
      const collar = mesh(new THREE.CylinderGeometry(0.0062, 0.0068, 0.003, 20), new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.45 }));
      collar.position.y = 0.0015;
      const stem = mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.003, 14), dark);
      stem.position.y = 0.0045;
      const cap = mesh(new THREE.SphereGeometry(0.0052, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd81e1e, roughness: 0.35 }));
      cap.scale.y = 0.6;
      cap.position.y = 0.006;
      g.add(collar, stem, cap);
      g.rotation.z = -dir * Math.PI / 2;
      add(g, x, y, z);
    };
    estop(FRONT, 0.066, -0.026, 1); // front face, upper corner opposite the amber light
    estop(REAR, 0.052, 0, -1); // rear face, centred
    // drive wheels (copper tire, silver hub) near the front, small casters at the rear
    for (const sz of [-1, 1]) {
      const tire = mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.008, 28), new THREE.MeshStandardMaterial({ color: 0xc8763c, roughness: 0.55 }));
      tire.rotation.x = Math.PI / 2;
      add(tire, FRONT - 0.05, 0.019, sz * (BW2 / 2 + 0.006));
      const hub = mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.0085, 28), new THREE.MeshStandardMaterial({ color: 0xdfe2e6, metalness: 0.85, roughness: 0.22 }));
      hub.rotation.x = Math.PI / 2;
      add(hub, FRONT - 0.05, 0.019, sz * (BW2 / 2 + 0.0062));
      const cap = mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.009, 12), dark);
      cap.rotation.x = Math.PI / 2;
      add(cap, FRONT - 0.05, 0.019, sz * (BW2 / 2 + 0.0064));
      const caster = mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.005, 16), dark);
      caster.rotation.x = Math.PI / 2;
      add(caster, REAR + 0.012, 0.007, sz * (BW2 / 2 - 0.004));
    }
    // lift masts: two aluminum uprights per end and a top crossbar
    const MAST_H = 0.118;
    for (const mx of [FRONT - 0.068, REAR + 0.036]) {
      for (const sz of [-1, 1]) {
        add(box(0.008, MAST_H, 0.006, alu, 0.001), mx, 0.012 + MAST_H / 2, sz * (BW2 / 2 - 0.004));
      }
      add(box(0.009, 0.006, BW2, alu, 0.001), mx, 0.012 + MAST_H, 0);
      // one timing belt per lift, centred between the uprights, from a pulley under the
      // top crossbar down to one at the base
      add(box(0.0016, MAST_H - 0.016, 0.006, dark), mx, 0.012 + MAST_H / 2, 0);
      for (const py of [0.02, 0.012 + MAST_H - 0.008]) {
        const pulley = mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0075, 18), alu);
        pulley.rotation.x = Math.PI / 2;
        add(pulley, mx, py, 0);
      }
    }

    // Lift carriage (moves up) carrying the slats, the extension arms and the case.
    const lift = new THREE.Group();
    bot.add(lift);
    for (const sx of [-0.05, -0.016, 0.018]) {
      const slat = box(0.006, 0.004, BW2 - 0.012, alu);
      slat.position.set(sx, 0.016, 0);
      lift.add(slat);
    }
    // black tine bar along the root side of the carriage; the tines extend from it toward +z
    const TINE_ROOT = -(BW2 / 2 - 0.007);
    const tineBar = box(0.104, 0.011, 0.008, dark, 0.0015);
    tineBar.position.set(-0.016, 0.022, TINE_ROOT);
    lift.add(tineBar);
    // Extension tines: flat blades that telescope sideways toward +z, carrying the case with them.
    const reach = new THREE.Group();
    lift.add(reach);
    const TINE_LEN = BW2 - 0.016;
    for (const ax of [-0.05, -0.016, 0.018]) {
      const outer = box(0.011, 0.0018, TINE_LEN, alu);
      outer.position.set(ax, 0.0195, TINE_ROOT + 0.004 + TINE_LEN / 2);
      lift.add(outer);
      const inner = box(0.009, 0.0014, TINE_LEN - 0.004, new THREE.MeshStandardMaterial({ color: 0xe4e6e9, metalness: 0.9, roughness: 0.2 }));
      inner.position.set(ax, 0.0212, TINE_ROOT + 0.006 + TINE_LEN / 2);
      reach.add(inner);
    }
    const cargo = box(0.06, 0.036, 0.05, new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 0.9 }), 0.002);
    cargo.position.set(-0.016, 0.0402, 0.002);
    reach.add(cargo); // the tines carry the case, so it travels out with them
    const tape = box(0.061, 0.0012, 0.012, new THREE.MeshStandardMaterial({ color: 0xc9a26b, roughness: 0.6 }));
    tape.position.set(-0.016, 0.0588, 0.002);
    reach.add(tape);
    symbotRig = { lift, reach, BW2 };

    bot.position.y = PH;
    bot.rotation.y = 0.18; // angled for a 3/4 view while staying on the plinth
    plinth.add(bot);
    plinth.position.set(SX, SY, WALL_Z + SD / 2 + 0.005);
    plinth.rotation.y = -0.12;
    scene.add(plinth);
    tagHot(plinth, 'symbot');
    // Inspect framing uses the model's measured bounds; its origin is the plinth's bottom,
    // so the view centres on the bounding-box centre instead.
    plinth.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(plinth);
    const size = bb.getSize(new V3());
    const center = plinth.worldToLocal(bb.getCenter(new V3()));
    INSPECTABLE.symbot = {
      obj: plinth, w: Math.max(size.x, size.z) * 1.15, h: size.y * 1.15, center,
      rest: { pos: plinth.position.clone(), quat: plinth.quaternion.clone() },
      hoverFx: (h, o, q) => { o.position.y += 0.012 * h; o.quaternion.multiply(q.setFromAxisAngle(new V3(0, 1, 0), 0.12 * h)); },
    };
  }

  // Slim bookshelf standing to the left of the desk, against the wall.
  // Top sits just below the middle of the degree frame (y 1.5); moved left so the upper shelves clear the desk.
  const BW = 0.36, BD = 0.26, BH = 1.45, PT = 0.022, BX = -1.28;
  const bz = WALL_Z + BD / 2 + 0.005;
  const bs = new THREE.Group();
  for (const sx of [-1, 1]) {
    const side = box(PT, BH, BD, darkWood);
    side.position.set(sx * (BW / 2 - PT / 2), BH / 2, 0);
    bs.add(side);
  }
  const topP = box(BW, PT, BD, darkWood);
  topP.position.y = BH - PT / 2;
  bs.add(topP);
  const plinth = box(BW - 2 * PT, 0.07, BD - 0.02, darkWood);
  plinth.position.set(0, 0.035, 0.01);
  bs.add(plinth);
  const back = box(BW - 2 * PT, BH - PT, 0.006, new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.8 }));
  back.position.set(0, (BH - PT) / 2, -BD / 2 + 0.003);
  bs.add(back);
  const levels = [0.07, 0.34, 0.61, 0.88, 1.15];
  SURFACES.bookshelf = [];
  for (const ly of levels) {
    const p = box(BW - 2 * PT, PT, BD - 0.01, darkWood);
    p.position.set(0, ly + PT / 2, 0.005);
    bs.add(p);
    SURFACES.bookshelf.push({ y: ly + PT, x: [BX - BW / 2 + PT + 0.01, BX + BW / 2 - PT - 0.01], z: bz });
  }
  SURFACES.bookshelf.push({ y: BH, x: [BX - BW / 2 + 0.01, BX + BW / 2 - 0.01], z: bz, top: true });
  bs.position.set(BX, 0, bz);
  scene.add(bs);

  // Warm LED strips under the front edge of each shelf (and under the top), lighting each
  // compartment from above (faked with additive light pools); one soft point light in front
  // carries the glow out into the left side of the room.
  {
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xffe2bd });
    // Warm pool of light under each strip, faked with a soft additive gradient on the shelf
    // below and on the back panel; real area lights cost far too much per pixel.
    const poolTex = (() => {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 128;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(128, 128, 8, 128, 128, 150);
      grd.addColorStop(0, 'rgba(255,205,150,1)');
      grd.addColorStop(1, 'rgba(255,205,150,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 128);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const poolMat = (o) => new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
    const stripW = BW - 2 * PT - 0.02;
    const undersides = [...levels.slice(1), BH - PT];
    for (const uy of undersides) {
      const overCert = Math.abs(uy - levels[4]) < 0.001;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(stripW, 0.003, 0.008), ledMat);
      strip.position.set(0, uy - 0.002, BD / 2 - 0.02);
      bs.add(strip);
      const below = levels.filter((l) => l < uy - 0.01).pop();
      if (below !== undefined) {
        const floorPool = new THREE.Mesh(new THREE.PlaneGeometry(stripW, BD - 0.03), poolMat(overCert ? 0.12 : 0.28));
        floorPool.rotation.x = -Math.PI / 2; // brightest edge (texture bottom) faces the front, under the strip
        floorPool.position.set(0, below + PT + 0.0015, 0.01);
        bs.add(floorPool);
        const backPool = new THREE.Mesh(new THREE.PlaneGeometry(stripW, uy - below - PT), poolMat(overCert ? 0.08 : 0.18));
        backPool.rotation.z = Math.PI;
        backPool.position.set(0, (uy + below + PT) / 2, -BD / 2 + 0.008);
        bs.add(backPool);
      }
    }
  }

  // Second shelf down: standing frame with the NASA internship certificate.
  {
    const ly = levels[3] + PT;
    const fw = 0.16, fh = 0.124, fb = 0.011, fd = 0.011;
    const frame = new THREE.Group();
    const black = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.45 });
    for (const [w, h, x, y] of [[fw, fb, 0, fh / 2 - fb / 2], [fw, fb, 0, -fh / 2 + fb / 2], [fb, fh - 2 * fb, -fw / 2 + fb / 2, 0], [fb, fh - 2 * fb, fw / 2 - fb / 2, 0]]) {
      const p = box(w, h, fd, black, 0.002);
      p.position.set(x, y, 0);
      frame.add(p);
    }
    const certMat = new THREE.MeshLambertMaterial({ map: T.nasaCert(CONFIG), emissive: 0xffffff, emissiveIntensity: 0 });
    certMat.emissiveMap = certMat.map;
    glowMats.nasa = [certMat];
    const cert = new THREE.Mesh(new THREE.PlaneGeometry(fw - 2 * fb, fh - 2 * fb), certMat);
    cert.position.z = -0.001;
    frame.add(cert);
    const backBoard = box(fw - 0.004, fh - 0.004, 0.003, new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.9 }));
    backBoard.position.z = -fd / 2;
    frame.add(backBoard);
    // Easel leg: hinged high on the back board, angled back and down so its foot sits on the
    // shelf at the same level as the frame's bottom edge.
    const hinge = new V3(0, fh * 0.18, -fd / 2 - 0.002);
    const foot = new V3(0, -fh / 2, -fd / 2 - 0.065);
    const legDir = foot.clone().sub(hinge);
    const legLen = legDir.length();
    const easel = box(0.028, legLen, 0.004, black, 0.0015);
    easel.position.copy(hinge).lerp(foot, 0.5);
    easel.quaternion.setFromUnitVectors(new V3(0, 1, 0), legDir.normalize());
    frame.add(easel);
    const hingeBlock = box(0.034, 0.012, 0.004, black);
    hingeBlock.position.copy(hinge).add(new V3(0, 0, 0.001));
    frame.add(hingeBlock);
    frame.position.set(-0.05, ly + fh / 2 + 0.002, 0.03);
    frame.rotation.set(-0.04, 0.3, 0);
    bs.add(frame);
    scene.updateMatrixWorld(true);
    scene.attach(frame);
    tagHot(frame, 'nasa');
    INSPECTABLE.nasa = {
      obj: frame, w: fw, h: fh, rest: { pos: frame.position.clone(), quat: frame.quaternion.clone() },
      hoverFx: (h, o, q) => { o.position.y += 0.012 * h; o.quaternion.multiply(q.setFromAxisAngle(new V3(1, 0, 0), -0.08 * h)); },
    };
    if (CONFIG.nasaCert && CONFIG.nasaCert.image) {
      new THREE.TextureLoader().load(CONFIG.nasaCert.image, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        certMat.map = t;
        certMat.emissiveMap = t;
        certMat.needsUpdate = true;
        const aspect = t.image.width / t.image.height;
        const ow = fw - 2 * fb, oh = fh - 2 * fb;
        const w = Math.min(ow, oh * aspect);
        cert.geometry.dispose();
        cert.geometry = new THREE.PlaneGeometry(w, w / aspect);
      });
    }
  }

  // Top shelf: small lucky bamboo in a white ceramic pot.
  {
    const ly = levels[4] + PT;
    const g = new THREE.Group();
    const pot = mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.06, 32), new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.35 }));
    pot.position.y = 0.03;
    g.add(pot);
    const pebbles = mesh(new THREE.CircleGeometry(0.035, 24), new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.95 }));
    pebbles.rotation.x = -Math.PI / 2;
    pebbles.position.y = 0.056;
    g.add(pebbles);
    const stalkMat = new THREE.MeshStandardMaterial({ color: 0x7a9a3c, roughness: 0.55 });
    const nodeMat = new THREE.MeshStandardMaterial({ color: 0x5c7a2a, roughness: 0.6 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f7f35, roughness: 0.6, side: THREE.DoubleSide });
    const leafGeo = new THREE.SphereGeometry(1, 12, 8);
    for (const [x, z, h, lean] of [[-0.012, 0.004, 0.145, -0.05], [0.013, -0.006, 0.115, 0.06], [0.002, 0.014, 0.085, 0.02]]) {
      const st = new THREE.Group();
      const stalk = mesh(new THREE.CylinderGeometry(0.0055, 0.006, h, 12), stalkMat);
      stalk.position.y = h / 2;
      st.add(stalk);
      for (let y = 0.04; y < h - 0.01; y += 0.04) {
        const node = mesh(new THREE.TorusGeometry(0.006, 0.0012, 6, 16), nodeMat);
        node.rotation.x = Math.PI / 2;
        node.position.y = y;
        st.add(node);
      }
      for (let i = 0; i < 4; i++) {
        const leaf = mesh(leafGeo, leafMat);
        leaf.scale.set(0.006, 0.0012, 0.03);
        const a = (i / 4) * Math.PI * 2 + x * 40;
        leaf.position.set(Math.cos(a) * 0.018, h + 0.004 + (i % 2) * 0.008, Math.sin(a) * 0.018);
        leaf.rotation.set(0.5, -a + Math.PI / 2, 0);
        st.add(leaf);
      }
      st.position.set(x, 0.05, z);
      st.rotation.z = lean;
      g.add(st);
    }
    g.position.set(-0.05, ly, 0.02);
    bs.add(g);
  }

  {
    const fillL = new THREE.PointLight(0xffc48a, 0.8, 2.6, 2);
    fillL.position.set(BX + 0.12, 0.95, bz + 0.4);
    scene.add(fillL);
  }
}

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
  github: () => ({ title: 'GitHub', sub: 'Click a repository on the screen to read its README. Scroll to read more.', href: CONFIG.github.url, cta: 'Open GitHub' }),
  linkedin: () => CONFIG.linkedin.url
    ? { title: 'LinkedIn', sub: 'Scroll the screen to read. Expand the skills list at the bottom.', href: CONFIG.linkedin.url, cta: 'Open LinkedIn' }
    : { title: 'LinkedIn', sub: 'Add your profile URL to linkedin.url in src/config.js.' },
  resume: () => CONFIG.resume.pdf
    ? { title: 'Résumé', sub: 'Updated December 2026.', href: CONFIG.resume.pdf, cta: 'Open PDF' }
    : { title: 'Résumé', sub: 'Preview drawn from config. Set resume.pdf to link the real file.' },
  degree: () => ({
    title: CONFIG.degree.title || 'Degree',
    sub: `${CONFIG.degree.school}. Drag to rotate, scroll to zoom.`,
    href: CONFIG.degree.link || CONFIG.degree.image || '',
    cta: CONFIG.degree.link ? 'View verified credential' : 'Open full image',
  }),
  symbot: () => ({
    title: 'SymBot',
    sub: 'Robotics Applications Engineer at Symbotic since September 2025. Drag to rotate, scroll to zoom.',
    href: '',
  }),
  nasa: () => ({
    title: CONFIG.nasaCert.title,
    sub: `${CONFIG.nasaCert.org}. Drag to rotate, scroll to zoom.`,
    href: CONFIG.nasaCert.image || '',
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
const inspect = { yaw: 0, pitch: 0, vy: 0, vp: 0, zoom: 1, base: new Q(), pos: new V3(), fwd: new V3(), up: new V3(), lift: 0, d: 0.6 };

// Screen space kept clear for the UI while something is held up: name tag and menu on top,
// the info panel at the bottom (taller on phones, where the menu also moves to the bottom).
function clearArea() {
  const phone = innerWidth <= 600;
  const top = phone ? 70 : 84;
  const bottom = phone ? 300 : 196;
  return { top, bottom };
}
// Distance d that fits a w x h object into the clear area (fill = share of that area it may use),
// and lift = how far to move it up (world units, along the camera's up) so it sits centred there.
function fitClear(w, h, fill = 0.9) {
  const { vHalf, hHalf } = halfAngles();
  const { top, bottom } = clearArea();
  const availFrac = Math.max(0.35, (innerHeight - top - bottom) / innerHeight);
  const d = Math.max(w / (fill * (camera.aspect < 1 ? 0.96 : 0.9)) / 2 / Math.tan(hHalf), h / (fill * availFrac) / 2 / Math.tan(vHalf));
  const centerPx = top + (innerHeight - top - bottom) / 2;
  const ndcY = 1 - (2 * centerPx) / innerHeight;
  return { d, lift: ndcY * d * Math.tan(vHalf) };
}

function goTo(key) {
  if (busy) return;
  if (mode !== 'desk') return goBack(() => goTo(key));
  busy = true;
  mode = key;
  hover[key] = 0;
  ui.tip.classList.remove('on');
  if (key === 'github' || key === 'linkedin') leanIn(key);
  else if (key === 'resume') pickUpResume();
  else if (INSPECTABLE[key]) inspectItem(key);
}

function leanIn(key) {
  const m = monitors[key];
  const center = m.center();
  const normal = m.normal();
  const { d, lift } = fitClear(m.w, m.h, 0.94);
  // screen-up: perpendicular to the screen normal, pointing world-up
  const up = new V3(0, 1, 0).addScaledVector(normal, -normal.y).normalize();
  // move the camera (and where it looks) down so the screen lands in the clear area
  const look = center.clone().addScaledVector(up, -lift);
  tweenView(look.clone().addScaledVector(normal, d), look, 1.25, () => {
    busy = false;
    showPanel(key);
  });
}

function pickUpResume() {
  const f = baseFrame();
  const { d, lift } = fitClear(PAPER.w, PAPER.h, 0.96);
  const camUp = new V3(0, 1, 0).applyQuaternion(f.quat);
  const end = f.pos.clone().addScaledVector(f.fwd, d).addScaledVector(camUp, lift);
  // light the held page evenly, like paper under a lamp (still matte: no specular at all)
  const glowFrom = resumeMat.emissiveIntensity;
  setPaperSharp(true);
  tween(1.15, (k) => {
    resumeMat.emissiveIntensity = glowFrom + (0.62 - glowFrom) * k;
    paperShadow.material.opacity = 0.55 * k;
  });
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

function inspectItem(key) {
  const item = INSPECTABLE[key];
  const o = item.obj;
  const f = baseFrame();
  const { vHalf, hHalf } = halfAngles();
  const fit = fitClear(item.w, item.h, 0.8);
  inspect.d = fit.d;
  inspect.lift = fit.lift;
  inspect.up.set(0, 1, 0).applyQuaternion(f.quat);
  inspect.base.copy(f.quat);
  inspect.pos.copy(f.pos);
  inspect.fwd.copy(f.fwd);
  inspect.yaw = inspect.pitch = inspect.vy = inspect.vp = 0;
  inspect.zoom = 1;
  const start = o.position.clone();
  const startQ = o.quaternion.clone();
  const end = f.pos.clone().addScaledVector(f.fwd, inspect.d).addScaledVector(inspect.up, inspect.lift);
  if (item.center) end.sub(item.center.clone().applyQuaternion(f.quat));
  const ctrl = start.clone().lerp(end, 0.5);
  ctrl.z += 0.15;
  ctrl.y += 0.05;
  const spin = new Q();
  const yAxis = new V3(0, 1, 0);
  const target = new Q();
  dimTo(0.72, 0.9);
  glowTo(key, GLOW[key] || 0, 1.2);
  tween(1.2, (k) => {
    bezier(start, ctrl, end, k, o.position);
    spin.setFromAxisAngle(yAxis, -Math.PI * 2 * (1 - k) * 0.5);
    target.copy(f.quat).multiply(spin);
    o.quaternion.slerpQuaternions(startQ, target, k);
  }, () => {
    busy = false;
    showPanel(key); // the panel text carries the drag/zoom instructions; the hint would sit under it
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
    SCREENS[was].reset();
    el.style.cursor = 'default';
    tweenView(HOME.pos.clone(), HOME.look.clone(), 1.0, finish);
  } else if (was === 'resume') {
    const start = sheet.position.clone();
    const startQ = sheet.quaternion.clone();
    const ctrl = start.clone().lerp(sheetRest.pos, 0.5);
    ctrl.y += 0.18;
    dimTo(0, 0.9);
    const glowFrom = resumeMat.emissiveIntensity;
    tween(0.8, (k) => {
      resumeMat.emissiveIntensity = glowFrom * (1 - k);
      paperShadow.material.opacity = 0.55 * (1 - k);
    }, () => setPaperSharp(false));
    tween(1.0, (k) => {
      bezier(start, ctrl, sheetRest.pos, k, sheet.position);
      sheet.quaternion.slerpQuaternions(startQ, sheetRest.quat, k);
    }, finish);
  } else if (INSPECTABLE[was]) {
    const { obj: o, rest } = INSPECTABLE[was];
    glowTo(was, 0, 0.9);
    const start = o.position.clone();
    const startQ = o.quaternion.clone();
    const ctrl = start.clone().lerp(rest.pos, 0.5);
    ctrl.z += 0.12;
    dimTo(0, 0.9);
    tween(1.0, (k) => {
      bezier(start, ctrl, rest.pos, k, o.position);
      o.quaternion.slerpQuaternions(startQ, rest.quat, k);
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
function screenPoint(e, key) {
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(pointer, camera);
  const hit = ray.intersectObject(monitors[key].screen, false)[0];
  return hit && hit.uv ? SCREENS[key].toCanvas(hit.uv) : null;
}
function openUrl(href) {
  const a = document.createElement('a');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
el.addEventListener('pointermove', (e) => {
  pointerN.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (INSPECTABLE[mode] && !busy && down) {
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
  if (SCREENS[mode] && !busy) {
    el.style.cursor = SCREENS[mode].hover(screenPoint(e, mode)) ? 'pointer' : 'default';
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
  if (INSPECTABLE[mode]) el.setPointerCapture(e.pointerId);
});
el.addEventListener('pointerup', (e) => {
  const wasDrag = dragging;
  down = null;
  dragging = false;
  if (wasDrag || busy) return;
  const key = pick(e);
  if (mode === 'desk') {
    if (key) goTo(key);
  } else if (SCREENS[mode]) {
    const pt = screenPoint(e, mode);
    if (pt) {
      const act = SCREENS[mode].click(pt);
      if (act && act.url) openUrl(act.url);
    } else if (key !== mode) goBack();
  } else if (key !== mode) goBack();
});
el.addEventListener('pointerleave', () => {
  hovered = null;
  ui.tip.classList.remove('on');
  pointerN.set(0, 0);
});
el.addEventListener('wheel', (e) => {
  if (SCREENS[mode] && !busy) {
    e.preventDefault();
    SCREENS[mode].scroll(e.deltaY);
    return;
  }
  if (!INSPECTABLE[mode] || busy) return;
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

let frames = 0, slowTime = 0, warmup = 30;
renderer.setAnimationLoop(() => {
  const rawDt = clock.getDelta();
  // Tweens run on wall-clock time so a slow frame rate never slows the animations down.
  const tweenDt = Math.min(rawDt, 0.25);
  const dt = Math.min(rawDt, 0.1);
  const t = clock.elapsedTime;

  // Adaptive resolution: if the average frame takes longer than ~28 ms, render fewer pixels.
  if (warmup > 0) warmup--;
  else {
    frames++;
    slowTime += rawDt;
    if (frames === 45) {
      const avg = slowTime / frames;
      if (avg > 0.028 && pixelRatio > 0.75) {
        pixelRatio = Math.max(0.75, pixelRatio - 0.25);
        renderer.setPixelRatio(pixelRatio);
        warmup = 20;
      }
      frames = 0;
      slowTime = 0;
    }
  }

  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t += tweenDt;
    const k = Math.min(1, tw.t / tw.duration);
    tw.update(ease(k));
    if (k >= 1) {
      tweens.splice(i, 1);
      tw.done && tw.done();
    }
  }

  const amt = 0; // no head movement; hover effects only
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
    for (const k in INSPECTABLE) {
      const it = INSPECTABLE[k];
      it.obj.position.copy(it.rest.pos);
      it.obj.quaternion.copy(it.rest.quat);
      it.hoverFx(hover[k], it.obj, tmpQ);
    }
  }

  if (INSPECTABLE[mode] && !busy) {
    const io = INSPECTABLE[mode].obj;
    if (!down) {
      inspect.yaw += inspect.vy;
      inspect.pitch = THREE.MathUtils.clamp(inspect.pitch + inspect.vp, -1.1, 1.1);
      inspect.vy *= 0.93;
      inspect.vp *= 0.9;
      if (Math.abs(inspect.vp) < 0.001) inspect.pitch += (0 - inspect.pitch) * (1 - Math.exp(-dt * 1.5));
    }
    tmpQ.setFromAxisAngle(yAxis, inspect.yaw);
    tmpQ2.setFromAxisAngle(xAxis, inspect.pitch);
    io.quaternion.copy(inspect.base).multiply(tmpQ2).multiply(tmpQ);
    const target = inspect.pos.clone().addScaledVector(inspect.fwd, inspect.d * inspect.zoom).addScaledVector(inspect.up, inspect.lift * inspect.zoom);
    const ctr = INSPECTABLE[mode].center;
    if (ctr) target.sub(ctr.clone().applyQuaternion(io.quaternion)); // rotate about the model's middle
    io.position.lerp(target, 1 - Math.exp(-dt * 10));
  }

  if (!reduceMotion) for (const r of pcFans) r.rotation.z += dt * 9;
  if (symbotRig) {
    const active = mode === 'symbot' && !busy && !reduceMotion;
    symbotRig.phase = active ? (symbotRig.phase || 0) + dt : 0;
    // a 6-second cycle: lift up, arms reach out, arms retract, lift down
    const ph = (symbotRig.phase % 6) / 6;
    const lift = active ? Math.sin(Math.min(1, ph * 2) * Math.PI) * 0.04 : 0;
    const reach = active ? Math.max(0, Math.sin(ph * Math.PI * 2)) * symbotRig.BW2 * 0.55 : 0;
    symbotRig.lift.position.y += (lift - symbotRig.lift.position.y) * (1 - Math.exp(-dt * 8));
    symbotRig.reach.position.z += (reach - symbotRig.reach.position.z) * (1 - Math.exp(-dt * 8));
  }

  let moving = tweens.length > 0 || mode !== 'desk';
  for (const k in hover) if (hover[k] > 0.002 && hover[k] < 0.998) moving = true;
  if (moving) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
});

ui.loading.classList.add('done');
