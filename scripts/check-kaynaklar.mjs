#!/usr/bin/env node
/** Kaynaklar verisi doğrulayıcısı: şema, https bağlantıları, benzersiz kimlik, yıldız aralığı. Ağ çağrısı yapmaz.
 *  Kullanım: node scripts/check-kaynaklar.mjs [--online]  (--online: bağlantıları HEAD/GET ile dener) */
import { readFileSync } from 'node:fs';
const d = JSON.parse(readFileSync(new URL('../data/bilsem-kaynaklar.json', import.meta.url), 'utf8'));
let fails = 0;
const fail = (m) => { fails++; console.error('  ✗ ' + m); };
const cats = new Set(d.categories.map((c) => c.id));
const ids = new Set();
if (!/^\d{4}-\d{2}-\d{2}$/.test(d.checked)) fail('checked tarihi hatalı');
for (const k of ['disclaimer', 'tip', 'checkedLabel']) if (!d[k]) fail(k + ' eksik');
for (const it of d.items) {
  if (ids.has(it.id)) fail('yinelenen id ' + it.id); ids.add(it.id);
  if (!cats.has(it.cat)) fail(it.id + ': bilinmeyen kategori');
  if (![1, 2, 3].includes(it.stars)) fail(it.id + ': yıldız 1-3 değil');
  for (const u of [it.url, ...(it.links || []).map((l) => l.url)]) if (!/^https:\/\/[^\s]+$/.test(u || '')) fail(it.id + ': https olmayan bağlantı ' + u);
  if (!it.title || !it.note || it.note.length < 20) fail(it.id + ': başlık/not eksik');
  if (it.cat === 'youtube' && !/youtube\.com\/watch\?v=[\w-]{11}$/.test(it.url)) fail(it.id + ': youtube bağlantısı biçimi');
  if (/çıkmış soru/i.test(it.note) && !/(yok|yayımlan|eski|2015|karşı)/i.test(it.note)) fail(it.id + ': ‘çıkmış soru’ iddiası');
}
const per = {};
for (const it of d.items) per[it.cat] = (per[it.cat] || 0) + 1;
console.log('Kaynaklar:', d.items.length, JSON.stringify(per));
if (process.argv.includes('--online')) {
  for (const it of d.items) {
    for (const u of [it.url, ...(it.links || []).map((l) => l.url)]) {
      try { const r = await fetch(u, { method: 'GET', redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0' } }); if (!r.ok) fail(it.id + ' ' + r.status + ' ' + u); }
      catch (e) { fail(it.id + ' hata ' + u + ' ' + e.message); }
    }
  }
}
if (fails) { console.error(fails + ' hata'); process.exit(1); }
console.log('Tamam: tüm kaynak kayıtları geçerli.');
