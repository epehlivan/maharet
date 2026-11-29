
import {
  getSchoolState, setSchoolState, getCustomSchools, addCustomSchool,
  getChecklist, setChecklistItem, STATUS_LABELS, formatRange, daysUntil, todayISO,
  getActiveStudent, studentPlace,
} from './store.js';

const KIND_TAG = {
  'Bursluluk': 'ochre',
  'Kabul sınavı': 'slate',
  'Tanıma / görüşme': 'sage',
  'Sıra / kura': 'berry',
};

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function sideMatch(side, filter) {
  if (filter === 'all') return true;
  if (side === 'İki yaka') return true;
  if (filter === 'anadolu') return side === 'Anadolu';
  return side === 'Avrupa';
}

function urgency(stage) {
  const d = daysUntil(stage.end, stage.start);
  if (d.ongoing) return { cls: 'now', label: 'Şu anda açık' };
  if (d.past) return { cls: 'done', label: 'Tamamlandı' };
  if (d.toStart <= 7) return { cls: 'now', label: `${d.toStart} gün sonra` };
  return { cls: '', label: '' };
}

export function renderRadar(root, { schools, bilsem }) {
  const state = {
    yaka: 'all',
    tur: 'all',
    cekmekoy: false,
    fav: false,
    q: '',
    addOpen: false,
  };

  function allSchools() {
    const custom = getCustomSchools().map((s) => ({ ...s, custom: true }));
    return [...schools, ...custom];
  }

  function filtered() {
    const q = state.q.trim().toLocaleLowerCase('tr');
    return allSchools().filter((s) => {
      const st = getSchoolState(s.id);
      if (!sideMatch(s.side, state.yaka)) return false;
      if (state.tur !== 'all' && s.kind !== state.tur) return false;
      if (state.cekmekoy && !s.cekmekoy) return false;
      if (state.fav && !st.favorite) return false;
      if (q) {
        const blob = `${s.name} ${s.district || ''} ${s.note || ''}`.toLocaleLowerCase('tr');
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }

  function paint() {
    const stu = getActiveStudent();
    const place = studentPlace(stu);
    const year = stu.targetExamYear || 'henüz girilmedi';
    const stuBanner = stu.grade === 4
      ? `${stu.name} bu yıl 4. sınıftadır; 2027 kış duyuruları bu öğrenci için doğrudan izlenmelidir. Kesin tarih resmi sayfadan teyit edilir.`
      : `${stu.name} ${stu.grade}. sınıftadır. Kendi özel okul kabul ve bursluluk sınavları tipik olarak 4. sınıfta (hedef dönem ${year}) alınır. Aşağıdaki 2027 tarihleri örnek takvim ve duyuru kalıbıdır; uydurma tarih yazılmaz.`;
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

      <p class="sec"><span>İstanbul özel okul sınav haritası</span></p>
      <div class="banner">
        <p class="kicker">${escapeHtml(stu.name)} · ${stu.grade}. sınıf${place ? ' · ' + escapeHtml(place) : ''}</p>
        <h2>2027 kış sınavları şu an 4. sınıfta olanlar içindir</h2>
        <p>${escapeHtml(stuBanner)}</p>
      </div>

      <div class="filters">
        <div class="chips" id="yaka">
          ${[['all','Tümü'],['anadolu','Anadolu'],['avrupa','Avrupa']].map(([id,l]) =>
            `<button type="button" class="chip${state.yaka===id?' on':''}" data-yaka="${id}">${l}</button>`).join('')}
        </div>
        <div class="chips" id="tur">
          ${[['all','Tüm türler'],['Bursluluk','Bursluluk'],['Kabul sınavı','Kabul sınavı'],['Tanıma / görüşme','Tanıma'],['Sıra / kura','Sıra / kura']].map(([id,l]) =>
            `<button type="button" class="chip${state.tur===id?' on':''}" data-tur="${id}">${l}</button>`).join('')}
        </div>
        <button type="button" class="chip${state.cekmekoy?' on':''}" id="cek">Çekmeköy</button>
        <button type="button" class="chip${state.fav?' on':''}" id="favonly">Favoriler</button>
        <label class="search">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <input id="q" type="search" placeholder="Okul, ilçe veya not ara" value="${escapeHtml(state.q)}" aria-label="Okul ara">
        </label>
      </div>
      <p class="tiny" id="count">${list.length} okul gösteriliyor · 20 doğrulanmış kurum, eklediklerinizle birlikte.</p>
      <div class="school-list" id="list">
        ${list.length ? list.map(schoolCard).join('') : `<p class="empty">Bu süzgeçte okul yok. Süzgeci genişletin veya yeni okul ekleyin.</p>`}
      </div>

      <p class="sec"><span>Okul ekle</span></p>
      <div class="card">
        <p class="tiny">Listede olmayan bir kurumu elle ekleyebilirsiniz. Veriler bu tarayıcıda saklanır.</p>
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
            <label>Tür
              <select name="kind">
                <option>Bursluluk</option>
                <option>Kabul sınavı</option>
                <option>Tanıma / görüşme</option>
                <option>Sıra / kura</option>
              </select>
            </label>
          </div>
          <label>Not<textarea name="note" placeholder="Kişisel not, kampüs, başvuru hatırlatması…"></textarea></label>
          <label class="inline"><input type="checkbox" name="cekmekoy"> Çekmeköy kampüsü var</label>
          <div><button type="button" class="btn primary" id="add-btn">+ Okul ekle</button></div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-yaka]').forEach((b) => {
      b.onclick = () => { state.yaka = b.dataset.yaka; paint(); };
    });
    root.querySelectorAll('[data-tur]').forEach((b) => {
      b.onclick = () => { state.tur = b.dataset.tur; paint(); };
    });
    root.querySelector('#cek').onclick = () => { state.cekmekoy = !state.cekmekoy; paint(); };
    root.querySelector('#favonly').onclick = () => { state.fav = !state.fav; paint(); };
    const q = root.querySelector('#q');
    q.addEventListener('input', () => { state.q = q.value; /* don't full repaint caret */ applyFilterLive(); });

    root.querySelectorAll('.fav[data-id]').forEach((b) => {
      b.onclick = () => {
        const st = getSchoolState(b.dataset.id);
        setSchoolState(b.dataset.id, { favorite: !st.favorite });
        paint();
      };
    });
    root.querySelectorAll('select.status[data-id]').forEach((sel) => {
      sel.onchange = () => setSchoolState(sel.dataset.id, { status: sel.value });
    });
    root.querySelectorAll('textarea.note[data-id]').forEach((ta) => {
      ta.addEventListener('change', () => setSchoolState(ta.dataset.id, { note: ta.value }));
    });
    root.querySelectorAll('#check input[type=checkbox]').forEach((ck) => {
      ck.onchange = () => setChecklistItem(ck.id.replace('ck-', ''), { done: ck.checked });
    });
    root.querySelectorAll('#check textarea[data-note]').forEach((ta) => {
      ta.addEventListener('change', () => setChecklistItem(ta.dataset.note, { note: ta.value }));
    });
    root.querySelector('#add-btn').onclick = () => {
      const form = root.querySelector('#add-form');
      const name = form.querySelector('[name=name]').value.trim();
      if (!name) {
        form.querySelector('[name=name]').focus();
        return;
      }
      const id = 'custom-' + Date.now();
      addCustomSchool({
        id,
        name,
        url: form.querySelector('[name=url]').value.trim(),
        homepage: form.querySelector('[name=url]').value.trim(),
        side: form.querySelector('[name=side]').value,
        kind: form.querySelector('[name=kind]').value,
        cekmekoy: form.querySelector('[name=cekmekoy]').checked,
        district: '',
        date2027: 'Elle eklendi; resmi tarih girilmedi.',
        selim: '2028 dönemi için duyuru izlenmeli.',
        note: form.querySelector('[name=note]').value.trim(),
      });
      paint();
    };
  }

  function applyFilterLive() {
    const list = filtered();
    const box = root.querySelector('#list');
    const count = root.querySelector('#count');
    count.textContent = `${list.length} okul gösteriliyor · 20 doğrulanmış kurum, eklediklerinizle birlikte.`;
    box.innerHTML = list.length ? list.map(schoolCard).join('') : `<p class="empty">Bu süzgeçte okul yok. Süzgeci genişletin veya yeni okul ekleyin.</p>`;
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

  function schoolCard(s) {
    const st = getSchoolState(s.id);
    const tag = KIND_TAG[s.kind] || 'mute';
    const star = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3.6l2.3 5.4 5.9.6-4.5 3.8 1.4 5.8L12 16.6 6.9 19.2l1.4-5.8L3.8 9.6l5.9-.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    const opts = Object.entries(STATUS_LABELS).map(([k, l]) =>
      `<option value="${k}" ${st.status === k ? 'selected' : ''}>${l}</option>`).join('');
    return `<article class="card school" data-school="${escapeHtml(s.id)}">
      <div class="school-top">
        <div>
          <h3 class="serif">${escapeHtml(s.name)}</h3>
          <div class="meta">
            <span class="tag">${escapeHtml(s.side)}</span>
            <span class="tag ${tag}">${escapeHtml(s.kind)}</span>
            ${s.cekmekoy ? '<span class="tag rust">Çekmeköy</span>' : ''}
            ${s.district ? `<span class="tag mute">${escapeHtml(s.district)}</span>` : ''}
            ${s.custom ? '<span class="tag mute">Sizin eklediğiniz</span>' : ''}
          </div>
        </div>
        <button type="button" class="fav${st.favorite ? ' on' : ''}" data-id="${escapeHtml(s.id)}" title="${st.favorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}" aria-pressed="${st.favorite}">${star}</button>
      </div>
      <div class="refs">
        <div><b>2027 duyurusu (örnek yıl):</b> ${escapeHtml(s.date2027)}</div>
        <div><b>${escapeHtml(getActiveStudent().name)} için (${getActiveStudent().targetExamYear || 'hedef yıl girilmedi'}):</b> ${escapeHtml(s.selim)}</div>
        <div>${escapeHtml(s.note || '')}</div>
        ${s.url ? `<div><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">Resmi sayfa</a>${s.applyUrl ? ` · <a href="${escapeHtml(s.applyUrl)}" target="_blank" rel="noopener">Başvuru</a>` : ''}${s.source ? ` · <a href="${escapeHtml(s.source)}" target="_blank" rel="noopener">Haber kaynağı</a>` : ''}</div>` : ''}
      </div>
      <div class="tools">
        <select class="status" data-id="${escapeHtml(s.id)}" aria-label="Başvuru durumu">${opts}</select>
        <textarea class="note" data-id="${escapeHtml(s.id)}" placeholder="Kişisel not…">${escapeHtml(st.note)}</textarea>
      </div>
    </article>`;
  }

  paint();
}
