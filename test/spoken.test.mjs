// Spoken moves: everything a player may say, in many positions. A wrong move must never come out as sure.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from '../www/vendor/chess.js';
import { PIECE_WORD, readAnswer, readGuesses, readMove, sayMove, saySquare, writeMove } from '../www/spoken.js';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const legal = (fen = START) => new Chess(fen).moves({ verbose: true });
const id = ({ from, to, promotion = '' }) => from + to + promotion;
const hear = (text, fen) => { const { moves, sure } = readMove(text, legal(fen)); return [moves.map(id).sort().join(' '), sure]; };

// the same numbers every time
let seed = 7;
const random = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
function* positions(count) {
  let chess = new Chess();
  for (let i = 0; i < count; i++) {
    if (chess.isGameOver() || chess.history().length > 120) chess = new Chess();
    const moves = chess.moves({ verbose: true });
    yield [chess.fen(), moves];
    chess.move(moves[random(moves.length)]);
  }
}
const PROMOTIONS = ['8/PPP4k/8/8/8/8/5ppp/K7 w - - 0 1', '1r1n3k/P1P5/8/8/8/8/8/K7 w - - 0 1', 'k7/8/8/8/8/8/p6p/1R4RK b - - 0 1'];
const CASTLES = ['r3k2r/pppq1ppp/8/8/8/8/PPPQ1PPP/R3K2R w KQkq - 0 1', 'r3k2r/pppq1ppp/8/8/8/8/PPPQ1PPP/R3K2R b KQkq - 0 1'];

test('spoken: moves are heard however they are said', () => {
  for (const text of ['mã f3', 'Mã F3.', 'mã đến ép ba', 'mã đi f 3', 'mã g1 f3', 'mã g1 đến f3', 'g1 f3', 'G1F3', 'g1-f3', 'giê một ép ba', 'quân mã lên ô f3 nhé']) {
    assert.deepEqual(hear(text), ['g1f3', true], text);
  }
  for (const text of ['tốt e4', 'tốt e bốn', 'tốt đi e tư', 'e2 e4', 'e2e4', 'tốt e2 lên e4', 'từ e 2 đến e 4', 'cho tôi đi tốt e4']) {
    assert.deepEqual(hear(text), ['e2e4', true], text);
  }
  assert.deepEqual(hear('tốt đê bốn'), ['d2d4', true]);
  assert.deepEqual(hear('tốt xê bốn'), ['c2c4', true]);
  assert.deepEqual(hear('tốt hát bốn'), ['h2h4', true]);
  assert.deepEqual(hear('e4'), ['e2e4', true]);
});

test('spoken: captures, castling and promotion', () => {
  const taking = 'rnbqkb1r/ppp1pppp/5n2/3p4/2P1P3/2N5/PP1P1PPP/R1BQKBNR w KQkq - 0 1';
  assert.deepEqual(hear('mã ăn d5', taking), ['c3d5', true]);
  assert.deepEqual(hear('e ăn d5', taking), ['e4d5', true]);
  assert.deepEqual(hear('tốt ăn d5', taking), ['c4d5 e4d5', false]);
  assert.deepEqual(hear('mã ăn tốt', taking), ['c3d5', true]);
  assert.deepEqual(hear('mã ăn f3', taking), ['', false], 'nothing to take there');
  assert.deepEqual(hear('nhập thành', CASTLES[0]), ['e1c1 e1g1', false]);
  assert.deepEqual(hear('nhập thành gần', CASTLES[0]), ['e1g1', true]);
  assert.deepEqual(hear('Nhập thành cánh hậu', CASTLES[1]), ['e8c8', true]);
  assert.deepEqual(hear('nhập thành'), ['', false]);
  assert.deepEqual(hear('tốt a8 phong hậu', PROMOTIONS[0]), ['a7a8q', true]);
  assert.deepEqual(hear('a8 phong cấp thành mã', PROMOTIONS[0]), ['a7a8n', true]);
  assert.deepEqual(hear('a ăn b8 hậu', PROMOTIONS[1]), ['a7b8q', true]);
  assert.deepEqual(hear('tốt a8', PROMOTIONS[0]), ['a7a8b a7a8n a7a8q a7a8r', false]);
});

test('spoken: two pieces that can go to one square are told apart', () => {
  const fen = '4k3/8/8/8/8/5N2/8/RN2K2R w - - 0 1';
  assert.deepEqual(hear('mã d2', fen), ['b1d2 f3d2', false]);
  assert.deepEqual(hear('mã b d2', fen), ['b1d2', true]);
  assert.deepEqual(hear('mã ép đến đê hai', fen), ['f3d2', true]);
  assert.deepEqual(hear('mã 3 d2', fen), ['f3d2', true]);
  assert.deepEqual(hear('mã b1 đến d2', fen), ['b1d2', true]);
});

test('spoken: words that sound alike are never sure', () => {
  for (const text of ['tốt dê bốn', 'tốt đi bốn', 'tốt xe bốn', 'ma f3', 'mã áp ba', 'tót e4']) {
    const [, sure] = hear(text);
    assert.equal(sure, false, text);
  }
  assert.deepEqual(hear('tốt dê bốn'), ['d2d4 g2g4', false]); // "dê" and "giê" are one sound in the north
  // a square alone is a pawn move, but the name of the knight may have been lost
  assert.deepEqual(hear('f3'), ['f2f3', false]);
});

test('spoken: anything else is no move', () => {
  for (const text of ['', 'hôm nay trời đẹp', 'mã', 'f', '3', 'mã f9', 'mã i3', 'mã f3 hôm nay', 'xe a5', 'hậu', 'mã f3 g5 h3', 'ăn', 'không', 'nhập', 'phong hậu', 'mã ba', 'xin chào mã f3']) {
    assert.deepEqual(hear(text), ['', false], text);
  }
});

test('spoken: the other guesses of the recogniser are weighed too', () => {
  const moves = legal();
  const weigh = (...guesses) => { const { moves: found, sure } = readGuesses(guesses, moves); return [found.map(id).join(' '), sure]; };
  assert.deepEqual(weigh('tốt b4', 'tốt b 4', 'tốt bê bốn'), ['b2b4', true]);
  assert.deepEqual(weigh('tốt b4', 'tốt d4'), ['b2b4', false], 'the guesses disagree');
  assert.deepEqual(weigh('tốt b4 b', 'tốt d4'), ['d2d4', false], 'only the second guess makes sense');
  assert.deepEqual(weigh('tốt b4', 'tốt b9'), ['b2b4', true], 'an impossible guess does not count');
  assert.deepEqual(weigh('xin chào', 'bạn'), ['', false]);
});

test('spoken: yes, no and neither', () => {
  for (const text of ['đi', 'Đúng rồi', 'đồng ý', 'ừ', 'ok', 'vâng', 'được', 'đúng rồi đi đi']) assert.equal(readAnswer([text]), true, text);
  for (const text of ['không', 'không phải', 'không đúng', 'sai rồi', 'đừng đi', 'thôi', 'chưa được', 'hủy', 'Khoan đã', 'không được đi']) assert.equal(readAnswer([text]), false, text);
  for (const text of ['', 'mã f3', 'đi mã f3', 'gì', 'đúng là mã c3']) assert.equal(readAnswer([text]), null, text);
  assert.equal(readAnswer(['đúng', 'không']), null, 'the guesses disagree');
  assert.equal(readAnswer(['không', 'đúng']), false);
  assert.equal(readAnswer([]), null);
});

test('spoken: every legal move of 1500 positions comes out right', () => {
  let said = 0;
  for (const [fen, moves] of [...positions(1500), ...[...PROMOTIONS, ...CASTLES].map((f) => [f, legal(f)])]) {
    for (const move of moves) {
      const castling = move.isKingsideCastle() || move.isQueensideCastle();
      const name = PIECE_WORD[move.piece], into = move.promotion ? ` phong ${PIECE_WORD[move.promotion]}` : '';
      const full = [writeMove(move), sayMove(move), ...(castling ? [] : [`${move.from}${move.to}${into}`, `${saySquare(move.from)} ${saySquare(move.to)}${into}`, `${name} ${move.from} ${move.to}${into}`])];
      for (const text of full) { // names both squares, so it can only be this one
        const { moves: [found, ...more], sure } = readMove(text, moves);
        assert.ok(found && !more.length && sure && id(found) === id(move), `${fen}: "${text}" should be ${id(move)}, was ${found && id(found)} ${sure}`);
        said++;
      }
      if (castling) continue;
      for (const text of [`${name} ${move.to}${into}`, `${name} ${saySquare(move.to)}${into}`, `${name} ${move.captured ? 'ăn' : 'đến'} ${move.to}${into}`]) {
        const { moves: found, sure } = readMove(text, moves);
        const all = moves.filter((m) => m.piece === move.piece && m.to === move.to && m.promotion === move.promotion && !m.isKingsideCastle() && !m.isQueensideCastle());
        assert.deepEqual(found.map(id).sort(), all.map(id).sort(), `${fen}: "${text}"`);
        assert.equal(sure, all.length === 1, `${fen}: "${text}"`);
        said++;
      }
    }
  }
  assert.ok(said > 150000, String(said));
});

// Shuffled words must never be read as a sure move that the words do not name.
test('spoken: noise gives no sure move, unless it names one', () => {
  const pool = 'mã xe tượng hậu vua tốt a bê xê đê dê e ép giê hát b c d f g h một hai ba bốn năm sáu bảy tám 1 2 3 4 5 6 7 8 đi đến ăn phong ngắn dài không cờ này ơi sau bà'.split(' ').concat('nhập thành');
  let sure = 0;
  for (const [fen, moves] of positions(400)) {
    for (let i = 0; i < 60; i++) {
      const text = Array.from({ length: 1 + random(6) }, () => pool[random(pool.length)]).join(' ').replace(/ (đi|đến)(?= )/g, '');
      const read = readMove(text, moves);
      if (!read.sure) continue;
      sure++;
      const [move] = read.moves;
      if (move.isKingsideCastle() || move.isQueensideCastle()) { assert.match(text, /nhập thành/); continue; }
      const [file, rank] = saySquare(move.to).split(' ');
      const named = new RegExp(`(?:${file}|${move.to[0]}|${{ b: 'bê', c: 'xê|cờ', d: 'đê' }[move.to[0]] ?? file}) (?:${rank}|${move.to[1]})`);
      assert.ok(named.test(text) || /ăn (vua|hậu|xe|tượng|mã|tốt)/.test(text), `${fen}: "${text}" became ${id(move)}`);
    }
  }
  assert.ok(sure > 30, String(sure));
});
