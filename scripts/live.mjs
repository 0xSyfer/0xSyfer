// Builds the live SVGs from GitHub data: dashboard, one card per app, language ticker.
// Usage: GH_TOKEN=... node scripts/live.mjs --out dist
// Prints "changed=true|false" (also to $GITHUB_OUTPUT) by comparing a fingerprint of the data and the code.
import { writeFileSync, readFileSync, mkdirSync, existsSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { C, APPS, SANS, esc, f, rng, mono, icon, svgDoc, windowChrome, frameBorder } from './lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const USER = process.env.PROFILE_USER || '0xSyfer';
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '';
const OUT = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'dist';
// Repos never shown in the feed or the stats (client work, forks handled separately).
const HIDE = new Set(['Lust', USER]);

const H = { Accept: 'application/vnd.github+json', 'User-Agent': 'syfer-profile-live', 'X-GitHub-Api-Version': '2022-11-28' };
if (TOKEN) H.Authorization = `Bearer ${TOKEN}`;

async function gh(path, { raw = false } = {}) {
  const r = await fetch(`https://api.github.com${path}`, { headers: H });
  if (!r.ok) throw new Error(`GET ${path} -> ${r.status}`);
  return raw ? r : r.json();
}
async function gql(query, variables) {
  const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const j = await r.json();
  if (j.errors) throw new Error(JSON.stringify(j.errors).slice(0, 300));
  return j.data;
}
const soft = async (p, fallback) => { try { return await p; } catch (e) { console.warn('warn:', e.message); return fallback; } };

/* ------------------------------------------------------------------ */
/* DATA                                                                */
/* ------------------------------------------------------------------ */

async function collect() {
  const user = await gh(`/users/${USER}`);
  const repos = (await gh(`/users/${USER}/repos?per_page=100&type=owner&sort=pushed`)).filter((r) => !r.fork && !r.private && !r.archived && !HIDE.has(r.name));

  const langs = {};
  await Promise.all(repos.map(async (r) => {
    const l = await soft(gh(`/repos/${USER}/${r.name}/languages`), {});
    for (const [k, v] of Object.entries(l)) langs[k] = (langs[k] || 0) + v;
  }));

  let calendar = null;
  if (TOKEN) {
    const d = await soft(gql(`query($u:String!){user(login:$u){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`, { u: USER }), null);
    calendar = d?.user?.contributionsCollection?.contributionCalendar || null;
  }

  const apps = await Promise.all(APPS.map(async (a) => {
    const repo = repos.find((r) => r.name === a.repo) || {};
    const man = await soft(gh(`/repos/${USER}/${a.repo}/contents/${a.manifest}`), null);
    let version = '';
    if (man?.content) version = JSON.parse(Buffer.from(man.content, 'base64').toString('utf8')).version || '';
    const commits = await soft(gh(`/repos/${USER}/${a.repo}/commits?per_page=10`), []);
    const real = commits.find((c) => !/^refresh$/i.test(c.commit.message.split('\n')[0].trim())) || commits[0];
    return {
      ...a,
      description: repo.description || '',
      language: repo.language || 'JavaScript',
      stars: repo.stargazers_count || 0,
      pushed: repo.pushed_at || null,
      version,
      last: real ? { msg: real.commit.message.split('\n')[0], date: real.commit.committer.date } : null,
    };
  }));

  // latest meaningful commits across every public repo
  const feed = [];
  await Promise.all(repos.slice(0, 14).map(async (r) => {
    const cs = await soft(gh(`/repos/${USER}/${r.name}/commits?per_page=6`), []);
    for (const c of cs) {
      const msg = c.commit.message.split('\n')[0].trim();
      if (/^refresh$/i.test(msg) || /^merge /i.test(msg)) continue;
      feed.push({ repo: r.name, msg, date: c.commit.committer.date });
    }
  }));
  feed.sort((a, b) => (a.date < b.date ? 1 : -1));
  const seen = new Set();
  const feedTop = feed.filter((e) => { const k = e.repo + e.msg; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 4);

  return {
    user: { followers: user.followers, publicRepos: user.public_repos },
    stars: repos.reduce((s, r) => s + r.stargazers_count, 0),
    repoCount: repos.length,
    langs,
    calendar,
    apps,
    feed: feedTop,
  };
}

function stats(cal) {
  const days = cal ? cal.weeks.flatMap((w) => w.contributionDays) : [];
  let best = 0, run = 0;
  for (const d of days) { run = d.contributionCount > 0 ? run + 1 : 0; best = Math.max(best, run); }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) current++;
    else if (i === days.length - 1) continue; // today may still be empty
    else break;
  }
  const weeks = cal ? cal.weeks.map((w) => ({ start: w.contributionDays[0].date, n: w.contributionDays.reduce((s, d) => s + d.contributionCount, 0) })) : [];
  return { total: cal?.totalContributions || 0, active: days.filter((d) => d.contributionCount > 0).length, best, current, weeks: weeks.slice(-26) };
}

/* ------------------------------------------------------------------ */
/* DASHBOARD                                                           */
/* ------------------------------------------------------------------ */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso) => { const d = new Date(iso); return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]}`; };

function odometer(x, y, value, { size = 38, cw = 22.8, delay = 0, fill = C.text, id, suffix = '' }) {
  const lh = size * 1.15;
  let out = `<clipPath id="${id}"><rect x="${f(x - 4)}" y="${f(y - size * 0.9)}" width="${f([...value].length * cw + 8)}" height="${f(size * 1.18)}"/></clipPath><g clip-path="url(#${id})">`;
  [...value].forEach((ch, i) => {
    const cx = x + i * cw;
    if (/\d/.test(ch)) {
      const d = +ch;
      const ys = Array.from({ length: 20 }, (_, k) => f(y + k * lh)).join(' ');
      const xs = Array.from({ length: 20 }, () => f(cx)).join(' ');
      out += `<text class="od od${d}" style="animation-delay:${f(delay + i * 0.09)}s" x="${xs}" y="${ys}" font-size="${size}" fill="${fill}" font-weight="700">01234567890123456789</text>`;
    } else {
      out += mono(cx, y, ch, { size, cw, attrs: `fill="${fill}" font-weight="700"` });
    }
  });
  out += '</g>';
  if (suffix) out += mono(x + [...value].length * cw + 4, y, suffix, { size: size * 0.45, cw: size * 0.3, attrs: `fill="${C.muted}" font-weight="700"` });
  return out;
}

function smooth(pts) {
  if (pts.length < 2) return '';
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

function dashboard(data, s, synced) {
  const W = 1000, Hh = 380;
  const appColor = Object.fromEntries(APPS.map((a) => [a.repo, a.accent]));
  const codeMB = Object.values(data.langs).reduce((a, b) => a + b, 0) / 1e6;
  const tiles = [
    ['CONTRIBUTIONS', String(s.total), 'last 12 months', C.mint],
    ['ACTIVE DAYS', String(s.active), 'last 12 months', C.blue],
    ['BEST STREAK', String(s.best), 'days in a row', C.violet],
    ['CHROME APPS', String(APPS.length), 'open on GitHub', '#FFC233'],
    ['CODE SHIPPED', codeMB.toFixed(1), 'public source', '#FF6A26', 'MB'],
  ];
  const tw = (W - 48 - 4 * 12) / 5, ty = 58, th = 104;
  let tilesSvg = '';
  tiles.forEach(([label, value, sub, col, suffix], i) => {
    const x = 24 + i * (tw + 12);
    tilesSvg += `<g class="rise" style="animation-delay:${f(0.1 + i * 0.08)}s">
<rect x="${f(x)}" y="${ty}" width="${f(tw)}" height="${th}" rx="12" fill="${C.panel}" stroke="#ffffff" stroke-opacity=".06"/>
<rect x="${f(x)}" y="${ty + 14}" width="3" height="22" rx="1.5" fill="${col}"/>
${mono(x + 16, ty + 30, label, { size: 11, cw: 7.6, attrs: `fill="${C.muted}" letter-spacing="1"` })}
${odometer(x + 16, ty + 74, value, { delay: 0.3 + i * 0.12, id: `od${i}`, suffix })}
${mono(x + 16, ty + 93, sub, { size: 11, cw: 6.6, attrs: `fill="${C.dim}"` })}
</g>`;
  });

  // contribution pulse
  const px = 24, py = 178, pw = 590, ph = 180;
  const cx0 = px + 18, cx1 = px + pw - 18, cy0 = py + 58, cy1 = py + ph - 30;
  const wk = s.weeks.length ? s.weeks : Array.from({ length: 26 }, () => ({ start: '', n: 0 }));
  const max = Math.max(4, ...wk.map((w) => w.n));
  const pts = wk.map((w, i) => [cx0 + (i * (cx1 - cx0)) / Math.max(1, wk.length - 1), cy1 - (w.n / max) * (cy1 - cy0)]);
  const line = smooth(pts);
  const area = `${line}L${f(cx1)} ${f(cy1)}L${f(cx0)} ${f(cy1)}Z`;
  let months = '', lastM = -1;
  wk.forEach((w, i) => {
    if (!w.start) return;
    const m = new Date(w.start).getUTCMonth();
    if (m !== lastM && i > 0) months += mono(pts[i][0] - 8, cy1 + 20, MONTHS[m], { size: 10, cw: 6.2, attrs: `fill="${C.dim}"` });
    lastM = m;
  });
  const peak = wk.reduce((b, w, i) => (w.n > wk[b].n ? i : b), 0);
  const grid = [0.25, 0.5, 0.75].map((g) => `<line x1="${cx0}" x2="${cx1}" y1="${f(cy0 + g * (cy1 - cy0))}" y2="${f(cy0 + g * (cy1 - cy0))}" stroke="#ffffff" stroke-opacity=".04"/>`).join('');
  const pulse = `<g class="rise" style="animation-delay:.5s">
<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="12" fill="${C.panel}" stroke="#ffffff" stroke-opacity=".06"/>
${mono(px + 18, py + 26, 'CONTRIBUTION PULSE', { size: 11, cw: 7.6, attrs: `fill="${C.muted}" letter-spacing="1"` })}
${mono(px + pw - 18 - 16 * 6.6, py + 26, 'weekly · 26 weeks', { size: 11, cw: 6.6, attrs: `fill="${C.dim}"` })}
${grid}
<path d="${area}" fill="url(#areaG)" class="fadein"/>
<path d="${line}" fill="none" stroke="url(#lineG)" stroke-width="2.6" stroke-linecap="round" pathLength="1" class="draw" filter="url(#lglow)"/>
${wk[peak].n > 0 ? `<g class="fadein" style="animation-delay:2.2s"><circle cx="${f(pts[peak][0])}" cy="${f(pts[peak][1])}" r="4" fill="${C.mint}"/>${mono(pts[peak][0] > cx1 - 60 ? pts[peak][0] - 58 : pts[peak][0] - 20, pts[peak][0] > cx1 - 60 ? pts[peak][1] + 4 : pts[peak][1] - 10, `${wk[peak].n} peak`, { size: 10, cw: 6.2, attrs: `fill="${C.mint}"` })}</g>` : ''}
<circle r="5" fill="#fff" filter="url(#lglow)" opacity=".95"><animateMotion dur="7s" begin="2s" repeatCount="indefinite" path="${line}" calcMode="linear"/></circle>
${months}
</g>`;

  // feed
  const fx = px + pw + 12, fw = W - 24 - fx;
  let feedRows = '';
  data.feed.forEach((e, i) => {
    const y = py + 54 + i * 33;
    const col = appColor[e.repo] || C.muted;
    const msg = e.msg.length > 40 ? e.msg.slice(0, 39) + '…' : e.msg;
    feedRows += `<g class="slide" style="animation-delay:${f(0.9 + i * 0.15)}s">
<circle cx="${fx + 22}" cy="${y - 4}" r="3.5" fill="${col}"/>
${mono(fx + 34, y, e.repo, { size: 12, cw: 7.4, attrs: `fill="${C.text}" font-weight="700"` })}
${mono(fx + fw - 18 - 6 * 6.6, y, day(e.date), { size: 11, cw: 6.6, attrs: `fill="${C.dim}"` })}
<text x="${fx + 34}" y="${y + 15}" font-size="11.5" fill="${C.muted}" class="sans">${esc(msg)}</text>
</g>`;
  });
  const feedSvg = `<g class="rise" style="animation-delay:.6s">
<rect x="${fx}" y="${py}" width="${fw}" height="${ph}" rx="12" fill="${C.panel}" stroke="#ffffff" stroke-opacity=".06"/>
${mono(fx + 18, py + 26, 'LATEST SHIPS', { size: 11, cw: 7.6, attrs: `fill="${C.muted}" letter-spacing="1"` })}
${feedRows || mono(fx + 18, py + 60, 'quiet week. building.', { size: 12, attrs: `fill="${C.dim}"` })}
</g>`;

  const odKeys = Array.from({ length: 10 }, (_, d) => `@keyframes od${d}{to{transform:translateY(-${f((10 + d) * 38 * 1.15)}px)}}.od${d}{animation-name:od${d}}`).join('\n');
  const style = `
.od{animation-duration:2.4s;animation-fill-mode:both;animation-timing-function:cubic-bezier(.12,.86,.22,1)}
${odKeys}
.rise{animation:rise .8s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(10px)}}
.slide{animation:slide .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes slide{from{opacity:0;transform:translateX(16px)}}
.fadein{animation:fade 1.2s ease both;animation-delay:1.6s}
@keyframes fade{from{opacity:0}}
.draw{stroke-dasharray:1 1;animation:draw 2.2s cubic-bezier(.4,.1,.2,1) .5s both}
@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.live{animation:live 1.4s ease-in-out infinite}
@keyframes live{50%{opacity:.25}}
`;
  const defs = `<clipPath id="frame"><rect width="${W}" height="${Hh}" rx="18"/></clipPath>
<linearGradient id="lineG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.mint}"/><stop offset=".5" stop-color="${C.blue}"/><stop offset="1" stop-color="${C.violet}"/></linearGradient>
<linearGradient id="areaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.blue}" stop-opacity=".28"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0"/></linearGradient>
<filter id="lglow" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

  const body = `<g clip-path="url(#frame)">
${windowChrome(W, Hh, 'syfer@github — status --watch')}
<rect x="${W - 92}" y="10" width="72" height="19" rx="9.5" fill="#ff3b5c" fill-opacity=".14" stroke="#ff3b5c" stroke-opacity=".5"/>
<circle class="live" cx="${W - 79}" cy="19.5" r="3.6" fill="#ff3b5c"/>
${mono(W - 70, 24, 'LIVE', { size: 11, cw: 7.4, attrs: 'fill="#ff8da1" font-weight="700" letter-spacing="1"' })}
${mono(96, 24, `synced ${synced}`, { size: 11, cw: 6.6, attrs: `fill="${C.dim}"` })}
${tilesSvg}
${pulse}
${feedSvg}
</g>
${frameBorder(W, Hh)}`;
  return svgDoc(W, Hh, body, { title: `Live: ${s.total} contributions in the last 12 months`, style, defs });
}

/* ------------------------------------------------------------------ */
/* APP CARDS                                                           */
/* ------------------------------------------------------------------ */

function wrap(text, max) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > max) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}

function decoration(app, W, Hc) {
  const R = rng(app.key.length * 97);
  const a = app.accent, b = app.accent2;
  switch (app.key) {
    case 'aurora': {
      let s = '';
      [[C.mint, 0, 0.55], [C.blue, 18, 0.5], [C.violet, 36, 0.45]].forEach(([col, dy, op], i) => {
        const y = 70 + dy;
        const d = `M0 ${y}` + Array.from({ length: 20 }, (_, k) => ` q35 ${k % 2 ? 26 : -26} 70 0`).join('');
        s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${10 - i * 2}" stroke-opacity="${op}" filter="url(#rib)" class="wave w${i}"/>`;
      });
      return `<g transform="translate(${W - 400} 0)" opacity=".9" mask="url(#fadeL)">${s}</g>`;
    }
    case 'snip': {
      const y = 38, x0 = W - 200, x1 = W - 30;
      let dashes = '';
      for (let x = x0; x < x1; x += 12) dashes += `<rect x="${x}" y="${y - 1}" width="6" height="2" fill="${a}" opacity=".45"/>`;
      return `${dashes}<g class="scis">${mono(0, y + 5, '8<', { size: 15, attrs: `fill="${b}" font-weight="700"` })}</g>`;
    }
    case 'sniff': {
      const cx = W - 60, cy = 44;
      return `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${a}"/>${[0, 1, 2].map((i) => `<circle cx="${cx}" cy="${cy}" r="6" fill="none" stroke="${a}" stroke-width="1.5" class="ripple" style="animation-delay:${i * 0.9}s"/>`).join('')}`;
    }
    case 'flock': {
      const cx = W - 62, cy = 46, r = 30;
      const blips = [[-14, -12], [12, 8], [-6, 16], [16, -14]].map(([dx, dy], i) => mono(cx + dx - 3, cy + dy + 4, '$', { size: 11, attrs: `fill="${b}" class="blip" style="animation-delay:${f(i * 0.7)}s"` })).join('');
      return `<g opacity=".9"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${a}" stroke-opacity=".35"/><circle cx="${cx}" cy="${cy}" r="${r * 0.55}" fill="none" stroke="${a}" stroke-opacity=".2"/>
<line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="${a}" stroke-opacity=".15"/><line x1="${cx}" y1="${cy - r}" x2="${cx}" y2="${cy + r}" stroke="${a}" stroke-opacity=".15"/>
<g class="sweep" style="transform-origin:${cx}px ${cy}px"><path d="M${cx} ${cy}L${cx + r} ${cy}A${r} ${r} 0 0 0 ${f(cx + r * Math.cos(-0.9))} ${f(cy + r * Math.sin(-0.9))}Z" fill="url(#sweepG)"/></g>${blips}</g>`;
    }
    case 'pyre': {
      let s = '';
      for (let i = 0; i < 14; i++) {
        const x = W - 150 + R() * 120, r = 1.2 + R() * 2.2;
        s += `<circle cx="${f(x)}" cy="${Hc - 30}" r="${f(r)}" fill="${R() > 0.5 ? a : b}" class="ember" style="animation-delay:-${f(R() * 4)}s;animation-duration:${f(2.8 + R() * 2.4)}s"/>`;
      }
      return s;
    }
  }
  return '';
}

function appCard(app, synced, { W = 500, flagship = false } = {}) {
  const Hc = flagship ? 256 : 292;
  const iconSize = flagship ? 118 : 78;
  const ix = flagship ? 36 : 22, iy = flagship ? 44 : 24;
  const tx = flagship ? 190 : 116;
  const nameSize = flagship ? 38 : 30;
  const nameY = flagship ? 104 : 80;
  const nameW = app.repo.length * nameSize * 0.6;
  const ver = app.version ? `v${app.version}` : '';
  const updated = app.last ? day(app.last.date) : day(synced);
  const tag = (flagship ? 'FLAGSHIP · ' : '') + app.tag.toUpperCase();
  const bx = flagship ? tx : 24;
  const tagSize = flagship ? 20 : 17.5;
  const tagLines = wrap(app.tagline, flagship ? 60 : 44).slice(0, 2);
  const tagY = flagship ? 144 : 132;
  const bulY = tagY + (tagLines.length - 1) * 22 + (flagship ? 32 : 30);
  const cta = `Get ${app.repo}`;
  const pillW = cta.length * 8.4 + 54, pillH = 36;
  const pillX = W - (flagship ? 36 : 22) - pillW, pillY = Hc - (flagship ? 62 : 54);
  const style = `
.float{animation:float 4.5s ease-in-out infinite alternate}
@keyframes float{from{transform:translateY(4px)}to{transform:translateY(-6px)}}
.shadow{animation:shadow 4.5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
@keyframes shadow{from{transform:scaleX(1);opacity:.5}to{transform:scaleX(.75);opacity:.25}}
.glow{animation:glow 5s ease-in-out infinite alternate}
@keyframes glow{from{opacity:.55}to{opacity:1}}
.beam{stroke-dasharray:120 880;animation:beam 7s linear infinite}
@keyframes beam{from{stroke-dashoffset:1000}to{stroke-dashoffset:0}}
.dot{animation:dot 1.6s ease-in-out infinite}
@keyframes dot{50%{opacity:.3}}
.wave{animation:wave 9s linear infinite}
.w1{animation-duration:12s;animation-direction:reverse}.w2{animation-duration:15s}
@keyframes wave{from{transform:translateX(0)}to{transform:translateX(-140px)}}
.scis{animation:scis 3.2s linear infinite}
@keyframes scis{from{transform:translateX(${W - 210}px)}to{transform:translateX(${W - 40}px)}}
.ripple{animation:ripple 2.7s ease-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes ripple{from{transform:scale(1);opacity:.9}to{transform:scale(5.5);opacity:0}}
.sweep{animation:sweep 3s linear infinite}
@keyframes sweep{to{transform:rotate(360deg)}}
.blip{animation:blip 2.8s ease-in-out infinite}
@keyframes blip{0%,100%{opacity:0}30%,60%{opacity:1}}
.ember{animation:ember 3.5s linear infinite}
@keyframes ember{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(-150px);opacity:0}}
.rise{animation:rise .9s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(8px)}}
.shine{animation:shine 3.6s ease-in-out infinite}
@keyframes shine{0%{transform:translateX(-80px)}55%,100%{transform:translateX(${f(pillW + 80)}px)}}
.halo{animation:halo 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes halo{0%,100%{opacity:.25;transform:scale(1)}50%{opacity:.6;transform:scale(1.06)}}
.arrow{animation:arrow 1.2s ease-in-out infinite}
@keyframes arrow{50%{transform:translateX(4px)}}
`;
  const defs = `<clipPath id="frame"><rect width="${W}" height="${Hc}" rx="18"/></clipPath>
<radialGradient id="rg" cx="${f((ix + iconSize / 2) / W)}" cy="${f((iy + iconSize / 2) / Hc)}" r="${flagship ? 0.5 : 0.75}"><stop offset="0" stop-color="${app.accent}" stop-opacity=".26"/><stop offset="1" stop-color="${app.accent}" stop-opacity="0"/></radialGradient>
<linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${app.accent}"/><stop offset="1" stop-color="${app.accent2}"/></linearGradient>
<linearGradient id="pill" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${app.accent}"/><stop offset="1" stop-color="${app.accent2}"/></linearGradient>
<linearGradient id="shineG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="pillClip"><rect x="${f(pillX)}" y="${pillY}" width="${f(pillW)}" height="${pillH}" rx="${pillH / 2}"/></clipPath>
<filter id="halo" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="9"/></filter>
<linearGradient id="sweepG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${app.accent}" stop-opacity="0"/><stop offset="1" stop-color="${app.accent}" stop-opacity=".55"/></linearGradient>
<linearGradient id="fadeLG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".35" stop-color="#fff" stop-opacity="1"/></linearGradient>
<mask id="fadeL"><rect width="400" height="${Hc}" fill="url(#fadeLG)"/></mask>
<filter id="rib" x="-10%" y="-80%" width="120%" height="260%"><feGaussianBlur stdDeviation="6"/></filter>
<pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#fff" fill-opacity=".045"/></pattern>`;
  const P = `M18 .5H${W - 18}A17.5 17.5 0 0 1 ${W - 0.5} 18V${Hc - 18}A17.5 17.5 0 0 1 ${W - 18} ${Hc - 0.5}H18A17.5 17.5 0 0 1 .5 ${Hc - 18}V18A17.5 17.5 0 0 1 18 .5Z`;
  const bullets = app.bullets.map((b, i) => {
    const y = bulY + i * (flagship ? 25 : 23);
    return `<g class="rise" style="animation-delay:${f(0.45 + i * 0.12)}s"><circle cx="${bx + 8}" cy="${y - 4.5}" r="8" fill="${app.accent}" fill-opacity=".16"/><path d="M${bx + 4.2} ${y - 4.6}l2.6 2.7 5-5.4" fill="none" stroke="${app.accent2}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
<text x="${bx + 24}" y="${y}" font-size="${flagship ? 15 : 13.5}" class="sans" fill="#c4cad6">${esc(b)}</text></g>`;
  }).join('');
  const pillVerX = tx + nameW + 12;
  const body = `<g clip-path="url(#frame)">
<rect width="${W}" height="${Hc}" fill="${C.bg}"/>
<rect width="${W}" height="${Hc}" fill="url(#dots)"/>
<rect width="${W}" height="${Hc}" fill="url(#rg)" class="glow"/>
${decoration(app, W, Hc)}
<ellipse class="shadow" cx="${ix + iconSize / 2}" cy="${iy + iconSize + 9}" rx="${iconSize * 0.34}" ry="4.5" fill="${app.accent}" opacity=".4"/>
<g class="float">${icon(join(HERE, 'icons', `${app.key}.svg`), app.key, { x: ix, y: iy, size: iconSize })}</g>
<g class="rise" style="animation-delay:.1s">${mono(tx, nameY - (flagship ? 44 : 36), tag, { size: 11, cw: 7.4, attrs: `fill="${app.accent}" letter-spacing="1.2"` })}</g>
<g class="rise" style="animation-delay:.18s"><text x="${tx}" y="${nameY}" font-size="${nameSize}" font-weight="800" class="sans" fill="#ffffff" letter-spacing="-.6">${esc(app.repo)}</text>
${ver ? `<rect x="${f(pillVerX)}" y="${nameY - 20}" width="${f(ver.length * 7.6 + 18)}" height="22" rx="11" fill="${app.accent}" fill-opacity=".14" stroke="${app.accent}" stroke-opacity=".45"/>${mono(pillVerX + 9, nameY - 4.5, ver, { size: 12, cw: 7.6, attrs: `fill="${app.accent2}" font-weight="700"` })}` : ''}
<circle class="dot" cx="${f(pillVerX + (ver ? ver.length * 7.6 + 32 : 4))}" cy="${nameY - 9}" r="3" fill="${C.green}"/>
${mono(pillVerX + (ver ? ver.length * 7.6 + 40 : 12), nameY - 5, `updated ${updated}`, { size: 11, cw: 6.6, attrs: `fill="${C.dim}"` })}</g>
<g class="rise" style="animation-delay:.3s">${tagLines.map((l, i) => `<text x="${bx}" y="${tagY + i * 22}" font-size="${tagSize}" font-weight="700" class="sans" fill="#f2f4f8" letter-spacing="-.2">${esc(l)}</text>`).join('')}</g>
${bullets}
${flagship ? '' : `<line x1="24" y1="${pillY - 14}" x2="${W - 22}" y2="${pillY - 14}" stroke="#ffffff" stroke-opacity=".06"/>`}
${mono(flagship ? pillX - 16 - 25 * 6.6 : 24, pillY + 22, 'free plan · pro at launch', { size: 11, cw: 6.6, attrs: `fill="${C.muted}"` })}
<rect class="halo" x="${f(pillX)}" y="${pillY}" width="${f(pillW)}" height="${pillH}" rx="${pillH / 2}" fill="${app.accent}" filter="url(#halo)"/>
<rect x="${f(pillX)}" y="${pillY}" width="${f(pillW)}" height="${pillH}" rx="${pillH / 2}" fill="url(#pill)"/>
<g clip-path="url(#pillClip)"><rect class="shine" x="${f(pillX - 60)}" y="${pillY}" width="60" height="${pillH}" fill="url(#shineG)"/></g>
<text x="${f(pillX + 20)}" y="${pillY + 23.5}" font-size="14.5" font-weight="800" class="sans" fill="#06070b">${esc(cta)}</text>
<g class="arrow"><path d="M${f(pillX + pillW - 30)} ${pillY + 18}h11m-4.5-4.5 4.5 4.5-4.5 4.5" fill="none" stroke="#06070b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
</g>
<path d="${P}" fill="none" stroke="#ffffff" stroke-opacity=".08"/>
<path d="${P}" fill="none" stroke="url(#bg2)" stroke-width="1.6" pathLength="1000" class="beam" stroke-linecap="round"/>`;
  return svgDoc(W, Hc, body, { title: `${app.repo} ${ver}: ${app.tagline} ${app.bullets.join('. ')}.`, style, defs });
}

/* ------------------------------------------------------------------ */
/* LANGUAGE TICKER                                                     */
/* ------------------------------------------------------------------ */

const LANG_COLORS = { JavaScript: '#f1e05a', TypeScript: '#3178c6', HTML: '#e34c26', CSS: '#663399', Python: '#3572A5', Shell: '#89e051', Rust: '#dea584', Dockerfile: '#384d54' };
const TOOLS = ['Chrome MV3', 'Claude API', 'Cloudflare Workers', 'Stripe', 'Node.js', 'GitHub Actions'];

function ticker(langs) {
  const W = 1000, Ht = 50, size = 14, cw = 8.4;
  const total = Object.values(langs).reduce((a, b) => a + b, 0) || 1;
  const items = Object.entries(langs).sort((a, b) => b[1] - a[1]).filter(([, v]) => v / total >= 0.001).slice(0, 7)
    .map(([k, v]) => ({ label: k, value: `${((v / total) * 100).toFixed(1)}%`, color: LANG_COLORS[k] || C.muted }));
  const all = [...items, ...TOOLS.map((t) => ({ label: t, value: '', color: C.violet, tool: true }))];
  let x = 0, strip = '';
  for (const it of all) {
    strip += it.tool
      ? `<path d="M${f(x + 4)} 20l4 5-4 5-4-5z" fill="${it.color}"/>`
      : `<circle cx="${f(x + 4)}" cy="25" r="4" fill="${it.color}"/>`;
    x += 16;
    strip += mono(x, 30, it.label, { size, cw, attrs: `fill="${it.tool ? C.muted : C.text}"${it.tool ? '' : ' font-weight="700"'}` });
    x += it.label.length * cw + 8;
    if (it.value) { strip += mono(x, 30, it.value, { size, cw, attrs: `fill="${C.green}"` }); x += it.value.length * cw; }
    x += 38;
  }
  const len = x;
  const dur = f(len / 55);
  const style = `.mq{animation:mq ${dur}s linear infinite}@keyframes mq{to{transform:translateX(-${f(len)}px)}}`;
  const defs = `<clipPath id="frame"><rect width="${W}" height="${Ht}" rx="14"/></clipPath>
<linearGradient id="edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".07" stop-color="#fff"/><stop offset=".93" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="edges"><rect width="${W}" height="${Ht}" fill="url(#edge)"/></mask>`;
  const reps = Math.ceil(W / len) + 1;
  const body = `<g clip-path="url(#frame)"><rect width="${W}" height="${Ht}" fill="${C.bg}"/>
<g mask="url(#edges)"><g class="mq">${Array.from({ length: reps }, (_, i) => `<g transform="translate(${f(24 + i * len)} 0)">${strip}</g>`).join('')}</g></g></g>
${frameBorder(W, Ht, 14)}`;
  return svgDoc(W, Ht, body, { title: `Stack: ${all.map((i) => i.label + (i.value ? ' ' + i.value : '')).join(', ')}`, style, defs });
}

/* ------------------------------------------------------------------ */
/* MAIN                                                                */
/* ------------------------------------------------------------------ */

const data = await collect();
const s = stats(data.calendar);
const now = new Date();
const synced = `${day(now.toISOString())} ${now.getUTCFullYear()} · ${String(now.getUTCHours()).padStart(2, '0')}:${String(now.getUTCMinutes()).padStart(2, '0')} UTC`;

const code = ['lib.mjs', 'live.mjs', ...APPS.map((a) => `icons/${a.key}.svg`)].map((p) => readFileSync(join(HERE, p), 'utf8')).join('\n');
const snapshot = { ...data, calendar: s };
const fingerprint = createHash('sha256').update(JSON.stringify(snapshot) + code).digest('hex');
const prev = existsSync(join(OUT, 'fingerprint.txt')) ? readFileSync(join(OUT, 'fingerprint.txt'), 'utf8').trim() : '';
const changed = prev !== fingerprint || process.argv.includes('--force');

mkdirSync(OUT, { recursive: true });
if (changed) {
  writeFileSync(join(OUT, 'dashboard.svg'), dashboard(data, s, synced));
  for (const app of data.apps) writeFileSync(join(OUT, `app-${app.key}.svg`), appCard(app, now.toISOString(), app.key === 'aurora' ? { W: 1000, flagship: true } : {}));
  writeFileSync(join(OUT, 'ticker.svg'), ticker(data.langs));
  writeFileSync(join(OUT, 'data.json'), JSON.stringify({ synced, ...snapshot }, null, 2));
  writeFileSync(join(OUT, 'fingerprint.txt'), fingerprint + '\n');
}
console.log(`apps: ${data.apps.map((a) => `${a.repo} ${a.version}`).join(', ')}`);
console.log(`contributions ${s.total}, active ${s.active}, best ${s.best}, repos ${data.repoCount}, feed ${data.feed.length}`);
console.log(`changed=${changed}`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
