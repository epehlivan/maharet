
import { brand } from './brand.js';
import {
  getDaily, liveStreak, getBadges, BADGES, todayISO, formatDate, getActiveStudent,
} from './store.js';
import { GAMES, DIFFS, glyphSVG, newPuzzle, praise, closeSession } from './games.js';

const AREA_CLASS = { matris: 'rust', hafiza: 'slate', dikkat: 'ochre', mantik: 'sage' };

function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

function previewSVG(id) {
  if (id === 'matris') {
    const a = { shape: 'square', color: 'rust', fill: 'empty', rotation: 0 };
    const b = { shape: 'square', color: 'sage', fill: 'empty', rotation: 0 };
    const c = { shape: 'triangle', color: 'rust', fill: 'empty', rotation: 0 };
    return `<div class="matrix m2" style="gap:6px;grid-template-columns:repeat(2,56px)">
      <div class="mcell">${glyphSVG(a, 48)}</div>
      <div class="mcell">${glyphSVG(b, 48)}</div>
      <div class="mcell">${glyphSVG(c, 48)}</div>
      <div class="mcell q" style="font-size:22px">?</div>
    </div>`;
  }
  if (id === 'hafiza') {
    return `<div class="mem g3" style="gap:6px;grid-template-columns:repeat(3,36px)">${
      Array.from({ length: 9 }, (_, i) => `<div class="mtile${i === 1 || i === 4 || i === 7 ? ' lit' : ''}"></div>`).join('')
    }</div>`;
  }
  if (id === 'dikkat') {
    const base = { shape: 'diamond', color: 'ochre', fill: 'empty', dots: 2 };
    const odd = { ...base, dots: 3 };
    return `<div class="odd-grid g3" style="gap:4px;grid-template-columns:repeat(3,40px)">${
      Array.from({ length: 9 }, (_, i) => `<div class="odd">${glyphSVG(i === 4 ? odd : base, 32)}</div>`).join('')
    }</div>`;
  }
  const a = { shape: 'circle', color: 'slate', fill: 'solid' };
  const b = { shape: 'circle', color: 'berry', fill: 'solid' };
  return `<div class="analogy">${
    `<div class="an-cell" style="width:56px;height:56px">${glyphSVG(a, 48)}</div><span class="an-op">→</span><div class="an-cell" style="width:56px;height:56px">${glyphSVG(b, 48)}</div>`
  }</div>`;
}

export function renderStudioLobby(root, { onPlay }) {
  const daily = getDaily();
  const goal = brand.dailyGoalMin;
  const pct = Math.min(100, Math.round((daily.minutes / goal) * 100));
  const streak = liveStreak();
  const badges = getBadges();
  root.innerHTML = `
    <div class="studio-top">
      <div class="card">
        <p class="kicker">Günlük hedef</p>
        <h2 class="serif" style="font-size:28px;margin-top:6px">Bugün ${Math.round(daily.minutes)} / ${goal} dakika</h2>
        <div class="goal-row">
          <span>${formatDate(todayISO(), { weekday: true })}</span>
          <b>${pct}%</b>
        </div>
        <div class="bar" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${daily.minutes}"><span style="width:${pct}%"></span></div>
        <div class="streaks">
          <span class="tag rust">Aktif seri · ${streak} gün</span>
          <span class="tag mute">${getActiveStudent().name} için ${getActiveStudent().grade}. sınıf BİLSEM pratiği</span>
        </div>
      </div>
      <div class="card tight">
        <p class="kicker">Rozetler</p>
        <div class="badge-row">
          ${BADGES.map((b) => `
            <div class="rozet${badges[b.id] ? '' : ' lock'}" title="${b.desc}">
              <span class="mark">${b.mark}</span>
              <span>${b.name}</span>
            </div>`).join('')}
        </div>
      </div>
    </div>
    <p class="sec"><span>Dört alan</span></p>
    <div class="games">
      ${GAMES.map((g) => `
        <button type="button" class="card game-card" data-game="${g.id}">
          <p class="kicker">${g.kicker}</p>
          <h3 class="serif">${g.title}</h3>
          <div class="preview">${previewSVG(g.id)}</div>
          <p>${g.blurb}</p>
          <span class="go">Çalışmaya başla →</span>
        </button>
      `).join('')}
    </div>
  `;
  root.querySelectorAll('[data-game]').forEach((btn) => {
    btn.addEventListener('click', () => onPlay(btn.dataset.game, 'kolay'));
  });
}

function cellBox(cell, size = 72) {
  return `<div class="mcell">${glyphSVG(cell, size)}</div>`;
}

export function renderPlay(root, { gameId, difficulty, onBack, onLobbyRefresh }) {
  const meta = GAMES.find((g) => g.id === gameId);
  let diff = difficulty || 'kolay';
  const session = {
    game: gameId,
    difficulty: diff,
    startedAt: new Date().toISOString(),
    correct: 0,
    total: 0,
    maxSequence: 0,
  };
  let hintOn = false;
  let closed = false;
  let current = null;
  let mem = null;

  function paint() {
    root.innerHTML = `
      <div class="desk">
        <div class="desk-head">
          <div class="left">
            <button type="button" class="back" id="back">← Stüdyoya dön</button>
            <div>
              <p class="kicker">${meta.kicker}</p>
              <h2 class="serif" style="font-size:32px;margin:0">${meta.title}</h2>
            </div>
          </div>
          <div class="chips" id="diffs">
            ${DIFFS.map((d) => `<button type="button" class="chip${d.id === diff ? ' on' : ''}" data-diff="${d.id}">${d.label}</button>`).join('')}
          </div>
        </div>
        <div class="play-wrap">
          <div class="card board" id="board"></div>
          <aside class="card side-card tight">
            <p class="kicker">Bu seans</p>
            <ul class="stat-list">
              <li><span>Doğru</span><b id="st-ok">0</b></li>
              <li><span>Soru</span><b id="st-tot">0</b></li>
              <li><span>Zorluk</span><b id="st-diff">${DIFFS.find((d) => d.id === diff).label}</b></li>
              ${gameId === 'hafiza' ? `<li><span>En uzun dizi</span><b id="st-seq">0</b></li>` : ''}
            </ul>
            <div class="actions">
              <button type="button" class="btn" id="hint-btn">İpucu</button>
              <button type="button" class="btn" id="skip-btn">Yeni soru</button>
              <button type="button" class="btn primary" id="end-btn">Seansı bitir</button>
            </div>
            <p class="tiny" id="unlock" style="margin-top:12px"></p>
          </aside>
        </div>
      </div>
    `;
    root.querySelector('#back').onclick = () => finish(true);
    root.querySelector('#hint-btn').onclick = () => { hintOn = true; showPuzzle(); };
    root.querySelector('#skip-btn').onclick = () => nextPuzzle(false);
    root.querySelector('#end-btn').onclick = () => finish(true);
    root.querySelectorAll('#diffs [data-diff]').forEach((b) => {
      b.onclick = () => {
        diff = b.dataset.diff;
        session.difficulty = diff;
        hintOn = false;
        nextPuzzle(true);
        paintStats();
        root.querySelectorAll('#diffs [data-diff]').forEach((x) => x.classList.toggle('on', x.dataset.diff === diff));
      };
    });
  }

  function paintStats() {
    if (closed) return;
    const ok = root.querySelector('#st-ok');
    if (!ok) return;
    ok.textContent = session.correct;
    root.querySelector('#st-tot').textContent = session.total;
    root.querySelector('#st-diff').textContent = DIFFS.find((d) => d.id === diff).label;
    const seq = root.querySelector('#st-seq');
    if (seq) seq.textContent = session.maxSequence;
  }

  function finish(goBack) {
    if (closed) {
      if (goBack) onBack();
      return;
    }
    closed = true;
    if (session.total > 0 || (Date.now() - Date.parse(session.startedAt) > 8000)) {
      const { unlocked } = closeSession(session);
      if (unlocked.length) {
        /* lobby will show badges */
      }
    }
    if (goBack) onBack();
    if (onLobbyRefresh) onLobbyRefresh();
  }

  function setFeedback(board, text, kind) {
    const fb = board.querySelector('.feedback');
    if (!fb) return;
    fb.textContent = text;
    fb.className = 'feedback' + (kind === 'ok' ? '' : kind === 'bad' ? ' bad' : ' idle');
  }

  function nextPuzzle(keepCount) {
    if (closed) return;
    hintOn = false;
    if (gameId === 'hafiza') startMemory();
    else {
      current = newPuzzle(gameId, diff);
      showPuzzle();
    }
    if (!keepCount) paintStats();
  }

  function showPuzzle() {
    if (closed) return;
    const board = root.querySelector('#board');
    if (!board || gameId === 'hafiza') return;
    const p = current;
    let body = '';
    if (p.type === 'matris') {
      const cls = p.size === 2 ? 'm2' : 'm3';
      const size = p.size === 2 ? 78 : 68;
      const cells = p.cells.map((c) => cellBox(c, size)).join('') + `<div class="mcell q">?</div>`;
      body = `<div class="matrix ${cls}">${cells}</div>`;
    } else if (p.type === 'dikkat') {
      body = `<div class="odd-grid g${p.n}" id="odd-grid">${
        p.items.map((c, i) => `<button type="button" class="odd" data-i="${i}">${glyphSVG(c, p.n >= 5 ? 44 : 58)}</button>`).join('')
      }</div>`;
    } else if (p.type === 'analoji') {
      body = `<div class="analogy">
        <div class="an-cell">${glyphSVG(p.a, 70)}</div><span class="an-op">→</span>
        <div class="an-cell">${glyphSVG(p.b, 70)}</div>
        <span class="an-op">ise</span>
        <div class="an-cell">${glyphSVG(p.c, 70)}</div><span class="an-op">→</span>
        <div class="an-cell q" style="width:86px;height:86px;border-radius:8px">?</div>
      </div>`;
    } else if (p.type === 'sifre') {
      const map = p.map.map((m) => `<span style="display:inline-flex;align-items:center;gap:4px;margin:0 8px">${glyphSVG(m.cell, 36)} = <b>${m.value}</b></span>`).join('');
      const q = p.question.parts.map((c) => glyphSVG(c, 40)).join('<span class="an-op">+</span>');
      body = `<div class="cipher">${map}</div><div class="analogy">${q}<span class="an-op">= ?</span></div>`;
    } else if (p.type === 'seri') {
      body = `<div class="analogy">${
        p.shown.map((c) => `<div class="an-cell">${glyphSVG(c, 64)}</div>`).join('<span class="an-op">,</span>')
      }<span class="an-op">,</span><div class="an-cell q" style="width:86px;height:86px;border-radius:8px">?</div></div>`;
    }

    let choices = '';
    if (p.type === 'dikkat') {
      choices = '';
    } else if (p.type === 'sifre') {
      choices = `<div class="choices">${p.choices.map((n, i) => `<button type="button" class="choice" data-i="${i}"><span style="font-family:var(--serif);font-style:italic;font-size:32px">${n}</span></button>`).join('')}</div>`;
    } else {
      const sz = 70;
      choices = `<div class="choices">${p.choices.map((c, i) => `<button type="button" class="choice" data-i="${i}">${glyphSVG(c, sz)}</button>`).join('')}</div>`;
    }

    board.innerHTML = `
      <p class="prompt">${p.prompt}</p>
      ${body}
      ${choices}
      <p class="feedback idle">Cevabını seç.</p>
      ${hintOn && p.hint ? `<div class="hint-box"><b>İpucu. </b>${p.hint}</div>` : ''}
    `;

    if (p.type === 'dikkat') {
      board.querySelectorAll('.odd').forEach((btn) => {
        btn.onclick = () => answerOdd(Number(btn.dataset.i));
      });
    } else {
      board.querySelectorAll('.choice').forEach((btn) => {
        btn.onclick = () => answerChoice(Number(btn.dataset.i), btn);
      });
    }
  }

  function lockChoices(board) {
    board.querySelectorAll('.choice, .odd').forEach((b) => { b.disabled = true; });
  }

  function answerChoice(i, btn) {
    const p = current;
    const board = root.querySelector('#board');
    const ok = p.type === 'sifre' ? p.choices[i] === p.answer : (p.choices[i] && (p.choices[i] === p.answer || JSON.stringify(p.choices[i]) === JSON.stringify(p.answer)));
    // use structural compare
    const isOk = p.type === 'sifre'
      ? p.choices[i] === p.answer
      : eq(p.choices[i], p.answer);
    session.total += 1;
    if (isOk) session.correct += 1;
    board.querySelectorAll('.choice').forEach((b, idx) => {
      const good = p.type === 'sifre' ? p.choices[idx] === p.answer : eq(p.choices[idx], p.answer);
      if (good) b.classList.add('good');
      else if (idx === i) b.classList.add('bad');
    });
    lockChoices(board);
    setFeedback(board, praise(isOk), isOk ? 'ok' : 'bad');
    paintStats();
    setTimeout(() => nextPuzzle(true), 1100);
  }

  function eq(a, b) {
    if (a === b) return true;
    if (!a || !b) return false;
    return a.shape === b.shape && a.color === b.color && a.fill === b.fill && (a.rotation || 0) === (b.rotation || 0) && (a.count || 1) === (b.count || 1);
  }

  function answerOdd(i) {
    const p = current;
    const board = root.querySelector('#board');
    const isOk = i === p.oddIndex;
    session.total += 1;
    if (isOk) session.correct += 1;
    board.querySelectorAll('.odd').forEach((b, idx) => {
      if (idx === p.oddIndex) b.classList.add('good');
      else if (idx === i) b.classList.add('bad');
    });
    lockChoices(board);
    setFeedback(board, praise(isOk), isOk ? 'ok' : 'bad');
    paintStats();
    setTimeout(() => nextPuzzle(true), 1100);
  }

  /* ---- memory ---- */
  function startMemory() {
    if (closed) return;
    const p = newPuzzle('hafiza', diff);
    mem = {
      size: p.size,
      len: p.startLen,
      speed: p.speed,
      seq: [],
      phase: 'idle',
      input: [],
    };
    mem.phase = 'watch';
    renderMemory('Dizi birazdan başlıyor.');
    setTimeout(() => runSequence(), 400);
  }

  function renderMemory(msg, kind = 'idle') {
    if (closed) return;
    const board = root.querySelector('#board');
    if (!board) return;
    const n = mem.size;
    const tiles = Array.from({ length: n * n }, (_, i) => `<button type="button" class="mtile" data-i="${i}" ${mem.phase !== 'input' ? 'disabled' : ''}></button>`).join('');
    board.innerHTML = `
      <p class="prompt">${mem.phase === 'watch' ? 'İzle…' : mem.phase === 'input' ? 'Sırayı tekrarla' : 'Hazır mısın?'}</p>
      <div class="mem g${n}" id="mem">${tiles}</div>
      <p class="feedback ${kind}">${msg}</p>
      ${hintOn ? `<div class="hint-box"><b>İpucu. </b>Dizi ${mem.len} adım. İlk yanan kiremidi aklında tut, ardından sonrakileri ona ekle.</div>` : ''}
    `;
    board.querySelectorAll('.mtile').forEach((t) => {
      t.onclick = () => onTile(Number(t.dataset.i));
    });
  }

  function tileEl(i) {
    return root.querySelector(`#mem .mtile[data-i="${i}"]`);
  }

  async function runSequence() {
    if (closed || !mem) return;
    const n = mem.size * mem.size;
    mem.seq = [];
    const used = [];
    for (let k = 0; k < mem.len; k++) {
      let i;
      do { i = Math.floor(Math.random() * n); } while (used.length && i === used[used.length - 1] && n > 1);
      mem.seq.push(i);
      used.push(i);
    }
    mem.phase = 'watch';
    mem.input = [];
    renderMemory('Diziyi izle.', 'idle');
    await wait(350);
    if (closed) return;
    for (const i of mem.seq) {
      if (closed) return;
      const t = tileEl(i);
      if (t) t.classList.add('lit');
      await wait(mem.speed);
      if (t) t.classList.remove('lit');
      await wait(Math.round(mem.speed * 0.35));
    }
    mem.phase = 'input';
    renderMemory('Sıra sende.', 'idle');
  }

  function onTile(i) {
    if (mem.phase !== 'input') return;
    const t = tileEl(i);
    mem.input.push(i);
    const step = mem.input.length - 1;
    if (mem.seq[step] === i) {
      t.classList.add('good');
      setTimeout(() => t.classList.remove('good'), 220);
      if (mem.input.length === mem.seq.length) {
        session.total += 1;
        session.correct += 1;
        session.maxSequence = Math.max(session.maxSequence, mem.len);
        mem.phase = 'idle';
        renderMemory(praise(true), 'ok');
        paintStats();
        mem.len += 1;
        setTimeout(() => runSequence(), 900);
      }
    } else {
      t.classList.add('bad');
      session.total += 1;
      mem.phase = 'idle';
      renderMemory(praise(false) + ' Aynı uzunlukla yeniden deneyelim.', 'bad');
      paintStats();
      setTimeout(() => runSequence(), 1100);
    }
  }

  function wait(ms) { return new Promise((res) => setTimeout(res, ms)); }

  paint();
  nextPuzzle(true);
  return { finish: () => finish(false) };
}
