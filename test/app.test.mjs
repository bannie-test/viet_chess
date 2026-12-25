// Plays the real page in a browser. Run with: npm test
import assert from 'node:assert/strict';
import { createReadStream, existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { chromium } from 'playwright';
import { startRoomServer } from './helpers/room-server.mjs';

const ROOT = new URL('../www/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
let server, base, browser;

before(async () => {
  server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
    const file = join(ROOT, path);
    if (!file.startsWith(ROOT) || !existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
});
after(async () => { await browser?.close(); server?.close(); });

const ROOMS = 'https://ugaayfmivphukflgbhfb.supabase.co/';

// Answers the page's room requests from the test server. rooms: { server, live }
async function connect(context, rooms) {
  await context.route(ROOMS + '**', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop();
    return route.fulfill({ json: await rooms.server.rpc(name, route.request().postDataJSON()) });
  });
  await context.routeWebSocket(/\/realtime\/v1\/websocket/, (socket) => {
    if (!rooms.live) { socket.close(); return; }
    let joined = null;
    const stop = rooms.server.onSent(({ topic, event, payload }) => {
      if (joined === `realtime:${topic}`) socket.send(JSON.stringify({ topic: joined, event: 'broadcast', ref: null, payload: { type: 'broadcast', event, payload } }));
    });
    socket.onClose(stop);
    socket.onMessage((text) => {
      const { topic, event, ref } = JSON.parse(text);
      if (event === 'phx_join') joined = topic;
      socket.send(JSON.stringify({ topic, event: 'phx_reply', ref, payload: { status: 'ok', response: {} } }));
    });
  });
}

// Opens the game and hands `play` some helpers; also fails on page errors and requests to other hosts.
async function open(options, play) {
  const { init, rooms, store = {}, start = 'may', opening, voice, ...page } = options;
  const context = await browser.newContext({ locale: 'vi-VN', ...page });
  // keep what the page stores across reloads, but begin with `store`
  await context.addInitScript((values) => {
    if (sessionStorage.getItem('begun')) return;
    sessionStorage.setItem('begun', '1');
    for (const [key, value] of Object.entries(values)) localStorage.setItem(key, JSON.stringify(value));
  }, { introSeen: true, ...store });
  if (init) await context.addInitScript(init);
  if (rooms) await connect(context, rooms);
  if (voice) { // the feature is hidden for now, but kept working
    const config = await readFile(join(ROOT, 'config.js'), 'utf8');
    await context.route('**/config.js', (route) => route.fulfill({ contentType: 'text/javascript', body: config.replace('VOICE = { enabled: false }', 'VOICE = { enabled: true }') }));
  }
  const p = await context.newPage();
  const problems = [];
  p.on('pageerror', (err) => problems.push(err.message));
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GL Driver|GPU stall/.test(m.text())) problems.push(m.text()); });
  p.on('request', (r) => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(base) && !(rooms && r.url().startsWith(ROOMS))) problems.push('external ' + r.url()); });
  const loaded = () => p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 20000 });
  // beats the drum of the opening screen, and does not wait for it
  const ready = async () => { await loaded(); await p.click('.drum'); await p.evaluate(() => opening.close()); };
  await p.goto(base);
  if (opening) await loaded(); else await ready();
  const choose = (name, value) => p.check(`#setup input[name=${name}][value="${value}"]`, { force: true });
  if (start) { await choose('opponent', start); await p.click('#start'); }
  const moves = () => p.evaluate(() => game.chess.history());
  const note = () => p.textContent('#note');
  const idle = () => p.waitForFunction(() => !game.moving && !game.worker && (game.mode !== 'play' || !game.player || game.result || game.chess.turn() === game.player), null, { timeout: 20000 });
  const tap = async (...squares) => { for (const s of squares) await p.evaluate((sq) => game.tap(sq), s); };
  const load = (fen) => p.evaluate((f) => game.loadFen(f), fen);
  // plays a move by hand, like 'e2e4' or 'e7e8q'
  const go = async (text) => {
    await tap(text.slice(0, 2), text.slice(2, 4));
    if (text[4]) await p.click(`[data-promote=${text[4]}]`);
    await p.waitForFunction(() => !game.moving);
  };
  // every model on the board stands where the rules say it does
  const inSync = () => p.evaluate(() => {
    const squares = game.chess.board().flat().filter(Boolean);
    return squares.length === game.pieces.size && squares.every((s) => {
      const piece = game.pieces.get(s.square)?.userData;
      return piece && piece.type === s.type && piece.color === s.color;
    });
  });
  const saved = (key) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  await play({ p, moves, note, idle, tap, go, load, inSync, ready, choose, saved });
  assert.deepEqual(problems, []);
  await context.close();
}

const NEAR_MATE = '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1';

describe('game', { concurrency: 3 }, () => {
  test('plays the computer and takes back, also while it is thinking', () => open({}, async ({ p, moves, note, idle, tap, inSync }) => {
    await tap('e2');
    assert.equal(await note(), 'Tốt E2: chọn ô có dấu xanh');
    await tap('e4');
    await p.waitForFunction(() => document.getElementById('note').textContent === 'Máy đang nghĩ');
    await idle();
    assert.equal((await moves()).length, 2);
    await p.click('#undo');
    assert.equal((await moves()).length, 0);
    await tap('d2', 'd4');
    await p.waitForFunction(() => game.worker);
    await p.click('#undo');
    await p.waitForTimeout(1500);
    assert.equal((await moves()).length, 0);
    assert.ok(await inSync());
  }));

  test('offers to resume the game after a restart, with its level and clock', () => open({ start: null }, async ({ p, moves, idle, tap, inSync, ready, choose }) => {
    assert.ok(!(await p.isVisible('#resume')));
    await choose('level', 'de');
    await choose('time', '5+0');
    await p.click('#start');
    await tap('g1', 'f3');
    await idle();
    const before = await moves();
    await p.reload();
    await ready();
    await p.click('#resume');
    assert.deepEqual(await moves(), before);
    assert.ok(await inSync());
    assert.equal(await p.textContent('#seatTop b'), 'Máy (Dễ)');
    assert.match(await p.textContent('#seatBottom time'), /^4:\d\d$|^5:00$/);
    // starting over asks first
    await p.click('#leave');
    await p.click('#start');
    await p.click('#questionNo');
    assert.ok(await p.isVisible('#home'));
    await p.click('#start');
    await p.click('#questionYes');
    await p.waitForFunction(() => !game.chess.history().length);
  }));

  test('lets the computer move first if the app was closed on its turn', () => open(
    { start: null, store: { game: { start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ['e4'], player: 'w', level: 'de' } } },
    async ({ p, moves, idle }) => { await p.click('#resume'); await idle(); assert.equal((await moves()).length, 2); },
  ));

  test('gives a legal hint without playing it', () => open({}, async ({ p, moves, note }) => {
    await p.click('#hint');
    await p.waitForFunction(() => game.hint, null, { timeout: 15000 });
    assert.match(await note(), /^Gợi ý: (Tốt|Mã) [A-H][12] đến [A-H][34]$/);
    assert.equal((await moves()).length, 0);
  }));

  test('castles, captures en passant and promotes', () => open({ start: 'nguoi' }, async ({ p, note, go, load, inSync }) => {
    await load('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    await go('e1g1'); await go('e8c8');
    assert.ok(await inSync());
    await load('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
    await go('e5d6');
    assert.ok(await inSync());
    await load('3nk3/2P5/8/8/8/8/8/4K3 w - - 0 1');
    await go('c7d8n');
    assert.ok(await inSync());
    assert.ok(!(await p.isVisible('#promotion')));
    await load('7k/8/5KQ1/8/8/8/8/8 w - - 0 1');
    await go('g6f7');
    assert.equal(await note(), 'Phe Chàm hết nước đi');
  }));

  test('records a finished game, reviews and analyses it, and rematches with colours swapped', () => open({}, async ({ p, go, load, idle, saved, moves }) => {
    await load(NEAR_MATE);
    await go('a1a8');
    await p.waitForSelector('#result[open]');
    assert.equal(await p.textContent('#resultTitle'), 'Chiếu hết');
    assert.equal(await p.textContent('#resultNote'), 'Phe Son thắng');
    assert.equal(await saved('game'), null);
    assert.equal((await saved('history')).length, 1);
    await p.click('#toReview');
    await p.click('[data-go=first]');
    assert.deepEqual(await moves(), []);
    await p.click('[data-go=next]');
    await p.waitForFunction(() => !game.moving);
    assert.deepEqual(await moves(), ['Ra8#']);
    await p.click('#analyse');
    await p.waitForSelector('#counts:not([hidden])', { timeout: 15000, state: 'attached' });
    assert.equal(await p.textContent('#reviewNote'), 'Nước hay nhất');
    await p.click('#leave');
    assert.match(await p.textContent('#historyList'), /Bạn thắng/);
    // another game, then swap sides
    await p.click('#history [data-back]');
    await p.click('#start');
    await load(NEAR_MATE);
    await go('a1a8');
    await p.click('#rematch');
    await p.waitForFunction(() => game.player === 'b' && game.chess.history().length === 1, null, { timeout: 15000 });
    await idle();
    assert.equal(await p.textContent('#seatBottom b'), 'Bạn');
  }));

  test('resigns and agrees a draw after asking', () => open({ start: 'nguoi' }, async ({ p, go, saved }) => {
    await go('e2e4');
    await p.click('#resign');
    await p.click('#questionNo');
    assert.equal(await p.evaluate(() => game.result), null);
    await p.click('#draw');
    await p.click('#questionYes');
    await p.waitForSelector('#result[open]');
    assert.equal(await p.textContent('#resultNote'), 'Hai bên đồng ý hòa');
    await p.click('#rematch');
    await p.waitForFunction(() => !game.result);
    await go('e2e4');
    await p.click('#resign');
    await p.click('#questionYes');
    await p.waitForSelector('#result[open]');
    assert.equal(await p.textContent('#resultNote'), 'Phe Son thắng');
    assert.deepEqual((await saved('history')).map((g) => g.winner), ['w', null]);
  }));

  test('the computer answers a draw offer by the position', () => open({}, async ({ p, load }) => {
    await load('q3k3/8/8/8/8/8/8/4K3 w - - 0 1'); // it is winning
    assert.equal(await p.evaluate(() => game.offerDraw()), false);
    await load('4k3/8/8/8/8/8/8/Q3K3 w - - 0 1'); // it is losing
    assert.equal(await p.evaluate(() => game.offerDraw()), true);
  }));

  test('loses on time, and the clock waits while another screen is open', () => open({ start: null }, async ({ p, go, choose }) => {
    await choose('opponent', 'nguoi');
    await choose('time', '1+0');
    await p.click('#start');
    assert.equal(await p.textContent('#seatBottom time'), '1:00');
    await go('e2e4');
    await p.waitForFunction(() => /^0:5[0-8]$/.test(document.querySelector('#seatTop time').textContent), null, { timeout: 8000 });
    await p.click('.bar [data-open=settings]');
    const before = await p.textContent('#seatTop time');
    await p.waitForTimeout(1500);
    assert.equal(await p.textContent('#seatTop time'), before);
    await p.click('#settings [data-back]');
    await p.evaluate(() => { const now = performance.now.bind(performance); performance.now = () => now() + 60000; });
    await p.waitForSelector('#result[open]');
    assert.equal(await p.textContent('#resultTitle'), 'Hết giờ');
    assert.equal(await p.textContent('#resultNote'), 'Phe Son thắng');
  }));

  test('settings take effect and are remembered', () => open({ start: 'nguoi' }, async ({ p, go, tap, moves, load, inSync, ready }) => {
    await p.click('.bar [data-open=settings]');
    for (const key of ['confirm', 'autoQueen', 'flip', 'targets']) await p.click(`[data-setting=${key}]`);
    await p.check('input[name=set-theme][value=sang]', { force: true });
    await p.check('input[name=set-material][value=gom]', { force: true });
    await p.check('input[name=set-speed][value=tat]', { force: true });
    await p.click('#settings [data-back]');
    await tap('e2', 'e4');
    assert.equal(await p.textContent('#confirmText'), 'Tốt E2 đến E4?');
    assert.deepEqual(await moves(), []);
    await p.click('#confirmNo');
    assert.ok(!(await p.isVisible('#confirm')));
    await tap('e2', 'e4');
    await p.click('#confirmYes');
    assert.deepEqual(await moves(), ['e4']);
    assert.equal(await p.getAttribute('#seatBottom', 'data-color'), 'b'); // the board turned round
    await load('7k/P7/8/8/8/8/8/K7 w - - 0 1');
    await tap('a7', 'a8', 'a8');
    assert.equal((await moves())[0], 'a8=Q+');
    assert.ok(await inSync());
    await p.reload();
    await ready();
    assert.equal(await p.getAttribute('html', 'data-theme'), 'sang');
    assert.equal(await p.evaluate(() => game.material), 'gom');
    await p.click('#home [data-open=settings]');
    await p.click('#resetSettings');
    assert.equal(await p.getAttribute('html', 'data-theme'), 'toi');
  }));

  test('can be played by keyboard, with reduced motion', () => open({ reducedMotion: 'reduce' }, async ({ p, moves, idle }) => {
    await p.focus('#board');
    for (const key of ['ArrowUp', 'Enter', 'ArrowUp', 'ArrowUp', 'Enter']) await p.keyboard.press(key);
    await idle();
    assert.equal((await moves())[0], 'e4');
  }));

  for (const [name, page] of Object.entries({
    phone: PHONE,
    'small phone': { ...PHONE, viewport: { width: 320, height: 568 } },
    'phone sideways': { ...PHONE, viewport: { width: 844, height: 390 } },
    tablet: { viewport: { width: 820, height: 1180 }, hasTouch: true },
    laptop: { viewport: { width: 1366, height: 768 } },
    desktop: { viewport: { width: 1920, height: 1080 } },
  })) {
    test(`fits a ${name}, also with an ad banner`, () => open(page, async ({ p }) => {
      for (const ad of ['0px', '60px']) {
        await p.evaluate((h) => document.documentElement.style.setProperty('--ad', h), ad);
        await p.waitForTimeout(150);
        const result = await p.evaluate(() => {
          const box = (el) => el.getBoundingClientRect();
          const limit = innerHeight - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ad'));
          const buttons = [...document.querySelectorAll('#app button')].filter((b) => b.offsetHeight);
          return {
            sideways: document.documentElement.scrollWidth > innerWidth,
            small: buttons.filter((b) => box(b).height < 43.9).map((b) => b.textContent),
            wide: buttons.filter((b) => box(b).right > innerWidth).map((b) => b.textContent),
            underBanner: box(document.getElementById('stage')).bottom > limit + 1 || box(document.getElementById('app')).bottom > limit + 1,
            hidden: buttons.filter((b) => !b.closest('.moves') && box(b).bottom > limit + 1).map((b) => b.textContent),
            board: box(document.getElementById('stage')).height >= 180,
          };
        });
        assert.deepEqual(result, { sideways: false, small: [], wide: [], hidden: [], underBanner: false, board: true });
      }
    }));
  }
});

describe('attacks', { concurrency: 2 }, () => {
  const TAKES = 'r3k2r/ppp2ppp/8/3q4/8/2N5/PPP2PPP/R3K2R w KQkq - 0 1';
  const theatre = (p) => p.waitForFunction(() => game.theatre, null, { timeout: 20000 });

  test('the opening screen sets the side and the material, and leads home once', () => open({ start: null, opening: true }, async ({ p, saved }) => {
    assert.ok(await p.evaluate(() => document.getElementById('home').inert || document.getElementById('app').inert));
    await p.click('.sides [data-value=b]');
    await p.click('.materials [data-value=sonmai]');
    assert.equal(await p.textContent('.sides [data-value=b]'), 'Cầm Đen');
    await p.click('.drum');
    await p.waitForFunction(() => document.getElementById('opening').hidden);
    assert.ok(await p.isChecked('#setup input[name=color][value=b]'));
    assert.equal((await saved('settings')).material, 'sonmai');
    await p.waitForFunction(() => game.material === 'sonmai');
    await p.click('#start');
    assert.match(await p.textContent('#title'), /Đỏ|Đen/);
  }));

  test('the other side can move while a move is still being shown', () => open({ start: 'nguoi' }, async ({ p, tap, moves, inSync }) => {
    await tap('e2', 'e4', 'd7', 'd5');
    assert.deepEqual(await moves(), ['e4', 'd5']);
    assert.equal(await p.evaluate(() => game.actions.size), 2);
    await tap('e4', 'd5', 'd8', 'd5'); // both take part in the move before
    assert.deepEqual(await moves(), ['e4', 'd5', 'exd5', 'Qxd5']);
    await p.waitForFunction(() => !game.moving, null, { timeout: 30000 });
    assert.ok(await inSync());
    assert.deepEqual(await p.evaluate(() => [...game.pieceLayer.children, ...game.trayLayer.children].map((x) => x.visible)), Array(32).fill(true));
  }));

  test('a game without a clock shows the attack in full, and a tap skips it', () => open({ start: 'nguoi' }, async ({ p, tap, load, inSync }) => {
    await theatre(p);
    await load(TAKES);
    await tap('c3', 'd5');
    assert.equal(await p.textContent('#title'), 'Mã ăn Hậu');
    await p.waitForFunction(() => game.cinema?.phase === 'strike' && game.zoom > 0.9, null, { timeout: 30000 });
    await p.click('#board');
    await p.waitForFunction(() => !game.moving && !game.zoom, null, { timeout: 20000 });
    assert.ok(await inSync());
    assert.equal(await p.evaluate(() => game.trayLayer.children.length), 1);
    await p.click('#undo');
    assert.ok(await inSync());
  }));

  test('against the clock the attack is short and the camera stays', () => open({ start: null }, async ({ p, choose, tap, load, moves, inSync }) => {
    await theatre(p);
    await choose('opponent', 'nguoi');
    await choose('time', '5+0');
    await p.click('#start');
    await load(TAKES);
    await p.evaluate(() => { game.prepareAttacks(game.chess.moves({ verbose: true })); });
    await p.waitForFunction(() => game.theatre.isReady({ attacker: 'ma', victim: 'hau', side: 'son' }), null, { timeout: 30000 });
    await tap('c3', 'd5');
    const length = await p.evaluate(() => { const [{ run }] = game.actions; return run.approach + run.act.dai / run.rate * 1000; });
    assert.ok(length < 1000, `took ${length} ms`);
    assert.equal(await p.evaluate(() => game.cinema), null);
    await tap('e8', 'd7');
    assert.equal((await moves()).length, 2);
    await p.waitForFunction(() => !game.moving, null, { timeout: 20000 });
    assert.ok(await inSync());
  }));

  test('checkmate is acted out before the result, and cleared for the next game', () => open({ start: 'nguoi' }, async ({ p, tap, load, inSync }) => {
    await theatre(p);
    await load(NEAR_MATE);
    await tap('a1', 'a8');
    await p.waitForFunction(() => game.mate && game.cinema === game.mate, null, { timeout: 20000 });
    assert.ok(!(await p.isVisible('#result')));
    await p.waitForSelector('#seal:not([hidden])', { timeout: 60000 });
    assert.equal(await p.textContent('#sealNote'), 'Phe Son thắng');
    await p.waitForSelector('#result[open]', { timeout: 60000 });
    await p.click('#result .stack button');
    await p.waitForFunction(() => !game.mate);
    assert.ok(await inSync());
  }));

  test('can be turned off', () => open({ start: 'nguoi', store: { settings: { attacks: false } } }, async ({ p, tap, load, inSync }) => {
    await theatre(p);
    await load(TAKES);
    await tap('c3', 'd5');
    assert.equal(await p.evaluate(() => game.cinema), null);
    await p.waitForFunction(() => !game.moving);
    assert.ok(await inSync());
  }));
});

describe('learning', { concurrency: 3 }, () => {
  test('starts with the introduction, once', () => open({ start: null, store: { introSeen: null } }, async ({ p, go, ready }) => {
    assert.match(await p.textContent('#coach'), /quân Tốt/);
    await go('d2d4'); // not the one asked for
    assert.match(await p.textContent('#verdict'), /thử lại/);
    await p.waitForFunction(() => game.canPlay);
    await go('e2e4');
    await p.click('#learnNext');
    const box = await p.locator('#board').boundingBox();
    await p.mouse.move(box.x + 200, box.y + 200);
    await p.mouse.down();
    await p.mouse.move(box.x + 260, box.y + 200, { steps: 4 });
    await p.mouse.up();
    await p.click('#learnNext');
    await p.click('#learnNext');
    assert.ok(await p.isVisible('#home'));
    await p.reload();
    await ready();
    assert.ok(await p.isVisible('#home'));
  }));

  test('every lesson can be finished', () => open({ start: null, store: { settings: { speed: 'tat' } } }, async ({ p, go, saved }) => {
    const { PIECE_LESSONS, RULE_LESSONS } = await import('../www/lessons.js');
    const lessons = [...PIECE_LESSONS, ...RULE_LESSONS];
    await p.click('[data-open=learn]');
    for (const [i, { id, steps }] of lessons.entries()) {
      await p.click(`#lessonList .item >> nth=${i}`);
      for (const step of steps) {
        if (step.goals || step.want) {
          await p.waitForFunction(() => game.canPlay);
          for (const move of step.solution) await go(move);
        }
        await p.click('#learnNext', { timeout: 5000 }).catch((err) => { throw new Error(`${id}: ${step.text}`, { cause: err }); });
      }
      assert.ok((await saved('learned'))[id], id);
    }
    assert.ok(await p.isVisible('#learn'));
  }));

  test('puzzles are solved, retried and scored', () => open({ start: null }, async ({ p, go, saved, idle }) => {
    const { PUZZLES } = await import('../www/puzzles.js');
    const two = PUZZLES.findIndex((q) => q.moves === 2);
    await p.click('[data-open=puzzles]');
    await p.click(`#puzzleList button >> nth=${two}`);
    const { line } = PUZZLES[two];
    await go(line[0]);
    await p.waitForFunction(() => game.chess.history().length === 2 && game.canPlay);
    await go(line[2]);
    assert.equal(await p.textContent('#verdict'), 'Chiếu hết!');
    assert.equal((await saved('puzzles'))[two], 3);
    await p.click('#leave');
    await p.click('#puzzleList button >> nth=0');
    const wrong = await p.evaluate((right) => {
      const m = game.chess.moves({ verbose: true }).find((x) => x.from + x.to !== right.slice(0, 4) && !x.promotion);
      return m.from + m.to;
    }, PUZZLES[0].line[0]);
    await go(wrong);
    await p.waitForFunction(() => game.canPlay);
    await p.click('#learnHint');
    await go(PUZZLES[0].line[0]);
    await idle();
    assert.equal((await saved('puzzles'))[0], 2);
  }));

  test('a long puzzle keeps the right moves after a wrong one', () => open({ start: null, store: { settings: { speed: 'tat' } } }, async ({ p, go, saved }) => {
    const { PUZZLES } = await import('../www/puzzles.js');
    for (const moves of [3, 5]) {
      const index = PUZZLES.findIndex((q) => q.moves === moves);
      const { line } = PUZZLES[index];
      if (moves === 3) await p.click('[data-open=puzzles]');
      await p.click(`#puzzleList button >> nth=${index}`);
      const fen = () => p.evaluate(() => game.chess.fen());
      const theirs = () => p.waitForFunction(() => game.canPlay);
      await go(line[0]);
      assert.match(await p.textContent('#verdict'), new RegExp(`còn ${moves - 1} nước`));
      await theirs();
      const before = await fen();
      const wrong = await p.evaluate((right) => {
        const m = game.chess.moves({ verbose: true }).find((x) => x.from + x.to !== right.slice(0, 4) && !x.promotion && !x.san.includes('#'));
        return m.from + m.to;
      }, line[2]);
      await go(wrong);
      await theirs();
      assert.equal(await fen(), before);
      for (let i = 2; i < line.length; i += 2) { await go(line[i]); if (i < line.length - 1) await theirs(); }
      assert.equal(await p.textContent('#verdict'), 'Chiếu hết!');
      assert.equal((await saved('puzzles'))[index], 2);
      await p.click('#leave');
    }
  }));

  test('leaving a lesson keeps the game in progress', () => open({}, async ({ p, go, idle, moves }) => {
    await go('e2e4');
    await idle();
    const before = await moves();
    await p.click('#leave');
    await p.click('[data-open=learn]');
    await p.click('#lessonList .item >> nth=0');
    await p.click('#leave');
    await p.click('#learn [data-back]');
    await p.click('#resume');
    assert.deepEqual(await moves(), before);
  }));
});

// Stands in for the Android bridge, to check when ads are asked for and shown.
function fakeAndroid({ startedAgo = 0, noAds = false } = {}) {
  window.adCalls = [];
  window.adListeners = {};
  if (startedAgo) { const now = Date.now; let first = true; Date.now = () => { const t = now(); if (first) { first = false; return t - startedAgo; } return t; }; }
  window.fakePlugin = async (plugin, method) => {
    if (plugin === 'Ads') window.adCalls.push(method);
    if (noAds && method === 'prepareInterstitial') throw new Error('no ad');
    if (method === 'prepareRewarded' && noAds) throw new Error('no ad');
    if (method === 'showRewarded') return { earned: window.watchToEnd !== false };
    if (method === 'showInterstitial') { await new Promise((r) => setTimeout(r, 50)); window.adClosed = true; }
    return {};
  };
}

describe('privacy', () => {
  test('the policy opens in the game, whole, and closes again', () => open({ ...PHONE, start: null }, async ({ p }) => {
    await p.click('#home [data-open=settings]');
    await p.click('#toPrivacy');
    await p.waitForSelector('#privacy[open]');
    assert.match(p.url(), /\/$/); // still in the game
    const text = await p.textContent('#privacyText');
    for (const part of ['BannieDev', 'Quảng cáo', 'Trẻ em', 'Liên hệ']) assert.ok(text.includes(part), part);
    assert.ok(!text.includes('['));
    const fits = await p.evaluate(() => {
      const box = document.getElementById('privacy').getBoundingClientRect(), text = document.getElementById('privacyText');
      return box.top >= 0 && box.bottom <= innerHeight && text.scrollHeight > text.clientHeight && text.scrollWidth <= text.clientWidth;
    });
    assert.ok(fits);
    await p.click('#privacyClose');
    assert.ok(!(await p.isVisible('#privacy')));
  }));
});

describe('online', { concurrency: 2 }, () => {
  let server;
  before(async () => { server = await startRoomServer(); });
  after(() => server?.close());

  // Two players in one room, the first with the red pieces.
  const pair = (rooms, play, { time = '0+0', speed = 'tat' } = {}) => open({ ...PHONE, start: null, store: { settings: { speed } }, rooms: { server, ...rooms[0] } }, (a) => open({ viewport: { width: 900, height: 600 }, start: null, store: { settings: { speed } }, rooms: { server, ...rooms[1] } }, async (b) => {
    await a.choose('opponent', 'mang');
    await a.choose('time', time);
    await a.p.click('#start');
    await a.p.waitForSelector('#room:not([hidden])');
    const code = await a.p.textContent('#roomCode');
    assert.match(code, /^[A-Z2-9]{6}$/);
    await b.choose('opponent', 'mang');
    await b.p.fill('#joinCode', code.toLowerCase());
    await b.p.click('#join button');
    for (const { p } of [a, b]) await p.waitForFunction(() => game.remote && document.getElementById('home').hidden && document.getElementById('room').hidden);
    // a move by one player, seen by the other
    const turn = async (from, to, text) => {
      const count = (await from.moves()).length + 1;
      await from.go(text);
      await to.p.waitForFunction((n) => game.chess.history().length === n && !game.moving, count);
    };
    await play(a, b, turn, code);
  }));
  const text = (player, id, want) => player.p.waitForFunction(([i, w]) => { const el = document.getElementById(i); return el.checkVisibility() && el.textContent.includes(w); }, [id, want]);
  const live = [{ live: true }, { live: true }];

  test('two friends play to mate, rematch with colours swapped, and leave', () => pair(live, async (a, b, turn, code) => {
    assert.equal(await b.p.evaluate(() => game.bottom), 'b');
    assert.equal(await a.p.textContent('#heading'), `Phòng ${code}`);
    assert.equal(await a.p.textContent('#seatTop b'), 'Đối thủ');
    assert.equal(await b.note(), 'Chờ đối thủ đi');
    assert.ok(await a.p.isDisabled('#undo') && await a.p.isDisabled('#hint'));
    await turn(a, b, 'f2f3');
    await a.tap('g2', 'g4'); // not this player's turn
    assert.equal((await a.moves()).length, 1);
    await turn(b, a, 'e7e5');
    await turn(a, b, 'g2g4');
    await turn(b, a, 'd8h4');
    for (const { p } of [a, b]) await p.waitForSelector('#result[open]');
    assert.equal(await a.p.textContent('#resultTitle'), 'Chiếu hết');
    assert.ok(await a.inSync() && await b.inSync());
    await a.p.click('#rematch');
    await text(a, 'offerText', 'Đang chờ');
    await b.p.click('#rematch');
    for (const { p } of [a, b]) await p.waitForFunction(() => !game.chess.history().length && !document.querySelector('dialog[open]'));
    assert.equal(await a.p.evaluate(() => game.player), 'b');
    await turn(b, a, 'e2e4');
    await turn(a, b, 'c7c5');
    await b.p.click('#resign');
    await b.p.click('#questionYes');
    await a.p.waitForSelector('#result[open]');
    assert.equal(await a.p.textContent('#resultTitle'), 'Đối thủ đầu hàng');
    await a.p.click('#toHome');
    await a.p.waitForSelector('#home:not([hidden])');
    assert.equal(await a.saved('room'), null);
    await b.p.waitForFunction(() => document.getElementById('rematch').disabled);
    const history = await a.saved('history');
    assert.deepEqual(history.map(({ online, player, winner }) => [online, player, winner]), [[true, 'b', 'b'], [true, 'w', 'b']]);
    await a.p.click('[data-open=history]');
    assert.match(await a.p.textContent('#historyList'), /Bạn thắng \(đối thủ đầu hàng\)Bạn bè, qua mạng/);
  }, { speed: 'vua' }));

  test('works without the channel, offers a draw, and returns to the room after a restart', () => pair([{}, { live: true }], async (a, b, turn, code) => {
    await turn(a, b, 'e2e4');
    await turn(b, a, 'e7e5');
    await b.p.reload();
    await b.ready();
    await text(b, 'resumeTitle', code);
    await a.go('g1f3');
    await b.p.click('#resume');
    await b.p.waitForFunction(() => game.chess.history().length === 3 && !game.moving);
    assert.ok(await b.inSync());
    await b.p.click('#draw');
    await b.p.click('#questionYes');
    await text(a, 'offerText', 'Đối thủ xin hòa');
    const inside = await a.p.evaluate(() => { const [q, s] = ['offer', 'stage'].map((id) => document.getElementById(id).getBoundingClientRect()); return q.left >= 0 && q.right <= innerWidth && q.bottom <= s.bottom && q.top >= s.top; });
    assert.ok(inside);
    await a.p.click('#offerNo');
    await b.p.waitForFunction(() => document.getElementById('offer').hidden);
    await a.p.click('#leave'); // the game goes on
    await a.p.click('#resume');
    await a.p.click('#draw');
    await a.p.click('#questionYes');
    await b.p.click('#offerYes');
    await a.p.waitForSelector('#result[open]');
    assert.equal(await a.p.textContent('#resultNote'), 'Hai bên đồng ý hòa');
  }));

  test('sends a move made without a connection once it is back', () => {
    return pair(live, async (a, b) => {
      await a.p.evaluate(() => { window.realFetch = fetch; window.fetch = () => Promise.reject(new Error('offline')); });
      await a.go('e2e4');
      await text(a, 'heading', 'Đang kết nối lại');
      assert.equal((await b.moves()).length, 0);
      await a.p.evaluate(() => { window.fetch = window.realFetch; });
      await b.p.waitForFunction(() => game.chess.history().length === 1);
      await text(a, 'heading', 'Phòng');
    });
  });

  test('both clocks follow the server, which ends the game on time', () => pair(live, async (a, b, turn) => {
    await turn(a, b, 'e2e4');
    await turn(b, a, 'e7e5');
    await a.p.waitForSelector('#seatBottom time.running');
    await b.p.waitForSelector('#seatTop time.running');
    await a.p.click('[data-open=settings]'); // does not stop the clock
    const { id } = await a.saved('room');
    await server.db.query("update private.rooms set turn_at = turn_at - interval '56 seconds' where id = $1", [id]);
    await a.p.click('#settings [data-back]');
    for (const { p } of [a, b]) await p.waitForSelector('#result[open]', { timeout: 20000 });
    assert.equal(await b.p.textContent('#resultTitle'), 'Hết giờ');
    assert.equal(await a.p.textContent('#resultNote'), 'Phe Chàm thắng');
  }, { time: '1+0' }));

  test('explains a wrong code and a missing connection, and cancels a room', () => {
    const rooms = { server, live: true };
    return open({ ...PHONE, start: null, rooms }, async ({ p, choose, saved }) => {
      await choose('opponent', 'mang');
      await p.fill('#joinCode', 'ZZZZZZ');
      assert.ok(await p.evaluate(() => [...document.querySelectorAll('#home button, #home input')].every((el) => el.getBoundingClientRect().right <= innerWidth)));
      await p.press('#joinCode', 'Enter');
      await p.waitForFunction(() => document.getElementById('toast').textContent.startsWith('Không thấy phòng này'));
      await p.evaluate(() => { window.realFetch = fetch; window.fetch = () => Promise.reject(new Error('offline')); });
      await p.click('#start');
      await p.waitForFunction(() => document.getElementById('toast').textContent.startsWith('Chưa kết nối được'));
      await p.evaluate(() => { window.fetch = window.realFetch; });
      await p.click('#start');
      await p.waitForSelector('#room:not([hidden])');
      const code = await p.textContent('#roomCode');
      await p.click('#room [data-back]');
      assert.match(await p.textContent('#resume'), new RegExp(`Vào lại phòng ${code}`));
      await p.click('#resume');
      await p.click('#roomLeave');
      assert.ok(await p.isHidden('#resume'));
      assert.equal(await saved('room'), null);
      assert.deepEqual(await server.rpc('join_room', { code }), { error: 'not_found' });
    });
  });
});

// Stands in for the browser's speech recognition: say(...) is what the player says, with the recogniser's guesses.
const speech = () => {
  const heard = window.heard = { listening: 0, said: [] };
  let ears = null;
  window.SpeechRecognition = window.webkitSpeechRecognition = class {
    start() {
      if (window.micDenied) { queueMicrotask(() => { this.onerror({ error: 'not-allowed' }); this.onend(); }); return; }
      if (ears) throw new Error('already listening');
      ears = this;
      heard.listening++;
    }
    abort() { if (ears !== this) return; ears = null; this.onerror({ error: 'aborted' }); this.onend(); }
  };
  window.say = (...guesses) => {
    const last = ears;
    if (!last) throw new Error('nobody listens');
    ears = null;
    last.onresult({ results: [Object.assign(guesses.map((transcript) => ({ transcript })), { isFinal: true })] });
    last.onend();
  };
  window.listens = () => !!ears;
};
const withVoice = (options, play) => open({ voice: true, init: speech, start: 'nguoi', ...options, store: { voiceAgreed: true, ...options.store } }, async (tools) => {
  const { p } = tools;
  await p.waitForSelector('#mic:not([hidden])');
  const mic = async () => { await p.click('#mic'); await p.waitForFunction(() => listens()); };
  // the answer comes a moment later, like from a real recogniser
  const say = async (...guesses) => { await p.waitForFunction(() => listens()); await p.evaluate((list) => say(...list), guesses); await p.waitForTimeout(30); };
  await play({ ...tools, mic, say, listens: () => p.evaluate(() => listens()), question: async () => (await p.isVisible('#confirm')) ? p.textContent('#confirmText') : null });
});

describe('voice', { concurrency: 3 }, () => {
  test('is hidden for now', () => open({ init: speech }, async ({ p }) => {
    await p.waitForTimeout(300);
    assert.ok(!(await p.isVisible('#mic')));
    await p.click('[data-open=settings]:visible');
    assert.equal(await p.locator('#set-voice').count(), 0);
    assert.doesNotMatch(await p.innerText('#settings'), /giọng nói|micrô/i);
  }));

  test('asks before every move, and takes the answer by voice or by hand', () => withVoice({}, async ({ p, mic, say, moves, question, listens, inSync, note }) => {
    await mic();
    await say('mã ép ba');
    assert.equal(await question(), 'Mã G1 đến F3?');
    assert.deepEqual(await moves(), []);
    await say('đúng');
    assert.deepEqual(await moves(), ['Nf3']);
    assert.equal(await question(), null);
    assert.equal(await listens(), false);
    await p.waitForFunction(() => game.canPlay);

    await mic(); // a no, and then another move
    await say('tốt e năm');
    assert.equal(await question(), 'Tốt E7 đến E5?');
    await say('không');
    assert.equal(await question(), null);
    assert.deepEqual(await moves(), ['Nf3']);
    await say('mã ép sáu');
    assert.equal(await question(), 'Mã G8 đến F6?');
    await say('không, tốt a sáu'); // corrected at once
    assert.deepEqual(await moves(), ['Nf3']);
    if (await question() === null) await say('tốt a sáu');
    assert.equal(await question(), 'Tốt A7 đến A6?');
    await p.click('#confirmYes');
    assert.deepEqual(await moves(), ['Nf3', 'a6']);
    assert.equal(await listens(), false);
    await p.waitForFunction(() => game.canPlay);

    await mic();
    await say('mã hát tám');
    assert.equal(await question(), null); // no such move
    await say('hôm nay trời đẹp quá');
    assert.equal(await question(), null);
    await say('mã e năm');
    await say('ừm để xem'); // neither yes nor no: asked once more, never taken as a yes
    assert.equal(await question(), 'Mã F3 đến E5?');
    await say('cái gì');
    assert.equal(await question(), 'Mã F3 đến E5?');
    assert.equal(await listens(), false);
    await p.click('#confirmNo');
    assert.deepEqual(await moves(), ['Nf3', 'a6']);
    assert.equal(await note(), 'Chọn một quân để đi');
    assert.ok(await inSync());
  }));

  test('without questions, only what was heard clearly is played at once', () => withVoice({ store: { settings: { voiceConfirm: false, speed: 'tat' } } }, async ({ p, mic, say, moves, question, load, listens }) => {
    await mic();
    await say('mã g1 f3', 'mã g1 f3');
    assert.deepEqual(await moves(), ['Nf3']);
    await mic();
    await say('tốt d5', 'tốt e5', 'tốt b5'); // the recogniser itself is not sure
    assert.deepEqual(await moves(), ['Nf3']);
    assert.ok(await p.isVisible('#voice') || await question());
    await p.click('#mic');
    assert.ok(!(await p.isVisible('#voice')) && await question() === null);

    await load('4k3/8/8/8/8/8/8/1N2KN2 w - - 0 1'); // two knights can go to d2
    await mic();
    await say('mã d2');
    assert.deepEqual(await p.$$eval('#voiceMoves button', (list) => list.map((b) => b.textContent)), ['Mã B1 đến D2', 'Mã F1 đến D2']);
    assert.deepEqual(await moves(), []);
    await p.click('#voiceMoves button:nth-child(2)');
    assert.deepEqual(await moves(), ['Nfd2']);

    await load('8/P6k/8/8/8/8/8/K7 w - - 0 1');
    await mic();
    await say('a7 a8');
    assert.equal(await p.textContent('#voiceText'), 'Phong quân gì?');
    await say('mã');
    if (await question()) await say('đúng');
    assert.deepEqual(await moves(), ['a8=N']);

    await load('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    await mic();
    await say('nhập thành xa');
    assert.deepEqual(await moves(), ['O-O-O']);
    assert.equal(await listens(), false);
  }));

  test('a whole game by voice is exactly the game that was said', () => withVoice({ store: { settings: { voiceConfirm: false, speed: 'tat', attacks: false } } }, async ({ p, moves, inSync }) => {
    const said = await p.evaluate(async () => {
      const { PIECE_WORD, FILE_NAME } = await import('./spoken.js');
      const until = async (ok) => { for (let i = 0; i < 400 && !ok(); i++) await new Promise((r) => setTimeout(r, 5)); if (!ok()) throw new Error('waited too long'); };
      const square = (name, i) => (i % 2 ? FILE_NAME[name[0]] + ' ' + name[1] : name);
      const list = [];
      for (let i = 0; i < 70 && !game.result; i++) {
        await until(() => game.canPlay);
        const legal = game.chess.moves({ verbose: true });
        const move = legal[(i * 7919 + 13) % legal.length];
        const text = `${PIECE_WORD[move.piece]} ${square(move.from, i)} ${square(move.to, i)}${move.promotion ? ' phong ' + PIECE_WORD[move.promotion] : ''}`;
        const before = game.chess.history().length;
        document.getElementById('mic').click();
        await until(() => listens());
        say(text);
        await until(() => game.chess.history().length > before || game.pending);
        if (game.pending) { await until(() => listens()); say('đúng'); await until(() => game.chess.history().length > before); }
        list.push(move.san);
      }
      return list;
    });
    assert.ok(said.length >= 20, `only ${said.length} moves`);
    assert.deepEqual(await moves(), said);
    assert.ok(await inSync());
  }));

  test('what was heard is dropped when the board has changed', () => withVoice({ store: { settings: { voiceConfirm: false, speed: 'tat' } } }, async ({ p, mic, say, go, moves, listens }) => {
    await mic();
    await go('e2e4'); // by hand meanwhile
    assert.equal(await listens(), false);
    assert.ok(!(await p.isVisible('#voice')));
    await mic();
    await p.click('#undo');
    assert.equal(await listens(), false);
    assert.deepEqual(await moves(), []);
    await mic();
    await p.click('.bar [data-open=settings]');
    assert.equal(await listens(), false);
    await p.click('[data-setting=voice]');
    await p.click('#settings [data-back]');
    assert.ok(!(await p.isVisible('#mic')));
  }));

  test('only in games without a clock, after agreeing, and explains a refused microphone', () => open({ voice: true, init: speech, start: null }, async ({ p, choose }) => {
    await choose('opponent', 'nguoi');
    await choose('time', '5+0');
    await p.click('#start');
    await p.waitForTimeout(200);
    assert.ok(!(await p.isVisible('#mic')));
    await p.click('#leave');
    await choose('time', '0+0');
    await p.click('#start');
    if (await p.isVisible('#questionYes')) await p.click('#questionYes'); // leaves the game begun before
    await p.click('#mic');
    await p.click('#questionNo');
    assert.equal(await p.evaluate(() => listens()), false);
    await p.evaluate(() => { window.micDenied = true; });
    await p.click('#mic');
    assert.match(await p.textContent('#questionNote'), /không lưu âm thanh/);
    await p.click('#questionYes');
    await p.waitForFunction(() => /chưa được dùng micrô/.test(document.getElementById('voiceText').textContent));
    await p.click('#voiceClose');
    assert.ok(!(await p.isVisible('#voice')));
  }));
});

// What a player can see or hear read out, without the names of the languages.
const visibleText = (p) => p.evaluate(() => {
  const shown = (el) => el.checkVisibility({ visibilityProperty: true });
  const found = [document.title];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement;
    if (shown(el) && !el.closest('script, [lang=vi], label:has([name=set-lang])')) found.push(walk.currentNode.data);
  }
  for (const el of document.querySelectorAll('[aria-label], [placeholder], [alt]')) {
    if (shown(el)) found.push(...['aria-label', 'placeholder', 'alt'].map((name) => el.getAttribute(name) ?? ''));
  }
  return found.join('\n');
});
const VIETNAMESE = /[À-ỹ]/;

describe('english', { concurrency: 3 }, () => {
  const english = { locale: 'en-US', ...PHONE };
  const clean = async (p, where) => {
    const line = (await visibleText(p)).split('\n').find((text) => VIETNAMESE.test(text));
    assert.equal(line, undefined, where);
    // nothing sticks out of the screen or of its button
    const wide = await p.evaluate(() => [...document.querySelectorAll('button, .segments span, h1, h2, #title, #note, .words')]
      .filter((el) => el.checkVisibility() && !el.closest('#settingsIndex, .moves, #opening') && (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline' || el.getBoundingClientRect().right > innerWidth + 1))
      .map((el) => el.textContent));
    assert.deepEqual(wide, [], where);
  };

  test('follows the language of the phone, on every screen', () => open({ ...english, start: null, opening: true, viewport: { width: 360, height: 740 } }, async ({ p, choose }) => {
    assert.equal(await p.getAttribute('html', 'lang'), 'en');
    await clean(p, 'opening');
    await p.click('.drum');
    await p.evaluate(() => opening.close());
    await clean(p, 'home');
    for (const opponent of ['nguoi', 'mang', 'may']) { await choose('opponent', opponent); await clean(p, opponent); }
    for (const screen of ['learn', 'puzzles', 'history', 'settings']) {
      await p.click(`#home [data-open=${screen}]`);
      await clean(p, screen);
      if (screen !== 'settings') await p.click(`#${screen} [data-back]`);
    }
    await p.click('#toPrivacy');
    await p.waitForSelector('#privacy[open]');
    assert.match(await p.innerText('#privacyText'), /bannietesteverything@gmail\.com/);
    assert.match(await p.innerText('#privacyText'), /Children/);
  }));

  test('a whole game, its result and the review', () => open({ ...english, start: 'nguoi', store: { settings: { speed: 'tat', attacks: false, confirm: true } } }, async ({ p, tap, load, note, saved }) => {
    assert.equal(await p.textContent('#title'), 'Red to move');
    await tap('g1');
    assert.equal(await note(), 'Knight G1: choose a marked square');
    await tap('f3');
    assert.equal(await p.textContent('#confirmText'), 'Knight G1 to F3?');
    await clean(p, 'confirm');
    await p.click('#confirmYes');
    await p.waitForFunction(() => game.canPlay);
    assert.match(await p.textContent('#moves'), /Nf3/);
    await load(NEAR_MATE);
    await tap('a1', 'a8');
    await p.click('#confirmYes');
    await p.waitForSelector('#result[open]');
    assert.equal(await p.innerText('#resultTitle') + ', ' + await p.innerText('#resultNote'), 'Checkmate, Red wins');
    await clean(p, 'result');
    assert.equal((await saved('history'))[0].note, 'Phe Son thắng'); // kept in one language, so that it can be shown in both
    await p.click('#toReview');
    await clean(p, 'review');
    await p.click('#analyse');
    await p.waitForSelector('#counts:not([hidden])', { timeout: 20000, state: 'attached' });
    await clean(p, 'analysis');
    await p.click('#leave');
    await clean(p, 'history');
    assert.match(await p.innerText('#historyList'), /Red won \(checkmate\)/);
  }));

  test('can be chosen, and changes everything at once, also behind the settings', () => open({ start: 'nguoi' }, async ({ p, go, moves, ready }) => {
    await go('g1f3');
    await p.click('[data-open=settings]:visible');
    await p.check('[name=set-lang][value=en]', { force: true });
    assert.equal(await p.innerText('#settingsTitle'), 'Settings');
    await clean(p, 'settings');
    await p.click('#settings [data-back]');
    assert.equal(await p.textContent('#title'), 'Indigo to move');
    assert.match(await p.textContent('#moves'), /Nf3/);
    await clean(p, 'game');
    assert.deepEqual(await moves(), ['Nf3']);
    await p.click('[data-open=settings]:visible');
    await p.check('[name=set-material][value=sonmai]', { force: true });
    await p.click('#settings [data-back]');
    assert.equal(await p.textContent('#title'), 'Black to move');
    await p.reload();
    await ready();
    await clean(p, 'home again');
    await p.click('#home [data-open=settings]');
    await p.check('[name=set-lang][value=vi]', { force: true });
    await p.click('#settings [data-back]');
    assert.match(await p.innerText('#home'), /Đối thủ/);
    assert.doesNotMatch(await visibleText(p), /Level|Settings|Opponent/);
  }));

  test('a lesson in the middle changes language too', () => open({ start: null, store: { introSeen: null, settings: { material: 'gom' } } }, async ({ p }) => {
    await p.click('[data-open=settings]:visible');
    await p.check('[name=set-lang][value=en]', { force: true });
    await p.click('#settings [data-back]');
    assert.match(await p.innerText('#coach'), /^Tap the pawn/);
    await clean(p, 'lesson');
  }));
});

describe('ads', { concurrency: 3 }, () => {
  // runs ads.js against a stand-in for the Capacitor module
  const withAds = (setup, run) => open({ start: null }, async ({ p }) => {
    await p.evaluate(fakeAndroid, setup);
    await p.route('**/vendor/capacitor-core.js*', (route) => route.fulfill({
      contentType: 'text/javascript',
      body: `export const Capacitor = { isNativePlatform: () => true };
        export const registerPlugin = (name) => new Proxy({}, { get: (_, method) => method === 'addListener'
          ? async (event, fn) => { window.adListeners[event] = fn; } : (options) => window.fakePlugin(name, method, options) });`,
    }));
    // a fresh copy of ads.js, so that it picks up the stand-in
    await p.route('**/ads.js?test', async (route) => {
      const source = await (await route.fetch({ url: base + 'ads.js' })).text();
      await route.fulfill({ contentType: 'text/javascript', body: source.replace('capacitor-core.js', 'capacitor-core.js?test') });
    });
    await p.evaluate(async () => {
      const { Ads } = await import('./ads.js?test');
      window.ads = new Ads({ onBannerHeight: (h) => { window.bannerHeight = h; } });
      await window.ads.start();
    });
    await run(p);
  });
  test('shows a banner, and no full-screen ad in the first minutes', () => withAds({}, async (p) => {
    await p.evaluate(async () => { adListeners.bannerHeight({ height: 61 }); await ads.start(); await ads.betweenGames(); });
    const calls = await p.evaluate(() => adCalls);
    assert.equal(calls[0], 'start');
    assert.equal(calls.filter((call) => call === 'showBanner').length, 1); // also when started twice
    assert.ok(!calls.includes('showInterstitial'));
    assert.equal(await p.evaluate(() => bannerHeight), 61);
  }));

  test('shows one full-screen ad, waits for it, then keeps the pause', () => withAds({ startedAgo: 10 * 60000 }, async (p) => {
    assert.equal(await p.evaluate(async () => { await ads.betweenGames(); return window.adClosed; }), true);
    await p.evaluate(() => ads.betweenGames());
    assert.equal(await p.evaluate(() => adCalls.filter((c) => c === 'showInterstitial').length), 1);
  }));

  test('the game goes on when there is no ad', () => withAds({ startedAgo: 10 * 60000, noAds: true }, async (p) => {
    await p.evaluate(() => ads.betweenGames());
    assert.ok(!(await p.evaluate(() => adCalls)).includes('showInterstitial'));
  }));

  // the whole page as in the Android app
  const asAndroid = async ({ p, ready }) => {
    await p.route('**/vendor/capacitor-core.js', (route) => route.fulfill({
      contentType: 'text/javascript',
      body: `export const Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android' };
        export const registerPlugin = (name) => new Proxy({}, { get: (_, method) => async (options) => window.fakePlugin(name, method, options) });
        export const SystemBars = registerPlugin('SystemBars'), SystemBarsStyle = { Dark: 'DARK', Light: 'LIGHT' };`,
    }));
    await p.reload();
    await ready();
  };
  test('no ads before the first board is on screen', () => open({ start: null, init: fakeAndroid }, async ({ p, ready }) => {
    await asAndroid({ p, ready });
    assert.deepEqual(await p.evaluate(() => adCalls), []);
    await p.click('#start');
    await p.waitForFunction(() => adCalls.includes('showBanner'));
  }));

  test('puzzles from number 10 on open three at a time with a rewarded ad, for good', () => open({ start: null, init: fakeAndroid, store: { puzzles: { 11: 1 } } }, async ({ p, ready, saved }) => {
    await asAndroid({ p, ready });
    const puzzle = (n) => p.locator('#puzzleList button').nth(n - 1);
    const shows = () => p.evaluate(() => adCalls.filter((call) => call === 'showRewarded').length);
    await p.click('[data-open=puzzles]');
    assert.equal(await p.locator('#puzzleList .locked').count(), await p.locator('#puzzleList button').count() - 10); // 1 to 9, and 12 solved before
    await puzzle(9).click();
    await p.click('#leave');
    await puzzle(10).click();
    assert.equal(await p.textContent('#questionTitle'), 'Mở khóa câu 10, 11, 13?');
    await p.click('#questionNo');
    assert.ok(await p.isVisible('#puzzles'));
    await p.evaluate(() => { window.watchToEnd = false; });
    await puzzle(10).click();
    await p.click('#questionYes');
    await p.waitForFunction(() => /xem hết/.test(document.getElementById('toast').textContent));
    assert.ok(await p.isVisible('#puzzles'));
    assert.equal(await saved('unlocked'), null);
    await p.evaluate(() => { window.watchToEnd = true; });
    await puzzle(10).click();
    await p.click('#questionYes');
    await p.waitForSelector('#puzzles', { state: 'hidden' });
    assert.equal(await p.textContent('#heading'), 'Câu đố 10');
    assert.deepEqual(await saved('unlocked'), { 9: true, 10: true, 12: true });
    await p.click('#leave');
    const before = await shows();
    await puzzle(13).click(); // open from now on
    assert.ok(!(await p.isVisible('#puzzles')));
    assert.equal(await shows(), before);
    await p.click('#leave');
    await puzzle(100).click(); // the last one: the first locked ones come with it
    await p.click('#questionYes');
    await p.waitForSelector('#puzzles', { state: 'hidden' });
    assert.deepEqual(Object.keys(await saved('unlocked')).map(Number), [9, 10, 12, 13, 14, 99]);
  }));

  test('a locked puzzle says so when there is no ad', () => open({ start: null, init: fakeAndroid }, async ({ p, ready }) => {
    await asAndroid({ p, ready });
    await p.evaluate(() => { const plugin = window.fakePlugin; window.fakePlugin = (name, method, options) => (method === 'prepareRewarded' ? Promise.reject(new Error('no ad')) : plugin(name, method, options)); });
    await p.click('[data-open=puzzles]');
    await p.locator('#puzzleList .locked').first().click();
    await p.click('#questionYes');
    await p.waitForFunction(() => /Chưa có quảng cáo/.test(document.getElementById('toast').textContent));
    assert.ok(await p.isVisible('#puzzles'));
  }));
});

describe('tablets', { concurrency: 3 }, () => {
  const AD = 90;
  for (const [name, viewport, locale] of [['sideways', { width: 1164, height: 777 }, 'vi-VN'], ['sideways, English', { width: 1164, height: 777 }, 'en-US'], ['upright', { width: 777, height: 1164 }, 'vi-VN']]) {
    test(`${name}: the home screen fits above the ad, and no picture is stretched`, () => open({ start: null, opening: true, viewport, locale }, async ({ p }) => {
      await p.waitForFunction(() => document.querySelector('#opening .flag img').naturalWidth);
      const stretched = () => p.evaluate(() => [...document.querySelectorAll('#opening .layer img, #opening .flag img, #opening .stick')]
        .map((img) => Math.abs(img.offsetWidth / img.offsetHeight / (img.naturalWidth / img.naturalHeight) - 1)).filter((off) => off > 0.03));
      assert.deepEqual(await stretched(), []);
      await p.setViewportSize({ width: viewport.height, height: viewport.width }); // turned
      await p.waitForFunction((wide) => document.querySelector('.figure img').src.includes('large') === wide, viewport.height > viewport.width);
      await p.waitForFunction(() => [...document.querySelectorAll('#opening img')].every((img) => img.complete));
      assert.deepEqual(await stretched(), []);
      await p.setViewportSize(viewport);
      await p.evaluate((ad) => { opening.close(); document.documentElement.style.setProperty('--ad', ad + 'px'); }, AD);
      const low = await p.evaluate((ad) => [...document.querySelectorAll('#home button, #home label, #home img')]
        .filter((el) => el.checkVisibility() && (el.getBoundingClientRect().bottom > innerHeight - ad || el.getBoundingClientRect().height < 40)).map((el) => el.textContent), AD);
      assert.deepEqual(low, []);
    }));
  }
});
