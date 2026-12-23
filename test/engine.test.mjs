import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS, findBestMove, positionKey } from '../www/engine.js';
import { Chess } from '../www/vendor/chess.js';

test('every level plays only legal moves', async () => {
  for (const level of Object.values(LEVELS)) {
    const chess = new Chess();
    for (let i = 0; i < 30 && !chess.isGameOver(); i++) chess.move(await findBestMove(chess.fen(), { ...level, ms: 40 }));
  }
});

test('mates in one and in two', async () => {
  assert.equal((await findBestMove('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', LEVELS.vua)).to, 'a8');
  const chess = new Chess('7k/8/8/8/8/8/R7/1R5K w - - 0 1'); // two rooks against a bare king
  for (let i = 0; i < 3 && !chess.isGameOver(); i++) chess.move(await findBestMove(chess.fen(), { ...LEVELS.kho, noise: 0 }));
  assert.ok(chess.isCheckmate());
});

test('takes a free queen, and does not repeat a winning position into a draw', async () => {
  assert.equal((await findBestMove('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1', LEVELS.kho)).to, 'd5');
  const chess = new Chess('4k3/8/8/8/8/8/8/QQ2K3 w - - 0 1');
  const seen = {};
  for (let i = 0; i < 60 && !chess.isGameOver(); i++) {
    chess.move(await findBestMove(chess.fen(), { ...LEVELS.vua, seen }));
    const key = positionKey(chess);
    seen[key] = (seen[key] || 0) + 1;
  }
  assert.ok(chess.isCheckmate());
});

test('has no move when the game is over', async () => {
  assert.equal(await findBestMove('7k/5Q2/5K2/8/8/8/8/8 b - - 0 1', LEVELS.de), null);
});
