// Plays the real page in a browser. Run with: npm test
import assert from 'node:assert/strict';
import { createReadStream, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { chromium } from 'playwright';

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

// Opens the game and hands `play` some helpers; also fails on page errors and requests to other hosts.
async function open(options, play) {
  const { init, ...page } = options;
  const context = await browser.newContext(page);
  if (init) await context.addInitScript(init);
  const p = await context.newPage();
  const problems = [];
  p.on('pageerror', (err) => problems.push(err.message));
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GL Driver|GPU stall/.test(m.text())) problems.push(m.text()); });
  p.on('request', (r) => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(base)) problems.push('external ' + r.url()); });
  const ready = () => p.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 20000 });
  await p.goto(base);
  await ready();
  const moves = () => p.evaluate(() => game.chess.history());
  const note = () => p.textContent('#note');
  const idle = () => p.waitForFunction(() => !game.moving && !game.worker && (!game.player || game.chess.isGameOver() || game.chess.turn() === game.player), null, { timeout: 20000 });
  const tap = async (...squares) => { for (const s of squares) await p.evaluate((sq) => game.tap(sq), s); };
  const load = (fen) => p.evaluate((f) => game.loadFen(f), fen);
  // every model on the board stands where the rules say it does
  const inSync = () => p.evaluate(() => {
    const squares = game.chess.board().flat().filter(Boolean);
    return squares.length === game.pieces.size && squares.every((s) => {
      const piece = game.pieces.get(s.square)?.userData;
      return piece && piece.type === s.type && piece.color === s.color;
    });
  });
  await play({ p, moves, note, idle, tap, load, inSync, ready });
  assert.deepEqual(problems, []);
  await context.close();
}

describe('game', { concurrency: 3 }, () => {
  test('plays the computer, takes back and starts again', () => open({}, async ({ p, moves, note, idle, tap, inSync }) => {
    await tap('e2');
    assert.equal(await note(), 'Tốt e2: chọn ô có dấu xanh');
    await tap('e4');
    await p.waitForFunction(() => document.getElementById('note').textContent === 'Máy đang nghĩ');
    await idle();
    assert.equal((await moves()).length, 2);
    await p.click('#undo');
    assert.equal((await moves()).length, 0);
    await tap('d2', 'd4');
    await p.waitForFunction(() => game.worker);
    await p.click('#undo'); // while the computer is thinking
    await p.waitForTimeout(1500);
    assert.equal((await moves()).length, 0);
    await tap('d2', 'd4');
    await idle();
    await p.click('#newGame');
    assert.equal(await p.textContent('#newGame'), 'Bỏ ván này?');
    await p.click('#newGame');
    assert.equal((await moves()).length, 0);
    assert.ok(await inSync());
  }));

  test('keeps the game, level and sound setting after a restart', () => open({}, async ({ p, moves, idle, tap, inSync, ready }) => {
    await p.click('[data-level=de]');
    await p.click('#sound');
    await tap('g1', 'f3');
    await idle();
    const before = await moves();
    await p.reload();
    await ready();
    assert.deepEqual(await moves(), before);
    assert.ok(await inSync());
    assert.equal(await p.getAttribute('[data-level=de]', 'aria-pressed'), 'true');
    assert.equal(await p.textContent('#sound'), 'Âm thanh: tắt');
  }));

  test('restarts the computer if the app was closed on its turn', () => open(
    { init: () => localStorage.setItem('game', JSON.stringify({ start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves: ['e4'], player: 'w', level: 'de' })) },
    async ({ moves, idle }) => { await idle(); assert.equal((await moves()).length, 2); },
  ));

  test('gives a legal hint without playing it', () => open({}, async ({ p, moves, note }) => {
    await p.click('#hint');
    await p.waitForFunction(() => game.hint, null, { timeout: 15000 });
    assert.match(await note(), /^Gợi ý: (Tốt|Mã) [a-h][12] đến [a-h][34]$/);
    assert.equal((await moves()).length, 0);
  }));

  test('castles, captures en passant, promotes, and ends the game', () => open({}, async ({ p, note, idle, tap, load, inSync }) => {
    await p.click('[data-player=""]');
    assert.ok(!(await p.isVisible('#levels')));
    await load('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    await tap('e1', 'g1'); await idle(); await tap('e8', 'c8'); await idle();
    assert.ok(await inSync());
    await load('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
    await tap('e5', 'd6'); await idle();
    assert.ok(await inSync());
    await load('3nk3/2P5/8/8/8/8/8/4K3 w - - 0 1');
    await tap('c7', 'd8');
    await p.click('[data-promote=n]'); await idle();
    assert.ok(await inSync());
    assert.ok(!(await p.isVisible('#promotion')));
    await load('7k/8/5KQ1/8/8/8/8/8 w - - 0 1');
    await tap('g6', 'f7'); await idle();
    assert.equal(await note(), 'Phe Chàm hết nước đi');
    await p.click('#again');
    await load('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1');
    await tap('a1', 'a8');
    await p.waitForSelector('#result[open]');
    assert.equal(await p.textContent('#resultTitle'), 'Chiếu hết');
    assert.equal(await p.textContent('#resultNote'), 'Phe Son thắng');
    await p.click('#again');
    assert.equal(await p.evaluate(() => game.chess.fen().split(' ')[0]), 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR');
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
          const buttons = [...document.querySelectorAll('.panel button, .panel a')].filter((b) => b.offsetHeight);
          return {
            sideways: document.documentElement.scrollWidth > innerWidth,
            small: buttons.filter((b) => box(b).height < 43.9).map((b) => b.textContent),
            wide: buttons.filter((b) => box(b).right > innerWidth).map((b) => b.textContent),
            underBanner: box(document.getElementById('stage')).bottom > limit + 1 || box(document.querySelector('.panel')).bottom > limit + 1,
            board: box(document.getElementById('stage')).height >= 180,
          };
        });
        assert.deepEqual(result, { sideways: false, small: [], wide: [], underBanner: false, board: true });
      }
    }));
  }
});

// Stands in for the Android bridge, to check when ads are asked for and shown.
function fakeAndroid({ consent, startedAgo = 0 }) {
  window.adCalls = [];
  window.adListeners = {};
  const answers = {
    requestConsentInfo: () => consent.first,
    showConsentForm: () => consent.afterForm,
    showInterstitial: () => { setTimeout(() => window.adListeners.interstitialAdDismissed({}), 50); },
  };
  if (startedAgo) { const now = Date.now; let first = true; Date.now = () => { const t = now(); if (first) { first = false; return t - startedAgo; } return t; }; }
  window.fakePlugin = (plugin, method, options) => {
    if (plugin === 'AdMob') window.adCalls.push(method);
    return Promise.resolve(answers[method]?.(options) ?? {});
  };
}

describe('ads', { concurrency: 3 }, () => {
  // runs ads.js against a stand-in for the Capacitor module
  const withAds = (setup, run) => open({}, async ({ p }) => {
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
      window.ads = new Ads({ onBannerHeight: (h) => { window.bannerHeight = h; }, onPrivacyOptions: (n) => { window.privacyOptions = n; } });
      await window.ads.start();
    });
    await run(p);
  });
  const yes = { status: 'NOT_REQUIRED', canRequestAds: true, privacyOptionsRequirementStatus: 'NOT_REQUIRED' };

  test('asks nothing of AdMob until consent is given', () => withAds({
    consent: {
      first: { status: 'REQUIRED', isConsentFormAvailable: true, canRequestAds: false, privacyOptionsRequirementStatus: 'REQUIRED' },
      afterForm: { status: 'REQUIRED', canRequestAds: false, privacyOptionsRequirementStatus: 'REQUIRED' },
    },
  }, async (p) => {
    assert.deepEqual(await p.evaluate(() => adCalls), ['requestConsentInfo', 'showConsentForm']);
    assert.equal(await p.evaluate(() => privacyOptions), true);
  }));

  test('shows a banner, and no full-screen ad in the first minutes', () => withAds({ consent: { first: yes } }, async (p) => {
    await p.evaluate(async () => { adListeners.bannerAdSizeChanged({ width: 390, height: 61 }); await ads.betweenGames(); });
    const calls = await p.evaluate(() => adCalls);
    assert.ok(calls.indexOf('initialize') < calls.indexOf('showBanner'));
    assert.ok(!calls.includes('showInterstitial'));
    assert.equal(await p.evaluate(() => bannerHeight), 61);
  }));

  test('shows one full-screen ad, waits for it, then keeps the pause', () => withAds({ consent: { first: yes }, startedAgo: 10 * 60000 }, async (p) => {
    await p.evaluate(async () => { await ads.betweenGames(); await ads.betweenGames(); });
    assert.equal(await p.evaluate(() => adCalls.filter((c) => c === 'showInterstitial').length), 1);
  }));
});
