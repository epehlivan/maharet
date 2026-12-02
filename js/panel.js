
import {
  stats, loadSample, resetAll, formatDate, formatRange,
  daysUntil, getSessions, getActiveStudent, allTopicCompletion,
} from './store.js';
import { subjectsForGrade, allTopicIds } from './curriculum.js';
import { GAMES } from './games.js';
import { bilsemPanelHTML, bilsemWeakText } from './bilsem-alan.js';

const AREA_BAR = { matris: '', hafiza: 'slate', dikkat: 'ochre', mantik: 'sage' };

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function recommend(s) {
  const name = (s.student && s.student.name) || getActiveStudent().name;
  const entries = Object.entries(s.byArea);
  const played = entries.filter(([, a]) => a.total > 0);
  if (s.sessions.length === 0) {
    return `${name} henüz stüdyoda bir seans tamamlamadı. Bugün dört alandan biriyle, örneğin Görsel Matris ile, sakin 10 dakikalık bir başlangıç yeterli. Günlük hedef ${s.goal} dakika.`;
  }
  if (s.todayMin < s.goal && s.streak === 0) {
    return `Seri durmuş görünüyor. ${name} için bugün kısa bir seans — beş-on dakika bile — ritmi geri getirir. Zorlamadan, sevdiği bir oyunla başlayın.`;
  }
  if (played.length) {
    played.sort((a, b) => a[1].accuracy - b[1].accuracy || a[1].total - b[1].total);
    const [id, area] = played[0];
    const game = GAMES.find((g) => g.id === id);
    if (area.accuracy < 70 && area.total >= 4) {
      return `${name} bu dönemde en çok ${game.title} (${game.area.toLocaleLowerCase('tr')}) alanında zorlanıyor; doğruluk yüzde ${area.accuracy}. Bundan sonraki birkaç günde bu oyunu kolay veya orta seviyede, kısa turlarla tekrarlamak iyi olur. Yanlışlar normal: önemli olan sakin tekrar.`;
    }
    if (s.todayMin < s.goal) {
      const left = Math.max(1, Math.round((s.goal - s.todayMin) * 10) / 10);
      return `Bugün ${Math.round(s.todayMin)} dakika çalışıldı, hedefe ${left} dakika kaldı. ${game.title} ile kısa bir tur hem hedefi tamamlar hem de ${game.area.toLocaleLowerCase('tr')} alanını taze tutar.`;
    }
  }
  if (s.streak >= 3 && s.accuracy >= 75) {
    return `Güzel bir ritim var: ${s.streak} günlük seri ve genel doğruluk yüzde ${s.accuracy}. Temponun bozulmaması için süreyi uzatmak zorunda değilsiniz; kısa, düzenli seanslar yeterli.`;
  }
  return `Çalışma dengeli görünüyor. ${name} dört alanı da zaman zaman görsün; bir günde tek oyuna kilitlenmek yerine kısa turlarla dolaşmak BİLSEM hazırlığı için daha uygun.`;
}

function upcoming(bilsem, schools) {
  const items = [];
  for (const st of bilsem.stages) {
    const d = daysUntil(st.end, st.start);
    if (d.past) continue;
    items.push({
      name: 'BİLSEM · ' + st.title,
      when: formatRange(st.start, st.end),
      sort: d.ongoing ? -1 : d.toStart,
    });
  }
  // Do not invent 2028 dates. Concrete 2027 school dates are shown as "örnek yıl / 4. sınıf".
  const dated = [
    { id: 'doga', label: 'Doğa Koleji bursluluk (örnek yıl, 4. sınıf)', when: '9–10 Ocak 2027' },
    { id: 'bahcesehir', label: 'Bahçeşehir Koleji bursluluk (duyuru teyidi, 4. sınıf)', when: '9 Ocak 2027' },
    { id: 'bilgi', label: 'Bilgi Koleji Ataşehir kabul/bursluluk (4. sınıf)', when: '9 veya 10 Ocak 2027' },
    { id: 'eyuboglu', label: 'Eyüboğlu tanıma (4. sınıftan 5. sınıfa)', when: '9 Ocak ve 13 Şubat 2027' },
    { id: 'terakki', label: 'Terakki ÖKS (4. sınıf dönemi)', when: '14 Şubat 2027' },
    { id: 'koc', label: 'Koç Okulu 5. sınıf kabul (şu an 4. sınıf için)', when: '27 Haziran 2027' },
  ];
  for (const x of dated) {
    items.push({
      name: x.label + ' — bu, şu an 4. sınıfta olanlar için örnek yıldır',
      when: x.when,
      sort: 800,
    });
  }
  items.sort((a, b) => a.sort - b.sort);
  return items.slice(0, 8);
}

export function renderPanel(root, { schools, bilsem, onChange }) {
  function paint() {
    const s = stats();
    const stu = s.student || getActiveStudent();
    const stuLine = `${stu.name} · ${stu.grade}. sınıf` + (stu.district || stu.city ? ` · ${[stu.district, stu.city].filter(Boolean).join(', ')}` : '');
    const mebBars = subjectsForGrade(stu.grade).map((sub) => {
      const ids = allTopicIds(stu.grade, sub.id);
      const done = ids.filter((k) => allTopicCompletion().keys.includes(k)).length;
      const pct = ids.length ? Math.round((done / ids.length) * 100) : 0;
      return `<div class="area">
        <div class="n">${escapeHtml(sub.name)}</div>
        <div class="bar"><span style="width:${pct}%"></span></div>
        <div class="pct">${ids.length ? done + '/' + ids.length : '—'}</div>
      </div>`;
    }).join('') || '<p class="tiny">Bu sınıf için ders listesi yok.</p>';
    const gameTitle = (id) => (GAMES.find((g) => g.id === id) || { title: id }).title;
    const recent = getSessions().slice().reverse().slice(0, 8);
    const dl = upcoming(bilsem, schools);
    root.innerHTML = `
      <div class="metrics">
        <div class="card metric">
          <div class="val">${Math.round(s.todayMin)}<small> / ${s.goal}</small></div>
          <div class="lbl">Bugünkü çalışma (dk)</div>
        </div>
        <div class="card metric">
          <div class="val">${s.streak}</div>
          <div class="lbl">Aktif seri (gün)</div>
        </div>
        <div class="card metric">
          <div class="val">${s.tasks}</div>
          <div class="lbl">Toplam çözülen görev</div>
        </div>
        <div class="card metric">
          <div class="val">${s.accuracy}<small>%</small></div>
          <div class="lbl">Genel doğruluk</div>
        </div>
      </div>

      <p class="sec"><span>Öğrenme süreci · MEB konu tamamlama</span></p>
      <div class="card meb-mini">
        <p class="tiny">${escapeHtml(stuLine)}</p>
        <div class="areas" style="margin-top:10px">
          ${mebBars}
        </div>
        <p class="tiny">Toplam tamamlanan konu: <b>${s.topicsDone || 0}</b></p>
      </div>

      <p class="sec"><span>BİLSEM Çalışma Alanı · soru tipleri ve denemeler</span></p>
      ${bilsemPanelHTML()}

      <p class="sec"><span>BİLSEM oyunları</span></p>
      <div class="card">
        <div class="areas">
          ${GAMES.map((g) => {
            const a = s.byArea[g.id];
            return `<div class="area">
              <div class="n">${escapeHtml(g.title)}</div>
              <div class="bar ${AREA_BAR[g.id]}"><span style="width:${a.accuracy}%"></span></div>
              <div class="pct">${a.total ? a.accuracy + '%' : '—'}</div>
            </div>
            <p class="tiny" style="margin:-4px 0 8px">${a.total ? `${a.correct} / ${a.total} doğru · ${a.sessions} seans` : 'Henüz seans yok'}</p>`;
          }).join('')}
        </div>
      </div>

      <p class="sec"><span>Odak önerisi</span></p>
      <div class="card rec">
        <p>${escapeHtml(recommend(s))}</p>
        ${bilsemWeakText() ? `<p>${escapeHtml(`BİLSEM çalışma alanında şu an en çok zorlanılan tipler: ${bilsemWeakText()}. Bu tiplerde konu çalışması (strateji + çözümlü örnek) yapıp ardından günlük seti çözmek iyi bir sıra olur.`)}</p>` : ''}
      </div>

      <div class="studio-top" style="margin-top:22px">
        <div>
          <p class="sec left"><span>Son seanslar</span></p>
          <div class="card">
            ${recent.length ? `<ul class="log">${recent.map((x) => {
              const when = formatDate((x.endedAt || x.startedAt).slice(0, 10));
              const mins = Math.max(1, Math.round((x.durationSec || 0) / 60));
              return `<li>
                <div>
                  <div class="nm">${escapeHtml(gameTitle(x.game))}</div>
                  <div class="dt">${escapeHtml(when)} · ${escapeHtml(x.difficulty)} · ${mins} dk</div>
                </div>
                <div><b>${x.correct}/${x.total}</b></div>
              </li>`;
            }).join('')}</ul>` : `<p class="empty">Henüz seans yok.</p>`}
          </div>
        </div>
        <div>
          <p class="sec left"><span>Yaklaşan tarihler</span></p>
          <div class="card">
            <div class="deadlines">
              ${dl.map((d) => `<div class="dl"><div class="nm">${escapeHtml(d.name)}</div><div class="when">${escapeHtml(d.when)}</div></div>`).join('')}
            </div>
            <p class="tiny" style="margin-top:12px">Okul tarihleri 2027 örnek yılına aittir ve şu an 4. sınıfta olanlar içindir. ${escapeHtml(stu.name)} için hedef dönem ${stu.targetExamYear || 'henüz girilmedi'}.</p>
          </div>
        </div>
      </div>

      <div class="panel-actions">
        <button type="button" class="btn" id="sample">Örnek veri yükle</button>
        <button type="button" class="btn danger" id="reset">Verileri sıfırla</button>
      </div>
      <p class="tiny">Örnek veri ve sıfırlama yalnızca seçili öğrenci profilini etkiler. Kayıtlar bu tarayıcının yerel deposunda durur; bir sunucuya gönderilmez.</p>
    `;
    root.querySelector('#sample').onclick = () => {
      loadSample();
      paint();
      if (onChange) onChange();
    };
    root.querySelector('#reset').onclick = () => {
      const wrap = document.createElement('div');
      wrap.className = 'dlg-wrap';
      wrap.innerHTML = `<div class="dlg" role="dialog" aria-labelledby="dlg-t">
        <p class="kicker">Dikkat</p>
        <h2 id="dlg-t">Bu öğrencinin verileri silinsin mi?</h2>
        <p>Seçili öğrencinin seansları, konu ilerleme kayıtları, rozetleri, favori okulları, notları ve BİLSEM kontrol listesi bu tarayıcıdan kalkar. Diğer öğrenci profilleri durur. Bu işlem geri alınamaz.</p>
        <div class="row">
          <button type="button" class="btn" id="no">Vazgeç</button>
          <button type="button" class="btn primary" id="yes">Verileri sıfırla</button>
        </div>
      </div>`;
      document.body.appendChild(wrap);
      wrap.querySelector('#no').onclick = () => wrap.remove();
      wrap.querySelector('#yes').onclick = () => {
        resetAll();
        wrap.remove();
        paint();
        if (onChange) onChange();
      };
      wrap.addEventListener('click', (e) => { if (e.target === wrap) wrap.remove(); });
    };
  }
  paint();
}
