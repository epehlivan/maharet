
import { addSession, getActiveStudent } from './store.js';

export const GAMES = [
  {
    id: 'matris',
    title: 'Görsel Matris',
    kicker: 'Örüntü tamamlama',
    blurb: 'Eksik parçayı bularak şekil, renk, doluluk ve dönüş kurallarını çöz.',
    area: 'Görsel-uzamsal',
  },
  {
    id: 'hafiza',
    title: 'Hafıza Dizisi',
    kicker: 'Görsel bellek',
    blurb: 'Yanan kiremitleri izle, aynı sırayla geri dokun. Dizi her tur biraz uzar.',
    area: 'Görsel bellek',
  },
  {
    id: 'dikkat',
    title: 'Dikkat & Fark',
    kicker: 'Fark bulma',
    blurb: 'Aynı görünen armaların içinde kılık değiştirmiş olanı sakin sakin bul.',
    area: 'Dikkat',
  },
  {
    id: 'mantik',
    title: 'Mantık & Şifre',
    kicker: 'Görsel analoji',
    blurb: 'A → B ise C → ? ilişkilerini ve simge-sayı şifrelerini çöz.',
    area: 'Mantık',
  },
];

export const DIFFS = [
  { id: 'kolay', label: 'Kolay' },
  { id: 'orta', label: 'Orta' },
  { id: 'zor', label: 'Zor' },
];

function readToken(name, fallback) {
  if (typeof document === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function PALETTE_MAP() {
  return {
    rust: readToken('--emerald', '#0e5f45'),
    sage: readToken('--slate', '#3d5a73'),
    ochre: readToken('--amber', '#b07a1a'),
    slate: readToken('--ink-soft', '#3f3a34'),
    berry: readToken('--berry', '#8e4456'),
    ink: readToken('--ink', '#1c1917'),
  };
}
const PALETTE = new Proxy({}, {
  get(_t, key) { return PALETTE_MAP()[key]; },
});
const SHAPES = ['circle', 'square', 'triangle', 'diamond'];
const COLORS = ['rust', 'sage', 'ochre', 'slate'];
const FILLS = ['empty', 'solid', 'hatch'];
const ROTS = [0, 90, 180, 270];

let _pid = 0;
function pid(prefix = 'p') {
  _pid += 1;
  return `${prefix}${_pid}`;
}

function rngFn(seed) {
  let s = (seed >>> 0) || Math.floor(Math.random() * 0xffffffff);
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}
function pick(arr, r) {
  return arr[Math.floor(r() * arr.length)];
}
function shuffle(arr, r) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function eqCell(a, b) {
  if (!a || !b) return false;
  return a.shape === b.shape && a.color === b.color && a.fill === b.fill && (a.rotation || 0) === (b.rotation || 0) && (a.count || 1) === (b.count || 1);
}
function keyCell(c) {
  return [c.shape, c.color, c.fill, c.rotation || 0, c.count || 1].join('|');
}

function shapeEl(shape, cx, cy, r) {
  if (shape === 'circle') return `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;
  if (shape === 'square') return `<rect x="${(cx - r).toFixed(1)}" y="${(cy - r).toFixed(1)}" width="${(r * 2).toFixed(1)}" height="${(r * 2).toFixed(1)}" rx="2.5"/>`;
  if (shape === 'triangle') {
    const h = r * Math.sqrt(3);
    const pts = [`${cx},${(cy - (2 / 3) * h).toFixed(1)}`, `${(cx + r).toFixed(1)},${(cy + (1 / 3) * h).toFixed(1)}`, `${(cx - r).toFixed(1)},${(cy + (1 / 3) * h).toFixed(1)}`];
    return `<polygon points="${pts.join(' ')}"/>`;
  }
  if (shape === 'diamond') {
    const pts = [`${cx},${(cy - r).toFixed(1)}`, `${(cx + r).toFixed(1)},${cy}`, `${cx},${(cy + r).toFixed(1)}`, `${(cx - r).toFixed(1)},${cy}`];
    return `<polygon points="${pts.join(' ')}"/>`;
  }
  if (shape === 'hex') {
    const pts = [0, 1, 2, 3, 4, 5].map((i) => {
      const a = (Math.PI / 180) * (60 * i - 30);
      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    });
    return `<polygon points="${pts.join(' ')}"/>`;
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;
}

export function glyphSVG(cell, size = 72) {
  const color = PALETTE[cell.color] || PALETTE.ink;
  const id = pid('g');
  const hatch = pid('h');
  const dots = pid('d');
  const count = cell.count || 1;
  const rot = cell.rotation || 0;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.28;
  let fill = 'none';
  let stroke = color;
  let sw = Math.max(2, size * 0.045);
  let defs = '';
  if (cell.fill === 'solid') fill = color;
  else if (cell.fill === 'hatch') {
    fill = `url(#${hatch})`;
    defs += `<pattern id="${hatch}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="none"/><line x1="0" y1="0" x2="0" y2="6" stroke="${color}" stroke-width="2"/></pattern>`;
  } else if (cell.fill === 'dots') {
    fill = `url(#${dots})`;
    defs += `<pattern id="${dots}" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.15" fill="${color}"/></pattern>`;
  }
  const positions = {
    1: [[cx, cy]],
    2: [[cx - r * 0.7, cy], [cx + r * 0.7, cy]],
    3: [[cx, cy - r * 0.75], [cx - r * 0.8, cy + r * 0.6], [cx + r * 0.8, cy + r * 0.6]],
    4: [[cx - r * 0.7, cy - r * 0.7], [cx + r * 0.7, cy - r * 0.7], [cx - r * 0.7, cy + r * 0.7], [cx + r * 0.7, cy + r * 0.7]],
  };
  const rr = count === 1 ? r : r * (count >= 4 ? 0.48 : 0.55);
  const shapes = (positions[count] || positions[1])
    .map(([x, y]) => shapeEl(cell.shape, x, y, rr))
    .join('');
  const extraDots = (cell.dots || 0)
    ? Array.from({ length: cell.dots }, (_, i) => {
        const a = (Math.PI * 2 * i) / Math.max(cell.dots, 1) - Math.PI / 2;
        const dx = cx + Math.cos(a) * (size * 0.38);
        const dy = cy + Math.sin(a) * (size * 0.38);
        return `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="${Math.max(2, size * 0.04)}" fill="${color}"/>`;
      }).join('')
    : '';
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><defs>${defs}</defs><g id="${id}" transform="rotate(${rot} ${cx} ${cy})" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round">${shapes}</g>${extraDots}</svg>`;
}

function mutate(cell, r, fields) {
  const next = { ...cell };
  const f = pick(fields, r);
  if (f === 'shape') next.shape = pick(SHAPES.filter((s) => s !== cell.shape), r);
  if (f === 'color') next.color = pick(COLORS.filter((s) => s !== cell.color), r);
  if (f === 'fill') next.fill = pick(FILLS.filter((s) => s !== cell.fill), r);
  if (f === 'rotation') next.rotation = pick(ROTS.filter((s) => s !== (cell.rotation || 0)), r);
  if (f === 'count') {
    const opts = [1, 2, 3, 4].filter((n) => n !== (cell.count || 1));
    next.count = pick(opts, r);
  }
  if (f === 'dots') next.dots = ((cell.dots || 0) + 1) % 4 || 1;
  return next;
}

function makeChoices(answer, r, fields = ['shape', 'color', 'fill', 'rotation', 'count']) {
  const choices = [answer];
  const seen = new Set([keyCell(answer)]);
  let guard = 0;
  while (choices.length < 4 && guard++ < 40) {
    const d = mutate(answer, r, fields);
    const k = keyCell(d);
    if (!seen.has(k)) {
      seen.add(k);
      choices.push(d);
    }
  }
  while (choices.length < 4) {
    const d = {
      shape: pick(SHAPES, r),
      color: pick(COLORS, r),
      fill: pick(FILLS, r),
      rotation: pick(ROTS, r),
      count: pick([1, 2, 3], r),
    };
    const k = keyCell(d);
    if (!seen.has(k)) {
      seen.add(k);
      choices.push(d);
    }
  }
  return shuffle(choices, r);
}

/* ---------- Matris ---------- */
function makeMatrix(diff, r) {
  const size = diff === 'kolay' ? 2 : 3;
  let cells, answer, hint, prompt;
  if (size === 2) {
    const kind = pick(['shape-color', 'rotate', 'fill', 'count', 'color-shift'], r);
    const a = {
      shape: pick(SHAPES, r),
      color: pick(COLORS, r),
      fill: pick(FILLS, r),
      rotation: pick(ROTS, r),
      count: 1,
    };
    if (kind === 'shape-color') {
      const s2 = pick(SHAPES.filter((s) => s !== a.shape), r);
      const c2 = pick(COLORS.filter((c) => c !== a.color), r);
      const A = { ...a };
      const B = { ...a, color: c2 };
      const C = { ...a, shape: s2 };
      const D = { ...a, shape: s2, color: c2 };
      cells = [A, B, C, D];
      hint = 'Satırda renk, sütunda şekil değişiyor. Aynı kuralı eksik kareye uygula.';
    } else if (kind === 'rotate') {
      const step = pick([90, 180], r);
      const A = { ...a, rotation: 0 };
      const B = { ...a, rotation: step };
      const C = { ...a, rotation: (step) % 360 };
      const D = { ...a, rotation: (step * 2) % 360 };
      // Better: A→B +step, C starts at 180 or 90
      const startC = pick([90, 180], r);
      cells = [
        { ...a, rotation: 0 },
        { ...a, rotation: step },
        { ...a, rotation: startC },
        { ...a, rotation: (startC + step) % 360 },
      ];
      hint = 'Her adımda şekil aynı yönde dönüyor. Eksik kare de aynı açıyla dönmeli.';
    } else if (kind === 'fill') {
      const order = shuffle(['empty', 'solid'], r);
      // two fills only for 2x2: left empty right solid in both rows, or progress down
      const f2 = order[0] === 'empty' ? 'solid' : 'empty';
      cells = [
        { ...a, fill: order[0] },
        { ...a, fill: f2 },
        { ...a, fill: order[0] },
        { ...a, fill: f2 },
      ];
      if (r() > 0.5) {
        cells = [
          { ...a, fill: 'empty' },
          { ...a, fill: 'hatch' },
          { ...a, fill: 'hatch' },
          { ...a, fill: 'solid' },
        ];
        hint = 'Boştan taralıya, taralıdan doluya doğru bir doluluk yolu var.';
      } else {
        hint = 'Satırlarda doluluk değişiyor; alt satır üst satırın aynı kuralını izliyor.';
      }
    } else if (kind === 'count') {
      cells = [
        { ...a, count: 1 },
        { ...a, count: 2 },
        { ...a, count: 2 },
        { ...a, count: 3 },
      ];
      hint = 'Satırda ve sütunda şekil sayısı birer artıyor.';
    } else {
      const c2 = pick(COLORS.filter((c) => c !== a.color), r);
      cells = [
        { ...a },
        { ...a, color: c2 },
        { ...a, color: c2 },
        { ...a },
      ];
      hint = 'Renkler çapraz olarak yer değiştiriyor.';
    }
    answer = cells[3];
    prompt = 'Eksik kare hangisi?';
  } else {
    const kind = diff === 'zor' ? pick(['grid', 'rotate-row', 'count-grid', 'combo'], r) : pick(['grid', 'fill-row', 'count-grid'], r);
    const shapes = shuffle(SHAPES, r).slice(0, 3);
    const colors = shuffle(COLORS, r).slice(0, 3);
    const fills = shuffle(FILLS, r);
    cells = [];
    if (kind === 'grid') {
      for (let y = 0; y < 3; y++) {
        for (let x = 0; x < 3; x++) {
          cells.push({
            shape: shapes[x],
            color: colors[y],
            fill: 'empty',
            rotation: 0,
            count: 1,
          });
        }
      }
      hint = 'Her sütunda şekil sabit, her satırda renk sabit. Eksik kare bu iki kuralın kesişimi.';
    } else if (kind === 'fill-row') {
      for (let y = 0; y < 3; y++) {
        for (let x = 0; x < 3; x++) {
          cells.push({
            shape: shapes[y],
            color: colors[0],
            fill: fills[x],
            rotation: 0,
            count: 1,
          });
        }
      }
      hint = 'Satır boyunca doluluk sırası aynı; şekil satırdan satıra değişiyor.';
    } else if (kind === 'rotate-row') {
      const sh = pick(SHAPES, r);
      const col = pick(COLORS, r);
      for (let y = 0; y < 3; y++) {
        for (let x = 0; x < 3; x++) {
          cells.push({
            shape: sh,
            color: colors[y],
            fill: 'empty',
            rotation: (x * 90) % 360,
            count: 1,
          });
        }
      }
      hint = 'Satırda şekil her adımda 90 derece dönüyor; satırlar arasında yalnızca renk değişiyor.';
    } else if (kind === 'count-grid') {
      for (let y = 0; y < 3; y++) {
        for (let x = 0; x < 3; x++) {
          cells.push({
            shape: shapes[0],
            color: colors[y],
            fill: 'solid',
            rotation: 0,
            count: x + 1,
          });
        }
      }
      hint = 'Sütunlar boyunca sayı 1, 2, 3 diye artıyor; her satırın rengi farklı.';
    } else {
      // combo: shape by column, color by row, fill by (x+y)%3
      for (let y = 0; y < 3; y++) {
        for (let x = 0; x < 3; x++) {
          cells.push({
            shape: shapes[x],
            color: colors[y],
            fill: fills[(x + y) % 3],
            rotation: 0,
            count: 1,
          });
        }
      }
      hint = 'Şekil sütuna, renk satıra, doluluk ise çapraz ilerlemeye bağlı. Üç kuralı birden kullan.';
    }
    answer = cells[8];
    prompt = 'Sağ alttaki eksik kare hangisi?';
  }
  const visible = cells.slice(0, cells.length - 1);
  const choices = makeChoices(answer, r, ['shape', 'color', 'fill', 'rotation', 'count']);
  // ensure unique
  const matches = choices.filter((c) => eqCell(c, answer));
  if (matches.length !== 1) {
    return makeMatrix(diff, r);
  }
  return {
    type: 'matris',
    size,
    cells: visible,
    answer,
    choices,
    hint,
    prompt,
  };
}

/* ---------- Dikkat ---------- */
function makeOdd(diff, r) {
  const n = diff === 'kolay' ? 3 : diff === 'orta' ? 4 : 5;
  const base = {
    shape: pick(SHAPES, r),
    color: pick(COLORS, r),
    fill: pick(diff === 'zor' ? ['empty', 'hatch'] : FILLS, r),
    rotation: pick([0, 90], r),
    count: 1,
    dots: diff === 'kolay' ? pick([0, 1, 2], r) : pick([1, 2, 3], r),
  };
  const kinds = diff === 'kolay'
    ? ['rotation', 'fill', 'dots']
    : diff === 'orta'
      ? ['rotation', 'dots', 'fill']
      : ['rotation', 'dots'];
  const kind = pick(kinds, r);
  const odd = { ...base };
  let hint = '';
  if (kind === 'rotation') {
    // Kare, daire ve baklava 90° dönünce aynı görünür; üçgen kullanılır.
    base.shape = 'triangle';
    odd.shape = 'triangle';
    odd.rotation = (base.rotation + 90) % 360;
    hint = 'Hepsi aynı duruyor gibi; biri hafifçe dönmüş olabilir.';
  } else if (kind === 'fill') {
    odd.fill = pick(FILLS.filter((f) => f !== base.fill), r);
    hint = 'Doluluk farkına bak: biri daha dolu ya da daha boş.';
  } else {
    const delta = pick([-1, 1], r);
    odd.dots = Math.max(0, Math.min(4, (base.dots || 0) + delta));
    if (odd.dots === base.dots) odd.dots = (base.dots + 1) % 4;
    hint = 'Kenardaki küçük noktaların sayısını say.';
  }
  const total = n * n;
  const oddIndex = Math.floor(r() * total);
  const items = Array.from({ length: total }, (_, i) => (i === oddIndex ? odd : { ...base }));
  return {
    type: 'dikkat',
    n,
    items,
    oddIndex,
    hint,
    prompt: 'Hangisi diğerlerinden farklı?',
  };
}

/* ---------- Mantık ---------- */
function makeAnalogy(diff, r) {
  const a = {
    shape: pick(SHAPES, r),
    color: pick(COLORS, r),
    fill: pick(FILLS, r),
    rotation: pick([0, 90], r),
    count: pick(diff === 'zor' ? [1, 2] : [1], r),
  };
  const kind = diff === 'kolay'
    ? pick(['color', 'shape', 'fill', 'rotate'], r)
    : pick(['color', 'shape', 'fill', 'rotate', 'count', 'combo'], r);
  const apply = (cell, k) => {
    const n = { ...cell };
    if (k === 'color' || k === 'combo') n.color = COLORS[(COLORS.indexOf(cell.color) + 1) % COLORS.length];
    if (k === 'shape') n.shape = SHAPES[(SHAPES.indexOf(cell.shape) + 1) % SHAPES.length];
    if (k === 'fill') n.fill = FILLS[(FILLS.indexOf(cell.fill) + 1) % FILLS.length];
    if (k === 'rotate' || k === 'combo') n.rotation = ((cell.rotation || 0) + 90) % 360;
    if (k === 'count') n.count = (cell.count || 1) + 1;
    return n;
  };
  const hints = {
    color: 'A’dan B’ye giderken yalnızca renk değişiyor. Aynı renk adımını C’ye uygula.',
    shape: 'Şekil bir sonraki forma geçiyor; renk ve doluluk aynı kalıyor.',
    fill: 'Doluluk bir kademe ilerliyor (boş → taralı → dolu).',
    rotate: 'Şekil her adımda 90 derece dönüyor.',
    count: 'Şekil sayısı bir artıyor.',
    combo: 'Hem renk bir adım ilerliyor hem de şekil 90 derece dönüyor.',
  };
  const b = apply(a, kind);
  // C should not be identical to A
  let c = {
    shape: pick(SHAPES, r),
    color: pick(COLORS, r),
    fill: a.fill,
    rotation: a.rotation,
    count: a.count,
  };
  if (eqCell(c, a)) c.shape = pick(SHAPES.filter((s) => s !== a.shape), r);
  const d = apply(c, kind);
  const choices = makeChoices(d, r);
  if (choices.filter((x) => eqCell(x, d)).length !== 1) return makeAnalogy(diff, r);
  return {
    type: 'analoji',
    a, b, c, answer: d, choices,
    hint: hints[kind],
    prompt: 'A → B ise C → ?',
  };
}


function uniqueChoices(answer, extras, r) {
  const bag = [answer, ...extras].filter((n) => Number.isFinite(n) && n > 0);
  const out = [];
  const seen = new Set();
  for (const n of shuffle(bag, r)) {
    if (!seen.has(n)) { seen.add(n); out.push(n); }
    if (out.length === 4) break;
  }
  let k = 1;
  while (out.length < 4) {
    const n = answer + k;
    k = k > 0 ? -k : -k + 1;
    if (n > 0 && !seen.has(n)) { seen.add(n); out.push(n); }
  }
  if (!out.includes(answer)) out[0] = answer;
  return shuffle(out, r);
}

function makeCipher(diff, r) {
  const symbols = [
    { shape: 'triangle', color: 'rust', fill: 'solid' },
    { shape: 'circle', color: 'sage', fill: 'solid' },
    { shape: 'square', color: 'slate', fill: 'empty' },
    { shape: 'diamond', color: 'ochre', fill: 'hatch' },
  ];
  const used = shuffle(symbols, r).slice(0, diff === 'zor' ? 3 : 2);
  const values = {};
  const taken = new Set();
  for (const s of used) {
    let v;
    do { v = 1 + Math.floor(r() * (diff === 'kolay' ? 4 : 5)); } while (taken.has(v));
    taken.add(v);
    values[keyCell(s)] = v;
  }
  let question, answer, hint, expr;
  if (diff === 'kolay' || used.length === 2) {
    const [p, q] = used;
    const vp = values[keyCell(p)];
    const vq = values[keyCell(q)];
    // p + p + q
    answer = vp + vp + vq;
    expr = 'iki birinci + bir ikinci';
    question = { parts: [p, p, q], op: '+' };
    hint = `Her simgenin bir sayısı var. Toplayarak ilerle: aynı simge tekrar ederse sayısı da tekrar eklenir.`;
    const mapLine = used.map((s) => ({ cell: s, value: values[keyCell(s)] }));
    const choices = uniqueChoices(answer, [answer + 1, answer - 1, vp + vq, vp * 2, answer + vq, vp + vq + 2], r);
    return {
      type: 'sifre',
      map: mapLine,
      question,
      answer,
      choices,
      hint,
      prompt: 'Bu dizinin toplamı kaçtır?',
    };
  }
  const [p, q, s] = used;
  const vp = values[keyCell(p)];
  const vq = values[keyCell(q)];
  const vs = values[keyCell(s)];
  answer = vp + vq + vs;
  const mapLine = used.map((c) => ({ cell: c, value: values[keyCell(c)] }));
  const choices = uniqueChoices(answer, [vp + vq, vq + vs, vp + vs, answer + 1, answer - 2, vp + vq + vs + 1], r);
  return {
    type: 'sifre',
    map: mapLine,
    question: { parts: [p, q, s], op: '+' },
    answer,
    choices,
    hint: 'Üç simgenin değerlerini toplayın. Her simge kendi sayısını taşır.',
    prompt: 'Bu üçlü toplam kaç eder?',
  };
}

function makeSeries(diff, r) {
  const kind = pick(['rotate', 'count', 'color'], r);
  const base = {
    shape: pick(['triangle', 'square', 'diamond'], r),
    color: pick(COLORS, r),
    fill: pick(['empty', 'solid'], r),
    rotation: 0,
    count: 1,
  };
  let seq = [];
  let hint = '';
  if (kind === 'rotate') {
    seq = [0, 90, 180, 270].map((rot) => ({ ...base, rotation: rot }));
    hint = 'Şekil her adımda 90 derece dönüyor. Sıradaki yön nedir?';
  } else if (kind === 'count') {
    seq = [1, 2, 3, 4].map((n) => ({ ...base, count: n }));
    hint = 'Şekil sayısı her adımda bir artıyor.';
  } else {
    const cols = shuffle(COLORS, r).slice(0, 4);
    // cycle first 3 then 4th continues
    const cycle = [cols[0], cols[1], cols[2], cols[0]];
    if (diff !== 'kolay') cycle[3] = cols[0]; // still cycle? better: 4-color sequence where 4th is next in a 3-cycle so answer is cols[0] wait
    //  c0 c1 c2 c0 — too obvious. Use c0 c1 c2 c3 unique? Then no rule.
    // Use c0, c1, c0, c1 — answer would be 5th. We show 3 and ask 4th.
    seq = [cols[0], cols[1], cols[0], cols[1]].map((color, i) => ({ ...base, color, count: 1 }));
    hint = 'Renkler dönüşümlü tekrar ediyor.';
  }
  const shown = seq.slice(0, 3);
  const answer = seq[3];
  const choices = makeChoices(answer, r, kind === 'count' ? ['count', 'shape'] : kind === 'rotate' ? ['rotation', 'shape'] : ['color', 'shape']);
  return {
    type: 'seri',
    shown,
    answer,
    choices,
    hint,
    prompt: 'Sıradaki şekil hangisi?',
  };
}

function makeLogic(diff, r) {
  const bag = diff === 'kolay' ? ['analoji', 'sifre'] : ['analoji', 'sifre', 'seri'];
  const t = pick(bag, r);
  if (t === 'sifre') return makeCipher(diff, r);
  if (t === 'seri') return makeSeries(diff, r);
  return makeAnalogy(diff, r);
}

const YES = ['İşte bu!', 'Çok güzel düşündün.', 'Aferin, doğru.', 'Tam isabet!', 'Bravo, doğru kapı!'];
const NO = ['Neredeyse! Bir daha bakalım.', 'Bu sefer olmadı, yeni bir bakış deneyelim.', 'Yaklaştın. İstersen ipucuna bak.', 'Sorun değil, birlikte deneriz.', 'Şimdilik kaçtı; bir sonrakinde tutarsın.'];

export function praise(ok, r = Math.random) {
  const name = (getActiveStudent() || {}).name;
  const yes = name ? YES.concat([`Harika, ${name}!`]) : YES;
  const bag = ok ? yes : NO;
  return bag[Math.floor((typeof r === 'function' ? r() : Math.random()) * bag.length)];
}

export function newPuzzle(game, diff, seed) {
  const r = rngFn(seed ?? Math.floor(Math.random() * 0xffffffff));
  if (game === 'matris') return makeMatrix(diff, r);
  if (game === 'dikkat') return makeOdd(diff, r);
  if (game === 'mantik') return makeLogic(diff, r);
  if (game === 'hafiza') {
    const size = diff === 'kolay' ? 3 : 4;
    const startLen = diff === 'kolay' ? 3 : diff === 'orta' ? 4 : 5;
    return { type: 'hafiza', size, startLen, speed: diff === 'zor' ? 520 : diff === 'orta' ? 620 : 720 };
  }
  return makeMatrix(diff, r);
}

export { rngFn, pick, shuffle };

/* ---------- Session helper ---------- */
export function closeSession(partial) {
  const ended = new Date();
  const started = new Date(partial.startedAt);
  const durationSec = Math.max(1, Math.round((ended - started) / 1000));
  return addSession({
    ...partial,
    endedAt: ended.toISOString(),
    durationSec,
    id: partial.id || `s-${ended.getTime()}`,
  });
}

export function childName() {
  return (getActiveStudent() || {}).name || '';
}
