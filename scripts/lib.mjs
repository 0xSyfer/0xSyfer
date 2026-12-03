// Shared helpers for the profile SVGs. No dependencies: plain Node 20+.
import { readFileSync } from 'node:fs';

export const MONO = `ui-monospace,SFMono-Regular,'SF Mono',Menlo,Monaco,Consolas,'Liberation Mono','Courier New',monospace`;
export const SANS = `-apple-system,BlinkMacSystemFont,'Segoe UI','Helvetica Neue',Helvetica,Arial,sans-serif`;

export const C = {
  bg: '#06070b',
  panel: '#0b0d13',
  panel2: '#10131b',
  line: '#1b1f2b',
  text: '#e8ecf3',
  muted: '#8a93a6',
  dim: '#4a5163',
  mint: '#7FFBD9',
  green: '#3DF5B5',
  blue: '#7AA8FF',
  violet: '#D98BFF',
  pink: '#FF6FB5',
};

export const SITE = 'https://syfer.fun';

// Copy comes from the syfer.fun sales pages (syfer-pay/catalog.json). Keep them in sync.
export const APPS = [
  { key: 'aurora', repo: 'Aurora', accent: '#7AA8FF', accent2: '#D98BFF', manifest: 'manifest.json', tag: 'X agent',
    tagline: 'Your X agent that replies like you.',
    bullets: ['Replies in your own voice, never "Great insight!"', 'Likes, follows and reposts on autopilot', 'Your own AI key: about $0.40 per 1,000 replies'] },
  { key: 'snip', repo: 'Snip', accent: '#FF3347', accent2: '#FF7A7F', manifest: 'manifest.json', tag: 'unfollow cleaner',
    tagline: 'Unfollow the dead weight. Remove the fakes.',
    bullets: ['Non-followers, ghosts and eggs in one scan', 'Fake followers removed, with the proof', 'See who unfollowed you'] },
  { key: 'sniff', repo: 'Sniff', accent: '#9B7CFF', accent2: '#D9A066', manifest: 'manifest.json', tag: 'truth score',
    tagline: 'A truth score on every X account.',
    bullets: ['A 1 to 100 score on every profile picture', 'Real audience vs fake followers', 'Fair price per post: book or don\'t'] },
  { key: 'flock', repo: 'Flock', accent: '#FFC233', accent2: '#FFE27A', manifest: 'manifest.json', tag: 'cult radar',
    tagline: 'Spot crypto cults before they trend.',
    bullets: ['Live radar of the tickers X talks about', '$ pills next to every name', 'Alerts when a cult starts forming'] },
  { key: 'pyre', repo: 'Pyre', accent: '#FF6A26', accent2: '#FFC94A', manifest: 'extension/manifest.json', tag: 'reply cleanup',
    tagline: 'Burn the replies killing your reach.',
    bullets: ['Drop your X archive, get the diagnosis', 'A model trained on your replies finds the noise', 'Deletes it for you, by hand or on autopilot'] },
];

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const f = (n) => String(Math.round(n * 100) / 100);

// Small deterministic PRNG so every build draws the same stars.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Monospace text where every character sits on an exact grid column,
// whatever font the viewer has: each glyph gets its own x. Spaces are skipped.
export function mono(x, y, s, { size = 16, cw = size * 0.6, attrs = '' } = {}) {
  const xs = [];
  let out = '';
  [...s].forEach((ch, i) => {
    if (ch === ' ') return;
    xs.push(f(x + i * cw));
    out += ch;
  });
  if (!out) return '';
  const fill = /\bfill=/.test(attrs) ? '' : ` fill="${C.text}"`;
  return `<text x="${xs.join(' ')}" y="${f(y)}" font-size="${size}"${fill}${attrs ? ' ' + attrs : ''}>${esc(out)}</text>`;
}

// A block of ASCII art lines.
export function art(x, y, lines, { size = 16, cw = size * 0.6, lh = size * 1.2, attrs = '' } = {}) {
  return lines.map((l, i) => mono(x, y + i * lh, l, { size, cw, attrs })).join('');
}

// SMIL helper: show an element only during the given [start, end) windows of a loop of T seconds.
export function windows(intervals, T, attr = 'opacity') {
  const ev = [];
  for (const [a, b] of intervals) {
    ev.push([Math.max(0, a), 1]);
    ev.push([Math.min(T, b), 0]);
  }
  ev.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const pts = [];
  for (const [t, v] of ev) {
    if (pts.length && Math.abs(pts[pts.length - 1][0] - t) < 1e-6) pts[pts.length - 1][1] = v;
    else pts.push([t, v]);
  }
  if (!pts.length || pts[0][0] > 0) pts.unshift([0, 0]);
  const merged = pts.filter((p, i) => i === 0 || p[1] !== pts[i - 1][1]);
  const kt = merged.map((p) => (p[0] / T).toFixed(5)).join(';');
  const vals = merged.map((p) => (attr === 'visibility' ? (p[1] ? 'visible' : 'hidden') : p[1])).join(';');
  return `<animate attributeName="${attr}" calcMode="discrete" dur="${T}s" repeatCount="indefinite" keyTimes="${kt}" values="${vals}"/>`;
}

// Load an app icon and make its ids unique inside a bigger SVG.
export function icon(path, prefix, { x, y, size }) {
  let s = readFileSync(path, 'utf8');
  const vb = s.match(/viewBox="([^"]+)"/)[1];
  s = s.replace(/<\?xml[^>]*>/, '').replace(/<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  s = s.replace(/id="([^"]+)"/g, `id="${prefix}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`).replace(/href="#([^"]+)"/g, `href="#${prefix}$1"`);
  return `<svg x="${f(x)}" y="${f(y)}" width="${f(size)}" height="${f(size)}" viewBox="${vb}">${s.trim()}</svg>`;
}

export function svgDoc(w, h, body, { title = '', style = '', defs = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
text{font-family:${MONO}}
.sans{font-family:${SANS}}
${style}
</style>
<defs>${defs}</defs>
${body}
</svg>
`;
}

// Rounded frame with a mac-style title bar, used by every terminal card.
export function windowChrome(w, h, title, { r = 18, bar = 38 } = {}) {
  return `<rect width="${w}" height="${h}" rx="${r}" fill="${C.bg}"/>
<rect width="${w}" height="${bar}" fill="#0c0e14"/>
<line x1="0" y1="${bar}" x2="${w}" y2="${bar}" stroke="${C.line}"/>
<circle cx="22" cy="${bar / 2}" r="6" fill="#ff5f57"/><circle cx="42" cy="${bar / 2}" r="6" fill="#febc2e"/><circle cx="62" cy="${bar / 2}" r="6" fill="#28c840"/>
${mono(w / 2 - (title.length * 7.8) / 2, bar / 2 + 4.5, title, { size: 13, attrs: `fill="${C.muted}"` })}`;
}

export function frameBorder(w, h, r = 18) {
  return `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${r}" fill="none" stroke="#ffffff" stroke-opacity=".09"/>`;
}
