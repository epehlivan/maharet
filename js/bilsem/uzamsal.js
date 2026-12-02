import { int, pick, shuffle, sample, CV, svg, f1, finalize, numOptions, numOpt } from './core.js';

/* ---------------- KÜP SAYMA ve GÖRÜNÜŞ ----------------
 * Yapılar "köşeye yaslanmış merdiven" biçimindedir: arka köşe en yüksek, öne doğru
 * yükseklik azalır ya da aynı kalır. Bu sayede çizim tek anlamlıdır ve gizli küpler
 * (önündekilerin ardında/altında kalanlar) mantıkla bulunabilir.
 */
function planePartition(nx, ny, H, r, minSum, maxSum) {
  for (let g = 0; g < 500; g++) {
    const h = Array.from({ length: nx }, () => Array(ny).fill(0));
    for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) {
      const cap = Math.min(x ? h[x - 1][y] : H, y ? h[x][y - 1] : H);
      h[x][y] = x === 0 && y === 0 ? H : int(r, 0, cap);
    }
    const sum = h.flat().reduce((a, b) => a + b, 0);
    if (sum >= minSum && sum <= maxSum && h[nx - 1].some((v) => v) && h.some((col) => col[ny - 1])) return h;
  }
  return null;
}
const has = (h, x, y, z) => x >= 0 && y >= 0 && x < h.length && y < h[0].length && z >= 0 && z < h[x][y];
export function hiddenCount(h) {
  let n = 0;
  for (let x = 0; x < h.length; x++) for (let y = 0; y < h[0].length; y++) for (let z = 0; z < h[x][y]; z++) {
    if (has(h, x + 1, y, z) && has(h, x, y + 1, z) && has(h, x, y, z + 1)) n++;
  }
  return n;
}
export function cubeSum(h) { return h.flat().reduce((a, b) => a + b, 0); }

function isoSVG(h, s = 22, { arrow = false } = {}) {
  const nx = h.length, ny = h[0].length;
  const H = Math.max(...h.flat());
  const c30 = 0.866 * s, s30 = 0.5 * s;
  const P = (x, y, z) => [(x - y) * c30, (x + y) * s30 - z * s];
  const minX = -ny * c30 - 4, maxX = nx * c30 + 4, minY = -H * s - 4, maxY = (nx + ny) * s30 + 4;
  const ox = -minX + (arrow ? 46 : 6), oy = -minY + 6;
  const T = ([X, Y]) => `${f1(X + ox)},${f1(Y + oy)}`;
  const poly = (pts, fill) => `<polygon points="${pts.map(T).join(' ')}" fill="${fill}" stroke="${CV.i}" stroke-width="1.1" stroke-linejoin="round"/>`;
  const cubes = [];
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) for (let z = 0; z < h[x][y]; z++) cubes.push([x, y, z]);
  cubes.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]) || a[2] - b[2]);
  let out = '';
  // zemin
  out += poly([P(0, 0, 0), P(nx, 0, 0), P(nx, ny, 0), P(0, ny, 0)], CV.bg);
  for (const [x, y, z] of cubes) {
    out += poly([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], CV.el);
    out += poly([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], CV.a);
    out += poly([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], CV.as);
  }
  let w = maxX - minX + (arrow ? 52 : 12), hh = maxY - minY + 12;
  if (arrow) {
    // sol önden (y+) bakış oku
    const [ax, ay] = P(nx / 2, ny + 2.2, 0.6);
    const [bx, by] = P(nx / 2, ny + 0.35, 0.6);
    out += `<line x1="${f1(ax + ox)}" y1="${f1(ay + oy)}" x2="${f1(bx + ox)}" y2="${f1(by + oy)}" stroke="${CV.b}" stroke-width="4" stroke-linecap="round" marker-end="url(#bzah)"/>`;
    out += `<text x="${f1(ax + ox - 4)}" y="${f1(ay + oy + 16)}" font-size="13" font-family="Plus Jakarta Sans,sans-serif" font-weight="700" fill="${CV.b}" text-anchor="middle">bakış</text>`;
    out = `<defs><marker id="bzah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${CV.b}"/></marker></defs>` + out;
    hh += s * 1.6;
  }
  return svg(Math.ceil(w), Math.ceil(hh), out);
}

/** Sol-ön (y+) yönünden görünüş: soldan sağa x büyükten küçüğe, sütun yüksekliği = o x'teki en yüksek. */
// Çizimde x ekseni sağ-aşağı, y ekseni sol-aşağı doğru gider. Sol-alttan (y+) bakan kişi
// sağ-yukarıya döner; x'in arttığı yön onun SAĞIdır. Bu yüzden soldan sağa x = 0 … nx-1.
function frontView(h) {
  const nx = h.length;
  const prof = [];
  for (let x = 0; x < nx; x++) prof.push(Math.max(...h[x]));
  return prof;
}
// Sağ-alttan (x+) bakan kişi sol-yukarıya döner; y'nin arttığı yön onun SOLUdur.
function rightView(h) {
  const ny = h[0].length;
  const prof = [];
  for (let y = ny - 1; y >= 0; y--) prof.push(Math.max(...h.map((col) => col[y])));
  return prof;
}
function profileSVG(prof, H, s = 14) {
  const w = prof.length * s + 12, hh = H * s + 12;
  let out = `<rect x="1" y="1" width="${w - 2}" height="${hh - 2}" rx="5" fill="${CV.bg}" stroke="${CV.l}"/>`;
  prof.forEach((v, i) => {
    for (let z = 0; z < v; z++) out += `<rect x="${6 + i * s}" y="${hh - 6 - (z + 1) * s}" width="${s}" height="${s}" fill="${CV.as}" stroke="${CV.i}" stroke-width="1"/>`;
  });
  out += `<line x1="4" y1="${hh - 6}" x2="${w - 4}" y2="${hh - 6}" stroke="${CV.m}" stroke-width="1.5"/>`;
  return svg(w, hh, out);
}

export function kup(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  const cfg = [
    { nx: 2, ny: 2, H: 2, min: 4, max: 7 },
    { nx: 3, ny: 2, H: 3, min: 7, max: 12 },
    { nx: 3, ny: 3, H: 3, min: 10, max: 18 },
    { nx: 3, ny: 3, H: 4, min: 13, max: 24 },
  ][L];
  let variant = L === 0 ? 'say' : L === 1 ? pick(['say', 'say', 'gorunus'], r) : L === 2 ? pick(['say', 'gizli', 'gorunus'], r) : pick(['say', 'tamamla', 'gorunus', 'gizli'], r);
  let h = null;
  for (let g = 0; g < 200; g++) {
    const c = planePartition(cfg.nx, cfg.ny, cfg.H, r, cfg.min, cfg.max);
    if (!c) continue;
    const hd = hiddenCount(c);
    if ((variant === 'gizli' || (variant === 'say' && L >= 1)) && hd === 0) continue;
    if (variant === 'gorunus' && frontView(c).join() === rightView(c).join()) continue;
    h = c; break;
  }
  if (!h) { variant = 'say'; h = planePartition(cfg.nx, cfg.ny, cfg.H, r, 1, 99); }
  const sum = cubeSum(h), hid = hiddenCount(h);
  const stem = `<div class="bz-row">${`<div class="bz-cell big iso">${isoSVG(h, L >= 2 ? 26 : 30, { arrow: variant === 'gorunus' })}</div>`}</div>`;
  if (variant === 'gorunus') {
    const H = Math.max(...h.flat());
    const ans = frontView(h);
    const k = (p) => p.join('-');
    const cands = [{ key: k(ans), html: profileSVG(ans, H) }];
    const seen = new Set([k(ans)]);
    const add = (p) => { if (!seen.has(k(p)) && p.some((v) => v > 0) && cands.length < 4) { seen.add(k(p)); cands.push({ key: k(p), html: profileSVG(p, H) }); } };
    add(rightView(h));
    add(ans.slice().reverse());
    add(rightView(h).slice().reverse());
    let g = 0;
    while (cands.length < 4 && g++ < 40) { const p = ans.slice(); const i = int(r, 0, p.length - 1); p[i] = Math.max(1, Math.min(H, p[i] + pick([-1, 1], r))); add(p); }
    const item = {
      prompt: 'Küp yapısına okun gösterdiği yönden bakarsan hangi görüntüyü görürsün?',
      stem,
      explain: 'Bir yönden bakınca her sütunda yalnızca en yüksek küp yığını görünür; arkadakiler öndekilerin içinde kaybolur. Okun yönüne kendini koyup soldan sağa her sütunun en yüksek boyunu sayarız.',
      check: (key) => key === k(frontView(h)),
      _h: h, _variant: variant,
    };
    return finalize(item, cands, r);
  }
  let ans, prompt, explain, extra;
  if (variant === 'say') {
    ans = sum; extra = [sum - hid, sum + 1, sum - 1];
    prompt = 'Bu yapıda toplam kaç küp vardır? (Havada duran küp yoktur.)';
    explain = `Küpleri sütun sütun sayarız: her sütunun yüksekliğini bulup toplarız. Görünmeyen ${hid} küp de vardır, çünkü üstteki küpler boşlukta duramaz. Toplam ${sum} küp.`;
  } else if (variant === 'gizli') {
    ans = hid; extra = [sum - hid, hid + 1, Math.max(0, hid - 1)];
    prompt = 'Bu yapıda hiçbir yüzü görünmeyen kaç küp vardır?';
    explain = `Toplam ${sum} küp var; bunlardan ${sum - hid} tanesinin en az bir yüzü görünüyor. Önü, sağı ve üstü başka küple kapalı olanlar görünmez: ${hid} küp.`;
  } else {
    const n = cfg.nx * cfg.ny * cfg.H;
    ans = n - sum; extra = [sum, n - sum + hid, n - sum - 1];
    prompt = `Bu yapıyı ${cfg.nx}×${cfg.ny} tabanlı, ${cfg.H} kat yüksekliğinde dolu bir bloğa tamamlamak için kaç küp daha gerekir?`;
    explain = `Dolu blokta ${cfg.nx}×${cfg.ny}×${cfg.H} = ${n} küp olur. Yapıda ${sum} küp var (gizli olanlar dahil). ${n} − ${sum} = ${n - sum}.`;
  }
  const vals = numOptions(ans, r, { spread: 2, min: 0, extra });
  const item = { prompt, stem, explain, check: (key) => key === 'n:' + ans, layout: 'nums', _h: h, _variant: variant, _box: cfg };
  return finalize(item, vals.map(numOpt), r);
}

/* ---------------- KÂĞIT KATLAMA – DELME ---------------- */
const N = 4;
const refl = {
  V: ([r, c]) => [r, N - 1 - c],
  H: ([r, c]) => [N - 1 - r, c],
  D: ([r, c]) => [c, r],
};
function regionAfter(folds) {
  let cells = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) cells.push([r, c]);
  for (const f of folds) {
    if (f === 'V') cells = cells.filter(([, c]) => c >= N / 2);
    if (f === 'H') cells = cells.filter(([r]) => r >= N / 2);
    if (f === 'D') cells = cells.filter(([r, c]) => r >= c);
  }
  return cells;
}
const hk = (set) => set.map((p) => p.join(',')).sort().join(';');
function unfold(holes, folds) {
  let S = holes.map((p) => p.slice());
  for (let i = folds.length - 1; i >= 0; i--) {
    const m = S.map(refl[folds[i]]);
    const all = new Map();
    [...S, ...m].forEach((p) => all.set(p.join(','), p));
    S = [...all.values()];
  }
  return S;
}
function paperSVG(region, holes, size, { foldLine = null, folds = [] } = {}) {
  const s = (size - 10) / N, o = 5;
  const inRegion = new Set(region.map((p) => p.join(',')));
  let out = '';
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!inRegion.has(r + ',' + c)) {
      out += `<rect x="${o + c * s}" y="${o + r * s}" width="${s}" height="${s}" fill="none" stroke="${CV.l}" stroke-dasharray="2 3" stroke-width="0.8"/>`;
      continue;
    }
    const x = o + c * s, y = o + r * s;
    if (folds.includes('D') && r === c) out += `<polygon points="${x},${y} ${x},${y + s} ${x + s},${y + s}" fill="${CV.el}" stroke="${CV.i}" stroke-width="0.6"/>`;
    else out += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${CV.el}" stroke="${CV.l}" stroke-width="0.6"/>`;
  }
  // dış çerçeve vurgusu
  for (const [r, c] of holes) out += `<circle cx="${f1(o + c * s + s / 2)}" cy="${f1(o + r * s + s / 2)}" r="${f1(s * 0.22)}" fill="${CV.i}"/>`;
  const arrow = (x1, y1, x2, y2) => `<path d="M${f1(x1)},${f1(y1)} Q${f1((x1 + x2) / 2 + (y2 - y1) * 0.25)},${f1((y1 + y2) / 2 - (x2 - x1) * 0.25)} ${f1(x2)},${f1(y2)}" fill="none" stroke="${CV.s}" stroke-width="2.4" marker-end="url(#bzfa)"/>`;
  const defs = `<defs><marker id="bzfa" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${CV.s}"/></marker></defs>`;
  if (foldLine) out = defs + out;
  if (foldLine === 'V') {
    const minR = Math.min(...region.map((p) => p[0]));
    const ay = o + (minR + (4 - minR) * 0.3) * s;
    out += `<line x1="${o + 2 * s}" y1="${o + minR * s - 2}" x2="${o + 2 * s}" y2="${o + 4 * s + 2}" stroke="${CV.b}" stroke-width="2.4" stroke-dasharray="5 4"/>`;
    out += arrow(o + s, ay, o + 3 * s, ay);
  }
  if (foldLine === 'H') {
    const minC = Math.min(...region.map((p) => p[1]));
    const cx = o + (minC + (4 - minC) / 2) * s;
    out += `<line x1="${o + minC * s - 2}" y1="${o + 2 * s}" x2="${o + 4 * s + 2}" y2="${o + 2 * s}" stroke="${CV.b}" stroke-width="2.4" stroke-dasharray="5 4"/>`;
    out += arrow(cx - s * 0.6, o + s, cx - s * 0.6, o + 3 * s);
  }
  if (foldLine === 'D') {
    const reg = region;
    const minR = Math.min(...reg.map((p) => p[0])), maxR = Math.max(...reg.map((p) => p[0]));
    out += `<line x1="${o + minR * s - 2}" y1="${o + minR * s - 2}" x2="${o + (maxR + 1) * s + 2}" y2="${o + (maxR + 1) * s + 2}" stroke="${CV.b}" stroke-width="2.4" stroke-dasharray="5 4"/>`;
    const span = maxR + 1 - minR;
    out += arrow(o + (minR + span * 0.8) * s, o + (minR + span * 0.2) * s, o + (minR + span * 0.25) * s, o + (minR + span * 0.75) * s);
  }
  return svg(size, size, out);
}
const FOLD_TR = { V: 'sol yarı sağa katlanıyor', H: 'üst yarı aşağı katlanıyor', D: 'sağ üst köşe çapraz çizgiden sol alta katlanıyor' };
export function katlama(level, r) {
  const L = { kolay: 0, orta: 1, zor: 2, uzman: 3 }[level];
  let folds;
  if (L === 0) folds = [pick(['V', 'H'], r)];
  else if (L === 1) folds = shuffle(['V', 'H'], r);
  else if (L === 2) folds = pick([['V', 'H'], ['H', 'V'], ['D']], r);
  else folds = pick([['V', 'H', 'D'], ['H', 'V', 'D'], ['V', 'H', 'D'], ['D']], r);
  // Her katlama, o anki kâğıt parçasının simetri çizgisi boyuncadır; bu yüzden
  // açılış "delikler ∪ aynadaki eşleri" kuralıyla tam doğru hesaplanır.
  const region = regionAfter(folds);
  const usable = region.filter(([a, b]) => !(folds[folds.length - 1] === 'D' && a === b));
  const nh = Math.min(usable.length, [1, int(r, 1, 2), int(r, 2, 3), folds.length === 1 ? 3 : int(r, 1, 2)][L]);
  const holes = sample(usable, nh, r);
  const ans = unfold(holes, folds);
  const steps = [];
  let reg = regionAfter([]);
  folds.forEach((f, i) => {
    steps.push(`<div class="bz-step">${paperSVG(reg, [], 92, { foldLine: f, folds: folds.slice(0, i) })}<span>${i + 1}. katla</span></div>`);
    reg = regionAfter(folds.slice(0, i + 1));
  });
  steps.push(`<div class="bz-step">${paperSVG(reg, holes, 92, { folds })}<span>delik aç</span></div>`);
  const full = regionAfter([]);
  const draw = (S) => paperSVG(full, S, 92);
  const cands = [{ key: hk(ans), html: draw(ans) }];
  const seen = new Set([hk(ans)]);
  const add = (S) => { if (!seen.has(hk(S)) && S.length && cands.length < 4) { seen.add(hk(S)); cands.push({ key: hk(S), html: draw(S) }); } };
  const other = { V: 'H', H: 'V', D: 'V' };
  add(unfold(holes, folds.slice(1)));
  add(unfold(holes, folds.map((f) => other[f])));
  add(holes);
  add(unfold(holes, folds.slice(0, -1)));
  let g = 0;
  while (cands.length < 4 && g++ < 60) {
    const sh = holes.map(([a, b]) => [Math.min(N - 1, Math.max(0, a + pick([-1, 0, 1], r))), Math.min(N - 1, Math.max(0, b + pick([-1, 0, 1], r)))]);
    add(unfold(sh, folds));
  }
  const item = {
    prompt: `Kare kâğıt sırayla katlanıyor (${folds.map((f) => FOLD_TR[f]).join(', sonra ')}), sonra gösterilen yerden delikler açılıyor. Kâğıt tamamen açılınca hangisi görünür?`,
    stem: `<div class="bz-steps">${steps.join('<span class="op">→</span>')}</div>`,
    explain: `Kâğıdı açarken katlama adımlarını tersten geri alırız. Her açılışta delikler katlama çizgisine göre aynalanır; böylece delik sayısı her adımda iki katına çıkar (çizginin üstündeki delik hariç). Sonuçta ${ans.length} delik olur.`,
    check: (key) => key === hk(unfold(holes, folds)),
  };
  return finalize(item, cands, r);
}
