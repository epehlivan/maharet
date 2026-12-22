/**
 * BİLSEM Tam Deneme (49 soru): gerçek tablet ön değerlendirme sınavındaki gibi 49 sabit soru.
 * Soru tipleri, Aralık 2026'da sınava giren öğrencilerden gelen bildirimlere göre ağırlıklandırıldı:
 * örüntü, analoji (benzeşim), matris/tablo, benzerlik, farklılık, ayna/simetri ve parça-bütün öne çıkar;
 * küp yalnızca 2 sorudur (velilerin bir kısmı küp çıkmadığını bildirdi). Sorular kolaydan zora sıralanır.
 * Özgün sorulardır; resmî sınav sorusu değildir. Sorular prova.js'in çizim ve karıştırma altyapısını kullanır.
 * Bu dosya DOM kullanmaz; Node'da da çalışır (scripts/check-provalar.mjs doğrular).
 */
import { CV, svg, f1, escapeHtml } from './core.js';
import {
  COL, S, AR, QBOX, fig, seqHTML, gridHTML, polyHTML, dotsHTML, multiHTML, numHTML, figOpt, gridOpt, gkey,
  mirrorH, mirrorV, rotCW,
  qSeq, qDots, qOddNum, qOddPoly, qMirror, qRotate, qArrow, qTable, qEq, qWord, qSame, qCount, qLogic, qNumSeq,
} from './prova.js';

export const TAM_KINDS = {
  analoji: 'Analoji (benzeşim)',
  benzer: 'Benzerlik (aynısını bul)',
  parca: 'Parça-bütün',
  kup: 'Küp',
};

const cell = (html, cls = '') => '<span class="bz-cell tp-seqcell ' + cls + '">' + html + '</span>';
const draw = (c, size) => (c.count && c.count > 1 ? multiHTML(c, c.count, size + 10) : fig(c, size));
const cOpt = (c, size = 58) => ({ key: 'm:' + c.shape + ':' + c.color + ':' + (c.count || 1) + ':' + (c.rot || 0), html: draw(c, size) });
const relabel = (d, kind) => ({ ...d, kind });

/* ---------------- genel örüntü (dizi) ----------------
   Kural kodu: { t: 'cycle', p } | { t: 'groups', p } | { t: 'alt', a, b } | { t: 'grow' } (öğeler tam sayı) */
export function ruleAt(rule, i) {
  if (rule.t === 'cycle') return rule.p[i % rule.p.length];
  if (rule.t === 'groups') { let k = 0, j = i; while (j >= k + 1) { j -= k + 1; k++; } return rule.p[k % rule.p.length]; }
  if (rule.t === 'pairs') return rule.p[Math.floor(i / 2) % rule.p.length];
  if (rule.t === 'alt') return i % 2 === 0 ? rule.a : rule.b;
  if (rule.t === 'grow') return i + 1;
  return undefined;
}
const dotsOpt = (n) => ({ key: 'd:' + n, html: dotsHTML(n) });
const cntOpt = (c) => ({ key: 'm:' + c.shape + ':' + c.color + ':' + c.count, html: multiHTML(c, c.count, 70) });

/** Genel dizi. kind: oruntu | sayi. mode: fig | dots | count. seq: n eleman, soru n+1. eleman. */
function qPat(kind, mode, seq, rules, correct, distractors, explain) {
  const html = (x, size) => (mode === 'dots' ? dotsHTML(x, size) : mode === 'count' ? multiHTML(x, x.count, size + 12) : fig(x, size));
  const opt = mode === 'dots' ? dotsOpt : mode === 'count' ? cntOpt : (c) => figOpt(c);
  return {
    kind, prompt: mode === 'fig' ? 'Şekiller bir kurala göre sıralanmış. Soru işaretinin yerine hangisi gelmeli?' : 'Kutulardaki sayı bir kurala göre değişiyor. Soru işaretinin yerine hangisi gelmeli?',
    stem: '<div class="tp-seq">' + seq.map((x) => cell(html(x, 56))) + QBOX + '</div>',
    options: [correct, ...distractors].map((o) => opt(o)), answer: 0, explain,
    verify: { type: 'pat', mode, seq, rules, correct: opt(correct).key },
  };
}

/* ---------------- analoji ---------------- */
const ARR = '<span class="tp-arr" aria-hidden="true">→</span>';
function pairRow(a, b, size = 60) {
  return '<div class="tp-arow">' + cell(draw(a, size)) + ARR + (b ? cell(draw(b, size)) : QBOX) + '</div>';
}
/** Şekil benzeşimi: A → B gibi, C → ? */
function qAnalogy(a, b, c, correct, distractors, explain, rule) {
  return {
    kind: 'analoji', prompt: 'İlk iki şekil arasındaki ilişkiyi bul. Aynı ilişkiyle soru işaretinin yerine hangisi gelmeli?',
    stem: '<div class="tp-ana">' + pairRow(a, b) + pairRow(c, null) + '</div>',
    options: [correct, ...distractors].map((o) => cOpt(o)), answer: 0, explain,
    verify: { type: 'analogy', a, b, c, rule, correct: cOpt(correct).key },
  };
}
/** Sayı benzeşimi: a → b gibi, c → ? */
function qNumAnalogy(a, b, c, correct, distractors, explain, op) {
  const n = (x) => '<span class="tp-ncell">' + x + '</span>';
  return {
    kind: 'analoji', prompt: 'İlk iki sayı arasındaki ilişkiyi bul. Aynı ilişkiyle soru işaretinin yerine hangi sayı gelmeli?',
    stem: '<div class="tp-ana"><div class="tp-arow">' + n(a) + ARR + n(b) + '</div><div class="tp-arow">' + n(c) + ARR + '<span class="tp-ncell q">?</span></div></div>',
    options: [correct, ...distractors].map(numHTML), answer: 0, explain,
    verify: { type: 'numanalogy', a, b, c, op, correct },
  };
}

/** İç içe iki sayı dizisi: tek sıralar bir kural, çift sıralar başka kural. */
function qInter(seq, correct, distractors, explain) {
  const d = qNumSeq(seq, correct, distractors, explain);
  return { ...d, verify: { type: 'inter', seq, correct } };
}

/* ---------------- ayna / simetri ---------------- */
function qMirrorV(g, opts, explain) {
  return {
    kind: 'ayna', prompt: 'Şeklin altına bir ayna koyarsak (su yansıması gibi) aynada nasıl görünür?',
    stem: '<div class="tp-mirrorv">' + gridHTML(g, 36) + '<span class="tp-ayna yatay" aria-hidden="true">ayna</span></div>',
    options: opts.map((o) => gridOpt(o)), answer: -1, explain,
    verify: { type: 'grid', expect: gkey(mirrorV(g)), opts: opts.map(gkey) },
  };
}
const AXIS = {
  v: '<line x1="50" y1="4" x2="50" y2="96" stroke="var(--bz-b)" stroke-width="3" stroke-dasharray="6 5"/>',
  h: '<line x1="4" y1="50" x2="96" y2="50" stroke="var(--bz-b)" stroke-width="3" stroke-dasharray="6 5"/>',
};
/** Simetri: yarısı verilmiş şekli kesikli çizgiye göre tamamla. half: gösterilen yarı (eksen yönünde tam). */
function qSym(shown, axis, opts, explain) {
  const full = axis === 'v' ? shown.map((r) => r.split('').reverse().join('')) : shown.slice().reverse();
  return {
    kind: 'ayna', prompt: 'Kesikli çizgi simetri çizgisidir. Şeklin diğer yarısı nasıl olmalı?',
    stem: '<div class="tp-sym' + (axis === 'h' ? ' dikey' : '') + '"><span class="tp-half">' + gridHTML(shown, 34) + '</span><span class="tp-axis" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">' + AXIS[axis] + '</svg></span>' + (axis === 'h' ? QBOX : QBOX) + '</div>',
    options: opts.map((o) => gridOpt(o)), answer: -1, explain,
    verify: { type: 'grid', expect: gkey(full), opts: opts.map(gkey) }, full,
  };
}

/* ---------------- parça-bütün ---------------- */
/** Tam resim (whole) içinden bir parça çıkarılmıştır ('?' hücreler). Çıkan parça hangisi? */
function qPiece(whole, missing, opts, explain) {
  const shown = whole.map((row, r) => row.split('').map((ch, c) => (missing.some(([mr, mc]) => mr === r && mc === c) ? '?' : ch)).join(''));
  const pieceOf = (cells) => {
    const rs = cells.map((p) => p[0]), cs = cells.map((p) => p[1]);
    const r0 = Math.min(...rs), r1 = Math.max(...rs), c0 = Math.min(...cs), c1 = Math.max(...cs);
    const out = [];
    for (let r = r0; r <= r1; r++) { let s = ''; for (let c = c0; c <= c1; c++) s += cells.some(([mr, mc]) => mr === r && mc === c) ? whole[r][c] : ' '; out.push(s); }
    return out;
  };
  const holeHTML = (g, s = 34) => {
    const rows = g.length, cols = g[0].length, pad = 4;
    let out = '<rect x="1" y="1" width="' + (cols * s + pad * 2 - 2) + '" height="' + (rows * s + pad * 2 - 2) + '" rx="6" fill="' + CV.el + '" stroke="' + CV.m + '" stroke-width="2"/>';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = g[r][c], x = pad + c * s, y = pad + r * s;
      if (v === '?') out += '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="' + (s - 4) + '" height="' + (s - 4) + '" fill="' + CV.as + '" stroke="var(--amber)" stroke-width="2" stroke-dasharray="5 3"/>';
      else out += '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="' + (v === '.' ? CV.el : COL[v]) + '" stroke="' + CV.m + '" stroke-width="1"/>';
    }
    return svg(cols * s + pad * 2, rows * s + pad * 2, out);
  };
  const pieceHTML = (p, s = 30) => {
    const rows = p.length, cols = p[0].length, pad = 3;
    let out = '';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = p[r][c];
      if (v === ' ') continue;
      out += '<rect x="' + (pad + c * s) + '" y="' + (pad + r * s) + '" width="' + s + '" height="' + s + '" fill="' + (v === '.' ? CV.el : COL[v]) + '" stroke="' + CV.m + '" stroke-width="1.2"/>';
    }
    return svg(cols * s + pad * 2, rows * s + pad * 2, out);
  };
  const pkey = (p) => p.join('/');
  const pieces = opts.map(pieceOf);
  return {
    kind: 'parca', prompt: 'Resimden kesikli çizgili parça çıkarılmış. Çıkarılan parça hangisi?',
    stem: '<div class="tp-center">' + holeHTML(shown, 34) + '</div>',
    options: pieces.map((p) => ({ key: 'pc:' + pkey(p), html: pieceHTML(p) })), answer: 0, explain,
    verify: { type: 'piece', whole, missing, opts: opts.map((cells) => cells.map((p) => p.join(',')).sort().join(';')), correctCells: missing.map((p) => p.join(',')).sort().join(';'), optsKeys: pieces.map(pkey) },
  };
}

/* ---------------- matris: toplama (üstteki + soldaki) ---------------- */
function qSumTable(rows, explain) {
  let mi = -1, mj = -1;
  rows.forEach((r, i) => r.forEach((v, j) => { if (v === null) { mi = i; mj = j; } }));
  const correct = rows[mi][0] + rows[0][mj];
  const n = (v) => (v === null ? '<span class="tp-ncell q">?</span>' : '<span class="tp-ncell">' + v + '</span>');
  const cand = [correct, correct + 1, correct - 1, rows[mi][0] * rows[0][mj]].filter((v, i, a) => v > 0 && a.indexOf(v) === i).slice(0, 4);
  return {
    kind: 'tablo', prompt: 'Tabloda her kutudaki sayı, o satırın başındaki sayı ile o sütunun başındaki sayının toplamıdır. Soru işaretinin yerine hangi sayı gelmeli?',
    stem: '<div class="tp-sumtab" style="--n:' + rows[0].length + '">' + rows.flat().map(n).join('') + '</div>',
    options: cand.map(numHTML), answer: 0, explain,
    verify: { type: 'sumtable', rows, correct },
  };
}

/* ---------------- farklılık: şekil grupları ---------------- */
function qOddFigs(opts, rule, explain) {
  return {
    kind: 'farkli', prompt: 'Bu şekillerden dördü bir ortak özelliğe sahip. Hangisi farklı?',
    stem: '', options: opts.map((o) => cOpt(o, 56)), answer: -1, explain,
    verify: { type: 'oddfig', opts, rule },
  };
}

/* ---------------- küp ---------------- */
function isoSVG(h, s = 24) {
  const nx = h.length, ny = h[0].length, H = Math.max(...h.flat());
  const c30 = 0.866 * s, s30 = 0.5 * s;
  const P = (x, y, z) => [(x - y) * c30, (x + y) * s30 - z * s];
  const minX = -ny * c30 - 4, maxX = nx * c30 + 4, minY = -H * s - 4, maxY = (nx + ny) * s30 + 4;
  const ox = -minX + 6, oy = -minY + 6;
  const T = ([X, Y]) => f1(X + ox) + ',' + f1(Y + oy);
  const poly = (pts, fill) => '<polygon points="' + pts.map(T).join(' ') + '" fill="' + fill + '" stroke="' + CV.i + '" stroke-width="1.1" stroke-linejoin="round"/>';
  const cubes = [];
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < h[x][y]; z++) cubes.push([x, y, z]);
  cubes.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]) || a[2] - b[2]);
  let out = poly([P(0, 0, 0), P(nx, 0, 0), P(nx, ny, 0), P(0, ny, 0)], CV.bg);
  for (const [x, y, z] of cubes) {
    out += poly([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], CV.el);
    out += poly([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], CV.a);
    out += poly([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], CV.as);
  }
  return svg(Math.ceil(maxX - minX + 12), Math.ceil(maxY - minY + 12), out);
}
function qCube(h, prompt, correct, distractors, explain, hidden) {
  return {
    kind: 'kup', prompt,
    stem: '<div class="tp-center">' + isoSVG(h) + '</div>',
    options: [correct, ...distractors].map(numHTML), answer: 0, explain,
    verify: { type: 'cube', h, hidden: !!hidden, correct },
  };
}

/* ---------------- benzerlik (polyomino: döndürülmüş aynısı) ---------------- */
function qSamePoly(base, opts, explain) {
  return {
    kind: 'benzer', prompt: 'Yukarıdaki şekli döndürebiliriz ama çeviremeyiz. Hangisi bu şeklin aynısıdır?',
    stem: '<div class="tp-center">' + polyHTML(base, 28) + '</div>',
    options: opts.map((cells) => ({ key: 'p:' + cells.map((p) => p.join(',')).sort().join('|'), html: polyHTML(cells) })), answer: -1, explain,
    verify: { type: 'samepoly', base, opts },
  };
}

/* ======================================================================
   49 SORU — kolaydan zora
   ====================================================================== */
const rect = (r0, c0, r1, c1) => { const a = []; for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) a.push([r, c]); return a; };

let _tam = null;
/** Sorular ilk istendiğinde kurulur (prova.js ile döngüsel içe aktarma yüzünden). */
export function tam49() {
  if (_tam) return _tam;
  _tam = build();
  return _tam;
}
function build() { return [
  /* ---------- 1-16 kolay ---------- */
  // 1 Örüntü
  qPat('oruntu', 'fig', [S('circle', 'r'), S('square', 'b'), S('circle', 'r'), S('square', 'b'), S('circle', 'r')], { shape: { t: 'cycle', p: ['circle', 'square'] }, color: { t: 'cycle', p: ['r', 'b'] } },
    S('square', 'b'), [S('circle', 'r'), S('square', 'r'), S('circle', 'b')],
    'Şekiller sırayla değişiyor: daire, kare, daire, kare, daire. Sıradaki kare olmalı. Kırmızı daire, mavi kare geliyor; cevap mavi kare.'),
  // 2 Sayı örüntüsü
  qNumSeq([2, 4, 6, 8], 10, [9, 12, 11], 'Sayılar ikişer ikişer artıyor: 2, 4, 6, 8. Sıradaki sayı 8 + 2 = 10.'),
  // 3 Farklı olanı bul
  qOddFigs([S('triangle', 'r'), S('square', 'r'), S('circle', 'b'), S('star', 'r'), S('heart', 'r')], { attr: 'color', same: 'r' },
    'Beş şekilden dördü kırmızı: üçgen, kare, yıldız ve kalp. Daire ise mavi. Rengi farklı olan mavi dairedir.'),
  // 4 Benzerlik
  relabel(qSame(['r.b', '.g.', 'b.r'], [['r.b', '.g.', 'b.r'], ['r.b', '.g.', 'r.b'], ['.rb', '.g.', 'b.r'], ['r.b', '.b.', 'b.r']],
    'Modeli satır satır karşılaştır. Doğru seçenekte bütün kareler modeldeki yerinde ve aynı renkte. Diğerlerinde bir kare farklı: birinde alt satırın ilk karesi kırmızı olmuş, birinde üst satır kaymış, birinde ortadaki yeşil kare mavi olmuş.'), 'benzer'),
  // 5 Analoji: renk değişimi
  qAnalogy(S('circle', 'r'), S('circle', 'b'), S('square', 'r'), S('square', 'b'), [S('square', 'r'), S('circle', 'b'), S('square', 'g')],
    'İlk çiftte kırmızı daire mavi daireye dönüşmüş: şekil aynı kalıyor, renk kırmızıdan maviye değişiyor. Aynı kural kırmızı kareye uygulanınca mavi kare olur.', { kind: 'recolor' }),
  // 6 Tablo
  qTable(
    [[S('star', 'y'), S('star', 'y'), S('star', 'y')], [S('heart', 'r'), S('heart', 'r'), S('heart', 'r')], [S('circle', 'g'), S('circle', 'g'), null]],
    S('circle', 'g'), [S('circle', 'y'), S('star', 'y'), S('heart', 'r')],
    'Her satırda aynı şekil tekrar ediyor: birinci satır sarı yıldız, ikinci satır kırmızı kalp, üçüncü satır yeşil daire. Boş yere yeşil daire gelmeli.', { type: 'latin' }),
  // 7 Örüntü: nokta sayısı
  qPat('oruntu', 'dots', [1, 2, 3, 4], { n: { t: 'grow' } }, 5, [4, 6, 3], 'Nokta sayısı her kutuda bir artıyor: 1, 2, 3, 4. Sıradaki kutuda 5 nokta olmalı.'),
  // 8 Ayna
  qMirror(['r..', 'rb.', 'r..'], [['..r', '.br', '..r'], ['r..', 'rb.', 'r..'], ['..r', '..r', '.br'], ['.br', '..r', '..r']],
    'Ayna sağda olduğu için şekil sağdan sola ters çevrilir. Şekil sağa bakan bir ok gibi; aynada sola bakar. Mavi kare, kırmızı sütunun sağındayken aynada soluna geçer.'),
  // 9 Parça-bütün
  qPiece(['rrbb', 'rrbb', 'ggyy', 'ggyy'], rect(2, 2, 3, 3), [rect(2, 2, 3, 3), rect(2, 0, 3, 1), rect(0, 2, 1, 3), rect(0, 0, 1, 1)],
    'Eksik parça sağ alt köşede, 2×2 büyüklüğünde. Resmin sağ yarısı sarı, alt yarısı da sağda sarı; yani eksik parça 4 sarı kareden oluşur. Yeşil parça sol alttan, mavi parça sağ üstten alınmış olurdu.'),
  // 10 Sayı örüntüsü
  qNumSeq([5, 10, 15, 20], 25, [24, 30, 22], 'Sayılar beşer beşer artıyor: 5, 10, 15, 20. Sıradaki sayı 20 + 5 = 25.'),
  // 11 Farklı olanı bul: çift sayılar
  qOddNum([12, 8, 6, 9, 14], { kind: 'even' }, '12, 8, 6 ve 14 çift sayıdır (2’ye kalansız bölünür). 9 ise tek sayıdır. Farklı olan 9’dur.'),
  // 12 Analoji: sayı
  qNumAnalogy(3, 6, 5, 10, [8, 15, 7], '3 → 6: sayı iki katına çıkmış (3 × 2 = 6). Aynı kural: 5 × 2 = 10.', { kind: 'mul', k: 2 }),
  // 13 Benzerlik
  relabel(qSame(['.y.', 'ygy', '.b.'], [['.y.', 'ygy', '.b.'], ['.y.', 'yby', '.b.'], ['.y.', 'ygy', '.g.'], ['.b.', 'ygy', '.y.']],
    'Ortadaki kare yeşil olmalı; bir seçenekte mavi. Bir seçenekte alttaki kare yeşil olmuş. Bir diğerinde üstteki sarı ile alttaki mavi yer değiştirmiş. Modelin tıpatıp aynısı olan seçenek doğrudur.'), 'benzer'),
  // 14 Döndürme (ok)
  qArrow(['up', 'right', 'down'], 'left', ['up', 'right', 'down'], 'Ok her adımda saat yönünde çeyrek tur dönüyor: yukarı, sağ, aşağı. Sıradaki ok sola bakmalı.'),
  // 15 Tablo: sayı artışı
  qTable(
    [[1, 2, 3].map((n) => ({ shape: 'circle', color: 'b', count: n })), [1, 2, 3].map((n) => ({ shape: 'star', color: 'y', count: n })), [{ shape: 'square', color: 'g', count: 1 }, { shape: 'square', color: 'g', count: 2 }, null]],
    { shape: 'square', color: 'g', count: 3 }, [{ shape: 'square', color: 'g', count: 2 }, { shape: 'square', color: 'g', count: 4 }, { shape: 'star', color: 'y', count: 3 }],
    'Her satırda soldan sağa şekil sayısı birer artıyor: 1, 2, 3. Üçüncü satırda 1 yeşil kare, 2 yeşil kare var; sıradaki kutuda 3 yeşil kare olmalı.', { type: 'count-table' }),
  // 16 Şifreleme: kelime
  qWord('KALE', '5823', 'ELA', '328', ['382', '238', '823'], 'KALE = 5823 olduğuna göre K = 5, A = 8, L = 2, E = 3. ELA harfleri sırayla E, L, A yani 3, 2, 8 olur. Cevap: 328.'),

  /* ---------- 17-34 orta ---------- */
  // 17 Örüntü: iki özellik
  qPat('oruntu', 'fig', [S('triangle', 'g'), S('triangle', 'y'), S('square', 'g'), S('square', 'y'), S('triangle', 'g')], { shape: { t: 'pairs', p: ['triangle', 'square'] }, color: { t: 'cycle', p: ['g', 'y'] } },
    S('triangle', 'y'), [S('square', 'y'), S('triangle', 'g'), S('square', 'g')],
    'Renkler sırayla değişiyor: yeşil, sarı, yeşil, sarı, yeşil; sıradaki sarı. Şekiller ikişer ikişer gidiyor: üçgen, üçgen, kare, kare, üçgen; sıradaki yine üçgen. Cevap: sarı üçgen.'),
  // 18 Analoji: şekil değişimi
  qAnalogy(S('square', 'b'), S('triangle', 'b'), S('square', 'o'), S('triangle', 'o'), [S('square', 'o'), S('triangle', 'b'), S('circle', 'o')],
    'Mavi kare, mavi üçgene dönüşmüş: renk aynı kalıyor, kare üçgen oluyor. Turuncu kareye aynı kural uygulanınca turuncu üçgen olur.', { kind: 'shape', from: 'square', to: 'triangle' }),
  // 19 Ayna: dikey
  qMirrorV(['rr.', '.b.', '..g'], [['..g', '.b.', 'rr.'], ['rr.', '.b.', '..g'], ['.rr', '.b.', 'g..'], ['.gg', '.b.', 'rr.']],
    'Ayna altta olduğu için şekil yukarıdan aşağıya ters çevrilir: üst satır aynada en alta, alt satır en üste geçer. Üstteki iki kırmızı kare aynada en alta, sağ alttaki yeşil kare en üste gelir. Orta satır değişmez.'),
  // 20 Matris
  qTable(
    [[S('circle', 'r'), S('square', 'r'), S('triangle', 'r')], [S('circle', 'b'), S('square', 'b'), S('triangle', 'b')], [S('circle', 'g'), null, S('triangle', 'g')]],
    S('square', 'g'), [S('square', 'b'), S('circle', 'g'), S('triangle', 'g')],
    'Her sütunda aynı şekil var: 1. sütun daire, 2. sütun kare, 3. sütun üçgen. Her satırda aynı renk var: kırmızı, mavi, yeşil. Boş kutu 2. sütunda ve 3. satırda; yeşil kare olmalı.', { type: 'latin' }),
  // 21 Farklı olanı bul: poliomino (L dörtlüsü)
  qOddPoly(
    [[0, 0], [0, 1], [0, 2], [1, 2]],
    [
      [[0, 0], [0, 1], [0, 2], [1, 2]],
      [[0, 0], [1, 0], [2, 0], [0, 1]],
      [[0, 0], [1, 0], [1, 1], [1, 2]],
      [[2, 0], [0, 1], [1, 1], [2, 1]],
      [[1, 0], [1, 1], [0, 2], [1, 2]],
    ],
    'Diğer dört şekil aynı “L” şeklinin döndürülmüş hâlleridir; şekli çevirmeden, yalnızca döndürerek üst üste oturtabilirsin. Farklı olan ise bu L’nin aynadaki görüntüsüdür (ters “L”): kısa ayağı ters yöne uzanır. Döndürerek onu diğerlerine benzetemezsin.',
  ),
  // 22 Benzerlik: döndürülmüş
  qSamePoly([[0, 0], [0, 1], [0, 2], [1, 2]], [[[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 0], [1, 1]]],
    'Model “L” şeklinde: üç kare dikey, altta bir kare sağa uzanıyor. Döndürünce bu L şekli korunur. Doğru seçenek aynı L’nin yan yatmış hâlidir. Diğerlerinden biri L’nin aynadaki görüntüsüdür (ters yöne uzanır), biri farklı bir şekildir, biri de üç karelidir.'),
  // 23 Sayı örüntüsü
  qNumSeq([1, 2, 4, 7, 11], 16, [15, 17, 14], 'Artış miktarı her adımda bir büyüyor: +1, +2, +3, +4. Sıradaki artış +5 olmalı: 11 + 5 = 16.'),
  // 24 Parça-bütün
  qPiece(['rryy', 'rbgy', 'rbgy', 'bbgg'], rect(1, 1, 2, 2), [rect(1, 1, 2, 2), rect(1, 0, 2, 1), rect(0, 1, 1, 2), rect(1, 2, 2, 3)],
    'Eksik parça resmin ortasında, 2×2. İkinci ve üçüncü satıra bak: soldan sağa kırmızı, mavi, yeşil, sarı. Ortadaki iki sütun mavi ve yeşil; iki satırda da aynı. Yani parça solda iki mavi, sağda iki yeşil kareden oluşur.'),
  // 25 Dikkat: sayma
  qCount([
    { shape: 'circle', color: 'r', x: 50, y: 50 }, { shape: 'star', color: 'b', x: 120, y: 45 }, { shape: 'circle', color: 'r', x: 190, y: 55 }, { shape: 'square', color: 'g', x: 260, y: 50 },
    { shape: 'triangle', color: 'y', x: 60, y: 125 }, { shape: 'circle', color: 'b', x: 130, y: 120 }, { shape: 'circle', color: 'r', x: 200, y: 130 }, { shape: 'star', color: 'r', x: 280, y: 120 },
    { shape: 'circle', color: 'r', x: 80, y: 200 }, { shape: 'square', color: 'r', x: 160, y: 195 }, { shape: 'circle', color: 'g', x: 230, y: 200 }, { shape: 'heart', color: 'r', x: 295, y: 195 },
  ], { shape: 'circle', color: 'r' }, 'Resimde kaç tane kırmızı daire var?', 4, [3, 5, 6],
    'Yalnızca kırmızı ve daire olanları say: üst sırada 2, orta sırada 1, alt sırada 1. Mavi daire ve yeşil daire kırmızı değildir; kırmızı yıldız, kare ve kalp de daire değildir. Toplam 4 kırmızı daire.'),
  // 26 Analoji: sayı
  qNumAnalogy(4, 7, 9, 12, [13, 11, 18], '4 → 7: sayıya 3 eklenmiş. Aynı kural: 9 + 3 = 12.', { kind: 'add', k: 3 }),
  // 27 Simetri
  qSym(['r.', 'rb', '..', '.g'], 'v', [['.r', 'br', '..', 'g.'], ['r.', 'rb', '..', '.g'], ['.g', '..', 'rb', 'r.'], ['rr', 'bb', '..', '.g']],
    'Simetri çizgisinin sağındaki yarı, sol yarının aynadaki görüntüsüdür. Sol yarıda üst satırda solda kırmızı, ikinci satırda kırmızı ve mavi, alt satırda sağda yeşil var. Sağ yarıda bunlar ters sırada olur: üstte sağda kırmızı, ikinci satırda mavi sonra kırmızı, altta solda yeşil.'),
  // 28 Şifreleme: denklem
  qEq([['st', '+', 'st', '=', '8'], ['st', '+', 'he', '=', '9'], ['he', '+', 'di', '=', '11'], ['st', '+', 'he', '+', 'di', '=', '?']], ['st', 'he', 'di'], 15, [13, 14, 16],
    'Yıldız + yıldız = 8 ise yıldız 4’tür. Yıldız + kalp = 9 ise kalp 5’tir. Kalp + baklava = 11 ise baklava 6’dır. Son satır: 4 + 5 + 6 = 15.'),
  // 29 Örüntü: şekil sayısı
  qPat('oruntu', 'count', [1, 2, 3, 4].map((n) => ({ shape: 'triangle', color: 'b', count: n })), { n: { t: 'grow' } },
    { shape: 'triangle', color: 'b', count: 5 }, [{ shape: 'triangle', color: 'b', count: 4 }, { shape: 'triangle', color: 'b', count: 6 }, { shape: 'triangle', color: 'b', count: 3 }],
    'Her kutuda üçgen sayısı bir artıyor: 1, 2, 3, 4. Sıradaki kutuda 5 mavi üçgen olmalı.'),
  // 30 Küp
  qCube([[2, 1], [1, 1]], 'Bu yapıda toplam kaç küp vardır? (Havada duran küp yoktur.)', 5, [4, 6, 3],
    'Arka köşede üst üste 2 küp var; diğer üç sütunda birer küp. 2 + 1 + 1 + 1 = 5 küp.', false),
  // 31 Farklı olanı bul
  qOddFigs([S('triangle', 'r'), S('square', 'b'), S('circle', 'g'), S('star', 'b'), S('heart', 'y')], { attr: 'corners' },
    'Dikkat: daire, köşesi olmayan tek şekildir. Üçgenin 3, karenin 4, yıldızın 10 köşesi vardır; kalbin de sivri bir ucu vardır. Köşesi olmayan farklı şekil dairedir.'),
  // 32 Mantık
  qLogic([['he', '=', 'di', 'di'], ['di', '=', 'ci', 'ci', 'ci'], ['he', '=', '?', 'ci']], [['he', 'di', 2], ['di', 'ci', 3]], 6, [5, 3, 8],
    '1 kalp = 2 baklava. 1 baklava = 3 daire olduğuna göre 2 baklava = 2 × 3 = 6 daire eder. Yani 1 kalp 6 daire eder.', { one: 'kalp', unit: 'daire' }),
  // 33 Döndürme
  qRotate(['g..', 'gb.', '.rr'], [['.gg', 'rb.', 'r..'], ['..r', '.br', 'gg.'], ['rr.', '.bg', '..r'], ['.gg', '.b.', 'rr.']],
    'Saat yönünde çeyrek tur dönünce sol sütun üst satıra geçer. Sol sütunda üstte ve ortada iki yeşil kare var; bunlar üst satırda sağdan sola “yeşil, yeşil, boş” olur. Mavi kare orta satırın ortasında kalır. Alt satırdaki iki kırmızı kare (ortada ve sağda) sol sütuna geçer: ortadaki kırmızı sol sütunun üstüne, sağdaki kırmızı sol sütunun ortasına gelir. Ters yöne dönüş ya da ayna görüntüsü doğru değildir.'),
  // 34 Benzerlik
  relabel(qSame(['bg.r', '.r.b', 'g..g', 'r.bg'], [['bg.r', '.r.b', 'g..g', 'r.bg'], ['bg.r', '.r.b', 'g..g', 'r.gb'], ['bg.r', '.b.b', 'g..g', 'r.bg'], ['gb.r', '.r.b', 'g..g', 'r.bg'], ['bg.r', '.r.b', 'g..b', 'r.bg']],
    'Satır satır karşılaştır. Bir seçenekte son satırın son iki karesi yer değiştirmiş. Birinde ikinci satırdaki kırmızı kare mavi olmuş. Birinde ilk satırın ilk iki karesi yer değiştirmiş. Birinde üçüncü satırın son karesi mavi. Modelin tıpatıp aynısı olan seçenek doğrudur.'), 'benzer'),

  /* ---------- 35-49 zor ---------- */
  // 35 Örüntü: gruplar büyüyor
  qPat('oruntu', 'fig', [S('circle', 'o'), S('star', 'p'), S('star', 'p'), S('circle', 'o'), S('circle', 'o'), S('circle', 'o'), S('star', 'p')], { shape: { t: 'groups', p: ['circle', 'star'] }, color: { t: 'groups', p: ['o', 'p'] } },
    S('star', 'p'), [S('circle', 'o'), S('star', 'o'), S('circle', 'p')],
    'Gruplar giderek büyüyor: 1 daire, 2 yıldız, 3 daire, sonra 4 yıldız gelmeli. Şu an yıldız grubunun ilk yıldızı görünüyor; sıradaki de yıldız. Cevap: mor yıldız.'),
  // 36 Analoji: iç içe ilişki (sayı ve şekil)
  qAnalogy({ shape: 'circle', color: 'g', count: 1 }, { shape: 'circle', color: 'g', count: 2 }, { shape: 'square', color: 'r', count: 2 }, { shape: 'square', color: 'r', count: 4 }, [{ shape: 'square', color: 'r', count: 3 }, { shape: 'circle', color: 'g', count: 4 }, { shape: 'square', color: 'r', count: 2 }],
    '1 yeşil daire → 2 yeşil daire: şekil sayısı iki katına çıkmış. 2 kırmızı kareye aynı kural: 2 × 2 = 4 kırmızı kare.', { kind: 'double' }),
  // 37 Matris: toplama
  qSumTable([['+', 2, 5, 3], [4, 6, 9, 7], [1, 3, 6, 4], [6, 8, null, 9]],
    'Son satırın başındaki sayı 6, üçüncü sütunun başındaki sayı 5. 6 + 5 = 11. Kontrol: ikinci satırda 4 + 5 = 9, üçüncü satırda 1 + 5 = 6; kural tutuyor.'),
  // 38 Parça-bütün: L biçimli boşluk
  qPiece(['ryyr', 'yggy', 'yggy', 'rbbr'], [[0, 1], [0, 2], [1, 1]], [[[0, 1], [0, 2], [1, 1]], [[1, 1], [1, 2], [2, 1]], [[0, 1], [0, 2], [1, 2]], [[1, 1], [1, 2]]],
    'Boşluk L biçiminde: üst satırda iki kare, onun altında soldaki karenin altı. Üst satırın kenarları kırmızı, ortası sarı; ikinci satırın ortası yeşil. Yani parça üstte iki sarı, altta solda bir yeşil kareden oluşur.'),
  // 39 Sayı örüntüsü: iki örüntü iç içe
  qInter([2, 10, 4, 20, 6, 30], 8, [40, 10, 7], 'İki örüntü iç içe: tek sıradaki sayılar 2, 4, 6 (ikişer artıyor), çift sıradaki sayılar 10, 20, 30 (onar artıyor). Soru işareti tek sırada; 6 + 2 = 8.'),
  // 40 Ayna
  qMirror(['.bg.', 'bb..', '.g.r', 'r..r'], [['.gb.', '..bb', 'r.g.', 'r..r'], ['.bg.', 'bb..', '.g.r', 'r..r'], ['r..r', '.g.r', 'bb..', '.bg.'], ['.gb.', '..bb', 'r..g', 'r..r']],
    'Ayna sağda: her satır sağdan sola ters çevrilir. İlk satır “boş, mavi, yeşil, boş” → “boş, yeşil, mavi, boş”. İkinci satırdaki iki mavi sola geçer. Üçüncü satır “boş, yeşil, boş, kırmızı” → “kırmızı, boş, yeşil, boş”. Son satır iki uçta kırmızı olduğu için değişmez.'),
  // 41 Farklı olanı bul: poliomino (N beşlisi)
  qOddPoly(
    [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3]],
    [
      [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3]],
      [[2, 0], [3, 0], [0, 1], [1, 1], [2, 1]],
      [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3]],
      [[1, 0], [2, 0], [3, 0], [0, 1], [1, 1]],
      [[1, 0], [0, 1], [1, 1], [0, 2], [0, 3]],
    ],
    'Diğer dört şekil aynı beş kareli “N/Z” basamaklı şeklin döndürülmüş hâlleridir. Farklı olan, bu şeklin aynadaki görüntüsüdür: basamaklar ters yöne kayar. Döndürerek onu diğerlerine oturtamazsın.',
  ),
  // 42 Şifreleme: kelime (harf sırası ters)
  qWord('DENIZ', '41752', 'ZINED', '25714', ['25174', '27514', '25417'],
    'DENİZ = 41752 olduğuna göre D = 4, E = 1, N = 7, İ = 5, Z = 2. ZİNED harfleri sırayla Z, İ, N, E, D yani 2, 5, 7, 1, 4 olur. Harfleri tek tek eşleştirmek en güvenli yoldur. Cevap: 25714.'),
  // 43 Analoji: yön
  qAnalogy(AR('up', 'b'), AR('down', 'b'), AR('right', 'o'), AR('left', 'o'), [AR('right', 'o'), AR('down', 'o'), AR('up', 'o')],
    'Yukarı bakan ok, aşağı bakan oka dönüşmüş: ok ters yöne çevrilmiş (yarım tur). Sağa bakan okun tersi sola bakan oktur; renk aynı kalır.', { kind: 'reverse' }),
  // 44 Matris
  qTable(
    [[S('star', 'b'), S('circle', 'g'), S('heart', 'r')], [S('heart', 'g'), S('star', 'r'), S('circle', 'b')], [S('circle', 'r'), S('heart', 'b'), null]],
    S('star', 'g'), [S('star', 'r'), S('circle', 'g'), S('heart', 'g')],
    'Her satırda ve her sütunda yıldız, daire ve kalp birer kez; mavi, yeşil ve kırmızı da birer kez bulunuyor. Üçüncü satırda daire ve kalp var, eksik şekil yıldız. Üçüncü satırda kırmızı ve mavi var, eksik renk yeşil. Cevap: yeşil yıldız.', { type: 'latin' }),
  // 45 Simetri: yatay
  qSym(['.r.r', 'bb..', '..gg'], 'h', [['..gg', 'bb..', '.r.r'], ['gg..', '..bb', 'r.r.'], ['.r.r', 'bb..', '..gg'], ['..gg', 'bb..', 'r.r.']],
    'Simetri çizgisi yatay, altta. Çizginin altındaki kısım, üstteki kısmın yukarıdan aşağıya aynadaki görüntüsüdür. Üstteki en alt satır (iki yeşil) çizginin hemen altına gelir; ortadaki iki mavi onun altına; en üst satır en alta.'),
  // 46 Küp: gizli küpler
  qCube([[3, 2], [2, 1]], 'Bu yapıda hiçbir yüzü görünmeyen kaç küp vardır?', 2, [1, 0, 3],
    'Yapıda toplam 3 + 2 + 2 + 1 = 8 küp var. Arka köşedeki sütun 3 küp yüksekliğinde. Bu sütunun alttaki iki küpünün önü, yanı ve üstü başka küplerle kapalıdır; hiçbir yüzleri görünmez. En üstteki küpün üstü görünür. Diğer sütunlardaki küplerin de en az bir yüzü görünür. Cevap: 2.', true),
  // 47 Örüntü: şekil ve boyut birlikte
  qPat('oruntu', 'fig', [S('star', 'r'), S('star', 'b'), S('heart', 'r'), S('heart', 'b'), S('star', 'r'), S('star', 'b'), S('heart', 'r')], { shape: { t: 'pairs', p: ['star', 'heart'] }, color: { t: 'cycle', p: ['r', 'b'] } },
    S('heart', 'b'), [S('star', 'b'), S('heart', 'r'), S('star', 'r')],
    'Şekiller ikişer ikişer değişiyor: yıldız, yıldız, kalp, kalp, yıldız, yıldız, kalp. Sıradaki yine kalp olmalı. Renkler sırayla değişiyor: kırmızı, mavi, kırmızı, mavi… Son görünen kırmızı; sıradaki mavi. Cevap: mavi kalp.'),
  // 48 Dikkat
  relabel(qSame(['rbg.', '.yrb', 'g..y', 'br.g'], [['rbg.', '.yrb', 'g..y', 'br.g'], ['rbg.', '.yrb', 'g..y', 'br.y'], ['rbg.', '.ybr', 'g..y', 'br.g'], ['rgb.', '.yrb', 'g..y', 'br.g'], ['rbg.', '.yrb', 'y..y', 'br.g']],
    'Satır satır karşılaştır. Bir seçenekte son satırın son karesi yeşil değil sarı. Birinde ikinci satırın son iki karesi yer değiştirmiş. Birinde ilk satırın ilk iki karesi yer değiştirmiş. Birinde üçüncü satırın ilk karesi sarı olmuş. Modelin tıpatıp aynısı olan seçenek doğrudur.'), 'dikkat'),
  // 49 Mantık
  qLogic([['sq', '=', 'he', 'he', 'he'], ['he', '=', 'st', 'st'], ['st', '=', 'ci', 'ci'], ['sq', '=', '?', 'ci']], [['sq', 'he', 3], ['he', 'st', 2], ['st', 'ci', 2]], 12, [7, 10, 6],
    '1 kare = 3 kalp, 1 kalp = 2 yıldız, 1 yıldız = 2 daire. 3 kalp = 3 × 2 = 6 yıldız; 6 yıldız = 6 × 2 = 12 daire. Yani 1 kare 12 daire eder.', { one: 'kare', unit: 'daire' }),
]; }
