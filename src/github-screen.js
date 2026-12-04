// Interactive GitHub "app" drawn onto the ultrawide's canvas texture.
// Data order: live GitHub API (works on the deployed site) -> data/github.json snapshot
// (refreshed nightly by .github/workflows/refresh-github-data.yml) -> basics from config.
import * as THREE from 'three';
import { activityFromEvents } from './github-data.js';

const LW = 1680; // logical canvas size; drawn at SCALE for sharp text when leaned in
const LH = 700;
const SCALE = 1.5;
const API = 'https://api.github.com';

const LANG_COLORS = {
  JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5', Dart: '#00B4AB', HTML: '#e34c26',
  CSS: '#563d7c', Java: '#b07219', C: '#555555', 'C++': '#f34b7d', 'C#': '#178600', Go: '#00ADD8',
  Rust: '#dea584', Shell: '#89e051', Swift: '#F05138', Kotlin: '#A97BFF', SQL: '#e38c00', Jupyter: '#DA5B0B',
};
const langColor = (l) => LANG_COLORS[l] || '#8b949e';

const C = {
  bg: '#0d1117', panel: '#161b22', line: '#30363d', ink: '#e6edf3', muted: '#8b949e', soft: '#c9d1d9',
  accent: '#2f81f7', green: '#238636', hover: '#1f2630',
};

function ago(iso) {
  if (!iso) return '';
  const d = (Date.now() - new Date(iso).getTime()) / 86400000;
  if (d < 1) return 'today';
  if (d < 2) return 'yesterday';
  if (d < 30) return `${Math.floor(d)} days ago`;
  if (d < 365) return `${Math.floor(d / 30)} mo ago`;
  return `${Math.floor(d / 365)} yr ago`;
}

function stripMarkdown(md) {
  return md
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/[*_]{1,2}([^*_]+)[*_]{1,2}/g, '$1')
    .replace(/`{3}[^\n]*\n?/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function getJSON(url, ms = 5000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(r.status);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

export class GitHubScreen {
  constructor(cfg) {
    this.cfg = cfg;
    this.login = cfg.github.handle;
    this.canvas = document.createElement('canvas');
    this.canvas.width = LW * SCALE;
    this.canvas.height = LH * SCALE;
    this.g = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.data = null;
    this.source = 'loading';
    this.view = { name: 'home', repo: null, scroll: 0 };
    this.hits = [];
    this.hovered = null;
    this.avatar = null;
    this.draw();
  }

  // ---------- data ----------
  async load() {
    try {
      this.data = await this.loadLive();
      this.source = 'live';
      // The contribution calendar (incl. private contributions) and pinned order need a token,
      // so they come from the nightly snapshot even when everything else is live.
      try {
        const r = await fetch('data/github.json', { cache: 'no-cache' });
        if (r.ok) {
          const snap = await r.json();
          if (snap.contributions) {
            this.data.activity = snap.activity;
            this.data.contributions = snap.contributions;
          }
          if (snap.order?.length) {
            const rank = (n) => { const i = snap.order.indexOf(n); return i === -1 ? 999 : i; };
            this.data.repos.sort((a, b) => rank(a.name) - rank(b.name));
          }
        }
      } catch {}
    } catch {
      try {
        const r = await fetch('data/github.json', { cache: 'no-cache' });
        if (!r.ok) throw new Error(r.status);
        this.data = await r.json();
        this.source = 'snapshot';
      } catch {
        this.data = null;
        this.source = 'none';
      }
    }
    const av = this.data?.user?.avatar;
    if (av) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => { this.avatar = img; this.draw(); };
      img.src = av;
    }
    this.draw();
  }

  async loadLive() {
    const u = await getJSON(`${API}/users/${this.login}`);
    const repos = await getJSON(`${API}/users/${this.login}/repos?per_page=100&sort=pushed`);
    let events = [];
    try { events = await getJSON(`${API}/users/${this.login}/events/public?per_page=100`); } catch {}
    const own = repos.filter((r) => !r.fork && !r.archived);
    const langs = {};
    for (const r of own) if (r.language) langs[r.language] = (langs[r.language] || 0) + 1;
    return {
      fetchedAt: new Date().toISOString(),
      user: {
        login: u.login, name: u.name, bio: u.bio, location: u.location, company: u.company, blog: u.blog,
        followers: u.followers, following: u.following, public_repos: u.public_repos, html_url: u.html_url, avatar: u.avatar_url,
      },
      repos: own.map((r) => ({
        name: r.name, description: r.description, language: r.language, stars: r.stargazers_count, forks: r.forks_count,
        pushed_at: r.pushed_at, html_url: r.html_url, topics: r.topics || [], readme: null,
      })),
      languages: Object.entries(langs).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      activity: activityFromEvents(events),
    };
  }

  async ensureReadme(repo) {
    if (repo.readme != null || this.source !== 'live') return;
    repo.readme = '';
    try {
      const r = await fetch(`${API}/repos/${this.login}/${repo.name}/readme`, { headers: { Accept: 'application/vnd.github.raw' } });
      repo.readme = r.ok ? await r.text() : '';
    } catch {
      repo.readme = '';
    }
    this.draw();
  }

  // ---------- interaction (canvas coords in logical px) ----------
  hitAt(x, y) {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }
  // uv from a raycast on the curved screen (texture is mirrored horizontally there)
  toCanvas(uv) {
    return { x: (1 - uv.x) * LW, y: (1 - uv.y) * LH };
  }
  hover(pt) {
    const h = pt ? this.hitAt(pt.x, pt.y) : null;
    const id = h ? h.id : null;
    if (id !== this.hovered) {
      this.hovered = id;
      this.draw();
    }
    return !!h;
  }
  // returns { url } when a link should open, otherwise null
  click(pt) {
    const h = this.hitAt(pt.x, pt.y);
    if (!h) return null;
    if (h.url) return { url: h.url };
    if (h.repo) {
      this.view = { name: 'repo', repo: h.repo, scroll: 0 };
      this.ensureReadme(h.repo);
    } else if (h.id === 'back') {
      this.view = { name: 'home', repo: null, scroll: 0 };
    }
    this.hovered = null;
    this.draw();
    return null;
  }
  scroll(dy) {
    if (this.view.name !== 'repo') return;
    this.view.scroll = Math.max(0, Math.min(this.view.maxScroll || 0, this.view.scroll + dy * 0.6));
    this.draw();
  }
  reset() {
    this.view = { name: 'home', repo: null, scroll: 0 };
    this.hovered = null;
    this.draw();
  }

  // ---------- drawing ----------
  hit(id, x, y, w, h, extra = {}) {
    this.hits.push({ id, x, y, w, h, ...extra });
    return this.hovered === id;
  }
  rr(x, y, w, h, r) {
    this.g.beginPath();
    this.g.roundRect(x, y, w, h, r);
  }
  text(t, x, y, font, color, align = 'left') {
    const g = this.g;
    g.font = font;
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(t, x, y);
    g.textAlign = 'left';
  }
  fit(t, maxW) {
    const g = this.g;
    if (g.measureText(t).width <= maxW) return t;
    while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }
  wrapLines(t, maxW, maxLines = Infinity) {
    const g = this.g;
    const out = [];
    for (const para of t.split('\n')) {
      if (!para.trim()) { out.push(''); continue; }
      let line = '';
      for (const w of para.split(/\s+/)) {
        const test = line ? line + ' ' + w : w;
        if (g.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
      }
      out.push(line);
    }
    if (out.length > maxLines) {
      const cut = out.slice(0, maxLines);
      cut[maxLines - 1] = this.fit(cut[maxLines - 1] + ' …', maxW);
      return cut;
    }
    return out;
  }

  draw() {
    const g = this.g;
    this.hits = [];
    g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    g.fillStyle = C.bg;
    g.fillRect(0, 0, LW, LH);
    g.fillStyle = C.panel;
    g.fillRect(0, 0, LW, 64);
    g.fillStyle = C.bg;
    this.rr(LW / 2 - 330, 14, 660, 36, 18);
    g.fill();
    const path = this.view.name === 'repo' ? `github.com/${this.login}/${this.view.repo.name}` : `github.com/${this.login}`;
    this.text(path, LW / 2, 39, '500 20px Inter, system-ui, sans-serif', C.muted, 'center');
    if (this.view.name === 'repo') this.drawRepo();
    else this.drawHome();
    this.texture.needsUpdate = true;
  }

  drawProfile() {
    const g = this.g;
    const u = this.data?.user || {};
    const cx = 200, cy = 190, r = 92;
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.clip();
    if (this.avatar) g.drawImage(this.avatar, cx - r, cy - r, r * 2, r * 2);
    else {
      g.fillStyle = '#26456b';
      g.fillRect(cx - r, cy - r, r * 2, r * 2);
      this.text(this.cfg.initials, cx, cy + 22, '600 64px Inter, system-ui, sans-serif', '#fff', 'center');
    }
    g.restore();
    g.strokeStyle = C.line;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
    let y = 330;
    g.font = '600 32px Inter, system-ui, sans-serif';
    for (const l of this.wrapLines(u.name || this.cfg.name, 300, 2)) { this.text(l, 60, y, g.font, C.ink); y += 38; }
    this.text(u.login || this.login, 60, y, '400 22px Inter, system-ui, sans-serif', C.muted);
    y += 38;
    g.font = '400 19px Inter, system-ui, sans-serif';
    for (const l of this.wrapLines(u.bio || this.cfg.title, 310, 3)) { this.text(l, 60, y, g.font, C.soft); y += 26; }
    y += 6;
    if (u.followers != null) {
      this.text(`${u.followers} followers · ${u.following} following`, 60, y, '400 18px Inter, system-ui, sans-serif', C.muted);
      y += 28;
    }
    const loc = u.location || this.cfg.location;
    if (loc) { this.text(loc, 60, y, '400 18px Inter, system-ui, sans-serif', C.muted); y += 28; }
    const by = Math.max(y + 8, 590);
    const hov = this.hit('profile', 60, by, 310, 52, { url: this.cfg.github.url });
    g.fillStyle = hov ? '#2ea043' : C.green;
    this.rr(60, by, 310, 52, 10);
    g.fill();
    this.text('Open profile ↗', 215, by + 34, '600 21px Inter, system-ui, sans-serif', '#fff', 'center');
  }

  drawHome() {
    const g = this.g;
    this.drawProfile();
    const x0 = 430, x1 = LW - 50;
    const repos = this.data?.repos || [];
    this.text('Repositories', x0, 108, '600 24px Inter, system-ui, sans-serif', C.ink);
    if (this.data?.user?.public_repos != null) {
      g.font = '600 24px Inter, system-ui, sans-serif';
      const w = g.measureText('Repositories').width;
      g.fillStyle = C.line;
      this.rr(x0 + w + 12, 88, 44, 26, 13);
      g.fill();
      this.text(String(this.data.user.public_repos), x0 + w + 34, 108, '600 16px Inter, system-ui, sans-serif', C.soft, 'center');
    }
    const cols = 3, gap = 18;
    const cw = (x1 - x0 - gap * (cols - 1)) / cols, ch = 150;
    if (!repos.length) {
      g.strokeStyle = C.line;
      g.lineWidth = 2;
      this.rr(x0, 128, x1 - x0, ch * 2 + gap, 12);
      g.stroke();
      const msg = this.source === 'loading' ? 'Loading repositories…'
        : this.source === 'none' ? 'Live repository data loads on the published site.'
        : 'No public repositories yet.';
      this.text(msg, (x0 + x1) / 2, 128 + ch + 8, '500 24px Inter, system-ui, sans-serif', C.muted, 'center');
    }
    repos.slice(0, 6).forEach((r, i) => {
      const x = x0 + (i % cols) * (cw + gap);
      const y = 128 + Math.floor(i / cols) * (ch + gap);
      const hov = this.hit('repo:' + r.name, x, y, cw, ch, { repo: r });
      g.fillStyle = hov ? C.hover : C.bg;
      this.rr(x, y, cw, ch, 12);
      g.fill();
      g.strokeStyle = hov ? C.accent : C.line;
      g.lineWidth = 2;
      g.stroke();
      g.font = '600 22px Inter, system-ui, sans-serif';
      this.text(this.fit(r.name, cw - 40), x + 20, y + 38, g.font, '#58a6ff');
      g.font = '400 17px Inter, system-ui, sans-serif';
      let ly = y + 68;
      for (const l of this.wrapLines(r.description || 'No description', cw - 40, 2)) { this.text(l, x + 20, ly, g.font, C.muted); ly += 23; }
      let mx = x + 20;
      const my = y + ch - 20;
      if (r.language) {
        g.fillStyle = langColor(r.language);
        g.beginPath();
        g.arc(mx + 7, my - 6, 7, 0, Math.PI * 2);
        g.fill();
        this.text(r.language, mx + 20, my, '400 16px Inter, system-ui, sans-serif', C.muted);
        g.font = '400 16px Inter, system-ui, sans-serif';
        mx += 34 + g.measureText(r.language).width;
      }
      this.text(`★ ${r.stars}`, mx, my, '400 16px Inter, system-ui, sans-serif', C.muted);
      this.text(`Updated ${ago(r.pushed_at)}`, x + cw - 20, my, '400 16px Inter, system-ui, sans-serif', C.muted, 'right');
    });
    this.drawActivity(x0, 470, 760);
    this.drawLanguages(x0 + 800, 470, x1 - x0 - 800);
    if (this.source === 'snapshot' && this.data?.fetchedAt) {
      this.text(`Updated ${new Date(this.data.fetchedAt).toLocaleDateString()}`, LW - 40, 39, '400 15px Inter, system-ui, sans-serif', '#6e7681', 'right');
    }
  }

  drawActivity(x, y, w) {
    const g = this.g;
    const cal = this.data?.contributions;
    this.text(cal ? 'Contributions' : 'Recent public activity', x, y + 16, '600 20px Inter, system-ui, sans-serif', C.ink);
    const weeks = cal ? 53 : 26;
    const cell = cal ? 11 : 18, gp = cal ? 3 : 4;
    const act = this.data?.activity || {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    // Columns are Sunday-start weeks, like GitHub; the last column is the current week.
    const start = new Date(today);
    start.setDate(start.getDate() - today.getDay() - (weeks - 1) * 7);
    // GitHub-style levels: quartiles of the non-zero days
    const vals = Object.values(act).filter((v) => v > 0).sort((a, b) => a - b);
    const q = (p) => vals.length ? vals[Math.min(vals.length - 1, Math.floor(p * vals.length))] : 1;
    const cuts = [q(0.25), q(0.5), q(0.75)];
    let total = 0;
    for (let wk = 0; wk < weeks; wk++) {
      for (let d = 0; d < 7; d++) {
        const day = new Date(start);
        day.setDate(start.getDate() + wk * 7 + d);
        if (day > today) continue;
        const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
        const n = act[key] || 0;
        total += n;
        const lvl = n === 0 ? 0 : n <= cuts[0] ? 1 : n <= cuts[1] ? 2 : n <= cuts[2] ? 3 : 4;
        g.fillStyle = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'][lvl];
        this.rr(x + wk * (cell + gp), y + 36 + d * (cell + gp), cell, cell, cal ? 2.5 : 4);
        g.fill();
      }
    }
    const note = !this.data ? '' : cal ? `${cal.total} contributions in the last year` : `${total} public events in the last ${weeks} weeks`;
    this.text(note, x, y + 36 + 7 * (cell + gp) + 20, '400 15px Inter, system-ui, sans-serif', C.muted);
  }

  drawLanguages(x, y, w) {
    const g = this.g;
    this.text('Languages', x, y + 16, '600 20px Inter, system-ui, sans-serif', C.ink);
    const langs = (this.data?.languages || []).slice(0, 5);
    const total = langs.reduce((a, l) => a + (l.count || l.bytes || 0), 0);
    if (!total) {
      this.text('—', x, y + 70, '400 18px Inter, system-ui, sans-serif', C.muted);
      return;
    }
    let bx = x;
    g.save();
    this.rr(x, y + 36, w, 14, 7);
    g.clip();
    for (const l of langs) {
      const lw = (w * (l.count || l.bytes)) / total;
      g.fillStyle = langColor(l.name);
      g.fillRect(bx, y + 36, lw, 14);
      bx += lw;
    }
    g.restore();
    langs.forEach((l, i) => {
      const ly = y + 82 + i * 26;
      g.fillStyle = langColor(l.name);
      g.beginPath();
      g.arc(x + 7, ly - 6, 7, 0, Math.PI * 2);
      g.fill();
      this.text(l.name, x + 22, ly, '400 17px Inter, system-ui, sans-serif', C.soft);
      this.text(`${Math.round(((l.count || l.bytes) / total) * 100)}%`, x + w, ly, '400 17px Inter, system-ui, sans-serif', C.muted, 'right');
    });
  }

  drawRepo() {
    const g = this.g;
    const r = this.view.repo;
    const hb = this.hit('back', 50, 86, 200, 44);
    g.fillStyle = hb ? C.hover : C.panel;
    this.rr(50, 86, 200, 44, 10);
    g.fill();
    this.text('← Repositories', 150, 115, '500 19px Inter, system-ui, sans-serif', C.soft, 'center');
    this.text(r.name, 50, 182, '600 38px Inter, system-ui, sans-serif', '#58a6ff');
    g.font = '400 20px Inter, system-ui, sans-serif';
    this.text(this.fit(r.description || 'No description', 1100), 50, 220, g.font, C.soft);
    const stats = [r.language, `★ ${r.stars}`, `${r.forks ?? 0} forks`, `Updated ${ago(r.pushed_at)}`].filter(Boolean).join('   ·   ');
    this.text(stats, 50, 254, '400 18px Inter, system-ui, sans-serif', C.muted);
    const ho = this.hit('open', LW - 330, 150, 280, 56, { url: r.html_url });
    g.fillStyle = ho ? '#2ea043' : C.green;
    this.rr(LW - 330, 150, 280, 56, 10);
    g.fill();
    this.text('Open on GitHub ↗', LW - 190, 186, '600 21px Inter, system-ui, sans-serif', '#fff', 'center');

    const px = 50, py = 280, pw = LW - 100, ph = LH - py - 24;
    g.strokeStyle = C.line;
    g.lineWidth = 2;
    this.rr(px, py, pw, ph, 12);
    g.stroke();
    this.text('README.md', px + 24, py + 36, '600 18px Inter, system-ui, sans-serif', C.ink);
    g.fillStyle = C.line;
    g.fillRect(px, py + 52, pw, 2);
    g.save();
    this.rr(px + 2, py + 56, pw - 4, ph - 58, 10);
    g.clip();
    const body = r.readme == null ? (this.source === 'live' ? 'Loading README…' : 'README preview loads on the published site.')
      : r.readme === '' ? 'This repository has no README.' : stripMarkdown(r.readme);
    g.font = '400 19px Inter, system-ui, sans-serif';
    const lines = this.wrapLines(body, pw - 70);
    const lh = 28;
    const top = py + 90 - this.view.scroll;
    lines.forEach((l, i) => {
      const ly = top + i * lh;
      if (ly > py + 40 && ly < py + ph + lh) this.text(l, px + 28, ly, g.font, C.soft);
    });
    g.restore();
    const contentH = lines.length * lh + 40;
    const viewH = ph - 70;
    this.view.maxScroll = Math.max(0, contentH - viewH);
    if (this.view.maxScroll > 0) {
      const th = Math.max(40, (viewH * viewH) / contentH);
      const ty = py + 60 + ((viewH - th) * this.view.scroll) / this.view.maxScroll;
      g.fillStyle = '#484f58';
      this.rr(px + pw - 14, ty, 6, th, 3);
      g.fill();
      this.text('Scroll to read', px + pw - 24, py + 36, '400 15px Inter, system-ui, sans-serif', C.muted, 'right');
    }
  }
}
