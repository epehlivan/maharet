
import { brand } from './brand.js';
import { renderStudioLobby, renderPlay } from './studyo.js';
import { renderRadar } from './radar.js';
import { renderPanel } from './panel.js';

const TABS = [
  { id: 'studyo', label: 'BİLSEM Stüdyosu', hash: '#/studyo' },
  { id: 'radar', label: 'Sınav Radarı', hash: '#/radar' },
  { id: 'panel', label: 'Ebeveyn Paneli', hash: '#/panel' },
];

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
  const man = document.querySelector('link[rel=manifest]');
  // brand is applied in HTML/manifest separately; UI uses brand.js
}

function parseHash() {
  const raw = (location.hash || '#/studyo').replace(/^#\/?/, '');
  const [tab, game, diff] = raw.split('/');
  if (tab === 'radar') return { tab: 'radar' };
  if (tab === 'panel') return { tab: 'panel' };
  if (tab === 'studyo' && game) return { tab: 'studyo', game, diff: diff || 'kolay' };
  return { tab: 'studyo' };
}

function setHash(route) {
  let h = '#/' + route.tab;
  if (route.game) h += '/' + route.game + (route.diff ? '/' + route.diff : '');
  if (location.hash !== h) history.replaceState(null, '', h);
}

export async function boot() {
  applyBrand();
  const [schools, bilsem] = await Promise.all([
    loadJSON('data/schools.json'),
    loadJSON('data/bilsem.json'),
  ]);

  const views = {
    studyo: document.getElementById('view-studyo'),
    radar: document.getElementById('view-radar'),
    panel: document.getElementById('view-panel'),
  };
  let playHandle = null;
  let radarReady = false;
  let panelReady = false;

  function showTab(id) {
    for (const [k, el] of Object.entries(views)) {
      el.hidden = k !== id;
    }
    document.querySelectorAll('.tab').forEach((t) => {
      const on = t.dataset.tab === id;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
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
    if (r.tab === 'studyo') {
      if (r.game) openPlay(r.game, r.diff);
      else openLobby();
    } else if (r.tab === 'radar') {
      if (playHandle) { playHandle.finish(); playHandle = null; }
      if (!radarReady) {
        renderRadar(views.radar, { schools, bilsem });
        radarReady = true;
      }
    } else if (r.tab === 'panel') {
      if (playHandle) { playHandle.finish(); playHandle = null; }
      renderPanel(views.panel, {
        schools,
        bilsem,
        onChange: () => {
          radarReady = false;
          if (!location.hash.startsWith('#/panel')) return;
        },
      });
      panelReady = true;
    }
  }

  document.querySelectorAll('.tab').forEach((t) => {
    t.addEventListener('click', () => {
      const id = t.dataset.tab;
      if (id === 'studyo' && playHandle) {
        playHandle.finish();
        playHandle = null;
      }
      setHash({ tab: id });
      route();
    });
  });
  window.addEventListener('hashchange', route);
  route();
}

boot().catch((err) => {
  console.error(err);
  const main = document.querySelector('main');
  if (main) {
    main.innerHTML = `<div class="banner urgent"><p class="kicker">Bir şey ters gitti</p><h2>Sayfa yüklenemedi</h2><p>${String(err.message || err)}</p></div>`;
  }
});
