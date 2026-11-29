import {
  getSchoolState, setSchoolState, getCustomSchools, addCustomSchool,
  getChecklist, setChecklistItem, STATUS_LABELS, formatRange, daysUntil, todayISO,
  getActiveStudent, studentPlace,
} from './store.js';

const DEFAULT_HOME = { label: 'Çekmeköy, Mehmet Akif Mahallesi', lat: 41.0338, lng: 29.1806 };

const ZONES = [
  ['all', 'Tümü'],
  ['cekmekoy', 'Çekmeköy'],
  ['umraniye', 'Ümraniye'],
  ['atasehir', 'Ataşehir'],
  ['sancaktepe', 'Sancaktepe'],
  ['uskudar_beykoz', 'Üsküdar / Beykoz'],
  ['diger_anadolu', 'Diğer Anadolu'],
  ['avrupa', 'Avrupa'],
];

const KIND_TAG = {
  'Bursluluk': 'ochre',
  'Kabul sınavı': 'slate',
  'Yetenek sınavı': 'sage',
  'Tanıma / görüşme': 'sage',
  'Sıra / kura': 'berry',
};

const SCHOOL_TYPES = [
  ['all', 'Tümü'],
  ['private', 'Özel Okul'],
  ['proje', 'MEB Proje Okulu'],
];

const KIND_FILTERS = [
  ['all', 'Tüm türler'],
  ['Bursluluk', 'Bursluluk'],
  ['Kabul sınavı', 'Kabul sınavı'],
  ['Yetenek sınavı', 'Yetenek'],
  ['Tanıma / görüşme', 'Tanıma'],
  ['Sıra / kura', 'Sıra / kura'],
];

function schoolTypeOf(s) {
  return s.schoolType === 'proje' ? 'proje' : 'private';
}

function schoolTypeLabel(s) {
  return schoolTypeOf(s) === 'proje' ? 'MEB Proje Okulu' : 'Özel Okul';
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function haversineKm(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return null;
  const R = 6371.0088;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const la1 = toRad(a.lat);
  const la2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function distOf(school, home) {
  if (school.distKm != null && Number.isFinite(Number(school.distKm))) return Number(school.distKm);
  const km = haversineKm(home, { lat: school.lat, lng: school.lng });
  return km == null ? null : Math.round(km * 10) / 10;
}

function urgency(stage) {
  const d = daysUntil(stage.end, stage.start);
  if (d.ongoing) return { cls: 'now', label: 'Şu anda açık' };
  if (d.past) return { cls: 'done', label: 'Tamamlandı' };
  if (d.toStart <= 7) return { cls: 'now', label: `${d.toStart} gün sonra` };
  return { cls: '', label: '' };
}

export function renderRadar(root, { schools, bilsem, home }) {
  const origin = home || DEFAULT_HOME;
  const state = {
    zone: 'all',
    schoolType: 'all',
    tur: 'all',
    sort: 'yakinlik',
    fav: false,
    q: '',
  };

  function allSchools() {
    const custom = getCustomSchools().map((s) => ({ ...s, custom: true }));
    return [...schools, ...custom].map((s) => ({
      ...s,
      schoolType: schoolTypeOf(s),
    }));
  }

  function filtered() {
    const q = state.q.trim().toLocaleLowerCase('tr');
    let list = allSchools().filter((s) => {
      const st = getSchoolState(s.id);
      if (state.zone !== 'all' && s.zone !== state.zone) return false;
      if (state.schoolType !== 'all' && schoolTypeOf(s) !== state.schoolType) return false;
      if (state.tur !== 'all' && s.kind !== state.tur) return false;
      if (state.fav && !st.favorite) return false;
      if (q) {
        const blob = `${s.name} ${s.campus || ''} ${s.district || ''} ${s.address || ''} ${s.note || ''} ${s.program || ''} ${s.kind || ''} ${schoolTypeLabel(s)}`.toLocaleLowerCase('tr');
        if (!blob.includes(q)) return false;
      }
      return true;
    });
    if (state.sort === 'tarih') {
      list = list.slice().sort((a, b) => {
        const da = a.dateSort || '9999-99-99';
        const db = b.dateSort || '9999-99-99';
        if (da !== db) return da < db ? -1 : 1;
        return (distOf(a, origin) ?? 999) - (distOf(b, origin) ?? 999);
      });
    } else if (state.sort === 'ilce') {
      list = list.slice().sort((a, b) => {
        const c = (a.district || '').localeCompare(b.district || '', 'tr');
        if (c) return c;
        return (distOf(a, origin) ?? 999) - (distOf(b, origin) ?? 999);
      });
    } else {
      list = list.slice().sort((a, b) => (distOf(a, origin) ?? 999) - (distOf(b, origin) ?? 999));
    }
    return list;
  }

  function countLine(list) {
    const resmi = list.filter((s) => s.examStatus === 'resmi').length;
    const n = allSchools().filter((s) => !s.custom).length;
    const proje = list.filter((s) => schoolTypeOf(s) === 'proje').length;
    return `${list.length} okul gösteriliyor · ${n} doğrulanmış kurum · ${proje} MEB proje okulu · ${resmi} resmi 2027 duyurusu · uzaklıklar Mehmet Akif Mahallesi'ne kuş uçuşu`;
  }

  function paint() {
    const stu = getActiveStudent();
    const place = studentPlace(stu);
    const year = stu.targetExamYear || 'henüz girilmedi';
    const stuBanner = stu.grade === 4
      ? `${stu.name} bu yıl 4. sınıftadır; 2027 kış duyuruları bu öğrenci için doğrudan izlenmelidir. Kesin tarih resmi sayfadan teyit edilir.`
      : `${stu.name} ${stu.grade}. sınıftadır. Kendi özel okul kabul ve bursluluk sınavları tipik olarak 4. sınıfta (hedef dönem ${year}) alınır. Aşağıdaki 2027 tarihleri şu an 4. sınıfta olanlar (2027 kış/yaz dönemi) içindir; uydurma tarih yazılmaz.`;
    const list = filtered();
    const urgent = bilsem.urgent;
    const u = daysUntil(urgent.end, urgent.start);
    let urgentLead = 'Aday gösterme penceresi';
    if (u.ongoing) urgentLead = 'Aday gösterme penceresi açık';
    else if (u.toStart === 1) urgentLead = 'Aday gösterme yarın başlıyor';
    else if (u.toStart === 0) urgentLead = 'Aday gösterme bugün başlıyor';
    else if (u.toStart > 1) urgentLead = `Aday gösterme ${u.toStart} gün sonra`;
    else if (u.past) urgentLead = 'Aday gösterme penceresi kapandı';

    root.innerHTML = `
      <div class="banner urgent">
        <p class="kicker">${escapeHtml(urgentLead)}</p>
        <h2>${escapeHtml(urgent.title)}</h2>
        <p>${escapeHtml(urgent.body)}</p>
        <div class="links">
          <a href="${bilsem.sourceUrl}" target="_blank" rel="noopener">Resmi kılavuz duyurusu</a>
          <a href="${bilsem.pdfUrl}" target="_blank" rel="noopener">Kılavuz PDF</a>
        </div>
      </div>

      <p class="sec"><span>BİLSEM 2026–2027 resmi takvim</span></p>
      <div class="card">
        <p class="tiny">Tarihler 17 Kasım 2026'da yayımlanan MEB ORGM kılavuzundan alınmıştır. Veliler e-Okul'dan doğrudan başvuramaz.</p>
        <div class="timeline">
          ${bilsem.stages.map((st) => {
            const mark = urgency(st);
            return `<div class="tl-item ${mark.cls}">
              <div class="dotwrap"><div class="dot"></div><div class="rail"></div></div>
              <div class="tl-body">
                <div class="when">${escapeHtml(formatRange(st.start, st.end))}${mark.label ? ' · ' + mark.label : ''}</div>
                <h3>${escapeHtml(st.title)}</h3>
                ${st.detail ? `<p>${escapeHtml(st.detail)}</p>` : ''}
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>

      <p class="sec"><span>Kontrol listesi ve notlar</span></p>
      <div class="card check" id="check">
        ${bilsem.checklist.map((item) => {
          const st = getChecklist()[item.id] || { done: false, note: '' };
          return `<div class="check-item" data-id="${item.id}">
            <input type="checkbox" id="ck-${item.id}" ${st.done ? 'checked' : ''}>
            <div>
              <label for="ck-${item.id}">${escapeHtml(item.title)}<small>${escapeHtml(item.meta || '')}</small></label>
              <textarea data-note="${item.id}" placeholder="Kişisel not…">${escapeHtml(st.note)}</textarea>
            </div>
          </div>`;
        }).join('')}
      </div>

      <p class="sec"><span>Özel ve MEB proje okulu haritası</span></p>
      <div class="banner">
        <p class="kicker">${escapeHtml(stu.name)} · ${stu.grade}. sınıf${place ? ' · ' + escapeHtml(place) : ''}</p>
        <h2>Çekmeköy Mehmet Akif Mahallesi'ne yakınlığa göre</h2>
        <p>Özel okullar ve 5. sınıf alan doğrulanmış MEB proje ortaokulları, ev adresimize (${escapeHtml(origin.label || 'Çekmeköy, Mehmet Akif Mahallesi')}, 41.0338°N 29.1806°E) en yakın kampüslerine göre kuş uçuşu sıralanır. Araç mesafesi trafiğe göre daha uzun olabilir. MEB proje okulları ücretsizdir; kabul sınav, yetenek değerlendirmesi veya program sınıfı sürecine göre değişir. ${escapeHtml(stuBanner)}</p>
      </div>

      <div class="filters radar-filters">
        <div class="chips filter-row" id="zones" role="group" aria-label="İlçe süzgeci">
          <span class="filter-label">İlçe</span>
          ${ZONES.map(([id, l]) =>
            `<button type="button" class="chip${state.zone===id?' on':''}" data-zone="${id}">${l}</button>`).join('')}
        </div>
        <div class="chips filter-row" id="school-types" role="group" aria-label="Okul türü">
          <span class="filter-label">Okul Türü</span>
          ${SCHOOL_TYPES.map(([id, l]) =>
            `<button type="button" class="chip${id==='proje'?' sage':''}${state.schoolType===id?' on':''}" data-school-type="${id}">${l}</button>`).join('')}
        </div>
        <div class="chips filter-row" id="tur" role="group" aria-label="Kabul türü">
          <span class="filter-label">Kabul</span>
          ${KIND_FILTERS.map(([id,l]) =>
            `<button type="button" class="chip${state.tur===id?' on':''}" data-tur="${id}">${l}</button>`).join('')}
        </div>
        <div class="chips" id="sorts" role="group" aria-label="Sıralama">
          ${[['yakinlik','Yakınlığa Göre'],['tarih','Sınav Tarihine Göre'],['ilce','İlçeye Göre']].map(([id,l]) =>
            `<button type="button" class="chip${state.sort===id?' on':''}" data-sort="${id}">${l}</button>`).join('')}
        </div>
        <button type="button" class="chip${state.fav?' on':''}" id="favonly">Favoriler</button>
        <label class="search">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <input id="q" type="search" placeholder="Okul, ilçe, kampüs veya not ara" value="${escapeHtml(state.q)}" aria-label="Okul ara">
        </label>
      </div>
      <p class="tiny" id="count">${countLine(list)}</p>
      <div class="school-list" id="list">
        ${list.length ? list.map(schoolCard).join('') : `<p class="empty">Bu süzgeçte okul yok. Süzgeci genişletin veya yeni okul ekleyin.</p>`}
      </div>

      <p class="sec"><span>Okul ekle</span></p>
      <div class="card">
        <p class="tiny">Listede olmayan bir kurumu elle ekleyebilirsiniz. Veriler bu tarayıcıda, seçili öğrenci profilinde saklanır.</p>
        <div class="add-form" id="add-form">
          <div class="row">
            <label>Okul adı<input name="name" required placeholder="Örn. Yeni okul"></label>
            <label>Resmi sayfa<input name="url" type="url" placeholder="https://"></label>
          </div>
          <div class="row">
            <label>Yaka
              <select name="side">
                <option>Anadolu</option>
                <option>Avrupa</option>
                <option>İki yaka</option>
              </select>
            </label>
            <label>Kabul türü
              <select name="kind">
                <option>Bursluluk</option>
                <option>Kabul sınavı</option>
                <option>Yetenek sınavı</option>
                <option>Tanıma / görüşme</option>
                <option>Sıra / kura</option>
              </select>
            </label>
            <label>Okul türü
              <select name="schoolType">
                <option value="private">Özel Okul</option>
                <option value="proje">MEB Proje Okulu</option>
              </select>
            </label>
          </div>
          <label>Not<textarea name="note" placeholder="Kişisel not, kampüs, başvuru hatırlatması…"></textarea></label>
          <label class="inline"><input type="checkbox" name="cekmekoy"> Çekmeköy kampüsü var</label>
          <div><button type="button" class="btn primary" id="add-btn">+ Okul ekle</button></div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-zone]').forEach((b) => {
      b.onclick = () => { state.zone = b.dataset.zone; paint(); };
    });
    root.querySelectorAll('[data-school-type]').forEach((b) => {
      b.onclick = () => { state.schoolType = b.dataset.schoolType; paint(); };
    });
    root.querySelectorAll('[data-tur]').forEach((b) => {
      b.onclick = () => { state.tur = b.dataset.tur; paint(); };
    });
    root.querySelectorAll('[data-sort]').forEach((b) => {
      b.onclick = () => { state.sort = b.dataset.sort; paint(); };
    });
    root.querySelector('#favonly').onclick = () => { state.fav = !state.fav; paint(); };
    const q = root.querySelector('#q');
    q.addEventListener('input', () => { state.q = q.value; applyFilterLive(); });
    bindList(root.querySelector('#list'));
    bindChecklist();
    root.querySelector('#add-btn').onclick = onAdd;
  }

  function bindList(box) {
    box.querySelectorAll('.fav[data-id]').forEach((b) => {
      b.onclick = () => {
        const st = getSchoolState(b.dataset.id);
        setSchoolState(b.dataset.id, { favorite: !st.favorite });
        paint();
      };
    });
    box.querySelectorAll('select.status[data-id]').forEach((sel) => {
      sel.onchange = () => setSchoolState(sel.dataset.id, { status: sel.value });
    });
    box.querySelectorAll('textarea.note[data-id]').forEach((ta) => {
      ta.addEventListener('change', () => setSchoolState(ta.dataset.id, { note: ta.value }));
    });
  }

  function bindChecklist() {
    root.querySelectorAll('#check input[type=checkbox]').forEach((ck) => {
      ck.onchange = () => setChecklistItem(ck.id.replace('ck-', ''), { done: ck.checked });
    });
    root.querySelectorAll('#check textarea[data-note]').forEach((ta) => {
      ta.addEventListener('change', () => setChecklistItem(ta.dataset.note, { note: ta.value }));
    });
  }

  function applyFilterLive() {
    const list = filtered();
    const box = root.querySelector('#list');
    const count = root.querySelector('#count');
    count.textContent = countLine(list);
    box.innerHTML = list.length ? list.map(schoolCard).join('') : `<p class="empty">Bu süzgeçte okul yok. Süzgeci genişletin veya yeni okul ekleyin.</p>`;
    bindList(box);
  }

  function onAdd() {
    const form = root.querySelector('#add-form');
    const name = form.querySelector('[name=name]').value.trim();
    if (!name) {
      form.querySelector('[name=name]').focus();
      return;
    }
    const id = 'custom-' + Date.now();
    const cek = form.querySelector('[name=cekmekoy]').checked;
    addCustomSchool({
      id,
      name,
      url: form.querySelector('[name=url]').value.trim(),
      homepage: form.querySelector('[name=url]').value.trim(),
      side: form.querySelector('[name=side]').value,
      kind: form.querySelector('[name=kind]').value,
      schoolType: form.querySelector('[name=schoolType]').value === 'proje' ? 'proje' : 'private',
      cekmekoy: cek,
      zone: cek ? 'cekmekoy' : 'diger_anadolu',
      district: cek ? 'Çekmeköy' : '',
      examStatus: 'tipik',
      date2027: 'Elle eklendi; resmi tarih girilmedi.',
      selim: '2028 dönemi için duyuru izlenmeli.',
      note: form.querySelector('[name=note]').value.trim(),
    });
    paint();
  }

  function schoolCard(s) {
    const st = getSchoolState(s.id);
    const tag = KIND_TAG[s.kind] || 'mute';
    const km = distOf(s, origin);
    const distLabel = km == null
      ? 'Uzaklık girilmedi'
      : `~${km.toFixed(1)} km (kuş uçuşu)`;
    const resmi = s.examStatus === 'resmi';
    const star = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3.6l2.3 5.4 5.9.6-4.5 3.8 1.4 5.8L12 16.6 6.9 19.2l1.4-5.8L3.8 9.6l5.9-.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    const opts = Object.entries(STATUS_LABELS).map(([k, l]) =>
      `<option value="${k}" ${st.status === k ? 'selected' : ''}>${l}</option>`).join('');
    return `<article class="card school" data-school="${escapeHtml(s.id)}">
      <div class="school-top">
        <div>
          <h3 class="serif">${escapeHtml(s.name)}</h3>
          <div class="meta">
            <span class="tag rust dist-badge">${escapeHtml(distLabel)}${s.district ? ' · ' + escapeHtml(s.district) : ''}</span>
            <span class="tag ${schoolTypeOf(s) === 'proje' ? 'proje' : 'mute'}">${schoolTypeOf(s) === 'proje' ? 'MEB Proje Okulu' : 'Özel Okul'}</span>
            <span class="tag ${resmi ? 'official' : 'mute'}">${resmi ? 'Resmi 2027 Duyurusu Var' : 'Tipik Dönem'}</span>
            <span class="tag ${tag}">${escapeHtml(s.kind)}</span>
            ${s.cekmekoy ? '<span class="tag">Çekmeköy</span>' : ''}
            ${s.custom ? '<span class="tag mute">Sizin eklediğiniz</span>' : ''}
          </div>
        </div>
        <button type="button" class="fav${st.favorite ? ' on' : ''}" data-id="${escapeHtml(s.id)}" title="${st.favorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}" aria-pressed="${st.favorite}">${star}</button>
      </div>
      <div class="refs">
        ${s.campus ? `<div><b>Kampüs:</b> ${escapeHtml(s.campus)}</div>` : ''}
        ${s.address ? `<div><b>Adres:</b> ${escapeHtml(s.address)}</div>` : ''}
        <div><b>${resmi ? 'Resmi duyuru (2027):' : 'Tipik dönem (henüz açıklanmadı):'}</b> ${escapeHtml(s.date2027)}</div>
        ${s.eligibility ? `<div><b>Kimler girebilir:</b> ${escapeHtml(s.eligibility)}</div>` : ''}
        ${schoolTypeOf(s) === 'proje' ? `<div><b>Kabul:</b> Ücretsiz · MEB Proje Okulu${s.program ? ' · ' + escapeHtml(s.program) : (s.kind ? ' · ' + escapeHtml(s.kind) : '')}</div>` : (s.fee && s.fee !== 'Belirtilmedi' ? `<div><b>Ücret:</b> ${escapeHtml(s.fee)}</div>` : '')}
        <div><b>${escapeHtml(getActiveStudent().name)} için (${getActiveStudent().targetExamYear || 'hedef yıl girilmedi'}):</b> ${escapeHtml(s.selim)}</div>
        <div>${escapeHtml(s.note || '')}</div>
        ${s.url ? `<div class="school-links"><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">${resmi ? 'Resmi sınav / kayıt sayfası' : 'Resmi sayfa'}</a>${s.applyUrl && s.applyUrl !== s.url ? ` · <a href="${escapeHtml(s.applyUrl)}" target="_blank" rel="noopener">Başvuru</a>` : ''}${s.source ? ` · <a href="${escapeHtml(s.source)}" target="_blank" rel="noopener">${schoolTypeOf(s)==='proje' ? 'Resmi liste / kılavuz' : 'Haber kaynağı'}</a>` : ''}${s.homepage && s.homepage !== s.url ? ` · <a href="${escapeHtml(s.homepage)}" target="_blank" rel="noopener">Ana sayfa</a>` : ''}</div>` : ''}
      </div>
      <div class="tools">
        <select class="status" data-id="${escapeHtml(s.id)}" aria-label="Başvuru durumu">${opts}</select>
        <textarea class="note" data-id="${escapeHtml(s.id)}" placeholder="Kişisel not…">${escapeHtml(st.note)}</textarea>
      </div>
    </article>`;
  }

  paint();
}
