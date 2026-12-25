import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LESSONS, satisfies } from '../www/lessons.js';
import { PUZZLES } from '../www/puzzles.js';
import { Clock, canMate, formatTime } from '../www/clock.js';
import { grade, toPgn } from '../www/review.js';
import { Chess } from '../www/vendor/chess.js';

const load = (fen) => new Chess(fen, { skipValidation: true });

test('every lesson step is solved by its solution', () => {
  for (const { id, steps } of LESSONS) {
    steps.forEach((step, i) => {
      const where = `${id} ${i + 1}`;
      const chess = load(step.fen);
      if (step.lead) chess.move(step.lead);
      if (!step.goals && !step.want) return;
      let goals = step.goals ?? [];
      for (const [n, text] of step.solution.entries()) {
        const move = chess.move({ from: text.slice(0, 2), to: text.slice(2, 4), promotion: text[4] });
        goals = goals.filter((square) => square !== move.to);
        const last = n === step.solution.length - 1;
        if (step.want) assert.ok(satisfies(step.want, move, chess), where);
        else assert.equal(goals.length === 0, last, where);
        const fen = chess.fen().split(' ');
        chess.load([fen[0], 'w', fen[2], '-', '0', '1'].join(' '), { skipValidation: true });
      }
    });
  }
});

const mates = (chess) => chess.moves({ verbose: true }).filter((m) => load(m.after).isCheckmate());

test('every short puzzle has exactly one first move, and it always works', () => {
  for (const { moves, fen, line } of PUZZLES.filter((puzzle) => puzzle.moves < 3)) {
    const chess = new Chess(fen);
    const name = (m) => m.from + m.to + (m.promotion ?? '');
    if (moves === 1) {
      assert.deepEqual(mates(chess).map(name), line, fen);
      continue;
    }
    assert.equal(mates(chess).length, 0, fen);
    const keys = chess.moves({ verbose: true }).filter((m) => {
      const after = load(m.after);
      const replies = after.moves({ verbose: true });
      return replies.length && replies.every((r) => mates(load(r.after)).length);
    });
    assert.deepEqual(keys.map(name), [line[0]], fen);
    for (const move of line) chess.move(move);
    assert.ok(chess.isCheckmate(), fen);
  }
});

// Whether the side to move can force mate in n moves by checks alone.
const forced = (chess, n) => chess.moves({ verbose: true }).some((m) => {
  if (!/[+#]/.test(m.san)) return false;
  const after = load(m.after);
  if (after.isCheckmate()) return true;
  return n > 1 && after.moves({ verbose: true }).every((r) => forced(load(r.after), n - 1));
});

test('every long puzzle ends in mate on time, and there is no quicker way by checks', () => {
  const long = PUZZLES.filter((puzzle) => puzzle.moves > 2);
  assert.equal(new Set(PUZZLES.map(({ fen }) => fen)).size, PUZZLES.length);
  for (const { moves, fen, line } of long) {
    assert.equal(line.length, moves * 2 - 1, fen);
    const chess = new Chess(fen);
    line.forEach((move, i) => {
      const left = moves - (i >> 1);
      if (i % 2 === 0 && left > 1) assert.ok(!forced(chess, Math.min(left - 1, 3)), `${fen} ${move}`);
      chess.move(move);
    });
    assert.ok(chess.isCheckmate(), fen);
  }
});

test('the clock runs one side at a time, adds the increment and can pause', () => {
  let now = 0;
  const clock = new Clock({ minutes: 1, increment: 2 }, () => now);
  clock.start('w');
  now = 10000;
  clock.press('w');
  clock.start('b');
  now = 15000;
  assert.deepEqual([clock.time('w'), clock.time('b')], [52000, 55000]);
  clock.stop();
  now = 99000;
  assert.equal(clock.time('b'), 55000);
  const again = new Clock(clock.save(), () => now);
  again.start('b');
  now += 55000;
  assert.equal(again.expired, 'b');
  assert.deepEqual([formatTime(600000), formatTime(9400), formatTime(61000)], ['10:00', '0:09.4', '1:01']);
});

test('a bare king or a lone bishop cannot win on time', () => {
  assert.ok(!canMate(load('4k3/8/8/8/8/8/8/Q3K3 w - - 0 1'), 'b'));
  assert.ok(!canMate(load('4kb2/8/8/8/8/8/8/Q3K3 w - - 0 1'), 'b'));
  assert.ok(canMate(load('4k3/p7/8/8/8/8/8/Q3K3 w - - 0 1'), 'b'));
});

test('grades moves and writes PGN that reads back', () => {
  assert.deepEqual([grade(0, true), grade(20), grade(80), grade(200), grade(500)], ['best', 'good', 'slip', 'error', 'blunder']);
  const game = { start: new Chess().fen(), moves: ['f3', 'e5', 'g4', 'Qh4#'], player: 'w', winner: 'b', date: 0 };
  const pgn = toPgn(game, 'Dễ');
  assert.match(pgn, /Qh4# 0-1$/);
  const read = new Chess();
  read.loadPgn(pgn);
  assert.deepEqual(read.history(), game.moves);
});
