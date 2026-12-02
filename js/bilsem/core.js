/**
 * BİLSEM çalışma alanı — ortak yardımcılar.
 * Tüm sorular burada, tohumlu (seeded) ve özgün olarak üretilir; hiçbir
 * yayınevi veya MEB sorusu kopyalanmaz. Bu dosya DOM kullanmaz; Node'da da çalışır.
 */

export const LEVELS = [
  { id: 'kolay', label: 'Kolay' },
  { id: 'orta', label: 'Orta' },
  { id: 'zor', label: 'Zor' },
  { id: 'uzman', label: 'Uzman' },
];
export const LEVEL_IDX = { kolay: 0, orta: 1, zor: 2, uzman: 3 };

export function rng(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
export const pick = (arr, r) => arr[Math.floor(r() * arr.length)];
export function shuffle(arr, r) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function sample(arr, n, r) { return shuffle(arr, r).slice(0, n); }

/** Tema değişkenleriyle çalışan renkler (SVG özniteliği olarak var() kullanılır). */
export const COLORS = ['e', 'a', 's', 'b'];
export const CV = {
  e: 'var(--bz-e)', a: 'var(--bz-a)', s: 'var(--bz-s)', b: 'var(--bz-b)',
  i: 'var(--ink)', m: 'var(--muted)', bg: 'var(--bg)', el: 'var(--bg-elev)', l: 'var(--line)',
  es: 'var(--emerald-soft)', as: 'var(--amber-soft)', ss: 'var(--slate-s)', bs: 'var(--berry-s)',
};

let _uid = 0;
export function uid(p = 'b') { _uid += 1; return p + _uid.toString(36); }

export const f1 = (n) => (Math.round(n * 10) / 10).toString();

export function svg(w, h, body, extra = '') {
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="bz-svg" aria-hidden="true" ${extra}>${body}</svg>`;
}

/** Temel şekil yolu (merkez cx,cy, yarıçap r). */
export function shapePath(shape, cx, cy, r) {
  const P = (pts) => `<polygon points="${pts.map(([x, y]) => f1(x) + ',' + f1(y)).join(' ')}"/>`;
  switch (shape) {
    case 'circle': return `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}"/>`;
    case 'square': return `<rect x="${f1(cx - r * 0.9)}" y="${f1(cy - r * 0.9)}" width="${f1(r * 1.8)}" height="${f1(r * 1.8)}" rx="2"/>`;
    case 'triangle': return P([[cx, cy - r], [cx + r * 0.95, cy + r * 0.75], [cx - r * 0.95, cy + r * 0.75]]);
    case 'diamond': return P([[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]]);
    case 'hex': return P([0, 1, 2, 3, 4, 5].map((i) => { const a = (Math.PI / 3) * i - Math.PI / 6; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }));
    case 'star': return P(Array.from({ length: 10 }, (_, i) => { const a = (Math.PI / 5) * i - Math.PI / 2; const rr = i % 2 ? r * 0.45 : r; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; }));
    case 'arrow': return P([[cx, cy - r], [cx + r * 0.8, cy - r * 0.1], [cx + r * 0.32, cy - r * 0.1], [cx + r * 0.32, cy + r], [cx - r * 0.32, cy + r], [cx - r * 0.32, cy - r * 0.1], [cx - r * 0.8, cy - r * 0.1]]);
    case 'half': return `<path d="M${f1(cx - r)},${f1(cy + r * 0.35)} A${f1(r)},${f1(r)} 0 0 1 ${f1(cx + r)},${f1(cy + r * 0.35)} Z"/>`;
    case 'flag': return P([[cx - r * 0.7, cy - r], [cx + r * 0.8, cy - r * 0.55], [cx - r * 0.3, cy - r * 0.1], [cx - r * 0.3, cy + r], [cx - r * 0.7, cy + r]]);
    case 'cross': return P([[cx - r * 0.33, cy - r], [cx + r * 0.33, cy - r], [cx + r * 0.33, cy - r * 0.33], [cx + r, cy - r * 0.33], [cx + r, cy + r * 0.33], [cx + r * 0.33, cy + r * 0.33], [cx + r * 0.33, cy + r], [cx - r * 0.33, cy + r], [cx - r * 0.33, cy + r * 0.33], [cx - r, cy + r * 0.33], [cx - r, cy - r * 0.33], [cx - r * 0.33, cy - r * 0.33]]);
    default: return `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}"/>`;
  }
}

/**
 * Bir hücre şekli: { shape, color, fill: empty|solid|hatch|dots, count 1..4, rot, inner, dots }
 */
export function glyph(cell, size = 64) {
  const color = CV[cell.color] || CV.i;
  const cx = size / 2, cy = size / 2, r = size * 0.3;
  const sw = Math.max(1.8, size * 0.04);
  let fill = 'none', defs = '';
  if (cell.fill === 'solid') fill = color;
  else if (cell.fill === 'hatch') {
    const id = uid('h');
    defs = `<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="${color}" stroke-width="2.4"/></pattern>`;
    fill = `url(#${id})`;
  } else if (cell.fill === 'dots') {
    const id = uid('d');
    defs = `<pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.3" fill="${color}"/></pattern>`;
    fill = `url(#${id})`;
  }
  const n = cell.count || 1;
  const pos = {
    1: [[cx, cy]],
    2: [[cx - r * 0.75, cy], [cx + r * 0.75, cy]],
    3: [[cx, cy - r * 0.72], [cx - r * 0.8, cy + r * 0.62], [cx + r * 0.8, cy + r * 0.62]],
    4: [[cx - r * 0.72, cy - r * 0.72], [cx + r * 0.72, cy - r * 0.72], [cx - r * 0.72, cy + r * 0.72], [cx + r * 0.72, cy + r * 0.72]],
  }[n] || [[cx, cy]];
  const rr = n === 1 ? r : r * (n >= 3 ? 0.5 : 0.6);
  const rot = cell.rot || 0;
  const body = pos.map(([x, y]) => `<g transform="rotate(${rot} ${f1(x)} ${f1(y)})">${shapePath(cell.shape, x, y, rr)}</g>`).join('');
  let inner = '';
  if (cell.inner) inner = `<g fill="${CV.el}" stroke="${color}" stroke-width="${f1(sw * 0.8)}">${shapePath(cell.inner, cx, cy, r * 0.42)}</g>`;
  let dots = '';
  if (cell.dots) {
    dots = Array.from({ length: cell.dots }, (_, i) => {
      const a = (Math.PI * 2 * i) / cell.dots - Math.PI / 2;
      return `<circle cx="${f1(cx + Math.cos(a) * size * 0.42)}" cy="${f1(cy + Math.sin(a) * size * 0.42)}" r="${f1(Math.max(1.8, size * 0.035))}" fill="${color}"/>`;
    }).join('');
  }
  return svg(size, size, `<defs>${defs}</defs><g fill="${fill}" stroke="${color}" stroke-width="${f1(sw)}" stroke-linejoin="round">${body}</g>${inner}${dots}`);
}

export function cellKey(c) {
  return [c.shape, c.color, c.fill || 'empty', c.count || 1, ((c.rot || 0) % 360 + 360) % 360, c.inner || '-', c.dots || 0].join('|');
}

/** Hücre ızgarası çizimi: grid[r][c] = değer; drawCell(v, x, y, s) svg döndürür. */
export function gridSVG(grid, s, drawCell, { pad = 4, frame = true, bg = CV.bg } = {}) {
  const rows = grid.length, cols = grid[0].length;
  const w = cols * s + pad * 2, h = rows * s + pad * 2;
  let out = frame ? `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="6" fill="${bg}" stroke="${CV.l}" stroke-width="1.5"/>` : '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = pad + c * s, y = pad + r * s;
      out += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="none" stroke="${CV.l}" stroke-width="1"/>`;
      out += drawCell(grid[r][c], x, y, s, r, c) || '';
    }
  }
  return svg(w, h, out);
}

export function numOptions(answer, r, { spread = 3, min = 0, extra = [] } = {}) {
  const set = new Set([answer]);
  const out = [answer];
  for (const e of extra) {
    if (Number.isInteger(e) && e >= min && !set.has(e) && out.length < 4) { set.add(e); out.push(e); }
  }
  let guard = 0;
  while (out.length < 4 && guard++ < 200) {
    const d = int(r, 1, spread) * (r() < 0.5 ? -1 : 1);
    const v = answer + d;
    if (v >= min && !set.has(v)) { set.add(v); out.push(v); }
  }
  let k = 1;
  while (out.length < 4) { const v = answer + spread + k++; if (!set.has(v)) { set.add(v); out.push(v); } }
  return out;
}

/** Seçenekleri karıştır, doğru cevabın yeni indeksini döndür. */
export function finalize(item, candidates, r) {
  // candidates[0] doğru cevap
  const order = shuffle(candidates.map((_, i) => i), r);
  item.options = order.map((i) => candidates[i]);
  item.answer = order.indexOf(0);
  return item;
}

export function textOpt(t) {
  return { key: 't:' + t, html: `<span class="bz-word">${escapeHtml(t)}</span>` };
}
export function numOpt(n) {
  return { key: 'n:' + n, html: `<span class="bz-num">${n}</span>` };
}
export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
