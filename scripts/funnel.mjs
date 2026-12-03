// The sales-funnel blocks of the profile: pitch, buttons, before/after diff,
// Fusion bundle, how-it-works pipeline and the launch call to action.
// Run through scripts/static.mjs (it imports this file).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { C, APPS, esc, f, rng, mono, windows, svgDoc, windowChrome, frameBorder, icon } from './lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', 'assets');
const write = (name, s) => {
  writeFileSync(join(OUT, name), s);
  console.log(`assets/${name}  ${(s.length / 1024).toFixed(1)} KB`);
};

const X_PATH = 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z';
const GH_PATH = 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z';

// Twinkling ASCII stars, the same sky as the hero.
// `avoid` lists [x0, y0, x1, y1] boxes kept clear, so a star never reads as punctuation inside the copy.
function sky(W, H, n, seed, avoid = [], y0 = 10) {
  const R = rng(seed);
  const blocked = (x, y) => avoid.some(([x0, y0b, x1, y1]) => x >= x0 && x <= x1 && y >= y0b && y <= y1);
  let s = '';
  for (let i = 0; i < n; i++) {
    const ch = ['.', '.', '.', '*', '+', "'"][Math.floor(R() * 6)];
    const delay = R() * 5, dur = 2.5 + R() * 4;
    let x, y, tries = 0;
    do { x = R() * W; y = y0 + R() * (H - y0 - 8); } while (blocked(x, y) && ++tries < 20);
    if (blocked(x, y)) continue;
    s += `<g class="tw" style="animation-delay:-${f(delay)}s;animation-duration:${f(dur)}s">${mono(x, y, ch, { size: 12, attrs: 'fill="#c9d1e0"' })}</g>`;
  }
  return s;
}
const TW = '.tw{animation:tw 4s ease-in-out infinite}@keyframes tw{0%,100%{opacity:.12}50%{opacity:.85}}';

/* ------------------------------------------------------------------ */
/* PITCH                                                               */
/* ------------------------------------------------------------------ */

function pitch() {
  const W = 1000, H = 250;
  const chips = [
    ['lock', 'No X password, ever'],
    ['chip', 'Runs in your own browser'],
    ['gift', 'Free plan on every app'],
  ];
  const cw = 7.8;
  const widths = chips.map(([, t]) => 44 + t.length * cw);
  const total = widths.reduce((a, b) => a + b, 0) + 14 * (chips.length - 1);
  let x = (W - total) / 2, chipSvg = '';
  const ico = {
    lock: (cx, cy) => `<rect x="${cx - 5.5}" y="${cy - 1}" width="11" height="8.5" rx="2" fill="none" stroke="${C.mint}" stroke-width="1.6"/><path d="M${cx - 3.3} ${cy - 1}v-2.6a3.3 3.3 0 0 1 6.6 0V${cy - 1}" fill="none" stroke="${C.mint}" stroke-width="1.6"/>`,
    chip: (cx, cy) => `<rect x="${cx - 5}" y="${cy - 5}" width="10" height="10" rx="2" fill="none" stroke="${C.mint}" stroke-width="1.6"/><path d="M${cx - 2} ${cy - 8}v3M${cx + 2} ${cy - 8}v3M${cx - 2} ${cy + 5}v3M${cx + 2} ${cy + 5}v3M${cx - 8} ${cy - 2}h3M${cx - 8} ${cy + 2}h3M${cx + 5} ${cy - 2}h3M${cx + 5} ${cy + 2}h3" stroke="${C.mint}" stroke-width="1.4"/>`,
    gift: (cx, cy) => `<rect x="${cx - 6}" y="${cy - 2}" width="12" height="8.5" rx="1.5" fill="none" stroke="${C.mint}" stroke-width="1.6"/><path d="M${cx - 7} ${cy - 2}h14M${cx} ${cy - 2}v8.5M${cx} ${cy - 2}c-1-4-5-5-5-2s5 2 5 2c1-4 5-5 5-2s-5 2-5 2" fill="none" stroke="${C.mint}" stroke-width="1.5"/>`,
  };
  chips.forEach(([k, t], i) => {
    const w = widths[i];
    chipSvg += `<g class="pop" style="animation-delay:${f(0.9 + i * 0.15)}s">
<rect x="${f(x)}" y="176" width="${f(w)}" height="36" rx="18" fill="#0d1018" stroke="#ffffff" stroke-opacity=".12"/>
${ico[k](x + 21, 194)}
${mono(x + 36, 199, t, { size: 13, cw, attrs: `fill="${C.text}"` })}</g>`;
    x += w + 14;
  });
  const style = `${TW}
.rise{animation:rise 1s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(14px)}}
.pop{animation:pop .7s cubic-bezier(.2,1.4,.4,1) both}
@keyframes pop{from{opacity:0;transform:translateY(8px) scale(.96)}}
`;
  const defs = `<clipPath id="frame"><rect width="${W}" height="${H}" rx="20"/></clipPath>
<radialGradient id="glow" cx="50%" cy="0%" r="70%"><stop offset="0" stop-color="${C.mint}" stop-opacity=".16"/><stop offset="1" stop-color="${C.mint}" stop-opacity="0"/></radialGradient>
<radialGradient id="glow2" cx="50%" cy="110%" r="60%"><stop offset="0" stop-color="${C.blue}" stop-opacity=".18"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0"/></radialGradient>
<linearGradient id="hl" gradientUnits="userSpaceOnUse" x1="300" y1="0" x2="800" y2="0" spreadMethod="reflect">
  <stop offset="0" stop-color="${C.mint}"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="${C.blue}"/>
  <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="500 0" dur="6s" repeatCount="indefinite"/>
</linearGradient>`;
  const body = `<g clip-path="url(#frame)">
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<rect width="${W}" height="${H}" fill="url(#glow)"/><rect width="${W}" height="${H}" fill="url(#glow2)"/>
${sky(W, H, 40, 21, [[150, 30, 850, 222]])}
<g class="rise" style="animation-delay:.1s">${mono(W / 2 - 15 * 7.8, 52, '// FOR PEOPLE WHO GROW ON X', { size: 13, cw: 7.8 * 1.15, attrs: `fill="${C.mint}" letter-spacing="1"` })}</g>
<g class="rise" style="animation-delay:.25s"><text x="${W / 2}" y="112" text-anchor="middle" font-size="50" font-weight="800" class="sans" fill="#ffffff" letter-spacing="-1.5">Grow on X <tspan fill="url(#hl)">while you live.</tspan></text></g>
<g class="rise" style="animation-delay:.5s"><text x="${W / 2}" y="150" text-anchor="middle" font-size="19" class="sans" fill="${C.muted}">Five Chrome extensions that reply, clean, score and scan X for you.</text></g>
${chipSvg}
</g>
${frameBorder(W, H, 20)}`;
  return svgDoc(W, H, body, { title: 'Grow on X while you live. Five Chrome extensions that reply, clean, score and scan X for you.', style, defs });
}

/* ------------------------------------------------------------------ */
/* BUTTONS                                                             */
/* ------------------------------------------------------------------ */

function button({ label, kind, iconPath, iconBox = 24, title }) {
  const size = 19, H = 72, ph = 56, pad = 8;
  const textW = label.length * size * 0.56;
  const hasIcon = !!iconPath, hasArrow = kind === 'primary';
  const pw = 30 + (hasIcon ? 30 : 0) + textW + (hasArrow ? 32 : 0) + 30;
  const W = Math.round(pw + pad * 2);
  const x0 = pad, y0 = (H - ph) / 2;
  const fill = kind === 'primary' ? 'url(#pg)' : '#0b0d13';
  const stroke = kind === 'primary' ? 'none' : kind === 'x' ? '#ffffff' : C.mint;
  const so = kind === 'primary' ? 0 : kind === 'x' ? 0.22 : 0.45;
  const ink = kind === 'primary' ? '#06070b' : kind === 'x' ? '#ffffff' : C.mint;
  let tx = x0 + 30;
  let inner = '';
  if (hasIcon) {
    const s = 20 / iconBox;
    inner += `<path d="${iconPath}" fill="${ink}" transform="translate(${f(tx)} ${f(H / 2 - 10)}) scale(${f(s)})"/>`;
    tx += 30;
  }
  inner += `<text x="${f(tx)}" y="${f(H / 2 + 6.8)}" font-size="${size}" font-weight="800" class="sans" fill="${ink}" letter-spacing="-.2">${esc(label)}</text>`;
  if (hasArrow) inner += `<g class="arrow"><path d="M${f(tx + textW + 12)} ${H / 2}h14m-5.5-5.5 5.5 5.5-5.5 5.5" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const style = `
.shine{animation:shine 3.8s ease-in-out infinite}
@keyframes shine{0%{transform:translateX(-90px) skewX(-18deg)}50%,100%{transform:translateX(${W + 40}px) skewX(-18deg)}}
.halo{animation:halo 2.6s ease-in-out infinite}
@keyframes halo{0%,100%{opacity:.35}50%{opacity:.85}}
.arrow{animation:arrow 1.2s ease-in-out infinite}
@keyframes arrow{50%{transform:translateX(4px)}}
`;
  const defs = `<linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe6f2"/></linearGradient>
<linearGradient id="sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${kind === 'primary' ? C.mint : '#ffffff'}" stop-opacity="0"/><stop offset=".5" stop-color="${kind === 'primary' ? C.mint : '#ffffff'}" stop-opacity="${kind === 'primary' ? 0.55 : 0.16}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="pc"><rect x="${x0}" y="${y0}" width="${f(pw)}" height="${ph}" rx="${ph / 2}"/></clipPath>
<filter id="hb" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="5"/></filter>`;
  const body = `${kind === 'primary' ? `<rect class="halo" x="${x0}" y="${y0}" width="${f(pw)}" height="${ph}" rx="${ph / 2}" fill="${C.mint}" filter="url(#hb)"/>` : ''}
<rect x="${x0}" y="${y0}" width="${f(pw)}" height="${ph}" rx="${ph / 2}" fill="${fill}" stroke="${stroke}" stroke-opacity="${so}" stroke-width="1.4"/>
<g clip-path="url(#pc)"><rect class="shine" x="0" y="${y0}" width="70" height="${ph}" fill="url(#sh)"/></g>
${inner}`;
  return svgDoc(W, H, body, { title: title || label, style, defs });
}

/* ------------------------------------------------------------------ */
/* BEFORE / AFTER DIFF                                                 */
/* ------------------------------------------------------------------ */

function diff() {
  const W = 1000;
  const rows = [
    ['cmd', '$ git diff before..after -- your-x-account'],
    ['hunk', '@@ -1,5 +1,5 @@ growing on X'],
    ['del', 'replying by hand, all day, every day'],
    ['del', 'following ghosts, eggs and bots that never follow back'],
    ['del', 'paying for shoutouts to audiences made of bots'],
    ['del', 'finding the coin after the cult already formed'],
    ['del', 'old replies quietly dragging your reach down'],
    ['add', 'Aurora', 'replies in your own voice, on autopilot'],
    ['add', 'Snip', 'unfollows the dead weight, removes the fakes'],
    ['add', 'Sniff', 'scores every account before you pay it'],
    ['add', 'Flock', 'spots crypto cults before they trend'],
    ['add', 'Pyre', 'burns the replies killing your reach'],
    ['stat', ''],
  ];
  const lh = 27, top = 66, size = 15, cw = 9;
  const H = top + rows.length * lh + 22;
  const accent = Object.fromEntries(APPS.map((a) => [a.repo, a.accent]));
  let out = '', oldN = 1, newN = 1;
  rows.forEach((r, i) => {
    const y = top + i * lh;
    const d = `style="animation-delay:${f(0.2 + i * 0.22)}s"`;
    let row = '';
    if (r[0] === 'cmd') row = mono(28, y + 18, r[1], { size: 14, cw: 8.4, attrs: `fill="${C.muted}"` });
    if (r[0] === 'hunk') row = `<rect x="14" y="${y}" width="${W - 28}" height="${lh - 2}" rx="4" fill="#388bfd" fill-opacity=".1"/>${mono(28, y + 18, r[1], { size: 14, cw: 8.4, attrs: 'fill="#79c0ff"' })}`;
    if (r[0] === 'del' || r[0] === 'add') {
      const del = r[0] === 'del';
      const bg = del ? '#f85149' : '#2ea043';
      const ink = del ? '#ffa198' : '#7ee787';
      const num = del ? oldN++ : newN++;
      row = `<rect x="14" y="${y}" width="${W - 28}" height="${lh - 2}" rx="4" fill="${bg}" fill-opacity="${del ? 0.12 : 0.14}"/>
<rect x="14" y="${y}" width="3" height="${lh - 2}" fill="${bg}" fill-opacity=".9"/>
${mono(30, y + 18, del ? String(num) : ' ', { size: 12, cw: 7.2, attrs: `fill="${C.dim}"` })}${mono(60, y + 18, del ? ' ' : String(num), { size: 12, cw: 7.2, attrs: `fill="${C.dim}"` })}
${mono(92, y + 18, del ? '-' : '+', { size, cw, attrs: `fill="${ink}" font-weight="700"` })}`;
      if (del) row += mono(116, y + 18, r[1], { size, cw, attrs: `fill="${ink}" opacity=".85"` });
      else row += mono(116, y + 18, r[1], { size, cw, attrs: `fill="${accent[r[1]]}" font-weight="700"` }) + mono(116 + 9 * cw, y + 18, r[2], { size, cw, attrs: `fill="${ink}"` });
    }
    if (r[0] === 'stat') {
      row = `${mono(28, y + 20, '5 apps changed,', { size: 14, cw: 8.4, attrs: `fill="${C.text}"` })}${mono(28 + 16 * 8.4, y + 20, '5 insertions(+),', { size: 14, cw: 8.4, attrs: 'fill="#7ee787"' })}${mono(28 + 33 * 8.4, y + 20, '5 deletions(-)', { size: 14, cw: 8.4, attrs: 'fill="#ffa198"' })}
<rect class="cur" x="${f(28 + 48 * 8.4)}" y="${y + 7}" width="8" height="16" fill="${C.mint}"/>`;
    }
    out += `<g class="row" ${d}>${row}</g>`;
  });
  const style = `
.row{animation:row 18s cubic-bezier(.2,.8,.2,1) infinite both}
@keyframes row{0%{opacity:0;transform:translateX(-10px)}3%{opacity:1;transform:none}90%{opacity:1;transform:none}95%,100%{opacity:0}}
.cur{animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
`;
  const defs = `<clipPath id="frame"><rect width="${W}" height="${H}" rx="18"/></clipPath>`;
  const body = `<g clip-path="url(#frame)">
${windowChrome(W, H, 'git diff — your-x-account')}
${out}
</g>
${frameBorder(W, H)}`;
  return svgDoc(W, H, body, { title: 'Before and after: five chores of growing on X, replaced by Aurora, Snip, Sniff, Flock and Pyre', style, defs });
}

/* ------------------------------------------------------------------ */
/* FUSION                                                              */
/* ------------------------------------------------------------------ */

function fusion() {
  const W = 1000, H = 300;
  const ox = 790, oy = 150, r = 104, is = 54;
  let beams = '', icons = '';
  APPS.forEach((a, i) => {
    const ang = (-90 + i * 72) * (Math.PI / 180);
    const cx = ox + r * Math.cos(ang), cy = oy + r * Math.sin(ang);
    beams += `<line x1="${ox}" y1="${oy}" x2="${f(cx)}" y2="${f(cy)}" stroke="${a.accent}" stroke-width="2" class="beam" style="animation-delay:${f(i * 0.35)}s"/>`;
    icons += `<g class="counter" style="transform-origin:${f(cx)}px ${f(cy)}px"><circle cx="${f(cx)}" cy="${f(cy)}" r="${is / 2 + 6}" fill="#0b0d13" stroke="${a.accent}" stroke-opacity=".55"/>${icon(join(HERE, 'icons', `${a.key}.svg`), `fu${a.key}`, { x: cx - is / 2, y: cy - is / 2, size: is })}</g>`;
  });
  const style = `${TW}
.orbit{animation:spin 36s linear infinite;transform-origin:${ox}px ${oy}px}
.counter{animation:spin 36s linear infinite reverse}
@keyframes spin{to{transform:rotate(360deg)}}
.ring{animation:spin 60s linear infinite reverse;transform-origin:${ox}px ${oy}px}
.beam{animation:beam 1.75s ease-in-out infinite}
@keyframes beam{0%,100%{opacity:.08}50%{opacity:.7}}
.core{animation:core 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes core{0%,100%{transform:scale(1);opacity:.75}50%{transform:scale(1.15);opacity:1}}
.wave{animation:wave 3s ease-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes wave{from{transform:scale(.6);opacity:.7}to{transform:scale(2.6);opacity:0}}
.rise{animation:rise 1s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(12px)}}
.dot{animation:dot 1.4s ease-in-out infinite}
@keyframes dot{50%{opacity:.25}}
`;
  const stops = APPS.map((a, i) => `<stop offset="${f(i / APPS.length)}" stop-color="${a.accent}"/>`).join('') + `<stop offset="1" stop-color="${APPS[0].accent}"/>`;
  const defs = `<clipPath id="frame"><rect width="${W}" height="${H}" rx="20"/></clipPath>
<linearGradient id="fx" gradientUnits="userSpaceOnUse" x1="48" y1="0" x2="548" y2="0" spreadMethod="repeat">${stops}
  <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="500 0" dur="7s" repeatCount="indefinite"/></linearGradient>
<radialGradient id="coreG"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="${C.mint}"/><stop offset="1" stop-color="${C.mint}" stop-opacity="0"/></radialGradient>
<radialGradient id="halo" cx="${f(ox / W)}" cy=".5" r=".45"><stop offset="0" stop-color="${C.blue}" stop-opacity=".22"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0"/></radialGradient>`;
  const body = `<g clip-path="url(#frame)">
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<rect width="${W}" height="${H}" fill="url(#halo)"/>
${sky(W, H, 34, 33, [[30, 36, 610, 268]])}
<g class="rise" style="animation-delay:.1s">${mono(48, 62, '// THE BUNDLE', { size: 13, cw: 8.8, attrs: `fill="${C.mint}" letter-spacing="1"` })}</g>
<g class="rise" style="animation-delay:.2s"><text x="46" y="132" font-size="76" font-weight="900" class="sans" fill="url(#fx)" letter-spacing="3">FUSION</text></g>
<g class="rise" style="animation-delay:.35s"><text x="48" y="172" font-size="23" font-weight="700" class="sans" fill="#ffffff">Every Syfer app, Pro, one price.</text>
<text x="48" y="202" font-size="15.5" class="sans" fill="${C.muted}">Aurora, Snip, Sniff, Flock and Pyre, unlocked with one license key.</text></g>
<g class="rise" style="animation-delay:.5s"><rect x="48" y="226" width="${f(34 + 31 * 7.8)}" height="34" rx="17" fill="#FFC233" fill-opacity=".1" stroke="#FFC233" stroke-opacity=".45"/>
<circle class="dot" cx="66" cy="243" r="4" fill="#FFC233"/>${mono(80, 247.5, 'coming soon · follow for launch', { size: 13, cw: 7.8, attrs: 'fill="#FFE27A"' })}</g>
<circle cx="${ox}" cy="${oy}" r="${r}" fill="none" stroke="#ffffff" stroke-opacity=".1" stroke-dasharray="3 7" class="ring"/>
<circle cx="${ox}" cy="${oy}" r="${r * 0.55}" fill="none" stroke="#ffffff" stroke-opacity=".06"/>
<circle cx="${ox}" cy="${oy}" r="26" fill="none" stroke="${C.mint}" stroke-width="1.5" class="wave"/>
<circle cx="${ox}" cy="${oy}" r="26" fill="none" stroke="${C.mint}" stroke-width="1.5" class="wave" style="animation-delay:1.5s"/>
<g class="orbit">${beams}${icons}</g>
<circle cx="${ox}" cy="${oy}" r="34" fill="url(#coreG)" class="core"/>
${mono(ox - 15.6, oy + 5, '1KEY', { size: 13, cw: 7.8, attrs: 'fill="#06070b" font-weight="800"' })}
</g>
${frameBorder(W, H, 20)}`;
  return svgDoc(W, H, body, { title: 'Fusion: every Syfer app, Pro, one price. Coming soon.', style, defs });
}

/* ------------------------------------------------------------------ */
/* HOW IT WORKS (a CI pipeline)                                        */
/* ------------------------------------------------------------------ */

function steps() {
  const W = 1000, H = 250, T = 10;
  const nodes = [
    ['STEP 1', 'Install', ['Add the extension to Chrome.', 'It takes about a minute.']],
    ['STEP 2', 'Open x.com', ['Each app shows up right inside X.', 'No new tab, no X password.']],
    ['STEP 3', 'Grow', ['It replies, cleans, scores and', 'scans while you live your life.']],
  ];
  const nw = 282, nh = 128, ny = 70, gap = (W - 48 - nw * 3) / 2;
  let out = '';
  nodes.forEach(([k, title, desc], i) => {
    const x = 24 + i * (nw + gap);
    const run = [i * 1.6 + 0.4, i * 1.6 + 2.0];
    const ok = [run[1], T - 0.6];
    const pend = [[0, run[0]], [T - 0.6, T]];
    const sx = x + 26, sy = ny + 30;
    out += `<rect x="${f(x)}" y="${ny}" width="${nw}" height="${nh}" rx="14" fill="${C.panel}" stroke="#ffffff" stroke-opacity=".08"/>
<g opacity="0">${windows(pend, T)}<circle cx="${f(sx)}" cy="${sy}" r="9" fill="none" stroke="${C.dim}" stroke-width="2"/></g>
<g opacity="0">${windows([run], T)}<circle cx="${f(sx)}" cy="${sy}" r="9" fill="none" stroke="#d29922" stroke-opacity=".3" stroke-width="2"/><path d="M${f(sx)} ${sy - 9}a9 9 0 0 1 9 9" fill="none" stroke="#d29922" stroke-width="2.4" stroke-linecap="round" class="spin" style="transform-origin:${f(sx)}px ${sy}px"/></g>
<g opacity="0">${windows([ok], T)}<circle cx="${f(sx)}" cy="${sy}" r="10" fill="#2ea043"/><path d="M${f(sx - 4.5)} ${sy}l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
${mono(x + 46, ny + 26, k, { size: 11, cw: 7.4, attrs: `fill="${C.dim}" letter-spacing="1"` })}
<text x="${f(x + 46)}" y="${ny + 44}" font-size="19" font-weight="800" class="sans" fill="#ffffff">${esc(title)}</text>
${desc.map((l, j) => `<text x="${f(x + 26)}" y="${ny + 80 + j * 20}" font-size="14" class="sans" fill="${C.muted}">${esc(l)}</text>`).join('')}`;
    if (i < nodes.length - 1) {
      const x1 = x + nw, x2 = x + nw + gap, y = ny + nh / 2;
      out += `<line x1="${f(x1)}" y1="${y}" x2="${f(x2)}" y2="${y}" stroke="#ffffff" stroke-opacity=".12" stroke-width="2"/>
<line x1="${f(x1)}" y1="${y}" x2="${f(x2)}" y2="${y}" stroke="${C.mint}" stroke-width="2" stroke-dasharray="5 7" class="flow"/>
<circle cx="${f(x1)}" cy="${y}" r="4" fill="${C.mint}"/><circle cx="${f(x2)}" cy="${y}" r="4" fill="${C.mint}"/>`;
    }
  });
  const done = [3 * 1.6 + 0.4, T - 0.6];
  const style = `
.spin{animation:spin .9s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.flow{animation:flow 1s linear infinite}
@keyframes flow{to{stroke-dashoffset:-12}}
`;
  const defs = `<clipPath id="frame"><rect width="${W}" height="${H}" rx="18"/></clipPath>`;
  const body = `<g clip-path="url(#frame)">
${windowChrome(W, H, 'workflow: grow-on-x.yml')}
${out}
<g opacity="0">${windows([done], T)}${mono(W - 24 - 30 * 7.4, H - 18, '✓ all checks passed · 3 steps', { size: 12, cw: 7.4, attrs: 'fill="#7ee787"' })}</g>
${mono(24, H - 18, 'on: push · branch: your-x-account', { size: 12, cw: 7.4, attrs: `fill="${C.dim}"` })}
</g>
${frameBorder(W, H)}`;
  return svgDoc(W, H, body, { title: 'How it works: 1 install the extension, 2 open x.com, 3 grow', style, defs });
}

/* ------------------------------------------------------------------ */
/* LAUNCH CTA                                                          */
/* ------------------------------------------------------------------ */

const ROCKET = ['   /\\   ', '  /  \\  ', '  |()|  ', '  |  |  ', ' /|/\\|\\ '];
const FLAMES = [['   ||   ', '   \'\'   '], ['  ,||,  ', '   ::   '], ['   ||   ', '   ..   ']];

function launch() {
  const W = 1000, H = 230, T = 0.45;
  const size = 16, cw = 9.6, lh = 18;
  const rx = 820, ry = 70;
  const flames = FLAMES.map((fl, i) => `<g opacity="0">${windows([[i * 0.15, i * 0.15 + 0.15]], T)}${fl.map((l, j) => mono(rx, ry + (5 + j) * lh, l, { size, cw, attrs: `fill="${j ? '#FFC233' : '#FF6A26'}"` })).join('')}</g>`).join('');
  const style = `${TW}
.rocket{animation:bob 2.2s ease-in-out infinite alternate}
@keyframes bob{from{transform:translateY(4px)}to{transform:translateY(-8px)}}
.rise{animation:rise 1s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(12px)}}
.trail{animation:trail 1.2s linear infinite}
@keyframes trail{from{transform:translateY(0);opacity:.8}to{transform:translateY(60px);opacity:0}}
`;
  const defs = `<clipPath id="frame"><rect width="${W}" height="${H}" rx="20"/></clipPath>
<radialGradient id="glow" cx="50%" cy="100%" r="70%"><stop offset="0" stop-color="${C.mint}" stop-opacity=".18"/><stop offset="1" stop-color="${C.mint}" stop-opacity="0"/></radialGradient>
<filter id="phos" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2" result="b"/><feColorMatrix in="b" type="matrix" values="0 0 0 0 .5  0 0 0 0 .98  0 0 0 0 .85  0 0 0 .5 0" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  const trail = [0, 1, 2, 3].map((i) => `<circle cx="${rx + 4 * cw}" cy="${ry + 7 * lh}" r="${3 - i * 0.5}" fill="#FFC233" class="trail" style="animation-delay:${f(i * 0.3)}s"/>`).join('');
  const body = `<g clip-path="url(#frame)">
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<rect width="${W}" height="${H}" fill="url(#glow)"/>
${sky(W, H, 46, 45, [[40, 50, 620, 182]])}
<g class="rise" style="animation-delay:.1s">${mono(60, 70, '// CHROME WEB STORE', { size: 13, cw: 8.8, attrs: `fill="${C.mint}" letter-spacing="1"` })}</g>
<g class="rise" style="animation-delay:.2s"><text x="58" y="128" font-size="46" font-weight="800" class="sans" fill="#ffffff" letter-spacing="-1.2">Be first on launch day.</text></g>
<g class="rise" style="animation-delay:.35s"><text x="60" y="168" font-size="18" class="sans" fill="${C.muted}">Follow @0xSyfer and get every app the minute it ships.</text></g>
<g class="rocket" filter="url(#phos)">${ROCKET.map((l, j) => mono(rx, ry + j * lh, l, { size, cw, attrs: `fill="${C.text}"` })).join('')}${flames}</g>
${trail}
</g>
${frameBorder(W, H, 20)}`;
  return svgDoc(W, H, body, { title: 'Be first on launch day. Follow @0xSyfer.', style, defs });
}

write('pitch.svg', pitch());
write('diff.svg', diff());
write('fusion.svg', fusion());
write('steps.svg', steps());
write('launch.svg', launch());
write('btn-apps.svg', button({ label: 'Explore the 5 apps', kind: 'primary', title: 'Explore the 5 apps on syfer.fun' }));
write('btn-x.svg', button({ label: 'Follow the launch', kind: 'x', iconPath: X_PATH, iconBox: 24, title: 'Follow @0xSyfer on X for the launch' }));
write('btn-github.svg', button({ label: 'Read the source', kind: 'gh', iconPath: GH_PATH, iconBox: 16, title: 'Read the source on GitHub' }));
