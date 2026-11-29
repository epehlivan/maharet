import { brand } from './brand.js';
import { CHANGE_EVENT, getActiveStudent } from './store.js';
import { renderStudioLobby, renderPlay } from './studyo.js';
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
  if (tab === 'studyo' && game) return { tab: 'studyo', game, diff: diff || 'kolay' };
  if (tab === 'studyo') return { tab: 'studyo' };
  return { tab: 'ogrenme' };
}

function setHash(route) {
  let h = '#/' + route.tab;
  if (route.game) h += '/' + route.game + (route.diff ? '/' + route.diff : '');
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
    renderStudioLobby(views.studyo, {
      onPlay: (game, diff) => openPlay(game, diff),
    });
  }

  function openPlay(game, diff) {
    setHash({ tab: 'studyo', game, diff });
    playHandle = renderPlay(views.studyo, {
      gameId: game,
      difficulty: diff,
      onBack: () => {
        setHash({ tab: 'studyo' });
        openLobby();
      },
    });
  }

  function route() {
    const r = parseHash();
    showTab(r.tab);
    if (r.tab === 'ogrenme') {
      if (playHandle) { playHandle.finish(); playHandle = null; }
      renderOgrenme(views.ogrenme);
    } else if (r.tab === 'studyo') {
      if (r.game) openPlay(r.game, r.diff);
      else openLobby();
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
    if (r.tab === 'studyo' && r.game) return;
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
