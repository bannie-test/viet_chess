// Ties the page together: screens, the game in progress, the clock, lessons and the review.

import { Capacitor, SystemBars, SystemBarsStyle, registerPlugin } from './vendor/capacitor-core.js';
import { Ads } from './ads.js';
import { Clock, canMate, formatTime } from './clock.js';
import { INTRO, PIECE_LESSONS, RULE_LESSONS } from './lessons.js';
import { PUZZLES } from './puzzles.js';
import { GRADES, analyse, toPgn } from './review.js';
import { TEAM_NAME, nameSides, renameSides } from './materials.js';
import { createRoom, joinRoom } from './online.js';
import { Opening } from './opening.js';
import { DEFAULTS, loadSettings, renderSettings, store } from './settings.js';
import { Sound } from './sound.js';
import { FILE_NAME, writeMove } from './spoken.js';
import { Trainer } from './trainer.js';
import { VoiceMoves, findEars } from './voice.js';

const $ = (id) => document.getElementById(id);
const LEVEL_NAME = { de: 'Dễ', vua: 'Vừa', kho: 'Khó', ratkho: 'Rất khó' };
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
const SCREENS = ['home', 'room', 'settings', 'learn', 'puzzles', 'history'];
let trail = []; // open screens, the visible one last; empty when the board is showing

function showTrail() {
  const top = trail.at(-1);
  for (const id of SCREENS) $(id).hidden = id !== top;
  $('app').inert = !!top || !window.opening.revealed;
  if (top) voice?.stop();
  runClock();
}
function open(id) {
  ({ home: renderHome, room: renderRoom, settings: showSettings, learn: renderLessons, puzzles: renderPuzzles, history: renderHistory })[id]();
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
  if (state.remote && state.result) leaveRoom(); // a game still going on can be returned to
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
  const { material } = settings;
  Object.assign(document.documentElement.dataset, { theme: dark ? 'toi' : 'sang', material });
  nameSides(material);
  for (const el of document.querySelectorAll('[data-side]')) el.textContent = TEAM_NAME[el.dataset.side];
  for (const img of document.querySelectorAll('[data-board]')) if (!img.src.endsWith(`ban-co-${material}.webp`)) img.src = `ban-co-${material}.webp`;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim();
  showBars();
  sound.volume = settings.volume / 100;
  ads.setMuted(!settings.volume);
  game?.configure(settings);
}
darkPhone.addEventListener('change', applySettings);

// The opening screen is bright whatever the theme.
function showBars() {
  const bright = !window.opening?.revealed || document.documentElement.dataset.theme === 'sang';
  if (native) SystemBars.setStyle({ style: bright ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => {});
}

function showSettings() {
  renderSettings($('settingsList'), $('settingsIndex'), settings, (key, value) => {
    settings = { ...settings, [key]: value };
    store.write('settings', settings);
    applySettings();
    if (key === 'volume') sound.play('move');
    if (key === 'voice') renderMic();
  }, { voice: voiceGuide() });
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

const SOUND_SETTING = {
  select: 'soundMove', move: 'soundMove', capture: 'soundMove', promote: 'soundMove', check: 'soundCheck', end: 'soundEnd', time: 'soundTime',
};
const VIBRATION = { move: 12, capture: 28, check: [25, 50, 25], end: [40, 60, 90], time: 30 };
// acted: the sound was already part of an attack or of the checkmate scene
function play(name, acted = false) {
  if (settings[SOUND_SETTING[name]] && !acted) sound.play(name);
  // browsers complain about vibrating before the first touch
  if (VIBRATION[name] && settings.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(VIBRATION[name]);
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
  voice?.sync();
  renderMic();
  $('seal').hidden = !state.stamp || $('result').open;
  setText($('sealNote'), state.stamp);
  renderSeats();
  if (state.mode === 'play') renderPlay();
  if (state.mode === 'view') renderReview();
}

function renderPlay() {
  setText($('heading'), roomHeading());
  setText($('title'), state.title);
  setText($('note'), state.note);
  $('undo').disabled = !state.canUndo;
  $('hint').disabled = !state.canHint;
  $('draw').disabled = $('resign').disabled = !state.ready || !!state.result || (!state.moves.length && !state.remote);
  renderMoves($('moves'), state.moves, state.moves.length);
  renderOffer();
  runClock();
  if (!state.ready || !playing) return;
  if (!state.result) {
    recorded = false;
    if (!state.remote) saveGame();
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
    const { player, level, online } = state.mode === 'view' ? reviewed : { ...state, online: state.remote };
    const name = !player ? `Phe ${TEAM_NAME[color]}` : player === color ? 'Bạn' : online ? 'Đối thủ' : `Máy (${LEVEL_NAME[level]})`;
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
// Online it is the server's clock, which waits for nobody; see showTime().
function runClock() {
  if (state.remote) {
    if (state.result) clock.stop();
    clearInterval(ticking);
    if (clock.side && state.mode === 'play' && !trail.length) ticking = setInterval(tick, 100);
    return;
  }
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
  if (state.remote) {
    if (performance.now() - timeAsked > 1000) { timeAsked = performance.now(); match?.refresh(); }
    return;
  }
  const winner = expired === 'w' ? 'b' : 'w';
  game.finish(canMate(game.chess, winner)
    ? { title: 'Hết giờ', note: `Phe ${TEAM_NAME[winner]} thắng`, winner }
    : { title: 'Hòa cờ', note: `Phe ${TEAM_NAME[expired]} hết giờ, bên kia không đủ quân để thắng`, winner: null });
}

document.addEventListener('visibilitychange', () => {
  runClock();
  if (!document.hidden) match?.refresh();
  if (document.hidden) voice?.stop();
  if (document.hidden && !state.remote && state.mode === 'play' && state.ready && !state.result) saveGame();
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
  const { remote } = state;
  const again = remote && store.read('room')?.recorded === match?.shown; // opened again after it ended
  const entry = {
    ...game.save(), ended: undefined, title, note, winner, date: Date.now(),
    time: [clock.minutes, clock.increment], online: remote || undefined,
  };
  if (remote) store.write('room', { ...match.seat, recorded: match.shown });
  else store.remove('game');
  if ((!remote || entry.moves.length > 1) && !again) store.write('history', [entry, ...pastGames()].slice(0, HISTORY_SIZE));
  $('toReview').hidden = remote && entry.moves.length < 2;
  setText($('resultTitle'), title);
  setText($('resultNote'), note);
  $('rematch').textContent = entry.player ? 'Đấu lại, đổi bên' : 'Đấu lại';
  // let the last move be seen first
  setTimeout(() => { if (state.result && state.mode === 'play' && !trail.length && !$('result').open) { $('result').showModal(); $('seal').hidden = true; } }, 900);
}

async function startGame({ player, level, minutes, increment }) {
  if (state.mode === 'play' && state.result) await ads.betweenGames(); // only after a finished game
  trainer.close();
  clock = new Clock({ minutes, increment });
  game.brisk = clock.limited;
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
  game.brisk = clock.limited;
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
  if (state.remote) {
    const lost = state.moves.length > 1;
    if (await ask(lost ? 'Đầu hàng?' : 'Hủy ván?', lost ? 'Đối thủ sẽ thắng ván này.' : 'Hai bên chưa cùng đi nên không tính thắng thua.', lost ? 'Đầu hàng' : 'Hủy ván', 'Chơi tiếp')) match?.act('resign');
    return;
  }
  const side = state.player || state.turn;
  const winner = side === 'w' ? 'b' : 'w';
  if (!await ask('Đầu hàng?', `Phe ${TEAM_NAME[winner]} sẽ thắng ván này.`, 'Đầu hàng', 'Chơi tiếp')) return;
  game.finish({ title: 'Đầu hàng', note: `Phe ${TEAM_NAME[winner]} thắng`, winner });
});

$('draw').addEventListener('click', async () => {
  if (state.remote) {
    if (state.moves.length - drawAsked < 10) { toast('Bạn vừa xin hòa. Hãy đi thêm vài nước rồi xin lại.'); return; }
    if (!await ask('Xin hòa?', 'Đối thủ sẽ được hỏi có đồng ý không.', 'Xin hòa', 'Chơi tiếp') || !match) return;
    drawAsked = state.moves.length;
    match.act('draw');
    return;
  }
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
  if (state.remote && choice === 'rematch') {
    match?.act('rematch');
    return;
  }
  if (state.remote && choice) leaveRoom();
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

// ------------------------------------------------------------ online rooms ---
let match = null; // the room this player is in
let Match = null; // the class; it needs the game, which is loaded later
let timeAsked = 0;

function enterRoom(seat) {
  store.write('room', { ...seat, recorded: store.read('room')?.recorded });
  match = new Match(game, seat, {
    onStart: (view) => {
      trainer.close();
      stopAnalysis();
      clock = new Clock(view);
      warned = false;
      drawAsked = -Infinity;
      playing = true;
      recorded = false;
      if ($('result').open) $('result').close();
    },
    onView: showRoom,
    onGone: () => {
      const inUse = match?.onBoard || trail.at(-1) === 'room';
      match = null;
      store.remove('room');
      if (inUse) { toast('Phòng này không còn nữa'); open('home'); } else if (trail.at(-1) === 'home') renderHome();
    },
    onConnection: (connected) => {
      if (match?.onBoard) setText($('heading'), roomHeading());
      setText($('roomStatus'), connected ? 'Đang chờ bạn vào phòng. Ván sẽ tự mở.' : 'Mất kết nối, đang thử lại');
    },
  });
}

function roomHeading() {
  if (!state.remote || !match?.view) return '';
  return match.room.connected ? `Phòng ${match.view.code}` : 'Đang kết nối lại';
}

let roomStatus = null; // the room's status last time
function showRoom(view) {
  const before = roomStatus;
  roomStatus = view.status;
  if (view.status === 'waiting') {
    if (!before && trail.at(-1) === 'home') renderHome();
    return;
  }
  if (!match.onBoard) {
    if (before === 'waiting') { // the friend has come
      play('move');
      document.querySelector('dialog[open]')?.close();
      openMatch();
    } else {
      if (view.closed) leaveRoom();
      if (trail.at(-1) === 'home') renderHome();
    }
    return;
  }
  showTime(view);
  renderOffer();
}

// Sets the clock by the server's, unless it has not got this player's move yet.
function showTime(view) {
  if (!clock.limited || view.moves.length < state.moves.length) return;
  clock.stop();
  clock.left = { ...view.left };
  if (view.running) clock.start(view.running);
  renderClocks();
  runClock();
}

function openMatch() {
  match.show();
  showBoard();
  showTime(match.view);
  renderOffer();
}

// Leaves for good. A game still going on is lost.
function leaveRoom() {
  match?.leave();
  match = null;
  roomStatus = null;
  store.remove('room');
}

function renderRoom() {
  const { code, minutes, increment, you } = match.view;
  $('roomCode').textContent = code;
  const time = minutes ? `${minutes} phút mỗi bên${increment ? `, cộng ${increment} giây mỗi nước` : ''}` : 'không tính giờ';
  $('roomNote').textContent = `Bạn cầm quân ${TEAM_NAME[you]}, ${time}`;
}

$('roomShare').addEventListener('click', async () => {
  const text = `Vào chơi cờ với tôi trong Cờ vua 3d - trang phục dân gian. Chọn "Bạn bè, qua mạng" rồi nhập mã phòng ${match.view.code}`;
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
    await navigator.clipboard.writeText(text);
    toast('Đã sao chép lời mời, hãy dán vào tin nhắn');
  } catch (err) {
    if (err.name !== 'AbortError') toast(`Máy này không cho sao chép. Hãy đọc mã ${match.view.code} cho bạn của bạn.`);
  }
});
$('roomLeave').addEventListener('click', () => { leaveRoom(); open('home'); });

// The question or news at the foot of the board: [text, yes, action, no, action]
function offer() {
  const { view } = match;
  const rival = view.you === 'w' ? 'b' : 'w';
  const leave = ['Rời phòng', () => { leaveRoom(); open('home'); }];
  if (view.status === 'playing' && !state.result) {
    if (view.draw === rival) return ['Đối thủ xin hòa', 'Đồng ý hòa', () => match.act('draw'), 'Từ chối', () => match.act('decline')];
    if (view.away >= 120) return ['Đối thủ đã rời hơn 2 phút', state.moves.length > 1 ? 'Nhận thắng' : 'Hủy ván', () => match.act('claim')];
    if (view.draw === view.you) return ['Đã xin hòa, chờ đối thủ trả lời'];
    if (view.away >= 30) return ['Đối thủ đang mất kết nối'];
    return null;
  }
  if (!state.result) return null;
  if (view.closed || match.broken) return ['Đối thủ đã rời phòng', null, null, ...leave];
  if (view.rematch === view.you) return ['Đang chờ đối thủ nhận đấu lại', null, null, ...leave];
  return [view.rematch === rival ? 'Đối thủ muốn đấu lại' : 'Đấu thêm ván nữa?', 'Đấu lại, đổi bên', () => match.act('rematch'), ...leave];
}
let offered = null;
function renderOffer() {
  offered = state.remote && state.mode === 'play' && match?.view && !state.promoting && !state.confirming ? offer() : null;
  $('offer').hidden = !offered;
  if (!offered) return;
  const [text, yes, , no] = offered;
  setText($('offerText'), text);
  setText($('offerYes'), yes ?? '');
  setText($('offerNo'), no ?? '');
  $('offerYes').hidden = !yes;
  $('offerNo').hidden = !no;
  $('rematch').disabled = !state.result || !!match.view.closed;
}
$('offerYes').addEventListener('click', () => offered?.[2]());
$('offerNo').addEventListener('click', () => offered?.[4]());

// Runs a request for a room with its button off, and enters the room it gives.
async function requestRoom(button, request) {
  if (button.disabled) return;
  if (!await gameReady) { toast('Máy này không mở được 3D nên chưa chơi được'); return; }
  button.disabled = true;
  try {
    const view = await request();
    if (view.error) {
      toast({
        not_found: 'Không thấy phòng này. Hãy xem lại mã, hoặc bảo bạn của bạn tạo phòng mới.',
        full: 'Phòng này đã đủ hai người',
      }[view.error] ?? 'Chưa mở được phòng, hãy thử lại');
      return;
    }
    enterRoom({ id: view.id, token: view.token });
    match.view = view;
    roomStatus = view.status;
    if (view.status === 'waiting') open('room');
    else openMatch();
  } catch (err) {
    console.info('Could not get a room:', err.message);
    toast('Chưa kết nối được. Hãy kiểm tra mạng rồi thử lại.');
  } finally {
    button.disabled = false;
  }
}

// False when the player would rather stay in the room.
async function mayLeaveRoom() {
  if (!match) return true;
  const { status, moves } = match.view ?? {};
  const note = status === 'waiting' ? 'Mã phòng cũ sẽ không dùng được nữa.' : moves?.length > 1 ? 'Ván đang chơi sẽ tính là bạn thua.' : 'Ván đang chơi sẽ bị hủy.';
  if (status !== 'over' && !await ask('Rời phòng đang mở?', note, 'Rời phòng', 'Ở lại')) return false;
  leaveRoom();
  renderHome();
  return true;
}

$('join').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!await mayLeaveRoom()) return;
  $('joinCode').blur();
  await requestRoom($('join').querySelector('button'), () => joinRoom($('joinCode').value));
});

// -------------------------------------------------------------------- home ---
const setup = $('setup');

function renderHome() {
  const choice = { opponent: 'may', level: 'vua', color: 'w', time: '0+0', ...store.read('setup') };
  for (const [name, value] of Object.entries(choice)) if (setup.elements[name]) setup.elements[name].value = value;
  showSetup();
  if (match?.view) {
    const { code, status, moves } = match.view;
    $('resume').hidden = false;
    setText($('resumeTitle'), `Vào lại phòng ${code}`);
    $('resumeNote').textContent = status === 'waiting' ? 'Đang chờ bạn vào phòng' : status === 'over' ? 'Ván đã xong' : `Đang chơi, đã đi ${Math.ceil(moves.length / 2)} nước`;
    return;
  }
  setText($('resumeTitle'), 'Chơi tiếp');
  const saved = store.read('game');
  const going = !!saved?.moves?.length;
  $('resume').hidden = !going;
  if (going) {
    const who = saved.player ? `Đấu máy, mức ${LEVEL_NAME[saved.level]}` : 'Hai người chơi';
    $('resumeNote').textContent = `${who}, đã đi ${Math.ceil(saved.moves.length / 2)} nước`;
  }
}
function showSetup() {
  const opponent = setup.elements.opponent.value;
  $('levelField').hidden = opponent !== 'may';
  $('colorField').hidden = opponent === 'nguoi';
  $('join').hidden = opponent !== 'mang';
  setText($('start'), opponent === 'mang' ? 'Tạo phòng' : 'Chơi');
}
setup.addEventListener('change', () => {
  showSetup();
  store.write('setup', Object.fromEntries(new FormData(setup)));
});
setup.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!await gameReady) { toast('Máy này không mở được 3D nên chưa chơi được'); return; }
  const { opponent, level, color, time } = Object.fromEntries(new FormData(setup));
  const online = opponent === 'mang';
  if (!await mayLeaveRoom()) return;
  if (!online && !$('resume').hidden && !await ask('Bỏ ván đang chơi?', 'Ván đang chơi dở sẽ không được lưu.', 'Chơi ván mới', 'Giữ ván cũ')) return;
  const [minutes, increment] = time.split('+').map(Number);
  const side = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
  if (online) {
    await requestRoom($('start'), () => createRoom(side, minutes, increment));
    return;
  }
  startGame({ player: opponent === 'nguoi' ? null : side, level, minutes, increment });
});
$('resume').addEventListener('click', async () => {
  if (!await gameReady) return;
  if (!match?.view) resumeGame();
  else if (match.view.status === 'waiting') open('room');
  else openMatch();
});

// ------------------------------------------------------- the privacy policy ---
// Shown in the game itself. The text is that of quyen-rieng-tu.html, which the store links to.
$('toPrivacy').addEventListener('click', async (event) => {
  event.preventDefault();
  const { href } = event.currentTarget;
  if (!$('privacyText').childElementCount) {
    try {
      const page = new DOMParser().parseFromString(await (await fetch(href)).text(), 'text/html').querySelector('main');
      page.querySelectorAll('.back, h1').forEach((node) => node.remove());
      page.querySelectorAll('a').forEach((link) => Object.assign(link, { target: '_blank', rel: 'noopener' }));
      $('privacyText').replaceChildren(...page.children);
    } catch { location.href = href; return; }
  }
  if (!$('privacy').open) $('privacy').showModal();
  $('privacyText').scrollTop = 0;
});
$('privacyClose').addEventListener('click', () => $('privacy').close());

// ---------------------------------------------------------- moves by voice ---
let voice = null; // exists once the board is ready, where speech can be recognised

function renderMic() {
  $('mic').hidden = !voice || !settings.voice || state.mode !== 'play' || clock.limited || !!state.result;
  $('mic').disabled = !voice?.active && !game?.canPlay;
  if ($('mic').hidden) voice?.stop();
}

function showVoice(view) {
  const asking = !!voice?.asked;
  $('mic').classList.toggle('listening', !!view?.listening);
  $('mic').setAttribute('aria-pressed', String(!!view));
  $('confirmEars').hidden = !asking || !view?.listening;
  $('voice').hidden = !view || asking;
  if (!view || asking) return;
  $('voice').classList.toggle('listening', view.listening);
  setText($('voiceText'), view.text);
  setText($('voiceHeard'), view.heard ? `"${view.heard}"` : '');
  $('voiceMoves').replaceChildren(...view.moves.map((move) => {
    const button = make('button', { type: 'button', className: 'plain-button', textContent: writeMove(move) });
    button.addEventListener('click', () => voice.pick(move));
    return button;
  }));
}

$('mic').addEventListener('click', async () => {
  if (voice.active) { voice.stop(); return; }
  if (!store.read('voiceAgreed')) {
    const note = 'Lời bạn nói do dịch vụ nhận giọng nói của máy xử lý, thường là của Google, và có thể được gửi qua mạng. Game không thu và không lưu âm thanh.';
    if (!await ask('Dùng micrô để đi quân?', note, 'Dùng micrô', 'Để sau')) return;
    store.write('voiceAgreed', true);
  }
  sound.hush();
  voice.start();
});
$('voiceClose').addEventListener('click', () => voice.stop());

function voiceGuide() {
  const row = (say, about) => make('li', {}, make('b', { textContent: say }), ` ${about}`);
  return make('details', { className: 'guide' }, make('summary', { textContent: 'Cách nói' }), make('ul', {},
    row('Mã F3', 'tên quân rồi tới ô đến'),
    row('E2 E4', 'ô đi rồi tới ô đến'),
    row('Tượng ăn C6', 'ăn quân'),
    row('Mã B D2', 'thêm cột khi có hai quân cùng đi được'),
    row('Nhập thành gần, nhập thành xa', ''),
    row('E8 phong Hậu', 'phong cấp')),
  make('p', { textContent: 'Chữ B, C, D, E, G nghe gần giống nhau. Nếu máy hay nghe nhầm, hãy gọi cột bằng tên, ví dụ "Mã Phúc ba":' }),
  make('p', { className: 'names' }, ...Object.entries(FILE_NAME).map(([file, name]) => make('span', {}, make('b', { textContent: file.toUpperCase() }), name))));
}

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
  setText($('coach'), renameSides(view.text));
  setText($('verdict'), renameSides(view.verdict));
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
    const outcome = !winner ? 'Hòa' : !player ? `Phe ${TEAM_NAME[winner]} thắng` : player === winner ? 'Bạn thắng' : entry.online ? 'Đối thủ thắng' : 'Máy thắng';
    const who = entry.online ? 'Bạn bè, qua mạng' : player ? `Máy, mức ${LEVEL_NAME[level]}` : 'Hai người chơi';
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
  let note = ply === review.moves.length ? renameSides(`${reviewed.title}. ${reviewed.note}`) : ply ? `Sau nước ${Math.ceil(ply / 2)} của phe ${TEAM_NAME[state.turn === 'w' ? 'b' : 'w']}` : 'Đầu ván';
  if (move) note = GRADES[move.grade].label + (['best', 'good'].includes(move.grade) ? '' : `. Nên đi ${localName(move.bestSan)}`);
  if (!analysing) setText($('reviewNote'), note);
  $('balance').hidden = !analysis;
  if (analysis) {
    const score = analysis.scores[ply];
    $('balance').firstElementChild.style.width = `${50 + 50 * Math.tanh(score / 450)}%`;
    $('balance').setAttribute('aria-label', Math.abs(score) < 50 ? 'Thế cờ cân bằng' : `Phe ${TEAM_NAME[score > 0 ? 'w' : 'b']} đang hơn`);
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
    ...['', TEAM_NAME.w, TEAM_NAME.b].map((text) => make('span', { textContent: text })),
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
{
  const chosen = store.read('setup') ?? {};
  const setSide = (side) => store.write('setup', { ...store.read('setup'), opponent: side ? 'may' : 'nguoi', ...(side && { color: side }) });
  window.opening = new Opening($('opening'), { // like window.game, handy for scripts
    material: settings.material,
    side: chosen.opponent === 'nguoi' ? null : chosen.color === 'b' ? 'b' : 'w',
    onMaterial: (material) => {
      settings = { ...settings, material };
      store.write('settings', settings);
      applySettings();
    },
    onSide: (side) => { setSide(side); if (trail.at(-1) === 'home') renderHome(); },
    onDrum: (late) => { if (settings.volume) sound.drum(late); },
    onLeave: () => { showTrail(); showBars(); },
  });
}
const firstVisit = !store.read('introSeen') && !store.read('game');
if (firstVisit) showBoard(); else open('home');

// Resolves to whether the board can be used.
const gameReady = (async () => {
  try {
    const { ChessGame } = await import('./game.js');
    ({ Match } = await import('./match.js'));
    await new Promise((resolve) => {
      game = new ChessGame($('board'), {
        settings,
        onChange: (next) => { onChange(next); if (next.ready) resolve(); },
        onDrag: () => trainer?.dragged(),
        onSound: play,
        onTone: (name, volume, scene) => { if (settings[scene === 'mate' ? 'soundEnd' : 'soundMove']) sound.tone(name, volume, true); },
        onHush: () => sound.hush(),
        onMove: (move) => {
          if (clock.side === move.color) clock.press(move.color);
          if (!game.remote) return;
          if (game.chess.history().length > 1 && !game.result) clock.start(game.chess.turn()); // until the server's answer
          match?.moved(move);
        },
        onSettled: (move) => { if (game.remote) match?.settled(); else trainer.settled(move); },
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
      findEars(native ? registerPlugin('Voice') : null).then((ears) => {
        if (!ears) return;
        voice = new VoiceMoves(game, ears, { settings: () => settings, onView: showVoice });
        renderMic();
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
  const seat = store.read('room');
  if (ok && seat && !match) enterRoom(seat);
});
ads.start();
