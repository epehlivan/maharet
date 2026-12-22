#!/usr/bin/env node
/**
 * Tablet Provaları doğrulayıcısı.
 * Her prova sorusunun cevabını veriden bağımsız olarak yeniden hesaplar (ayna, döndürme,
 * denklem çözümü, kelime şifresi, diziler, sayım, latin tablo, poliomino döndürme/ayna)
 * ve şunları denetler:
 *  - her provada tam 20 soru, her soruda 60 sn süre
 *  - tam olarak bir seçenek doğru ve bu "answer" indeksi
 *  - seçenekler birbirinin kopyası değil (anahtar ve HTML düzeyinde)
 *  - "Neden?" açıklaması var; metinlerde undefined/NaN yok
 *  - içerik deterministik (iki kez üretince aynı)
 *  - iki prova birbirinin kopyası değil
 *  - BİLSEM Tam Deneme: tam 49 soru, her soruda tam bir doğru seçenek ve açıklama, önceki
 *    provalardaki soruların kopyası değil, en fazla 3 küp sorusu
 * Kullanım: node scripts/check-provalar.mjs
 */
import { PROVALAR, buildProva, KINDS } from '../js/bilsem/prova.js';
import { ruleAt } from '../js/bilsem/tam49.js';

let fails = 0;
const fail = (m) => { fails++; console.error('  ✗ ' + m); };
const norm = (h) => String(h).replace(/id="[^"]*"/g, '').replace(/url\(#[^)]*\)/g, 'url()');

const ck = (cells) => { const mx = Math.min(...cells.map((p) => p[0])), my = Math.min(...cells.map((p) => p[1])); return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]).map((p) => p.join(',')).join(';'); };
function rotSet(cells) { const s = new Set(); let c = cells; for (let i = 0; i < 4; i++) { s.add(ck(c)); c = c.map(([x, y]) => [-y, x]); } return s; }

/** Denklem satırlarını çözer: sembol -> değer. Kaba kuvvet (1..20). */
function solveEq(rows, syms) {
  const eqs = rows.filter((r) => !r.includes('?'));
  const sols = [];
  const vals = Array.from({ length: 20 }, (_, i) => i + 1);
  const rec = (i, m) => {
    if (i === syms.length) {
      const ok = eqs.every((r) => {
        const ei = r.indexOf('=');
        const left = r.slice(0, ei).filter((t) => t !== '+').reduce((a, t) => a + m[t], 0);
        return left === Number(r[ei + 1]);
      });
      if (ok) sols.push({ ...m });
      return;
    }
    for (const v of vals) { m[syms[i]] = v; rec(i + 1, m); }
  };
  rec(0, {});
  return sols;
}
function evalRow(row, m) { return row.slice(0, row.indexOf('=')).filter((t) => t !== '+').reduce((a, t) => a + m[t], 0); }
const seqNext = (seq, cycle) => cycle[seq.length % cycle.length];

/** Sayı dizisi kuralı: bağımsız aday kurallardan tutarlı olanları uygular. */
function numNext(seq) {
  const cands = [];
  const d = seq.slice(1).map((x, i) => x - seq[i]);
  if (d.every((x) => x === d[0])) cands.push(seq[seq.length - 1] + d[0]);
  const ratio = seq.slice(1).map((x, i) => x / seq[i]);
  if (ratio.every((x) => x === ratio[0])) cands.push(seq[seq.length - 1] * ratio[0]);
  const dd = d.slice(1).map((x, i) => x - d[i]);
  if (dd.length && dd.every((x) => x === dd[0])) cands.push(seq[seq.length - 1] + d[d.length - 1] + dd[0]);
  const alt = d.every((x, i) => x === d[i % 2]);
  if (alt && d.length >= 3 && !d.every((x) => x === d[0])) cands.push(seq[seq.length - 1] + d[d.length % 2]);
  return [...new Set(cands)];
}

const summary = [];
const allStems = new Map();
for (const p of PROVALAR.filter((p) => p.id !== 'tam49')) {
  console.log('\n' + p.title + ' (' + p.id + ')');
  if (p.defs.length !== 20) fail(p.id + ': ' + p.defs.length + ' soru (20 olmalı)');
  const kinds = {};
  const items = buildProva(p.id);
  const again = buildProva(p.id);
  if (JSON.stringify(items) !== JSON.stringify(again)) fail(p.id + ': içerik deterministik değil');
  items.forEach((it, i) => {
    const d = p.defs[i];
    const tag = p.id + ' #' + (i + 1) + ' (' + KINDS[d.kind] + ')';
    kinds[KINDS[d.kind]] = (kinds[KINDS[d.kind]] || 0) + 1;
    if (it.time !== 60) fail(tag + ': süre ' + it.time);
    if (it.seed !== i || it.type !== p.type) fail(tag + ': tip/tohum hatalı');
    if (!it.explain || it.explain.length < 20) fail(tag + ': açıklama yok');
    if (/undefined|NaN/.test(JSON.stringify(it))) fail(tag + ': undefined/NaN');
    const nOpt = it.options.length;
    if (!(nOpt === 4 || nOpt === 5)) fail(tag + ': ' + nOpt + ' seçenek');
    if ((d.kind === 'farkli') !== (nOpt === 5)) fail(tag + ': seçenek sayısı tipe uymuyor');
    if (new Set(it.options.map((o) => o.key)).size !== nOpt) fail(tag + ': kopya seçenek (anahtar)');
    if (new Set(it.options.map((o) => norm(o.html))).size !== nOpt) fail(tag + ': kopya seçenek (görsel)');
    const v = d.verify;
    let correctKeys = [];
    switch (v.type) {
      case 'seq': {
        const sh = seqNext(v.seq.map((c) => c.shape), v.rule.shape);
        const co = seqNext(v.seq.map((c) => c.color), v.rule.color);
        v.seq.forEach((c, k) => { if (c.shape !== v.rule.shape[k % v.rule.shape.length] || c.color !== v.rule.color[k % v.rule.color.length]) fail(tag + ': dizi kurala uymuyor (' + (k + 1) + ')'); });
        correctKeys = ['f:' + sh + ':' + co + ':0'];
        if (v.correct !== correctKeys[0]) fail(tag + ': işaretli cevap kuraldan farklı');
        break;
      }
      case 'dots': {
        const nx = numNext(v.counts);
        if (nx.length !== 1) fail(tag + ': nokta dizisi kuralı tek değil (' + nx + ')');
        correctKeys = ['d:' + nx[0]];
        break;
      }
      case 'numseq': {
        const nx = numNext(v.seq);
        if (nx.length !== 1) fail(tag + ': sayı dizisi kuralı tek değil (' + nx + ')');
        correctKeys = ['n:' + nx[0]];
        break;
      }
      case 'oddnum': {
        const ok = v.rule.kind === 'multiple' ? (n) => n % v.rule.of === 0 : (n) => String(n).split('').reduce((a, c) => a + +c, 0) === v.rule.of;
        const odd = v.nums.filter((n) => !ok(n));
        if (odd.length !== 1 || v.nums.length - odd.length < 3) fail(tag + ': farklı sayı tek değil');
        correctKeys = odd.map((n) => 'n:' + n);
        break;
      }
      case 'oddpoly': {
        const rots = rotSet(v.base), mrots = rotSet(v.base.map(([x, y]) => [-x, y]));
        if ([...mrots].some((k) => rots.has(k))) fail(tag + ': şekil simetrik, aynası döndürmeyle elde edilir');
        const odd = v.opts.filter((c) => !rots.has(ck(c)));
        if (odd.length !== 1) fail(tag + ': döndürme olmayan şekil sayısı ' + odd.length);
        odd.forEach((c) => { if (!mrots.has(ck(c))) fail(tag + ': farklı şekil aynası değil'); });
        if (new Set(v.opts.map(ck)).size !== v.opts.length) fail(tag + ': aynı yönlü iki şekil');
        correctKeys = odd.map((c) => 'p:' + ck(c));
        break;
      }
      case 'grid': {
        const hits = v.opts.filter((k) => k === v.expect);
        if (hits.length !== 1) fail(tag + ': beklenen tablo ' + hits.length + ' seçenekte');
        correctKeys = ['g:' + v.expect];
        break;
      }
      case 'arrow': {
        const order = ['up', 'right', 'down', 'left'];
        const idx = v.dirs.map((x) => order.indexOf(x));
        const steps = idx.slice(1).map((x, k) => (x - idx[k] + 4) % 4);
        if (!steps.every((s) => s === steps[0]) || steps[0] === 0) fail(tag + ': ok dönüş adımı sabit değil');
        const nx = order[(idx[idx.length - 1] + steps[0]) % 4];
        if (nx !== v.correct) fail(tag + ': ok cevabı yanlış');
        const col = it.options[0].key.split(':')[2];
        correctKeys = ['f:arrow:' + col + ':' + { up: 0, right: 90, down: 180, left: 270 }[nx]];
        break;
      }
      case 'count-table': {
        const rows = v.rows;
        const miss = [];
        rows.forEach((r, ri) => r.forEach((c, ci) => { if (!c) miss.push([ri, ci]); }));
        if (miss.length !== 1) fail(tag + ': boş kutu sayısı ' + miss.length);
        const [ri, ci] = miss[0];
        const full = rows.find((r) => r.every(Boolean));
        const step = full[1].count - full[0].count;
        rows.filter((r) => r.every(Boolean)).forEach((r) => { for (let k = 1; k < r.length; k++) if (r[k].count - r[k - 1].count !== step) fail(tag + ': satır adımı tutarsız'); });
        const row = rows[ri];
        const known = row.map((c, k) => (c ? [k, c] : null)).filter(Boolean);
        const [k0, c0] = known[0];
        known.forEach(([k, c]) => { if (c.count !== c0.count + step * (k - k0)) fail(tag + ': eksik satır kurala uymuyor'); if (c.shape !== c0.shape || c.color !== c0.color) fail(tag + ': satırda şekil/renk değişiyor'); });
        const cnt = c0.count + step * (ci - k0);
        correctKeys = ['m:' + c0.shape + ':' + c0.color + ':' + cnt];
        if (v.correct !== correctKeys[0]) fail(tag + ': tablo cevabı kuraldan farklı (' + v.correct + ' ≠ ' + correctKeys[0] + ')');
        break;
      }
      case 'latin': {
        const rows = v.rows;
        let mi = -1, mj = -1, nmiss = 0;
        rows.forEach((r, i2) => r.forEach((c, j) => { if (!c) { mi = i2; mj = j; nmiss++; } }));
        if (nmiss !== 1) fail(tag + ': boş kutu sayısı ' + nmiss);
        const shapes = [...new Set(rows.flat().filter(Boolean).map((c) => c.shape))];
        const colors = [...new Set(rows.flat().filter(Boolean).map((c) => c.color))];
        if (shapes.length !== 3 || colors.length !== 3) fail(tag + ': 3 şekil / 3 renk olmalı');
        const line = (arr, a) => arr.filter(Boolean).map((c) => c[a]);
        rows.forEach((r) => ['shape', 'color'].forEach((a) => { const l = line(r, a); if (new Set(l).size !== l.length) fail(tag + ': satırda tekrar (' + a + ')'); }));
        for (let j = 0; j < 3; j++) ['shape', 'color'].forEach((a) => { const ll = line(rows.map((r) => r[j]), a); if (new Set(ll).size !== ll.length) fail(tag + ': sütunda tekrar (' + a + ')'); });
        const pick1 = (all, a, b) => all.filter((s) => !a.includes(s) && !b.includes(s));
        const sh = pick1(shapes, line(rows[mi], 'shape'), line(rows.map((r) => r[mj]), 'shape'));
        const co = pick1(colors, line(rows[mi], 'color'), line(rows.map((r) => r[mj]), 'color'));
        if (sh.length !== 1 || co.length !== 1) fail(tag + ': latin çözümü tek değil');
        correctKeys = ['m:' + sh[0] + ':' + co[0] + ':1'];
        if (v.correct !== correctKeys[0]) fail(tag + ': latin cevabı farklı (' + v.correct + ' ≠ ' + correctKeys[0] + ')');
        break;
      }
      case 'eq': {
        const sols = solveEq(v.rows, v.syms);
        if (sols.length !== 1) fail(tag + ': denklem çözümü ' + sols.length + ' tane');
        const q = v.rows.find((r) => r.includes('?'));
        const val = sols.length ? evalRow(q, sols[0]) : NaN;
        if (val !== v.correct) fail(tag + ': denklem sonucu ' + val + ', yazılı ' + v.correct);
        correctKeys = ['n:' + val];
        break;
      }
      case 'word': {
        if (v.word.length !== v.code.length) fail(tag + ': kelime ve şifre uzunluğu farklı');
        const map = {};
        [...v.word].forEach((ch, k) => { if (map[ch] !== undefined && map[ch] !== v.code[k]) fail(tag + ': aynı harf farklı rakam'); map[ch] = v.code[k]; });
        if (new Set(Object.values(map)).size !== Object.keys(map).length) fail(tag + ': farklı harfler aynı rakam');
        if ([...v.ask].some((ch) => map[ch] === undefined)) fail(tag + ': sorulan kelimede bilinmeyen harf');
        const enc = [...v.ask].map((ch) => map[ch]).join('');
        if (enc !== v.correct) fail(tag + ': şifre ' + enc + ', yazılı ' + v.correct);
        correctKeys = ['n:' + enc];
        break;
      }
      case 'count': {
        const n = v.items.filter((x) => x.shape === v.target.shape && x.color === v.target.color).length;
        if (n !== v.correct) fail(tag + ': sayım ' + n + ', yazılı ' + v.correct);
        correctKeys = ['n:' + n];
        break;
      }
      case 'logic': {
        // zincir: her adımın sonucu bir sonrakinin başlangıcı olmalı
        v.chain.forEach((c, k) => { if (k && v.chain[k - 1][1] !== c[0]) fail(tag + ': zincir kopuk'); });
        const prod = v.chain.reduce((a, [, , k]) => a * k, 1);
        if (prod !== v.correct) fail(tag + ': mantık sonucu ' + prod + ', yazılı ' + v.correct);
        correctKeys = ['n:' + prod];
        break;
      }
      default: fail(tag + ': bilinmeyen doğrulama türü ' + v.type);
    }
    const hits = it.options.map((o, k) => (correctKeys.includes(o.key) ? k : -1)).filter((k) => k >= 0);
    if (hits.length !== 1) fail(tag + ': doğru seçenek sayısı ' + hits.length);
    else if (hits[0] !== it.answer) fail(tag + ': answer=' + it.answer + ' ama doğru seçenek ' + hits[0]);
    else console.log('  ✓ ' + String(i + 1).padStart(2) + '. ' + KINDS[d.kind].padEnd(18) + ' cevap ' + 'ABCDE'[it.answer] + '  (' + correctKeys[0] + ')');
    const sk = norm(it.stem) + '|' + it.prompt + '|' + it.options.map((o) => norm(o.html)).join('#');
    if (allStems.has(sk)) fail(tag + ': başka soruyla aynı (' + allStems.get(sk) + ')');
    allStems.set(sk, tag);
  });
  summary.push([p.title, kinds]);
}
for (const p of PROVALAR.filter((p) => p.id !== 'tam49')) {
  const cnt = {};
  buildProva(p.id).forEach((x) => { cnt[x.answer] = (cnt[x.answer] || 0) + 1; });
  if (Math.max(...Object.values(cnt)) > 10) fail(p.id + ': doğru cevaplar tek bir harfte toplanmış');
  if (Object.keys(cnt).length < 4) fail(p.id + ': doğru cevaplar 4 harfe dağılmamış');
}

/* ======================================================================
   BİLSEM Tam Deneme (49 soru) — ek doğrulamalar
   ====================================================================== */
{
  const tam = PROVALAR.find((p) => p.id === 'tam49');
  console.log('\n' + tam.title + ' (' + tam.id + ')');
  if (tam.defs.length !== 49) fail('tam49: ' + tam.defs.length + ' soru (49 olmalı)');
  const kinds = {};
  const items = buildProva('tam49');
  if (JSON.stringify(items) !== JSON.stringify(buildProva('tam49'))) fail('tam49: içerik deterministik değil');
  const ck2 = (cells) => { const mx = Math.min(...cells.map((p) => p[0])), my = Math.min(...cells.map((p) => p[1])); return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]).map((p) => p.join(',')).join(';'); };
  const rotSet2 = (cells) => { const s = new Set(); let c = cells; for (let i = 0; i < 4; i++) { s.add(ck2(c)); c = c.map(([x, y]) => [-y, x]); } return s; };
  const key = (c) => 'm:' + c.shape + ':' + c.color + ':' + (c.count || 1) + ':' + (c.rot || 0);
  const DIR = { 0: 'up', 90: 'right', 180: 'down', 270: 'left' };
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const prev = new Set();
  for (const p of PROVALAR.filter((x) => x.id !== 'tam49')) buildProva(p.id).forEach((it) => prev.add(norm(it.stem) + '|' + it.prompt + '|' + it.options.map((o) => norm(o.html)).join('#')));
  const seen = new Set();
  items.forEach((it, i) => {
    const d = tam.defs[i];
    const tag = 'tam49 #' + (i + 1) + ' (' + KINDS[d.kind] + ')';
    kinds[KINDS[d.kind]] = (kinds[KINDS[d.kind]] || 0) + 1;
    if (it.time !== 60) fail(tag + ': süre ' + it.time);
    if (it.seed !== i || it.type !== 'tp3') fail(tag + ': tip/tohum hatalı');
    if (!it.explain || it.explain.length < 20) fail(tag + ': açıklama yok');
    if (/undefined|NaN|PLACEHOLDER|kontrol et/.test(JSON.stringify(it))) fail(tag + ': undefined/NaN/yer tutucu');
    const nOpt = it.options.length;
    if (!(nOpt === 4 || nOpt === 5)) fail(tag + ': ' + nOpt + ' seçenek');
    if (d.kind === 'farkli' && nOpt !== 5) fail(tag + ': farklı olanı bul 5 seçenek olmalı');
    if (new Set(it.options.map((o) => o.key)).size !== nOpt) fail(tag + ': kopya seçenek (anahtar)');
    if (new Set(it.options.map((o) => norm(o.html))).size !== nOpt) fail(tag + ': kopya seçenek (görsel)');
    const v = d.verify;
    let correctKeys = [];
    switch (v.type) {
      case 'pat': {
        const n = v.seq.length;
        if (v.mode === 'fig') {
          for (const a of ['shape', 'color']) for (let k = 0; k < n; k++) if (v.seq[k][a] !== ruleAt(v.rules[a], k)) fail(tag + ': dizi kurala uymuyor (' + a + ', ' + (k + 1) + ')');
          correctKeys = ['f:' + ruleAt(v.rules.shape, n) + ':' + ruleAt(v.rules.color, n) + ':0'];
        } else {
          for (let k = 0; k < n; k++) { const val = v.mode === 'dots' ? v.seq[k] : v.seq[k].count; if (val !== ruleAt(v.rules.n, k)) fail(tag + ': dizi kurala uymuyor (' + (k + 1) + ')'); }
          const nx = ruleAt(v.rules.n, n);
          correctKeys = [v.mode === 'dots' ? 'd:' + nx : 'm:' + v.seq[0].shape + ':' + v.seq[0].color + ':' + nx];
          if (v.mode === 'count') v.seq.forEach((c) => { if (c.shape !== v.seq[0].shape || c.color !== v.seq[0].color) fail(tag + ': şekil/renk değişiyor'); });
        }
        if (v.correct !== correctKeys[0]) fail(tag + ': işaretli cevap kuraldan farklı');
        break;
      }
      case 'numseq': { const nx = numNext(v.seq); if (nx.length !== 1) fail(tag + ': sayı dizisi kuralı tek değil (' + nx + ')'); correctKeys = ['n:' + nx[0]]; break; }
      case 'inter': {
        const odd = v.seq.filter((_, k) => k % 2 === 0), even = v.seq.filter((_, k) => k % 2 === 1);
        const no = numNext(odd), ne = numNext(even);
        if (no.length !== 1 || ne.length !== 1) fail(tag + ': iç içe dizilerin kuralı tek değil');
        correctKeys = ['n:' + (v.seq.length % 2 === 0 ? no[0] : ne[0])];
        if (v.correct !== (v.seq.length % 2 === 0 ? no[0] : ne[0])) fail(tag + ': iç içe dizi cevabı yanlış');
        break;
      }
      case 'dots': { const nx = numNext(v.counts); if (nx.length !== 1) fail(tag + ': nokta dizisi kuralı tek değil'); correctKeys = ['d:' + nx[0]]; break; }
      case 'seq': {
        v.seq.forEach((c, k) => { if (c.shape !== v.rule.shape[k % v.rule.shape.length] || c.color !== v.rule.color[k % v.rule.color.length]) fail(tag + ': dizi kurala uymuyor'); });
        correctKeys = ['f:' + seqNext(v.seq.map((c) => c.shape), v.rule.shape) + ':' + seqNext(v.seq.map((c) => c.color), v.rule.color) + ':0'];
        break;
      }
      case 'analogy': {
        const { a, b, c } = v;
        let e;
        if (v.rule.kind === 'recolor') { if (a.shape !== b.shape || a.color === b.color) fail(tag + ': renk kuralı tutmuyor'); e = { ...c, color: b.color }; }
        else if (v.rule.kind === 'shape') { if (a.shape !== v.rule.from || b.shape !== v.rule.to || a.color !== b.color) fail(tag + ': şekil kuralı tutmuyor'); e = { ...c, shape: v.rule.to }; }
        else if (v.rule.kind === 'double') { if ((b.count || 1) !== 2 * (a.count || 1) || a.shape !== b.shape) fail(tag + ': katlama kuralı tutmuyor'); e = { ...c, count: 2 * (c.count || 1) }; }
        else if (v.rule.kind === 'reverse') { if (OPP[DIR[a.rot || 0]] !== DIR[b.rot || 0]) fail(tag + ': ters yön kuralı tutmuyor'); e = { ...c, rot: { down: 180, left: 270, up: 0, right: 90 }[OPP[DIR[c.rot || 0]]] }; }
        else fail(tag + ': bilinmeyen analoji kuralı');
        if (e) correctKeys = [key(e)];
        if (v.correct !== correctKeys[0]) fail(tag + ': analoji cevabı kuraldan farklı (' + v.correct + ' ≠ ' + correctKeys[0] + ')');
        break;
      }
      case 'numanalogy': {
        const f = v.op.kind === 'mul' ? (x) => x * v.op.k : (x) => x + v.op.k;
        if (f(v.a) !== v.b) fail(tag + ': sayı ilişkisi tutmuyor');
        if (f(v.c) !== v.correct) fail(tag + ': sayı analojisi cevabı yanlış');
        correctKeys = ['n:' + f(v.c)];
        break;
      }
      case 'grid': {
        const hits = v.opts.filter((k) => k === v.expect);
        if (hits.length !== 1) fail(tag + ': beklenen tablo ' + hits.length + ' seçenekte');
        correctKeys = ['g:' + v.expect];
        if (d.full && v.expect !== d.full.join('/')) fail(tag + ': simetri yarısı beklenenle uyuşmuyor');
        break;
      }
      case 'piece': {
        const hits = v.opts.filter((k) => k === v.correctCells);
        if (hits.length !== 1) fail(tag + ': doğru parça ' + hits.length + ' seçenekte');
        v.missing.forEach(([r, c]) => { if (!v.whole[r] || v.whole[r][c] === undefined) fail(tag + ': boşluk resim dışında'); });
        correctKeys = ['pc:' + v.optsKeys[v.opts.indexOf(v.correctCells)]];
        break;
      }
      case 'sumtable': {
        const rows = v.rows;
        let mi = -1, mj = -1, nm = 0;
        rows.forEach((r, i2) => r.forEach((x, j) => { if (x === null) { mi = i2; mj = j; nm++; } }));
        if (nm !== 1) fail(tag + ': boş kutu ' + nm);
        rows.forEach((r, i2) => r.forEach((x, j) => { if (i2 && j && x !== null && x !== rows[i2][0] + rows[0][j]) fail(tag + ': toplama kuralı tutmuyor'); }));
        const val = rows[mi][0] + rows[0][mj];
        if (val !== v.correct) fail(tag + ': toplama sonucu ' + val);
        correctKeys = ['n:' + val];
        break;
      }
      case 'oddfig': {
        const val = (o) => (v.rule.attr === 'corners' ? (o.shape === 'circle' ? 'yuvarlak' : 'köşeli') : o[v.rule.attr]);
        const groups = {};
        v.opts.forEach((o) => { const k = val(o); groups[k] = (groups[k] || 0) + 1; });
        const odd = v.opts.filter((o) => groups[val(o)] === 1);
        if (odd.length !== 1 || Object.keys(groups).length !== 2) fail(tag + ': farklı şekil tek değil');
        correctKeys = odd.map((o) => key(o));
        break;
      }
      case 'oddnum': {
        const ok = v.rule.kind === 'even' ? (n) => n % 2 === 0 : v.rule.kind === 'multiple' ? (n) => n % v.rule.of === 0 : (n) => String(n).split('').reduce((a, c) => a + +c, 0) === v.rule.of;
        const odd = v.nums.filter((n) => !ok(n));
        if (odd.length !== 1 || v.nums.length - odd.length < 3) fail(tag + ': farklı sayı tek değil');
        correctKeys = odd.map((n) => 'n:' + n);
        break;
      }
      case 'oddpoly': {
        const rots = rotSet2(v.base), mrots = rotSet2(v.base.map(([x, y]) => [-x, y]));
        if ([...mrots].some((k) => rots.has(k))) fail(tag + ': şekil simetrik');
        const odd = v.opts.filter((c) => !rots.has(ck2(c)));
        if (odd.length !== 1) fail(tag + ': döndürme olmayan şekil sayısı ' + odd.length);
        odd.forEach((c) => { if (!mrots.has(ck2(c))) fail(tag + ': farklı şekil aynası değil'); });
        correctKeys = odd.map((c) => 'p:' + ck2(c));
        break;
      }
      case 'samepoly': {
        const rots = rotSet2(v.base), mrots = rotSet2(v.base.map(([x, y]) => [-x, y]));
        if ([...mrots].some((k) => rots.has(k))) fail(tag + ': şekil simetrik');
        const same = v.opts.filter((c) => rots.has(ck2(c)));
        if (same.length !== 1) fail(tag + ': aynısı olan seçenek sayısı ' + same.length);
        if (!v.opts.some((c) => mrots.has(ck2(c)))) fail(tag + ': ayna çeldiricisi yok');
        correctKeys = same.map((c) => 'p:' + c.map((p) => p.join(',')).sort().join('|'));
        break;
      }
      case 'cube': {
        const h = v.h;
        const has = (x, y, z) => x >= 0 && y >= 0 && x < h.length && y < h[0].length && z >= 0 && z < h[x][y];
        let n = 0;
        for (let x = 0; x < h.length; x++) for (let y = 0; y < h[0].length; y++) for (let z = 0; z < h[x][y]; z++) {
          if (v.hidden) { if (has(x + 1, y, z) && has(x, y + 1, z) && has(x, y, z + 1)) n++; } else n++;
        }
        if (n !== v.correct) fail(tag + ': küp sayısı ' + n + ', yazılı ' + v.correct);
        correctKeys = ['n:' + n];
        break;
      }
      case 'arrow': {
        const order = ['up', 'right', 'down', 'left'];
        const idx = v.dirs.map((x) => order.indexOf(x));
        const steps = idx.slice(1).map((x, k) => (x - idx[k] + 4) % 4);
        if (!steps.every((s) => s === steps[0])) fail(tag + ': ok adımı sabit değil');
        const nx = order[(idx[idx.length - 1] + steps[0]) % 4];
        correctKeys = ['f:arrow:o:' + { up: 0, right: 90, down: 180, left: 270 }[nx]];
        break;
      }
      case 'count-table': {
        const rows = v.rows; let ri = -1, ci = -1;
        rows.forEach((r, i2) => r.forEach((c, j) => { if (!c) { ri = i2; ci = j; } }));
        const full = rows.find((r) => r.every(Boolean));
        const step = full[1].count - full[0].count;
        rows.forEach((r) => { const kn = r.map((c, k) => [k, c]).filter(([, c]) => c); for (let k = 1; k < kn.length; k++) if (kn[k][1].count - kn[k - 1][1].count !== step * (kn[k][0] - kn[k - 1][0])) fail(tag + ': satır adımı tutarsız'); });
        const row = rows[ri]; const k0 = row.findIndex(Boolean);
        correctKeys = ['m:' + row[k0].shape + ':' + row[k0].color + ':' + (row[k0].count + step * (ci - k0))];
        break;
      }
      case 'latin': {
        const rows = v.rows; let mi = -1, mj = -1;
        rows.forEach((r, i2) => r.forEach((c, j) => { if (!c) { mi = i2; mj = j; } }));
        const shapes = [...new Set(rows.flat().filter(Boolean).map((c) => c.shape))];
        const colors = [...new Set(rows.flat().filter(Boolean).map((c) => c.color))];
        const line = (arr, a) => arr.filter(Boolean).map((c) => c[a]);
        let latin = true;
        rows.forEach((r) => ['shape', 'color'].forEach((a) => { const l = line(r, a); if (new Set(l).size !== l.length) latin = false; }));
        for (let j = 0; j < rows[0].length; j++) ['shape', 'color'].forEach((a) => { const l = line(rows.map((r) => r[j]), a); if (new Set(l).size !== l.length) latin = false; });
        const pick1 = (all, a, b) => all.filter((s) => !a.includes(s) && !b.includes(s));
        const sh = latin ? pick1(shapes, line(rows[mi], 'shape'), line(rows.map((r) => r[mj]), 'shape')) : [];
        const co = latin ? pick1(colors, line(rows[mi], 'color'), line(rows.map((r) => r[mj]), 'color')) : [];
        if (sh.length === 1 && co.length === 1) correctKeys = ['m:' + sh[0] + ':' + co[0] + ':1'];
        else {
          // sütunda şekil sabit, satırda renk sabit (ya da tersi) kuralı
          const col = rows.map((r) => r[mj]).filter(Boolean), row = rows[mi].filter(Boolean);
          const colShape = col.length && col.every((c) => c.shape === col[0].shape) ? col[0].shape : null;
          const rowColor = row.length && row.every((c) => c.color === row[0].color) ? row[0].color : null;
          const rowShape = row.length && row.every((c) => c.shape === row[0].shape) ? row[0].shape : null;
          const colColor = col.length && col.every((c) => c.color === col[0].color) ? col[0].color : null;
          if (colShape && rowColor) correctKeys = ['m:' + colShape + ':' + rowColor + ':1'];
          else if (rowShape && colColor) correctKeys = ['m:' + rowShape + ':' + colColor + ':1'];
          else if (rowShape && rowColor) correctKeys = ['m:' + rowShape + ':' + rowColor + ':1'];
          else fail(tag + ': tablo çözümü tek değil');
        }
        if (v.correct !== correctKeys[0]) fail(tag + ': tablo cevabı farklı (' + v.correct + ' ≠ ' + correctKeys[0] + ')');
        break;
      }
      case 'eq': {
        const sols = solveEq(v.rows, v.syms);
        if (sols.length !== 1) fail(tag + ': denklem çözümü ' + sols.length);
        const q = v.rows.find((r) => r.includes('?'));
        const val = sols.length ? evalRow(q, sols[0]) : NaN;
        if (val !== v.correct) fail(tag + ': denklem sonucu ' + val + ', yazılı ' + v.correct);
        correctKeys = ['n:' + val];
        break;
      }
      case 'word': {
        const map = {};
        [...v.word].forEach((ch, k) => { if (map[ch] !== undefined && map[ch] !== v.code[k]) fail(tag + ': aynı harf farklı rakam'); map[ch] = v.code[k]; });
        const enc = [...v.ask].map((ch) => map[ch]).join('');
        if (enc !== v.correct || enc.includes('undefined')) fail(tag + ': şifre ' + enc);
        correctKeys = ['n:' + enc];
        break;
      }
      case 'count': {
        const n = v.items.filter((x) => x.shape === v.target.shape && x.color === v.target.color).length;
        if (n !== v.correct) fail(tag + ': sayım ' + n);
        correctKeys = ['n:' + n];
        break;
      }
      case 'logic': {
        v.chain.forEach((c, k) => { if (k && v.chain[k - 1][1] !== c[0]) fail(tag + ': zincir kopuk'); });
        const prod = v.chain.reduce((a, [, , k]) => a * k, 1);
        if (prod !== v.correct) fail(tag + ': mantık sonucu ' + prod);
        correctKeys = ['n:' + prod];
        break;
      }
      default: fail(tag + ': bilinmeyen doğrulama türü ' + v.type);
    }
    const hits = it.options.map((o, k) => (correctKeys.includes(o.key) ? k : -1)).filter((k) => k >= 0);
    if (hits.length !== 1) fail(tag + ': doğru seçenek sayısı ' + hits.length + ' (beklenen ' + correctKeys + ')');
    else if (hits[0] !== it.answer) fail(tag + ': answer=' + it.answer + ' ama doğru seçenek ' + hits[0]);
    else console.log('  ✓ ' + String(i + 1).padStart(2) + '. ' + String(KINDS[d.kind]).padEnd(24) + ' cevap ' + 'ABCDE'[it.answer] + '  (' + correctKeys[0] + ')');
    const sk = norm(it.stem) + '|' + it.prompt + '|' + it.options.map((o) => norm(o.html)).join('#');
    if (seen.has(sk)) fail(tag + ': aynı denemede tekrar eden soru');
    if (prev.has(sk)) fail(tag + ': önceki provalardaki bir soruyla aynı');
    seen.add(sk);
  });
  if ((kinds['Küp'] || 0) > 3) fail('tam49: küp sorusu 3’ten fazla');
  const cnt = {};
  items.forEach((x) => { cnt[x.answer] = (cnt[x.answer] || 0) + 1; });
  if (Math.max(...Object.values(cnt)) > 20) fail('tam49: doğru cevaplar tek bir harfte toplanmış');
  if (Object.keys(cnt).length < 4) fail('tam49: doğru cevaplar 4 harfe dağılmamış');
  console.log('  Tip dağılımı: ' + Object.entries(kinds).map(([n, c]) => n + ' ' + c).join(', '));
  console.log('  Cevap harfleri: ' + Object.entries(cnt).map(([k, c]) => 'ABCDE'[k] + '=' + c).join(' '));
}

console.log('\nTip dağılımı:');
for (const [t, k] of summary) console.log('  ' + t + ': ' + Object.entries(k).map(([n, c]) => n + ' ' + c).join(', '));
if (fails) { console.error('\n' + fails + ' hata'); process.exit(1); }
console.log('\nTüm prova soruları doğrulandı: her soruda tam bir doğru seçenek var.');
