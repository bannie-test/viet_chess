// Ties the page together: screens, the game in progress, the clock, lessons and the review.

import { Capacitor, SystemBars, SystemBarsStyle, registerPlugin } from './vendor/capacitor-core.js';
import { Ads } from './ads.js';
import { Clock, canMate, formatTime } from './clock.js';
import { INTRO, PIECE_LESSONS, RULE_LESSONS } from './lessons.js';
import { PUZZLES } from './puzzles.js';
import { GRADES, analyse, toPgn } from './review.js';
import { DEFAULTS, loadSettings, renderSettings, store } from './settings.js';
import { Sound } from './sound.js';
import { Trainer } from './trainer.js';

const $ = (id) => document.getElementById(id);
const LEVEL_NAME = { de: 'Dễ', vua: 'Vừa', kho: 'Khó', ratkho: 'Rất khó' };
const TEAM_NAME = { w: 'Son', b: 'Chàm' };
const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const HISTORY_SIZE = 50;
const LOW_TIME = 10000;

let game = null;
let trainer = null;
let state = { ready: false, mode: 'play', moves: [], result: null };
let clock = new Clock();
let settings = loadSettings();
const native = Capacitor.isNativePlatform();

function make(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
function icon(id, className = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', '#' + id);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);
  svg.append(use);
  return svg;
}
function setText(el, text) {
  if (el.textContent !== text) el.textContent = text; // leave unchanged text alone, so it is not read out again
}

let toastTimer = 0;
function toast(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3200);
}

// Asks a yes-or-no question. Resolves to false when the dialog is dismissed.
function ask(title, note, yes, no) {
  const dialog = $('question');
  $('questionTitle').textContent = title;
  $('questionNote').textContent = note;
  $('questionYes').textContent = yes;
  $('questionNo').textContent = no;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true });
  });
}
$('questionYes').addEventListener('click', () => $('question').close('yes'));
$('questionNo').addEventListener('click', () => $('question').close());

// ----------------------------------------------------------------- screens ---
const SCREENS = ['home', 'settings', 'learn', 'puzzles', 'history'];
let trail = []; // open screens, the visible one last; empty when the board is showing

function showTrail() {
  const top = trail.at(-1);
  for (const id of SCREENS) $(id).hidden = id !== top;
  $('app').inert = !!top;
  runClock();
}
function open(id) {
  ({ home: renderHome, settings: showSettings, learn: renderLessons, puzzles: renderPuzzles, history: renderHistory })[id]();
  if (id === 'home') trail = [];
  trail = trail.filter((screen) => screen !== id).concat(id);
  $(id).scrollTop = 0;
  showTrail();
}
function showBoard() {
  trail = [];
  showTrail();
}

// One step back. False when there is nowhere to go.
function goBack() {
  const dialog = document.querySelector('dialog[open]');
  if (dialog) { dialog.close(); return true; }
  if (trail.length > 1 || (trail.length && trail[0] !== 'home')) {
    trail.pop();
    if (trail.at(-1) === 'home') renderHome();
    showTrail();
    return true;
  }
  if (trail.length) return false;
  leaveBoard();
  return true;
}

function leaveBoard() {
  const { mode } = state;
  const puzzle = trainer?.puzzle;
  const lesson = trainer?.lesson;
  trainer?.close();
  stopAnalysis();
  open('home');
  if (mode === 'view') open('history');
  else if (puzzle) open('puzzles');
  else if (lesson && lesson !== INTRO) open('learn');
}

for (const button of document.querySelectorAll('[data-open]')) button.addEventListener('click', () => open(button.dataset.open));
for (const button of document.querySelectorAll('[data-back]')) button.addEventListener('click', goBack);
$('leave').addEventListener('click', goBack);

// ---------------------------------------------------------------- settings ---
const darkPhone = matchMedia('(prefers-color-scheme: dark)');

function applySettings() {
  const dark = settings.theme === 'toi' || (settings.theme === 'may' && darkPhone.matches);
  document.documentElement.dataset.theme = dark ? 'toi' : 'sang';
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim();
  if (native) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
  sound.volume = settings.volume / 100;
  ads.setMuted(!settings.volume);
  game?.configure(settings);
}
darkPhone.addEventListener('change', applySettings);

function showSettings() {
  renderSettings($('settingsList'), settings, (key, value) => {
    settings = { ...settings, [key]: value };
    store.write('settings', settings);
    applySettings();
    if (key === 'volume') sound.play('move');
  });
}
$('resetSettings').addEventListener('click', () => {
  settings = { ...DEFAULTS };
  store.write('settings', settings);
  applySettings();
  showSettings();
  toast('Đã đặt lại cài đặt');
});

// ----------------------------------------------------------- sound and ads ---
const sound = new Sound();
const ads = new Ads({
  onBannerHeight: (height) => document.documentElement.style.setProperty('--ad', height + 'px'),
  onPrivacyOptions: (needed) => { $('adOptions').hidden = !needed; },
});
$('adOptions').addEventListener('click', () => ads.showPrivacyOptions());

const SOUND_SETTING = { move: 'soundMove', capture: 'soundMove', check: 'soundCheck', end: 'soundEnd', time: 'soundTime' };
const VIBRATION = { move: 12, capture: 28, check: [25, 50, 25], end: [40, 60, 90], time: 30 };
function play(name) {
  if (settings[SOUND_SETTING[name]]) sound.play(name);
  // browsers complain about vibrating before the first touch
  if (settings.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(VIBRATION[name]);
}

// --------------------------------------------------------- the game's report ---
function onChange(next) {
  state = next;
  document.body.classList.toggle('ready', state.ready);
  document.body.dataset.mode = state.mode;
  $('playSide').hidden = state.mode !== 'play';
  $('learnSide').hidden = state.mode !== 'exercise';
  $('reviewSide').hidden = state.mode !== 'view';
  $('promotion').hidden = !state.promoting;
  $('confirm').hidden = !state.confirming;
  if (state.confirming) setText($('confirmText'), state.note);
  renderSeats();
  if (state.mode === 'play') renderPlay();
  if (state.mode === 'view') renderReview();
}

function renderPlay() {
  setText($('heading'), '');
  setText($('title'), state.title);
  setText($('note'), state.note);
  $('undo').disabled = !state.canUndo;
  $('hint').disabled = !state.canHint;
  $('draw').disabled = $('resign').disabled = !state.ready || !!state.result || !state.moves.length;
  renderMoves($('moves'), state.moves, state.moves.length);
  runClock();
  if (!state.ready || !playing) return;
  if (!state.result) {
    recorded = false;
    saveGame();
  } else if (!recorded) {
    recorded = true;
    record();
  }
}

function renderMoves(list, moves, ply, { marks = [], onPick } = {}) {
  const nodes = [];
  moves.forEach((san, i) => {
    if (i % 2 === 0) nodes.push(make('span', { textContent: `${i / 2 + 1}.` }));
    const node = make(onPick ? 'button' : 'div', { className: 'ply', textContent: san });
    if (marks[i]) node.append(make('i', { textContent: marks[i] }));
    if (i === ply - 1) node.setAttribute('aria-current', 'true');
    if (onPick) { node.type = 'button'; node.addEventListener('click', () => onPick(i + 1)); }
    nodes.push(node);
  });
  list.replaceChildren(...nodes);
  const current = list.querySelector('[aria-current]');
  if (!current) { list.scrollTo(0, 0); return; }
  list.scrollTo(current.offsetLeft - list.offsetLeft - list.clientWidth / 2, current.offsetTop - list.offsetTop - list.clientHeight / 2);
}

function renderSeats() {
  const shown = state.mode !== 'exercise';
  for (const [id, color] of [['seatBottom', state.bottom], ['seatTop', state.bottom === 'w' ? 'b' : 'w']]) {
    const seat = $(id);
    seat.hidden = !shown || !state.ready;
    if (seat.hidden) continue;
    seat.dataset.color = color;
    const { player, level } = state.mode === 'view' ? reviewed : state;
    const name = !player ? `Phe ${TEAM_NAME[color]}` : player === color ? 'Bạn' : `Máy (${LEVEL_NAME[level]})`;
    const worth = (list) => list.reduce((sum, type) => sum + PIECE_VALUE[type], 0);
    const lead = worth(state.taken[color]) - worth(state.taken[color === 'w' ? 'b' : 'w']);
    const taken = make('div', { className: 'taken' });
    let before = null;
    for (const type of [...state.taken[color]].sort((a, b) => PIECE_VALUE[a] - PIECE_VALUE[b])) {
      taken.append(icon('p-' + type, before && before !== type ? 'solid gap' : 'solid'));
      before = type;
    }
    if (lead > 0) taken.append(make('span', { textContent: `+${lead}` }));
    seat.replaceChildren(
      make('div', { className: 'face' }, icon('p-k', 'solid')),
      make('div', { className: 'who' }, make('b', { textContent: name }), taken),
    );
    if (state.mode === 'play' && clock.limited) seat.append(make('time', { className: 'clock' }));
  }
  renderClocks();
}

// ------------------------------------------------------------------- clock ---
let ticking = 0;
let warned = false;

function renderClocks() {
  for (const el of document.querySelectorAll('.seat time')) {
    const side = el.closest('.seat').dataset.color;
    const left = clock.time(side);
    setText(el, formatTime(left));
    el.classList.toggle('running', clock.side === side);
    el.classList.toggle('low', left < LOW_TIME);
  }
}

// The clock runs from the first move, and only while the game is really on screen.
function runClock() {
  const running = clock.limited && state.ready && state.mode === 'play' && !state.result &&
    state.moves.length > 0 && !trail.length && !document.hidden && !game.result;
  if (running) clock.start(game.chess.turn());
  else clock.stop();
  clearInterval(ticking);
  if (running) ticking = setInterval(tick, 100);
}

function tick() {
  renderClocks();
  const mine = clock.side;
  if ((!state.player || state.player === mine) && clock.time(mine) < LOW_TIME && !warned) {
    warned = true;
    play('time');
  }
  const { expired } = clock;
  if (!expired) return;
  const winner = expired === 'w' ? 'b' : 'w';
  game.finish(canMate(game.chess, winner)
    ? { title: 'Hết giờ', note: `Phe ${TEAM_NAME[winner]} thắng`, winner }
    : { title: 'Hòa cờ', note: `Phe ${TEAM_NAME[expired]} hết giờ, bên kia không đủ quân để thắng`, winner: null });
}

document.addEventListener('visibilitychange', () => {
  runClock();
  if (document.hidden && state.mode === 'play' && state.ready && !state.result) saveGame();
});

// --------------------------------------------------- the game in progress ---
let playing = false; // a game was started or resumed; until then there is nothing to keep
let recorded = false; // the finished game is in the history
let drawAsked = -Infinity; // how many moves had been played at the last draw offer

function saveGame() {
  store.write('game', { ...game.save(), clock: clock.save() });
}

function record() {
  const { title, note, winner } = game.result;
  const entry = {
    ...game.save(), ended: undefined, title, note, winner, date: Date.now(),
    time: [clock.minutes, clock.increment],
  };
  store.remove('game');
  store.write('history', [entry, ...pastGames()].slice(0, HISTORY_SIZE));
  setText($('resultTitle'), title);
  setText($('resultNote'), note);
  $('rematch').textContent = entry.player ? 'Đấu lại, đổi bên' : 'Đấu lại';
  // let the last move be seen first
  setTimeout(() => { if (state.result && state.mode === 'play' && !trail.length && !$('result').open) $('result').showModal(); }, 900);
}

async function startGame({ player, level, minutes, increment }) {
  if (state.mode === 'play' && state.result) await ads.betweenGames(); // only after a finished game
  trainer.close();
  clock = new Clock({ minutes, increment });
  warned = false;
  drawAsked = -Infinity;
  playing = true;
  game.newGame({ player, level });
  showBoard();
}

function resumeGame() {
  const saved = store.read('game');
  if (!saved) return;
  trainer.close();
  clock = new Clock(saved.clock);
  warned = false;
  drawAsked = -Infinity;
  playing = true;
  game.openGame(saved);
  showBoard();
}

$('undo').addEventListener('click', () => game.undo());
$('hint').addEventListener('click', () => game.suggest());
$('view').addEventListener('click', () => state.ready && game.nextView());
for (const button of document.querySelectorAll('[data-promote]')) button.addEventListener('click', () => game.promote(button.dataset.promote));
$('confirmYes').addEventListener('click', () => game.confirm(true));
$('confirmNo').addEventListener('click', () => game.confirm(false));

$('resign').addEventListener('click', async () => {
  const side = state.player || state.turn;
  const winner = side === 'w' ? 'b' : 'w';
  if (!await ask('Đầu hàng?', `Phe ${TEAM_NAME[winner]} sẽ thắng ván này.`, 'Đầu hàng', 'Chơi tiếp')) return;
  game.finish({ title: 'Đầu hàng', note: `Phe ${TEAM_NAME[winner]} thắng`, winner });
});

$('draw').addEventListener('click', async () => {
  const agreed = { title: 'Hòa cờ', note: 'Hai bên đồng ý hòa', winner: null };
  if (!state.player) {
    if (await ask('Hòa ván này?', 'Cần cả hai người cùng đồng ý.', 'Đồng ý hòa', 'Chơi tiếp')) game.finish(agreed);
    return;
  }
  if (!state.canHint) { toast('Hãy chờ tới lượt bạn'); return; }
  if (state.moves.length - drawAsked < 10) { toast('Máy vừa từ chối. Hãy đi thêm vài nước rồi xin lại.'); return; }
  const asked = state.moves.length;
  const answer = await game.offerDraw();
  if (answer === null) return;
  if (answer) { game.finish(agreed); return; }
  drawAsked = asked;
  toast('Máy từ chối hòa');
});

$('result').addEventListener('close', () => {
  const choice = $('result').returnValue;
  $('result').returnValue = '';
  const { player, level } = state;
  if (choice === 'rematch') {
    startGame({ player: player && (player === 'w' ? 'b' : 'w'), level, minutes: clock.minutes, increment: clock.increment });
  } else if (choice === 'review') {
    openReview(pastGames()[0]);
  } else if (choice === 'home') {
    open('home');
  }
});
$('rematch').addEventListener('click', () => $('result').close('rematch'));
$('toReview').addEventListener('click', () => $('result').close('review'));
$('toHome').addEventListener('click', () => $('result').close('home'));

// -------------------------------------------------------------------- home ---
const setup = $('setup');

function renderHome() {
  const choice = { opponent: 'may', level: 'vua', color: 'w', time: '0+0', ...store.read('setup') };
  for (const [name, value] of Object.entries(choice)) if (setup.elements[name]) setup.elements[name].value = value;
  showSetup();
  const saved = store.read('game');
  const going = !!saved?.moves?.length;
  $('resume').hidden = !going;
  if (going) {
    const who = saved.player ? `Đấu máy, mức ${LEVEL_NAME[saved.level]}` : 'Hai người chơi';
    $('resumeNote').textContent = `${who}, đã đi ${Math.ceil(saved.moves.length / 2)} nước`;
  }
}
function showSetup() {
  const alone = setup.elements.opponent.value !== 'nguoi';
  $('levelField').hidden = $('colorField').hidden = !alone;
}
setup.addEventListener('change', () => {
  showSetup();
  store.write('setup', Object.fromEntries(new FormData(setup)));
});
setup.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!await gameReady) { toast('Máy này không mở được 3D nên chưa chơi được'); return; }
  const { opponent, level, color, time } = Object.fromEntries(new FormData(setup));
  if (!$('resume').hidden && !await ask('Bỏ ván đang chơi?', 'Ván đang chơi dở sẽ không được lưu.', 'Chơi ván mới', 'Giữ ván cũ')) return;
  const [minutes, increment] = time.split('+').map(Number);
  const side = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
  startGame({ player: opponent === 'nguoi' ? null : side, level, minutes, increment });
});
$('resume').addEventListener('click', async () => { if (await gameReady) resumeGame(); });

// ------------------------------------------------------ lessons and puzzles ---
let lessonView = {};

function renderLessons() {
  const learned = store.read('learned') || {};
  const card = (title, lessons) => make('section', { className: 'card' }, make('h2', { textContent: title }),
    ...lessons.map((lesson) => {
      const button = make('button', { type: 'button', className: 'item' },
        icon('p-' + (lesson.piece || 'p'), 'solid'),
        make('span', { className: 'words' }, make('b', { textContent: lesson.title }), make('small', { textContent: lesson.about })));
      if (learned[lesson.id]) button.append(make('span', { className: 'state', textContent: 'Đã học' }));
      button.addEventListener('click', () => openLesson(lesson));
      return button;
    }));
  $('lessonList').replaceChildren(
    card('Từng quân cờ', PIECE_LESSONS),
    card('Luật và nước đặc biệt', RULE_LESSONS),
    card('Cách dùng', [{ ...INTRO, title: 'Xem lại phần giới thiệu', about: 'Cách đi quân, xoay bàn và các nút' }]),
  );
}

function renderPuzzles() {
  const solved = store.read('puzzles') || {};
  const card = (title, moves) => make('section', { className: 'card' }, make('h2', { textContent: title }),
    make('div', { className: 'grid' }, ...PUZZLES.flatMap((puzzle, i) => {
      if (puzzle.moves !== moves) return [];
      const stars = solved[i] || 0;
      const button = make('button', { type: 'button', className: stars ? 'solved' : '', textContent: i + 1 },
        make('small', { textContent: '★'.repeat(stars) }));
      button.setAttribute('aria-label', `Câu ${i + 1}, ${stars ? `đã giải, ${stars} sao` : 'chưa giải'}`);
      button.addEventListener('click', () => openPuzzle(i));
      return [button];
    })));
  $('puzzleList').replaceChildren(
    make('p', { textContent: `Đã giải ${Object.keys(solved).length} trên ${PUZZLES.length} câu. Giải ngay lần đầu, không cần gợi ý, được ba sao.` }),
    card('Chiếu hết trong 1 nước', 1),
    card('Chiếu hết trong 2 nước', 2),
  );
}

async function openLesson(lesson) {
  if (!await gameReady) return;
  trainer.openLesson(lesson.id === INTRO.id ? INTRO : lesson);
  showBoard();
}
async function openPuzzle(index) {
  if (!await gameReady) return;
  trainer.openPuzzle(PUZZLES[index], index);
  showBoard();
}

function showLesson(view) {
  lessonView = view;
  setText($('heading'), view.heading);
  setText($('coach'), view.text);
  setText($('verdict'), view.verdict);
  $('verdict').classList.toggle('right', view.right);
  $('steps').hidden = !view.steps;
  $('steps').replaceChildren(...(view.steps || []).map((done) => make('i', { className: done ? 'done' : '' })));
  $('learnSkip').hidden = trainer.lesson !== INTRO || view.last;
  $('learnHint').hidden = !view.canHint;
  $('learnRetry').hidden = !view.canHint && !trainer.puzzle;
  $('learnNext').hidden = !view.done;
  setText($('learnNext'), view.next);
}
function leaveIntro() {
  store.write('introSeen', true);
  leaveBoard();
}
$('learnSkip').addEventListener('click', leaveIntro);
$('learnHint').addEventListener('click', () => trainer.hint());
$('learnRetry').addEventListener('click', () => trainer.restart());
$('learnNext').addEventListener('click', () => {
  if (trainer.puzzle) {
    const next = trainer.index + 1;
    if (next < PUZZLES.length) openPuzzle(next);
    else leaveBoard();
  } else if (!trainer.next()) {
    if (trainer.lesson === INTRO) leaveIntro();
    else leaveBoard();
  }
});

// ------------------------------------------------------ past games, review ---
let reviewed = null; // the game being looked at, as stored in the history
let analysis = null; // the result of analyse()
let analysing = null; // its AbortController while it runs

function pastGames() {
  const games = store.read('history');
  return Array.isArray(games) ? games : [];
}

function renderHistory() {
  const games = pastGames();
  const date = new Intl.DateTimeFormat('vi', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const items = games.map((entry) => {
    const { player, winner, level, moves } = entry;
    const outcome = !winner ? 'Hòa' : !player ? `Phe ${TEAM_NAME[winner]} thắng` : player === winner ? 'Bạn thắng' : 'Máy thắng';
    const who = player ? `Máy, mức ${LEVEL_NAME[level]}` : 'Hai người chơi';
    const button = make('button', { type: 'button', className: 'item' },
      icon('p-k', 'solid'),
      make('span', { className: 'words' }, make('b', { textContent: `${outcome} (${entry.title.toLowerCase()})` }),
        make('small', { textContent: `${who}, ${Math.ceil(moves.length / 2)} nước, ${date.format(entry.date)}` })));
    button.addEventListener('click', async () => { if (await gameReady) openReview(entry); });
    return button;
  });
  $('historyList').replaceChildren(make('section', { className: 'card' },
    ...(items.length ? items : [make('p', { className: 'empty', textContent: 'Chưa có ván nào. Các ván chơi xong sẽ nằm ở đây để xem lại và phân tích.' })])));
}

function openReview(entry) {
  stopAnalysis();
  trainer.close();
  reviewed = entry;
  analysis = null;
  setText($('heading'), 'Xem lại');
  setText($('analyse'), 'Phân tích ván');
  $('analyse').hidden = false;
  $('counts').hidden = true;
  game.openReview(entry);
  showBoard();
}

function renderReview() {
  const { ply } = state;
  const review = game.review;
  const marks = analysis?.moves.map((move) => GRADES[move.grade].mark);
  renderMoves($('reviewMoves'), names.get(reviewed) ?? nameMoves(reviewed), ply, { marks, onPick: (to) => game.goTo(to) });
  for (const button of document.querySelectorAll('[data-go]')) {
    const forward = button.dataset.go === 'next' || button.dataset.go === 'last';
    button.disabled = forward ? ply === review.moves.length : ply === 0;
  }
  const move = ply && analysis?.moves[ply - 1];
  let note = ply === review.moves.length ? `${reviewed.title}. ${reviewed.note}` : ply ? `Sau nước ${Math.ceil(ply / 2)} của phe ${TEAM_NAME[state.turn === 'w' ? 'b' : 'w']}` : 'Đầu ván';
  if (move) note = GRADES[move.grade].label + (['best', 'good'].includes(move.grade) ? '' : `. Nên đi ${localName(move.bestSan)}`);
  if (!analysing) setText($('reviewNote'), note);
  $('balance').hidden = !analysis;
  if (analysis) {
    const score = analysis.scores[ply];
    $('balance').firstElementChild.style.width = `${50 + 50 * Math.tanh(score / 450)}%`;
    $('balance').setAttribute('aria-label', Math.abs(score) < 50 ? 'Thế cờ cân bằng' : `Phe ${score > 0 ? 'Son' : 'Chàm'} đang hơn`);
  }
}

// Vietnamese names of a finished game's moves, which the board only knows up to the current one.
const names = new WeakMap();
const localName = (san) => san.replace(/[KQRBN]/g, (letter) => ({ K: 'V', Q: 'H', R: 'X', B: 'T', N: 'M' })[letter]);
function nameMoves(entry) {
  names.set(entry, entry.moves.map(localName));
  return names.get(entry);
}

for (const button of document.querySelectorAll('[data-go]')) {
  button.addEventListener('click', () => {
    const { ply, moves } = game.review;
    game.goTo({ first: 0, back: ply - 1, next: ply + 1, last: moves.length }[button.dataset.go]);
  });
}

$('analyse').addEventListener('click', async () => {
  if (analysing) return;
  const entry = reviewed;
  const controller = analysing = new AbortController();
  $('analyse').disabled = true;
  setText($('analyse'), 'Đang phân tích');
  try {
    const found = await analyse(entry, {
      signal: controller.signal,
      onProgress: (done, total) => setText($('analyse'), `Đang phân tích ${Math.round((done / total) * 100)}%`),
    });
    analysing = null;
    analysis = found;
    $('analyse').hidden = true;
    renderCounts();
    renderReview();
  } catch (err) {
    if (controller.signal.aborted) return;
    console.error(err);
    toast('Chưa phân tích được ván này');
    setText($('analyse'), 'Phân tích ván');
  } finally {
    if (analysing === controller) analysing = null;
    $('analyse').disabled = false;
  }
});
function stopAnalysis() {
  analysing?.abort();
  analysing = null;
}

function renderCounts() {
  const first = reviewed.start.split(' ')[1] === 'w' ? 0 : 1;
  const count = (grade, side) => analysis.moves.filter((move, i) => move.grade === grade && (i + first) % 2 === side).length;
  $('counts').hidden = false;
  $('counts').replaceChildren(
    ...['', 'Son', 'Chàm'].map((text) => make('span', { textContent: text })),
    ...Object.entries(GRADES).flatMap(([grade, { label, mark }]) => [
      make('span', { textContent: mark ? `${label} ${mark}` : label }),
      make('span', { textContent: count(grade, 0) }), make('span', { textContent: count(grade, 1) }),
    ]),
  );
}

$('copyPgn').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(toPgn(reviewed, LEVEL_NAME[reviewed.level]));
    toast('Đã sao chép ván cờ dạng PGN');
  } catch {
    toast('Máy này không cho sao chép');
  }
});

// ----------------------------------------------------------------- Android ---
if (native) {
  const App = registerPlugin('App');
  App.addListener('backButton', () => { if (!goBack()) App.minimizeApp(); });
}

// ------------------------------------------------------------------- start ---
applySettings();
const firstVisit = !store.read('introSeen') && !store.read('game');
if (firstVisit) showBoard(); else open('home');

// Resolves to whether the board can be used.
const gameReady = (async () => {
  try {
    const { ChessGame } = await import('./game.js');
    await new Promise((resolve) => {
      game = new ChessGame($('board'), {
        settings,
        onChange: (next) => { onChange(next); if (next.ready) resolve(); },
        onDrag: () => trainer?.dragged(),
        onSound: play,
        onMove: (move) => { if (clock.side === move.color) clock.press(move.color); },
        onSettled: (move) => trainer.settled(move),
        // leave time for the moves still to come
        thinkTime: (ms) => (clock.limited ? Math.max(50, Math.min(ms, clock.time(game.chess.turn()) / 25 + clock.increment * 700)) : ms),
      });
      trainer = new Trainer(game, {
        onShow: showLesson,
        onLesson: (id) => store.write('learned', { ...store.read('learned'), [id]: true }),
        onPuzzle: (index, stars) => {
          const solved = store.read('puzzles') || {};
          store.write('puzzles', { ...solved, [index]: Math.max(stars, solved[index] || 0) });
        },
      });
      window.game = game; // handy for the console and for scripts on the same page
    });
    return true;
  } catch (err) {
    console.error(err);
    showBoard();
    setText($('note'), 'Máy này không mở được 3D nên chưa chơi được. Đang hiện ảnh tĩnh.');
    return false;
  }
})();
gameReady.then((ok) => {
  if (ok && firstVisit) trainer.openLesson(INTRO);
});
ads.start();
