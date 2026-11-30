const KEY = 'maharet:theme';
const LEGACY_KEYS = ['rakim:theme'];
export const THEMES = [
  ['aydinlik', 'Aydınlık'],
  ['sepya', 'Kâğıt'],
  ['gece', 'Gece'],
];

function readTheme() {
  try {
    let raw = localStorage.getItem(KEY);
    if (raw !== 'aydinlik' && raw !== 'sepya' && raw !== 'gece') {
      for (const k of LEGACY_KEYS) {
        const legacy = localStorage.getItem(k);
        if (legacy === 'aydinlik' || legacy === 'sepya' || legacy === 'gece') {
          raw = legacy;
          try {
            localStorage.setItem(KEY, raw);
            localStorage.removeItem(k);
          } catch {}
          break;
        }
      }
    }
    if (raw === 'aydinlik' || raw === 'sepya' || raw === 'gece') return raw;
  } catch {
    /* ignore */
  }
  return 'aydinlik';
}

function syncThemeColor() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (bg) meta.content = bg;
}

export function getTheme() {
  return document.documentElement.dataset.theme || readTheme();
}

export function setTheme(id) {
  const theme = id === 'sepya' || id === 'gece' ? id : 'aydinlik';
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* ignore */
  }
  syncThemeColor();
  document.querySelectorAll('[data-theme-id]').forEach((b) => {
    const on = b.dataset.themeId === theme;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
  });
}

export function initTheme() {
  setTheme(readTheme());
  const root = document.getElementById('theme-switch');
  if (!root) return;
  root.querySelectorAll('[data-theme-id]').forEach((b) => {
    b.addEventListener('click', () => setTheme(b.dataset.themeId));
  });
}
