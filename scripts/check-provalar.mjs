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
 * Kullanım: node scripts/check-provalar.mjs
 */
import { PROVALAR, buildProva, KINDS } from '../js/bilsem/prova.js';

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
for (const p of PROVALAR) {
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
for (const p of PROVALAR) {
  const cnt = {};
  buildProva(p.id).forEach((x) => { cnt[x.answer] = (cnt[x.answer] || 0) + 1; });
  if (Math.max(...Object.values(cnt)) > 10) fail(p.id + ': doğru cevaplar tek bir harfte toplanmış');
  if (Object.keys(cnt).length < 4) fail(p.id + ': doğru cevaplar 4 harfe dağılmamış');
}
console.log('\nTip dağılımı:');
for (const [t, k] of summary) console.log('  ' + t + ': ' + Object.entries(k).map(([n, c]) => n + ' ' + c).join(', '));
if (fails) { console.error('\n' + fails + ' hata'); process.exit(1); }
console.log('\nTüm prova soruları doğrulandı: her soruda tam bir doğru seçenek var.');
