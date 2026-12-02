import { int, pick, shuffle, sample, CV, svg, f1, finalize, numOptions, numOpt, textOpt, COLORS } from './core.js';

/* ---------------- KONUM HAFIZASI ---------------- */
function gridMem(n, lit, size, colors = null) {
  const p = 4, s = (size - 2 * p) / n;
  let out = `<rect x="1" y="1" width="${size - 2}" height="${size - 2}" rx="8" fill="${CV.bg}" stroke="${CV.l}"/>`;
  for (let i = 0; i < n * n; i++) {
    const x = p + (i % n) * s, y = p + Math.floor(i / n) * s;
    const on = lit.indexOf(i);
    const fill = on >= 0 ? (colors ? CV[colors[on]] : CV.e) : CV.el;
    out += `<rect x="${f1(x + 1.5)}" y="${f1(y + 1.5)}" width="${f1(s - 3)}" height="${f1(s - 3)}" rx="4" fill="${fill}" stroke="${CV.l}"/>`;
  }
  return svg(size, size, out);
}
export function konum(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const n = [3, 4, 4, 5][L];
  const k = [3, 5, 6, 7][L];
  const colored = L === 3;
  const lit = sample(Array.from({ length: n * n }, (_, i) => i), k, r).sort((a, b) => a - b);
  const cols = colored ? lit.map(() => pick(['e', 'a', 'b'], r)) : null;
  const key = (l, c) => l.map((x, i) => x + (c ? c[i] : '')).sort().join(',');
  const neighbors = (i) => [i - 1, i + 1, i - n, i + n].filter((j) => j >= 0 && j < n * n && !(Math.abs((j % n) - (i % n)) > 1));
  const moveOne = () => {
    const l = lit.slice(); const c = cols ? cols.slice() : null;
    for (let g = 0; g < 30; g++) {
      const a = int(r, 0, l.length - 1); const nb = neighbors(l[a]).filter((j) => !l.includes(j));
      if (nb.length) { l[a] = pick(nb, r); break; }
    }
    const order = l.map((v, i) => [v, c ? c[i] : null]).sort((x, y) => x[0] - y[0]);
    return [order.map((x) => x[0]), c ? order.map((x) => x[1]) : null];
  };
  const swapColor = () => {
    const c = cols.slice(); const a = int(r, 0, c.length - 1); let b = int(r, 0, c.length - 1);
    let g = 0; while (c[b] === c[a] && g++ < 20) b = int(r, 0, c.length - 1);
    [c[a], c[b]] = [c[b], c[a]]; return [lit, c];
  };
  const mirror = () => { const pairs = lit.map((v, i) => [Math.floor(v / n) * n + (n - 1 - (v % n)), cols ? cols[i] : null]).sort((x, y) => x[0] - y[0]); return [pairs.map((x) => x[0]), cols ? pairs.map((x) => x[1]) : null]; };
  const size = 88;
  const cands = [{ key: key(lit, cols), html: gridMem(n, lit, size, cols) }];
  const seen = new Set([cands[0].key]);
  const add = ([l, c]) => { const kk = key(l, c); if (!seen.has(kk) && cands.length < 4) { seen.add(kk); cands.push({ key: kk, html: gridMem(n, l, size, c) }); } };
  const pool = colored ? [swapColor(), moveOne(), swapColor(), moveOne()] : [moveOne(), mirror(), moveOne(), moveOne()];
  for (const x of pool) add(x);
  let g = 0;
  while (cands.length < 4 && g++ < 40) add(moveOne());
  const item = {
    prompt: colored ? 'Az önce gördüğün kareler ve renkleri hangisiydi?' : 'Az önce hangi kareler yanıyordu?',
    memo: { frames: [`<div class="bz-row">${`<div class="bz-cell big">${gridMem(n, lit, 150, cols)}</div>`}</div>`], ms: [3500, 4500, 5000, 6000][L], label: 'Yanan kareleri aklında tut.' },
    stem: '',
    explain: 'Yanan kareleri tek tek değil, oluşturdukları şekil olarak hatırlamak işe yarar (bir “L”, bir çapraz çizgi gibi). Seçeneklerde tek bir karesi kaymış olanlara dikkat.',
    check: (kk) => kk === key(lit, cols),
  };
  return finalize(item, cands, r);
}

/* ---------------- SAHNE HAFIZASI ---------------- */
export const NESNE = {
  yildiz: { tr: 'yıldız', gen: 'yıldızın', draw: (c) => `<polygon points="${Array.from({ length: 10 }, (_, i) => { const a = (Math.PI / 5) * i - Math.PI / 2; const rr = i % 2 ? 6 : 14; return `${f1(20 + rr * Math.cos(a))},${f1(20 + rr * Math.sin(a))}`; }).join(' ')}" fill="${CV.a}" stroke="${CV.i}" stroke-width="1"/>` },
  kalp: { tr: 'kalp', gen: 'kalbin', draw: () => `<path d="M20,32 C6,22 6,10 14,9 C18,8 20,12 20,13 C20,12 22,8 26,9 C34,10 34,22 20,32 Z" fill="${CV.b}" stroke="${CV.i}" stroke-width="1"/>` },
  gunes: { tr: 'güneş', gen: 'güneşin', draw: () => `<g stroke="${CV.a}" stroke-width="2.4" stroke-linecap="round">${Array.from({ length: 8 }, (_, i) => { const a = (Math.PI / 4) * i; return `<line x1="${f1(20 + 10 * Math.cos(a))}" y1="${f1(20 + 10 * Math.sin(a))}" x2="${f1(20 + 16 * Math.cos(a))}" y2="${f1(20 + 16 * Math.sin(a))}"/>`; }).join('')}</g><circle cx="20" cy="20" r="8" fill="${CV.a}"/>` },
  agac: { tr: 'ağaç', gen: 'ağacın', draw: () => `<rect x="17" y="24" width="6" height="12" fill="${CV.m}"/><circle cx="20" cy="17" r="11" fill="${CV.e}"/>` },
  ev: { tr: 'ev', gen: 'evin', draw: () => `<polygon points="20,5 35,18 5,18" fill="${CV.b}"/><rect x="9" y="18" width="22" height="16" fill="${CV.as}" stroke="${CV.i}" stroke-width="1"/><rect x="17" y="24" width="6" height="10" fill="${CV.s}"/>` },
  balik: { tr: 'balık', gen: 'balığın', draw: () => `<ellipse cx="18" cy="20" rx="12" ry="7" fill="${CV.s}"/><polygon points="29,20 37,13 37,27" fill="${CV.s}"/><circle cx="12" cy="18" r="1.6" fill="${CV.el}"/>` },
  ay: { tr: 'ay', gen: 'ayın', draw: () => `<path d="M24,6 A14,14 0 1 0 24,34 A11,11 0 1 1 24,6 Z" fill="${CV.s}"/>` },
  cicek: { tr: 'çiçek', gen: 'çiçeğin', draw: () => `<line x1="20" y1="22" x2="20" y2="37" stroke="${CV.e}" stroke-width="2.4"/>${Array.from({ length: 5 }, (_, i) => { const a = (Math.PI * 2 * i) / 5; return `<circle cx="${f1(20 + 6 * Math.cos(a))}" cy="${f1(15 + 6 * Math.sin(a))}" r="4.6" fill="${CV.b}"/>`; }).join('')}<circle cx="20" cy="15" r="3.4" fill="${CV.a}"/>` },
  top: { tr: 'top', gen: 'topun', draw: () => `<circle cx="20" cy="20" r="12" fill="${CV.el}" stroke="${CV.i}" stroke-width="1.4"/><path d="M8,20 Q20,12 32,20 M8,20 Q20,28 32,20" fill="none" stroke="${CV.b}" stroke-width="1.6"/>` },
  semsiye: { tr: 'şemsiye', gen: 'şemsiyenin', draw: () => `<path d="M5,20 A15,13 0 0 1 35,20 Z" fill="${CV.e}"/><path d="M20,20 L20,32 Q20,36 16,35" fill="none" stroke="${CV.i}" stroke-width="1.8"/>` },
};
const NKEYS = Object.keys(NESNE);
const icon = (k, s = 40) => svg(s, s, `<g transform="scale(${s / 40})">${NESNE[k].draw()}</g>`);
function sceneSVG(cols, rows, slots, cell = 48) {
  const w = cols * cell + 8, h = rows * cell + 8;
  let out = `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="10" fill="${CV.bg}" stroke="${CV.l}"/>`;
  for (let i = 0; i < cols * rows; i++) {
    const x = 4 + (i % cols) * cell, y = 4 + Math.floor(i / cols) * cell;
    out += `<rect x="${x + 2}" y="${y + 2}" width="${cell - 4}" height="${cell - 4}" rx="6" fill="${CV.el}" stroke="${CV.l}"/>`;
    if (slots[i]) out += `<g transform="translate(${x + (cell - 40) / 2},${y + (cell - 40) / 2})">${NESNE[slots[i]].draw()}</g>`;
  }
  return svg(w, h, out);
}
function miniMap(cols, rows, at, size = 70) {
  const cell = (size - 8) / Math.max(cols, rows);
  const w = cols * cell + 8, h = rows * cell + 8;
  let out = `<rect x="1" y="1" width="${f1(w - 2)}" height="${f1(h - 2)}" rx="6" fill="${CV.bg}" stroke="${CV.l}"/>`;
  for (let i = 0; i < cols * rows; i++) {
    const x = 4 + (i % cols) * cell, y = 4 + Math.floor(i / cols) * cell;
    out += `<rect x="${f1(x + 1)}" y="${f1(y + 1)}" width="${f1(cell - 2)}" height="${f1(cell - 2)}" rx="3" fill="${i === at ? CV.e : CV.el}" stroke="${CV.l}"/>`;
  }
  return svg(Math.ceil(w), Math.ceil(h), out);
}
export function sahne(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const [cols, rows, nObj, nTypes] = [[3, 2, 4, 4], [3, 3, 6, 4], [4, 3, 8, 5], [4, 3, 10, 6]][L];
  for (let g = 0; g < 300; g++) {
    const types = sample(NKEYS, nTypes, r);
    const objs = types.slice();
    while (objs.length < nObj) objs.push(pick(types, r));
    const pos = sample(Array.from({ length: cols * rows }, (_, i) => i), nObj, r);
    const slots = Array(cols * rows).fill(null);
    pos.forEach((p, i) => { slots[p] = objs[i]; });
    const count = (t) => slots.filter((x) => x === t).length;
    const variants = L === 0 ? ['yok', 'say'] : L === 1 ? ['yok', 'say', 'nerede'] : L === 2 ? ['say', 'nerede', 'yok'] : ['komsu', 'say', 'nerede'];
    const v = pick(variants, r);
    const memo = { frames: [`<div class="bz-row"><div class="bz-cell big">${sceneSVG(cols, rows, slots, L >= 2 ? 50 : 56)}</div></div>`], ms: [6000, 8000, 10000, 12000][L], label: 'Resme iyice bak: ne var, kaç tane, nerede?' };
    let item, cands;
    if (v === 'say') {
      const multi = types.filter((t) => count(t) >= 2);
      const t = multi.length ? pick(multi, r) : pick(types, r);
      const ans = count(t);
      cands = numOptions(ans, r, { spread: 2, min: 0, extra: [ans + 1, ans - 1, ans + 2] }).map(numOpt);
      item = { prompt: `Resimde kaç tane ${NESNE[t].tr} vardı?`, explain: `Resimde ${ans} tane ${NESNE[t].tr} vardı. Bakarken aynı türden olanları gruplayıp saymak (“3 yıldız, 2 kalp…”) hatırlamayı kolaylaştırır.`, check: (k) => k === 'n:' + count(t), layout: 'nums' };
    } else if (v === 'yok') {
      const absent = NKEYS.filter((k) => !types.includes(k));
      if (!absent.length) continue;
      const a = pick(absent, r);
      const pres = sample(types, 3, r);
      cands = [a, ...pres].map((k) => ({ key: 'o:' + k, html: icon(k, 48) }));
      item = { prompt: 'Hangisi resimde YOKTU?', explain: `Resimde ${NESNE[a].tr} yoktu. Diğer üçü resimdeydi.`, check: (k) => k === 'o:' + a && !slots.includes(a) };
    } else if (v === 'nerede') {
      const uniq = types.filter((t) => count(t) === 1);
      if (!uniq.length) continue;
      const t = pick(uniq, r);
      const at = slots.indexOf(t);
      const others = sample(Array.from({ length: cols * rows }, (_, i) => i).filter((i) => i !== at), 3, r);
      cands = [at, ...others].map((p) => ({ key: 'p:' + p, html: miniMap(cols, rows, p) }));
      item = { prompt: `${NESNE[t].tr[0].toLocaleUpperCase('tr') + NESNE[t].tr.slice(1)} hangi kutudaydı?`, explain: `${NESNE[t].tr[0].toLocaleUpperCase('tr') + NESNE[t].tr.slice(1)} ${Math.floor(at / cols) + 1}. satır, ${(at % cols) + 1}. sütundaydı. Yerleri “üst sıra sol köşe” gibi kelimelerle aklında tutabilirsin.`, check: (k) => k === 'p:' + slots.indexOf(t) };
    } else {
      const uniq = types.filter((t) => count(t) === 1 && (slots.indexOf(t) % cols) < cols - 1 && slots[slots.indexOf(t) + 1]);
      if (!uniq.length) continue;
      const t = pick(uniq, r);
      const at = slots.indexOf(t);
      const right = slots[at + 1];
      const near = [slots[at - 1], slots[at - cols], slots[at + cols]].filter((x, i) => x && x !== right && (i !== 0 || at % cols > 0));
      const pool = [...new Set([...near, ...shuffle(NKEYS, r)])].filter((x) => x !== right && x !== t);
      cands = [right, ...pool.slice(0, 3)].map((k) => ({ key: 'o:' + k, html: icon(k, 48) }));
      item = { prompt: `${NESNE[t].gen[0].toLocaleUpperCase('tr') + NESNE[t].gen.slice(1)} hemen sağındaki kutuda ne vardı?`, explain: `${NESNE[t].gen[0].toLocaleUpperCase('tr') + NESNE[t].gen.slice(1)} sağında ${NESNE[right].tr} vardı. Resmi satır satır, bir hikâye gibi okumak (“ağaç, yanında balık…”) komşulukları hatırlatır.`, check: (k) => k === 'o:' + slots[slots.indexOf(t) + 1] };
    }
    item.memo = memo;
    item.stem = '';
    item._slots = slots;
    return finalize(item, cands, r);
  }
  throw new Error('sahne üretilemedi');
}

/* ---------------- RAKAM DİZİSİ HAFIZASI ---------------- */
export function rakam(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const len = [4, 5, 6, 7][L];
  const variant = L === 0 ? 'ayni' : L === 1 ? pick(['ayni', 'ters'], r) : L === 2 ? pick(['ters', 'kacinci', 'ayni'], r) : pick(['sirala', 'ters', 'kacinci'], r);
  let d;
  if (variant === 'sirala') d = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], len, r);
  else { d = []; while (d.length < len) { const x = int(r, 1, 9); if (x !== d[d.length - 1] && d.filter((y) => y === x).length < 2) d.push(x); } }
  const memo = { frames: d.map((x) => `<div class="bz-digit">${x}</div>`), ms: L >= 2 ? 900 : 1100, label: 'Rakamları sırayla aklında tut.' };
  let ans, prompt, explain, cands;
  const fmt = (a) => a.join(' ');
  if (variant === 'kacinci') {
    const pos = int(r, 2, len);
    ans = d[pos - 1];
    prompt = `Gördüğün dizide ${pos}. rakam hangisiydi?`;
    explain = `Dizi ${fmt(d)} idi; ${pos}. rakam ${ans}. Rakamları ikişer üçer gruplayarak (${fmt(d.slice(0, 3))} / ${fmt(d.slice(3))}) tutmak işe yarar.`;
    const extra = [d[pos - 2], d[pos], d[pos - 3]].filter((x) => x !== undefined && x !== ans);
    cands = numOptions(ans, r, { spread: 3, min: 1, extra }).filter((x) => x <= 9).map(numOpt);
    let k = 1; while (cands.length < 4) { const v = ((ans + k++ * 2) % 9) + 1; if (!cands.some((c) => c.key === 'n:' + v)) cands.push(numOpt(v)); }
    const item = { prompt, explain, memo, stem: '', check: (key) => key === 'n:' + d[pos - 1], layout: 'nums' };
    return finalize(item, cands.slice(0, 4), r);
  }
  const target = variant === 'ayni' ? d.slice() : variant === 'ters' ? d.slice().reverse() : d.slice().sort((a, b) => a - b);
  prompt = variant === 'ayni' ? 'Hangi diziyi gördün?' : variant === 'ters' ? 'Gördüğün diziyi TERSTEN (sondan başa) söylersen hangisi olur?' : 'Gördüğün rakamları KÜÇÜKTEN BÜYÜĞE dizersen hangisi olur?';
  explain = `Dizi ${fmt(d)} idi. ${variant === 'ayni' ? 'Kendi içinden tekrar ederek tutmak işe yarar.' : variant === 'ters' ? 'Tersi: ' + fmt(target) + '. Önce diziyi içinden söyleyip sonra sondan başa okuruz.' : 'Sıralı hali: ' + fmt(target) + '.'}`;
  const seen = new Set([fmt(target)]);
  cands = [textOpt(fmt(target))];
  const add = (a) => { const k = fmt(a); if (!seen.has(k) && cands.length < 4) { seen.add(k); cands.push(textOpt(k)); } };
  if (variant === 'ters') add(d);
  if (variant === 'sirala') { add(d.slice().sort((a, b) => b - a)); }
  let g = 0;
  while (cands.length < 4 && g++ < 60) {
    const a = target.slice();
    if (r() < 0.55) { const i = int(r, 0, a.length - 2); [a[i], a[i + 1]] = [a[i + 1], a[i]]; }
    else { const i = int(r, 0, a.length - 1); a[i] = ((a[i] + int(r, 1, 7)) % 9) + 1; }
    add(a);
  }
  const item = { prompt, explain, memo, stem: '', check: (key) => key === 't:' + fmt(target), layout: 'words' };
  return finalize(item, cands, r);
}
