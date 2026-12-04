import * as THREE from 'three';

const cv = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};

const tex = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function wrap(g, text, x, y, maxW, lh) {
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? line + ' ' + word : word;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y);
      line = word;
      y += lh;
    } else line = test;
  }
  if (line) {
    g.fillText(line, x, y);
    y += lh;
  }
  return y;
}

export function wood(base = '#7a5434', seed = 7, repeat = [1, 1]) {
  const [c, g] = cv(1024, 512);
  g.fillStyle = base;
  g.fillRect(0, 0, 1024, 512);
  const r = rng(seed);
  for (let i = 0; i < 260; i++) {
    const y = r() * 512;
    const a = 0.03 + r() * 0.09;
    const dark = r() < 0.62;
    g.strokeStyle = dark ? `rgba(35,18,8,${a})` : `rgba(255,222,175,${a * 0.55})`;
    g.lineWidth = 0.6 + r() * 2.6;
    const amp = 2 + r() * 7;
    const f = 0.003 + r() * 0.01;
    const ph = r() * 6.28;
    g.beginPath();
    for (let x = 0; x <= 1024; x += 16) {
      const yy = y + Math.sin(x * f + ph) * amp;
      x ? g.lineTo(x, yy) : g.moveTo(x, yy);
    }
    g.stroke();
  }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  return t;
}

export function wall() {
  const [c, g] = cv(512, 512);
  g.fillStyle = '#2c3430';
  g.fillRect(0, 0, 512, 512);
  const r = rng(3);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.025)';
    g.fillRect(r() * 512, r() * 512, 1.5, 1.5);
  }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 3);
  return t;
}

export function windowNight() {
  const [c, g] = cv(512, 640);
  const sky = g.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, '#0a1430');
  sky.addColorStop(0.7, '#1b2d55');
  sky.addColorStop(1, '#2b3b62');
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 640);
  const r = rng(11);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`;
    g.fillRect(r() * 512, r() * 380, 1.6, 1.6);
  }
  const moon = g.createRadialGradient(380, 120, 4, 380, 120, 70);
  moon.addColorStop(0, 'rgba(255,248,225,1)');
  moon.addColorStop(0.35, 'rgba(255,248,225,0.9)');
  moon.addColorStop(0.4, 'rgba(255,248,225,0.15)');
  moon.addColorStop(1, 'rgba(255,248,225,0)');
  g.fillStyle = moon;
  g.fillRect(300, 40, 160, 160);
  let x = -10;
  while (x < 520) {
    const w = 40 + r() * 70;
    const h = 90 + r() * 200;
    g.fillStyle = '#0b0f1c';
    g.fillRect(x, 640 - h, w, h);
    for (let wy = 640 - h + 12; wy < 630; wy += 18) {
      for (let wx = x + 8; wx < x + w - 8; wx += 14) {
        if (r() < 0.22) {
          g.fillStyle = `rgba(255,${190 + r() * 40},${110 + r() * 50},${0.6 + r() * 0.4})`;
          g.fillRect(wx, wy, 6, 8);
        }
      }
    }
    x += w + 4;
  }
  return tex(c);
}

function avatar(g, cx, cy, rad, initials, ring) {
  if (ring) {
    g.fillStyle = ring;
    g.beginPath();
    g.arc(cx, cy, rad + 8, 0, Math.PI * 2);
    g.fill();
  }
  const grd = g.createLinearGradient(cx - rad, cy - rad, cx + rad, cy + rad);
  grd.addColorStop(0, '#3a6ea5');
  grd.addColorStop(1, '#1f3f66');
  g.fillStyle = grd;
  g.beginPath();
  g.arc(cx, cy, rad, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff';
  g.font = `600 ${rad * 0.75}px Inter, system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(initials, cx, cy + 2);
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
}

function addressBar(g, text, bar, pill, ink) {
  g.fillStyle = bar;
  g.fillRect(0, 0, 1280, 70);
  g.fillStyle = pill;
  rr(g, 300, 16, 680, 38, 19);
  g.fill();
  g.fillStyle = ink;
  g.font = '500 22px Inter, system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(text, 640, 43);
  g.textAlign = 'left';
}

export function githubScreen(cfg, W = 1280, H = 720) {
  const [c, g] = cv(W, H);
  g.fillStyle = '#0d1117';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#161b22';
  g.fillRect(0, 0, W, 70);
  g.fillStyle = '#0d1117';
  rr(g, W / 2 - 340, 16, 680, 38, 19);
  g.fill();
  g.fillStyle = '#8b949e';
  g.font = '500 22px Inter, system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('github.com/' + cfg.github.handle, W / 2, 43);
  g.textAlign = 'left';
  avatar(g, 210, 235, 110, cfg.initials);
  g.fillStyle = '#e6edf3';
  g.font = '600 38px Inter, system-ui, sans-serif';
  wrap(g, cfg.name, 100, 405, 280, 44);
  g.fillStyle = '#8b949e';
  g.font = '400 26px Inter, system-ui, sans-serif';
  g.fillText(cfg.github.handle, 100, 495);
  g.fillStyle = '#c9d1d9';
  g.font = '400 21px Inter, system-ui, sans-serif';
  wrap(g, cfg.title, 100, 540, 280, 28);
  const x0 = 430;
  const x1 = W - 70;
  const cols = W > 1500 ? 3 : 2;
  const cw = (x1 - x0 - (cols - 1) * 20) / cols;
  g.fillStyle = '#e6edf3';
  g.font = '600 26px Inter, system-ui, sans-serif';
  g.fillText('Repositories', x0, 130);
  for (let i = 0; i < cols * 2; i++) {
    const x = x0 + (i % cols) * (cw + 20);
    const y = 160 + Math.floor(i / cols) * 170;
    g.strokeStyle = '#30363d';
    g.lineWidth = 2;
    rr(g, x, y, cw, 150, 10);
    g.stroke();
    g.fillStyle = '#21262d';
    rr(g, x + 24, y + 30, cw * 0.45, 18, 9);
    g.fill();
    rr(g, x + 24, y + 68, cw * 0.78, 12, 6);
    g.fill();
    rr(g, x + 24, y + 92, cw * 0.62, 12, 6);
    g.fill();
  }
  g.fillStyle = '#238636';
  rr(g, x0, H - 175, x1 - x0, 90, 14);
  g.fill();
  g.fillStyle = '#fff';
  g.font = '600 32px Inter, system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('Open my GitHub profile', (x0 + x1) / 2, H - 119);
  return tex(c);
}

export function linkedinScreen(cfg) {
  const [c, g] = cv(1280, 720);
  g.fillStyle = '#f4f2ee';
  g.fillRect(0, 0, 1280, 720);
  const addr = cfg.linkedin.handle ? 'linkedin.com/in/' + cfg.linkedin.handle : 'linkedin.com';
  addressBar(g, addr, '#ffffff', '#eef3f8', '#56687a');
  g.save();
  rr(g, 140, 100, 1000, 470, 16);
  g.fillStyle = '#ffffff';
  g.fill();
  g.clip();
  const band = g.createLinearGradient(140, 100, 1140, 250);
  band.addColorStop(0, '#7f9cad');
  band.addColorStop(1, '#c4d3dc');
  g.fillStyle = band;
  g.fillRect(140, 100, 1000, 150);
  g.restore();
  avatar(g, 275, 250, 95, cfg.initials, '#ffffff');
  g.fillStyle = '#1d1d1d';
  g.font = '600 42px Inter, system-ui, sans-serif';
  g.fillText(cfg.name, 175, 410);
  g.fillStyle = '#404040';
  g.font = '400 26px Inter, system-ui, sans-serif';
  g.fillText(`${cfg.title} at ${cfg.company}`, 175, 452);
  g.fillStyle = '#6b6b6b';
  g.font = '400 22px Inter, system-ui, sans-serif';
  g.fillText(cfg.location, 175, 490);
  g.fillStyle = '#e8e6e1';
  rr(g, 760, 400, 320, 14, 7);
  g.fill();
  rr(g, 760, 430, 260, 14, 7);
  g.fill();
  rr(g, 760, 460, 290, 14, 7);
  g.fill();
  g.fillStyle = '#0a66c2';
  rr(g, 140, 600, 1000, 80, 40);
  g.fill();
  g.fillStyle = '#fff';
  g.font = '600 30px Inter, system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('Open my LinkedIn profile', 640, 651);
  return tex(c);
}

export function resume(cfg) {
  const [c, g] = cv(1275, 1650);
  const L = 110;
  const R = 1275 - 110;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 1275, 1650);
  g.fillStyle = '#111';
  g.font = '700 64px Inter, system-ui, sans-serif';
  g.fillText(cfg.name, L, 175);
  g.fillStyle = '#444';
  g.font = '400 27px Inter, system-ui, sans-serif';
  g.fillText(`${cfg.title} · ${cfg.location}`, L, 222);
  g.fillStyle = '#2a5db0';
  g.font = '400 23px Inter, system-ui, sans-serif';
  const links = ['github.com/' + cfg.github.handle];
  if (cfg.linkedin.handle) links.push('linkedin.com/in/' + cfg.linkedin.handle);
  g.fillText(links.join('   ·   '), L, 262);
  g.fillStyle = '#d6d6d6';
  g.fillRect(L, 295, R - L, 2);

  let y = 360;
  g.fillStyle = '#111';
  g.font = '700 30px Inter, system-ui, sans-serif';
  g.fillText('Experience', L, y);
  y += 56;
  for (const e of cfg.experience) {
    g.fillStyle = '#111';
    g.font = '700 26px Inter, system-ui, sans-serif';
    g.fillText(e.role, L, y);
    g.fillStyle = '#555';
    g.font = '400 22px Inter, system-ui, sans-serif';
    g.textAlign = 'right';
    g.fillText(e.dates, R, y);
    g.textAlign = 'left';
    y += 34;
    g.fillStyle = '#333';
    g.font = 'italic 400 23px Inter, system-ui, sans-serif';
    g.fillText(`${e.org}, ${e.where}`, L, y);
    y += 38;
    g.fillStyle = '#2b2b2b';
    g.font = '400 22px Inter, system-ui, sans-serif';
    for (const b of e.bullets) {
      g.fillText('•', L + 6, y);
      y = wrap(g, b, L + 32, y, R - L - 32, 31);
      y += 4;
    }
    y += 30;
  }
  g.fillStyle = '#111';
  g.font = '700 30px Inter, system-ui, sans-serif';
  g.fillText('Education', L, y + 10);
  y += 64;
  g.font = '700 26px Inter, system-ui, sans-serif';
  g.fillText(cfg.degree.school, L, y);
  if (cfg.degree.year) {
    g.fillStyle = '#555';
    g.font = '400 22px Inter, system-ui, sans-serif';
    g.textAlign = 'right';
    g.fillText(cfg.degree.year, R, y);
    g.textAlign = 'left';
  }
  if (cfg.degree.title) {
    y += 34;
    g.fillStyle = '#333';
    g.font = 'italic 400 23px Inter, system-ui, sans-serif';
    g.fillText(cfg.degree.title, L, y);
  }
  g.fillStyle = '#9a9a9a';
  g.font = '400 18px Inter, system-ui, sans-serif';
  g.fillText('Preview drawn from src/config.js. Set resume.pdf to link the real file.', L, 1590);
  return tex(c);
}

function seal(g, cx, cy, rOut) {
  g.fillStyle = '#b8872b';
  g.beginPath();
  const n = 48;
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const rr2 = i % 2 ? rOut : rOut * 0.9;
    const x = cx + Math.cos(a) * rr2;
    const y = cy + Math.sin(a) * rr2;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.fill();
  const grd = g.createRadialGradient(cx - rOut * 0.3, cy - rOut * 0.3, 4, cx, cy, rOut * 0.85);
  grd.addColorStop(0, '#f2d58a');
  grd.addColorStop(1, '#b07d22');
  g.fillStyle = grd;
  g.beginPath();
  g.arc(cx, cy, rOut * 0.8, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(120,80,15,0.6)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(cx, cy, rOut * 0.62, 0, Math.PI * 2);
  g.stroke();
}

export function diploma(cfg) {
  const [c, g] = cv(1650, 1275);
  g.fillStyle = '#f5efe0';
  g.fillRect(0, 0, 1650, 1275);
  g.strokeStyle = '#1f2a44';
  g.lineWidth = 10;
  g.strokeRect(50, 50, 1550, 1175);
  g.strokeStyle = '#b8872b';
  g.lineWidth = 3;
  g.strokeRect(78, 78, 1494, 1119);
  g.textAlign = 'center';
  g.fillStyle = '#1b2033';
  g.font = '96px "UnifrakturMaguntia", serif';
  g.fillText(cfg.degree.school, 825, 260);
  g.font = 'italic 36px "EB Garamond", Georgia, serif';
  g.fillStyle = '#333';
  g.fillText('upon the recommendation of the faculty has conferred upon', 825, 360);
  g.fillStyle = '#111';
  g.font = '120px "Pinyon Script", cursive';
  g.fillText(cfg.name, 825, 530);
  g.font = 'italic 36px "EB Garamond", Georgia, serif';
  g.fillStyle = '#333';
  g.fillText('the degree of', 825, 620);
  if (cfg.degree.title) {
    g.fillStyle = '#111';
    g.font = '58px "EB Garamond", Georgia, serif';
    g.fillText(cfg.degree.title, 825, 715);
  } else {
    g.fillStyle = '#9b927e';
    g.font = 'italic 44px "EB Garamond", Georgia, serif';
    g.fillText('degree title from src/config.js', 825, 715);
  }
  g.fillStyle = '#333';
  g.font = 'italic 32px "EB Garamond", Georgia, serif';
  g.fillText('with all the rights, honors and privileges thereunto appertaining', 825, 800);
  if (cfg.degree.year) {
    g.font = '34px "EB Garamond", Georgia, serif';
    g.fillText(cfg.degree.year, 825, 860);
  }
  g.strokeStyle = '#333';
  g.lineWidth = 2;
  for (const x of [380, 1270]) {
    g.beginPath();
    g.moveTo(x - 220, 1040);
    g.lineTo(x + 220, 1040);
    g.stroke();
  }
  g.font = '26px "EB Garamond", Georgia, serif';
  g.fillText('President', 380, 1080);
  g.fillText('Chair, Board of Trustees', 1270, 1080);
  seal(g, 825, 1020, 115);
  g.textAlign = 'left';
  return tex(c);
}

// Desk mat with topographic contour lines (light lines on black).
export function topoMat() {
  const W = 2048, H = 720;
  const [c, g] = cv(W, H);
  const img = g.createImageData(W, H);
  const d = img.data;
  const f = (x, y) =>
    Math.sin(x * 0.0042 + Math.sin(y * 0.006) * 1.6) * 1.1 +
    Math.sin(y * 0.0071 + Math.cos(x * 0.0033) * 1.9) * 0.9 +
    Math.sin((x + y) * 0.0025 + 1.3) * 0.7 +
    Math.cos(Math.hypot(x - 1300, y - 300) * 0.011) * 0.5;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const v = f(x, y) * 3.2;
      const fr = v - Math.floor(v);
      const line = fr < 0.045 || fr > 0.955;
      const i = (y * W + x) * 4;
      const base = 18;
      const val = line ? 92 : base;
      d[i] = val; d[i + 1] = val; d[i + 2] = val + (line ? 4 : 2); d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  g.strokeStyle = '#2a2a2e';
  g.lineWidth = 10;
  rr(g, 5, 5, W - 10, H - 10, 26);
  g.stroke();
  return tex(c);
}

export function hexPanel(bg = '#eeeeec', hole = '#9a9a9a') {
  const [c, g] = cv(512, 512);
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = hole;
  const s = 16;
  for (let row = 0, y = 8; y < 520; row++, y += s * 0.87) {
    for (let x = row % 2 ? s / 2 : 0; x < 520; x += s) {
      g.beginPath();
      g.arc(x, y, 5.2, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function slotGrille() {
  const [c, g] = cv(512, 512);
  g.fillStyle = '#ecebe8';
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#8d8c88';
  for (let col = 0; col < 2; col++) {
    for (let y = 30; y < 490; y += 34) {
      rr(g, 40 + col * 230, y, 200, 12, 6);
      g.fill();
    }
  }
  return tex(c);
}

export function topMesh(bg = '#2b2d31', dot = '#17181b') {
  const [c, g] = cv(256, 256);
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = dot;
  for (let y = 2; y < 256; y += 5) for (let x = (y % 10) ? 2 : 4.5; x < 256; x += 5) g.fillRect(x, y, 2, 2);
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  return t;
}

// Round LCD on the AIO pump head.
export function pumpScreen(temp = 26) {
  const [c, g] = cv(512, 512);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 512, 512);
  const bg = g.createRadialGradient(256, 230, 20, 256, 256, 256);
  bg.addColorStop(0, '#1f6b73');
  bg.addColorStop(1, '#0a2a30');
  g.fillStyle = bg;
  g.beginPath();
  g.arc(256, 256, 250, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(120,230,230,0.35)';
  g.lineWidth = 14;
  g.beginPath();
  g.arc(256, 256, 205, Math.PI * 0.75, Math.PI * 2.25);
  g.stroke();
  g.strokeStyle = '#7ef0e6';
  g.beginPath();
  g.arc(256, 256, 205, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * (temp / 100)));
  g.stroke();
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.font = '600 150px Inter, system-ui, sans-serif';
  g.fillText(temp + '°', 270, 300);
  g.font = '500 34px Inter, system-ui, sans-serif';
  g.fillStyle = '#9fe9e3';
  g.fillText('Liquid', 256, 360);
  return tex(c);
}

// Placeholder for the NASA internship certificate (replaced by CONFIG.nasaCert.image).
export function nasaCert(cfg) {
  const [c, g] = cv(1100, 850);
  g.fillStyle = '#ebe5d6';
  g.fillRect(0, 0, 1100, 850);
  g.strokeStyle = '#0b3d91';
  g.lineWidth = 14;
  g.strokeRect(36, 36, 1028, 778);
  g.strokeStyle = '#c8102e';
  g.lineWidth = 3;
  g.strokeRect(62, 62, 976, 726);
  g.textAlign = 'center';
  g.fillStyle = '#0b3d91';
  g.font = '600 34px Inter, system-ui, sans-serif';
  g.fillText('NASA KENNEDY SPACE CENTER', 550, 165);
  g.fillStyle = '#222';
  g.font = 'italic 64px "EB Garamond", Georgia, serif';
  g.fillText('Certificate of Completion', 550, 275);
  g.font = 'italic 30px "EB Garamond", Georgia, serif';
  g.fillStyle = '#444';
  g.fillText('presented to', 550, 345);
  g.fillStyle = '#111';
  g.font = '96px "Pinyon Script", cursive';
  g.fillText(cfg.name, 550, 455);
  g.fillStyle = '#333';
  g.font = '32px "EB Garamond", Georgia, serif';
  g.fillText('for completing the Digital Transformation Internship', 550, 540);
  g.font = 'italic 28px "EB Garamond", Georgia, serif';
  g.fillText('January – May 2023', 550, 590);
  g.strokeStyle = '#444';
  g.lineWidth = 2;
  for (const x of [300, 800]) {
    g.beginPath();
    g.moveTo(x - 160, 715);
    g.lineTo(x + 160, 715);
    g.stroke();
  }
  g.fillStyle = '#9a9488';
  g.font = '20px Inter, system-ui, sans-serif';
  g.fillText('Placeholder: set nasaCert.image in src/config.js', 550, 770);
  g.textAlign = 'left';
  return tex(c);
}

// Engraved brushed-silver plaque: a title line, then smaller lines underneath.
export function plaque(lines) {
  const H = 110 + (lines.length - 1) * 52;
  const [c, g] = cv(1024, H);
  const base = g.createLinearGradient(0, 0, 1024, H);
  base.addColorStop(0, '#d9dcdf');
  base.addColorStop(0.5, '#f1f2f3');
  base.addColorStop(1, '#c9ccd0');
  g.fillStyle = base;
  g.fillRect(0, 0, 1024, H);
  const r = rng(5);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.05)';
    g.fillRect(0, r() * H, 1024, 1);
  }
  g.strokeStyle = 'rgba(0,0,0,0.25)';
  g.lineWidth = 3;
  g.strokeRect(10, 10, 1004, H - 20);
  g.textAlign = 'center';
  const engrave = (t, y, font) => {
    g.font = font;
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.fillText(t, 512, y + 2);
    g.fillStyle = '#2b2e33';
    g.fillText(t, 512, y);
  };
  engrave(lines[0], 76, '600 54px "EB Garamond", Georgia, serif');
  lines.slice(1).forEach((l, i) => engrave(l, 76 + 50 * (i + 1), '500 36px "EB Garamond", Georgia, serif'));
  g.textAlign = 'left';
  return tex(c);
}
