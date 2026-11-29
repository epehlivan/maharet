import {
  getStudents, getActiveStudent, setActiveStudent, addStudent,
  studentPlace, defaultExamYear, clampGrade,
} from './store.js';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function labelOf(s) {
  const place = studentPlace(s);
  const bits = [`${s.grade}. sınıf`];
  if (place) bits.push(place);
  return `${s.name} · ${bits.join(' · ')}`;
}

export function renderProfileSwitcher(root) {
  const student = getActiveStudent();
  const all = getStudents();
  root.innerHTML = `
    <div class="prof">
      <button type="button" class="prof-btn" id="prof-btn" aria-haspopup="listbox" aria-expanded="false">
        <span class="prof-mark" aria-hidden="true">${escapeHtml((student.name || '?').slice(0, 1))}</span>
        <span class="prof-txt">
          <strong>${escapeHtml(student.name)}</strong>
          <small>${escapeHtml(student.grade + '. sınıf' + (studentPlace(student) ? ' · ' + studentPlace(student) : ''))}</small>
        </span>
        <span class="prof-chev" aria-hidden="true">▾</span>
      </button>
      <div class="prof-menu" id="prof-menu" hidden role="listbox" aria-label="Öğrenci profilleri"></div>
    </div>
  `;
  const btn = root.querySelector('#prof-btn');
  const menu = root.querySelector('#prof-menu');

  function close() {
    menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  }
  function open() {
    menu.innerHTML = all.map((s) => `
      <button type="button" class="prof-item${s.id === student.id ? ' on' : ''}" data-id="${escapeHtml(s.id)}" role="option" aria-selected="${s.id === student.id}">
        <span class="prof-mark sm">${escapeHtml((s.name || '?').slice(0, 1))}</span>
        <span>${escapeHtml(labelOf(s))}${s.pilot ? ' <em class="tiny">pilot</em>' : ''}</span>
      </button>`).join('') + `
      <button type="button" class="prof-item add" id="prof-add">+ Yeni öğrenci ekle</button>`;
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    menu.querySelectorAll('[data-id]').forEach((b) => {
      b.onclick = () => { setActiveStudent(b.dataset.id); close(); };
    });
    menu.querySelector('#prof-add').onclick = () => { close(); openAddModal(); };
  }
  btn.onclick = (e) => {
    e.stopPropagation();
    if (menu.hidden) open(); else close();
  };
  if (root._profDocClick) document.removeEventListener('click', root._profDocClick);
  root._profDocClick = (e) => { if (!root.contains(e.target)) close(); };
  document.addEventListener('click', root._profDocClick);
}

export function openAddModal() {
  const wrap = document.createElement('div');
  wrap.className = 'dlg-wrap';
  const year = defaultExamYear(3);
  wrap.innerHTML = `<div class="dlg add-dlg" role="dialog" aria-labelledby="add-t">
    <p class="kicker">Yeni profil</p>
    <h2 id="add-t">Öğrenci ekle</h2>
    <p>Her çocuğun ilerlemesi kendi profilinde durur. İstediğiniz zaman üstteki seçiciden geçiş yapabilirsiniz.</p>
    <form class="add-form" id="add-stu">
      <label>Adı<input name="name" required placeholder="Örn. Deniz" autocomplete="off"></label>
      <div class="row">
        <label>Sınıf
          <select name="grade">${[1,2,3,4,5,6,7,8].map((g) => `<option value="${g}" ${g===3?'selected':''}>${g}. sınıf</option>`).join('')}</select>
        </label>
        <label>Hedef sınav yılı
          <input name="year" type="number" min="2026" max="2040" value="${year}">
        </label>
      </div>
      <div class="row">
        <label>İl<input name="city" placeholder="Örn. İstanbul"></label>
        <label>İlçe<input name="district" placeholder="Örn. Çekmeköy"></label>
      </div>
      <label class="inline"><input type="checkbox" name="bilsem"> BİLSEM hazırlığı izlensin</label>
      <div class="row" style="justify-content:center;margin-top:8px">
        <button type="button" class="btn" id="add-cancel">Vazgeç</button>
        <button type="submit" class="btn primary">Profili oluştur</button>
      </div>
    </form>
  </div>`;
  document.body.appendChild(wrap);
  const form = wrap.querySelector('#add-stu');
  const gradeSel = form.querySelector('[name=grade]');
  const yearInp = form.querySelector('[name=year]');
  gradeSel.onchange = () => { yearInp.value = defaultExamYear(clampGrade(gradeSel.value)); };
  wrap.querySelector('#add-cancel').onclick = () => wrap.remove();
  wrap.addEventListener('click', (e) => { if (e.target === wrap) wrap.remove(); });
  form.onsubmit = (e) => {
    e.preventDefault();
    const name = form.querySelector('[name=name]').value.trim();
    if (!name) { form.querySelector('[name=name]').focus(); return; }
    addStudent({
      name,
      grade: gradeSel.value,
      city: form.querySelector('[name=city]').value,
      district: form.querySelector('[name=district]').value,
      bilsem: form.querySelector('[name=bilsem]').checked,
      targetExamYear: yearInp.value,
    });
    wrap.remove();
  };
  form.querySelector('[name=name]').focus();
}
