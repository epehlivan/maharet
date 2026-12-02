import { brand } from './brand.js';
import {
  getActiveStudent, getTopics, markTopicProgress, getCustomTopics, addCustomTopic,
  topicStatsFor, addDailyMinutes, todayISO,
} from './store.js';
import {
  SUBJECTS, MERAK, subjectsForGrade, subjectById, getUnits, topicKey,
  allTopicIds, findTopic,
} from './curriculum.js';
import { TIERS } from './curriculum3.js';
import { subjectIcon, icon } from './icons.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function rehberSVG(state = 'idle') {
  return `<div class="rehber-orb ${state}" aria-hidden="true">
    <span class="ring r1"></span><span class="ring r2"></span>
    <svg viewBox="0 0 160 160" width="160" height="160">
      <circle cx="80" cy="80" r="74" fill="var(--bg-elev)" stroke="var(--line)" stroke-width="2"/>
      <circle cx="80" cy="80" r="66" fill="none" stroke="var(--line)" stroke-width="1"/>
      <path d="M28 112 L58 72 L80 94 L108 52 L132 112 Z" fill="none" stroke="var(--emerald)" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="108" cy="48" r="4" fill="var(--amber)"/>
      <path d="M62 78c6-10 16-16 26-14 8 2 14 9 16 18" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M70 92c8 8 20 8 28 0" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="74" cy="80" r="2" fill="var(--ink)"/>
      <circle cx="96" cy="80" r="2" fill="var(--ink)"/>
    </svg>
  </div>`;
}

let speakUtter = null;
function stopSpeech() {
  if (window.speechSynthesis) speechSynthesis.cancel();
  speakUtter = null;
}
function speakTr(text, onStart, onEnd) {
  if (!window.speechSynthesis) return false;
  stopSpeech();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'tr-TR';
  u.rate = 0.95;
  u.onstart = () => onStart && onStart();
  u.onend = () => { speakUtter = null; onEnd && onEnd(); };
  u.onerror = () => { speakUtter = null; onEnd && onEnd(); };
  const voices = speechSynthesis.getVoices();
  const tr = voices.find((v) => (v.lang || '').toLowerCase().startsWith('tr'));
  if (tr) u.voice = tr;
  speakUtter = u;
  speechSynthesis.speak(u);
  return true;
}

function hasRecognition() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function renderOgrenme(root) {
  const student = getActiveStudent();
  const state = {
    grade: student.grade || 3,
    subject: 'matematik',
    merak: false,
    mode: 'meb',
    sub: 'konular',
    query: '',
    selected: null, // { unitId, topicId, custom?: obj }
    qIndex: 0,
    picked: {},
    tier: null, // temel | gelisim | zorlayici (konuda varsa)
    speaking: false,
    listening: false,
    chat: [],
    hwText: '',
    hwImage: null,
    hwGuide: null,
  };

  const subs = () => (state.merak ? MERAK : subjectsForGrade(state.grade));

  function ensureSubject() {
    const list = subs();
    if (state.merak) {
      if (!MERAK.some((m) => m.id === state.subject)) state.subject = MERAK[0].id;
    } else if (!list.some((s) => s.id === state.subject)) {
      state.subject = (list[0] && list[0].id) || 'matematik';
    }
  }

  function officialFor(subjectId) {
    return getUnits(state.grade, subjectId).map((u) => ({
      ...u,
      topics: u.topics.slice(),
      _subject: subjectId,
      _merak: MERAK.some((m) => m.id === subjectId),
    }));
  }

  function currentUnits() {
    let units;
    if (state.mode === 'hepsi') {
      units = [];
      for (const s of subjectsForGrade(state.grade)) units.push(...officialFor(s.id).map((u) => ({ ...u, title: s.name + ' · ' + u.title })));
      for (const m of MERAK) units.push(...officialFor(m.id).map((u) => ({ ...u, title: m.name + ' · ' + u.title })));
    } else {
      units = officialFor(state.subject);
    }
    const custom = getCustomTopics().filter((t) => {
      if (state.mode === 'hepsi') return Number(t.grade) === Number(state.grade) || !t.grade;
      if (state.merak) return t.subject === state.subject || t.subject === 'ozel';
      return Number(t.grade) === Number(state.grade) && (t.subject === state.subject || t.subject === 'ozel');
    });
    if (custom.length) {
      units.push({
        id: 'ozel',
        title: 'Senin eklediğin konular',
        custom: true,
        _subject: state.subject,
        _merak: state.merak,
        topics: custom.map((c) => ({
          id: c.id,
          title: c.title,
          summary: c.summary,
          example: c.example,
          questions: c.questions || [],
          custom: true,
          raw: c,
        })),
      });
    }
    const q = state.query.trim().toLocaleLowerCase('tr');
    if (!q) return units;
    return units.map((u) => ({
      ...u,
      topics: u.topics.filter((t) =>
        (t.title + ' ' + u.title + ' ' + (t.summary || '')).toLocaleLowerCase('tr').includes(q)),
    })).filter((u) => u.topics.length);
  }

  function tKey(unitId, topicId) {
    if (String(topicId).startsWith('custom-')) return 'custom-' + topicId;
    return topicKey(state.grade, state.subject, unitId, topicId);
  }

  function selectedRecord() {
    if (!state.selected) return null;
    if (state.selected.custom) return state.selected.custom;
    return findTopic(state.grade, state.subject, state.selected.unitId, state.selected.topicId);
  }

  function topicPayload() {
    const rec = selectedRecord();
    if (!rec) return null;
    if (rec.custom) return { unit: { title: 'Özel konu', id: 'ozel' }, topic: rec.custom, key: rec.key };
    return rec;
  }

  function paint() {
    ensureSubject();
    const subj = subjectById(state.subject);
    const units = currentUnits();
    let ids;
    if (state.mode === 'hepsi') {
      ids = subjectsForGrade(state.grade).flatMap((s) => allTopicIds(state.grade, s.id))
        .concat(MERAK.flatMap((m) => allTopicIds(state.grade, m.id)));
    } else {
      ids = allTopicIds(state.grade, state.subject);
    }
    const customIds = getCustomTopics().map((t) => 'custom-' + t.id);
    const stats = topicStatsFor(state.grade, state.subject, ids.concat(customIds));
    const doneMap = getTopics();

    root.innerHTML = `
      <div class="learn-grid">
        <aside class="learn-rail card tight" id="learn-left"></aside>
        <section class="learn-main" id="learn-main"></section>
        <aside class="learn-guide card tight" id="learn-guide"></aside>
      </div>
    `;
    paintLeft(root.querySelector('#learn-left'));
    paintMain(root.querySelector('#learn-main'), { subj, units, stats, doneMap });
    paintGuide(root.querySelector('#learn-guide'));
  }

  function paintLeft(el) {
    const school = subjectsForGrade(state.grade);
    el.innerHTML = `
      <p class="kicker">Sınıfım</p>
      <div class="chips grade-pills" id="grades">
        ${[1,2,3,4,5,6,7,8].map((g) =>
          `<button type="button" class="chip${state.grade===g?' on':''}" data-g="${g}">${g}</button>`).join('')}
      </div>
      <p class="sec left rail-sec"><span>Okul dersleri</span></p>
      <nav class="subj-list" aria-label="Okul dersleri">
        ${school.map((s) => `
          <button type="button" class="subj${(!state.merak && state.subject===s.id)?' on':''}" data-s="${s.id}" data-merak="0">
            <span class="si">${subjectIcon(s.id, 18)}</span>
            <span>${escapeHtml(s.name)}</span>
          </button>`).join('')}
      </nav>
      <p class="sec left rail-sec"><span>Keşfet ve öğren</span></p>
      <p class="tiny rail-note">Merak alanları</p>
      <nav class="subj-list merak" aria-label="Merak alanları">
        ${MERAK.map((s) => `
          <button type="button" class="subj${(state.merak && state.subject===s.id)?' on':''}" data-s="${s.id}" data-merak="1">
            <span class="si">${subjectIcon(s.id, 18)}</span>
            <span>${escapeHtml(s.name)}</span>
          </button>`).join('')}
      </nav>
    `;
    el.querySelectorAll('[data-g]').forEach((b) => {
      b.onclick = () => {
        state.grade = Number(b.dataset.g);
        state.merak = false;
        state.selected = null;
        state.chat = [];
        ensureSubject();
        paint();
      };
    });
    el.querySelectorAll('.subj').forEach((b) => {
      b.onclick = () => {
        state.subject = b.dataset.s;
        state.merak = b.dataset.merak === '1';
        state.mode = state.merak ? 'merak' : 'meb';
        state.selected = null;
        state.sub = 'konular';
        state.chat = [];
        paint();
      };
    });
  }

  function paintMain(el, { subj, units, stats, doneMap }) {
    const title = state.mode === 'hepsi'
      ? `${state.grade}. Sınıf · Tüm alanlar`
      : `${state.grade}. Sınıf ${subj.name}`;
    if (state.sub === 'odev') {
      el.innerHTML = mainChrome(title, stats) + homeworkHTML();
      bindChrome(el);
      bindHomework(el);
      return;
    }
    if (state.selected) {
      el.innerHTML = mainChrome(title, stats) + lessonHTML(doneMap);
      bindChrome(el);
      bindLesson(el);
      return;
    }
    el.innerHTML = mainChrome(title, stats) + unitsHTML(units, doneMap);
    bindChrome(el);
    el.querySelectorAll('[data-open]').forEach((b) => {
      b.onclick = () => {
        const unitId = b.dataset.unit;
        const topicId = b.dataset.topic;
        const custom = b.dataset.custom === '1';
        if (b.dataset.subject) {
          state.subject = b.dataset.subject;
          state.merak = b.dataset.merak === '1';
        }
        if (custom) {
          const raw = getCustomTopics().find((t) => t.id === topicId);
          state.selected = { unitId, topicId, custom: { custom: raw, key: 'custom-' + topicId, unit: { title: 'Özel konu', id: 'ozel' }, topic: raw } };
        } else {
          state.selected = { unitId, topicId };
        }
        state.qIndex = 0;
        state.picked = {};
        state.tier = null;
        state.chat = [];
        paint();
      };
    });
  }

  function mainChrome(title, stats) {
    const pct = stats.pct;
    return `
      <div class="learn-head card tight">
        <p class="kicker">${state.merak ? 'Merak dünyası' : 'MEB müfredatı'}</p>
        <h2 class="serif" style="font-size:30px;margin:4px 0 8px">${escapeHtml(title)}</h2>
        <div class="goal-row"><span>${stats.done} / ${stats.total || '—'} konu tamamlandı</span><b>${pct}%</b></div>
        <div class="bar"><span style="width:${pct}%"></span></div>
        <div class="filters learn-filters">
          <div class="chips">
            <button type="button" class="chip${state.mode==='meb'&&!state.merak?' on':''}" data-mode="meb">MEB Müfredatı</button>
            <button type="button" class="chip${state.mode==='merak'||state.merak?' on':''}" data-mode="merak">Merak Dünyası</button>
            <button type="button" class="chip${state.mode==='hepsi'?' on':''}" data-mode="hepsi">Hepsi</button>
          </div>
          <div class="chips">
            <button type="button" class="chip${state.sub==='konular'?' on':''}" data-sub="konular">Konular</button>
            <button type="button" class="chip${state.sub==='odev'?' on':''}" data-sub="odev">Ödev Yardımı</button>
          </div>
        </div>
        <div class="learn-search">
          <label class="search">
            ${icon('book', 16)}
            <input id="topic-q" type="search" placeholder="Konu ara ya da yeni konu ekle (ör. kesirler, güneş sistemi)" value="${escapeHtml(state.query)}" aria-label="Konu ara">
          </label>
          <button type="button" class="btn primary" id="anlat">Anlat</button>
        </div>
      </div>
    `;
  }

  function bindChrome(el) {
    el.querySelectorAll('[data-mode]').forEach((b) => {
      b.onclick = () => {
        const m = b.dataset.mode;
        state.mode = m;
        if (m === 'merak') { state.merak = true; if (!MERAK.some((x) => x.id === state.subject)) state.subject = 'uzay'; }
        if (m === 'meb') { state.merak = false; ensureSubject(); }
        if (m === 'hepsi') { /* keep current subject, search across? stay on subject but label hepsi */ }
        state.selected = null;
        state.sub = 'konular';
        paint();
      };
    });
    el.querySelectorAll('[data-sub]').forEach((b) => {
      b.onclick = () => { state.sub = b.dataset.sub; state.selected = null; paint(); };
    });
    const inp = el.querySelector('#topic-q');
    inp.addEventListener('input', () => { state.query = inp.value; });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); onAnlat(); } });
    el.querySelector('#anlat').onclick = onAnlat;
  }

  function onAnlat() {
    const q = (root.querySelector('#topic-q')?.value || state.query || '').trim();
    state.query = q;
    if (!q) { state.selected = null; paint(); return; }
    const needle = q.toLocaleLowerCase('tr');
    // Search official units first
    const units = getUnits(state.grade, state.subject);
    for (const u of units) {
      for (const t of u.topics) {
        if ((t.title + ' ' + u.title).toLocaleLowerCase('tr').includes(needle)) {
          state.selected = { unitId: u.id, topicId: t.id };
          state.sub = 'konular';
          state.qIndex = 0;
          state.picked = {};
        state.tier = null;
          paint();
          return;
        }
      }
    }
    // Global search in this grade
    for (const s of subjectsForGrade(state.grade)) {
      for (const u of getUnits(state.grade, s.id)) {
        for (const t of u.topics) {
          if ((t.title + ' ' + u.title + ' ' + s.name).toLocaleLowerCase('tr').includes(needle)) {
            state.subject = s.id;
            state.merak = false;
            state.selected = { unitId: u.id, topicId: t.id };
            state.sub = 'konular';
            state.qIndex = 0;
            state.picked = {};
        state.tier = null;
            paint();
            return;
          }
        }
      }
    }
    for (const m of MERAK) {
      for (const u of getUnits(state.grade, m.id)) {
        for (const t of u.topics) {
          if ((t.title + ' ' + u.title + ' ' + m.name).toLocaleLowerCase('tr').includes(needle)) {
            state.subject = m.id;
            state.merak = true;
            state.selected = { unitId: u.id, topicId: t.id };
            state.sub = 'konular';
            state.qIndex = 0;
            state.picked = {};
        state.tier = null;
            paint();
            return;
          }
        }
      }
    }
    // Create custom topic
    const item = addCustomTopic({
      grade: state.grade,
      subject: state.subject,
      title: q.charAt(0).toLocaleUpperCase('tr') + q.slice(1),
      summary: `Bu başlığı sen ekledin: “${q}”. Rehber, konuyu birlikte sadeleştirerek ilerleyecek. Resmî bir MEB ünitesi değil; merak ettiğin şeyi adım adım konuşacağız.`,
      example: `Önce “${q}” deyince aklına gelen üç sözcüğü veya bir soruyu yaz. Rehber, bunlardan bir kısa çerçeve kurmana yardım edecek.`,
      questions: [
        { q: `“${q}” konusunda en çok merak ettiğin şey hangisine daha yakındır?`, choices: ['Nasıl çalışır / nasıl yapılır?', 'Nerede karşımıza çıkar?', 'Neden önemlidir?'], answer: 0, explain: 'Hepsi değerli bir kapıdır; birlikte oradan ilerleriz.' },
        { q: 'Yeni bir konuyu öğrenirken iyi bir ilk adım nedir?', choices: ['Hemen ezberlemek ve bırakmak', 'Kendi cümlelerinle kısaca anlatmayı denemek', 'Hiç örnek bakmamak'], answer: 1, explain: 'Kendi cümlelerin, gerçekten anlayıp anlamadığını gösterir.' },
      ],
    });
    state.selected = { unitId: 'ozel', topicId: item.id, custom: { custom: item, key: 'custom-' + item.id, unit: { title: 'Özel konu', id: 'ozel' }, topic: item } };
    state.sub = 'konular';
    state.qIndex = 0;
    state.picked = {};
        state.tier = null;
    state.query = '';
    paint();
  }

  function unitsHTML(units, doneMap) {
    if (!units.length) {
      return `<div class="card"><p class="empty">Bu süzgeçte konu yok. Aramayı temizleyin veya “Anlat” ile yeni bir konu ekleyin.</p></div>`;
    }
    return units.map((u, i) => {
      const n = u.custom ? 'Özel' : `${i + 1}. Ünite`;
      const items = u.topics.map((t) => {
        const subjId = u._subject || state.subject;
        const key = t.custom ? 'custom-' + t.id : topicKey(state.grade, subjId, u.id, t.id);
        const done = !!(doneMap[key] && doneMap[key].completedAt);
        return `<button type="button" class="topic-row${done?' done':''}" data-open data-unit="${escapeHtml(u.id)}" data-topic="${escapeHtml(t.id)}" data-custom="${t.custom?1:0}" data-subject="${escapeHtml(subjId)}" data-merak="${u._merak?1:0}">
          <span class="nm">${escapeHtml(t.title)}</span>
          <span class="dots"></span>
          <span class="mark">${done ? 'Tamam' : 'Aç'}</span>
        </button>`;
      }).join('');
      return `<div class="card tight unit-block">
        <p class="sec left"><span>${escapeHtml(n)} · ${escapeHtml(u.title)}</span></p>
        ${items}
      </div>`;
    }).join('');
  }

  // Konudaki soru seviyeleri (temel / gelişim / zorlayıcı) ve seçili seviyenin soruları.
  function tierInfo(topic) {
    const all = (topic && topic.questions) || [];
    const present = TIERS.filter((x) => all.some((q) => (q.tier || 'temel') === x.id));
    const tier = present.some((x) => x.id === state.tier) ? state.tier : (present[0] ? present[0].id : 'temel');
    const qs = present.length > 1 ? all.filter((q) => (q.tier || 'temel') === tier) : all;
    return { all, present, tier, qs };
  }

  function tableHTML(tb) {
    return `<div class="lesson-table-wrap"><table class="lesson-table">
      ${tb.cap ? `<caption>${escapeHtml(tb.cap)}</caption>` : ''}
      <thead><tr>${tb.head.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
      <tbody>${tb.rows.map((r) => `<tr>${r.map((c, i) => i === 0 ? `<th scope="row">${escapeHtml(c)}</th>` : `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }

  function barsHTML(b) {
    const W = 420, H = 210, L = 34, B = 34, T = 16;
    const max = Math.max(...b.values);
    const step = max > 100 ? 50 : max > 40 ? 10 : max > 16 ? 5 : 2;
    const top = Math.ceil(max / step) * step;
    const n = b.values.length;
    const slot = (W - L - 8) / n;
    const bw = Math.min(46, slot * 0.6);
    const y = (v) => H - B - (v / top) * (H - B - T);
    let grid = '';
    for (let v = 0; v <= top; v += step) {
      grid += `<line x1="${L}" x2="${W - 4}" y1="${y(v)}" y2="${y(v)}" class="lg-grid"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="lg-ax">${v}</text>`;
    }
    const bars = b.values.map((v, i) => {
      const x = L + slot * i + (slot - bw) / 2;
      return `<rect x="${x}" y="${y(v)}" width="${bw}" height="${H - B - y(v)}" rx="5" class="lg-bar"/>
        <text x="${x + bw / 2}" y="${y(v) - 5}" text-anchor="middle" class="lg-val">${v}</text>
        <text x="${x + bw / 2}" y="${H - B + 17}" text-anchor="middle" class="lg-lbl">${escapeHtml(b.labels[i])}</text>`;
    }).join('');
    return `<figure class="lesson-graph">
      ${b.cap ? `<figcaption>${escapeHtml(b.cap)}${b.unit ? ` <span>(${escapeHtml(b.unit)})</span>` : ''}</figcaption>` : ''}
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(b.cap || 'Sütun grafiği')}">${grid}${bars}</svg>
    </figure>`;
  }

  function lessonHTML() {
    const rec = topicPayload();
    if (!rec || !rec.topic) return `<div class="card"><p class="empty">Konu bulunamadı.</p></div>`;
    const t = rec.topic;
    const { present, tier, qs } = tierInfo(t);
    const q = qs[state.qIndex];
    const finished = qs.length && Object.keys(state.picked).length >= qs.length;
    const key = rec.key;
    const recProg = getTopics()[key] || {};
    const already = !!recProg.completedAt;
    const tierDone = (id) => !!(recProg.tiers && recProg.tiers[id]);
    const multi = present.length > 1;
    const tierName = (present.find((x) => x.id === tier) || {}).name || '';
    const doneHere = multi ? tierDone(tier) : already;
    let tierBar = '';
    if (multi) {
      tierBar = `<div class="tier-bar" role="tablist" aria-label="Soru seviyesi">
        ${present.map((x) => {
          const n = t.questions.filter((qq) => (qq.tier || 'temel') === x.id).length;
          const r = recProg.tiers && recProg.tiers[x.id];
          return `<button type="button" role="tab" class="tier-chip t-${x.id}${x.id === tier ? ' on' : ''}" data-tier="${x.id}" aria-selected="${x.id === tier}">
            <b>${escapeHtml(x.name)}</b><span>${r ? `${r.correct}/${r.total} ✓` : `${n} soru`}</span></button>`;
        }).join('')}
      </div>`;
    }
    let qBlock = '';
    if (!qs.length) {
      qBlock = `<p class="tiny">Bu konuda hazır pekiştirme sorusu yok. Rehbere bir soru yazabilirsin.</p>
        ${already ? '' : `<button type="button" class="btn primary" id="mark-done">Konuyu tamamladım</button>`}`;
    } else if (finished) {
      const ok = qs.filter((_, i) => state.picked[i] === qs[i].answer).length;
      const nextTier = multi ? present[present.findIndex((x) => x.id === tier) + 1] : null;
      qBlock = `<div class="lesson-q">
        <p class="kicker">Pekiştirme bitti${multi ? ' · ' + escapeHtml(tierName) : ''}</p>
        <p class="feedback">${ok} / ${qs.length} doğru. ${doneHere ? 'Bu seviye kaydedildi.' : 'Sonucu kaydedebilirsin.'}</p>
        <div class="row-btns">
          ${doneHere ? '' : `<button type="button" class="btn primary" id="mark-done">${multi ? 'Seviyeyi kaydet' : 'Konuyu tamamla'}</button>`}
          <button type="button" class="btn ghost" id="retry-tier">Yeniden çöz</button>
          ${nextTier ? `<button type="button" class="btn ghost" data-tier="${nextTier.id}">Sonraki seviye: ${escapeHtml(nextTier.name)} →</button>` : ''}
        </div>
      </div>`;
    } else if (q) {
      const chosen = state.picked[state.qIndex];
      const locked = chosen != null;
      qBlock = `<div class="lesson-q">
        <p class="kicker">Pekiştirme${multi ? ' · ' + escapeHtml(tierName) : ''} · ${state.qIndex + 1} / ${qs.length}</p>
        ${q.passage ? `<div class="lesson-passage"><p class="lp-k">Okuma metni</p><p>${escapeHtml(q.passage)}</p></div>` : ''}
        ${q.table ? tableHTML(q.table) : ''}
        ${q.bars ? barsHTML(q.bars) : ''}
        <p class="prompt">${escapeHtml(q.q)}</p>
        <div class="choices q-choices${q.choices.some((c) => c.length > 38) ? ' long' : ''}">
          ${q.choices.map((c, i) => {
            let cls = 'choice';
            if (locked && i === q.answer) cls += ' good';
            else if (locked && i === chosen && i !== q.answer) cls += ' bad';
            return `<button type="button" class="${cls}" data-qi="${i}" ${locked?'disabled':''}><span>${escapeHtml(c)}</span></button>`;
          }).join('')}
        </div>
        ${locked ? `<p class="hint-box"><b>${chosen===q.answer?'Doğru. ':'Neredeyse. '}</b>${escapeHtml(q.explain || '')}</p>
          <button type="button" class="btn primary" id="next-q">${state.qIndex + 1 < qs.length ? 'Sonraki soru' : 'Sonuçları gör'}</button>` : ''}
      </div>`;
    }
    return `
      <div class="card lesson">
        <button type="button" class="back" id="back-units">← Ünitelere dön</button>
        <p class="kicker">${escapeHtml(rec.unit.title)}</p>
        <h3 class="serif" style="font-size:28px">${escapeHtml(t.title)}</h3>
        <p class="sec left"><span>Kısa özet</span></p>
        <p class="lesson-p">${escapeHtml(t.summary)}</p>
        <p class="sec left"><span>Örnek</span></p>
        <p class="lesson-p ex">${escapeHtml(t.example)}</p>
        ${t.strategy ? `<p class="sec left"><span>Çözüm stratejisi</span></p><p class="lesson-p strat">${escapeHtml(t.strategy)}</p>` : ''}
        ${multi ? `<p class="sec left"><span>Soru seviyesi</span></p>${tierBar}` : ''}
        ${qBlock}
      </div>
    `;
  }

  function bindLesson(el) {
    el.querySelector('#back-units').onclick = () => { state.selected = null; paint(); };
    el.querySelectorAll('[data-qi]').forEach((b) => {
      b.onclick = () => {
        state.picked[state.qIndex] = Number(b.dataset.qi);
        paint();
      };
    });
    const next = el.querySelector('#next-q');
    if (next) next.onclick = () => { state.qIndex += 1; paint(); };
    const done = el.querySelector('#mark-done');
    if (done) done.onclick = completeTopic;
    const retry = el.querySelector('#retry-tier');
    if (retry) retry.onclick = () => { state.qIndex = 0; state.picked = {}; paint(); };
    el.querySelectorAll('[data-tier]').forEach((b) => {
      b.onclick = () => {
        state.tier = b.dataset.tier;
        state.qIndex = 0;
        state.picked = {};
        paint();
      };
    });
  }

  function completeTopic() {
    const rec = topicPayload();
    if (!rec) return;
    const { present, tier, qs } = tierInfo(rec.topic);
    const ok = qs.filter((q, i) => state.picked[i] === q.answer).length;
    const prev = getTopics()[rec.key] || {};
    const patch = {
      completedAt: prev.completedAt || new Date().toISOString(),
      correct: ok,
      total: qs.length,
    };
    if (present.length > 1) {
      patch.tiers = { ...(prev.tiers || {}), [tier]: { correct: ok, total: qs.length, at: new Date().toISOString() } };
    }
    markTopicProgress(rec.key, patch);
    const tn = (present.find((x) => x.id === tier) || {}).name;
    state.chat.push({ from: 'rehber', text: present.length > 1
      ? `“${rec.topic.title}” konusunda ${tn} seviyesini kaydettim (${ok}/${qs.length}). Bir üst seviyeyi denemek ister misin?`
      : `Tebrikler, “${rec.topic.title}” konusunu tamamladın. İstersen bir sonraki konuya geçebilir veya bana yeni bir soru yazabilirsin.` });
    paint();
  }

  function homeworkHTML() {
    const prev = state.hwImage
      ? `<img class="hw-preview" src="${escapeHtml(state.hwImage)}" alt="Yüklenen ödev görseli önizlemesi">`
      : '';
    const guide = state.hwGuide
      ? `<ol class="hw-steps">${state.hwGuide.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>`
      : '';
    return `
      <div class="card">
        <p class="kicker">Ödev yardımı</p>
        <h3 class="serif">Sorunu birlikte parçalayalım</h3>
        <p class="tiny">Faz 1 yerel deneme kipi: adımlar bu cihazda, seçili konuya göre kurulur. Canlı bir yapay zeka bağlantısı yoktur; Faz 2’de gerçek öğretmen API’sine bağlanmaya hazırdır.</p>
        <label class="sr">Ödev sorusu
          <textarea id="hw-text" placeholder="Sorunu buraya yapıştır…">${escapeHtml(state.hwText)}</textarea>
        </label>
        <div class="hw-drop" id="hw-drop">
          <p>Bir ödev fotoğrafını buraya bırak veya <label class="linkish">dosya seç<input type="file" id="hw-file" accept="image/*" hidden></label></p>
          ${prev}
        </div>
        <button type="button" class="btn primary" id="hw-go">Çözüme rehberlik et</button>
        ${guide}
      </div>
    `;
  }

  function bindHomework(el) {
    const ta = el.querySelector('#hw-text');
    ta.addEventListener('input', () => { state.hwText = ta.value; });
    const file = el.querySelector('#hw-file');
    const drop = el.querySelector('#hw-drop');
    const setImg = (f) => {
      if (!f || !f.type.startsWith('image/')) return;
      const r = new FileReader();
      r.onload = () => { state.hwImage = r.result; paint(); };
      r.readAsDataURL(f);
    };
    file.addEventListener('change', () => setImg(file.files && file.files[0]));
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('on'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('on'));
    drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('on'); setImg(e.dataTransfer.files[0]); });
    el.querySelector('#hw-go').onclick = () => {
      state.hwText = ta.value;
      state.hwGuide = socratic(state.hwText, topicPayload());
      paint();
    };
  }

  function socratic(text, rec) {
    const topic = rec && rec.topic ? rec.topic.title : null;
    const raw = (text || '').trim();
    const steps = [
      'Bu bir Faz 1 yerel rehberdir; resmi bir öğretmen notu yerine geçmez.',
      raw ? `Soruyu kendi cümlelerinle söyle: “${raw.slice(0, 180)}${raw.length > 180 ? '…' : ''}”` : 'Önce soruyu yaz veya fotoğrafın yanına bir cümle ekle. Böyle Rehber ne istendiğini daha iyi çerçeveler.',
      'Soruda ne veriliyor, senden ne isteniyor? Bunları iki kısa madde hâlinde ayır.',
      topic ? `Seçili konun “${topic}”. Bu soru o konudaki hangi kurala veya örneğe benziyor?` : 'İlgili ders konusunu soldan seçersen rehber o konunun kuralına bağlanır.',
      'Küçük bir adım dene: bir işlem, bir cümle veya bir şekil yeter. Sonra sonucu sorunun istediği birim veya cümleyle kontrol et.',
      state.hwImage ? 'Görseli aldık. Faz 2’de bu fotoğraf canlı bir öğretmene gidecek. Şimdilik görseldeki yazıyı da kutuya yazman, adımları netleştirir.' : 'İstersen kâğıdın fotoğrafını da ekleyebilirsin; şimdilik önizleme alınır.',
    ];
    return steps;
  }

  function paintGuide(el) {
    const rec = topicPayload();
    const name = getActiveStudent().name;
    const greet = rec
      ? `Merhaba ${name}. Bugün “${rec.topic.title}” üzerinde duruyoruz. Özeti sesli dinleyebilir, bir soru yazabilir veya sesli cevap verebilirsin.`
      : `Merhaba ${name}. Soldan bir ders, ortadan bir konu seç. İstersen kutuya bir soru yaz, birlikte ilerleyelim.`;
    const log = state.chat.slice(-6).map((m) =>
      `<div class="chat ${m.from}"><span>${escapeHtml(m.text)}</span></div>`).join('');
    el.innerHTML = `
      <p class="kicker">${escapeHtml(brand.guideName)}</p>
      ${rehberSVG(state.speaking ? 'speaking' : state.listening ? 'listening' : 'idle')}
      <h3 class="serif" style="text-align:center;font-size:24px;margin:8px 0 0">${escapeHtml(brand.guideName)}</h3>
      <p class="guide-hello">${escapeHtml(greet)}</p>
      <div class="actions" style="justify-content:center">
        <button type="button" class="btn primary" id="btn-speak">${state.speaking ? 'Durdur' : 'Sesli Anlat'}</button>
        <button type="button" class="btn" id="btn-listen" ${hasRecognition()?'':'disabled title="Bu tarayıcı sesli tanımayı desteklemiyor"'}>${state.listening ? 'Dinleniyor…' : 'Sesli Cevap Ver'}</button>
      </div>
      <div class="chat-log" id="chat-log">${log}</div>
      <form class="guide-form" id="guide-form">
        <input id="guide-q" type="text" placeholder="Sorunu yaz veya bir konu iste..." aria-label="Rehbere soru" autocomplete="off">
        <button type="submit" class="btn primary">Gönder</button>
      </form>
    `;
    el.querySelector('#btn-speak').onclick = () => toggleSpeak(rec);
    el.querySelector('#btn-listen').onclick = () => toggleListen(el);
    el.querySelector('#guide-form').onsubmit = (e) => {
      e.preventDefault();
      const inp = el.querySelector('#guide-q');
      const text = inp.value.trim();
      if (!text) return;
      inp.value = '';
      askGuide(text, rec);
    };
  }

  function toggleSpeak(rec) {
    if (state.speaking) { stopSpeech(); state.speaking = false; paint(); return; }
    const rec2 = rec || topicPayload();
    const text = rec2
      ? `${rec2.topic.title}. ${rec2.topic.summary} Örnek: ${rec2.topic.example}`
      : `Merhaba, ben ${brand.guideName}. Bir konu seçersen onu sesli anlatabilirim.`;
    const ok = speakTr(text, () => { state.speaking = true; paint(); }, () => { state.speaking = false; paint(); });
    if (!ok) {
      state.chat.push({ from: 'rehber', text: 'Bu tarayıcı sesli anlatımı desteklemiyor. Özeti kartın içinden okuyabilirsin.' });
      paint();
    }
  }

  function toggleListen(el) {
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rec) return;
    if (state.listening && state._rec) { state._rec.stop(); return; }
    const rec = new Rec();
    rec.lang = 'tr-TR';
    rec.interimResults = false;
    rec.onstart = () => { state.listening = true; state.speaking = false; stopSpeech(); paint(); };
    rec.onend = () => { state.listening = false; state._rec = null; paint(); };
    rec.onerror = () => { state.listening = false; state._rec = null; paint(); };
    rec.onresult = (ev) => {
      const text = ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript;
      if (text) askGuide(text, topicPayload());
    };
    state._rec = rec;
    rec.start();
  }

  function askGuide(text, rec) {
    state.chat.push({ from: 'ben', text });
    const reply = guideReply(text, rec || topicPayload());
    state.chat.push({ from: 'rehber', text: reply });
    paint();
  }

  function guideReply(text, rec) {
    const q = text.toLocaleLowerCase('tr');
    if (/merhaba|selam|hey/.test(q)) {
      return `Merhaba ${getActiveStudent().name}. Neyi birlikte çalışmak istersin?`;
    }
    if (rec && rec.topic) {
      if (/ipucu|yardım|anlat|nedir|nasıl|neden|özet/.test(q)) {
        return (rec.topic.summary || '').slice(0, 420);
      }
      if (/örnek|mesela/.test(q)) {
        return rec.topic.example || 'Bu konuda karttaki örneğe bakabiliriz.';
      }
      if (/soru|quiz|pekiştir|test|deneme/.test(q)) {
        const qs = rec.topic.questions || [];
        if (qs[0]) return `İstersen pekiştirmeye geçelim. İlk soru: ${qs[0].q}`;
        return 'Bu konuda hazır soru yok; sen bir soru yaz, birlikte düşünelim.';
      }
      const hit = (rec.topic.questions || []).find((x) =>
        q.split(/\s+/).filter((w) => w.length > 3).some((w) => (x.q + x.explain).toLocaleLowerCase('tr').includes(w)));
      if (hit) return `Şuna yakın bir yerdesin: ${hit.q} İpucu: ${hit.explain || 'Özetteki kuralı dene.'}`;
      return `“${rec.topic.title}” konusunda kalalım. Özetten bir cümle: ${(rec.topic.summary || '').split('. ').slice(0, 2).join('. ')}. Daha somut bir soru yazarsan birlikte adımlayalım.`;
    }
    if (q.length > 2) {
      // Try to open a topic later via Anlat-like search — just advise
      return `Şu an açık bir konu yok. Soldan dersini seç, “${text}” sözünü arama kutusuna yazıp Anlat’a basabilir veya buradan konunun adını söyleyebilirsin.`;
    }
    return 'Kısa bir soru yazman yeterli. Örneğin: “kesir nedir?” veya “ipucu ver”.';
  }

  paint();
  return { refresh: paint };
}
