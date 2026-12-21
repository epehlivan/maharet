import { brand } from './brand.js';
import { CHANGE_EVENT, getActiveStudent } from './store.js';
import { renderStudioLobby, renderPlay } from './studyo.js';
import { renderBilsemArea, bilsemShell, stopBilsemTimers } from './bilsem-alan.js';
import { GAMES } from './games.js';
import { renderRadar } from './radar.js';
import { renderPanel } from './panel.js';
import { renderOgrenme } from './ogrenme.js';
import { renderProfileSwitcher } from './profiles.js';
import { initTheme } from './theme.js';

async function loadJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(path + ' yüklenemedi');
  return res.json();
}

function applyBrand() {
  document.title = `${brand.name} — ${brand.kicker}`;
  document.querySelectorAll('[data-brand="name"]').forEach((n) => { n.textContent = brand.name; });
  document.querySelectorAll('[data-brand="kicker"]').forEach((n) => { n.textContent = brand.kicker; });
  document.querySelectorAll('[data-brand="tagline"]').forEach((n) => { n.textContent = brand.tagline; });
  document.querySelectorAll('[data-brand="short"]').forEach((n) => { n.textContent = brand.shortName; });
}

function parseHash() {
  const raw = (location.hash || '#/ogrenme').replace(/^#\/?/, '');
  const [tab, game, diff] = raw.split('/');
  if (tab === 'radar') return { tab: 'radar' };
  if (tab === 'panel') return { tab: 'panel' };
  if (tab === 'studyo' && game === 'gecmis') return { tab: 'studyo', sub: 'gecmis', type: null, denemeId: diff || null, filtre: raw.split('/')[3] || null };
  if (tab === 'studyo' && ['konu', 'deneme', 'gecmis', 'gunluk', 'kaynaklar', 'oyunlar'].includes(game)) return { tab: 'studyo', sub: game, type: diff || null };
  if (tab === 'studyo' && game && GAMES.some((g) => g.id === game)) return { tab: 'studyo', game, diff: diff || 'kolay' };
  if (tab === 'studyo') return { tab: 'studyo', sub: 'genel' };
  return { tab: 'ogrenme' };
}

function setHash(route) {
  let h = '#/' + route.tab;
  if (route.game) h += '/' + route.game + (route.diff ? '/' + route.diff : '');
  else if (route.sub && route.sub !== 'genel') h += '/' + route.sub + (route.type ? '/' + route.type : '');
  if (location.hash !== h) history.replaceState(null, '', h);
}

export async function boot() {
  initTheme();
  applyBrand();
  const [schoolsRaw, bilsem] = await Promise.all([
    loadJSON('data/schools.json'),
    loadJSON('data/bilsem.json'),
  ]);
  const schoolsPack = Array.isArray(schoolsRaw)
    ? { schools: schoolsRaw, home: null }
    : schoolsRaw;
  const schools = schoolsPack.schools;
  const home = schoolsPack.home || null;

  const views = {
    ogrenme: document.getElementById('view-ogrenme'),
    studyo: document.getElementById('view-studyo'),
    radar: document.getElementById('view-radar'),
    panel: document.getElementById('view-panel'),
  };
  let playHandle = null;

  function paintProfile() {
    renderProfileSwitcher(document.getElementById('profile-slot'));
  }

  function showTab(id) {
    for (const [k, el] of Object.entries(views)) {
      el.hidden = k !== id;
    }
    document.querySelectorAll('.tab').forEach((t) => {
      const on = t.dataset.tab === id;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelector('.page')?.classList.toggle('wide', id === 'ogrenme');
    document.querySelector('.site-head')?.classList.toggle('wide', id === 'ogrenme');
  }

  function openLobby() {
    if (playHandle) { playHandle.finish(); playHandle = null; }
    const body = bilsemShell(views.studyo, 'oyunlar', bilsem);
    renderStudioLobby(body, {
      onPlay: (game, diff) => openPlay(game, diff),
    });
  }

  function openPlay(game, diff) {
    stopBilsemTimers();
    setHash({ tab: 'studyo', game, diff });
    playHandle = renderPlay(views.studyo, {
      gameId: game,
      difficulty: diff,
      onBack: () => {
        setHash({ tab: 'studyo', sub: 'oyunlar' });
        openLobby();
      },
    });
  }

  function openArea(sub, type, r = {}) {
    if (playHandle) { playHandle.finish(); playHandle = null; }
    if (sub === 'oyunlar') { openLobby(); return; }
    renderBilsemArea(views.studyo, { sub, type, bilsemCal: bilsem, denemeId: r.denemeId || null, filtre: r.filtre || null });
  }

  function route() {
    const r = parseHash();
    showTab(r.tab);
    if (r.tab !== 'studyo') stopBilsemTimers();
    if (r.tab === 'ogrenme') {
      if (playHandle) { playHandle.finish(); playHandle = null; }
      renderOgrenme(views.ogrenme);
    } else if (r.tab === 'studyo') {
      if (r.game) openPlay(r.game, r.diff);
      else openArea(r.sub || 'genel', r.type, r);
    } else if (r.tab === 'radar') {
      if (playHandle) { playHandle.finish(); playHandle = null; }
      renderRadar(views.radar, { schools, bilsem, home });
    } else if (r.tab === 'panel') {
      if (playHandle) { playHandle.finish(); playHandle = null; }
      renderPanel(views.panel, { schools, bilsem, home, onChange: () => {} });
    }
  }

  document.querySelectorAll('.tab').forEach((t) => {
    t.addEventListener('click', () => {
      const id = t.dataset.tab;
      if (id !== 'studyo' && playHandle) {
        playHandle.finish();
        playHandle = null;
      }
      setHash({ tab: id });
      route();
    });
  });
  window.addEventListener('hashchange', route);
  let lastStudentId = getActiveStudent().id;
  window.addEventListener(CHANGE_EVENT, () => {
    paintProfile();
    const id = getActiveStudent().id;
    const r = parseHash();
    if (id !== lastStudentId) {
      lastStudentId = id;
      route();
      return;
    }
    if (r.tab === 'ogrenme') return;
    if (r.tab === 'studyo') return; // çalışma alanı kendi ekranını yönetir (deneme sırasında yeniden çizilmez)
    route();
  });
  paintProfile();
  route();
}

boot().catch((err) => {
  console.error(err);
  const main = document.querySelector('main');
  if (main) {
    main.innerHTML = `<div class="banner urgent"><p class="kicker">Bir şey ters gitti</p><h2>Sayfa yüklenemedi</h2><p>${String(err.message || err)}</p></div>`;
  }
});
