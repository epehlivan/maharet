
import { brand } from './brand.js';

const PREFIX = 'selim-studyo:';
const KEYS = {
  sessions: PREFIX + 'sessions',
  streak: PREFIX + 'streak',
  daily: PREFIX + 'daily',
  badges: PREFIX + 'badges',
  schools: PREFIX + 'schools',
  customSchools: PREFIX + 'custom-schools',
  checklist: PREFIX + 'bilsem-checklist',
  filters: PREFIX + 'radar-filters',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function todayISO(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
export const GUNLER = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];

export function formatDate(iso, { weekday = false } = {}) {
  if (!iso) return '';
  const d = parseISO(iso);
  const part = `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()}`;
  return weekday ? `${GUNLER[d.getDay()]}, ${part}` : part;
}

export function formatRange(start, end) {
  if (!start) return '';
  if (!end || start === end) return formatDate(start);
  const a = parseISO(start);
  const b = parseISO(end);
  if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) {
    return `${a.getDate()}–${b.getDate()} ${AYLAR[b.getMonth()]} ${b.getFullYear()}`;
  }
  if (a.getFullYear() === b.getFullYear()) {
    return `${a.getDate()} ${AYLAR[a.getMonth()]}–${b.getDate()} ${AYLAR[b.getMonth()]} ${b.getFullYear()}`;
  }
  return `${formatDate(start)}–${formatDate(end)}`;
}

export function daysUntil(isoEnd, isoStart) {
  const today = parseISO(todayISO());
  const end = parseISO(isoEnd);
  const start = isoStart ? parseISO(isoStart) : end;
  const toStart = Math.round((start - today) / 86400000);
  const toEnd = Math.round((end - today) / 86400000);
  return { toStart, toEnd, ongoing: toStart <= 0 && toEnd >= 0, past: toEnd < 0 };
}

export function getSessions() {
  return read(KEYS.sessions, []);
}

export function addSession(session) {
  const sessions = getSessions();
  sessions.push(session);
  write(KEYS.sessions, sessions);
  addDailyMinutes(session.durationSec);
  updateStreak(session.endedAt || session.startedAt);
  const unlocked = unlockBadges();
  return { sessions, unlocked };
}

export function getDaily(date = todayISO()) {
  const daily = read(KEYS.daily, {});
  return daily[date] || { date, minutes: 0 };
}

export function addDailyMinutes(durationSec, date = todayISO()) {
  const daily = read(KEYS.daily, {});
  const cur = daily[date] || { date, minutes: 0 };
  cur.minutes = Math.round((cur.minutes + durationSec / 60) * 10) / 10;
  daily[date] = cur;
  write(KEYS.daily, daily);
  return cur;
}

export function getStreak() {
  return read(KEYS.streak, { lastDate: null, days: 0 });
}

export function updateStreak(ts) {
  const day = todayISO(new Date(ts || Date.now()));
  const streak = getStreak();
  if (streak.lastDate === day) return streak;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = todayISO(y);
  if (streak.lastDate === yesterday) streak.days += 1;
  else streak.days = 1;
  streak.lastDate = day;
  write(KEYS.streak, streak);
  return streak;
}

export function liveStreak() {
  const s = getStreak();
  if (!s.lastDate) return 0;
  const today = todayISO();
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = todayISO(y);
  if (s.lastDate === today || s.lastDate === yesterday) return s.days;
  return 0;
}

export const BADGES = [
  { id: 'ilk-adim', name: 'İlk Adım', mark: 'I', desc: 'İlk görevi tamamladı.' },
  { id: 'ilik-gun', name: 'Ilık Gün', mark: '20', desc: 'Günlük 20 dakika hedefine ulaştı.' },
  { id: 'uc-gun', name: 'Üç Günlük Seri', mark: 'III', desc: 'Üç gün üst üste çalıştı.' },
  { id: 'yedi-gun', name: 'Haftalık Seri', mark: 'VII', desc: 'Yedi gün üst üste çalıştı.' },
  { id: 'matris-usta', name: 'Matris Ustası', mark: 'M', desc: 'Görsel matriste 10 doğru cevap.' },
  { id: 'keskin-goz', name: 'Keskin Göz', mark: 'G', desc: 'Fark bulmada 10 doğru cevap.' },
  { id: 'celik-hafiza', name: 'Çelik Hafıza', mark: 'H', desc: '6 adımlık bir diziyi hatırladı.' },
  { id: 'mantik-anahtar', name: 'Mantık Anahtarı', mark: 'A', desc: 'Mantık ve şifrede 10 doğru cevap.' },
  { id: 'dort-alan', name: 'Dört Alan', mark: '◆', desc: 'Dört oyunu da denedi.' },
  { id: 'yirmilik', name: 'Yirmilik', mark: '20', desc: 'Toplam 20 görev tamamladı.' },
];

export function getBadges() {
  return read(KEYS.badges, {});
}

function countCorrect(game) {
  return getSessions().filter((s) => s.game === game).reduce((n, s) => n + (s.correct || 0), 0);
}

export function unlockBadges() {
  const have = getBadges();
  const sessions = getSessions();
  const unlocked = [];
  const tests = {
    'ilk-adim': () => sessions.length >= 1,
    'ilik-gun': () => Object.values(read(KEYS.daily, {})).some((d) => d.minutes >= brand.dailyGoalMin),
    'uc-gun': () => liveStreak() >= 3 || getStreak().days >= 3,
    'yedi-gun': () => liveStreak() >= 7 || getStreak().days >= 7,
    'matris-usta': () => countCorrect('matris') >= 10,
    'keskin-goz': () => countCorrect('dikkat') >= 10,
    'celik-hafiza': () => sessions.some((s) => s.game === 'hafiza' && (s.maxSequence || 0) >= 6),
    'mantik-anahtar': () => countCorrect('mantik') >= 10,
    'dort-alan': () => new Set(sessions.map((s) => s.game)).size >= 4,
    'yirmilik': () => sessions.reduce((n, s) => n + (s.total || 0), 0) >= 20,
  };
  const now = new Date().toISOString();
  for (const b of BADGES) {
    if (!have[b.id] && tests[b.id] && tests[b.id]()) {
      have[b.id] = now;
      unlocked.push(b);
    }
  }
  write(KEYS.badges, have);
  return unlocked;
}

export function getSchoolState(id) {
  return read(KEYS.schools, {})[id] || { favorite: false, status: 'izleniyor', note: '' };
}

export function setSchoolState(id, patch) {
  const all = read(KEYS.schools, {});
  all[id] = { ...getSchoolState(id), ...patch };
  write(KEYS.schools, all);
  return all[id];
}

export function getAllSchoolState() {
  return read(KEYS.schools, {});
}

export function getCustomSchools() {
  return read(KEYS.customSchools, []);
}

export function addCustomSchool(school) {
  const list = getCustomSchools();
  list.push(school);
  write(KEYS.customSchools, list);
  return list;
}

export function getChecklist() {
  return read(KEYS.checklist, {});
}

export function setChecklistItem(id, patch) {
  const all = getChecklist();
  all[id] = { done: false, note: '', ...(all[id] || {}), ...patch };
  write(KEYS.checklist, all);
  return all[id];
}

export function stats() {
  const sessions = getSessions();
  const today = getDaily();
  const byArea = { matris: zero(), hafiza: zero(), dikkat: zero(), mantik: zero() };
  let correct = 0, total = 0;
  for (const s of sessions) {
    const a = byArea[s.game];
    if (a) {
      a.correct += s.correct || 0;
      a.total += s.total || 0;
      a.minutes += (s.durationSec || 0) / 60;
      a.sessions += 1;
    }
    correct += s.correct || 0;
    total += s.total || 0;
  }
  for (const a of Object.values(byArea)) {
    a.accuracy = a.total ? Math.round((a.correct / a.total) * 100) : 0;
    a.minutes = Math.round(a.minutes * 10) / 10;
  }
  return {
    todayMin: Math.round(today.minutes * 10) / 10,
    goal: brand.dailyGoalMin,
    streak: liveStreak(),
    tasks: total,
    accuracy: total ? Math.round((correct / total) * 100) : 0,
    byArea,
    sessions,
  };
}

function zero() {
  return { correct: 0, total: 0, minutes: 0, sessions: 0, accuracy: 0 };
}

export function resetAll() {
  for (const k of Object.values(KEYS)) localStorage.removeItem(k);
}

export function loadSample() {
  resetAll();
  const now = new Date();
  const isoOf = (offsetDay, hour, min) => {
    const d = new Date(now);
    d.setDate(d.getDate() - offsetDay);
    d.setHours(hour, min, 0, 0);
    return d;
  };
  const sample = [
    { day: 5, hour: 8, min: 10, game: 'matris', diff: 'kolay', correct: 3, total: 4, dur: 7 * 60, maxSequence: 0 },
    { day: 5, hour: 8, min: 20, game: 'dikkat', diff: 'kolay', correct: 5, total: 6, dur: 6 * 60, maxSequence: 0 },
    { day: 4, hour: 8, min: 5, game: 'hafiza', diff: 'kolay', correct: 4, total: 5, dur: 8 * 60, maxSequence: 5 },
    { day: 4, hour: 8, min: 18, game: 'mantik', diff: 'kolay', correct: 3, total: 4, dur: 6 * 60, maxSequence: 0 },
    { day: 3, hour: 7, min: 50, game: 'matris', diff: 'orta', correct: 2, total: 4, dur: 9 * 60, maxSequence: 0 },
    { day: 3, hour: 8, min: 5, game: 'dikkat', diff: 'orta', correct: 4, total: 6, dur: 8 * 60, maxSequence: 0 },
    { day: 2, hour: 8, min: 0, game: 'hafiza', diff: 'orta', correct: 3, total: 5, dur: 10 * 60, maxSequence: 6 },
    { day: 2, hour: 8, min: 15, game: 'mantik', diff: 'orta', correct: 4, total: 5, dur: 7 * 60, maxSequence: 0 },
    { day: 1, hour: 8, min: 10, game: 'matris', diff: 'orta', correct: 3, total: 5, dur: 8 * 60, maxSequence: 0 },
    { day: 1, hour: 8, min: 22, game: 'dikkat', diff: 'zor', correct: 3, total: 6, dur: 9 * 60, maxSequence: 0 },
    { day: 0, hour: 8, min: 0, game: 'hafiza', diff: 'kolay', correct: 3, total: 3, dur: 6 * 60, maxSequence: 4 },
    { day: 0, hour: 8, min: 12, game: 'mantik', diff: 'kolay', correct: 2, total: 3, dur: 5 * 60, maxSequence: 0 },
  ];
  const sessions = [];
  const daily = {};
  for (const s of sample) {
    const start = isoOf(s.day, s.hour, s.min);
    const end = new Date(start.getTime() + s.dur * 1000);
    sessions.push({
      id: 'sample-' + sessions.length,
      game: s.game,
      difficulty: s.diff,
      startedAt: start.toISOString(),
      endedAt: end.toISOString(),
      durationSec: s.dur,
      correct: s.correct,
      total: s.total,
      maxSequence: s.maxSequence,
      sample: true,
    });
    const day = todayISO(start);
    daily[day] = daily[day] || { date: day, minutes: 0 };
    daily[day].minutes = Math.round((daily[day].minutes + s.dur / 60) * 10) / 10;
  }
  write(KEYS.sessions, sessions);
  write(KEYS.daily, daily);
  write(KEYS.streak, { lastDate: todayISO(), days: 6 });
  setSchoolState('sev', { favorite: true, status: 'izleniyor', note: 'Çekmeköy ortaokul yerleşkesi yakın; 2028 duyurusunu izle.' });
  setSchoolState('doga', { favorite: true, status: 'izleniyor', note: 'Çekmeköy kampüsü var. 2027 tarihi örnek yıl — Selim için 2028.' });
  setSchoolState('terakki', { favorite: true, status: 'izleniyor', note: 'Tepeören kampüsü mesafe olarak bakılacak.' });
  setSchoolState('koc', { favorite: false, status: 'izleniyor', note: '' });
  setChecklistItem('ogretmen', { done: false, note: 'Sınıf öğretmeniyle bu hafta konuşulacak.' });
  unlockBadges();
}

export const STATUS_LABELS = {
  izleniyor: 'İzleniyor',
  basvuruldu: 'Başvuruldu',
  sinava: 'Sınava Girildi',
  sonuclandi: 'Sonuçlandı',
};
