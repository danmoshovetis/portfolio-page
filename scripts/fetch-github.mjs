// Writes data/github.json: profile, public repos (pinned first if a token is available),
// README text, language mix, and recent public activity. Run by the nightly workflow,
// or locally:  GITHUB_TOKEN=... node scripts/fetch-github.mjs
import { writeFile, mkdir } from 'node:fs/promises';
import { activityFromEvents } from '../src/github-data.js';

const LOGIN = process.env.GH_LOGIN || 'danmoshovetis';
const TOKEN = process.env.GITHUB_TOKEN || '';
const API = 'https://api.github.com';
const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-page', ...(TOKEN && { Authorization: `Bearer ${TOKEN}` }) };

async function get(path, accept) {
  const r = await fetch(API + path, { headers: accept ? { ...headers, Accept: accept } : headers });
  if (!r.ok) throw new Error(`${path} -> ${r.status}`);
  return accept && accept.includes('raw') ? r.text() : r.json();
}

async function pinned() {
  if (!TOKEN) return [];
  const q = `query { user(login: "${LOGIN}") { pinnedItems(first: 6, types: REPOSITORY) { nodes { ... on Repository { name } } } } }`;
  const r = await fetch(API + '/graphql', { method: 'POST', headers, body: JSON.stringify({ query: q }) });
  if (!r.ok) return [];
  const j = await r.json();
  return (j.data?.user?.pinnedItems?.nodes || []).map((n) => n.name);
}

const user = await get(`/users/${LOGIN}`);
const repos = (await get(`/users/${LOGIN}/repos?per_page=100&sort=pushed`)).filter((r) => !r.fork && !r.archived);
const pins = await pinned();
repos.sort((a, b) => {
  const pa = pins.indexOf(a.name), pb = pins.indexOf(b.name);
  if (pa !== -1 || pb !== -1) return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb);
  return new Date(b.pushed_at) - new Date(a.pushed_at);
});

const top = repos.slice(0, 6);
const out = [];
const langBytes = {};
for (const r of top) {
  let readme = '';
  try { readme = (await get(`/repos/${LOGIN}/${r.name}/readme`, 'application/vnd.github.raw')).slice(0, 12000); } catch {}
  try {
    const langs = await get(`/repos/${LOGIN}/${r.name}/languages`);
    for (const [k, v] of Object.entries(langs)) langBytes[k] = (langBytes[k] || 0) + v;
  } catch {}
  out.push({
    name: r.name, description: r.description, language: r.language, stars: r.stargazers_count, forks: r.forks_count,
    pushed_at: r.pushed_at, html_url: r.html_url, topics: r.topics || [], readme,
  });
}

// Contribution calendar (the green squares on the profile). Includes private contributions
// as anonymous counts when "Include private contributions on my profile" is on.
// GraphQL first (needs a token, which the workflow provides); HTML fallback without a token.
async function contributionCalendar() {
  if (TOKEN) {
    const q = `query { user(login: "${LOGIN}") { contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } } } }`;
    const r = await fetch(API + '/graphql', { method: 'POST', headers, body: JSON.stringify({ query: q }) });
    if (r.ok) {
      const cal = (await r.json()).data?.user?.contributionsCollection?.contributionCalendar;
      if (cal) {
        const days = {};
        for (const w of cal.weeks) for (const d of w.contributionDays) if (d.contributionCount) days[d.date] = d.contributionCount;
        return { total: cal.totalContributions, days, source: 'graphql' };
      }
    }
  }
  const html = await (await fetch(`https://github.com/users/${LOGIN}/contributions`, { headers: { 'User-Agent': 'portfolio-page' } })).text();
  const idToDate = {};
  for (const m of html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*?id="([^"]+)"|id="([^"]+)"[^>]*?data-date="(\d{4}-\d{2}-\d{2})"/g)) {
    idToDate[m[2] || m[3]] = m[1] || m[4];
  }
  const days = {};
  let total = 0;
  for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const date = idToDate[m[1]];
    const n = parseInt(m[2], 10);
    if (date && n > 0) { days[date] = n; total += n; }
  }
  return { total, days, source: 'html' };
}

let contributions = null;
try { contributions = await contributionCalendar(); } catch (e) { console.warn('contribution calendar failed:', e.message); }

let events = [];
for (let page = 1; page <= 3; page++) {
  try {
    const batch = await get(`/users/${LOGIN}/events/public?per_page=100&page=${page}`);
    events = events.concat(batch);
    if (batch.length < 100) break;
  } catch { break; }
}

// Inline the avatar so the page never needs a cross-origin image.
let avatar = user.avatar_url;
try {
  const r = await fetch(user.avatar_url + '&s=240');
  const buf = Buffer.from(await r.arrayBuffer());
  avatar = `data:${r.headers.get('content-type') || 'image/png'};base64,${buf.toString('base64')}`;
} catch {}

const data = {
  fetchedAt: new Date().toISOString(),
  user: {
    login: user.login, name: user.name, bio: user.bio, location: user.location, company: user.company, blog: user.blog,
    followers: user.followers, following: user.following, public_repos: user.public_repos, html_url: user.html_url, avatar,
  },
  repos: out,
  languages: Object.entries(langBytes).map(([name, bytes]) => ({ name, bytes })).sort((a, b) => b.bytes - a.bytes),
  // Prefer the contribution calendar; fall back to counting public events.
  activity: contributions ? contributions.days : activityFromEvents(events),
  contributions: contributions ? { total: contributions.total, source: contributions.source } : null,
  order: out.map((r) => r.name),
};

await mkdir('data', { recursive: true });
await writeFile('data/github.json', JSON.stringify(data, null, 2) + '\n');
console.log(`Wrote data/github.json: ${out.length} repos, ${contributions ? contributions.total + ' contributions (' + contributions.source + ')' : events.length + ' events'}`);
