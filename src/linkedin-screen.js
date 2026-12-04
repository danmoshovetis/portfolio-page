// Interactive LinkedIn-style profile on the 27" monitor, as a visitor (not the owner) sees it.
// Data: data/linkedin.json (hand-maintained; LinkedIn has no profile API).
import * as THREE from 'three';

const LW = 1280;
const LH = 720;
const SCALE = 2;
const NAV = 60;
const COL_X = 170;
const COL_W = 940;

const C = {
  page: '#f4f2ee', card: '#ffffff', line: '#e8e6e1', ink: '#191919', text: '#404040', muted: '#666666',
  blue: '#0a66c2', blueHover: '#004182', chip: '#e7f3ef', present: '#d9f3f7',
};

// Plain lettered tiles instead of real company logos.
const LOGOS = {
  symbotic: { bg: '#e9f5e1', fg: '#4a8f1c', text: 'S' },
  limbitless: { bg: '#e3f1fb', fg: '#1f7fc4', text: 'L' },
  ucf: { bg: '#111111', fg: '#ffc904', text: 'UCF' },
  nasa: { bg: '#0b3d91', fg: '#ffffff', text: 'NASA' },
  shaws: { bg: '#fdecec', fg: '#d0262b', text: 'S' },
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmt = (ym) => { const [y, m] = ym.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
function duration(start, end) {
  const [sy, sm] = start.split('-').map(Number);
  const now = new Date();
  const [ey, em] = end ? end.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1];
  const n = (ey - sy) * 12 + (em - sm) + 1; // LinkedIn counts both end months
  const y = Math.floor(n / 12), m = n % 12;
  return [y ? `${y} yr${y > 1 ? 's' : ''}` : '', m ? `${m} mo${m > 1 ? 's' : ''}` : ''].filter(Boolean).join(' ');
}

export class LinkedInScreen {
  constructor(cfg) {
    this.cfg = cfg;
    this.canvas = document.createElement('canvas');
    this.canvas.width = LW * SCALE;
    this.canvas.height = LH * SCALE;
    this.g = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.data = null;
    this.img = {};
    this.scrollY = 0;
    this.maxScroll = 0;
    this.showAllSkills = false;
    this.hits = [];
    this.hovered = null;
    this.draw();
  }

  async load() {
    try {
      const r = await fetch('data/linkedin.json', { cache: 'no-cache' });
      if (r.ok) this.data = await r.json();
    } catch {}
    const p = this.data?.profile;
    for (const k of ['photo', 'banner']) {
      if (!p?.[k]) continue;
      const im = new Image();
      im.onload = () => { this.img[k] = im; this.draw(); };
      im.src = p[k];
    }
    this.draw();
  }

  // ---------- interaction ----------
  toCanvas(uv) { return { x: uv.x * LW, y: (1 - uv.y) * LH }; }
  hitAt(x, y) {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }
  hover(pt) {
    const h = pt ? this.hitAt(pt.x, pt.y) : null;
    const id = h ? h.id : null;
    if (id !== this.hovered) { this.hovered = id; this.draw(); }
    return !!h;
  }
  click(pt) {
    const h = this.hitAt(pt.x, pt.y);
    if (!h) return null;
    if (h.url) return { url: h.url };
    if (h.id === 'skills-toggle') {
      this.showAllSkills = !this.showAllSkills;
      this.draw();
    }
    return null;
  }
  scroll(dy) {
    this.scrollY = Math.max(0, Math.min(this.maxScroll, this.scrollY + dy * 0.6));
    this.draw();
  }
  reset() {
    this.scrollY = 0;
    this.showAllSkills = false;
    this.hovered = null;
    this.draw();
  }

  // ---------- drawing helpers ----------
  hit(id, x, y, w, h, extra = {}) {
    // hits are stored in screen coordinates and only where visible below the nav bar
    const top = Math.max(y, NAV), bottom = Math.min(y + h, LH);
    if (bottom > top) this.hits.push({ id, x, y: top, w, h: bottom - top, ...extra });
    return this.hovered === id;
  }
  rr(x, y, w, h, r) { this.g.beginPath(); this.g.roundRect(x, y, w, h, r); }
  text(t, x, y, font, color, align = 'left') {
    const g = this.g;
    g.font = font;
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(t, x, y);
    g.textAlign = 'left';
  }
  width(t, font) { this.g.font = font; return this.g.measureText(t).width; }
  wrap(t, maxW, font) {
    const g = this.g;
    g.font = font;
    const out = [];
    let line = '';
    for (const w of t.split(/\s+/)) {
      const test = line ? line + ' ' + w : w;
      if (g.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
    }
    if (line) out.push(line);
    return out;
  }
  logo(key, x, y, s) {
    const L = LOGOS[key] || { bg: '#ddd', fg: '#555', text: '?' };
    const g = this.g;
    g.fillStyle = L.bg;
    this.rr(x, y, s, s, 6);
    g.fill();
    const fs = L.text.length > 2 ? s * 0.28 : s * 0.5;
    this.text(L.text, x + s / 2, y + s / 2 + fs * 0.36, `700 ${fs}px Inter, system-ui, sans-serif`, L.fg, 'center');
  }
  card(y, h) {
    const g = this.g;
    g.fillStyle = C.card;
    this.rr(COL_X, y, COL_W, h, 10);
    g.fill();
    g.strokeStyle = C.line;
    g.lineWidth = 1;
    g.stroke();
  }
  shield(x, y, s) {
    const g = this.g;
    g.strokeStyle = '#555';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + s / 2, y + s * 0.18);
    g.lineTo(x + s / 2, y + s * 0.55);
    g.quadraticCurveTo(x + s / 2, y + s * 0.95, x, y + s * 1.1);
    g.quadraticCurveTo(x - s / 2, y + s * 0.95, x - s / 2, y + s * 0.55);
    g.lineTo(x - s / 2, y + s * 0.18);
    g.closePath();
    g.stroke();
    g.beginPath();
    g.moveTo(x - s * 0.2, y + s * 0.55);
    g.lineTo(x - s * 0.03, y + s * 0.72);
    g.lineTo(x + s * 0.22, y + s * 0.38);
    g.stroke();
  }
  diamond(x, y, s) {
    const g = this.g;
    g.strokeStyle = C.ink;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x - s / 2, y - s * 0.15);
    g.lineTo(x - s * 0.25, y - s / 2);
    g.lineTo(x + s * 0.25, y - s / 2);
    g.lineTo(x + s / 2, y - s * 0.15);
    g.lineTo(x, y + s / 2);
    g.closePath();
    g.moveTo(x - s / 2, y - s * 0.15);
    g.lineTo(x + s / 2, y - s * 0.15);
    g.stroke();
  }

  // ---------- page ----------
  draw() {
    const g = this.g;
    this.hits = [];
    g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    g.fillStyle = C.page;
    g.fillRect(0, 0, LW, LH);

    g.save();
    g.beginPath();
    g.rect(0, NAV, LW, LH - NAV);
    g.clip();
    let y = NAV + 20 - this.scrollY;
    if (!this.data) {
      this.text('Loading profile…', LW / 2, 300, '500 22px Inter, system-ui, sans-serif', C.muted, 'center');
    } else {
      y = this.drawProfile(y) + 14;
      y = this.drawExperience(y) + 14;
      y = this.drawSkills(y) + 24;
    }
    g.restore();
    const contentH = y + this.scrollY - NAV;
    this.maxScroll = Math.max(0, contentH - (LH - NAV));
    if (this.scrollY > this.maxScroll) this.scrollY = this.maxScroll;

    // scrollbar
    if (this.maxScroll > 0) {
      const viewH = LH - NAV;
      const th = Math.max(40, (viewH * viewH) / contentH);
      const ty = NAV + ((viewH - th) * this.scrollY) / this.maxScroll;
      g.fillStyle = 'rgba(0,0,0,0.22)';
      this.rr(LW - 12, ty + 4, 6, th - 8, 3);
      g.fill();
    }

    // browser bar
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, LW, NAV);
    g.fillStyle = C.line;
    g.fillRect(0, NAV - 1, LW, 1);
    g.fillStyle = '#eef3f8';
    this.rr(LW / 2 - 300, 13, 600, 34, 17);
    g.fill();
    const handle = (this.data?.profile?.url || this.cfg.linkedin.url || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    this.text(handle || 'linkedin.com', LW / 2, 36, '500 18px Inter, system-ui, sans-serif', '#56687a', 'center');
    this.texture.needsUpdate = true;
  }

  drawProfile(y0) {
    const g = this.g;
    const p = this.data.profile;
    const BH = 190, h = 470;
    this.card(y0, h);
    // banner
    g.save();
    this.rr(COL_X, y0, COL_W, BH, [10, 10, 0, 0]);
    g.clip();
    if (this.img.banner) {
      const im = this.img.banner;
      const s = Math.max(COL_W / im.width, BH / im.height);
      g.drawImage(im, COL_X + (COL_W - im.width * s) / 2, y0 + (BH - im.height * s) / 2, im.width * s, im.height * s);
    } else {
      g.fillStyle = '#a0b4b7';
      g.fillRect(COL_X, y0, COL_W, BH);
    }
    g.restore();
    // photo
    const cx = COL_X + 110, cy = y0 + BH, r = 82;
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(cx, cy, r + 5, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.clip();
    if (this.img.photo) {
      const im = this.img.photo;
      const s = (r * 2) / im.width; // the crop is already inside the white ring, so show it 1:1 like LinkedIn
      g.drawImage(im, cx - (im.width * s) / 2, cy - (im.height * s) / 2, im.width * s, im.height * s);
    } else {
      g.fillStyle = '#26456b';
      g.fill();
    }
    g.restore();

    let x = COL_X + 28;
    let ty = y0 + BH + 118;
    const nameFont = '600 32px Inter, system-ui, sans-serif';
    this.text(p.name, x, ty, nameFont, C.ink);
    let nx = x + this.width(p.name, nameFont) + 22;
    if (p.verified) { this.shield(nx, ty - 24, 22); nx += 22; }
    if (p.pronouns) this.text(p.pronouns, nx, ty - 2, '400 17px Inter, system-ui, sans-serif', C.muted);
    ty += 34;
    this.text(p.headline, x, ty, '400 20px Inter, system-ui, sans-serif', C.ink);
    ty += 30;
    const locFont = '400 16px Inter, system-ui, sans-serif';
    this.text(p.location, x, ty, locFont, C.muted);
    const ciX = x + this.width(p.location, locFont) + 8;
    const ciHov = this.hit('contact', ciX, ty - 16, 110, 22, { url: p.url });
    this.text('· ', ciX, ty, locFont, C.muted);
    this.text('Contact info', ciX + 10, ty, `600 16px Inter, system-ui, sans-serif`, ciHov ? C.blueHover : C.blue);
    ty += 28;
    if (p.connections) this.text(`${p.connections}${p.connections >= 500 ? '+' : ''} connections`, x, ty, '600 16px Inter, system-ui, sans-serif', C.blue);
    ty += 26;
    // visitor actions
    const bx = x, by = ty;
    const h1 = this.hit('connect', bx, by, 150, 40, { url: p.url });
    g.fillStyle = h1 ? C.blueHover : C.blue;
    this.rr(bx, by, 150, 40, 20);
    g.fill();
    this.text('+ Connect', bx + 75, by + 26, '600 17px Inter, system-ui, sans-serif', '#fff', 'center');
    const h2 = this.hit('message', bx + 164, by, 130, 40, { url: p.url });
    g.fillStyle = h2 ? '#eaf3fb' : '#fff';
    this.rr(bx + 164, by, 130, 40, 20);
    g.fill();
    g.strokeStyle = C.blue;
    g.lineWidth = 1.5;
    g.stroke();
    this.text('Message', bx + 229, by + 26, '600 17px Inter, system-ui, sans-serif', C.blue, 'center');
    const h3 = this.hit('more', bx + 308, by, 92, 40, { url: p.url });
    g.fillStyle = h3 ? '#f3f3f3' : '#fff';
    this.rr(bx + 308, by, 92, 40, 20);
    g.fill();
    g.strokeStyle = '#666';
    g.stroke();
    this.text('More', bx + 354, by + 26, '600 17px Inter, system-ui, sans-serif', C.muted, 'center');

    // right: current company & school
    let hy = y0 + BH + 104;
    for (const it of p.highlights || []) {
      this.logo(it.logo, COL_X + COL_W - 330, hy - 22, 34);
      this.text(it.name, COL_X + COL_W - 284, hy, '600 16px Inter, system-ui, sans-serif', C.ink);
      hy += 48;
    }
    return y0 + h;
  }

  drawExperience(y0) {
    const g = this.g;
    const items = this.data.experience || [];
    const pad = 28, lx = COL_X + pad, tx = lx + 70, tw = COL_W - pad * 2 - 70;
    // measure first
    const bulletFont = '400 16px Inter, system-ui, sans-serif';
    const blocks = items.map((e) => {
      const lines = [];
      e.bullets.forEach((b, i) => {
        const last = i === e.bullets.length - 1 && e.truncated;
        const wrapped = this.wrap('• ' + b + (last ? '…' : ''), tw - (last ? 50 : 0), bulletFont);
        const cap = last ? wrapped.slice(0, 1) : wrapped;
        if (last && wrapped.length > 1) cap[0] = cap[0].replace(/\s*\S*$/, '') + '…';
        lines.push(...cap.map((t, j) => ({ t, more: last && j === cap.length - 1 })));
      });
      const h = 104 + (lines.length ? lines.length * 24 + 10 : 0) + (e.skills ? 30 : 0) + 22;
      return { e, lines, h };
    });
    const total = 70 + blocks.reduce((a, b) => a + b.h, 0);
    this.card(y0, total);
    this.text('Experience', lx, y0 + 46, '600 24px Inter, system-ui, sans-serif', C.ink);
    let y = y0 + 72;
    blocks.forEach(({ e, lines, h }, idx) => {
      this.logo(e.logo, lx, y + 4, 52);
      let ty = y + 22;
      this.text(e.title, tx, ty, '600 19px Inter, system-ui, sans-serif', C.ink);
      if (!e.end) {
        g.fillStyle = C.present;
        this.rr(COL_X + COL_W - pad - 74, ty - 18, 74, 24, 6);
        g.fill();
        this.text('Present', COL_X + COL_W - pad - 37, ty - 1, '600 14px Inter, system-ui, sans-serif', '#0d5c6b', 'center');
      }
      ty += 24;
      this.text(`${e.org}${e.type ? ' · ' + e.type : ''}`, tx, ty, '400 16px Inter, system-ui, sans-serif', C.ink);
      ty += 23;
      this.text(`${fmt(e.start)} - ${e.end ? fmt(e.end) : 'Present'} · ${duration(e.start, e.end)}`, tx, ty, '400 15px Inter, system-ui, sans-serif', C.muted);
      ty += 22;
      this.text(`${e.location}${e.mode ? ' · ' + e.mode : ''}`, tx, ty, '400 15px Inter, system-ui, sans-serif', C.muted);
      ty += 14;
      if (lines.length) {
        ty += 16;
        for (const l of lines) {
          this.text(l.t, tx, ty, bulletFont, C.text);
          if (l.more) this.text('more', tx + this.width(l.t, bulletFont) + 6, ty, '400 16px Inter, system-ui, sans-serif', C.muted);
          ty += 24;
        }
        ty -= 6;
      }
      if (e.skills) {
        ty += 22;
        this.diamond(tx + 8, ty - 6, 14);
        this.text(e.skills, tx + 24, ty, '600 15px Inter, system-ui, sans-serif', C.ink);
      }
      y += h;
      if (idx < blocks.length - 1) {
        g.fillStyle = C.line;
        g.fillRect(tx, y - 12, COL_W - pad - (tx - COL_X), 1);
      }
    });
    return y0 + total;
  }

  drawSkills(y0) {
    const g = this.g;
    const all = this.data.skills || [];
    const shown = this.showAllSkills ? all : all.slice(0, 6);
    const pad = 28, lx = COL_X + pad;
    const rowH = 74;
    const h = 72 + shown.length * rowH + (all.length > 6 ? 56 : 8);
    this.card(y0, h);
    this.text('Skills', lx, y0 + 46, '600 24px Inter, system-ui, sans-serif', C.ink);
    let y = y0 + 72;
    shown.forEach((s, i) => {
      this.text(s.name, lx, y + 24, '600 18px Inter, system-ui, sans-serif', C.ink);
      this.logo(s.logo, lx, y + 36, 22);
      this.text(s.at, lx + 32, y + 53, '400 15px Inter, system-ui, sans-serif', C.text);
      y += rowH;
      if (i < shown.length - 1) {
        g.fillStyle = C.line;
        g.fillRect(lx, y - 8, COL_W - pad * 2, 1);
      }
    });
    if (all.length > 6) {
      g.fillStyle = C.line;
      g.fillRect(COL_X, y0 + h - 52, COL_W, 1);
      const hov = this.hit('skills-toggle', COL_X, y0 + h - 52, COL_W, 52);
      if (hov) {
        g.fillStyle = '#f3f3f3';
        g.save();
        this.rr(COL_X + 1, y0 + h - 51, COL_W - 2, 50, [0, 0, 10, 10]);
        g.fill();
        g.restore();
      }
      const label = this.showAllSkills ? 'Show fewer skills ↑' : `Show all ${all.length} skills →`;
      this.text(label, COL_X + COL_W / 2, y0 + h - 19, '600 17px Inter, system-ui, sans-serif', C.muted, 'center');
    }
    return y0 + h;
  }
}
