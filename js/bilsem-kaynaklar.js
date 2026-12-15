/**
 * BİLSEM Kaynaklar: dış kaynaklara bağlantı listesi (YouTube, ücretsiz PDF/test, uygulama, kitap, veli rehberi).
 * Veri: data/bilsem-kaynaklar.json. Hiçbir soru kopyalanmaz; yalnızca bağlantı verilir. Resmî değildir.
 */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => (/^https:\/\//.test(u) ? esc(u) : '#');

let cache = null;
let activeCat = 'hepsi';
let onlyTop = false;

async function load() {
  if (cache) return cache;
  const res = await fetch('./data/bilsem-kaynaklar.json');
  if (!res.ok) throw new Error('Kaynak listesi yüklenemedi');
  cache = await res.json();
  return cache;
}

function stars(n) {
  const k = Math.max(1, Math.min(3, Number(n) || 1));
  return '<span class="ky-stars" role="img" aria-label="Kalite: 3 yıldızdan ' + k + '">' + '★'.repeat(k) + '<span class="off">' + '★'.repeat(3 - k) + '</span></span>';
}

function cardHTML(it, catLabel) {
  const metaBits = [it.source, it.duration, it.date, it.meta].filter(Boolean);
  const links = (it.links && it.links.length ? it.links : [{ label: it.cat === 'youtube' ? "YouTube'da aç" : 'Siteyi aç', url: it.url }]);
  return '<article class="ky-card" data-cat="' + esc(it.cat) + '">'
    + '<div class="ky-card-top"><span class="tag sage">' + esc(catLabel) + '</span>' + stars(it.stars) + '</div>'
    + '<h4 class="ky-title">' + esc(it.title) + '</h4>'
    + '<p class="ky-note">' + esc(it.note) + '</p>'
    + (metaBits.length ? '<p class="ky-meta tiny">' + metaBits.map(esc).join(' · ') + '</p>' : '')
    + '<div class="ky-links">' + links.map((l) => '<a class="btn ky-link" href="' + safeUrl(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + ' ↗</a>').join('') + '</div>'
    + '</article>';
}

function paint(body, data) {
  const labelOf = Object.fromEntries(data.categories.map((c) => [c.id, c.label]));
  const count = (id) => data.items.filter((i) => id === 'hepsi' || i.cat === id).length;
  const list = data.items
    .filter((i) => (activeCat === 'hepsi' || i.cat === activeCat) && (!onlyTop || i.stars >= 3))
    .sort((a, b) => b.stars - a.stars);
  const chips = [{ id: 'hepsi', label: 'Hepsi' }, ...data.categories]
    .map((c) => '<button type="button" class="chip' + (c.id === activeCat ? ' on' : '') + '" data-cat="' + c.id + '" aria-pressed="' + (c.id === activeCat) + '">' + esc(c.label) + ' <span class="ky-count">' + count(c.id) + '</span></button>').join('');
  body.innerHTML = '<div class="card ky-intro">'
    + '<p class="kicker">Kaynaklar · Son kontrol: ' + esc(data.checkedLabel) + '</p>'
    + '<h3 class="serif" style="font-size:24px;margin:4px 0 8px">BİLSEM hazırlığı için dış kaynaklar</h3>'
    + '<p class="ky-warn" role="note"><b>Önemli:</b> ' + esc(data.disclaimer) + '</p>'
    + '<p class="hint-box ky-tip"><b>Videoları nasıl kullanmalı?</b> ' + esc(data.tip) + '</p>'
    + '</div>'
    + '<div class="card"><div class="chips ky-chips" role="group" aria-label="Kaynak türü">' + chips + '</div>'
    + '<label class="ky-top"><input type="checkbox" id="ky-top"' + (onlyTop ? ' checked' : '') + '> Yalnızca ★★★ olanlar</label>'
    + '<p class="tiny ky-legend">★★★ 3. sınıf için çok uygun · ★★ iyi, birlikte kullanın · ★ yardımcı ya da sınırlı. Puanlar Maharet\u2019in kendi değerlendirmesidir.</p>'
    + '<div class="ky-grid">' + (list.length ? list.map((i) => cardHTML(i, labelOf[i.cat] || i.cat)).join('') : '<p class="empty">Bu filtrede kaynak yok.</p>') + '</div>'
    + (activeCat === 'youtube' || activeCat === 'hepsi' ? '<p class="tiny ky-foot">Kanal: ' + (data.channels || []).map((c) => '<a href="' + safeUrl(c.url) + '" target="_blank" rel="noopener noreferrer">' + esc(c.label) + ' ↗</a>').join(' · ') + '. Videoların çoğu BilsemTeknik kanalından (ticari bir uygulamanın kanalı); Uzaktan Öğren ve Ayaz Hoca videoları ayrı kanallardan.</p>' : '')
    + '</div>';
  body.querySelectorAll('.ky-chips .chip').forEach((b) => b.addEventListener('click', () => { activeCat = b.dataset.cat; paint(body, data); }));
  const t = body.querySelector('#ky-top');
  if (t) t.addEventListener('change', () => { onlyTop = t.checked; paint(body, data); });
}

export async function renderKaynaklar(body) {
  body.innerHTML = '<div class="card"><p class="tiny">Kaynak listesi yükleniyor…</p></div>';
  try {
    const data = await load();
    paint(body, data);
  } catch (e) {
    body.innerHTML = '<div class="card"><p class="empty">Kaynak listesi yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.</p></div>';
  }
}
