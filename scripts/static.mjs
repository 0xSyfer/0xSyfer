// Builds the animated SVGs that do not need live data: hero, ASCII cat, section headers, footer.
// Usage: node scripts/static.mjs  -> writes assets/*.svg
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { C, esc, f, rng, mono, art, windows, svgDoc, windowChrome, frameBorder } from './lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'assets');
mkdirSync(OUT, { recursive: true });
const write = (name, s) => {
  writeFileSync(join(OUT, name), s);
  console.log(`assets/${name}  ${(s.length / 1024).toFixed(1)} KB`);
};

/* ------------------------------------------------------------------ */
/* HERO                                                                */
/* ------------------------------------------------------------------ */

const LOGO = [
  '███████╗██╗   ██╗███████╗███████╗██████╗ ',
  '██╔════╝╚██╗ ██╔╝██╔════╝██╔════╝██╔══██╗',
  '███████╗ ╚████╔╝ █████╗  █████╗  ██████╔╝',
  '╚════██║  ╚██╔╝  ██╔══╝  ██╔══╝  ██╔══██╗',
  '███████║   ██║   ██║     ███████╗██║  ██║',
  '╚══════╝   ╚═╝   ╚═╝     ╚══════╝╚═╝  ╚═╝',
];

// Box-drawing glyphs drawn as vector double lines, so the logo never depends on a font.
function boxPath(ch, x, y, w, h, g) {
  const cx = x + w / 2, cy = y + h / 2;
  const L = (pts) => 'M' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L');
  switch (ch) {
    case '═': return L([[x, cy - g], [x + w, cy - g]]) + L([[x, cy + g], [x + w, cy + g]]);
    case '║': return L([[cx - g, y], [cx - g, y + h]]) + L([[cx + g, y], [cx + g, y + h]]);
    case '╗': return L([[x, cy - g], [cx + g, cy - g], [cx + g, y + h]]) + L([[x, cy + g], [cx - g, cy + g], [cx - g, y + h]]);
    case '╔': return L([[x + w, cy - g], [cx - g, cy - g], [cx - g, y + h]]) + L([[x + w, cy + g], [cx + g, cy + g], [cx + g, y + h]]);
    case '╝': return L([[x, cy + g], [cx + g, cy + g], [cx + g, y]]) + L([[x, cy - g], [cx - g, cy - g], [cx - g, y]]);
    case '╚': return L([[x + w, cy + g], [cx - g, cy + g], [cx - g, y]]) + L([[x + w, cy - g], [cx + g, cy - g], [cx + g, y]]);
    default: return '';
  }
}

function logo(ox, oy, cw, ch) {
  let rects = '', lines = '';
  LOGO.forEach((row, r) => {
    const chars = [...row];
    let c = 0;
    while (c < chars.length) {
      if (chars[c] === '█') {
        let e = c;
        while (e < chars.length && chars[e] === '█') e++;
        rects += `<rect x="${f(ox + c * cw)}" y="${f(oy + r * ch)}" width="${f((e - c) * cw)}" height="${f(ch + 0.6)}"/>`;
        c = e;
      } else {
        lines += boxPath(chars[c], ox + c * cw, oy + r * ch, cw, ch, 2.6);
        c++;
      }
    }
  });
  return { rects, lines, w: [...LOGO[0]].length * cw, h: LOGO.length * ch };
}

const PHRASES = [
  'Syfer. I build tools for X.',
  '5 Chrome apps: Aurora, Snip, Sniff, Flock, Pyre.',
  'AI agents, truth scores, crypto cult radars.',
  'Everything runs in your browser.',
];

// One loop that types each phrase, holds it, then deletes it.
function typingTimeline(phrases, { type = 0.055, hold = 2.2, del = 0.022, gap = 0.35 } = {}) {
  const segs = [];
  let t = 0.6;
  for (const p of phrases) {
    const n = [...p].length;
    segs.push({ p, n, start: t, typed: t + n * type, held: t + n * type + hold, gone: t + n * type + hold + n * del });
    t = segs[segs.length - 1].gone + gap;
  }
  return { segs, T: +t.toFixed(3), type, del };
}

function hero(th) {
  const W = 1000, H = th.H || 390;
  const R = rng(7);
  const cw = 14.6, ch = th.ch || 29;
  const L = logo(0, 0, cw, ch);
  const lx = (W - L.w) / 2, ly = th.ly || 66;

  // background stars
  let stars = '';
  for (let i = 0; i < 70; i++) {
    const x = R() * W, y = 44 + R() * (H - 90), r = R() < 0.85 ? 0.7 + R() * 0.8 : 1.6;
    stars += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" class="tw t${i % 5}" style="animation-delay:-${f(R() * 6)}s"/>`;
  }

  // typing line
  const size = 21, tcw = 12.6;
  const px = th.px || 150, py = th.py || 300;
  const prompt = 'syfer@x ~ %';
  const tx = px + (prompt.length + 1) * tcw;
  const tl = typingTimeline(PHRASES);
  let typed = '', clips = '';
  const cursorVals = [], cursorTimes = [];
  tl.segs.forEach((s, i) => {
    const vals = ['0'], times = ['0'];
    const push = (t, w) => { times.push((t / tl.T).toFixed(5)); vals.push(f(w)); };
    if (s.start > 0) push(s.start, 0);
    for (let k = 1; k <= s.n; k++) push(s.start + k * tl.type, k * tcw);
    for (let k = s.n - 1; k >= 0; k--) push(s.held + (s.n - k) * tl.del, k * tcw);
    // dedupe identical consecutive times
    const kt = [], kv = [];
    times.forEach((t, j) => { if (kt.length && kt[kt.length - 1] === t) { kv[kv.length - 1] = vals[j]; } else { kt.push(t); kv.push(vals[j]); } });
    clips += `<clipPath id="tc${i}"><rect x="${f(tx - 2)}" y="${py - 22}" height="32" width="0"><animate attributeName="width" calcMode="discrete" dur="${tl.T}s" repeatCount="indefinite" keyTimes="${kt.join(';')}" values="${kv.join(';')}"/></rect></clipPath>`;
    typed += `<g clip-path="url(#tc${i})">${mono(tx, py, s.p, { size, cw: tcw, attrs: 'class="typed"' })}</g>`;
    // cursor follows the caret
    for (let k = 0; k <= s.n; k++) { cursorTimes.push(s.start + k * tl.type); cursorVals.push(tx + k * tcw); }
    for (let k = s.n - 1; k >= 0; k--) { cursorTimes.push(s.held + (s.n - k) * tl.del); cursorVals.push(tx + k * tcw); }
  });
  const cT = ['0'], cV = [f(tx)];
  cursorTimes.forEach((t, j) => { const kt = (t / tl.T).toFixed(5); if (cT[cT.length - 1] === kt) cV[cV.length - 1] = f(cursorVals[j]); else { cT.push(kt); cV.push(f(cursorVals[j])); } });

  // tmux-like status bar
  const sbY = H - 36;
  const apps = [['Aurora', '#7AA8FF'], ['Snip', '#FF3347'], ['Sniff', '#9B7CFF'], ['Flock', '#FFC233'], ['Pyre', '#FF6A26']];
  let appsBar = '', ax = W - 24;
  for (const [n, col] of [...apps].reverse()) {
    const w = n.length * 7.8;
    ax -= w;
    appsBar += mono(ax, sbY + 22, n, { size: 13, attrs: `fill="${C.muted}"` });
    ax -= 12;
    appsBar += `<circle cx="${f(ax + 4)}" cy="${sbY + 17.5}" r="3.6" fill="${col}" class="pulse" style="animation-delay:-${f(R() * 2)}s"/>`;
    ax -= 14;
  }

  // logo fill
  const stops = th.logo.stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
  const logoGrad = th.logo.dir === 'h'
    ? `<linearGradient id="lg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="640" y2="0" spreadMethod="repeat">${stops}<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="640 0" dur="9s" repeatCount="indefinite"/></linearGradient>`
    : `<linearGradient id="lg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${f(L.h)}">${stops}</linearGradient>`;

  // matrix rain: falling columns of ASCII glyphs
  let rain = '';
  if (th.extra === 'rain') {
    const G = '01$#@%&*+=<>/|{}[]SYFERX';
    for (let x = 8; x < W; x += 19) {
      const n = 8 + Math.floor(R() * 14);
      const chars = Array.from({ length: n }, () => G[Math.floor(R() * G.length)]).join('');
      const ys = Array.from({ length: n }, (_, k) => f(k * 17)).join(' ');
      const xs = Array.from({ length: n }, () => f(x)).join(' ');
      rain += `<text class="drop" style="animation-duration:${f(3.5 + R() * 5)}s;animation-delay:-${f(R() * 8)}s" x="${xs}" y="${ys}" font-size="14" fill="url(#rainG)" opacity="${f(0.25 + R() * 0.45)}">${esc(chars)}</text>`;
    }
  }

  // embers rising from the bottom
  let embers = '';
  if (th.extra === 'embers') {
    for (let i = 0; i < 46; i++) {
      const x = R() * W, r = 0.8 + R() * 2.2;
      const col = ['#FF3347', '#FF6A26', '#FFC233', '#FFE27A'][Math.floor(R() * 4)];
      embers += `<circle class="emb${R() > 0.5 ? ' l' : ''}" cx="${f(x)}" cy="${H + 6}" r="${f(r)}" fill="${col}" style="animation-duration:${f(3.5 + R() * 4.5)}s;animation-delay:-${f(R() * 8)}s"/>`;
    }
  }

  // night sky of ASCII stars and a crescent moon (cat theme)
  let asciiSky = '', moon = '';
  if (th.night) {
    for (let i = 0; i < 60; i++) {
      const chs = ['.', '.', '.', '*', '+', "'"][Math.floor(R() * 6)];
      asciiSky += `<g class="tw" style="animation-delay:-${f(R() * 5)}s;animation-duration:${f(2.5 + R() * 4)}s">${mono(R() * W, 50 + R() * (H - 110), chs, { size: 13, attrs: 'fill="#c9d1e0"' })}</g>`;
    }
    moon = `<mask id="moonM"><circle cx="905" cy="92" r="25" fill="#fff"/><circle cx="916" cy="85" r="23" fill="#000"/></mask><circle cx="905" cy="92" r="46" fill="#f4ecd0" opacity=".05"/><circle cx="905" cy="92" r="25" fill="#f4ecd0" opacity=".92" mask="url(#moonM)"/>`;
  }

  // an ASCII cat perched on the R, watching the prompt
  let perched = '';
  if (th.cat) {
    const csz = 13, ccw = 7.8, clh = 14.5, T = 14;
    const catW = 17 * ccw;
    const cx0 = lx + 36.25 * cw - catW / 2;
    const top = ly - 5 - 6 * clh;
    const wins = { blink: [[1.8, 1.95], [6.1, 6.25], [11, 11.15]], left: [[3, 5.6]], right: [[8, 9.4]], happy: [[12.2, 13.2]] };
    const cuts = Object.values(wins).flat().sort((a, b) => a[0] - b[0]);
    const open = [];
    let t = 0;
    for (const [a, b] of cuts) { if (a > t) open.push([t, a]); t = Math.max(t, b); }
    if (t < T) open.push([t, T]);
    const g = (lines, x = 0, y = 0) => art(x, y, lines, { size: csz, cw: ccw, lh: clh, attrs: `fill="${th.text}"` });
    let heads = `<g opacity="0">${g(HEAD.open)}${windows(open, T)}</g>`;
    for (const k of Object.keys(wins)) heads += `<g opacity="0">${g(HEAD[k])}${windows(wins[k], T)}</g>`;
    const tw = [[], []];
    { let i = 0; for (let u = 0; u < T - 1e-6; u += 0.55, i++) tw[i % 2].push([u, Math.min(T, u + 0.55)]); }
    const tail = TAIL.map((tf, i) => `<g opacity="0">${g(tf, 16 * ccw, 2 * clh)}${windows(tw[i], T)}</g>`).join('');
    perched = `<g class="catin"><g transform="translate(${f(cx0)} ${f(top)})" filter="url(#phos)">${tail}${heads}${g(BODY, 0, 3 * clh)}${g(SIT, 0, 5 * clh)}</g></g>`;
  }

  const style = `
.tw{fill:${th.star};animation:tw 4s ease-in-out infinite}
.t1{animation-duration:3.1s}.t2{animation-duration:5.3s}.t3{animation-duration:2.6s}.t4{animation-duration:6.2s}
@keyframes tw{0%,100%{opacity:.08}50%{opacity:.8}}
.blob{filter:url(#blur);mix-blend-mode:screen}
.b1{animation:d1 18s ease-in-out infinite alternate}
.b2{animation:d2 23s ease-in-out infinite alternate}
.b3{animation:d3 27s ease-in-out infinite alternate}
@keyframes d1{to{transform:translate(260px,70px)}}
@keyframes d2{to{transform:translate(-300px,-40px)}}
@keyframes d3{to{transform:translate(-160px,90px)}}
.scan{animation:scan 7s linear infinite}
@keyframes scan{from{transform:translateY(-120px)}to{transform:translateY(${H + 40}px)}}
.shine{animation:shine 7s ease-in-out infinite;animation-delay:2.2s}
@keyframes shine{0%{transform:translateX(-260px) skewX(-18deg)}22%,100%{transform:translateX(${W + 60}px) skewX(-18deg)}}
.g1,.g2{opacity:0;mix-blend-mode:screen}
.g1{animation:g1 9s steps(1) infinite;animation-delay:3.4s}
.g2{animation:g2 9s steps(1) infinite;animation-delay:3.4s}
@keyframes g1{0%{opacity:0}90%{opacity:.85;transform:translate(-5px,1px)}91%{transform:translate(4px,-2px)}92%{transform:translate(-3px,0)}93%{opacity:0;transform:none}}
@keyframes g2{0%{opacity:0}90%{opacity:.85;transform:translate(5px,-1px)}91%{transform:translate(-4px,2px)}92%{transform:translate(3px,1px)}93%{opacity:0;transform:none}}
.jit{animation:jit 9s steps(1) infinite;animation-delay:3.4s}
@keyframes jit{0%{transform:none}90%{transform:translateX(2px)}91%{transform:translateX(-2px)}92%{transform:translateX(1px)}93%{transform:none}}
.typed{fill:${th.text}}
.catin{animation:catin .7s ease-out 1.5s both}
@keyframes catin{from{opacity:0;transform:translateY(-8px)}}
.drop{animation:drop 5s linear infinite}
@keyframes drop{from{transform:translateY(-360px)}to{transform:translateY(${H + 40}px)}}
.emb{animation:emb 5s linear infinite}
@keyframes emb{0%{transform:translate(0,0);opacity:0}12%{opacity:1}100%{transform:translate(30px,-${H}px);opacity:0}}
.emb.l{animation-name:embl}
@keyframes embl{0%{transform:translate(0,0);opacity:0}12%{opacity:1}100%{transform:translate(-40px,-${H}px);opacity:0}}
.cur{animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
.pulse{animation:pulse 2s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
.spin{animation:spin 1.2s steps(1) infinite}
`;

  const defs = `
<clipPath id="frame"><rect width="${W}" height="${H}" rx="20"/></clipPath>
<filter id="blur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="55"/></filter>
<filter id="glow" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="${th.glowDev}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
${logoGrad}
<linearGradient id="shineG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="scanG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${th.accent}" stop-opacity="0"/><stop offset=".85" stop-color="${th.accent}" stop-opacity=".07"/><stop offset="1" stop-color="${th.accent}" stop-opacity="0"/></linearGradient>
<linearGradient id="rainG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${th.accent}" stop-opacity="0"/><stop offset=".8" stop-color="${th.accent}"/><stop offset="1" stop-color="#eafff2"/></linearGradient>
<filter id="phos" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="3.2" result="b"/><feColorMatrix in="b" type="matrix" values="0 0 0 0 .5  0 0 0 0 .98  0 0 0 0 .85  0 0 0 .6 0" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<radialGradient id="night" cx="50%" cy="100%" r="70%"><stop offset="0" stop-color="${C.blue}" stop-opacity=".2"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0"/></radialGradient>
<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#fff" fill-opacity=".05"/></pattern>
<pattern id="crt" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" fill-opacity=".22"/></pattern>
<g id="blocks">${L.rects}</g>
<mask id="logoMask"><use href="#blocks" fill="#fff"/></mask>
<mask id="reveal"><rect x="${f(lx - 30)}" y="${ly - 20}" height="${L.h + 40}" width="0" fill="#fff"><animate attributeName="width" from="0" to="${f(L.w + 60)}" dur="1.5s" begin="0.15s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".25 .8 .25 1"/></rect></mask>
${clips}`;

  const body = `
<g clip-path="url(#frame)">
  <rect width="${W}" height="${H}" fill="${th.bg}"/>
  <circle class="blob b1" cx="170" cy="110" r="170" fill="${th.blobs[0][0]}" opacity="${th.blobs[0][1]}"/>
  <circle class="blob b2" cx="760" cy="300" r="210" fill="${th.blobs[1][0]}" opacity="${th.blobs[1][1]}"/>
  <circle class="blob b3" cx="880" cy="70" r="160" fill="${th.blobs[2][0]}" opacity="${th.blobs[2][1]}"/>
  <rect width="${W}" height="${H}" fill="url(#dots)"/>
  ${th.night ? `<rect width="${W}" height="${H}" fill="url(#night)"/>` : ''}
  ${th.extra === 'rain' ? rain : th.extra === 'embers' ? embers : th.night ? asciiSky : `<g>${stars}</g>`}
  ${th.night ? moon : ''}
  <rect class="scan" x="0" y="0" width="${W}" height="110" fill="url(#scanG)"/>

  ${windowChrome(W, H, 'syfer — ~/x-tools — zsh — 120×36', { r: 20 }).replace(new RegExp(`<rect width="${W}" height="${H}"[^>]*/>`), '').replace('fill="#0c0e14"', 'fill="#0a0c12" fill-opacity=".72"')}

  <g mask="url(#reveal)">
    <g transform="translate(${f(lx)} ${ly})"><g class="jit">
      <path d="${L.lines}" fill="none" stroke="${th.shadow}" stroke-width="1.3" stroke-opacity=".9"/>
    </g></g>
    <g transform="translate(${f(lx)} ${ly})">
      <use href="#blocks" fill="url(#lg)" filter="url(#${th.phos ? 'phos' : 'glow'})" class="jit"/>
      <use href="#blocks" fill="${th.glitch[0]}" class="g1"/>
      <use href="#blocks" fill="${th.glitch[1]}" class="g2"/>
      <g mask="url(#logoMask)"><rect class="shine" x="0" y="-20" width="130" height="${L.h + 40}" fill="url(#shineG)"/></g>
    </g>
  </g>
  ${perched}
  <rect x="${f(lx - 30)}" y="${ly - 14}" width="3" height="${L.h + 28}" fill="${th.accent}" filter="url(#glow)" opacity="0">
    <animate attributeName="x" from="${f(lx - 30)}" to="${f(lx + L.w + 30)}" dur="1.5s" begin="0.15s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".25 .8 .25 1"/>
    <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.05;.85;1" dur="1.6s" begin="0.1s" fill="freeze"/>
  </rect>

  ${mono(px, py, prompt, { size, cw: tcw, attrs: `fill="${th.accent}"` })}
  ${typed}
  <rect class="cur" y="${py - 18}" width="${f(tcw - 1)}" height="23" fill="${th.accent}" x="${f(tx)}"><animate attributeName="x" calcMode="discrete" dur="${tl.T}s" repeatCount="indefinite" keyTimes="${cT.join(';')}" values="${cV.join(';')}"/></rect>

  <rect width="${W}" height="${H}" fill="url(#crt)" opacity=".5"/>

  <rect x="0" y="${sbY}" width="${W}" height="36" fill="#0a0c12" fill-opacity=".85"/>
  <line x1="0" y1="${sbY}" x2="${W}" y2="${sbY}" stroke="${C.line}"/>
  <path d="M0 ${sbY}H106L118 ${sbY + 18}L106 ${sbY + 36}H0Z" fill="${th.accent}"/>
  ${mono(20, sbY + 23, 'SYFER', { size: 14, cw: 9.6, attrs: `fill="#06070b" font-weight="700"` })}
  ${mono(134, sbY + 22, '0:apps*  1:cat  2:live', { size: 13, attrs: `fill="${C.muted}"` })}
  <g>${[['|', 0], ['/', 1], ['-', 2], ['\\', 3]].map(([c, i]) => `<g opacity="${i === 0 ? 1 : 0}">${mono(352, sbY + 22, c, { size: 13, attrs: `fill="${th.accent}"` })}${windows([[i * 0.15, i * 0.15 + 0.15]], 0.6)}</g>`).join('')}</g>
  ${mono(368, sbY + 22, 'shipping', { size: 13, attrs: `fill="${th.accent}"` })}
  ${appsBar}
</g>
${frameBorder(W, H, 20)}`;

  return svgDoc(W, H, body, { title: 'Syfer: I build tools for X', style, defs });
}



/* ------------------------------------------------------------------ */
/* ASCII CAT                                                           */
/* ------------------------------------------------------------------ */

// Front-facing cat, 17 columns wide. Rows 0-4 are the head and body, rows 5-6 the feet.
const HEAD = {
  open:   ['    /\\_____/\\    ', '   /  o   o  \\   ', '  ( ==  ^  == )  '],
  blink:  ['    /\\_____/\\    ', '   /  -   -  \\   ', '  ( ==  ^  == )  '],
  right:  ['    /\\_____/\\    ', '   /   o   o \\   ', '  ( ==  ^  == )  '],
  left:   ['    /\\_____/\\    ', '   / o   o   \\   ', '  ( ==  ^  == )  '],
  meow:   ['    /\\_____/|    ', '   /  ^   ^  \\   ', '  ( ==  o  == )  '],
  yawn:   ['    /\\_____/\\    ', '   /  >   <  \\   ', '  ( ==  O  == )  '],
  sleep:  ['    /\\_____/\\    ', '   /  -   -  \\   ', '  ( ==  ~  == )  '],
  wake:   ['    /|_____|\\    ', '   /  O   O  \\   ', '  ( ==  o  == )  '],
  happy:  ['    /\\_____/\\    ', '   /  ^   ^  \\   ', '  ( ==  w  == )  '],
};
const BODY = ['   )         (   ', '  (           )  '];
const SIT = [' ( (  )   (  ) ) ', '(__(__)___(__)__)'];
const WALK = [
  ['  ( )       ( )  ', '  (_)        (_) '],
  ['   ( )     ( )   ', '   (_)     (_)   '],
  ['  ( )       ( )  ', ' (_)       (_)   '],
  ['   ( )     ( )   ', '   (_)     (_)   '],
];
const TAIL = [
  ['     ', '   _ ', '  ( )', ' _/ /', '(__/ '],
  ['     ', '  _  ', ' ( ) ', '  \\ \\_', '   \\__)'],
];

function cat() {
  const W = 1000, H = 300, T = 22;
  const size = 20, cw = 12, lh = 22.5;
  const floorY = 266;
  const catH = 7 * lh;
  const top = floorY - catH + 4;
  const catW = 17 * cw;
  const sitX = (W - catW) / 2 - 20;
  const R = rng(11);

  // Timeline (seconds in a 22 s loop)
  const tl = {
    walkIn: [0, 5.2], sit: [5.2, 16.8], walkOut: [16.8, 22],
    blink: [[6.2, 6.4], [7.0, 7.15], [15.9, 16.05]],
    right: [[7.6, 8.25]], left: [[8.25, 8.9]],
    meow: [[9.0, 10.1]], yawn: [[10.2, 11.0]], sleep: [[11.0, 14.6]], wake: [[14.6, 15.3]], happy: [[15.3, 15.9]],
  };
  const sitHeads = ['blink', 'right', 'left', 'meow', 'yawn', 'sleep', 'wake', 'happy'];
  const openWin = [];
  {
    // open eyes = sitting window minus every other expression, plus the walks
    let cuts = sitHeads.flatMap((k) => tl[k]).sort((a, b) => a[0] - b[0]);
    let t = 0;
    for (const [a, b] of cuts) { if (a > t) openWin.push([t, a]); t = Math.max(t, b); }
    if (t < T) openWin.push([t, T]);
  }

  const g = (lines, x = 0, y = 0) => art(x, y, lines, { size, cw, lh, attrs: 'class="c"' });
  let heads = `<g opacity="0">${g(HEAD.open)}${windows(openWin, T)}</g>`;
  for (const k of sitHeads) heads += `<g opacity="0">${g(HEAD[k])}${windows(tl[k], T)}</g>`;

  // feet: walk cycle while moving, paws while sitting
  const step = 0.16;
  const walkWins = [[], [], [], []];
  for (const [a, b] of [tl.walkIn, tl.walkOut]) {
    let i = 0;
    for (let t = a; t < b - 1e-6; t += step, i++) walkWins[i % 4].push([t, Math.min(b, t + step)]);
  }
  let feet = `<g opacity="0">${g(SIT, 0, 5 * lh)}${windows([tl.sit], T)}</g>`;
  WALK.forEach((w, i) => { feet += `<g opacity="0">${g(w, 0, 5 * lh)}${windows(walkWins[i], T)}</g>`; });

  // tail swish (2 frames), always on
  const tailWins = [[], []];
  { let i = 0; for (let t = 0; t < T - 1e-6; t += 0.5, i++) tailWins[i % 2].push([t, Math.min(T, t + 0.5)]); }
  let tail = '';
  TAIL.forEach((tf, i) => { tail += `<g opacity="0">${g(tf, 16 * cw, 2 * lh)}${windows(tailWins[i], T)}</g>`; });

  // bob while walking: up on frames 1 and 3
  const bobVals = [], bobTimes = [];
  for (const [a, b] of [tl.walkIn, tl.walkOut]) {
    let i = 0;
    for (let t = a; t < b - 1e-6; t += step, i++) { bobTimes.push(t); bobVals.push(i % 2 ? -3 : 0); }
    bobTimes.push(b); bobVals.push(0);
  }
  const bT = ['0'], bV = ['0 0'];
  bobTimes.forEach((t, j) => { const k = (t / T).toFixed(5); if (bT[bT.length - 1] === k) bV[bV.length - 1] = `0 ${bobVals[j]}`; else { bT.push(k); bV.push(`0 ${bobVals[j]}`); } });

  // horizontal travel
  const startX = -catW - 60, endX = W + 40;
  const move = `<animateTransform attributeName="transform" type="translate" dur="${T}s" repeatCount="indefinite"
    keyTimes="0;${(tl.walkIn[1] / T).toFixed(4)};${(tl.walkOut[0] / T).toFixed(4)};1"
    values="${f(startX)} ${top};${f(sitX)} ${top};${f(sitX)} ${top};${f(endX)} ${top}"/>`;

  // speech bubble, z's, "!" and a firefly the cat watches
  const hx = sitX + catW / 2;
  const bubble = `<g opacity="0">${windows(tl.meow, T)}
    <rect x="${f(sitX + catW + 10)}" y="${top - 30}" width="88" height="34" rx="10" fill="#10131b" stroke="${C.mint}" stroke-opacity=".6"/>
    <path d="M${f(sitX + catW + 22)} ${top + 4}l-10 12 20-12z" fill="#10131b" stroke="${C.mint}" stroke-opacity=".6"/>
    ${mono(sitX + catW + 22, top - 8, 'meow~', { size: 16, cw: 9.6, attrs: `fill="${C.mint}"` })}</g>`;
  const zs = `<g opacity="0">${windows([[11.2, 14.6]], T)}
    ${[0, 1, 2].map((i) => `<g class="z" style="animation-delay:${i * 0.9}s">${mono(hx + 60 + i * 6, top - 4 - i * 4, i === 1 ? 'Z' : 'z', { size: 16 + i * 3, attrs: `fill="${C.blue}"` })}</g>`).join('')}</g>`;
  const bang = `<g opacity="0">${windows([[14.6, 15.2]], T)}${mono(hx - 4, top - 14, '!', { size: 26, attrs: `fill="#FFC233" font-weight="700"` })}</g>`;
  const hearts = `<g opacity="0">${windows([[15.3, 16.6]], T)}<g class="heart">${mono(hx + 46, top - 6, '<3', { size: 16, attrs: `fill="${C.pink}"` })}</g></g>`;
  const fly = `<g opacity="0">${windows([[7.2, 9.0]], T)}
    <g><animateTransform attributeName="transform" type="translate" dur="${T}s" repeatCount="indefinite" keyTimes="0;${(7.2 / T).toFixed(4)};${(8.1 / T).toFixed(4)};${(9.0 / T).toFixed(4)};1" values="${f(hx + 260)} ${top - 10};${f(hx + 260)} ${top - 10};${f(hx + 20)} ${top - 40};${f(hx - 280)} ${top - 4};${f(hx - 280)} ${top - 4}"/>
      <circle r="9" fill="${C.mint}" opacity=".25" filter="url(#soft)"/><circle r="2.4" fill="${C.mint}"/></g></g>`;

  // night sky
  let sky = '';
  for (let i = 0; i < 46; i++) {
    const ch = ['.', '.', '.', '*', '+', "'"][Math.floor(R() * 6)];
    sky += `<g class="tw" style="animation-delay:-${f(R() * 5)}s;animation-duration:${f(2.5 + R() * 4)}s">${mono(R() * W, 70 + R() * 120, ch, { size: 13, attrs: `fill="#c9d1e0"` })}</g>`;
  }
  const moon = `<mask id="moonM"><circle cx="880" cy="92" r="26" fill="#fff"/><circle cx="891" cy="85" r="24" fill="#000"/></mask><circle cx="880" cy="92" r="46" fill="#f4ecd0" opacity=".05"/><circle cx="880" cy="92" r="26" fill="#f4ecd0" opacity=".92" mask="url(#moonM)"/>`;

  // ground: a dotted floor and a few tufts
  let ground = `<line x1="24" y1="${floorY + 2}" x2="${W - 24}" y2="${floorY + 2}" stroke="#2a3142" stroke-dasharray="2 6"/>`;
  for (const x of [90, 230, 610, 760, 930]) ground += mono(x, floorY - 2, x % 3 ? '\\|/' : ',|,', { size: 13, attrs: `fill="#2f6f5c"` });

  const style = `
.c{fill:${C.text}}
.tw{animation:tw 4s ease-in-out infinite}
@keyframes tw{0%,100%{opacity:.15}50%{opacity:.9}}
.z{animation:z 2.7s ease-out infinite;opacity:0}
@keyframes z{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(26px,-46px)}}
.heart{animation:hb .6s ease-in-out infinite alternate}
@keyframes hb{to{transform:translateY(-6px)}}
.cur{animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
`;
  const defs = `<clipPath id="frame"><rect width="${W}" height="${H}" rx="18"/></clipPath>
<filter id="soft" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="phos" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2" result="b"/><feColorMatrix in="b" type="matrix" values="0 0 0 0 .5  0 0 0 0 .98  0 0 0 0 .85  0 0 0 .55 0" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<radialGradient id="glowC" cx="50%" cy="100%" r="60%"><stop offset="0" stop-color="${C.blue}" stop-opacity=".16"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0"/></radialGradient>`;

  const body = `<g clip-path="url(#frame)">
${windowChrome(W, H, 'cat ~/.syfer/pet.ascii')}
<rect x="0" y="38" width="${W}" height="${H - 38}" fill="url(#glowC)"/>
${moon}${sky}${ground}
${mono(24, 66, 'syfer@x ~ % cat pet.ascii', { size: 14, attrs: `fill="${C.muted}"` })}
<rect class="cur" x="${f(24 + 25 * 8.4)}" y="54" width="8" height="15" fill="${C.mint}"/>
<g>${move}
  <g>
    <animateTransform attributeName="transform" type="translate" calcMode="discrete" dur="${T}s" repeatCount="indefinite" keyTimes="${bT.join(';')}" values="${bV.join(';')}"/>
    <g filter="url(#phos)">${tail}${heads}${art(0, 3 * lh, BODY, { size, cw, lh, attrs: 'class="c"' })}${feet}</g>
  </g>
</g>
${bubble}${zs}${bang}${hearts}${fly}
${mono(W - 214, H - 14, '[ 1 cat · 0 bugs · ∞ naps ]', { size: 12, attrs: `fill="${C.dim}"` })}
</g>
${frameBorder(W, H)}`;
  return svgDoc(W, H, body, { title: 'An ASCII cat walks in, meows, naps and walks off', style, defs });
}

write('cat.svg', cat());

/* ------------------------------------------------------------------ */
/* SECTION HEADERS                                                     */
/* ------------------------------------------------------------------ */

function header(path, cmd, note, accent, accent2) {
  const W = 1000, H = 64;
  const size = 17, cw = 10.2;
  const px = 34, py = 39;
  const cx = px + (path.length + 3) * cw;
  const n = [...cmd].length;
  const typeEnd = 0.4 + n * 0.06;
  const style = `
.cur{animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
.sweep{animation:sw 5s ease-in-out infinite}
@keyframes sw{0%{transform:translateX(-300px)}60%,100%{transform:translateX(${W + 100}px)}}
`;
  const defs = `<clipPath id="frame"><rect width="${W}" height="${H}" rx="14"/></clipPath>
<linearGradient id="ac" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${accent}"/><stop offset="1" stop-color="${accent2}"/></linearGradient>
<linearGradient id="sl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${accent}" stop-opacity="0"/><stop offset=".5" stop-color="${accent2}" stop-opacity=".9"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></linearGradient>
<clipPath id="tc"><rect x="${f(cx - 2)}" y="10" height="40" width="0"><animate attributeName="width" from="0" to="${f(n * cw + 4)}" dur="${f(n * 0.06)}s" begin="0.4s" fill="freeze" calcMode="discrete" values="${Array.from({ length: n + 1 }, (_, k) => f(k * cw + 2)).join(';')}"/></rect></clipPath>`;
  const body = `<g clip-path="url(#frame)">
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<rect width="5" height="${H}" fill="url(#ac)"/>
<rect x="0" y="${H - 2}" width="${W}" height="2" fill="${C.line}"/>
<rect class="sweep" x="0" y="${H - 2}" width="280" height="2" fill="url(#sl)"/>
${mono(px, py, path, { size, cw, attrs: `fill="${accent}" font-weight="700"` })}
${mono(px + (path.length + 1) * cw, py, '%', { size, cw, attrs: `fill="${C.dim}"` })}
<g clip-path="url(#tc)">${mono(cx, py, cmd, { size, cw, attrs: `fill="${C.text}"` })}</g>
<rect class="cur" x="${f(cx)}" y="${py - 15}" width="${f(cw - 1)}" height="19" fill="${accent}"><animate attributeName="x" from="${f(cx)}" to="${f(cx + n * cw)}" dur="${f(n * 0.06)}s" begin="0.4s" fill="freeze" calcMode="discrete" values="${Array.from({ length: n + 1 }, (_, k) => f(cx + k * cw)).join(';')}"/></rect>
${mono(W - 34 - [...note].length * 7.8, py - 1, note, { size: 13, attrs: `fill="${C.muted}"` })}
</g>
${frameBorder(W, H, 14)}`;
  return svgDoc(W, H, body, { title: `${path} ${cmd}`, style, defs });
}

write('h-apps.svg', header('~/apps', 'ls --shipped', '5 chrome extensions for X', C.mint, C.blue));
write('h-live.svg', header('~/live', 'status --watch', 'rebuilt by GitHub Actions', C.green, C.mint));
write('h-stack.svg', header('~/stack', 'cat stack.json', 'what the apps are made of', C.violet, C.blue));
write('h-more.svg', header('~/archive', 'ls --older', 'sites, games, experiments', '#FFC233', '#FF6A26'));

/* ------------------------------------------------------------------ */
/* FOOTER                                                              */
/* ------------------------------------------------------------------ */

function footer() {
  const W = 1000, H = 170, T = 12;
  const size = 15, cw = 9;
  const lines = [
    { t: 1.6, s: 'thanks for stopping by.', fill: C.text },
    { t: 1.9, s: 'new apps land here first. follow along on X: @0xSyfer', fill: C.muted },
    { t: 2.3, s: '[Process completed]', fill: C.dim },
  ];
  const cmd = 'exit';
  const px = 30, py = 74;
  const cx = px + 12 * cw;
  const style = `
.cur{animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
.z{animation:z 2.7s ease-out infinite;opacity:0}
@keyframes z{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(18px,-30px)}}
`;
  const defs = `<clipPath id="frame"><rect width="${W}" height="${H}" rx="18"/></clipPath>
<clipPath id="tc"><rect x="${cx - 2}" y="50" height="34" width="0"><animate attributeName="width" calcMode="discrete" dur="${T}s" repeatCount="indefinite" keyTimes="0;${[1, 2, 3, 4].map((k) => ((0.6 + k * 0.12) / T).toFixed(4)).join(';')};${(10.5 / T).toFixed(4)}" values="0;${[1, 2, 3, 4].map((k) => f(k * cw + 2)).join(';')};0"/></rect></clipPath>`;
  let out = '';
  lines.forEach((l, i) => { out += `<g opacity="0">${windows([[l.t, 10.5]], T)}${mono(px, py + 26 + i * 22, l.s, { size, cw, attrs: `fill="${l.fill}"` })}</g>`; });
  // a small sleeping cat in the corner
  const sc = 12, scw = 7.2, slh = 13.5;
  const kitty = [...HEAD.sleep, ...BODY, ...SIT];
  const kx = W - 190, ky = 56;
  const body = `<g clip-path="url(#frame)">
${windowChrome(W, H, 'syfer — logout')}
${mono(px, py, 'syfer@x ~ %', { size, cw, attrs: `fill="${C.green}"` })}
<g clip-path="url(#tc)">${mono(cx, py, cmd, { size, cw })}</g>
${out}
<g opacity=".85">${art(kx, ky, kitty, { size: sc, cw: scw, lh: slh, attrs: `fill="${C.muted}"` })}</g>
${[0, 1, 2].map((i) => `<g class="z" style="animation-delay:${i * 0.9}s">${mono(kx + 112 + i * 5, ky + 8 - i * 3, i === 1 ? 'Z' : 'z', { size: 12 + i * 2, attrs: `fill="${C.blue}"` })}</g>`).join('')}
</g>
${frameBorder(W, H)}`;
  return svgDoc(W, H, body, { title: 'exit: thanks for stopping by', style, defs });
}

write('footer.svg', footer());

/* ------------------------------------------------------------------ */
/* HERO OUTPUT (last: the hero borrows the cat glyphs)                 */
/* ------------------------------------------------------------------ */

const THEMES = {
  aurora: { bg: C.bg, text: C.text, star: '#fff', logo: { dir: 'h', stops: [['0', C.mint], ['.33', C.blue], ['.66', C.violet], ['1', C.mint]] }, shadow: '#6d6a9c', glowDev: 6, blobs: [[C.green, 0.3], [C.blue, 0.3], [C.violet, 0.3]], accent: C.mint, glitch: ['#00F0FF', '#FF2E88'], extra: null },
  noir: { bg: '#030304', text: '#f2f4f8', star: '#fff', logo: { dir: 'v', stops: [['0', '#ffffff'], ['.42', '#d9dde5'], ['.5', '#7d8494'], ['.62', '#c9ced8'], ['1', '#ffffff']] }, shadow: '#4b505c', glowDev: 4, blobs: [['#ffffff', 0.07], ['#8a93a6', 0.1], ['#ffffff', 0.05]], accent: '#ffffff', glitch: ['#ff2e4d', '#00e5ff'], extra: null },
  matrix: { bg: '#010604', text: '#c8ffd9', star: '#3DF58A', logo: { dir: 'v', stops: [['0', '#e6fff0'], ['.35', '#3DF58A'], ['1', '#0c8f43']] }, shadow: '#1f6b3e', glowDev: 7, blobs: [['#1aff6a', 0.1], ['#0a7a35', 0.16], ['#1aff6a', 0.07]], accent: '#3DF58A', glitch: ['#ffffff', '#00ff88'], extra: 'rain' },
  inferno: { bg: '#070202', text: '#ffe9dc', star: '#FFC233', logo: { dir: 'h', stops: [['0', '#FF2D4A'], ['.35', '#FF6A26'], ['.65', '#FFC233'], ['1', '#FF2D4A']] }, shadow: '#7a2e22', glowDev: 7, blobs: [['#FF2D4A', 0.26], ['#FF6A26', 0.22], ['#FFC233', 0.12]], accent: '#FF6A26', glitch: ['#FFC233', '#FF0033'], extra: 'embers' },
  chat: { night: true, cat: true, phos: true, H: 420, ch: 27, ly: 150, py: 362, bg: C.bg, text: C.text, star: '#c9d1e0', logo: { dir: 'v', stops: [['0', '#ffffff'], ['.55', '#e8ecf3'], ['1', '#b9c6dd']] }, shadow: '#3d4a66', glowDev: 5, blobs: [[C.blue, 0.1], [C.blue, 0.16], ['#9db4ff', 0.06]], accent: C.mint, glitch: [C.blue, C.mint], extra: null },
  gold: { bg: '#050403', text: '#fff6dc', star: '#FFE27A', logo: { dir: 'v', stops: [['0', '#FFF4C8'], ['.4', '#FFD45A'], ['.52', '#B8780C'], ['.66', '#F2B533'], ['1', '#FFF0B0']] }, shadow: '#6e5524', glowDev: 5, blobs: [['#FFC233', 0.13], ['#F29A12', 0.11], ['#FFE27A', 0.07]], accent: '#FFC233', glitch: ['#ffffff', '#FF6A26'], extra: null },
};

const HERO_THEME = 'chat';
write('hero.svg', hero(THEMES[HERO_THEME]));
if (process.argv.includes('--variants')) for (const k of Object.keys(THEMES)) write(`hero-${k}.svg`, hero(THEMES[k]));
