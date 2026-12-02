import {
  int, pick, shuffle, sample, COLORS, CV, glyph, cellKey, gridSVG, svg, f1, finalize, uid,
} from './core.js';

const SHAPE_TR = { circle: 'daire', square: 'kare', triangle: 'üçgen', diamond: 'baklava', hex: 'altıgen', star: 'yıldız', arrow: 'ok', half: 'yarım daire', flag: 'bayrak', cross: 'artı' };
const FILL_TR = { empty: 'boş', solid: 'dolu', hatch: 'çizgili', dots: 'noktalı' };
const ATTR_TR = { shape: 'şekil', color: 'renk', fill: 'doluluk', count: 'şekil sayısı', rot: 'yön', inner: 'iç şekil' };
const VALS = {
  shape: ['circle', 'square', 'triangle', 'diamond', 'hex', 'star'],
  color: COLORS,
  fill: ['empty', 'solid', 'hatch'],
  count: [1, 2, 3],
};

function valTR(attr, v) {
  if (attr === 'shape') return SHAPE_TR[v];
  if (attr === 'fill') return FILL_TR[v];
  if (attr === 'count') return v + ' tane';
  return null;
}

function cellBox(html, extra = '') { return `<div class="bz-cell${extra}">${html}</div>`; }
function qBox() { return `<div class="bz-cell q">?</div>`; }
function opt(cell, size = 60) { return { key: cellKey(cell), html: glyph(cell, size), cell }; }

/* ---------------- 1. GÖRSEL MATRİS ---------------- */
export function matris(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const base = { shape: pick(VALS.shape, r), color: pick(COLORS, r), fill: pick(['empty', 'solid'], r), count: 1 };
  const n = L === 0 ? 2 : 3;
  const attrs = shuffle(L >= 3 ? ['shape', 'color', 'fill', 'count'] : ['shape', 'color', 'fill', 'count'], r).slice(0, L === 3 ? 3 : 2);
  const vals = attrs.map((a) => sample(VALS[a], n, r));
  // kural: her öznitelik için hücre değeri dizini
  const pat = L === 0 ? [(i, j) => j, (i, j) => i]
    : L === 1 ? [(i, j) => j, (i, j) => (i + j) % 3]
    : L === 2 ? [(i, j) => (i + j) % 3, (i, j) => (i + 2 * j) % 3]
    : [(i, j) => (i + j) % 3, (i, j) => (2 * i + j) % 3, (i, j) => i];
  const cellAt = (i, j) => {
    const c = { ...base };
    attrs.forEach((a, k) => { c[a] = vals[k][pat[k](i, j)]; });
    return c;
  };
  const mi = L <= 1 ? n - 1 : int(r, 0, n - 1);
  const mj = L <= 1 ? n - 1 : int(r, 0, n - 1);
  const answer = cellAt(mi, mj);
  const size = n === 2 ? 64 : 54;
  let grid = '';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) grid += (i === mi && j === mj) ? qBox() : cellBox(glyph(cellAt(i, j), size));
  const cands = [opt(answer)];
  const seen = new Set([cellKey(answer)]);
  const near = [];
  attrs.forEach((a, k) => vals[k].forEach((v) => { if (v !== answer[a]) near.push({ ...answer, [a]: v }); }));
  for (const d of shuffle(near, r)) { const k = cellKey(d); if (!seen.has(k) && cands.length < 4) { seen.add(k); cands.push(opt(d)); } }
  while (cands.length < 4) { const d = { ...answer, fill: pick(['empty', 'solid', 'hatch'], r), shape: pick(VALS.shape, r) }; const k = cellKey(d); if (!seen.has(k)) { seen.add(k); cands.push(opt(d)); } }
  const desc = attrs.map((a, k) => {
    const v = valTR(a, answer[a]);
    const kind = pat[k](0, 0) === pat[k](0, 1) ? 'sütun boyunca aynı' : pat[k](0, 0) === pat[k](1, 0) && L >= 1 && k === 0 && L === 1 ? 'sütunda aynı' : 'her satırda her biri bir kez';
    return `${ATTR_TR[a]}${v ? ' (' + v + ')' : ''}`;
  });
  const explain = L === 0
    ? `Soldan sağa bir özellik, yukarıdan aşağı başka bir özellik değişiyor. Eksik kutu iki kuralı birlikte taşır: ${desc.join(' ve ')}.`
    : `Her satırda ${attrs.map((a) => ATTR_TR[a]).join(', ')} özellikleri kurala göre dağılıyor; ${L >= 2 ? 'her satırda ve her sütunda her değer bir kez kullanılır' : 'sütunlar ve satırlar birlikte okunur'}. Eksik kutunun satırında ve sütununda eksik kalan değerler: ${desc.join(', ')}.`;
  const item = {
    prompt: 'Soru işaretinin yerine hangisi gelmeli?',
    stem: `<div class="bz-matrix n${n}">${grid}</div>`,
    explain,
    check: (key) => key === cellKey(cellAt(mi, mj)),
  };
  return finalize(item, cands, r);
}

/* ---------------- 2. ŞEKİL ANALOJİSİ ---------------- */
const ROT_SHAPES = ['arrow', 'flag', 'triangle', 'half'];
export function analoji(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const nT = [1, 2, 2, 3][L];
  let pool = L === 0 ? ['color', 'fill', 'shape', 'count'] : ['color', 'fill', 'shape', 'count', 'rot', 'inner'];
  let T = [];
  if (L >= 2) T.push(pick(['rot', 'count', 'inner'], r));
  while (T.length < nT) { const t = pick(pool, r); if (!T.includes(t) && !(t === 'shape' && T.includes('rot')) && !(t === 'rot' && T.includes('shape'))) T.push(t); }
  const rotMode = T.includes('rot');
  const innerMode = T.includes('inner');
  const A = {
    shape: rotMode ? pick(innerMode ? ['triangle', 'half'] : ROT_SHAPES, r)
      : pick(innerMode ? ['circle', 'square', 'hex', 'diamond'] : ['circle', 'square', 'triangle', 'diamond', 'hex', 'star', 'arrow', 'flag'], r),
    color: pick(COLORS, r), fill: pick(['empty', 'solid', 'hatch'], r), count: T.includes('count') ? int(r, 1, 2) : 1,
    rot: rotMode ? pick([0, 90, 180, 270], r) : 0, inner: null,
  };
  if (T.includes('inner') && (A.fill === 'solid')) A.fill = 'empty';
  const delta = rotMode ? pick([90, 180, 270], r) : 0;
  const apply = (X, tt, to) => {
    const Y = { ...X };
    for (const t of tt) {
      if (t === 'rot') Y.rot = (X.rot + delta) % 360;
      else if (t === 'count') Y.count = to.count;
      else if (t === 'inner') Y.inner = to.inner;
      else Y[t] = to[t];
    }
    return Y;
  };
  const to = {
    color: pick(COLORS.filter((c) => c !== A.color), r),
    fill: pick(['empty', 'solid', 'hatch'].filter((f) => f !== A.fill && !(T.includes('inner') && f === 'solid')), r),
    shape: pick((innerMode ? ['circle', 'square', 'hex', 'diamond'] : ['circle', 'square', 'triangle', 'diamond', 'hex', 'star']).filter((s) => s !== A.shape), r),
    count: A.count + 1,
    inner: pick(['circle', 'square', 'triangle'], r),
  };
  const B = apply(A, T, to);
  // C, A'dan yalnızca T dışında kalan özelliklerle ayrılır
  const free = ['color', 'fill', 'shape'].filter((a) => !T.includes(a) && !(a === 'shape' && rotMode) && !(a === 'fill' && T.includes('inner')));
  const C = { ...A };
  const nChange = Math.min(free.length, L >= 3 ? 2 : 1);
  for (const a of sample(free, nChange, r)) {
    if (a === 'color') C.color = pick(COLORS.filter((c) => c !== A.color && c !== to.color), r);
    if (a === 'fill') C.fill = pick(['empty', 'solid', 'hatch'].filter((f) => f !== A.fill && !(T.includes('inner') && f === 'solid')), r);
    if (a === 'shape') C.shape = pick((innerMode ? ['circle', 'square', 'hex', 'diamond'] : ['circle', 'square', 'triangle', 'diamond', 'hex', 'star']).filter((s) => s !== A.shape && s !== to.shape), r);
  }
  if (rotMode && !free.length) C.shape = A.shape;
  const D = apply(C, T, to);
  const cands = [opt(D)];
  const seen = new Set([cellKey(D)]);
  const tryAdd = (x) => { const k = cellKey(x); if (!seen.has(k) && cands.length < 4) { seen.add(k); cands.push(opt(x)); } };
  for (const t of shuffle(T, r)) tryAdd(apply(C, T.filter((x) => x !== t), to));
  if (rotMode) tryAdd({ ...D, rot: (C.rot - delta + 360) % 360 });
  tryAdd(C);
  tryAdd(B);
  let g = 0;
  while (cands.length < 4 && g++ < 50) tryAdd({ ...D, color: pick(COLORS, r), fill: pick(['empty', 'solid', 'hatch'], r) });
  const ch = T.map((t) => (t === 'rot' ? `${delta === 180 ? 'yarım tur' : delta === 90 ? 'saat yönünde çeyrek tur' : 'saat yönünün tersine çeyrek tur'} dönüyor` : t === 'count' ? 'şekil sayısı bir artıyor' : t === 'inner' ? 'içine küçük bir şekil ekleniyor' : `${ATTR_TR[t]} değişiyor`));
  const item = {
    prompt: 'Birinci şekil ikinciye nasıl dönüştüyse, üçüncü şekil de aynı biçimde dönüşmeli. Soru işaretine hangisi gelir?',
    stem: `<div class="bz-analogy">${cellBox(glyph(A, 64))}<span class="op">→</span>${cellBox(glyph(B, 64))}<span class="sep"></span>${cellBox(glyph(C, 64))}<span class="op">→</span>${qBox()}</div>`,
    explain: `Dönüşüm: ${ch.join(', ')}. Aynı değişikliği üçüncü şekle uygularız; başka hiçbir şeyi değiştirmeyiz.`,
    check: (key) => key === cellKey(apply(C, T, to)),
  };
  return finalize(item, cands, r);
}

/* ---------------- 3. ÜST ÜSTE KOYMA ---------------- */
const RULES = {
  or: { f: (a, b) => a || b, tr: 'İlk iki şekil üst üste konuyor; hepsi birlikte görünüyor.' },
  xor: { f: (a, b) => a !== b, tr: 'İlk iki şekil üst üste konuyor; çakışan (iki şekilde de olan) parçalar siliniyor.' },
  and: { f: (a, b) => a && b, tr: 'Yalnızca iki şekilde de ortak olan parçalar kalıyor.' },
  diff: { f: (a, b) => a && !b, tr: 'Birinci şekilden, ikinci şekilde olan parçalar çıkarılıyor.' },
};
const DOT_EDGES = (() => {
  const e = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) e.push([[x, y], [x + 1, y]]);
  for (let x = 0; x < 3; x++) for (let y = 0; y < 2; y++) e.push([[x, y], [x, y + 1]]);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { e.push([[x, y], [x + 1, y + 1]]); e.push([[x + 1, y], [x, y + 1]]); }
  return e;
})();
function setFig(bits, mode, n, size) {
  if (mode === 'lines') {
    const p = 10, st = (size - 2 * p) / 2;
    let out = `<rect x="1" y="1" width="${size - 2}" height="${size - 2}" rx="6" fill="${CV.bg}" stroke="${CV.l}"/>`;
    DOT_EDGES.forEach((e, i) => { if (bits[i]) out += `<line x1="${p + e[0][0] * st}" y1="${p + e[0][1] * st}" x2="${p + e[1][0] * st}" y2="${p + e[1][1] * st}" stroke="${CV.e}" stroke-width="3.2" stroke-linecap="round"/>`; });
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) out += `<circle cx="${p + x * st}" cy="${p + y * st}" r="2.2" fill="${CV.m}"/>`;
    return svg(size, size, out);
  }
  const s = (size - 8) / n;
  let out = `<rect x="1" y="1" width="${size - 2}" height="${size - 2}" rx="6" fill="${CV.bg}" stroke="${CV.l}"/>`;
  for (let i = 0; i < n * n; i++) {
    const x = 4 + (i % n) * s, y = 4 + Math.floor(i / n) * s;
    out += `<rect x="${f1(x + 1)}" y="${f1(y + 1)}" width="${f1(s - 2)}" height="${f1(s - 2)}" rx="2" fill="${bits[i] ? CV.e : 'none'}" stroke="${CV.l}" stroke-width="0.8"/>`;
  }
  return svg(size, size, out);
}
export function ustuste(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const mode = L === 3 ? 'lines' : 'cells';
  const n = L >= 2 ? 4 : 3;
  const len = mode === 'lines' ? DOT_EDGES.length : n * n;
  const rule = L === 0 ? 'or' : L === 1 ? pick(['xor', 'and'], r) : pick(['xor', 'and', 'diff'], r);
  const rnd = (p) => Array.from({ length: len }, () => r() < p);
  const apply = (rl, a, b) => a.map((x, i) => RULES[rl].f(x, b[i]));
  const k = (bits) => bits.map((x) => (x ? 1 : 0)).join('');
  let rows, ok = false, guard = 0;
  while (!ok && guard++ < 400) {
    rows = [0, 1, 2].map(() => { const a = rnd(0.42), b = rnd(0.42); return [a, b]; });
    ok = rows.every(([a, b]) => a.some((x, i) => x && b[i]) && a.some((x, i) => x && !b[i]) && b.some((x, i) => x && !a[i]))
      && rows.every(([a, b]) => apply(rule, a, b).some(Boolean));
    if (ok) {
      // yalnızca seçilen kural ilk iki satırla tutarlı olmalı (aynı cevabı veren kurallar hariç)
      const fit = Object.keys(RULES).filter((rl) => rows.slice(0, 2).every(([a, b]) => k(apply(rl, a, b)) === k(apply(rule, a, b))));
      ok = fit.every((rl) => k(apply(rl, rows[2][0], rows[2][1])) === k(apply(rule, rows[2][0], rows[2][1])));
    }
  }
  const size = mode === 'lines' ? 62 : 58;
  let grid = '';
  rows.forEach(([a, b], i) => {
    grid += cellBox(setFig(a, mode, n, size)) + cellBox(setFig(b, mode, n, size));
    grid += i < 2 ? cellBox(setFig(apply(rule, a, b), mode, n, size)) : qBox();
  });
  const [a3, b3] = rows[2];
  const ans = apply(rule, a3, b3);
  const mk = (bits) => ({ key: k(bits), html: setFig(bits, mode, n, 64) });
  const cands = [mk(ans)];
  const seen = new Set([k(ans)]);
  const add = (bits) => { const kk = k(bits); if (!seen.has(kk) && bits.some(Boolean) && cands.length < 4) { seen.add(kk); cands.push(mk(bits)); } };
  for (const rl of shuffle(Object.keys(RULES).filter((x) => x !== rule), r)) add(apply(rl, a3, b3));
  let g = 0;
  while (cands.length < 4 && g++ < 60) { const v = ans.slice(); const i = int(r, 0, len - 1); v[i] = !v[i]; add(v); }
  const item = {
    prompt: 'Her satırda ilk iki şekilden üçüncüsü aynı kuralla elde ediliyor. Soru işaretine hangisi gelir?',
    stem: `<div class="bz-matrix n3">${grid}</div>`,
    explain: RULES[rule].tr + ' Kuralı ilk iki satırda dener, sonra üçüncü satıra uygularız.',
    check: (key) => key === k(apply(rule, a3, b3)),
  };
  return finalize(item, cands, r);
}

/* ---------------- 4. DİKKAT ---------------- */
function dotPattern(bits, n, color, size) {
  const p = 8, s = (size - 2 * p) / n;
  let out = `<rect x="1" y="1" width="${size - 2}" height="${size - 2}" rx="7" fill="${CV.bg}" stroke="${CV.l}" stroke-width="1.2"/>`;
  bits.forEach((b, i) => {
    const cx = p + (i % n) * s + s / 2, cy = p + Math.floor(i / n) * s + s / 2;
    out += b ? `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(s * 0.32)}" fill="${CV[color]}"/>` : `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(s * 0.12)}" fill="${CV.l}"/>`;
  });
  return svg(size, size, out);
}
const mirrorBits = (b, n) => b.map((_, i) => b[Math.floor(i / n) * n + (n - 1 - (i % n))]);
const rotBits = (b, n) => b.map((_, i) => { const rr = Math.floor(i / n), c = i % n; return b[(n - 1 - c) * n + rr]; });
const bk = (b) => b.map((x) => (x ? 1 : 0)).join('');

export function dikkat(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const variant = L <= 1 ? 'farkli' : pick(['farkli', 'esini'], r);
  if (variant === 'esini' || L >= 2) {
    // nokta desenli rozetler
    const n = L >= 3 ? 4 : 3;
    let bits;
    do { bits = Array.from({ length: n * n }, () => r() < 0.45); } while (bk(bits) === bk(mirrorBits(bits, n)) || bk(bits) === bk(rotBits(bits, n)) || bits.filter(Boolean).length < 3);
    const color = pick(COLORS, r);
    const moveOne = () => {
      const on = bits.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
      const off = bits.map((x, i) => (!x ? i : -1)).filter((i) => i >= 0);
      const v = bits.slice(); v[pick(on, r)] = false; v[pick(off, r)] = true; return v;
    };
    if (variant === 'esini') {
      const cands = [{ key: bk(bits), html: dotPattern(bits, n, color, 72) }];
      const seen = new Set([bk(bits)]);
      for (const v of shuffle([mirrorBits(bits, n), rotBits(bits, n), moveOne(), moveOne(), moveOne()], r)) {
        if (!seen.has(bk(v)) && cands.length < 4) { seen.add(bk(v)); cands.push({ key: bk(v), html: dotPattern(v, n, color, 72) }); }
      }
      const item = {
        prompt: 'Üstteki desenin tıpatıp aynısı hangisidir?',
        stem: `<div class="bz-row">${cellBox(dotPattern(bits, n, color, 84), ' big')}</div>`,
        explain: 'Seçenekler arasında aynanın içindeki görüntüsü, döndürülmüş hali ve tek bir noktası kaydırılmış olanlar var. Satır satır, nokta nokta karşılaştırırız.',
        check: (key) => key === bk(bits),
      };
      return finalize(item, cands, r);
    }
    // farklı olanı bul — desenle
    const cols = L >= 3 ? 5 : 4, rows = L >= 3 ? 4 : 4;
    const total = cols * rows;
    const oddBits = pick([mirrorBits(bits, n), moveOne()].filter((v) => bk(v) !== bk(bits)), r);
    const oi = int(r, 0, total - 1);
    const options = Array.from({ length: total }, (_, i) => {
      const b = i === oi ? oddBits : bits;
      return { key: `c${i}:${bk(b)}`, fig: bk(b), html: dotPattern(b, n, color, 60) };
    });
    return {
      prompt: 'Hepsi aynı görünüyor ama biri farklı. Farklı olanı bul.',
      stem: '',
      layout: 'cells', cols,
      options, answer: oi,
      explain: 'Bir desen diğerlerinden yalnızca bir noktayla ya da aynadaki görüntüsüyle ayrılıyor. Desenleri satır satır tarayıp bir modelle karşılaştırırız.',
      check: (key) => !key.endsWith(':' + bk(bits)),
    };
  }
  // kolay / orta: şekil rozetleri
  const base = { shape: pick(['circle', 'square', 'diamond', 'hex', 'triangle'], r), color: pick(COLORS, r), fill: pick(['empty', 'hatch'], r), count: 1, dots: int(r, 2, 4), inner: L === 1 ? pick(['circle', 'square', 'triangle'], r) : null };
  const field = L === 0 ? pick(['color', 'shape', 'fill'], r) : pick(['dots', 'inner', 'fill'], r);
  const odd = { ...base };
  if (field === 'color') odd.color = pick(COLORS.filter((c) => c !== base.color), r);
  if (field === 'shape') odd.shape = pick(['circle', 'square', 'diamond', 'hex', 'triangle'].filter((s) => s !== base.shape), r);
  if (field === 'fill') odd.fill = base.fill === 'empty' ? 'hatch' : 'empty';
  if (field === 'dots') odd.dots = base.dots + (base.dots >= 4 ? -1 : 1);
  if (field === 'inner') odd.inner = pick(['circle', 'square', 'triangle'].filter((s) => s !== base.inner), r);
  const cols = L === 0 ? 3 : 4, total = L === 0 ? 9 : 16;
  const oi = int(r, 0, total - 1);
  const options = Array.from({ length: total }, (_, i) => {
    const c = i === oi ? odd : base;
    return { key: `c${i}:${cellKey(c)}`, fig: cellKey(c), html: glyph(c, 60) };
  });
  return {
    prompt: 'Biri ötekilerden farklı. Farklı olanı bul.',
    stem: '', layout: 'cells', cols,
    options, answer: oi,
    explain: `Farklı olanın ${ATTR_TR[field] || (field === 'dots' ? 'çevresindeki nokta sayısı' : 'özelliği')} değişik. Önce bir şekli iyice incele, sonra ötekileri ona göre tek tek kontrol et.`,
    check: (key) => !key.endsWith(':' + cellKey(base)),
  };
}

/* ---------------- 5. AYNA / YANSIMA ---------------- */
// hücre: 0 boş, 1 renk A, 2 renk B, 3..6 üçgen (3 sol-üst, 4 sağ-üst, 5 sağ-alt, 6 sol-alt köşe dolu)
const TRI_V = { 3: 4, 4: 3, 5: 6, 6: 5 };
const TRI_H = { 3: 6, 6: 3, 4: 5, 5: 4 };
const TRI_R = { 3: 4, 4: 5, 5: 6, 6: 3 }; // saat yönünde 90°
const gV = (g) => g.map((row) => row.slice().reverse().map((v) => TRI_V[v] || v));
const gH = (g) => g.slice().reverse().map((row) => row.map((v) => TRI_H[v] || v));
const gR = (g) => { const n = g.length; return g.map((_, i) => g.map((__, j) => { const v = g[n - 1 - j][i]; return TRI_R[v] || v; })); };
const gk = (g) => g.map((row) => row.join('')).join('/');
function drawTileCell(v, x, y, s, ca, cb) {
  if (!v) return '';
  const p = 2;
  if (v === 1 || v === 2) return `<rect x="${x + p}" y="${y + p}" width="${s - 2 * p}" height="${s - 2 * p}" rx="2" fill="${v === 1 ? CV[ca] : CV[cb]}"/>`;
  const X0 = x + p, Y0 = y + p, X1 = x + s - p, Y1 = y + s - p;
  const pts = { 3: [[X0, Y0], [X1, Y0], [X0, Y1]], 4: [[X0, Y0], [X1, Y0], [X1, Y1]], 5: [[X1, Y0], [X1, Y1], [X0, Y1]], 6: [[X0, Y0], [X1, Y1], [X0, Y1]] }[v];
  return `<polygon points="${pts.map((q) => q.join(',')).join(' ')}" fill="${CV[ca]}"/>`;
}
export function ayna(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const n = [3, 4, 4, 5][L];
  const vals = L >= 2 ? [1, 2, 3, 4, 5, 6] : L === 1 ? [1, 2] : [1];
  const ca = pick(COLORS, r), cb = pick(COLORS.filter((c) => c !== ca), r);
  let g;
  const bad = (x) => gk(x) === gk(gV(x)) || gk(x) === gk(gH(x)) || gk(x) === gk(gR(gR(x))) || gk(x) === gk(gR(x));
  do { g = Array.from({ length: n }, () => Array.from({ length: n }, () => (r() < 0.42 ? pick(vals, r) : 0))); } while (bad(g) || g.flat().filter(Boolean).length < n + 1);
  const axis = L === 0 ? 'V' : L === 3 ? 'VH' : pick(['V', 'H'], r);
  const T = (x) => (axis === 'V' ? gV(x) : axis === 'H' ? gH(x) : gH(gV(x)));
  const ans = T(g);
  const s = n >= 5 ? 17 : n === 4 ? 20 : 26;
  const draw = (x, sz = s) => gridSVG(x, sz, (v, X, Y, S) => drawTileCell(v, X, Y, S, ca, cb));
  const cands = [{ key: gk(ans), html: draw(ans) }];
  const seen = new Set([gk(ans)]);
  const add = (x) => { if (!seen.has(gk(x)) && cands.length < 4) { seen.add(gk(x)); cands.push({ key: gk(x), html: draw(x) }); } };
  const others = axis === 'V' ? [gH(g), gR(gR(g)), g, gR(g)] : axis === 'H' ? [gV(g), gR(gR(g)), g, gR(g)] : [gV(g), gH(g), g, gR(g)];
  // en güçlü çeldirici: doğru cevapta tek bir hücresi değişmiş
  const tweak = () => { const x = ans.map((row) => row.slice()); const i = int(r, 0, n - 1), j = int(r, 0, n - 1); x[i][j] = x[i][j] ? 0 : pick(vals, r); return x; };
  const order = L >= 2 ? [tweak(), ...shuffle(others, r)] : shuffle(others, r);
  for (const x of order) add(x);
  while (cands.length < 4) add(tweak());
  const mirrorLine = axis === 'V'
    ? `<div class="bz-mirror v"></div>` : axis === 'H' ? `<div class="bz-mirror h"></div>` : `<div class="bz-mirror v"></div>`;
  const prompt = axis === 'V' ? 'Şekil sağındaki aynaya yansıyor. Aynadaki görüntü hangisidir?'
    : axis === 'H' ? 'Şekil altındaki suya (yatay aynaya) yansıyor. Sudaki görüntü hangisidir?'
    : 'Şekil önce sağdaki dikey aynaya, sonra o görüntü alttaki yatay aynaya yansıyor. En son görüntü hangisidir?';
  const item = {
    prompt,
    stem: `<div class="bz-row ${axis === 'H' ? 'col' : ''}">${cellBox(draw(g, s + 6), ' big')}${mirrorLine}${qBox()}</div>`,
    explain: axis === 'V' ? 'Dikey aynada sağ ile sol yer değiştirir, üst ve alt aynı kalır. Aynaya en yakın sütun görüntüde de aynaya en yakındır. Eğik parçaların yönü de ters döner.'
      : axis === 'H' ? 'Yatay aynada üst ile alt yer değiştirir, sağ ve sol aynı kalır. Eğik parçalar da baş aşağı döner.'
      : 'İki yansıma art arda yapılınca şekil yarım tur dönmüş gibi olur: sağ-sol ve üst-alt birlikte yer değiştirir.',
    check: (key) => key === gk(T(g)),
  };
  return finalize(item, cands, r);
}

/* ---------------- 6. GÖLGE / SİLUET ---------------- */
const nb4 = ([a, b]) => [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]];
function connected(cells) {
  const set = new Set(cells.map((c) => c.join(',')));
  const seen = new Set([cells[0].join(',')]);
  const st = [cells[0]];
  while (st.length) { const c = st.pop(); for (const d of nb4(c)) { const k = d.join(','); if (set.has(k) && !seen.has(k)) { seen.add(k); st.push(d); } } }
  return seen.size === cells.length;
}
function normCells(cells) {
  const mr = Math.min(...cells.map((c) => c[0])), mc = Math.min(...cells.map((c) => c[1]));
  return cells.map(([a, b, t]) => [a - mr, b - mc, t || 0]).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
}
const ck = (cells) => normCells(cells).map((c) => c.join(',')).join(';');
function silhouette(cells, size, dark = true, colors = null, r = null) {
  const nc = normCells(cells);
  const H = Math.max(...nc.map((c) => c[0])) + 1, W = Math.max(...nc.map((c) => c[1])) + 1;
  const s = Math.min(size >= 120 ? 26 : 17, Math.floor((size - 8) / Math.max(H, W)));
  const ox = (size - W * s) / 2, oy = (size - H * s) / 2;
  let out = `<rect x="1" y="1" width="${size - 2}" height="${size - 2}" rx="7" fill="${CV.bg}" stroke="${CV.l}"/>`;
  nc.forEach(([a, b, t], i) => {
    const x = ox + b * s, y = oy + a * s;
    const fill = dark ? CV.i : CV[colors[i % colors.length]];
    if (!t) out += `<rect x="${f1(x)}" y="${f1(y)}" width="${s}" height="${s}" fill="${fill}" ${dark ? '' : `stroke="${CV.el}" stroke-width="1.2"`}/>`;
    else {
      const X1 = x + s, Y1 = y + s;
      const pts = { 3: [[x, y], [X1, y], [x, Y1]], 4: [[x, y], [X1, y], [X1, Y1]], 5: [[X1, y], [X1, Y1], [x, Y1]], 6: [[x, y], [X1, Y1], [x, Y1]] }[t];
      out += `<polygon points="${pts.map((q) => q.map(f1).join(',')).join(' ')}" fill="${fill}"/>`;
    }
    if (!dark && !t && (i % 3 === 1)) out += `<circle cx="${f1(x + s / 2)}" cy="${f1(y + s / 2)}" r="${f1(s * 0.18)}" fill="${CV.el}"/>`;
  });
  return svg(size, size, out);
}
const cellsV = (cells) => cells.map(([a, b, t]) => [a, -b, TRI_V[t] || t]);
const cellsR = (cells) => cells.map(([a, b, t]) => [b, -a, TRI_R[t] || t]);
export function golge(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const N = [4, 5, 6, 7][L];
  const tri = L >= 2;
  let cells;
  do {
    cells = [[0, 0, 0]];
    while (cells.length < N) {
      const base = pick(cells, r);
      const d = pick(nb4(base), r);
      if (!cells.some((c) => c[0] === d[0] && c[1] === d[1])) cells.push([d[0], d[1], 0]);
    }
    if (tri) { // dış hücrelerden bazıları üçgen olsun
      const k = L === 3 ? 2 : 1;
      for (const c of sample(cells.slice(1), k, r)) c[2] = pick([3, 4, 5, 6], r);
    }
  } while (ck(cells) === ck(cellsV(cells)) || ck(cells) === ck(cellsR(cells)) || ck(cells) === ck(cellsR(cellsR(cells))));
  const colors = shuffle(COLORS, r);
  const moveOne = () => {
    for (let g = 0; g < 50; g++) {
      const i = int(r, 1, cells.length - 1);
      const rest = cells.filter((_, j) => j !== i);
      const base = pick(rest, r);
      const d = pick(nb4(base), r);
      if (rest.some((c) => c[0] === d[0] && c[1] === d[1])) continue;
      const nc = [...rest, [d[0], d[1], cells[i][2]]];
      if (connected(nc.map((c) => [c[0], c[1]]))) return nc;
    }
    return cellsR(cells);
  };
  const reverse = L >= 2 && r() < 0.5;
  const dists = L === 0 ? [cellsV(cells), cellsR(cells), moveOne(), cellsR(cellsR(cells))]
    : L === 1 ? [cellsV(cells), moveOne(), cellsR(cells), moveOne()]
    : [moveOne(), cellsV(cells), moveOne(), moveOne(), cellsR(cells)];
  const draw = (cs, sz) => (reverse ? silhouette(cs, sz, false, colors) : silhouette(cs, sz, true));
  const cands = [{ key: ck(cells), html: draw(cells, 84) }];
  const seen = new Set([ck(cells)]);
  for (const d of (L >= 2 ? dists : shuffle(dists, r))) { if (!seen.has(ck(d)) && cands.length < 4) { seen.add(ck(d)); cands.push({ key: ck(d), html: draw(d, 84) }); } }
  let g = 0;
  while (cands.length < 4 && g++ < 30) { const d = moveOne(); if (!seen.has(ck(d))) { seen.add(ck(d)); cands.push({ key: ck(d), html: draw(d, 84) }); } }
  const item = {
    prompt: reverse ? 'Üstteki gölgeyi hangi renkli şekil oluşturur?' : 'Işık arkadan vurduğunda bu renkli şeklin gölgesi hangisi olur?',
    stem: `<div class="bz-row">${cellBox(reverse ? silhouette(cells, 140, true) : silhouette(cells, 140, false, colors), ' big')}</div>`,
    explain: 'Gölgede renkler ve desenler kaybolur, yalnızca dış çizgi kalır. Şekli döndürmeden ve aynalamadan, çıkıntıların yerini tek tek sayarak karşılaştırırız.',
    check: (key) => key === ck(cells),
  };
  return finalize(item, cands, r);
}

/* ---------------- 7. PARÇA–BÜTÜN / EKSİK PARÇA ---------------- */
function tileSVG(t, x, y, s) {
  if (!t) return '';
  const c = CV[t.color];
  const cx = x + s / 2, cy = y + s / 2, rr = s * 0.3;
  const path = shapePathMini(t.shape, cx, cy, rr);
  return `<g fill="${c}" stroke="${c}" stroke-width="1">${path}</g>`;
}
function shapePathMini(shape, cx, cy, r) {
  if (shape === 'circle') return `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}"/>`;
  if (shape === 'square') return `<rect x="${f1(cx - r)}" y="${f1(cy - r)}" width="${f1(2 * r)}" height="${f1(2 * r)}"/>`;
  if (shape === 'triangle') return `<polygon points="${f1(cx)},${f1(cy - r)} ${f1(cx + r)},${f1(cy + r)} ${f1(cx - r)},${f1(cy + r)}"/>`;
  if (shape === 'diamond') return `<polygon points="${f1(cx)},${f1(cy - r * 1.2)} ${f1(cx + r)},${f1(cy)} ${f1(cx)},${f1(cy + r * 1.2)} ${f1(cx - r)},${f1(cy)}"/>`;
  if (shape === 'bar') return `<rect x="${f1(cx - r * 1.2)}" y="${f1(cy - r * 0.4)}" width="${f1(2.4 * r)}" height="${f1(0.8 * r)}"/>`;
  return `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}"/>`;
}
const tk = (t) => (t ? t.shape + t.color : '_');
const patchKey = (p) => p.map((row) => row.map(tk).join(',')).join('/');
export function parca(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const shapes = shuffle(['circle', 'square', 'triangle', 'diamond', 'bar'], r);
  const cols = shuffle(COLORS, r);
  let N, at;
  if (L === 0) {
    const k = pick([2, 3], r);
    const tiles = Array.from({ length: k }, (_, i) => ({ shape: shapes[i], color: cols[i] }));
    N = 4; const a = 1, b = pick([1, k - 1 || 1], r);
    at = (i, j) => tiles[(a * i + b * j) % k];
  } else if (L === 1) {
    const tiles = Array.from({ length: 3 }, (_, i) => ({ shape: shapes[i], color: cols[i] }));
    N = 6; const b = pick([1, 2], r);
    at = (i, j) => tiles[(i + b * j) % 3];
  } else if (L === 2) {
    N = 6;
    at = (i, j) => ({ shape: shapes[(i + j) % 3], color: cols[(2 * i + j) % 2 === 0 ? 0 : 1] });
    const p1 = pick([2, 3], r);
    at = ((p) => (i, j) => ({ shape: shapes[(i + j) % 3], color: cols[(i * 2 + j) % p] }))(p1);
  } else {
    N = 8;
    const q = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => (r() < 0.2 ? null : { shape: shapes[int(r, 0, 2)], color: cols[int(r, 0, 2)] })));
    at = (i, j) => q[i < 4 ? i : 7 - i][j < 4 ? j : 7 - j];
  }
  const w = L === 0 ? 1 : 2;
  let wi, wj;
  if (L === 3) {
    const qi = pick([0, 1], r), qj = pick([0, 1], r);
    wi = qi * 4 + int(r, 0, 2); wj = qj * 4 + int(r, 0, 2);
  } else { wi = int(r, 0, N - w); wj = int(r, 0, N - w); }
  const patch = (pi, pj) => Array.from({ length: w }, (_, a) => Array.from({ length: w }, (__, b) => at(pi + a, pj + b)));
  const full = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (__, j) => at(i, j)));
  const s = N >= 8 ? 24 : N >= 6 ? 28 : 36;
  const stemGrid = gridSVG(full, s, (v, x, y, S, i, j) => {
    if (i >= wi && i < wi + w && j >= wj && j < wj + w) return `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${CV.bg}"/><text x="${x + S / 2}" y="${y + S * 0.7}" text-anchor="middle" font-size="${S * 0.6}" fill="${CV.m}" font-family="Newsreader,serif" font-style="italic">?</text>`;
    return tileSVG(v, x, y, S);
  });
  const drawPatch = (p) => gridSVG(p, w === 1 ? 52 : 34, (v, x, y, S) => tileSVG(v, x, y, S));
  const ans = patch(wi, wj);
  const cands = [{ key: patchKey(ans), html: drawPatch(ans) }];
  const seen = new Set([patchKey(ans)]);
  const add = (p) => { const k = patchKey(p); if (!seen.has(k) && cands.length < 4) { seen.add(k); cands.push({ key: k, html: drawPatch(p) }); } };
  const mirrorP = (p) => p.map((row) => row.slice().reverse());
  const flipP = (p) => p.slice().reverse();
  const changeOne = (p) => { const x = p.map((row) => row.slice()); const a = int(r, 0, w - 1), b = int(r, 0, w - 1); const cur = x[a][b]; x[a][b] = { shape: pick(shapes.slice(0, 3).filter((sh) => !cur || sh !== cur.shape), r), color: cur ? cur.color : cols[0] }; return x; };
  const shifted = [];
  for (const [di, dj] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1]]) {
    const pi = wi + di, pj = wj + dj;
    if (pi >= 0 && pj >= 0 && pi + w <= N && pj + w <= N) shifted.push(patch(pi, pj));
  }
  const order = L === 0 ? shuffle(shifted, r).concat([changeOne(ans)]) : L === 3 ? [mirrorP(ans), flipP(ans), changeOne(ans), ...shifted] : shuffle([mirrorP(ans), ...shifted, changeOne(ans)], r);
  for (const p of order) add(p);
  let g = 0;
  while (cands.length < 4 && g++ < 40) add(changeOne(ans));
  const item = {
    prompt: w === 1 ? 'Desende boş kalan kareye hangisi gelmeli?' : 'Desende boş kalan parçaya hangisi tam oturur?',
    stem: `<div class="bz-row">${cellBox(stemGrid, ' big')}</div>`,
    explain: L === 3 ? 'Desen dört parçaya bölünmüş gibi aynalanıyor: sol yarı sağa, üst yarı alta yansıyor. Boş parçanın aynadaki eşini bulup onu yansıtırız.'
      : 'Desen çapraz ya da sıra sıra tekrar ediyor. Boş parçanın hemen üstündeki, solundaki satırlardan devam ettirip kuralı uygularız.',
    check: (key) => key === patchKey(patch(wi, wj)),
  };
  return finalize(item, cands, r);
}
