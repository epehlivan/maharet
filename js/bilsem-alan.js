/**
 * BİLSEM Çalışma Alanı: genel bakış, konu çalışması, benzer formatta deneme sınavı, günlük karışık set.
 * Sorular js/bilsem/ altındaki üreticilerden gelir (özgün, tohumlu); resmî soru değildir.
 */
import {
  getActiveStudent, getBilsem, addBilsemAttempts, addDenemeRecord, setBilsemLevel,
  bilsemTypeStats, recommendLevel, formatDate, MAX_DETAIL, formatRange, daysUntil, todayISO,
} from './store.js';
import { TYPES, TYPE_BY_ID, GROUPS, LEVELS, makeItem, randomSeed, itemTime } from './bilsem/index.js';
import { renderKaynaklar } from './bilsem-kaynaklar.js';
import { PROVALAR, PROVA_BY_ID, PROVA_TYPES, isProvaType, buildProva, restoreProvaQuestion } from './bilsem/prova.js';

const LV_LABEL = Object.fromEntries(LEVELS.map((l) => [l.id, l.label]));
const presetLabel = (p) => PRESET_LABEL[p] || p;
const LV_ORDER = LEVELS.map((l) => l.id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let cleanup = [];
function addCleanup(fn) { cleanup.push(fn); }
export function stopBilsemTimers() { cleanup.forEach((f) => { try { f(); } catch { /* */ } }); cleanup = []; }

function fmtSec(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return m ? `${m} dk ${String(s).padStart(2, '0')} sn` : `${s} sn`;
}

/* ---------- soru çizimi ---------- */
export function itemHTML(item, { picked = null, reveal = false, exam = false, showPrompt = true } = {}) {
  const layout = item.layout || 'figs';
  const cols = item.layout === 'cells' ? ` style="--cols:${item.cols}"` : '';
  const opts = item.options.map((o, i) => {
    let cls = 'bz-opt';
    if (picked === i) cls += ' picked';
    if (reveal && i === item.answer) cls += ' good';
    else if (reveal && picked === i && i !== item.answer) cls += ' bad';
    const letter = layout === 'cells' ? '' : `<span class="bz-letter">${'ABCDE'[i]}</span>`;
    return `<button type="button" class="${cls}" data-opt="${i}" ${reveal || (exam && picked !== null) ? 'disabled' : ''} aria-label="Seçenek ${'ABCDE'[i] || i + 1}">${letter}${o.html}</button>`;
  }).join('');
  return `
    ${item.banner || ''}
    ${showPrompt ? `<p class="bz-prompt">${esc(item.prompt)}</p>` : ''}
    ${item.stem ? `<div class="bz-stem">${item.stem}</div>` : ''}
    <div class="bz-opts ${layout}"${cols}>${opts}</div>`;
}

/** Ezber kareleri: sırayla gösterir, sonra onDone çağırır. */
function runMemo(box, item, onDone) {
  const m = item.memo;
  const frames = m.frames;
  const per = Array.isArray(m.ms) ? m.ms : frames.length > 1 ? m.ms : m.ms;
  const total = frames.length > 1 ? frames.length * per : per;
  let i = 0, done = false;
  const started = Date.now();
  box.innerHTML = `<div class="bz-memo">
      <p class="bz-memo-label">${esc(m.label || 'Aklında tut.')}</p>
      <div class="bz-memo-frame" id="bz-frame"></div>
      <div class="bz-memo-bar"><span id="bz-memo-fill"></span></div>
    </div>`;
  const frameEl = box.querySelector('#bz-frame');
  const fill = box.querySelector('#bz-memo-fill');
  const show = () => { frameEl.innerHTML = frames[i]; frameEl.classList.remove('blink'); void frameEl.offsetWidth; frameEl.classList.add('blink'); };
  show();
  const tick = setInterval(() => {
    const el = Date.now() - started;
    fill.style.width = Math.min(100, (el / total) * 100) + '%';
    if (frames.length > 1) {
      const want = Math.min(frames.length - 1, Math.floor(el / per));
      if (want !== i) { i = want; show(); }
    }
    if (el >= total && !done) { done = true; clearInterval(tick); onDone(); }
  }, 80);
  addCleanup(() => clearInterval(tick));
  return () => { done = true; clearInterval(tick); };
}

/* ---------- üst bölüm ---------- */
const SUBS = [
  { id: 'genel', label: 'Genel Bakış' },
  { id: 'konu', label: 'Konu Çalışması' },
  { id: 'deneme', label: 'Deneme Sınavı' },
  { id: 'gecmis', label: 'Geçmiş Denemeler' },
  { id: 'gunluk', label: 'Günlük Set' },
  { id: 'kaynaklar', label: 'Kaynaklar' },
  { id: 'oyunlar', label: 'Oyunlar' },
];
function headHTML(sub, bilsemCal) {
  const stu = getActiveStudent();
  let when = '';
  const st = bilsemCal && (bilsemCal.stages || []).find((x) => x.id === 'ondeger');
  if (st) {
    const d = daysUntil(st.end, st.start);
    when = d.past ? 'Ön değerlendirme dönemi bitti.' : d.ongoing ? `Ön değerlendirme sürüyor · ${formatRange(st.start, st.end)}` : `Ön değerlendirme ${formatRange(st.start, st.end)} · başlangıca ${d.toStart} gün`;
  }
  return `
    <div class="card bz-head">
      <div class="bz-head-top">
        <div>
          <p class="kicker">BİLSEM Çalışma Alanı · Genel zihinsel</p>
          <h2 class="serif bz-title">${esc(stu.name)} için BİLSEM masası</h2>
          <p class="tiny">${esc(when)}${when ? ' · ' : ''}${TYPES.length} soru tipi × 4 seviye · Sorular bu uygulamada özgün üretilir; resmî MEB sorusu değildir.</p>
        </div>
      </div>
      <nav class="bz-subnav" aria-label="BİLSEM bölümleri">
        ${SUBS.map((s) => `<a class="bz-subtab${s.id === sub ? ' on' : ''}" href="#/studyo${s.id === 'genel' ? '' : '/' + s.id}">${s.label}</a>`).join('')}
      </nav>
    </div>`;
}

export function bilsemShell(root, sub, bilsemCal) {
  stopBilsemTimers();
  root.innerHTML = headHTML(sub, bilsemCal) + '<div id="bz-body"></div>';
  return root.querySelector('#bz-body');
}

export function renderBilsemArea(root, { sub = 'genel', type = null, bilsemCal = null, denemeId = null, filtre = null }) {
  const body = bilsemShell(root, sub, bilsemCal);
  if (sub === 'konu') { if (type && TYPE_BY_ID[type]) renderKonu(body, type); else renderKonuList(body); }
  else if (sub === 'deneme') renderDenemeIntro(body);
  else if (sub === 'gecmis') { if (denemeId) renderGecmisDetay(body, denemeId, filtre); else renderGecmisList(body); }
  else if (sub === 'gunluk') renderGunluk(body);
  else if (sub === 'kaynaklar') renderKaynaklar(body);
  else renderGenel(body);
  try { window.scrollTo({ top: 0 }); } catch { /* */ }
}

/* ---------- genel bakış ---------- */
function typeTile(t, st) {
  const acc = st.acc;
  const bar = acc == null ? 0 : acc;
  return `<a class="bz-tile" href="#/studyo/konu/${t.id}">
    <span class="bz-tile-top"><b>${esc(t.name)}</b><span class="tag ${st.rec === 'uzman' ? 'berry' : st.rec === 'zor' ? 'ochre' : 'sage'}">${LV_LABEL[st.rec]}</span></span>
    <span class="bz-tile-bar"><span style="width:${bar}%"></span></span>
    <span class="bz-tile-meta">${st.n ? `%${acc} doğru · ${st.n} soru` : 'Henüz çözülmedi'}</span>
  </a>`;
}
function weakest(stats, k = 3) {
  return Object.entries(stats).filter(([, s]) => s.n >= 5).sort((a, b) => (a[1].recentAcc ?? a[1].acc) - (b[1].recentAcc ?? b[1].acc)).slice(0, k);
}
function renderGenel(body) {
  const stats = bilsemTypeStats(TYPES.map((t) => t.id));
  const b = getBilsem();
  const total = b.attempts.length;
  const correct = b.attempts.filter((a) => a.ok).length;
  const today = todayISO();
  const todayN = b.attempts.filter((a) => a.at && todayISO(new Date(a.at)) === today).length;
  const weak = weakest(stats);
  const den = b.denemeler.slice(-4).reverse();
  body.innerHTML = `
    <div class="bz-actions">
      <a class="card bz-action main" href="#/studyo/gunluk">
        <p class="kicker">Bugün</p>
        <h3 class="serif">Günlük karışık set</h3>
        <p>16 soru, yaklaşık 15 dakika. Zorlandığın tiplere daha çok ağırlık verir.</p>
        <span class="go">Başla →</span>
      </a>
      <a class="card bz-action" href="#/studyo/deneme">
        <p class="kicker">Süreli</p>
        <h3 class="serif">Deneme sınavı</h3>
        <p>30–40 soru, her sorunun kendi süresi. Geri dönüş yok, tablet sınavına benzer akış.</p>
        <span class="go">Denemeye geç →</span>
      </a>
      <a class="card bz-action" href="#/studyo/konu">
        <p class="kicker">Adım adım</p>
        <h3 class="serif">Konu çalışması</h3>
        <p>Her soru tipi için strateji, çözümlü örnek ve anında geri bildirimli alıştırma.</p>
        <span class="go">Tipleri gör →</span>
      </a>
    </div>
    <div class="metrics bz-metrics">
      <div class="card metric"><div class="val">${total}</div><div class="lbl">Çözülen BİLSEM sorusu</div></div>
      <div class="card metric"><div class="val">${total ? Math.round((correct / total) * 100) : 0}<small>%</small></div><div class="lbl">Genel doğruluk</div></div>
      <div class="card metric"><div class="val">${todayN}</div><div class="lbl">Bugün çözülen</div></div>
      <div class="card metric"><div class="val">${b.denemeler.length}</div><div class="lbl">Tamamlanan deneme</div></div>
    </div>
    ${weak.length ? `<div class="card bz-weak"><p class="kicker">Şu an en çok zorlandığı tipler</p><div class="bz-weak-row">${weak.map(([id, s]) => `<a class="bz-weak-item" href="#/studyo/konu/${id}"><b>${esc(TYPE_BY_ID[id].name)}</b><span>son sorularda %${s.recentAcc ?? s.acc}</span></a>`).join('')}</div></div>` : ''}
    ${GROUPS.map((g) => `
      <p class="sec"><span>${g.name}</span></p>
      <div class="bz-tiles">${TYPES.filter((t) => t.group === g.id).map((t) => typeTile(t, stats[t.id])).join('')}</div>`).join('')}
    <p class="sec"><span>Son denemeler</span></p>
    <div class="card">${den.length ? denemeTable(den) : '<p class="empty">Henüz deneme yok. İlk denemeyi Aralık ortasından önce bir kez yapmak, süre baskısına alışmak için iyi olur.</p>'}</div>
    <p class="tiny bz-note">Seviye rozeti, son cevaplara göre önerilen seviyedir: aynı seviyede son 10 sorunun %80'i doğruysa bir üst seviye önerilir.</p>
  `;
}
export function denemeTable(list) {
  return `<div class="bz-dtable-wrap"><table class="bz-dtable"><thead><tr><th>Tarih</th><th>Ayar</th><th>Doğru</th><th>Boş</th><th>Süre</th><th></th></tr></thead><tbody>${list.map((d) => `<tr>
    <td>${esc(formatDate(todayISO(new Date(d.at))))}</td><td>${esc(presetLabel(d.preset))}</td>
    <td><b>${d.correct}/${d.total}</b> <span class="muted">(%${Math.round((d.correct / d.total) * 100)})</span></td>
    <td>${d.blank || 0}</td><td>${fmtSec(d.durationSec)}</td><td class="bz-dtable-act">${d.id ? `<a href="#/studyo/gecmis/${esc(d.id)}${hasDetail(d) && d.correct < d.total ? '/hatalar' : ''}">${hasDetail(d) ? (d.correct < d.total ? 'Hatalara bak' : 'İncele') : 'Özet'}</a>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
}

/* ---------- konu listesi ---------- */
function renderKonuList(body) {
  const stats = bilsemTypeStats(TYPES.map((t) => t.id));
  body.innerHTML = GROUPS.map((g) => `
    <p class="sec"><span>${g.name}</span></p>
    <div class="bz-konu-grid">${TYPES.filter((t) => t.group === g.id).map((t) => {
      const s = stats[t.id];
      return `<a class="card bz-konu" href="#/studyo/konu/${t.id}">
        <p class="kicker">${esc(g.name)}</p>
        <h3 class="serif">${esc(t.name)}</h3>
        <p>${esc(t.blurb)}</p>
        <span class="bz-konu-foot"><span class="tag mute">${s.n ? `%${s.acc} · ${s.n} soru` : 'Yeni'}</span><span class="tag sage">Öneri: ${LV_LABEL[s.rec]}</span></span>
      </a>`;
    }).join('')}</div>`).join('');
}

/* ---------- konu çalışması ---------- */
function renderKonu(body, typeId) {
  const T = TYPE_BY_ID[typeId];
  let level = recommendLevel(typeId);
  let exSeed = 1000 + typeId.length * 17;
  const sess = { n: 0, c: 0, streak: 0 };
  let cur = null, picked = null, shownAt = 0, phase = 'q';
  body.innerHTML = `
    <a class="back" href="#/studyo/konu">← Tüm soru tipleri</a>
    <div class="bz-konu-wrap">
      <aside class="card bz-strategy">
        <p class="kicker">${esc(GROUPS.find((g) => g.id === T.group).name)}</p>
        <h2 class="serif" style="font-size:30px;margin:4px 0 10px">${esc(T.name)}</h2>
        <p class="lesson-p">${esc(T.blurb)}</p>
        <p class="sec left"><span>Nasıl düşünürüm?</span></p>
        <ol class="bz-steps-list">${T.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
        <p class="bz-tip"><b>Püf noktası:</b> ${esc(T.tip)}</p>
        <p class="sec left"><span>Çözümlü örnek</span></p>
        <div id="bz-example"></div>
        <button type="button" class="btn" id="bz-ex-next">Başka örnek</button>
      </aside>
      <section class="card bz-practice">
        <div class="bz-pr-head">
          <div class="chips" id="bz-levels">${LEVELS.map((l) => `<button type="button" class="chip${l.id === level ? ' on' : ''}" data-lv="${l.id}">${l.label}</button>`).join('')}</div>
          <div class="bz-pr-stats"><span>Doğru <b id="bz-c">0</b>/<b id="bz-n">0</b></span><span>Seri <b id="bz-s">0</b></span></div>
        </div>
        <div id="bz-q"></div>
      </section>
    </div>`;
  const exBox = body.querySelector('#bz-example');
  function paintExample() {
    const it = makeItem(typeId, 'kolay', exSeed);
    const memo = it.memo ? `<div class="bz-ex-memo"><p class="tiny">Önce şu kısa bir süre gösterilir, sonra kaybolur:</p>${it.memo.frames.length > 1 ? `<div class="bz-digits-inline">${it.memo.frames.join('')}</div>` : it.memo.frames[0]}</div>` : '';
    exBox.innerHTML = `<div class="bz-example">${memo}${itemHTML(it, { picked: it.answer, reveal: true })}<p class="hint-box bz-why"><b>Çözüm:</b> ${esc(it.explain)}</p></div>`;
  }
  body.querySelector('#bz-ex-next').onclick = () => { exSeed += 1; paintExample(); };
  paintExample();
  body.querySelectorAll('[data-lv]').forEach((b) => {
    b.onclick = () => {
      level = b.dataset.lv;
      setBilsemLevel(typeId, level);
      body.querySelectorAll('[data-lv]').forEach((x) => x.classList.toggle('on', x.dataset.lv === level));
      next();
    };
  });
  const qBox = body.querySelector('#bz-q');
  function paintStats() {
    body.querySelector('#bz-c').textContent = sess.c;
    body.querySelector('#bz-n').textContent = sess.n;
    body.querySelector('#bz-s').textContent = sess.streak;
  }
  function next() {
    stopBilsemTimers();
    cur = makeItem(typeId, level, randomSeed());
    picked = null;
    if (cur.memo) {
      phase = 'memo';
      runMemo(qBox, cur, () => { phase = 'q'; paintQ(); });
    } else { phase = 'q'; paintQ(); }
  }
  function paintQ() {
    shownAt = Date.now();
    const reveal = picked !== null;
    let fb = '';
    if (reveal) {
      const ok = picked === cur.answer;
      const up = ok && sess.streak >= 5 && level !== 'uzman';
      fb = `<div class="bz-feedback ${ok ? 'ok' : 'bad'}">
          <p class="bz-fb-title">${ok ? 'Doğru!' : 'Bu sefer olmadı.'}</p>
          <p><b>Neden?</b> ${esc(cur.explain)}</p>
          ${up ? `<p class="bz-up">Üst üste ${sess.streak} doğru! Bir üst seviyeyi denemek ister misin? <button type="button" class="btn" id="bz-up">${LV_LABEL[LV_ORDER[LV_ORDER.indexOf(level) + 1]]} seviyeye geç</button></p>` : ''}
          <button type="button" class="btn primary" id="bz-next">Sonraki soru →</button>
        </div>`;
    }
    qBox.innerHTML = `<div class="bz-item">${itemHTML(cur, { picked, reveal })}</div>${fb}`;
    qBox.querySelectorAll('[data-opt]').forEach((b) => {
      b.onclick = () => {
        if (picked !== null) return;
        picked = Number(b.dataset.opt);
        const ok = picked === cur.answer;
        sess.n += 1; sess.c += ok ? 1 : 0; sess.streak = ok ? sess.streak + 1 : 0;
        const ms = Date.now() - shownAt;
        addBilsemAttempts([{ type: typeId, level, ok, ms, mode: 'konu' }], { durationSec: Math.min(ms / 1000, 120) });
        paintStats();
        paintQ();
        qBox.querySelector('.bz-feedback')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      };
    });
    const nx = qBox.querySelector('#bz-next');
    if (nx) nx.onclick = next;
    const up = qBox.querySelector('#bz-up');
    if (up) up.onclick = () => { level = LV_ORDER[LV_ORDER.indexOf(level) + 1]; setBilsemLevel(typeId, level); sess.streak = 0; body.querySelectorAll('[data-lv]').forEach((x) => x.classList.toggle('on', x.dataset.lv === level)); next(); };
  }
  next();
}

/* ---------- deneme sınavı ---------- */
export const PRESETS = {
  karma: { label: 'Karma (kolay–zor)', mix: { kolay: 0.3, orta: 0.45, zor: 0.25 } },
  sinav: { label: 'Sınav ayarı (orta–zor)', mix: { orta: 0.5, zor: 0.4, uzman: 0.1 } },
  zorlu: { label: 'Zorlayıcı (zor–uzman)', mix: { zor: 0.5, uzman: 0.5 } },
};
function pickLevel(mix) {
  let x = Math.random();
  for (const [k, v] of Object.entries(mix)) { if ((x -= v) <= 0) return k; }
  return Object.keys(mix).pop();
}
export function buildDeneme(count, preset) {
  const types = TYPES.map((t) => t.id);
  const order = [];
  while (order.length < count) {
    const round = types.slice().sort(() => Math.random() - 0.5);
    for (const t of round) if (order.length < count) order.push(t);
  }
  // aynı tip art arda gelmesin
  for (let i = 1; i < order.length; i++) {
    if (order[i] === order[i - 1]) {
      const j = order.findIndex((t, k) => k > i && t !== order[i - 1]);
      if (j > 0) [order[i], order[j]] = [order[j], order[i]];
    }
  }
  return order.map((t) => makeItem(t, pickLevel(PRESETS[preset].mix), randomSeed()));
}
const PRESET_LABEL = { ...Object.fromEntries(Object.entries(PRESETS).map(([k, p]) => [k, p.label])), ...Object.fromEntries(PROVALAR.map((p) => [p.id, p.id === 'tam49' ? p.title : `${p.title} (20 soru)`])) };

const nOf = (p) => p.count || 20;
function provaKartHTML() {
  const den = getBilsem().denemeler;
  return `<div class="card tp-kart">
    <p class="kicker">Tablet sınavına benzer sabit sorular</p>
    <h2 class="serif" style="font-size:30px;margin:4px 0 8px">Tablet Provaları</h2>
    <p class="lesson-p">Gönderdiğiniz tablet sorularına benzer tiplerde, özgün hazırlanmış denemeler ve gerçek sınavdaki gibi 49 soruluk bir tam deneme. Tablet provaları 20’şer soru; her soruya 60 saniye. Kalan süre baştan sona görünür, geri dönülmez. Sorular her seferinde aynıdır; yeniden çözüp karşılaştırabilirsiniz.</p>
    <div class="tp-kart-grid">
      ${PROVALAR.map((p) => {
        const mine = den.filter((d) => d.preset === p.id);
        const last = mine[mine.length - 1];
        const best = mine.length ? Math.max(...mine.map((d) => d.correct)) : null;
        return `<div class="tp-kart-item${p.id === 'tam49' ? ' tam' : ''}">
          <div class="tp-kart-top"><b>${esc(p.title)}</b><span class="tag ${p.n === 2 ? 'ochre' : 'sage'}">${esc(p.levelLabel)}</span></div>
          <span class="tiny">${nOf(p)} soru · soru başı 60 sn${p.count ? ` · toplam ${nOf(p)} dk` : ''} · ${esc(p.blurb)}</span>
          ${last ? `<span class="tiny">Son sonuç: <b>${last.correct}/${nOf(p)}</b>${mine.length > 1 ? ` · en iyi ${best}/${nOf(p)}` : ''} · <a href="#/studyo/gecmis/${esc(last.id)}${last.correct < last.total ? '/hatalar' : '/tum'}">${last.correct < last.total ? 'Hatalara bak' : 'İncele'}</a></span>` : '<span class="tiny">Henüz çözülmedi</span>'}
          <button type="button" class="btn primary" data-prova="${p.id}">${esc(p.startLabel || p.title + (p.n === 1 ? '’i başlat' : '’yi başlat'))}</button>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
function startProva(body, id) {
  const p = PROVA_BY_ID[id];
  if (!p) return;
  runDeneme(body, buildProva(p.id), p.id);
}

function renderDenemeIntro(body) {
  let count = 36, preset = 'sinav';
  const paint = () => {
    const est = Math.round(TYPES.reduce((s, t) => s + itemTime(t.id, 'orta'), 0) / TYPES.length * count / 60);
    body.innerHTML = `
      ${provaKartHTML()}
      <div class="card bz-intro">
        <p class="kicker">Benzer formatta deneme · resmî sınav değildir</p>
        <h2 class="serif" style="font-size:32px;margin:6px 0 10px">Tablet deneme sınavı</h2>
        <p class="lesson-p">Akış, ORGM'nin 2019'da yayımladığı grup tarama tanıtım sürümündeki biçime benzer: her sorunun kendi süresi vardır, süre bitince bir sonraki soruya kendiliğinden geçilir ve geri dönülmez. Sorular bu uygulamada özgün olarak üretilir; gerçek sınav sorusu değildir ve gerçek sınavın soru tipleri, sayısı ya da süreleri farklı olabilir.</p>
        <ul class="bz-rules">
          <li>Her sorunun kendi süresi var (20–65 saniye). <b>Kalan süre sağ üst köşede baştan sona görünür</b>; son 10 saniyede kırmızıya döner.</li>
          <li>Bir seçeneğe dokununca cevap kaydedilir ve sonraki soruya geçilir. <b>Geri dönüş yok.</b></li>
          <li>Hafıza sorularında önce bir resim ya da rakamlar gösterilir, sonra kaybolur.</li>
          <li>Süre biterse soru boş sayılır. Emin olamadığında tahmin etmek boş bırakmaktan iyidir.</li>
        </ul>
        <div class="bz-intro-opts">
          <div><p class="kicker">Soru sayısı</p><div class="chips">${[30, 36, 40].map((n) => `<button type="button" class="chip${n === count ? ' on' : ''}" data-n="${n}">${n} soru</button>`).join('')}</div></div>
          <div><p class="kicker">Zorluk</p><div class="chips">${Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="chip${k === preset ? ' on' : ''}" data-p="${k}">${p.label}</button>`).join('')}</div></div>
        </div>
        <p class="tiny">Tahmini süre: yaklaşık ${est} dakika. Sessiz bir ortam, dolu bir şarj ve tek oturuş önerilir.</p>
        <button type="button" class="btn primary bz-big" id="bz-start">Denemeyi başlat</button>
      </div>
      ${gecmisKutuHTML()}`;
    body.querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => { count = Number(b.dataset.n); paint(); }; });
    body.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { preset = b.dataset.p; paint(); }; });
    body.querySelector('#bz-start').onclick = () => runDeneme(body, buildDeneme(count, preset), preset);
    body.querySelectorAll('[data-prova]').forEach((b) => { b.onclick = () => startProva(body, b.dataset.prova); });
  };
  paint();
}

export function runDeneme(body, items, preset) {
  stopBilsemTimers();
  const res = items.map(() => ({ picked: null, ms: 0 }));
  const started = Date.now();
  let idx = 0;
  let timer = null;
  let aborted = false;
  function show() {
    stopBilsemTimers();
    if (aborted) return;
    if (idx >= items.length) return finish();
    const it = items[idx];
    body.innerHTML = `
      <div class="card bz-exam">
        <div class="bz-exam-bar">
          <span class="bz-exam-count">Soru <b>${idx + 1}</b> / ${items.length}</span>
          <span class="bz-exam-prog"><span style="width:${(idx / items.length) * 100}%"></span></span>
          <span class="bz-timer" id="bz-timer" role="timer" aria-label="Bu soru için kalan süre"><span class="bz-timer-lbl">Kalan</span><b class="bz-timer-num" id="bz-timer-num">${it.time}</b><span class="bz-timer-unit">sn</span></span>
        </div>
        <div class="bz-timebar" id="bz-timebar" aria-hidden="true"><span id="bz-timefill" style="width:100%"></span></div>
        <div id="bz-exam-q"></div>
        <div class="bz-exam-foot"><button type="button" class="btn ghost" id="bz-quit">Denemeyi bırak</button></div>
      </div>`;
    body.querySelector('#bz-quit').onclick = () => {
      if (confirm('Deneme yarıda bırakılsın mı? Bu denemenin sonuçları kaydedilmez.')) { aborted = true; stopBilsemTimers(); location.hash = '#/studyo/deneme'; }
    };
    // Sayaç ve soru başlığı, özellikle mobilde, her soruda ekranda olsun.
    const showTop = () => { try { const head = document.querySelector('.site-head'); const hh = head && getComputedStyle(head).position === 'sticky' ? head.getBoundingClientRect().height : 0; const top = body.querySelector('.bz-exam').getBoundingClientRect().top + window.scrollY - hh - 8; if (window.scrollY > top || (hh && window.scrollY < top)) window.scrollTo({ top: Math.max(0, top), behavior: 'instant' }); } catch { /* */ } };
    showTop();
    requestAnimationFrame(showTop); // tarayıcının odak/çapa kaydırmasından sonra yeniden
    const q = body.querySelector('#bz-exam-q');
    if (it.memo) runMemo(q, it, () => question(it, q));
    else question(it, q);
  }
  function question(it, q) {
    q.innerHTML = `<div class="bz-item exam">${itemHTML(it, { exam: true })}</div>`;
    const t0 = Date.now();
    const limit = it.time * 1000;
    const tEl = body.querySelector('#bz-timer');
    const tNum = body.querySelector('#bz-timer-num');
    const fill = body.querySelector('#bz-timefill');
    const bar = body.querySelector('#bz-timebar');
    let done = false;
    // Kalan süre ilk saniyeden itibaren görünür; son 10 saniyede uyarı (kırmızı, nabız).
    const paintTime = () => {
      const msLeft = Math.max(0, limit - (Date.now() - t0));
      const left = Math.ceil(msLeft / 1000);
      if (tNum.textContent !== String(left)) tNum.textContent = String(left);
      fill.style.width = (msLeft / limit) * 100 + '%';
      const warn = left <= 10;
      tEl.classList.toggle('warn', warn);
      bar.classList.toggle('warn', warn);
      return left;
    };
    paintTime();
    const advance = (picked) => {
      if (done) return;
      done = true;
      clearInterval(timer);
      res[idx] = { picked, ms: Math.min(limit, Date.now() - t0) };
      if (picked !== null) {
        q.querySelectorAll('[data-opt]').forEach((b) => { b.disabled = true; b.classList.toggle('picked', Number(b.dataset.opt) === picked); });
      }
      setTimeout(() => { idx += 1; show(); }, picked !== null ? 350 : 600);
    };
    timer = setInterval(() => {
      const left = paintTime();
      if (left <= 0) advance(null);
    }, 200);
    addCleanup(() => clearInterval(timer));
    q.querySelectorAll('[data-opt]').forEach((b) => { b.onclick = () => advance(Number(b.dataset.opt)); });
  }
  function finish() {
    const durationSec = Math.round((Date.now() - started) / 1000);
    const byType = {};
    let correct = 0, blank = 0;
    items.forEach((it, i) => {
      const r = res[i];
      const ok = r.picked === it.answer;
      correct += ok ? 1 : 0;
      blank += r.picked === null ? 1 : 0;
      const tk = it.kindName || it.type; // provalarda soru tipi (Örüntü, Ayna…) bazında özet
      const b = byType[tk] || (byType[tk] = { n: 0, c: 0, ms: 0 });
      b.n += 1; b.c += ok ? 1 : 0; b.ms += r.ms;
    });
    // Soru ayrıntısı: [tip, seviye, tohum, seçilen (-1 = süre doldu), doğru indeks, harcanan ms, süre sınırı sn].
    // Sorular (tip, seviye, tohum) ile birebir yeniden üretilir; SVG/seçenekler ayrıca saklanmaz.
    const qs = items.map((it, i) => [it.type, it.level, it.seed >>> 0, res[i].picked === null ? -1 : res[i].picked, it.answer, Math.round(res[i].ms), it.time]);
    const rec = { id: 'dn-' + Date.now().toString(36), at: new Date().toISOString(), preset, total: items.length, correct, blank, durationSec, byType, v: 1, qs };
    addBilsemAttempts(items.map((it, i) => ({ type: it.type, level: it.level, ok: res[i].picked === it.answer, ms: res[i].ms, mode: 'deneme', blank: res[i].picked === null })), { durationSec });
    addDenemeRecord(rec);
    renderDenemeResult(body, rec);
  }
  show();
}

function renderDenemeResult(body, rec) {
  const pct = Math.round((rec.correct / rec.total) * 100);
  const rows = Object.entries(rec.byType).sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n);
  const wrong = rec.total - rec.correct;
  body.innerHTML = `
    <div class="card bz-result">
      <p class="kicker">Deneme sonucu · ${PROVA_BY_ID[rec.preset] ? (rec.preset === 'tam49' ? 'BİLSEM tam deneme (49 soru)' : 'tablet provası') : 'benzer formatta deneme'}</p>
      <div class="bz-score">
        <div class="bz-ring" style="--p:${pct}"><span>%${pct}</span></div>
        <div>
          <h2 class="serif" style="font-size:34px;margin:0">${rec.correct} / ${rec.total} doğru</h2>
          <p class="lesson-p">${rec.blank} boş · toplam süre ${fmtSec(rec.durationSec)} · ${esc(presetLabel(rec.preset))}</p>
          <p class="tiny">${pct >= 80 ? 'Çok güçlü bir deneme. Bir dahaki sefere zorluğu bir kademe artırabilirsin.' : pct >= 60 ? 'İyi bir deneme. Aşağıdaki en zayıf tiplerde birkaç konu çalışması fark yaratır.' : 'Bu denemede zorlanılan tipler belli oldu. Önce o tiplerde konu çalışması yapıp sonra yeniden deneyin.'}</p>
        </div>
      </div>
      <p class="bz-saved-note">✓ Bu deneme kaydedildi. Soruları ve hataları daha sonra <a href="#/studyo/gecmis">Geçmiş Denemeler</a> bölümünden yeniden açabilirsiniz.</p>
      <p class="sec left"><span>Tiplere göre</span></p>
      <table class="bz-dtable bz-typetable"><thead><tr><th>Soru tipi</th><th>Doğru</th><th>Ort. süre</th><th></th></tr></thead><tbody>
      ${rows.map(([t, b]) => `<tr><td>${TYPE_BY_ID[t] ? `<a href="#/studyo/konu/${t}">${esc(TYPE_BY_ID[t].name)}</a>` : esc(t)}</td><td><b>${b.c}/${b.n}</b></td><td>${(b.ms / b.n / 1000).toFixed(1)} sn</td><td class="barcell"><span class="bz-minibar"><span style="width:${Math.round((b.c / b.n) * 100)}%"></span></span></td></tr>`).join('')}
      </tbody></table>
      <div class="actions">
        ${wrong ? `<a class="btn primary" href="#/studyo/gecmis/${esc(rec.id)}/hatalar">Hatalara bak (${wrong})</a>` : ''}
        <a class="btn${wrong ? '' : ' primary'}" href="#/studyo/gecmis/${esc(rec.id)}/tum">Tüm soruları incele</a>
        <a class="btn" href="#/studyo/deneme">${PROVA_BY_ID[rec.preset] ? 'Denemelere dön' : 'Yeni deneme'}</a>
        <a class="btn" href="#/studyo">Genel bakışa dön</a>
      </div>
    </div>
    <div id="bz-result-review"></div>`;
  renderReviewList(body.querySelector('#bz-result-review'), rec, { filter: wrong ? 'hatalar' : 'tum', heading: true });
}

/* ---------- geçmiş denemeler ve soru inceleme ---------- */
/** Türkçe tarih + saat: "21 Aralık 2026, 10:42" */
function fmtDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${formatDate(todayISO(d))}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
const hasDetail = (d) => Array.isArray(d.qs) && d.qs.length > 0;

/** Kayıtlı soru tanımından soruyu yeniden üretir. */
function restoreQuestion(q) {
  const [type, level, seed] = q;
  // Tablet Provaları: sabit sorular; tip tp1/tp2, tohum = soru sırası.
  if (isProvaType(type)) { try { return restoreProvaQuestion(q); } catch { return null; } }
  if (!TYPE_BY_ID[type] || !LV_ORDER.includes(level)) return null;
  try { return makeItem(type, level, seed >>> 0); } catch { return null; }
}
function qStatus(q, it) {
  const ans = it ? it.answer : q[4];
  if (q[3] === -1 || q[3] === null || q[3] === undefined) return 'bos';
  return q[3] === ans ? 'dogru' : 'yanlis';
}
const STATUS = {
  dogru: { label: 'Doğru', tag: 'sage' },
  yanlis: { label: 'Yanlış', tag: 'berry' },
  bos: { label: 'Süre doldu / Boş', tag: 'mute' },
};
function optName(it, i) {
  if (!it || it.layout === 'cells' || it.options.length > 5) return `${i + 1}. seçenek`;
  return 'ABCDE'[i] || `${i + 1}. seçenek`;
}

/** Soru listesi: her soru sınavdaki görseli, seçenekleri, seçilen/doğru cevabı ve "Neden?" açıklamasıyla. */
function renderReviewList(box, rec, { filter = 'hatalar', heading = false } = {}) {
  if (!box) return;
  if (!hasDetail(rec)) {
    box.innerHTML = `<div class="card bz-old-note"><p><b>Bu eski denemenin soru ayrıntısı kaydedilmemiş.</b> Yalnızca özet bilgiler (doğru, boş, süre ve tiplere göre sonuç) gösterilebiliyor. Bundan sonra bitirilen denemelerin soruları tek tek incelenebilir.</p></div>`;
    return;
  }
  const qs = rec.qs.map((q, i) => { const it = restoreQuestion(q); return { q, it, i, st: qStatus(q, it) }; });
  const bad = qs.filter((x) => x.st !== 'dogru').length;
  const paint = () => {
    const list = filter === 'hatalar' ? qs.filter((x) => x.st !== 'dogru') : qs;
    box.innerHTML = `
      ${heading ? `<p class="sec"><span>Soru inceleme</span></p>` : ''}
      <div class="card bz-filter">
        <div class="chips" role="tablist" aria-label="İnceleme filtresi">
          <button type="button" class="chip${filter === 'hatalar' ? ' on' : ''}" data-f="hatalar" aria-pressed="${filter === 'hatalar'}">Yalnızca hatalar ve boşlar (${bad})</button>
          <button type="button" class="chip${filter === 'tum' ? ' on' : ''}" data-f="tum" aria-pressed="${filter === 'tum'}">Tüm sorular (${qs.length})</button>
        </div>
        <p class="bz-legend tiny"><span><i class="lg good"></i>Doğru cevap</span><span><i class="lg bad"></i>Seçilen yanlış cevap</span><span><i class="lg picked"></i>Seçilen cevap</span></p>
      </div>
      <div class="bz-review bz-review-full">
        ${list.length ? list.map(reviewCard).join('') : `<div class="card"><p class="empty">Bu denemede hata ya da boş soru yok. Tebrikler! Tüm soruları görmek için “Tüm sorular”ı seçin.</p></div>`}
      </div>`;
    box.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { filter = b.dataset.f; paint(); }; });
  };
  paint();
}

function reviewCard({ q, it, i, st }) {
  const [, level, , picked, savedAns, ms, limit] = q;
  const type = q[0];
  const name = isProvaType(type) ? `${PROVA_TYPES[type].name} · ${it?.kindName || ''}`.replace(/ · $/, '') : (TYPE_BY_ID[type]?.name || type);
  const head = `<div class="bz-rq-head">
      <span class="tag ${STATUS[st].tag}">${STATUS[st].label}</span>
      <b>${i + 1}. soru</b> · ${esc(name)} · ${esc(LV_LABEL[level] || level)}
      <span class="tiny bz-rq-time">${(ms / 1000).toFixed(1)} sn${limit ? ` / ${limit} sn` : ''}</span>
    </div>`;
  if (!it) return `<div class="card bz-rev bz-rq">${head}<p class="tiny">Bu soru artık yeniden üretilemiyor.</p></div>`;
  const ans = it.answer;
  const pk = st === 'bos' ? null : picked;
  const changed = Number.isInteger(savedAns) && savedAns !== ans;
  return `<article class="card bz-rev bz-rq" data-q="${i + 1}" data-st="${st}">
    ${head}
    ${it.memo ? `<div class="bz-ex-memo"><p class="tiny">Gösterilen (sonra kayboldu):</p>${it.memo.frames.length > 1 ? `<div class="bz-digits-inline">${it.memo.frames.join('')}</div>` : it.memo.frames[0]}</div>` : ''}
    <div class="bz-item review">${itemHTML(it, { picked: pk, reveal: true })}</div>
    <div class="bz-rq-answers">
      <p><b>Seçilen cevap:</b> ${pk === null ? '<span class="tag mute">Süre doldu / Boş</span>' : `${esc(optName(it, pk))} ${st === 'dogru' ? '✓' : '✗'}`}</p>
      <p><b>Doğru cevap:</b> ${esc(optName(it, ans))} ✓</p>
    </div>
    ${changed ? '<p class="tiny">Not: Bu soru uygulamada güncellendiği için doğru seçenek sınav anındakinden farklı olabilir.</p>' : ''}
    <p class="hint-box bz-why"><b>Neden?</b> ${esc(it.explain)}</p>
  </article>`;
}

function denemeOzetHTML(rec) {
  const pct = Math.round((rec.correct / rec.total) * 100);
  const wrong = rec.total - rec.correct - (rec.blank || 0);
  const rows = Object.entries(rec.byType || {}).sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n);
  return `
    <div class="card bz-result bz-gecmis-ozet">
      <p class="kicker">Kayıtlı deneme · benzer formatta deneme</p>
      <div class="bz-score">
        <div class="bz-ring" style="--p:${pct}"><span>%${pct}</span></div>
        <div>
          <h2 class="serif" style="font-size:32px;margin:0">${rec.correct} / ${rec.total} doğru</h2>
          <p class="lesson-p">${esc(fmtDateTime(rec.at))} · ${esc(presetLabel(rec.preset))}</p>
        </div>
      </div>
      <div class="bz-ozet-grid">
        <div class="metric-mini"><b>${rec.total}</b><span>soru</span></div>
        <div class="metric-mini"><b>${rec.correct}</b><span>doğru</span></div>
        <div class="metric-mini"><b>${Math.max(0, wrong)}</b><span>yanlış</span></div>
        <div class="metric-mini"><b>${rec.blank || 0}</b><span>boş (süre doldu)</span></div>
        <div class="metric-mini"><b>%${pct}</b><span>doğruluk</span></div>
        <div class="metric-mini"><b>${fmtSec(rec.durationSec)}</b><span>toplam süre</span></div>
      </div>
      ${rows.length ? `<p class="sec left"><span>Tiplere göre</span></p>
      <table class="bz-dtable bz-typetable"><thead><tr><th>Soru tipi</th><th>Doğru</th><th>Ort. süre</th><th></th></tr></thead><tbody>
      ${rows.map(([t, b]) => `<tr><td>${TYPE_BY_ID[t] ? `<a href="#/studyo/konu/${t}">${esc(TYPE_BY_ID[t].name)}</a>` : esc(t)}</td><td><b>${b.c}/${b.n}</b></td><td>${b.ms != null ? (b.ms / b.n / 1000).toFixed(1) + ' sn' : '–'}</td><td class="barcell"><span class="bz-minibar"><span style="width:${Math.round((b.c / b.n) * 100)}%"></span></span></td></tr>`).join('')}
      </tbody></table>` : ''}
      <div class="actions">
        <a class="btn" href="#/studyo/gecmis">← Geçmiş denemeler</a>
        <a class="btn" href="#/studyo/deneme">Yeni deneme</a>
      </div>
    </div>`;
}

function renderGecmisDetay(body, id, filtre) {
  const rec = getBilsem().denemeler.find((d) => d.id === id);
  if (!rec) {
    body.innerHTML = `<div class="card"><p class="empty">Bu deneme bulunamadı. Başka bir öğrencinin denemesi olabilir ya da silinmiş olabilir.</p><a class="btn" href="#/studyo/gecmis">← Geçmiş denemeler</a></div>`;
    return;
  }
  body.innerHTML = denemeOzetHTML(rec) + '<div id="bz-review-box"></div>';
  renderReviewList(body.querySelector('#bz-review-box'), rec, { filter: filtre === 'tum' ? 'tum' : 'hatalar' });
}

function gecmisRowHTML(d) {
  const pct = Math.round((d.correct / d.total) * 100);
  const wrong = Math.max(0, d.total - d.correct - (d.blank || 0));
  return `<div class="bz-gecmis-item">
    <div class="bz-gecmis-main">
      <b>${esc(fmtDateTime(d.at))}</b>
      <span class="tiny">${d.total} soru · ${esc(presetLabel(d.preset))}</span>
    </div>
    <div class="bz-gecmis-stats">
      <span><b>${d.correct}/${d.total}</b> doğru</span>
      <span>%${pct}</span>
      <span>${wrong} yanlış</span>
      <span>${d.blank || 0} boş</span>
      <span>${fmtSec(d.durationSec)}</span>
    </div>
    <div class="bz-gecmis-act">
      ${hasDetail(d)
        ? `<a class="btn small primary" href="#/studyo/gecmis/${esc(d.id)}/hatalar">Hatalara bak</a><a class="btn small" href="#/studyo/gecmis/${esc(d.id)}/tum">İncele</a>`
        : `<a class="btn small" href="#/studyo/gecmis/${esc(d.id)}">Özeti gör</a><span class="tiny">soru ayrıntısı yok</span>`}
    </div>
  </div>`;
}

function gecmisKutuHTML() {
  const den = getBilsem().denemeler.slice(-3).reverse();
  return `<div class="card bz-gecmis-kutu">
    <div class="bz-gecmis-kutu-top"><div><p class="kicker">Kayıtlı denemeler</p><h3 class="serif" style="margin:2px 0">Geçmiş Denemeler</h3></div><a class="btn small" href="#/studyo/gecmis">Tümünü gör →</a></div>
    ${den.length ? `<div class="bz-gecmis-list">${den.map(gecmisRowHTML).join('')}</div>` : '<p class="tiny">Henüz bitirilmiş deneme yok. Bir deneme bitince sonucu ve soruları burada saklanır.</p>'}
  </div>`;
}

function renderGecmisList(body) {
  const den = getBilsem().denemeler.slice().reverse();
  const withDetail = den.filter(hasDetail).length;
  body.innerHTML = `
    <div class="card bz-gecmis">
      <p class="kicker">BİLSEM · kayıtlı denemeler</p>
      <h2 class="serif" style="font-size:32px;margin:4px 0 8px">Geçmiş Denemeler</h2>
      <p class="lesson-p">Bitirilen her deneme, sonucu ve sorularıyla birlikte bu cihazda saklanır. “Hatalara bak” ile yanlış yapılan ve boş bırakılan soruları, sınavda göründükleri gibi, seçilen ve doğru cevapla ve “Neden?” açıklamasıyla yeniden inceleyebilirsiniz.</p>
      ${den.length ? `<p class="tiny">${den.length} deneme · ${withDetail} denemenin soru ayrıntısı var. Soru ayrıntısı son ${MAX_DETAIL} deneme için tutulur; daha eski denemelerin özeti kalır.</p>
      <div class="bz-gecmis-list">${den.map(gecmisRowHTML).join('')}</div>` : `<p class="empty">Henüz bitirilmiş deneme yok.</p><a class="btn primary" href="#/studyo/deneme">Deneme sınavına git</a>`}
    </div>`;
}

/* ---------- günlük karışık set ---------- */
export function buildGunluk(n = 16) {
  const stats = bilsemTypeStats(TYPES.map((t) => t.id));
  const weights = TYPES.map((t) => {
    const s = stats[t.id];
    if (!s.n) return 2;
    const acc = (s.recentAcc ?? s.acc) / 100;
    return 1 + 3 * (1 - acc);
  });
  const chosen = [];
  const counts = {};
  while (chosen.length < n) {
    const tot = weights.reduce((a, b) => a + b, 0);
    let x = Math.random() * tot, i = 0;
    while ((x -= weights[i]) > 0) i++;
    const t = TYPES[Math.min(i, TYPES.length - 1)].id;
    if ((counts[t] || 0) >= 3) continue;
    if (chosen.length && chosen[chosen.length - 1] === t) continue;
    counts[t] = (counts[t] || 0) + 1;
    chosen.push(t);
  }
  return chosen.map((t) => makeItem(t, stats[t].rec, randomSeed()));
}
function renderGunluk(body) {
  const items = buildGunluk(16);
  const started = Date.now();
  const log = [];
  let idx = 0, picked = null, shownAt = 0;
  const clock = setInterval(() => { const el = body.querySelector('#bz-clock'); if (el) el.textContent = fmtSec((Date.now() - started) / 1000); }, 1000);
  addCleanup(() => clearInterval(clock));
  function shell(inner) {
    return `<div class="card bz-exam bz-daily">
      <div class="bz-exam-bar">
        <span class="bz-exam-count">Günlük set · <b>${Math.min(idx + 1, items.length)}</b> / ${items.length}</span>
        <span class="bz-exam-prog"><span style="width:${(idx / items.length) * 100}%"></span></span>
        <span class="bz-clock" id="bz-clock">${fmtSec((Date.now() - started) / 1000)}</span>
      </div>
      ${inner}
    </div>`;
  }
  function show() {
    if (idx >= items.length) return done();
    picked = null;
    const it = items[idx];
    body.innerHTML = shell(`<p class="tiny bz-daily-tag">${esc(TYPE_BY_ID[it.type].name)} · ${LV_LABEL[it.level]}</p><div id="bz-q"></div>`);
    const q = body.querySelector('#bz-q');
    if (it.memo) runMemo(q, it, () => paintQ());
    else paintQ();
  }
  function paintQ() {
    const it = items[idx];
    const q = body.querySelector('#bz-q');
    if (!q) return;
    if (picked === null) shownAt = Date.now();
    const reveal = picked !== null;
    const ok = picked === it.answer;
    q.innerHTML = `<div class="bz-item">${itemHTML(it, { picked, reveal })}</div>${reveal ? `<div class="bz-feedback ${ok ? 'ok' : 'bad'}"><p class="bz-fb-title">${ok ? 'Doğru!' : 'Bu sefer olmadı.'}</p><p><b>Neden?</b> ${esc(it.explain)}</p><button type="button" class="btn primary" id="bz-next">${idx + 1 < items.length ? 'Sonraki →' : 'Sonucu gör →'}</button></div>` : ''}`;
    q.querySelectorAll('[data-opt]').forEach((b) => {
      b.onclick = () => {
        if (picked !== null) return;
        picked = Number(b.dataset.opt);
        log.push({ type: it.type, level: it.level, ok: picked === it.answer, ms: Date.now() - shownAt, mode: 'gunluk' });
        paintQ();
        q.querySelector('.bz-feedback')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      };
    });
    const nx = q.querySelector('#bz-next');
    if (nx) nx.onclick = () => { idx += 1; show(); };
  }
  function done() {
    clearInterval(clock);
    const dur = Math.round((Date.now() - started) / 1000);
    addBilsemAttempts(log, { durationSec: dur });
    const c = log.filter((x) => x.ok).length;
    const by = {};
    for (const a of log) { const b = by[a.type] || (by[a.type] = { n: 0, c: 0 }); b.n++; b.c += a.ok ? 1 : 0; }
    body.innerHTML = `<div class="card bz-result">
      <p class="kicker">Günlük set bitti</p>
      <h2 class="serif" style="font-size:34px;margin:4px 0">${c} / ${log.length} doğru · ${fmtSec(dur)}</h2>
      <p class="lesson-p">Bugünkü set kaydedildi. Yarınki set, bugün zorlanılan tiplere biraz daha ağırlık verecek.</p>
      <div class="bz-chipline">${Object.entries(by).map(([t, b]) => `<a class="tag ${b.c === b.n ? 'sage' : b.c === 0 ? 'berry' : 'ochre'}" href="#/studyo/konu/${t}">${esc(TYPE_BY_ID[t].short)} ${b.c}/${b.n}</a>`).join('')}</div>
      <div class="actions"><a class="btn primary" href="#/studyo">Genel bakışa dön</a><a class="btn" href="#/studyo/deneme">Deneme sınavı</a></div>
    </div>`;
  }
  show();
}

/* ---------- ebeveyn paneli için özet ---------- */
export function bilsemPanelHTML() {
  const stats = bilsemTypeStats(TYPES.map((t) => t.id));
  const b = getBilsem();
  const total = b.attempts.length;
  const correct = b.attempts.filter((a) => a.ok).length;
  const played = Object.entries(stats).filter(([, s]) => s.n > 0);
  const weak = weakest(stats, 5);
  const den = b.denemeler.slice(-6).reverse();
  const strong = played.filter(([, s]) => s.n >= 5).sort((a, c) => (c[1].recentAcc ?? 0) - (a[1].recentAcc ?? 0)).slice(0, 3);
  const untouched = TYPES.filter((t) => !stats[t.id].n).map((t) => t.short);
  return `
    <div class="card bz-panel">
      <div class="bz-panel-top">
        <div><div class="metric-mini"><b>${total}</b><span>soru</span></div></div>
        <div><div class="metric-mini"><b>%${total ? Math.round((correct / total) * 100) : 0}</b><span>doğruluk</span></div></div>
        <div><div class="metric-mini"><b>${played.length}/${TYPES.length}</b><span>tip denendi</span></div></div>
        <div><div class="metric-mini"><b>${b.denemeler.length}</b><span>deneme</span></div></div>
      </div>
      <div class="bz-panel-cols">
        <div>
          <p class="kicker">En zayıf tipler (son 20 soru)</p>
          ${weak.length ? `<div class="areas">${weak.map(([id, s]) => `<div class="area"><div class="n">${esc(TYPE_BY_ID[id].name)}</div><div class="bar berry"><span style="width:${s.recentAcc ?? s.acc}%"></span></div><div class="pct">%${s.recentAcc ?? s.acc}</div></div>`).join('')}</div>` : '<p class="tiny">En az 5 soru çözülen tip olunca burada görünür.</p>'}
          ${strong.length ? `<p class="tiny">Güçlü olduğu tipler: ${strong.map(([id, s]) => `${esc(TYPE_BY_ID[id].short)} (%${s.recentAcc})`).join(', ')}.</p>` : ''}
          ${untouched.length && untouched.length < TYPES.length ? `<p class="tiny">Hiç denenmeyen: ${esc(untouched.join(', '))}.</p>` : ''}
        </div>
        <div>
          <p class="kicker">Deneme geçmişi</p>
          <p class="tiny">Bir denemeyi soru soru incelemek ve hatalara bakmak için <a href="#/studyo/gecmis">Geçmiş Denemeler</a> bölümünü açın.</p>
          ${den.length ? denemeTable(den) : '<p class="tiny">Henüz deneme yok.</p>'}
        </div>
      </div>
      <a class="btn" href="#/studyo">BİLSEM Çalışma Alanı'nı aç →</a>
    </div>`;
}
export function bilsemWeakText() {
  const stats = bilsemTypeStats(TYPES.map((t) => t.id));
  const w = weakest(stats, 2);
  if (!w.length) return null;
  return w.map(([id, s]) => `${TYPE_BY_ID[id].name} (%${s.recentAcc ?? s.acc})`).join(' ve ');
}
