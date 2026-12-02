import { int, pick, shuffle, sample, CV, svg, f1, finalize, numOptions, numOpt, textOpt, shapePath, escapeHtml } from './core.js';

/* ---------------- TERAZİ (figürsel denklik) ---------------- */
export const TZ = {
  t: { shape: 'triangle', color: 'a', tr: 'üçgen' },
  k: { shape: 'square', color: 's', tr: 'kare' },
  d: { shape: 'circle', color: 'e', tr: 'daire' },
  y: { shape: 'star', color: 'b', tr: 'yıldız' },
};
function icon(id, size = 18) {
  const s = TZ[id];
  return `<g fill="${CV[s.color]}" stroke="${CV.i}" stroke-width="0.8">${shapePath(s.shape, size / 2, size / 2, size * 0.42)}</g>`;
}
function panItems(list, w) {
  // list: [['d',2],['t',1]] → küçük şekiller
  const flat = [];
  for (const [id, n] of list) for (let i = 0; i < n; i++) flat.push(id);
  const per = Math.min(5, Math.max(1, flat.length));
  const sz = 19;
  return flat.map((id, i) => {
    const row = Math.floor(i / per), col = i % per;
    const rowLen = Math.min(per, flat.length - row * per);
    const x = w / 2 - (rowLen * sz) / 2 + col * sz;
    const y = -sz - row * sz;
    return `<g transform="translate(${f1(x)},${f1(y)})">${icon(id, sz)}</g>`;
  }).join('');
}
function scaleSVG(left, right, { q = null } = {}) {
  const W = 250, H = 124;
  const panW = 100;
  let out = `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="${CV.bg}" stroke="${CV.l}"/>`;
  out += `<polygon points="${W / 2 - 16},${H - 8} ${W / 2 + 16},${H - 8} ${W / 2},${H - 44}" fill="${CV.m}"/>`;
  out += `<line x1="${18}" y1="${H - 44}" x2="${W - 18}" y2="${H - 44}" stroke="${CV.i}" stroke-width="3" stroke-linecap="round"/>`;
  const L0 = 66, R0 = W - 66;
  const pan = (cx) => `<path d="M${cx - panW / 2},${H - 40} L${cx + panW / 2},${H - 40} L${cx + panW / 2 - 10},${H - 30} L${cx - panW / 2 + 10},${H - 30} Z" fill="${CV.as}" stroke="${CV.i}" stroke-width="1"/>`;
  out += pan(L0) + pan(R0);
  out += `<g transform="translate(${L0 - panW / 2},${H - 41})">${panItems(left, panW)}</g>`;
  if (q) out += `<text x="${R0 - 8}" y="${H - 50}" text-anchor="middle" font-size="26" font-family="Newsreader,serif" font-style="italic" fill="${CV.i}">?</text><g transform="translate(${R0 + 4},${H - 68})">${icon(q, 20)}</g>`;
  else out += `<g transform="translate(${R0 - panW / 2},${H - 41})">${panItems(right, panW)}</g>`;
  return svg(W, H, out);
}
const weigh = (list, w) => list.reduce((s, [id, n]) => s + w[id] * n, 0);
/** Sadece verilen teraziler ile cevabın tek olup olmadığını kaba kuvvetle doğrula. */
export function teraziSolve(scales, query, unit, maxW = 14) {
  const ids = ['t', 'k', 'd', 'y'];
  const answers = new Set();
  const w = { t: 1 };
  for (let k = 1; k <= maxW; k++) for (let d = 1; d <= maxW; d++) for (let y = 1; y <= maxW; y++) {
    w.k = k; w.d = d; w.y = y;
    if (scales.every(([L, R]) => weigh(L, w) === weigh(R, w))) {
      const v = weigh(query, w) / w[unit];
      answers.add(v);
    }
  }
  return [...answers];
}
export function terazi(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const w = { t: 1 };
  let scales, query, unit;
  if (L === 0) {
    w.k = int(r, 2, 4);
    const n = int(r, 2, 3);
    scales = [[[['k', 1]], [['t', w.k]]]];
    query = [['k', n]]; unit = 't';
  } else if (L === 1) {
    w.k = int(r, 2, 3); const a = int(r, 2, 3); w.d = a * w.k;
    if (r() < 0.5) { scales = [[[['d', 1]], [['k', a]]], [[['k', 1]], [['t', w.k]]]]; query = [['d', 1]]; unit = 't'; }
    else { scales = [[[['d', 2]], [['k', 2 * a]]], [[['k', 1]], [['t', w.k]]]]; query = [['d', 1], ['k', 1]]; unit = 't'; }
  } else if (L === 2) {
    w.k = int(r, 2, 4); w.d = int(r, 2, 6);
    const tpl = pick([0, 1, 2], r);
    if (tpl === 0) { scales = [[[['d', 1], ['k', 1]], [['t', w.d + w.k]]], [[['k', 1]], [['t', w.k]]]]; query = [['d', 1]]; }
    else if (tpl === 1) { w.d = w.k + int(r, 1, 3); scales = [[[['d', 2]], [['k', 1], ['t', 2 * w.d - w.k]]], [[['k', 1]], [['t', w.k]]]]; query = [['d', 1]]; }
    else { scales = [[[['d', 1]], [['k', 1], ['t', w.d]]], [[['k', 2]], [['t', 2 * w.k]]]]; w.d = w.k + int(r, 1, 3); scales = [[[['d', 1]], [['k', 1], ['t', w.d - w.k]]], [[['k', 2]], [['t', 2 * w.k]]]]; query = [['d', 2], ['k', 1]]; }
    unit = 't';
  } else {
    w.k = int(r, 2, 3); w.d = w.k + int(r, 1, 3); w.y = int(r, 1, 4) + w.d;
    const tpl = pick([0, 1, 2], r);
    if (tpl === 0) {
      scales = [[[['d', 1]], [['k', 1], ['t', w.d - w.k]]], [[['k', 1]], [['t', w.k]]], [[['y', 1]], [['d', 1], ['t', w.y - w.d]]]];
      query = [['y', 1], ['k', 1]];
    } else if (tpl === 1) {
      scales = [[[['k', 2]], [['t', 2 * w.k]]], [[['d', 1], ['t', 1]], [['k', 1], ['t', w.d - w.k + 1]]], [[['y', 1]], [['d', 1], ['k', 1], ['t', w.y - w.d - w.k]]]];
      if (w.y - w.d - w.k < 0) { w.y = w.d + w.k + int(r, 0, 2); scales[2] = [[['y', 1]], [['d', 1], ['k', 1], ['t', w.y - w.d - w.k]]]; }
      query = [['y', 1]];
    } else {
      scales = [[[['d', 1], ['k', 1]], [['t', w.d + w.k]]], [[['d', 1]], [['k', 1], ['t', w.d - w.k]]], [[['y', 1]], [['k', 1], ['t', w.y - w.k]]]];
      query = [['y', 1], ['d', 1]];
    }
    unit = 't';
  }
  scales = scales.map(([Lf, Rt]) => [Lf.filter(([, n]) => n > 0), Rt.filter(([, n]) => n > 0)]);
  const ans = weigh(query, w) / w[unit];
  const qText = query.map(([id, n]) => `${n} ${TZ[id].tr}`).join(' + ');
  const stem = `<div class="bz-scales">${scales.map(([Lf, Rt]) => `<div class="bz-cell scale">${scaleSVG(Lf, Rt)}</div>`).join('')}<div class="bz-cell scale q">${scaleSVG(query, null, { q: unit })}</div></div>`;
  const vals = numOptions(ans, r, { spread: 3, min: 1, extra: [ans + w.k, Math.max(1, ans - 1), scales.reduce((s, [, R]) => s + R.reduce((a, [, n]) => a + n, 0), 0)] });
  const steps = [];
  if (w.k !== undefined) steps.push(`1 kare = ${w.k} üçgen`);
  if (w.d !== undefined) steps.push(`1 daire = ${w.d} üçgen`);
  if (w.y !== undefined) steps.push(`1 yıldız = ${w.y} üçgen`);
  const item = {
    prompt: `Teraziler dengede. Son terazinin dengede kalması için sağ kefeye kaç ${TZ[unit].tr} konmalı? (Sol kefe: ${qText})`,
    stem,
    explain: `Her şeyi en küçük birime (üçgen) çeviririz: ${steps.join(', ')}. Sol kefe: ${query.map(([id, n]) => `${n}×${w[id]}`).join(' + ')} = ${ans} üçgen.`,
    check: (key) => key === 'n:' + ans,
    layout: 'nums',
    _scales: scales, _query: query, _unit: unit,
  };
  return finalize(item, vals.map(numOpt), r);
}

/* ---------------- SAYI DİZİSİ ---------------- */
function fitFamilies(seq) {
  // seq: dizi, null = bilinmeyen. Her aile için tahmin üretir.
  const known = seq.map((v, i) => [i, v]).filter(([, v]) => v !== null);
  const preds = [];
  const test = (fn) => {
    try {
      if (known.every(([i, v]) => fn(i) === v)) preds.push(seq.map((v, i) => fn(i)));
    } catch { /* yok */ }
  };
  const [i0, v0] = known[0], [i1, v1] = known[1];
  // aritmetik
  if ((v1 - v0) % (i1 - i0) === 0) { const d = (v1 - v0) / (i1 - i0); test((i) => v0 + d * (i - i0)); }
  // geometrik (tam sayı oran)
  for (let q = 2; q <= 4; q++) test((i) => (i >= i0 ? v0 * q ** (i - i0) : v0 / q ** (i0 - i)));
  // ikinci fark sabit (ilk 3 bilinen ardışıksa)
  if (seq[0] !== null && seq[1] !== null && seq[2] !== null) {
    const a = seq[0], d = seq[1] - seq[0], c = seq[2] - 2 * seq[1] + seq[0];
    test((i) => a + d * i + (c * i * (i - 1)) / 2);
    // fibonacci benzeri
    const fib = [seq[0], seq[1]];
    for (let i = 2; i < seq.length; i++) fib.push(fib[i - 1] + fib[i - 2]);
    test((i) => fib[i]);
    // farklar 2 periyotlu (dönüşümlü ekleme)
    const d1 = seq[1] - seq[0], d2 = seq[2] - seq[1];
    test((i) => seq[0] + Math.floor(i / 2) * (d1 + d2) + (i % 2) * d1);
    // farklar geometrik (×2)
    if (d1 !== 0 && d2 % d1 === 0) { const q = d2 / d1; test((i) => { let v = seq[0], d = d1; for (let k = 0; k < i; k++) { v += d; d *= q; } return v; }); }
    // ×a+b
    for (let a = 2; a <= 3; a++) { const b = seq[1] - a * seq[0]; test((i) => { let v = seq[0]; for (let k = 0; k < i; k++) v = a * v + b; return v; }); }
  }
  // iç içe iki aritmetik dizi
  const ev = seq.filter((_, i) => i % 2 === 0), od = seq.filter((_, i) => i % 2 === 1);
  if (ev[0] !== null && ev[1] !== null && od[0] !== null && od[1] !== null) {
    const de = ev[1] - ev[0], dd = od[1] - od[0];
    test((i) => (i % 2 === 0 ? ev[0] + de * (i / 2) : od[0] + dd * ((i - 1) / 2)));
  }
  return preds;
}
export function dizi(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const len = L === 0 ? 5 : 6;
  for (let g = 0; g < 200; g++) {
    let seq, rule;
    const kind = [
      ['ari+', 'ari-'],
      ['carp2', 'alt', 'artan'],
      ['icice', 'farkkat', 'ab', 'artan2'],
      ['fib', 'kare', 'artan3', 'abx', 'icice2'],
    ][L];
    const k = pick(kind, r);
    if (k === 'ari+') { const a = int(r, 1, 20), d = int(r, 3, 9); seq = Array.from({ length: len }, (_, i) => a + d * i); rule = `Her sayı bir öncekinden ${d} fazla.`; }
    if (k === 'ari-') { const d = int(r, 3, 8), a = d * (len + 1) + int(r, 0, 15); seq = Array.from({ length: len }, (_, i) => a - d * i); rule = `Her sayı bir öncekinden ${d} eksik.`; }
    if (k === 'carp2') { const a = int(r, 1, 4), q = pick([2, 2, 3], r); seq = Array.from({ length: len }, (_, i) => a * q ** i); if (seq[len - 1] > 999) continue; rule = `Her sayı bir öncekinin ${q} katı.`; }
    if (k === 'alt') { const a = int(r, 2, 15), p = int(r, 3, 9), m = int(r, 1, p - 1); seq = [a]; for (let i = 1; i < len; i++) seq.push(seq[i - 1] + (i % 2 ? p : -m)); rule = `Sırayla +${p}, −${m} yapılıyor.`; }
    if (k === 'artan') { const a = int(r, 1, 10), s = int(r, 1, 3); seq = [a]; for (let i = 1; i < len; i++) seq.push(seq[i - 1] + s + (i - 1)); rule = `Aradaki fark her adımda 1 büyüyor (+${s}, +${s + 1}, +${s + 2}…).`; }
    if (k === 'icice') { const a = int(r, 1, 9), b = int(r, 20, 40), d1 = int(r, 2, 5), d2 = -int(r, 2, 4); seq = Array.from({ length: len + 1 }, (_, i) => (i % 2 === 0 ? a + d1 * (i / 2) : b + d2 * ((i - 1) / 2))); rule = `İç içe iki dizi var: tek sıradakiler ${d1} artıyor, çift sıradakiler ${-d2} azalıyor.`; }
    if (k === 'farkkat') { const a = int(r, 1, 6), d = int(r, 1, 2); seq = [a]; let dd = d; for (let i = 1; i < len; i++) { seq.push(seq[i - 1] + dd); dd *= 2; } rule = `Aradaki fark her adımda iki katına çıkıyor (+${d}, +${2 * d}, +${4 * d}…).`; }
    if (k === 'ab') { const a = int(r, 1, 3), b = pick([1, -1, 2], r); seq = [a]; for (let i = 1; i < len; i++) seq.push(seq[i - 1] * 2 + b); if (seq.some((v) => v < 0) || seq[len - 1] > 999) continue; rule = `Her sayı, öncekinin 2 katının ${b > 0 ? b + ' fazlası' : -b + ' eksiği'}.`; }
    if (k === 'artan2') { const a = int(r, 2, 10), s = int(r, 2, 4), t = 2; seq = [a]; for (let i = 1; i < len; i++) seq.push(seq[i - 1] + s + t * (i - 1)); rule = `Aradaki fark her adımda 2 büyüyor (+${s}, +${s + 2}, +${s + 4}…).`; }
    if (k === 'fib') { const a = int(r, 1, 4), b = int(r, a, 6); seq = [a, b]; for (let i = 2; i < len + 1; i++) seq.push(seq[i - 1] + seq[i - 2]); rule = 'Her sayı, kendinden önceki iki sayının toplamı.'; }
    if (k === 'kare') { const c = int(r, 0, 5), s = int(r, 1, 3); seq = Array.from({ length: len }, (_, i) => (i + s) * (i + s) + c); rule = `Sayılar ${s}·${s}, ${s + 1}·${s + 1}, ${s + 2}·${s + 2}… gibi kendisiyle çarpımlara ${c} ekleyerek gidiyor; farklar 2'şer artıyor.`; }
    if (k === 'artan3') { const a = int(r, 1, 6), s = int(r, 1, 3); seq = [a]; let d = s; for (let i = 1; i < len; i++) { seq.push(seq[i - 1] + d); d += i; } rule = 'Farkların farkı da artıyor: farklar 1, 2, 3… kadar büyüyerek ilerliyor.'; }
    if (k === 'abx') { const a = int(r, 2, 6), p = int(r, 1, 4); seq = [a]; for (let i = 1; i < len; i++) seq.push(i % 2 ? seq[i - 1] * 2 : seq[i - 1] - p); rule = `Sırayla ×2, −${p} yapılıyor.`; }
    if (k === 'icice2') { const a = int(r, 1, 3), b = int(r, 30, 60), d2 = int(r, 3, 6); seq = Array.from({ length: len + 1 }, (_, i) => (i % 2 === 0 ? a * 2 ** (i / 2) : b - d2 * ((i - 1) / 2))); rule = `İç içe iki dizi: tek sıradakiler 2 katına çıkıyor, çift sıradakiler ${d2} azalıyor.`; }
    seq = seq.slice(0, len + (k === 'icice' || k === 'icice2' || k === 'fib' ? 1 : 0));
    if (seq.some((v) => v < 0 || v > 999)) continue;
    const mi = L <= 1 ? seq.length - 1 : pick([seq.length - 1, seq.length - 2, int(r, 2, seq.length - 1)], r);
    const ans = seq[mi];
    const shown = seq.map((v, i) => (i === mi ? null : v));
    const near = [ans + 1, ans - 1, ans + 2, ans - 2];
    if (mi > 0) near.push(seq[mi - 1] + (seq[1] - seq[0]));
    const vals = numOptions(ans, r, { spread: 4, min: 0, extra: shuffle(near, r).filter((v) => v !== ans) });
    // Gösterilen sayılara uyan başka basit bir kural, farklı bir cevap vermemeli.
    const preds = fitFamilies(shown);
    if (preds.some((p) => p[mi] !== ans)) continue;
    const item = {
      prompt: 'Sayılar bir kurala göre sıralanmış. Soru işaretinin yerine hangi sayı gelmeli?',
      stem: `<div class="bz-seq">${shown.map((v) => (v === null ? '<span class="q">?</span>' : `<span>${v}</span>`)).join('')}</div>`,
      explain: rule + ` Bu yüzden eksik sayı ${ans}.`,
      check: (key) => key === 'n:' + ans,
      layout: 'nums',
      _shown: shown, _mi: mi,
    };
    return finalize(item, vals.map(numOpt), r);
  }
  throw new Error('dizi üretilemedi');
}

/* ---------------- SAYI TABLOSU ---------------- */
export const TABLO_RULES2 = [
  ['a+b', (a, b) => a + b], ['a−b', (a, b) => a - b], ['b−a', (a, b) => b - a], ['a×b', (a, b) => a * b],
  ['2a+b', (a, b) => 2 * a + b], ['a+2b', (a, b) => a + 2 * b], ['2(a+b)', (a, b) => 2 * (a + b)],
  ['a×b+1', (a, b) => a * b + 1], ['a×b−1', (a, b) => a * b - 1], ['a+b+1', (a, b) => a + b + 1], ['a+b−1', (a, b) => a + b - 1],
  ['a×b+a', (a, b) => a * b + a], ['a×b−a', (a, b) => a * b - a], ['a×b−b', (a, b) => a * b - b], ['a×a+b', (a, b) => a * a + b], ['(a−b)×2', (a, b) => (a - b) * 2],
];
export const TABLO_RULES3 = [
  ['a+b+c', (a, b, c) => a + b + c], ['a+b−c', (a, b, c) => a + b - c], ['a×b+c', (a, b, c) => a * b + c], ['a×b−c', (a, b, c) => a * b - c],
  ['(a+b)×c', (a, b, c) => (a + b) * c], ['a×c+b', (a, b, c) => a * c + b], ['a×c−b', (a, b, c) => a * c - b], ['b×c+a', (a, b, c) => b * c + a],
  ['b×c−a', (a, b, c) => b * c - a], ['a×b×c', (a, b, c) => a * b * c], ['(a−b)×c', (a, b, c) => (a - b) * c], ['a+b×c−1', (a, b, c) => a + b * c - 1],
];
const RULE_TR = {
  'a+b': 'Üçüncü sayı, ilk iki sayının toplamı.', 'a−b': 'Üçüncü sayı, birinciden ikincinin çıkarılmasıyla bulunuyor.',
  'a×b': 'Üçüncü sayı, ilk iki sayının çarpımı.', '2a+b': 'Birinci sayının 2 katına ikinci sayı ekleniyor.',
  'a+2b': 'Birinci sayıya ikinci sayının 2 katı ekleniyor.', '2(a+b)': 'İlk iki sayının toplamının 2 katı.',
  'a×b+1': 'İlk iki sayının çarpımının 1 fazlası.', 'a×b−1': 'İlk iki sayının çarpımının 1 eksiği.',
  'a×b−a': 'İlk iki sayının çarpımından birinci sayı çıkarılıyor.', '(a−b)×2': 'Farkın 2 katı.',
  'a×b+c': 'İlk iki sayının çarpımına üçüncü sayı ekleniyor.', 'a×b−c': 'İlk iki sayının çarpımından üçüncü sayı çıkarılıyor.',
  '(a+b)×c': 'İlk iki sayının toplamı üçüncü sayıyla çarpılıyor.', 'a+b−c': 'İlk iki sayının toplamından üçüncü sayı çıkarılıyor.',
  'a×c+b': 'Birinci ile üçüncünün çarpımına ikinci sayı ekleniyor.', 'b×c−a': 'İkinci ile üçüncünün çarpımından birinci sayı çıkarılıyor.',
};
export function tablo(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const three = L === 3;
  const pool = three ? TABLO_RULES3.filter(([n]) => RULE_TR[n])
    : L === 0 ? TABLO_RULES2.filter(([n]) => ['a+b', 'a−b'].includes(n))
    : L === 1 ? TABLO_RULES2.filter(([n]) => ['a×b', '2(a+b)', 'a+2b', '2a+b'].includes(n))
    : TABLO_RULES2.filter(([n]) => ['a×b+1', 'a×b−1', 'a×b−a', '(a−b)×2', '2a+b', 'a+2b'].includes(n));
  const all = three ? TABLO_RULES3 : TABLO_RULES2;
  for (let g = 0; g < 400; g++) {
    const [name, fn] = pick(pool, r);
    const rows = [0, 1, 2].map(() => (three ? [int(r, 2, 9), int(r, 2, 9), int(r, 1, 6)] : [int(r, 2, L === 0 ? 19 : 9), int(r, 1, 9)]));
    const outs = rows.map((x) => fn(...x));
    if (outs.some((v) => v < 0 || v > 200)) continue;
    if (new Set(rows.map((x) => x.join())).size < 3) continue;
    const fits = all.filter(([, f]) => rows.slice(0, 2).every((x, i) => f(...x) === outs[i]));
    if (fits.some(([, f]) => f(...rows[2]) !== outs[2])) continue;
    const ans = outs[2];
    const extra = all.map(([, f]) => f(...rows[2])).filter((v) => v >= 0 && v !== ans);
    const vals = numOptions(ans, r, { spread: 3, min: 0, extra: shuffle(extra, r) });
    const head = three ? ['A', 'B', 'C', '?'] : ['A', 'B', '?'];
    const table = `<table class="bz-table"><thead><tr>${head.map((h) => `<th>${h === '?' ? 'Sonuç' : h}</th>`).join('')}</tr></thead><tbody>${rows.map((x, i) => `<tr>${x.map((v) => `<td>${v}</td>`).join('')}<td class="${i === 2 ? 'q' : 'res'}">${i === 2 ? '?' : outs[i]}</td></tr>`).join('')}</tbody></table>`;
    const item = {
      prompt: 'Her satırda sonuç, aynı kuralla bulunuyor. Soru işaretinin yerine hangi sayı gelmeli?',
      stem: table,
      explain: `${RULE_TR[name] || name} İlk satırda deneriz: ${rows[0].join(', ')} → ${outs[0]}. Son satırda: ${ans}.`,
      check: (key) => key === 'n:' + fn(...rows[2]),
      layout: 'nums',
      _rows: rows, _outs: outs, _three: three,
    };
    return finalize(item, vals.map(numOpt), r);
  }
  throw new Error('tablo üretilemedi');
}

/* ---------------- HARF–RAKAM ŞİFRE ---------------- */
export const SIFRE_KELIMELER = ['KALE', 'LALE', 'ELMA', 'MASA', 'KASA', 'KEDİ', 'DERE', 'KARE', 'KAR', 'ALEM', 'KALEM', 'SAKA', 'MAKAS', 'SELAM', 'ADA', 'DAL', 'DAMLA', 'ARMUT', 'TURNA', 'MART', 'KUTU', 'TARAK', 'KUM', 'RAKAM', 'SARI', 'ARI', 'KİRAZ', 'KAZ', 'KIZ', 'NAR', 'ANNE', 'NANE', 'ONUR', 'ORMAN', 'KORNA', 'TORBA', 'SABUN', 'BULUT', 'BALON', 'LİMON', 'MELEK', 'KELEK', 'TEPE', 'KEPEK', 'ETEK', 'SEPET', 'İPEK', 'KİTAP', 'TAKVİM', 'MASAL', 'ASLAN', 'SAAT', 'DEMET', 'MERAK', 'KAYAK', 'YAKA', 'YAMA', 'KUYU', 'SOBA', 'BOYA', 'BOT', 'TOP', 'KOL', 'KOLA', 'OKUL', 'SOKAK', 'KOSTÜM'];
export const TR_ALFABE = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ'.split('');
const letters = (w) => [...new Set(w.split(''))];
const SYM = ['circle', 'square', 'triangle', 'diamond', 'star', 'hex', 'cross'];
function symIcon(s, size = 24, color = 'e') {
  return svg(size, size, `<g fill="${CV[color]}" stroke="${CV.i}" stroke-width="0.8">${shapePath(s, size / 2, size / 2, size * 0.4)}</g>`);
}
export function sifre(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  if (L === 0) {
    const syms = sample(SYM, 5, r);
    const digs = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 5, r);
    const len = int(r, 3, 4);
    let idx;
    do { idx = Array.from({ length: len }, () => int(r, 0, 4)); } while (new Set(idx).size < len - 1 || idx.every((v, i) => i === 0 || v !== idx[i - 1]) === false);
    const code = idx.map((i) => digs[i]).join('');
    const key = `<div class="bz-key">${syms.map((s, i) => `<span>${symIcon(s, 26, ['e', 'a', 's', 'b', 'e'][i])}<b>${digs[i]}</b></span>`).join('')}</div>`;
    const seq = `<div class="bz-symseq">${idx.map((i) => symIcon(syms[i], 34, ['e', 'a', 's', 'b', 'e'][i])).join('')}</div>`;
    const variants = new Set([code]);
    const cands = [textOpt(code)];
    const add = (c) => { if (!variants.has(c) && cands.length < 4) { variants.add(c); cands.push(textOpt(c)); } };
    const sw = code.split(''); if (len > 1) { [sw[0], sw[1]] = [sw[1], sw[0]]; add(sw.join('')); }
    add(code.split('').reverse().join(''));
    let g = 0;
    while (cands.length < 4 && g++ < 40) { const c = code.split(''); c[int(r, 0, len - 1)] = String(pick(digs, r)); add(c.join('')); }
    const item = {
      prompt: 'Anahtara göre her şekil bir rakamı gösteriyor. Alttaki şekil dizisi hangi sayıdır?',
      stem: key + seq,
      explain: `Şekilleri soldan sağa tek tek anahtarda bulup rakamlarını yazarız: ${code}.`,
      check: (k) => k === 't:' + code,
      layout: 'words',
    };
    return finalize(item, cands, r);
  }
  if (L === 3) {
    // Türk alfabesinde kaydırma
    const shift = pick([1, 2, -1], r);
    const enc = (w) => w.split('').map((ch) => TR_ALFABE[(TR_ALFABE.indexOf(ch) + shift + 29) % 29]).join('');
    const [ex, target] = sample(SIFRE_KELIMELER.filter((w) => w.length >= 3 && w.length <= 5), 2, r);
    const ans = enc(target);
    const EN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const encEN = (w) => w.split('').map((ch) => { const i = EN.indexOf(ch); return i < 0 ? TR_ALFABE[(TR_ALFABE.indexOf(ch) + shift + 29) % 29] : EN[(i + shift + 26) % 26]; }).join('');
    const encK = (w, k) => w.split('').map((ch) => TR_ALFABE[(TR_ALFABE.indexOf(ch) + k + 29) % 29]).join('');
    const seen = new Set([ans]);
    const cands = [textOpt(ans)];
    const add = (c) => { if (!seen.has(c) && cands.length < 4) { seen.add(c); cands.push(textOpt(c)); } };
    add(encEN(target)); add(encK(target, -shift)); add(encK(target, shift + (shift > 0 ? 1 : -1)));
    let g = 0;
    while (cands.length < 4 && g++ < 40) { const c = ans.split(''); const i = int(r, 0, c.length - 1); c[i] = TR_ALFABE[(TR_ALFABE.indexOf(c[i]) + 1) % 29]; add(c.join('')); }
    const item = {
      prompt: `Gizli yazıda her harf, alfabede belli sayıda ileri ya da geri kaydırılıyor. ${ex} kelimesi ${enc(ex)} diye yazılıyor. ${target} nasıl yazılır?`,
      stem: `<div class="bz-alfabe">${TR_ALFABE.map((c) => `<span>${c}</span>`).join('')}</div><p class="bz-code">${ex} → ${enc(ex)}<br>${target} → ?</p>`,
      explain: `${ex} kelimesinin ilk harfi ${ex[0]}, şifrede ${enc(ex)[0]} olmuş: her harf ${Math.abs(shift)} ${shift > 0 ? 'ileri' : 'geri'} kayıyor. Türk alfabesinde Ç, Ğ, I, Ö, Ş, Ü harfleri de sayılır. ${target} → ${ans}.`,
      check: (k) => k === 't:' + enc(target),
      layout: 'words',
    };
    return finalize(item, cands, r);
  }
  // orta (kelime → kod) ve zor (kod → kelime)
  for (let g = 0; g < 400; g++) {
    const target = pick(SIFRE_KELIMELER.filter((w) => w.length >= (L === 2 ? 4 : 3)), r);
    const tl = letters(target);
    const pool = SIFRE_KELIMELER.filter((w) => w !== target && letters(w).some((c) => tl.includes(c)));
    const exs = sample(pool, L === 2 ? 3 : 2, r);
    const U = [...new Set(exs.join('').split(''))];
    if (!tl.every((c) => U.includes(c)) || U.length > 9) continue;
    if (exs.some((w) => w === target)) continue;
    const digs = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], U.length, r);
    const map = Object.fromEntries(U.map((c, i) => [c, digs[i]]));
    const enc = (w) => w.split('').map((c) => map[c]).join('');
    const exHTML = exs.map((w) => `<div class="bz-codepair"><span>${w}</span><b>${enc(w)}</b></div>`).join('');
    if (L === 1) {
      const ans = enc(target);
      const seen = new Set([ans]);
      const cands = [textOpt(ans)];
      const add = (c) => { if (!seen.has(c) && cands.length < 4) { seen.add(c); cands.push(textOpt(c)); } };
      const a = ans.split(''); if (a.length > 2) { [a[1], a[2]] = [a[2], a[1]]; add(a.join('')); }
      add(ans.split('').reverse().join(''));
      let h = 0;
      while (cands.length < 4 && h++ < 40) { const c = ans.split(''); c[int(r, 0, c.length - 1)] = String(pick(digs, r)); add(c.join('')); }
      const item = {
        prompt: `Her harf hep aynı rakamla yazılıyor. Örneklere göre ${target} kelimesinin şifresi nedir?`,
        stem: `<div class="bz-codes">${exHTML}</div><p class="bz-code">${target} → ?</p>`,
        explain: `Örneklerde harfleri rakamlarla alt alta eşleriz: ${tl.map((c) => `${c}=${map[c]}`).join(', ')}. Böylece ${target} → ${ans}.`,
        check: (k) => k === 't:' + enc(target),
        layout: 'words',
      };
      return finalize(item, cands, r);
    }
    // zor: kod → kelime; seçenekler aynı harflerle kurulmuş dizilerdir
    const code = enc(target);
    const seen = new Set([target]);
    const cands = [textOpt(target)];
    const add = (w) => { if (!seen.has(w) && w.split('').every((c) => map[c]) && cands.length < 4) { seen.add(w); cands.push(textOpt(w)); } };
    for (const w of shuffle(SIFRE_KELIMELER, r)) if (w.length === target.length && letters(w).every((c) => U.includes(c))) add(w);
    let h = 0;
    while (cands.length < 4 && h++ < 60) {
      const t = target.split('');
      const i = int(r, 0, t.length - 1), j = int(r, 0, t.length - 1);
      if (r() < 0.5) [t[i], t[j]] = [t[j], t[i]]; else t[i] = pick(U, r);
      add(t.join(''));
    }
    if (cands.length < 4) continue;
    const item = {
      prompt: `Her harf hep aynı rakamla yazılıyor. Örneklere göre ${code} şifresi hangi harf dizisidir?`,
      stem: `<div class="bz-codes">${exHTML}</div><p class="bz-code">${code} → ?</p>`,
      explain: `Rakamları örneklerde bulup harfe çeviririz: ${code.split('').map((d) => `${d}=${U.find((c) => String(map[c]) === d)}`).join(', ')}. Cevap ${target}.`,
      check: (k) => k === 't:' + target,
      layout: 'words',
      _map: map,
    };
    return finalize(item, cands, r);
  }
  throw new Error('şifre üretilemedi');
}
