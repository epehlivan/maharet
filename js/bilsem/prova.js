/**
 * BİLSEM Tablet Provaları: iki sabit (deterministik) 20 soruluk deneme.
 * Ekran görüntülerindeki tablet soru tiplerine benzer, özgün sorular; resmî soru değildir.
 * Sorular burada veri olarak tanımlıdır ve her seferinde aynı biçimde üretilir; bu yüzden
 * kayıtlı bir deneme (tip = tp1 / tp2, tohum = soru sırası) sonradan birebir yeniden çizilebilir.
 * Bu dosya DOM kullanmaz; Node'da da çalışır (scripts/check-provalar.mjs doğrular).
 */
import { CV, svg, f1, shapePath, escapeHtml } from './core.js';
import { tam49, TAM_KINDS } from './tam49.js';

export const PROVA_TIME = 60;

/** Prova soru tipleri (kayıtta "type" alanı olarak saklanır). */
export const PROVA_TYPES = {
  tp1: { name: 'Tablet Provası 1', prova: 1 },
  tp2: { name: 'Tablet Provası 2', prova: 2 },
  tp3: { name: 'BİLSEM Tam Deneme', prova: 3 },
};
export const isProvaType = (t) => Object.prototype.hasOwnProperty.call(PROVA_TYPES, t);

export const KINDS = {
  ...TAM_KINDS,
  oruntu: 'Örüntü',
  farkli: 'Farklı olanı bul',
  ayna: 'Ayna görüntüsü',
  dondurme: 'Döndürme',
  tablo: 'Tablo tamamlama',
  sifre: 'Şifreleme',
  dikkat: 'Dikkat',
  mantik: 'Mantık',
  sayi: 'Sayı örüntüsü',
};

/* ---------------- renkler ve şekiller ---------------- */
export const COL = { g: 'var(--bz-e)', y: 'var(--bz-a)', b: 'var(--bz-s)', r: 'var(--bz-b)', p: '#8a5cc2', o: '#e07b2a' };
export const COLOR_TR = { g: 'yeşil', y: 'sarı', b: 'mavi', r: 'kırmızı', p: 'mor', o: 'turuncu' };
export const SHAPE_TR = { star: 'yıldız', diamond: 'baklava', circle: 'daire', square: 'kare', triangle: 'üçgen', heart: 'kalp', hex: 'altıgen', arrow: 'ok', cross: 'artı' };
const cap = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

function heartPath(cx, cy, r) {
  return '<path d="M' + f1(cx) + ',' + f1(cy + r * 0.95) + ' C' + f1(cx - r * 1.35) + ',' + f1(cy + r * 0.05) + ' ' + f1(cx - r * 1.05) + ',' + f1(cy - r * 0.95) + ' ' + f1(cx - r * 0.5) + ',' + f1(cy - r * 0.95) + ' C' + f1(cx - r * 0.2) + ',' + f1(cy - r * 0.95) + ' ' + f1(cx) + ',' + f1(cy - r * 0.7) + ' ' + f1(cx) + ',' + f1(cy - r * 0.45) + ' C' + f1(cx) + ',' + f1(cy - r * 0.7) + ' ' + f1(cx + r * 0.2) + ',' + f1(cy - r * 0.95) + ' ' + f1(cx + r * 0.5) + ',' + f1(cy - r * 0.95) + ' C' + f1(cx + r * 1.05) + ',' + f1(cy - r * 0.95) + ' ' + f1(cx + r * 1.35) + ',' + f1(cy + r * 0.05) + ' ' + f1(cx) + ',' + f1(cy + r * 0.95) + ' Z"/>';
}
function shapeEl(shape, cx, cy, r) {
  return shape === 'heart' ? heartPath(cx, cy, r) : shapePath(shape, cx, cy, r);
}
/** Tek şekil. c = { shape, color, rot } */
export function fig(c, size = 60) {
  const cx = size / 2, cy = size / 2, r = size * 0.36;
  const rot = c.rot || 0;
  return svg(size, size, '<g fill="' + COL[c.color] + '" transform="rotate(' + rot + ' ' + f1(cx) + ' ' + f1(cy) + ')">' + shapeEl(c.shape, cx, cy, r) + '</g>');
}
export const S = (shape, color) => ({ shape, color });
export const AR = (dir, color = 'o') => ({ shape: 'arrow', color, rot: { up: 0, right: 90, down: 180, left: 270 }[dir], dir });
export const QBOX = '<span class="bz-cell q tp-q">?</span>';

/** Kutucuklar içinde şekil dizisi; son eleman soru işareti. */
export function seqHTML(list, size = 58) {
  return '<div class="tp-seq">' + list.map((c) => '<span class="bz-cell tp-seqcell">' + fig(c, size) + '</span>').join('') + QBOX + '</div>';
}

/* ---------------- kareli tablolar (renk dizileri) ---------------- */
export function mirrorH(g) { return g.map((row) => row.split('').reverse().join('')); }
export function mirrorV(g) { return g.slice().reverse(); }
export function rotCW(g) {
  const n = g.length, m = g[0].length;
  return Array.from({ length: m }, (_, r) => Array.from({ length: n }, (_, c) => g[n - 1 - c][r]).join(''));
}
export function rotCCW(g) { return rotCW(rotCW(rotCW(g))); }
export const gkey = (g) => g.join('/');
export function gridHTML(g, s = 34) {
  const rows = g.length, cols = g[0].length, pad = 4;
  const w = cols * s + pad * 2, h = rows * s + pad * 2;
  let out = '<rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" rx="6" fill="' + CV.el + '" stroke="' + CV.m + '" stroke-width="2"/>';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const v = g[r][c];
    out += '<rect x="' + (pad + c * s) + '" y="' + (pad + r * s) + '" width="' + s + '" height="' + s + '" fill="' + (v === '.' ? CV.el : COL[v]) + '" stroke="' + CV.m + '" stroke-width="1"/>';
  }
  return svg(w, h, out);
}

/* ---------------- poliominolar ---------------- */
const normCells = (cells) => {
  const mx = Math.min(...cells.map((p) => p[0])), my = Math.min(...cells.map((p) => p[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
const ckey = (cells) => normCells(cells).map((p) => p.join(',')).join(';');
const rotCell = ([x, y]) => [-y, x];
const mirCell = ([x, y]) => [-x, y];
export function rotationsOf(cells) {
  const set = new Set();
  let cur = cells;
  for (let i = 0; i < 4; i++) { set.add(ckey(cur)); cur = cur.map(rotCell); }
  return set;
}
export const mirrorOf = (cells) => cells.map(mirCell);
export function polyHTML(cells, s = 26) {
  const cs = normCells(cells);
  const w = Math.max(...cs.map((p) => p[0])) + 1, h = Math.max(...cs.map((p) => p[1])) + 1;
  const pad = 4;
  let out = '';
  for (const [x, y] of cs) out += '<rect x="' + (pad + x * s) + '" y="' + (pad + y * s) + '" width="' + s + '" height="' + s + '" rx="3" fill="' + COL.b + '" stroke="' + CV.el + '" stroke-width="1.5"/>';
  return svg(w * s + pad * 2, h * s + pad * 2, out);
}

/* ---------------- noktalar ---------------- */
const DOTPOS = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
  7: [[0, 0], [2, 0], [0, 1], [2, 1], [1, 1], [0, 2], [2, 2]],
  8: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
  9: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]],
};
export function dotsHTML(n, size = 66, color = 'g') {
  const u = size / 4;
  const body = (DOTPOS[n] || []).map(([x, y]) => '<circle cx="' + f1(u + x * u) + '" cy="' + f1(u + y * u) + '" r="' + f1(u * 0.36) + '" fill="' + COL[color] + '"/>').join('');
  return svg(size, size, body);
}

/* ---------------- çoklu şekil (sayı) ---------------- */
export function multiHTML(c, n, size = 72) {
  const pos = {
    1: [[0.5, 0.5]],
    2: [[0.28, 0.5], [0.72, 0.5]],
    3: [[0.5, 0.27], [0.27, 0.72], [0.73, 0.72]],
    4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
    5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
    6: [[0.2, 0.3], [0.5, 0.3], [0.8, 0.3], [0.2, 0.7], [0.5, 0.7], [0.8, 0.7]],
  }[n] || [[0.5, 0.5]];
  const r = size * (n === 1 ? 0.34 : n <= 4 ? 0.2 : 0.15);
  return svg(size, size, '<g fill="' + COL[c.color] + '">' + pos.map(([x, y]) => shapeEl(c.shape, x * size, y * size, r)).join('') + '</g>');
}

/* ---------------- şifre / denklem satırları ---------------- */
const SYM = {
  sq: { shape: 'square', color: 'o' }, tri: { shape: 'triangle', color: 'b' }, ci: { shape: 'circle', color: 'g' },
  st: { shape: 'star', color: 'y' }, he: { shape: 'heart', color: 'r' }, di: { shape: 'diamond', color: 'p' },
};
function tokHTML(t, size = 34) {
  if (SYM[t]) return '<span class="tp-sym">' + fig(SYM[t], size) + '</span>';
  if (t === '?') return '<span class="tp-op tp-qm">?</span>';
  return '<span class="tp-op">' + escapeHtml(t) + '</span>';
}
export function eqsHTML(rows) {
  return '<div class="tp-eqs">' + rows.map((row) => '<div class="tp-eq">' + row.map((t) => tokHTML(t)).join('') + '</div>').join('') + '</div>';
}
export function lettersHTML(word, code) {
  return '<div class="tp-cipher"><div class="tp-crow">' + [...word].map((ch) => '<span class="tp-tile tp-letter">' + escapeHtml(ch) + '</span>').join('') + '</div><div class="tp-crow">' + [...String(code)].map((d) => '<span class="tp-tile tp-digit">' + escapeHtml(d) + '</span>').join('') + '</div></div>';
}
export const numHTML = (n) => ({ key: 'n:' + n, html: '<span class="bz-num tp-big">' + n + '</span>' });

/* ---------------- sayım sahnesi ---------------- */
export function sceneHTML(items) {
  const W = 340, H = 250;
  let out = '<rect x="1" y="1" width="' + (W - 2) + '" height="' + (H - 2) + '" rx="14" fill="' + CV.el + '" stroke="' + CV.l + '" stroke-width="1.5"/>';
  for (const it of items) {
    out += '<g fill="' + COL[it.color] + '">' + shapeEl(it.shape, it.x, it.y, it.r || 16) + '</g>';
  }
  return svg(W, H, out);
}

/* ======================================================================
   Soru kurucuları. Her biri { kind, prompt, stem, options, answer, explain, verify } döner.
   "verify" yalnızca doğrulama betiği tarafından kullanılır; seçeneklerin veri karşılıklarını taşır.
   ====================================================================== */
export const figOpt = (c, size = 58) => ({ key: 'f:' + c.shape + ':' + c.color + ':' + (c.rot || 0), html: fig(c, size) });
export const gridOpt = (g, s = 26) => ({ key: 'g:' + gkey(g), html: gridHTML(g, s) });

/** Şekil + renk dizisi. */
export function qSeq(seq, correct, distractors, explain, rule) {
  return {
    kind: 'oruntu', prompt: 'Bu dizide hem şekil hem renk bir kurala göre değişiyor. Soru işaretinin yerine hangisi gelmeli?',
    stem: seqHTML(seq), options: [correct, ...distractors].map((c) => figOpt(c)), answer: 0, explain,
    verify: { type: 'seq', seq, rule, correct: figOpt(correct).key },
  };
}
/** Nokta sayısı dizisi. */
export function qDots(counts, correct, distractors, explain) {
  const opt = (n) => ({ key: 'd:' + n, html: dotsHTML(n) });
  return {
    kind: 'oruntu', prompt: 'Kutulardaki nokta sayısı bir kurala göre değişiyor. Soru işaretinin yerine hangisi gelmeli?',
    stem: '<div class="tp-seq">' + counts.map((n) => '<span class="bz-cell tp-seqcell">' + dotsHTML(n) + '</span>').join('') + QBOX + '</div>',
    options: [opt(correct), ...distractors.map(opt)], answer: 0, explain,
    verify: { type: 'dots', counts, correct },
  };
}
export function qOddNum(nums, rule, explain) {
  return {
    kind: 'farkli', prompt: 'Hangi sayı diğerlerinden farklı?',
    stem: '', options: nums.map(numHTML), answer: -1, explain,
    verify: { type: 'oddnum', nums, rule },
  };
}
export function qOddPoly(base, opts, explain) {
  return {
    kind: 'farkli', prompt: 'Bu şekillerden dördü aynı şeklin döndürülmüş hâli. Hangisi farklı?',
    stem: '', options: opts.map((cells) => ({ key: 'p:' + ckey(cells), html: polyHTML(cells) })),
    answer: -1, explain, verify: { type: 'oddpoly', base, opts },
  };
}
export function qMirror(g, opts, explain) {
  return {
    kind: 'ayna', prompt: 'Şeklin sağ tarafına bir ayna koyarsak aynada nasıl görünür?',
    stem: '<div class="tp-mirror">' + gridHTML(g, 40) + '<span class="tp-ayna" aria-hidden="true">ayna</span></div>',
    options: opts.map((o) => gridOpt(o)), answer: -1, explain,
    verify: { type: 'grid', expect: gkey(mirrorH(g)), opts: opts.map(gkey) },
  };
}
export function qRotate(g, opts, explain, dir = 'cw') {
  const f = dir === 'cw' ? rotCW : rotCCW;
  const cw = dir === 'cw';
  const icon = '<svg viewBox="0 0 48 48" width="44" height="44"><path d="' + (cw ? 'M12 30 A14 14 0 1 0 16 12' : 'M36 30 A14 14 0 1 1 32 12') + '" fill="none" stroke="var(--bz-s)" stroke-width="3.5" stroke-linecap="round"/><path d="' + (cw ? 'M8 8 L17 12 L12 20 Z' : 'M40 8 L31 12 L36 20 Z') + '" fill="var(--bz-s)"/></svg>';
  return {
    kind: 'dondurme', prompt: cw ? 'Şekli saat yönünde çeyrek tur döndürürsek hangisini elde ederiz?' : 'Şekli saat yönünün tersine çeyrek tur döndürürsek hangisini elde ederiz?',
    stem: '<div class="tp-rot">' + gridHTML(g, 40) + '<span class="tp-rotlbl" aria-hidden="true">' + icon + '<b>¼ tur</b></span></div>',
    options: opts.map((o) => gridOpt(o)), answer: -1, explain,
    verify: { type: 'grid', expect: gkey(f(g)), opts: opts.map(gkey) },
  };
}
export function qArrow(dirs, correct, distractors, explain, color = 'o') {
  const opt = (d) => figOpt(AR(d, color));
  return {
    kind: 'dondurme', prompt: 'Ok her adımda aynı miktarda dönüyor. Soru işaretinin yerine hangisi gelmeli?',
    stem: seqHTML(dirs.map((d) => AR(d, color))),
    options: [opt(correct), ...distractors.map(opt)], answer: 0, explain,
    verify: { type: 'arrow', dirs, correct },
  };
}
/** Tablo: rows[i][j] = {shape,color,count} ya da null (soru işareti). */
export function qTable(rows, correct, distractors, explain, verify) {
  const draw = (c, size) => (c.count && c.count > 1 ? multiHTML(c, c.count, size + 10) : fig(c, size));
  const cell = (c) => (c ? '<span class="bz-cell tp-tcell">' + draw(c, 62) + '</span>' : '<span class="bz-cell q tp-tcell">?</span>');
  const n = rows[0].length;
  const opt = (c) => ({ key: 'm:' + c.shape + ':' + c.color + ':' + (c.count || 1), html: draw(c, 62) });
  return {
    kind: 'tablo', prompt: 'Tablodaki boş yere hangisi gelmeli?',
    stem: '<div class="tp-table" style="--n:' + n + '">' + rows.flat().map(cell).join('') + '</div>',
    options: [opt(correct), ...distractors.map(opt)], answer: 0, explain,
    verify: { ...verify, rows, correct: opt(correct).key },
  };
}
export function qEq(rows, syms, correct, distractors, explain) {
  return {
    kind: 'sifre', prompt: 'Her şekil bir sayının yerini tutuyor. Soru işaretinin yerine hangi sayı gelmeli?',
    stem: eqsHTML(rows), options: [correct, ...distractors].map(numHTML), answer: 0, explain,
    verify: { type: 'eq', rows, syms, correct },
  };
}
export function qWord(word, code, ask, correct, distractors, explain) {
  return {
    kind: 'sifre', prompt: word + ' kelimesi ' + code + ' diye şifrelenmiş. Aynı şifreyle “' + ask + '” nasıl yazılır?',
    stem: lettersHTML(word, code), options: [correct, ...distractors].map(numHTML), answer: 0, explain,
    verify: { type: 'word', word, code: String(code), ask, correct: String(correct) },
  };
}
export function qSame(g, opts, explain) {
  return {
    kind: 'dikkat', prompt: 'Hangisi yukarıdaki şeklin tıpatıp aynısı?',
    stem: '<div class="tp-center">' + gridHTML(g, 36) + '</div>', options: opts.map((o) => gridOpt(o, 24)), answer: -1, explain,
    verify: { type: 'grid', expect: gkey(g), opts: opts.map(gkey) },
  };
}
export function qCount(items, target, prompt, correct, distractors, explain) {
  return {
    kind: 'dikkat', prompt, stem: '<div class="tp-center">' + sceneHTML(items) + '</div>',
    options: [correct, ...distractors].map(numHTML), answer: 0, explain,
    verify: { type: 'count', items: items.map((i) => ({ shape: i.shape, color: i.color })), target, correct },
  };
}
export function qLogic(rows, chain, correct, distractors, explain, ask) {
  return {
    kind: 'mantik', prompt: 'Eşitliklere göre 1 ' + ask.one + ' kaç ' + ask.unit + ' eder?',
    stem: eqsHTML(rows), options: [correct, ...distractors].map(numHTML), answer: 0, explain,
    verify: { type: 'logic', chain, correct },
  };
}
export function qNumSeq(seq, correct, distractors, explain) {
  return {
    kind: 'sayi', prompt: 'Sayılar bir kurala göre sıralanmış. Soru işaretinin yerine hangi sayı gelmeli?',
    stem: '<div class="tp-seq tp-numseq">' + seq.map((n) => '<span class="tp-ncell">' + n + '</span>').join('') + '<span class="tp-ncell q">?</span></div>',
    options: [correct, ...distractors].map(numHTML), answer: 0, explain,
    verify: { type: 'numseq', seq, correct },
  };
}

/* ======================================================================
   TABLET PROVASI 1
   ====================================================================== */
const P1 = [
  // 1 Örüntü: şekil sırayla değişir, renk üçlü döngü
  qSeq(
    [S('circle', 'r'), S('square', 'b'), S('circle', 'g'), S('square', 'r'), S('circle', 'b'), S('square', 'g')],
    S('circle', 'r'), [S('square', 'r'), S('circle', 'b'), S('circle', 'g')],
    'Şekiller sırayla değişiyor: daire, kare, daire, kare… Sıradaki şekil daire olmalı. Renkler ise üçlü bir döngüyle ilerliyor: kırmızı, mavi, yeşil, kırmızı, mavi, yeşil… Sıradaki renk kırmızı. Cevap: kırmızı daire.',
    { shape: ['circle', 'square'], color: ['r', 'b', 'g'] },
  ),
  // 2 Farklı olanı bul: 5'in katları
  qOddNum([45, 20, 33, 15, 50], { kind: 'multiple', of: 5 },
    '45, 20, 15 ve 50 sayıları 5’e kalansız bölünür; hepsi 5’in katıdır ve 0 ya da 5 ile biter. 33 ise 3 ile biter ve 5’in katı değildir. Farklı olan 33’tür.'),
  // 3 Ayna
  qMirror(
    ['rb.', '.b.', '.gg'],
    [['.br', '.b.', 'gg.'], ['rb.', '.b.', '.gg'], ['.gg', '.b.', 'rb.'], ['gg.', '.b.', '.br']],
    'Ayna sağ tarafta olduğu için şekil sağdan sola ters çevrilir: sağdaki sütun aynada sola, soldaki sütun sağa geçer. Üst satır “kırmızı, mavi, boş” iken aynada “boş, mavi, kırmızı” olur. Alt satırdaki iki yeşil kare de sola geçer. Orta satır değişmez, çünkü yalnızca ortada mavi kare var.',
  ),
  // 4 Döndürme
  qRotate(
    ['yy.', '.g.', 'b..'],
    [['b.y', '.gy', '...'], ['.yy', '.g.', '..b'], ['...', 'yg.', 'y.b'], ['..b', '.g.', '.yy']],
    'Saat yönünde çeyrek tur dönünce üst satır sağ sütuna geçer: üstteki iki sarı kare sağ sütunda alt alta gelir (üstteki sarı en alta iner). Sol alttaki mavi kare sol üst köşeye gider. Ortadaki yeşil kare yerinde kalır. Ayna görüntüsü ya da ters yöne dönüş doğru değildir.',
  ),
  // 5 Tablo: sayı artışı
  qTable(
    [[1, 2, 3].map((n) => ({ shape: 'triangle', color: 'b', count: n })), [1, 2, 3].map((n) => ({ shape: 'square', color: 'r', count: n })), [{ shape: 'heart', color: 'g', count: 1 }, { shape: 'heart', color: 'g', count: 2 }, null]],
    { shape: 'heart', color: 'g', count: 3 }, [{ shape: 'heart', color: 'g', count: 2 }, { shape: 'heart', color: 'g', count: 4 }, { shape: 'triangle', color: 'b', count: 3 }],
    'Her satırda soldan sağa şekil sayısı birer artıyor: 1, 2, 3. Üçüncü satırda 1 kalp, 2 kalp var; sıradaki kutuda 3 yeşil kalp olmalı.',
    { type: 'count-table' },
  ),
  // 6 Şifreleme: denklem
  qEq(
    [['tri', '+', 'tri', '=', '6'], ['tri', '+', 'ci', '=', '8'], ['ci', '+', 'sq', '=', '10'], ['tri', '+', 'ci', '+', 'sq', '=', '?']],
    ['tri', 'ci', 'sq'], 13, [11, 12, 14],
    'Üçgen + üçgen = 6 olduğuna göre üçgen 3’tür. Üçgen + daire = 8 ise daire 5’tir. Daire + kare = 10 ise kare 5’tir. Son satır: 3 + 5 + 5 = 13.',
  ),
  // 7 Farklı olanı bul: poliomino
  qOddPoly(
    [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
    [
      [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
      [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1]],
      [[1, 0], [1, 1], [1, 2], [0, 3], [1, 3]],
      [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3]],
      [[3, 0], [0, 1], [1, 1], [2, 1], [3, 1]],
    ],
    'Diğer dört şekil aynı “L” şeklinin döndürülmüş hâlleridir; şekli çevirmeden, yalnızca döndürerek üst üste oturtabilirsin. Farklı olan ise bu şeklin aynadaki görüntüsüdür: kısa ayağı ters yöne uzanır. Döndürerek onu diğerlerine benzetemezsin.',
  ),
  // 8 Dikkat: tıpatıp aynısı
  qSame(
    ['b.r.', '.g.b', 'r..g', '.b.r'],
    [['b.r.', '.g.b', 'r..b', '.b.r'], ['b.r.', '.g.b', 'r..g', '.b.r'], ['.br.', '.g.b', 'r..g', '.b.r'], ['b.r.', '.g.b', 'r..g', 'r.b.']],
    'Modeldeki kareleri satır satır karşılaştır. Bir seçenekte üçüncü satırın sonundaki kare yeşil değil mavi. Başka bir seçenekte ilk satırdaki mavi ile yanındaki boş yer değişmiş. Bir diğerinde son satırın ilk karesi kırmızı olmuş. Doğru seçenek modelin tıpatıp aynısıdır.',
  ),
  // 9 Mantık
  qLogic(
    [['sq', '=', 'st', 'st', 'st'], ['st', '=', 'ci', 'ci'], ['sq', '=', '?', 'ci']],
    [['sq', 'st', 3], ['st', 'ci', 2]], 6, [5, 4, 3], '1 kare = 3 yıldız. 1 yıldız = 2 daire olduğuna göre 3 yıldız = 3 × 2 = 6 daire eder. Yani 1 kare 6 daire eder.',
    { one: 'kare', unit: 'daire' },
  ),
  // 10 Şifreleme: kelime
  qWord('KAPI', '7391', 'PAK', '937', ['973', '397', '793'],
    'KAPI = 7391 olduğuna göre K = 7, A = 3, P = 9, İ = 1. PAK harfleri sırayla P, A, K yani 9, 3, 7 olur. Cevap: 937.'),
  // 11 Tablo: şekil × renk
  qTable(
    [[S('circle', 'r'), S('triangle', 'b'), S('square', 'g')], [S('square', 'b'), S('circle', 'g'), S('triangle', 'r')], [S('triangle', 'g'), null, S('circle', 'b')]],
    S('square', 'r'), [S('square', 'g'), S('triangle', 'r'), S('circle', 'r')],
    'Her satırda ve her sütunda daire, üçgen ve kare birer kez bulunuyor; kırmızı, mavi ve yeşil de birer kez. Boş kutunun satırında üçgen ve daire var, eksik şekil kare. Sütununda mavi ve yeşil var, eksik renk kırmızı. Cevap: kırmızı kare.',
    { type: 'latin' },
  ),
  // 12 Ok dönüşü
  qArrow(['right', 'down', 'left', 'up', 'right'], 'down', ['left', 'up', 'right'],
    'Ok her adımda saat yönünde çeyrek tur dönüyor: sağa, aşağı, sola, yukarı, sağa. Sağa bakan ok bir kez daha dönünce aşağı bakar. Cevap: aşağı bakan ok.', 'b'),
  // 13 Tablo: şekil × renk
  qTable(
    [[S('star', 'y'), S('heart', 'p'), S('diamond', 'b')], [S('diamond', 'p'), S('star', 'b'), S('heart', 'y')], [null, S('diamond', 'y'), S('star', 'p')]],
    S('heart', 'b'), [S('heart', 'y'), S('diamond', 'b'), S('star', 'b')],
    'Her satırda ve her sütunda yıldız, kalp ve baklava birer kez; sarı, mor ve mavi de birer kez var. Üçüncü satırda baklava ve yıldız var, eksik şekil kalp. İlk sütunda sarı ve mor var, eksik renk mavi. Cevap: mavi kalp.',
    { type: 'latin' },
  ),
  // 14 Döndürme
  qRotate(
    ['r..', 'rb.', '.bb'],
    [['.rr', 'bb.', 'b..'], ['r..', 'rb.', '.bb'], ['..r', '.br', 'bb.'], ['..b', '.bb', 'rr.']],
    'Saat yönünde çeyrek tur dönünce sol üst köşedeki kırmızı kare sağ üst köşeye gider; ikinci satırdaki kırmızı kare de üst satıra, onun yanına gelir. Böylece üst satır “boş, kırmızı, kırmızı” olur. İkinci satırdaki mavi ve alt satırdaki iki mavi kare sol tarafa yerleşir.',
  ),
  // 15 Mantık
  qLogic(
    [['he', '=', 'tri', 'tri'], ['tri', '=', 'sq', 'sq', 'sq'], ['he', '=', '?', 'sq']],
    [['he', 'tri', 2], ['tri', 'sq', 3]], 6, [5, 7, 8], '1 kalp = 2 üçgen. 1 üçgen = 3 kare olduğuna göre 2 üçgen = 2 × 3 = 6 kare eder. Yani 1 kalp 6 kare eder.',
    { one: 'kalp', unit: 'kare' },
  ),
  // 16 Şifreleme: kelime
  qWord('KALE', '4815', 'ELA', '518', ['581', '158', '815'],
    'KALE = 4815 olduğuna göre K = 4, A = 8, L = 1, E = 5. ELA harfleri sırayla E, L, A yani 5, 1, 8 olur. Cevap: 518.'),
  // 17 Nokta dizisi
  qDots([1, 2, 3, 4, 5], 6, [5, 7, 4],
    'Her kutuda bir öncekinden bir fazla nokta var: 1, 2, 3, 4, 5. Sıradaki kutuda 6 nokta olmalı.'),
  // 18 Sayı örüntüsü
  qNumSeq([3, 6, 12, 24], 48, [36, 42, 30],
    'Her sayı bir öncekinin 2 katı: 3 × 2 = 6, 6 × 2 = 12, 12 × 2 = 24. Sıradaki sayı 24 × 2 = 48.'),
  // 19 Dikkat: sayma
  qCount(
    [
      { shape: 'triangle', color: 'g', x: 40, y: 40 }, { shape: 'circle', color: 'r', x: 110, y: 35 }, { shape: 'triangle', color: 'b', x: 180, y: 45 },
      { shape: 'square', color: 'y', x: 255, y: 35 }, { shape: 'triangle', color: 'r', x: 300, y: 80 },
      { shape: 'circle', color: 'b', x: 55, y: 110 }, { shape: 'triangle', color: 'g', x: 125, y: 115 }, { shape: 'star', color: 'y', x: 195, y: 110 },
      { shape: 'triangle', color: 'g', x: 265, y: 120 },
      { shape: 'square', color: 'b', x: 40, y: 190 }, { shape: 'triangle', color: 'r', x: 110, y: 195 }, { shape: 'circle', color: 'g', x: 180, y: 200 },
      { shape: 'star', color: 'b', x: 245, y: 190 }, { shape: 'triangle', color: 'g', x: 300, y: 205 },
    ],
    { shape: 'triangle', color: 'g' }, 'Resimde kaç tane yeşil üçgen var?', 4, [3, 5, 6],
    'Yalnızca yeşil ve üçgen olanları say: sol üstte 1, ortada 2 (ortadaki ve sağdaki), sağ altta 1. Mavi üçgen ile kırmızı üçgenler yeşil olmadığı için sayılmaz. Toplam 4 yeşil üçgen var.',
  ),
  // 20 Sayı örüntüsü
  qNumSeq([4, 7, 10, 13], 16, [15, 17, 18],
    'Her adımda sayıya 3 ekleniyor: 4, 7, 10, 13. Sıradaki sayı 13 + 3 = 16.'),
];

/* ======================================================================
   TABLET PROVASI 2 (biraz daha zor)
   ====================================================================== */
const P2 = [
  // 1 Örüntü: şekil üçlü döngü, renk ikişerli
  qSeq(
    [S('star', 'p'), S('heart', 'p'), S('diamond', 'y'), S('star', 'y'), S('heart', 'b'), S('diamond', 'b')],
    S('star', 'o'), [S('star', 'b'), S('heart', 'o'), S('diamond', 'o')],
    'Şekiller üçlü döngüyle ilerliyor: yıldız, kalp, baklava, yıldız, kalp, baklava… Sıradaki şekil yıldız. Renkler ise ikişer ikişer değişiyor: mor, mor, sarı, sarı, mavi, mavi… Sıradaki renk turuncu olmalı (turuncu, turuncu). Cevap: turuncu yıldız.',
    { shape: ['star', 'heart', 'diamond'], color: ['p', 'p', 'y', 'y', 'b', 'b', 'o', 'o'] },
  ),
  // 2 Farklı olanı bul: rakamları toplamı
  qOddNum([24, 51, 42, 35, 33], { kind: 'digitsum', of: 6 },
    'Rakamları topla: 2 + 4 = 6, 5 + 1 = 6, 4 + 2 = 6, 3 + 5 = 8, 3 + 3 = 6. Diğerlerinin rakamları toplamı 6 iken 35’in rakamları toplamı 8’dir. Farklı olan 35’tir.'),
  // 3 Ayna
  qMirror(
    ['..y', 'pb.', 'p.g'],
    [['y..', '.bp', 'g.p'], ['..y', 'pb.', 'p.g'], ['p.g', 'pb.', '..y'], ['g.p', '.bp', 'y..']],
    'Ayna sağda olduğu için sütunlar sağdan sola ters çevrilir. Sağ üstteki sarı kare aynada sol üste geçer. Orta satırdaki mor ve mavi kareler yer değiştirir: mavi sola, mor sağa gelir. Alt satırda soldaki mor sağa, sağdaki yeşil sola geçer.',
  ),
  // 4 Döndürme: saat yönünün tersine
  qRotate(
    ['..o', 'bb.', 'b.g'],
    [['o.g', '.b.', '.bb'], ['bb.', '.b.', 'g.o'], ['..o', 'bb.', 'b.g'], ['g.b', '.bb', 'o..']],
    'Saat yönünün tersine çeyrek tur dönünce sağ sütun üst satıra geçer: sağ üstteki turuncu kare sol üste, sağ alttaki yeşil kare sağ üste gelir. Alttaki mavi kare sağ sütunun ortasına, ortadaki mavi kareler ise orta sütunda alt alta yerleşir. Saat yönünde dönüş ya da yarım tur doğru değildir.',
    'ccw',
  ),
  // 5 Tablo: sayı azalışı, eksik kutu ortada
  qTable(
    [[4, 3, 2].map((n) => ({ shape: 'circle', color: 'b', count: n })), [4, 3, 2].map((n) => ({ shape: 'star', color: 'y', count: n })), [{ shape: 'diamond', color: 'p', count: 4 }, null, { shape: 'diamond', color: 'p', count: 2 }]],
    { shape: 'diamond', color: 'p', count: 3 }, [{ shape: 'diamond', color: 'p', count: 4 }, { shape: 'diamond', color: 'p', count: 2 }, { shape: 'star', color: 'y', count: 3 }],
    'Her satırda soldan sağa şekil sayısı birer azalıyor: 4, 3, 2. Üçüncü satırda ilk kutuda 4, son kutuda 2 mor baklava var. Ortadaki kutuda 3 mor baklava olmalı.',
    { type: 'count-table' },
  ),
  // 6 Şifreleme: denklem
  qEq(
    [['di', '+', 'di', '+', 'di', '=', '12'], ['di', '+', 'he', '=', '9'], ['he', '+', 'st', '+', 'st', '=', '11'], ['di', '+', 'he', '+', 'st', '=', '?']],
    ['di', 'he', 'st'], 12, [10, 11, 13],
    'Üç baklava 12 ise baklava 4’tür. Baklava + kalp = 9 ise kalp 5’tir. Kalp + yıldız + yıldız = 11, yani 5 + iki yıldız = 11; iki yıldız 6, bir yıldız 3’tür. Son satır: 4 + 5 + 3 = 12.',
  ),
  // 7 Farklı olanı bul: poliomino
  qOddPoly(
    [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
    [
      [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
      [[1, 0], [0, 1], [1, 1], [2, 1], [2, 2]],
      [[0, 0], [1, 0], [1, 1], [2, 1], [1, 2]],
      [[1, 0], [1, 1], [2, 1], [0, 2], [1, 2]],
      [[0, 0], [0, 1], [1, 1], [2, 1], [1, 2]],
    ],
    'Diğer dört şekil aynı şeklin döndürülmüş hâlleridir. Farklı olan ise bu şeklin aynadaki görüntüsüdür; üstteki ve soldaki çıkıntılar ters tarafta kalır. Onu döndürerek diğerlerine benzetemezsin.',
  ),
  // 8 Dikkat: tıpatıp aynısı
  qSame(
    ['.py.', 'b..g', '.r.p', 'y.b.'],
    [['.py.', 'b..g', '.r.p', 'y.b.'], ['.py.', 'b..g', '.r.p', '.yb.'], ['.yp.', 'b..g', '.r.p', 'y.b.'], ['.py.', 'b..g', '.p.r', 'y.b.']],
    'Modeli satır satır karşılaştır. Bir seçenekte son satır bir kare sağa kaymış. Başka bir seçenekte ilk satırdaki mor ile sarı yer değiştirmiş. Bir diğerinde üçüncü satırdaki kırmızı ile mor yer değiştirmiş. Doğru seçenek modelin tıpatıp aynısıdır.',
  ),
  // 9 Mantık
  qLogic(
    [['di', '=', 'ci', 'ci'], ['ci', '=', 'he', 'he', 'he'], ['di', '=', '?', 'he']],
    [['di', 'ci', 2], ['ci', 'he', 3]], 6, [5, 8, 3], '1 baklava = 2 daire. 1 daire = 3 kalp olduğuna göre 2 daire = 2 × 3 = 6 kalp eder. Yani 1 baklava 6 kalp eder.',
    { one: 'baklava', unit: 'kalp' },
  ),
  // 10 Şifreleme: kelime
  qWord('ÇİLEK', '62943', 'KEK', '343', ['434', '349', '443'],
    'ÇİLEK = 62943 olduğuna göre Ç = 6, İ = 2, L = 9, E = 4, K = 3. KEK harfleri sırayla K, E, K yani 3, 4, 3 olur. Cevap: 343.'),
  // 11 Tablo: şekil × renk, eksik kutu ortada
  qTable(
    [[S('hex', 'o'), S('star', 'g'), S('circle', 'p')], [null, S('circle', 'o'), S('hex', 'g')], [S('circle', 'g'), S('hex', 'p'), S('star', 'o')]],
    S('star', 'p'), [S('star', 'o'), S('hex', 'p'), S('circle', 'p')],
    'Her satırda ve her sütunda altıgen, yıldız ve daire birer kez; turuncu, yeşil ve mor da birer kez var. İkinci satırda daire ve altıgen var, eksik şekil yıldız. İlk sütunda turuncu ve yeşil var, eksik renk mor. Cevap: mor yıldız.',
    { type: 'latin' },
  ),
  // 12 Ok dönüşü: yarım tur
  qArrow(['up', 'down', 'up', 'down', 'up'], 'down', ['up', 'right', 'left'],
    'Ok her adımda yarım tur dönüyor: yukarı, aşağı, yukarı, aşağı, yukarı. Yukarı bakan ok yarım tur dönünce aşağı bakar. Cevap: aşağı bakan ok.', 'r'),
  // 13 Tablo: şekil × renk
  qTable(
    [[S('triangle', 'g'), S('diamond', 'r'), S('heart', 'y')], [S('heart', 'r'), S('triangle', 'y'), S('diamond', 'g')], [S('diamond', 'y'), S('heart', 'g'), null]],
    S('triangle', 'r'), [S('triangle', 'g'), S('diamond', 'r'), S('heart', 'r')],
    'Her satırda ve her sütunda üçgen, baklava ve kalp birer kez; yeşil, kırmızı ve sarı da birer kez var. Üçüncü satırda baklava ve kalp var, eksik şekil üçgen. Son sütunda sarı ve yeşil var, eksik renk kırmızı. Cevap: kırmızı üçgen.',
    { type: 'latin' },
  ),
  // 14 Döndürme 4x4
  qRotate(
    ['p..y', '.b..', '.b.r', '....'],
    [['...p', '.bb.', '....', '.r.y'], ['y.r.', '....', '.bb.', 'p...'], ['p..y', '.b..', '.b.r', '....'], ['....', 'r.b.', '..b.', 'y..p']],
    'Saat yönünde çeyrek tur dönünce sol üstteki mor kare sağ üst köşeye, sağ üstteki sarı kare sağ alt köşeye gider. İkinci sütunda alt alta duran iki mavi kare, ikinci satırda yan yana gelir. Üçüncü satırdaki kırmızı kare en alt satıra, ikinci sütuna iner.',
  ),
  // 15 Mantık: üç adımlı
  qLogic(
    [['st', '=', 'sq', 'sq'], ['sq', '=', 'tri', 'tri'], ['tri', '=', 'ci', 'ci'], ['st', '=', '?', 'ci']],
    [['st', 'sq', 2], ['sq', 'tri', 2], ['tri', 'ci', 2]], 8, [6, 4, 10], '1 yıldız = 2 kare. 2 kare = 4 üçgen. 4 üçgen = 8 daire. Yani 1 yıldız 8 daire eder.',
    { one: 'yıldız', unit: 'daire' },
  ),
  // 16 Şifreleme: kelime
  qWord('KİTAP', '59148', 'PATİK', '84195', ['81495', '48195', '84591'],
    'KİTAP = 59148 olduğuna göre K = 5, İ = 9, T = 1, A = 4, P = 8. PATİK harfleri sırayla P, A, T, İ, K yani 8, 4, 1, 9, 5 olur. Cevap: 84195.'),
  // 17 Nokta dizisi: +2, -1
  qDots([2, 4, 3, 5, 4], 6, [5, 3, 7],
    'Nokta sayısı sırayla 2 artıyor, sonra 1 azalıyor: 2, 4 (+2), 3 (−1), 5 (+2), 4 (−1). Sıradaki adım +2 olduğu için 4 + 2 = 6 nokta olmalı.'),
  // 18 Sayı örüntüsü: artan fark
  qNumSeq([2, 3, 5, 8, 12], 17, [16, 15, 18],
    'Eklenen sayı her adımda bir artıyor: 2 + 1 = 3, 3 + 2 = 5, 5 + 3 = 8, 8 + 4 = 12. Sıradaki adımda 5 eklenir: 12 + 5 = 17.'),
  // 19 Dikkat: sayma
  qCount(
    [
      { shape: 'star', color: 'b', x: 40, y: 40 }, { shape: 'circle', color: 'b', x: 105, y: 35 }, { shape: 'star', color: 'r', x: 170, y: 40 },
      { shape: 'square', color: 'b', x: 235, y: 35 }, { shape: 'star', color: 'b', x: 295, y: 45 },
      { shape: 'triangle', color: 'y', x: 55, y: 110 }, { shape: 'star', color: 'g', x: 120, y: 115 }, { shape: 'circle', color: 'r', x: 185, y: 110 },
      { shape: 'star', color: 'b', x: 250, y: 115 }, { shape: 'diamond', color: 'b', x: 305, y: 120 },
      { shape: 'star', color: 'y', x: 40, y: 195 }, { shape: 'circle', color: 'g', x: 110, y: 200 }, { shape: 'star', color: 'b', x: 175, y: 195 },
      { shape: 'square', color: 'r', x: 240, y: 200 }, { shape: 'star', color: 'b', x: 300, y: 190 },
    ],
    { shape: 'star', color: 'b' }, 'Resimde kaç tane mavi yıldız var?', 5, [4, 6, 7],
    'Yalnızca mavi ve yıldız olanları say: üst sırada 2 (soldaki ve sağdaki), orta sırada 1, alt sırada 2. Mavi daire, mavi kare ve mavi baklava yıldız değildir; kırmızı, yeşil ve sarı yıldızlar da mavi değildir. Toplam 5 mavi yıldız var.',
  ),
  // 20 Sayı örüntüsü: bölerek
  qNumSeq([96, 48, 24, 12], 6, [8, 4, 10],
    'Her sayı bir öncekinin yarısı: 96, 48, 24, 12. Sıradaki sayı 12 ÷ 2 = 6.'),
];

/* ---------------- seçenek sırası: sabit karıştırma ----------------
   Doğru cevap hep A olmasın diye seçenekler sabit bir tohumla karıştırılır; her açılışta aynı sıra gelir. */
function seededShuffle(arr, seed) {
  let s = seed >>> 0;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const a = arr.map((o, i) => ({ o, i }));
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** answer = -1 olan sorularda doğru seçenek veriden hesaplanır. */
function solveIndex(d) {
  const v = d.verify;
  if (v.type === 'grid') return v.opts.indexOf(v.expect);
  if (v.type === 'oddnum' && v.rule.kind === 'even') {
    const odd = v.nums.map((n, i) => (n % 2 === 0 ? -1 : i)).filter((i) => i >= 0);
    return odd.length === 1 ? odd[0] : -1;
  }
  if (v.type === 'oddnum') {
    const ok = v.rule.kind === 'multiple' ? (n) => n % v.rule.of === 0 : (n) => String(n).split('').reduce((a, c) => a + Number(c), 0) === v.rule.of;
    const odd = v.nums.map((n, i) => (ok(n) ? -1 : i)).filter((i) => i >= 0);
    return odd.length === 1 ? odd[0] : -1;
  }
  if (v.type === 'samepoly') {
    const rots = rotationsOf(v.base);
    const same = v.opts.map((c, i) => (rots.has(ckey(c)) ? i : -1)).filter((i) => i >= 0);
    return same.length === 1 ? same[0] : -1;
  }
  if (v.type === 'oddfig') {
    const val = (o) => (v.rule.attr === 'corners' ? o.shape !== 'circle' : o[v.rule.attr]);
    const groups = {};
    v.opts.forEach((o) => { const k = String(val(o)); groups[k] = (groups[k] || 0) + 1; });
    const odd = v.opts.map((o, i) => (groups[String(val(o))] === 1 ? i : -1)).filter((i) => i >= 0);
    return odd.length === 1 ? odd[0] : -1;
  }
  if (v.type === 'oddpoly') {
    const rots = rotationsOf(v.base);
    const odd = v.opts.map((c, i) => (rots.has(ckey(c)) ? -1 : i)).filter((i) => i >= 0);
    return odd.length === 1 ? odd[0] : -1;
  }
  return -1;
}
function arrange(d, seed) {
  const ans = d.answer === -1 ? solveIndex(d) : d.answer;
  const order = seededShuffle(d.options, seed);
  return { ...d, options: order.map((x) => x.o), answer: order.findIndex((x) => x.i === ans) };
}

/* ---------------- dışa açılan API ---------------- */
export const PROVALAR = [
  { id: 'prova1', type: 'tp1', n: 1, title: 'Tablet Provası 1', level: 'orta', levelLabel: 'Orta', blurb: 'Ekrandaki tablet sorularına benzer 20 soru.', defs: P1 },
  { id: 'prova2', type: 'tp2', n: 2, title: 'Tablet Provası 2', level: 'zor', levelLabel: 'Biraz daha zor', blurb: 'Aynı soru tipleri, bir kademe daha zor 20 soru.', defs: P2 },
  { id: 'tam49', type: 'tp3', n: 3, title: 'BİLSEM Tam Deneme (49 soru)', level: 'orta', levelLabel: 'Kolaydan zora', count: 49, startLabel: 'BİLSEM Tam Deneme’yi başlat (49 soru)', blurb: 'Gerçek sınavdaki gibi 49 soru; bu yıl çıktığı bildirilen soru tiplerine göre hazırlandı. Sorular kolaydan zora doğru sıralanır.', get defs() { return tam49(); } },
];
export const PROVA_BY_ID = Object.fromEntries(PROVALAR.map((p) => [p.id, p]));
const findProva = (x) => (typeof x === 'number' ? PROVALAR[x - 1] : PROVA_BY_ID[x] || PROVALAR.find((p) => p.type === x));

function chipHTML(no, kind) {
  return '<div class="tp-head"><span class="tp-no">' + no + '</span><span class="tp-chip">' + escapeHtml(KINDS[kind] || kind) + '</span></div>';
}

/** Prova sorusunu deneme motorunun beklediği öğe biçiminde döndürür. */
export function provaItem(provaId, index) {
  const p = findProva(provaId);
  if (!p || !p.defs[index]) return null;
  const d = arrange(p.defs[index], 1000 * p.n + index * 37 + 11);
  return {
    type: p.type, level: p.level, seed: index, time: PROVA_TIME,
    kind: d.kind, kindName: KINDS[d.kind],
    prompt: d.prompt,
    banner: chipHTML(index + 1, d.kind),
    stem: d.stem,
    options: d.options.map((o) => ({ key: o.key, html: o.html })),
    answer: d.answer,
    explain: d.explain,
    layout: d.options.length === 5 ? 'figs five' : 'figs',
    prova: p.id,
  };
}
export function buildProva(provaId) {
  const p = findProva(provaId);
  return p ? p.defs.map((_, i) => provaItem(p.id, i)) : [];
}
/** Kayıtlı soru tanımından ([tip, seviye, tohum, …]) prova sorusunu yeniden kurar. */
export function restoreProvaQuestion(q) {
  const [type, , seed] = q;
  if (!isProvaType(type)) return null;
  return provaItem(PROVA_TYPES[type].prova, seed >>> 0);
}
