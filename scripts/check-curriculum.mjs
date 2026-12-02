// Müfredat doğrulayıcı: node scripts/check-curriculum.mjs
// - Her soruda geçerli cevap indeksi, açıklama ve birbirinden farklı şıklar var mı?
// - calc alanı olan sorularda doğru şıktaki sayı, ifadenin sonucuyla aynı mı?
//   Başka bir şık aynı sayıyı veriyorsa (iki doğru cevap) hata sayılır.
// - 3. sınıfta her konuda temel, gelişim ve zorlayıcı soruların hepsi var mı?
import { UNITS } from '../js/curriculum.js';

const TIERS = new Set(['temel', 'gelisim', 'zorlayici']);
const errors = [];
const stats = {};
let calcChecked = 0;

function firstNumber(s) {
  const m = String(s).replace(/(\d)\.(\d{3})/g, '$1$2').match(/-?\d+(?:,\d+)?/);
  return m ? Number(m[0].replace(',', '.')) : null;
}
function evalCalc(expr) {
  if (!/^[\d\s+\-*/%().,a-zA-Z]+$/.test(expr)) throw new Error('izin verilmeyen karakter');
  // eslint-disable-next-line no-new-func
  return Function('"use strict"; return (' + expr + ');')();
}

for (const [key, units] of Object.entries(UNITS)) {
  const st = (stats[key] = { units: units.length, topics: 0, questions: 0, calc: 0, tiers: { temel: 0, gelisim: 0, zorlayici: 0 } });
  const unitIds = new Set();
  for (const u of units) {
    if (unitIds.has(u.id)) errors.push(`${key}: tekrar eden ünite kimliği ${u.id}`);
    unitIds.add(u.id);
    const topicIds = new Set();
    for (const t of u.topics) {
      st.topics++;
      const where = `${key}/${u.id}/${t.id}`;
      if (topicIds.has(t.id)) errors.push(`${where}: tekrar eden konu kimliği`);
      topicIds.add(t.id);
      if (!t.summary || !t.example) errors.push(`${where}: özet veya örnek eksik`);
      const seenQ = new Set();
      const tierSeen = new Set();
      for (const [i, q] of (t.questions || []).entries()) {
        st.questions++;
        const w = `${where} #${i + 1}`;
        const tier = q.tier || 'temel';
        if (!TIERS.has(tier)) errors.push(`${w}: bilinmeyen seviye ${tier}`);
        st.tiers[tier] = (st.tiers[tier] || 0) + 1;
        tierSeen.add(tier);
        if (!q.q || !q.q.trim()) errors.push(`${w}: soru metni boş`);
        if (seenQ.has(q.q)) errors.push(`${w}: aynı konuda tekrar eden soru`);
        seenQ.add(q.q);
        if (!Array.isArray(q.choices) || q.choices.length < 2) { errors.push(`${w}: en az 2 şık gerekli`); continue; }
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length) errors.push(`${w}: cevap indeksi geçersiz (${q.answer})`);
        const norm = q.choices.map((c) => String(c).trim()); // büyük-küçük harf farkı bilinçli olabilir (yazım soruları)
        if (new Set(norm).size !== norm.length) errors.push(`${w}: tekrar eden şık`);
        if (!q.explain || !q.explain.trim()) errors.push(`${w}: açıklama eksik`);
        if (q.table) {
          const ok = Array.isArray(q.table.head) && Array.isArray(q.table.rows) && q.table.rows.every((r) => r.length === q.table.head.length);
          if (!ok) errors.push(`${w}: tablo biçimi hatalı`);
        }
        if (q.bars) {
          const ok = Array.isArray(q.bars.labels) && Array.isArray(q.bars.values) && q.bars.labels.length === q.bars.values.length && q.bars.values.every(Number.isFinite);
          if (!ok) errors.push(`${w}: grafik biçimi hatalı`);
        }
        if (q.calc != null) {
          st.calc++;
          calcChecked++;
          let v;
          try { v = evalCalc(q.calc); } catch (e) { errors.push(`${w}: calc çalışmadı (${e.message})`); continue; }
          const got = firstNumber(q.choices[q.answer]);
          if (got == null || Math.abs(got - v) > 1e-9) errors.push(`${w}: calc=${v} ama doğru şık "${q.choices[q.answer]}"`);
          const dup = q.choices.filter((c, j) => j !== q.answer && /^\s*-?\d/.test(c) && firstNumber(c) === v);
          if (dup.length && !/^[^\d]/.test(q.choices[q.answer])) {
            // Şık bir sayıyla başlıyorsa aynı sayıyı veren başka şık olmamalı.
            errors.push(`${w}: ${v} değerini veren birden çok şık var`);
          }
          if (!Number.isInteger(v) && !/[,/]/.test(q.choices[q.answer])) errors.push(`${w}: calc tam sayı değil (${v})`);
        }
      }
      if (key.startsWith('3-') && !key.startsWith('3-sosyal')) {
        for (const tier of TIERS) if (!tierSeen.has(tier)) errors.push(`${where}: “${tier}” seviyesinde soru yok`);
      }
    }
  }
}

const pad = (s, n) => String(s).padEnd(n);
console.log(pad('Anahtar', 20), pad('Ünite', 6), pad('Konu', 6), pad('Soru', 6), pad('calc', 6), 'temel/gelişim/zorlayıcı');
for (const [k, s] of Object.entries(stats)) {
  if (!/^3-/.test(k) && process.argv[2] !== '--hepsi') continue;
  console.log(pad(k, 20), pad(s.units, 6), pad(s.topics, 6), pad(s.questions, 6), pad(s.calc, 6), `${s.tiers.temel}/${s.tiers.gelisim}/${s.tiers.zorlayici}`);
}
const total = Object.values(stats).reduce((a, s) => a + s.questions, 0);
console.log(`\nTüm sınıflar: ${total} soru tarandı, ${calcChecked} sayısal cevap hesaplanarak doğrulandı.`);
if (errors.length) {
  console.log(`\n${errors.length} hata:`);
  for (const e of errors) console.log(' - ' + e);
  process.exit(1);
}
console.log('Hata yok.');
