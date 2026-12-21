import { brand } from './brand.js';

const DB_KEY = 'maharet:db';
const LEGACY_DB_KEYS = ['rakim:db'];
const LEGACY = 'selim-studyo:';
export const CHANGE_EVENT = 'maharet:change';

const PILOT = {
  id: 'stu-selim',
  name: 'Selim',
  grade: 3,
  city: 'İstanbul',
  district: 'Çekmeköy',
  bilsem: true,
  targetExamYear: 2028,
  createdAt: '2026-11-29T00:00:00.000Z',
  pilot: true,
};

function emptyStudentSlice() {
  return {
    sessions: [],
    daily: {},
    streak: { lastDate: null, days: 0 },
    badges: {},
    topics: {},
    customTopics: [],
    radar: { schools: {}, customSchools: [], checklist: {} },
    bilsem: emptyBilsem(),
  };
}

function emptyBilsem() {
  return { attempts: [], denemeler: [], levels: {} };
}

function emptyDb() {
  return {
    version: 2,
    activeStudentId: PILOT.id,
    students: [structuredClone(PILOT)],
    sessionsByStudent: {},
    dailyByStudent: {},
    streakByStudent: {},
    badgesByStudent: {},
    topicsByStudent: {},
    customTopicsByStudent: {},
    radarByStudent: {},
    bilsemByStudent: {},
  };
}

function readRaw(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function ensureSlice(db, id) {
  if (!db.sessionsByStudent[id]) db.sessionsByStudent[id] = [];
  if (!db.dailyByStudent[id]) db.dailyByStudent[id] = {};
  if (!db.streakByStudent[id]) db.streakByStudent[id] = { lastDate: null, days: 0 };
  if (!db.badgesByStudent[id]) db.badgesByStudent[id] = {};
  if (!db.topicsByStudent[id]) db.topicsByStudent[id] = {};
  if (!db.customTopicsByStudent[id]) db.customTopicsByStudent[id] = [];
  if (!db.radarByStudent[id]) db.radarByStudent[id] = { schools: {}, customSchools: [], checklist: {} };
  // BİLSEM çalışma alanı (sonradan eklendi; eski kayıtlara dokunmadan boş dilim açılır)
  if (!db.bilsemByStudent || typeof db.bilsemByStudent !== 'object') db.bilsemByStudent = {};
  const b = db.bilsemByStudent[id];
  if (!b || typeof b !== 'object') db.bilsemByStudent[id] = emptyBilsem();
  else {
    if (!Array.isArray(b.attempts)) b.attempts = [];
    if (!Array.isArray(b.denemeler)) b.denemeler = [];
    if (!b.levels || typeof b.levels !== 'object') b.levels = {};
  }
}

function migrateLegacy(db) {
  const sessions = readRaw(LEGACY + 'sessions', null);
  if (!sessions && !readRaw(LEGACY + 'schools', null) && !readRaw(LEGACY + 'daily', null)) return db;
  const id = PILOT.id;
  ensureSlice(db, id);
  if (sessions && !db.sessionsByStudent[id].length) db.sessionsByStudent[id] = sessions;
  const daily = readRaw(LEGACY + 'daily', null);
  if (daily && !Object.keys(db.dailyByStudent[id]).length) db.dailyByStudent[id] = daily;
  const streak = readRaw(LEGACY + 'streak', null);
  if (streak) db.streakByStudent[id] = streak;
  const badges = readRaw(LEGACY + 'badges', null);
  if (badges) db.badgesByStudent[id] = badges;
  const schools = readRaw(LEGACY + 'schools', null);
  if (schools) db.radarByStudent[id].schools = schools;
  const custom = readRaw(LEGACY + 'custom-schools', null);
  if (custom) db.radarByStudent[id].customSchools = custom;
  const checklist = readRaw(LEGACY + 'bilsem-checklist', null);
  if (checklist) db.radarByStudent[id].checklist = checklist;
  db._migratedLegacy = true;
  return db;
}

let _db = null;

function loadDb() {
  if (_db) return _db;
  let db = readRaw(DB_KEY, null);
  if (!db) {
    for (const k of LEGACY_DB_KEYS) {
      const legacy = readRaw(k, null);
      if (legacy) {
        db = legacy;
        try { localStorage.removeItem(k); } catch {}
        break;
      }
    }
  }
  if (!db || db.version !== 2) {
    db = emptyDb();
    db = migrateLegacy(db);
    persist(db, false);
  } else if (!readRaw(DB_KEY, null)) {
    persist(db, false);
  }
  if (!Array.isArray(db.students) || !db.students.length) {
    db.students = [structuredClone(PILOT)];
    db.activeStudentId = PILOT.id;
  }
  if (!db.students.some((s) => s.id === db.activeStudentId)) {
    db.activeStudentId = db.students[0].id;
  }
  for (const s of db.students) ensureSlice(db, s.id);
  _db = db;
  return _db;
}

function persist(db, emitEvent = true) {
  _db = db;
  localStorage.setItem(DB_KEY, JSON.stringify(db));
  if (emitEvent && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { studentId: db.activeStudentId } }));
  }
}

function db() { return loadDb(); }

export function getActiveId() {
  return loadDb().activeStudentId;
}

export function getStudents() {
  return loadDb().students.slice();
}

export function getActiveStudent() {
  const d = loadDb();
  return d.students.find((s) => s.id === d.activeStudentId) || d.students[0];
}

export function setActiveStudent(id) {
  const d = loadDb();
  if (!d.students.some((s) => s.id === id)) return getActiveStudent();
  d.activeStudentId = id;
  ensureSlice(d, id);
  persist(d);
  return getActiveStudent();
}

export function addStudent(fields) {
  const d = loadDb();
  const student = {
    id: 'stu-' + Date.now().toString(36),
    name: String(fields.name || '').trim() || 'Öğrenci',
    grade: clampGrade(fields.grade),
    city: String(fields.city || '').trim(),
    district: String(fields.district || '').trim(),
    bilsem: Boolean(fields.bilsem),
    targetExamYear: Number(fields.targetExamYear) || defaultExamYear(clampGrade(fields.grade)),
    createdAt: new Date().toISOString(),
    pilot: false,
  };
  d.students.push(student);
  ensureSlice(d, student.id);
  d.activeStudentId = student.id;
  persist(d);
  return student;
}

export function updateStudent(id, patch) {
  const d = loadDb();
  const i = d.students.findIndex((s) => s.id === id);
  if (i < 0) return null;
  const next = { ...d.students[i], ...patch };
  if (patch.grade != null) next.grade = clampGrade(patch.grade);
  d.students[i] = next;
  persist(d);
  return next;
}

export function clampGrade(g) {
  const n = Number(g);
  if (!Number.isFinite(n)) return 3;
  return Math.min(8, Math.max(1, Math.round(n)));
}

export function defaultExamYear(grade) {
  const y = new Date().getFullYear();
  const month = new Date().getMonth();
  const schoolStart = month >= 8 ? y : y - 1;
  const yearsUntilGrade4 = Math.max(0, 4 - grade);
  return schoolStart + yearsUntilGrade4 + 1;
}

const examYearFor = defaultExamYear;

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

function sid() { return getActiveId(); }

export function getSessions() {
  const d = loadDb();
  ensureSlice(d, sid());
  return d.sessionsByStudent[sid()] || [];
}

export function addSession(session) {
  const d = loadDb();
  const id = sid();
  ensureSlice(d, id);
  d.sessionsByStudent[id].push(session);
  addDailyMinutes(session.durationSec, todayISO(new Date(session.endedAt || session.startedAt || Date.now())), false);
  updateStreak(session.endedAt || session.startedAt, false);
  const unlocked = unlockBadges(false);
  persist(d);
  return { sessions: d.sessionsByStudent[id], unlocked };
}

export function getDaily(date = todayISO()) {
  const d = loadDb();
  const id = sid();
  ensureSlice(d, id);
  return d.dailyByStudent[id][date] || { date, minutes: 0 };
}

export function addDailyMinutes(durationSec, date = todayISO(), doPersist = true) {
  const d = loadDb();
  const id = sid();
  ensureSlice(d, id);
  const cur = d.dailyByStudent[id][date] || { date, minutes: 0 };
  cur.minutes = Math.round((cur.minutes + durationSec / 60) * 10) / 10;
  d.dailyByStudent[id][date] = cur;
  if (doPersist) persist(d);
  return cur;
}

export function getStreak() {
  const d = loadDb();
  ensureSlice(d, sid());
  return d.streakByStudent[sid()] || { lastDate: null, days: 0 };
}

export function updateStreak(ts, doPersist = true) {
  const d = loadDb();
  const id = sid();
  ensureSlice(d, id);
  const day = todayISO(new Date(ts || Date.now()));
  const streak = d.streakByStudent[id];
  if (streak.lastDate === day) return streak;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = todayISO(y);
  if (streak.lastDate === yesterday) streak.days += 1;
  else streak.days = 1;
  streak.lastDate = day;
  d.streakByStudent[id] = streak;
  if (doPersist) persist(d);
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
  { id: 'konu-on', name: 'On Konu', mark: 'X', desc: 'Öğrenme sürecinde 10 konu tamamladı.' },
  { id: 'ilk-deneme', name: 'İlk Deneme', mark: 'D', desc: 'İlk BİLSEM benzeri deneme sınavını bitirdi.' },
  { id: 'yuz-soru', name: 'Yüz Soru', mark: 'C', desc: 'BİLSEM çalışma alanında 100 soru çözdü.' },
  { id: 'uzman-on', name: 'Uzman Avcısı', mark: 'U', desc: 'Uzman seviyesinde 10 doğru cevap verdi.' },
];

export function getBadges() {
  const d = loadDb();
  ensureSlice(d, sid());
  return d.badgesByStudent[sid()] || {};
}

function countCorrect(game) {
  return getSessions().filter((s) => s.game === game).reduce((n, s) => n + (s.correct || 0), 0);
}

export function unlockBadges(doPersist = true) {
  const d = loadDb();
  const id = sid();
  ensureSlice(d, id);
  const have = d.badgesByStudent[id];
  const sessions = d.sessionsByStudent[id];
  const unlocked = [];
  const topics = Object.values(d.topicsByStudent[id] || {}).filter((t) => t.completedAt);
  const tests = {
    'ilk-adim': () => sessions.length >= 1,
    'ilik-gun': () => Object.values(d.dailyByStudent[id] || {}).some((x) => x.minutes >= brand.dailyGoalMin),
    'uc-gun': () => liveStreak() >= 3 || (d.streakByStudent[id].days >= 3),
    'yedi-gun': () => liveStreak() >= 7 || (d.streakByStudent[id].days >= 7),
    'matris-usta': () => countCorrect('matris') >= 10,
    'keskin-goz': () => countCorrect('dikkat') >= 10,
    'celik-hafiza': () => sessions.some((s) => s.game === 'hafiza' && (s.maxSequence || 0) >= 6),
    'mantik-anahtar': () => countCorrect('mantik') >= 10,
    'dort-alan': () => new Set(sessions.map((s) => s.game)).size >= 4,
    'yirmilik': () => sessions.reduce((n, s) => n + (s.total || 0), 0) >= 20,
    'konu-on': () => topics.length >= 10,
    'ilk-deneme': () => (d.bilsemByStudent[id].denemeler || []).length >= 1,
    'yuz-soru': () => (d.bilsemByStudent[id].attempts || []).length >= 100,
    'uzman-on': () => (d.bilsemByStudent[id].attempts || []).filter((a) => a.l === 'uzman' && a.ok).length >= 10,
  };
  const now = new Date().toISOString();
  for (const b of BADGES) {
    if (!have[b.id] && tests[b.id] && tests[b.id]()) {
      have[b.id] = now;
      unlocked.push(b);
    }
  }
  d.badgesByStudent[id] = have;
  if (doPersist) persist(d);
  return unlocked;
}

export function getSchoolState(id) {
  const d = loadDb();
  ensureSlice(d, sid());
  return d.radarByStudent[sid()].schools[id] || { favorite: false, status: 'izleniyor', note: '' };
}

export function setSchoolState(id, patch) {
  const d = loadDb();
  const stu = sid();
  ensureSlice(d, stu);
  d.radarByStudent[stu].schools[id] = { ...getSchoolState(id), ...patch };
  persist(d);
  return d.radarByStudent[stu].schools[id];
}

export function getAllSchoolState() {
  const d = loadDb();
  ensureSlice(d, sid());
  return d.radarByStudent[sid()].schools;
}

export function getCustomSchools() {
  const d = loadDb();
  ensureSlice(d, sid());
  return d.radarByStudent[sid()].customSchools || [];
}

export function addCustomSchool(school) {
  const d = loadDb();
  const stu = sid();
  ensureSlice(d, stu);
  d.radarByStudent[stu].customSchools.push(school);
  persist(d);
  return d.radarByStudent[stu].customSchools;
}

export function getChecklist() {
  const d = loadDb();
  ensureSlice(d, sid());
  return d.radarByStudent[sid()].checklist || {};
}

export function setChecklistItem(id, patch) {
  const d = loadDb();
  const stu = sid();
  ensureSlice(d, stu);
  const all = d.radarByStudent[stu].checklist;
  all[id] = { done: false, note: '', ...(all[id] || {}), ...patch };
  persist(d);
  return all[id];
}

export function getTopics() {
  const d = loadDb();
  ensureSlice(d, sid());
  return d.topicsByStudent[sid()] || {};
}

export function getTopicState(topicKey) {
  return getTopics()[topicKey] || { completedAt: null, correct: 0, total: 0 };
}

export function markTopicProgress(topicKey, patch) {
  const d = loadDb();
  const id = sid();
  ensureSlice(d, id);
  const cur = d.topicsByStudent[id][topicKey] || { completedAt: null, correct: 0, total: 0 };
  d.topicsByStudent[id][topicKey] = { ...cur, ...patch };
  if (patch.completedAt) {
    addDailyMinutes(4 * 60, todayISO(), false);
    updateStreak(patch.completedAt, false);
    unlockBadges(false);
  }
  persist(d);
  return d.topicsByStudent[id][topicKey];
}

export function getCustomTopics() {
  const d = loadDb();
  ensureSlice(d, sid());
  return d.customTopicsByStudent[sid()] || [];
}

export function addCustomTopic(topic) {
  const d = loadDb();
  const id = sid();
  ensureSlice(d, id);
  const item = {
    id: 'custom-' + Date.now().toString(36),
    grade: topic.grade,
    subject: topic.subject || 'ozel',
    title: topic.title,
    summary: topic.summary || '',
    example: topic.example || '',
    questions: topic.questions || [],
    createdAt: new Date().toISOString(),
  };
  d.customTopicsByStudent[id].push(item);
  persist(d);
  return item;
}

export function topicStatsFor(grade, subject, topicIds) {
  const map = getTopics();
  const total = topicIds.length;
  const done = topicIds.filter((tid) => map[tid] && map[tid].completedAt).length;
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

export function allTopicCompletion() {
  const map = getTopics();
  const done = Object.values(map).filter((t) => t.completedAt).length;
  return { done, keys: Object.keys(map).filter((k) => map[k].completedAt) };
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
  const topics = allTopicCompletion();
  return {
    todayMin: Math.round(today.minutes * 10) / 10,
    goal: brand.dailyGoalMin,
    streak: liveStreak(),
    tasks: total,
    accuracy: total ? Math.round((correct / total) * 100) : 0,
    byArea,
    sessions,
    topicsDone: topics.done,
    student: getActiveStudent(),
  };
}

function zero() {
  return { correct: 0, total: 0, minutes: 0, sessions: 0, accuracy: 0 };
}

export function resetActiveStudent() {
  const d = loadDb();
  const id = sid();
  const slice = emptyStudentSlice();
  d.sessionsByStudent[id] = slice.sessions;
  d.dailyByStudent[id] = slice.daily;
  d.streakByStudent[id] = slice.streak;
  d.badgesByStudent[id] = slice.badges;
  d.topicsByStudent[id] = slice.topics;
  d.customTopicsByStudent[id] = slice.customTopics;
  d.radarByStudent[id] = slice.radar;
  d.bilsemByStudent[id] = slice.bilsem;
  persist(d);
}

/* ---------------- BİLSEM çalışma alanı ---------------- */
const MAX_ATTEMPTS = 4000;
/** Soru soru inceleme için ayrıntısı saklanan deneme sayısı (öğrenci başına). */
export const MAX_DETAIL = 25;

export function getBilsem() {
  const d = loadDb();
  ensureSlice(d, sid());
  return d.bilsemByStudent[sid()];
}

/**
 * Bir ya da daha çok cevabı kaydeder. a = { type, level, ok, ms, mode, blank? }
 * Çalışma süresi günlük dakikaya ve seriye işlenir.
 */
export function addBilsemAttempts(list, { durationSec = 0 } = {}) {
  const d = loadDb();
  const id = sid();
  ensureSlice(d, id);
  const b = d.bilsemByStudent[id];
  const now = new Date().toISOString();
  for (const a of list) {
    b.attempts.push({ t: a.type, l: a.level, ok: !!a.ok, ms: Math.max(0, Math.round(a.ms || 0)), m: a.mode || 'konu', at: a.at || now, ...(a.blank ? { bos: true } : {}) });
  }
  if (b.attempts.length > MAX_ATTEMPTS) b.attempts = b.attempts.slice(-MAX_ATTEMPTS);
  if (durationSec > 0) {
    addDailyMinutes(durationSec, todayISO(), false);
    updateStreak(now, false);
  }
  const unlocked = unlockBadges(false);
  persist(d);
  return { unlocked };
}

export function addDenemeRecord(rec) {
  const d = loadDb();
  const id = sid();
  ensureSlice(d, id);
  const list = d.bilsemByStudent[id].denemeler;
  list.push(rec);
  if (list.length > 200) d.bilsemByStudent[id].denemeler = list.slice(-200);
  // Soru ayrıntısı (qs) yalnızca son MAX_DETAIL denemede tutulur; daha eskilerin özeti kalır.
  const detailed = d.bilsemByStudent[id].denemeler.filter((x) => Array.isArray(x.qs));
  for (const old of detailed.slice(0, Math.max(0, detailed.length - MAX_DETAIL))) delete old.qs;
  unlockBadges(false);
  persist(d);
  return rec;
}

export function setBilsemLevel(type, level) {
  const d = loadDb();
  const id = sid();
  ensureSlice(d, id);
  d.bilsemByStudent[id].levels[type] = level;
  persist(d, false);
}

const LV = ['kolay', 'orta', 'zor', 'uzman'];
/** Tip başına özet: n, c, acc, ortalama süre, son 20 sorudaki doğruluk, önerilen seviye. */
export function bilsemTypeStats(typeIds) {
  const b = getBilsem();
  const out = {};
  for (const t of typeIds) out[t] = { n: 0, c: 0, ms: 0, acc: null, recentAcc: null, level: b.levels[t] || null, byLevel: {} };
  for (const a of b.attempts) {
    const s = out[a.t];
    if (!s) continue;
    s.n += 1; s.c += a.ok ? 1 : 0; s.ms += a.ms || 0;
    const bl = s.byLevel[a.l] || (s.byLevel[a.l] = { n: 0, c: 0 });
    bl.n += 1; bl.c += a.ok ? 1 : 0;
  }
  for (const t of typeIds) {
    const s = out[t];
    s.acc = s.n ? Math.round((s.c / s.n) * 100) : null;
    s.avgSec = s.n ? Math.round(s.ms / s.n / 100) / 10 : null;
    const recent = b.attempts.filter((a) => a.t === t).slice(-20);
    s.recentAcc = recent.length ? Math.round((recent.filter((a) => a.ok).length / recent.length) * 100) : null;
    s.rec = recommendLevel(t, b);
  }
  return out;
}

export function recommendLevel(type, b = getBilsem()) {
  let lv = b.levels[type] || 'kolay';
  const at = b.attempts.filter((a) => a.t === type && a.l === lv).slice(-10);
  if (at.length >= 8) {
    const acc = at.filter((a) => a.ok).length / at.length;
    const i = LV.indexOf(lv);
    if (acc >= 0.8 && i < 3) lv = LV[i + 1];
    else if (acc < 0.4 && i > 0) lv = LV[i - 1];
  }
  return lv;
}

export function resetAll() {
  resetActiveStudent();
}

export function loadSample() {
  const student = getActiveStudent();
  resetActiveStudent();
  const d = loadDb();
  const id = student.id;
  ensureSlice(d, id);
  const now = new Date();
  const isoOf = (offsetDay, hour, min) => {
    const x = new Date(now);
    x.setDate(x.getDate() - offsetDay);
    x.setHours(hour, min, 0, 0);
    return x;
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
  d.sessionsByStudent[id] = sessions;
  d.dailyByStudent[id] = daily;
  d.streakByStudent[id] = { lastDate: todayISO(), days: 6 };
  const grade = student.grade || 3;
  const sampleKeys = [
    `${grade}-matematik-u1-t1`,
    `${grade}-matematik-u1-t2`,
    `${grade}-matematik-u2-t1`,
    `${grade}-turkce-u1-t1`,
    `${grade}-fen-u1-t1`,
  ];
  const topics = {};
  const t0 = new Date();
  sampleKeys.forEach((k, i) => {
    const at = new Date(t0);
    at.setDate(at.getDate() - (5 - Math.min(i, 5)));
    topics[k] = { completedAt: at.toISOString(), correct: 2, total: 2 };
  });
  d.topicsByStudent[id] = topics;
  persist(d, false);
  setSchoolState('sev', { favorite: true, status: 'izleniyor', note: 'Çekmeköy ortaokul yerleşkesi yakın; duyuru izleniyor.' });
  setSchoolState('doga', { favorite: true, status: 'izleniyor', note: 'Çekmeköy kampüsü var. 2027 tarihi örnek yıl.' });
  setSchoolState('terakki', { favorite: true, status: 'izleniyor', note: 'Tepeören kampüsü mesafe olarak bakılacak.' });
  setChecklistItem('ogretmen', { done: false, note: 'Sınıf öğretmeniyle bu hafta konuşulacak.' });
  unlockBadges(true);
}

export const STATUS_LABELS = {
  izleniyor: 'İzleniyor',
  basvuruldu: 'Başvuruldu',
  sinava: 'Sınava Girildi',
  sonuclandi: 'Sonuçlandı',
};

export function studentPlace(s) {
  return [s.district, s.city].filter(Boolean).join(', ');
}

