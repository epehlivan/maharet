#!/usr/bin/env node
/**
 * BİLSEM soru üreticisi doğrulayıcısı.
 * Her tip × seviye için N tohumlu soru üretir ve şunları denetler:
 *  - tam olarak bir seçenek doğru (bağımsız kural denetimi `check` ile) ve bu `answer` indeksidir
 *  - çeldiriciler birbirinin ve doğru cevabın kopyası değil (anahtar ve görsel/HTML düzeyinde)
 *  - metinlerde NaN / undefined yok; hafıza sorularında ezber karesi var
 *  - tipe özel ek denetimler (terazi kaba kuvvet çözümü, tablo kural tekliği, sözcük ilişkileri…)
 * Kullanım: node scripts/check-bilsem.mjs [adet=200]
 */
import { TYPES, LEVELS, makeItem } from '../js/bilsem/index.js';
import { teraziSolve, TABLO_RULES2, TABLO_RULES3 } from '../js/bilsem/sayisal.js';
import { ES_REL, ZIT_REL, BENZ, KATEGORI } from '../js/bilsem/sozel.js';
import { cubeSum, hiddenCount } from '../js/bilsem/uzamsal.js';

const N = Number(process.argv[2]) || 200;
const norm = (h) => String(h).replace(/id="[^"]*"/g, '').replace(/url\(#[^)]*\)/g, 'url()');
const catOf = new Map(KATEGORI.flatMap(([n, , ws]) => ws.map((w) => [w, n])));
let fails = 0;
const rows = [];
const fail = (msg) => { fails++; if (fails <= 40) console.error('  ✗ ' + msg); };

for (const t of TYPES) {
  for (const { id: lv } of LEVELS) {
    let ok = 0;
    const variety = new Set();
    for (let s = 1; s <= N; s++) {
      const seed = s * 7919 + 13;
      let it;
      try { it = makeItem(t.id, lv, seed); } catch (e) { fail(`${t.id}/${lv}/${seed}: üretim hatası ${e.message}`); continue; }
      const tag = `${t.id}/${lv}/${seed}`;
      const before = fails;
      const isCells = it.layout === 'cells';
      if (!Array.isArray(it.options) || it.options.length < 4) fail(`${tag}: seçenek sayısı ${it.options && it.options.length}`);
      if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer >= it.options.length) fail(`${tag}: geçersiz answer ${it.answer}`);
      const passing = it.options.map((o, i) => (it.check(o.key) ? i : -1)).filter((i) => i >= 0);
      if (passing.length !== 1) fail(`${tag}: doğru seçenek sayısı ${passing.length}`);
      else if (passing[0] !== it.answer) fail(`${tag}: doğru seçenek answer ile uyuşmuyor`);
      if (!isCells) {
        const keys = it.options.map((o) => o.key);
        if (new Set(keys).size !== keys.length) fail(`${tag}: aynı anahtarlı seçenek`);
        const htmls = it.options.map((o) => norm(o.html));
        if (new Set(htmls).size !== htmls.length) fail(`${tag}: görsel olarak aynı iki seçenek`);
      } else {
        const figs = it.options.map((o) => o.fig);
        const counts = figs.reduce((m, f) => m.set(f, (m.get(f) || 0) + 1), new Map());
        const odd = [...counts.entries()].filter(([, c]) => c === 1);
        if (odd.length !== 1 || figs[it.answer] !== odd[0][0] || counts.size !== 2) fail(`${tag}: farklı olan tek değil`);
        const htmls = new Set(it.options.map((o) => norm(o.html)));
        if (htmls.size !== 2) fail(`${tag}: hücre görselleri 2 türde değil (${htmls.size})`);
      }
      const blob = [it.prompt, it.stem, it.explain, ...(it.options || []).map((o) => o.html), ...((it.memo && it.memo.frames) || [])].join(' ');
      if (/NaN|undefined|null,|Infinity/.test(blob)) fail(`${tag}: metinde NaN/undefined`);
      if (!(it.time > 0)) fail(`${tag}: süre yok`);
      if (['konum', 'sahne', 'rakam'].includes(t.id) && !(it.memo && it.memo.frames && it.memo.frames.length)) fail(`${tag}: ezber karesi yok`);
      const ansOpt = it.options[it.answer];
      // ---- tipe özel bağımsız denetimler
      if (t.id === 'terazi') {
        const sols = teraziSolve(it._scales, it._query, it._unit);
        if (sols.length !== 1 || 'n:' + sols[0] !== ansOpt.key) fail(`${tag}: terazi çözümü tek değil ya da farklı (${sols})`);
      }
      if (t.id === 'tablo') {
        const all = it._three ? TABLO_RULES3 : TABLO_RULES2;
        const fits = all.filter(([, f]) => it._rows.slice(0, 2).every((x, i) => f(...x) === it._outs[i]));
        const preds = new Set(fits.map(([, f]) => f(...it._rows[2])));
        if (preds.size !== 1 || 'n:' + [...preds][0] !== ansOpt.key) fail(`${tag}: tablo kuralı tek anlamlı değil`);
      }
      if (t.id === 'kup' && it._h && it._variant !== 'gorunus') {
        const sum = cubeSum(it._h), hid = hiddenCount(it._h);
        const exp = it._variant === 'say' ? sum : it._variant === 'gizli' ? hid : it._box.nx * it._box.ny * it._box.H - sum;
        if ('n:' + exp !== ansOpt.key) fail(`${tag}: küp sayısı tutmuyor`);
        // merdiven kuralı: arka sütun öndekinden kısa olamaz
        const h = it._h;
        for (let x = 0; x < h.length; x++) for (let y = 0; y < h[0].length; y++) {
          if ((x && h[x][y] > h[x - 1][y]) || (y && h[x][y] > h[x][y - 1])) fail(`${tag}: yapı tek anlamlı çizilemez`);
        }
      }
      if (t.id === 'sifre' && it._map) {
        const code = it.prompt.match(/(\d+) şifresi/)[1];
        const inv = Object.fromEntries(Object.entries(it._map).map(([c, d]) => [String(d), c]));
        const dec = code.split('').map((d) => inv[d]).join('');
        if ('t:' + dec !== ansOpt.key) fail(`${tag}: şifre çözümü tutmuyor`);
      }
      if (t.id === 'anlam') {
        const rel = it._rel === 'zit' ? ZIT_REL : ES_REL;
        const word = (o) => o.key.slice(2);
        if (!(rel.get(it._w) || new Set()).has(word(ansOpt))) fail(`${tag}: doğru cevap ilişkide değil`);
        it.options.forEach((o, i) => { if (i !== it.answer && (rel.get(it._w) || new Set()).has(word(o))) fail(`${tag}: çeldirici de doğru: ${word(o)}`); });
      }
      if (t.id === 'benzesim') {
        const pairs = BENZ.find(([n]) => n === it._name)[2];
        const valid = new Set(pairs.filter(([x]) => x === it._C).map(([, y]) => y));
        it.options.forEach((o, i) => {
          const w = o.key.slice(2);
          if (i === it.answer && !valid.has(w)) fail(`${tag}: benzeşim cevabı geçersiz`);
          if (i !== it.answer && valid.has(w)) fail(`${tag}: benzeşim çeldiricisi de doğru`);
        });
      }
      if (t.id === 'siniflama' && /gruba girmez/.test(it.prompt)) {
        const cats = it.options.map((o) => catOf.get(o.key.slice(2)));
        const cnt = cats.reduce((m, c) => m.set(c, (m.get(c) || 0) + 1), new Map());
        if (cnt.size !== 2 || cnt.get(cats[it.answer]) !== 1) fail(`${tag}: sınıflama tek anlamlı değil`);
      }
      if (fails === before) ok++;
      variety.add(norm(it.stem || '') + norm((it.memo && it.memo.frames.join('')) || '') + it.prompt + it.options.map((o) => o.key).join('|'));
    }
    rows.push({ tip: t.id, seviye: lv, uretilen: N, gecen: ok, farkli: variety.size });
  }
}
console.table(rows);
const total = rows.reduce((a, r) => a + r.uretilen, 0);
const passed = rows.reduce((a, r) => a + r.gecen, 0);
console.log(`Toplam: ${passed}/${total} soru geçti · ${TYPES.length} tip × ${LEVELS.length} seviye`);
if (fails) { console.error(`${fails} hata`); process.exit(1); }
