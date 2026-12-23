// The computer opponent: iterative-deepening alpha-beta with a capture search, on top of chess.js.
//
//   const move = await findBestMove(fen, { seen, ...LEVELS.kho });
//
// It uses chess.js's internal 0x88 board and its _moves/_makeMove/_undoMove, which are much faster
// than the public API. Those are private, so re-check this file when updating vendor/chess.js.

import { Chess } from './vendor/chess.js'; // a path, because import maps do not reach workers

// How each difficulty plays: search depth, thinking time and how careless it is (in centipawns).
export const LEVELS = {
  de: { maxDepth: 1, ms: 300, noise: 140 },
  vua: { maxDepth: 2, ms: 700, noise: 45 },
  kho: { maxDepth: 4, ms: 1200, noise: 4 },
  ratkho: { maxDepth: 12, ms: 4000, noise: 2 },
};

const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const MATE = 30000;
const INFINITY = 1e6;

class OutOfTime extends Error {}

const squareName = (i) => 'abcdefgh'[i & 7] + (8 - (i >> 4));
const centrality = (col, row) => 3.5 - Math.max(Math.abs(col - 3.5), Math.abs(row - 3.5));

// The position without move counters, for spotting repetitions.
export const positionKey = (chess) => chess.fen().split(' ').slice(0, 4).join(' ');

function placementBonus(type, col, rank, center, minorAndMajor) {
  const undeveloped = rank === 0 ? 12 : 0;
  switch (type) {
    case 'p': return rank * rank * 1.6 + (col > 1 && col < 6 ? rank * 4 : 0);
    case 'n': return center * 13 - undeveloped;
    case 'b': return center * 7 - undeveloped;
    case 'r': return (rank === 6 ? 20 : 0) + (col === 3 || col === 4 ? 6 : 0);
    case 'q': return center * 2;
    default: // king: hide while there are pieces on the board, walk to the centre in the endgame
      if (minorAndMajor <= 2600) return center * 11;
      if (rank !== 0) return -28 * rank;
      if (col === 6 || col === 2 || col === 1) return 34;
      return col === 7 || col === 0 ? 18 : 0;
  }
}

// Static score in centipawns, from the side to move.
function evaluate(chess) {
  const board = chess._board;
  const material = { w: 0, b: 0 };
  const king = {};
  let minorAndMajor = 0;
  for (let i = 0; i < 128; i++) {
    if (i & 0x88) { i += 7; continue; }
    const piece = board[i];
    if (!piece) continue;
    material[piece.color] += VALUE[piece.type];
    if (piece.type === 'k') king[piece.color] = i;
    else if (piece.type !== 'p') minorAndMajor += VALUE[piece.type];
  }

  let score = 0;
  for (let i = 0; i < 128; i++) {
    if (i & 0x88) { i += 7; continue; }
    const piece = board[i];
    if (!piece) continue;
    const col = i & 7;
    const rank = piece.color === 'w' ? 7 - (i >> 4) : i >> 4;
    const value = VALUE[piece.type] + placementBonus(piece.type, col, rank, centrality(col, rank), minorAndMajor);
    score += piece.color === chess._turn ? value : -value;
  }

  // When clearly winning, drive the enemy king to the edge and bring our own king closer.
  for (const [us, them] of [['w', 'b'], ['b', 'w']]) {
    if (material[us] < material[them] + 400 || material[them] >= 700) continue;
    const a = king[us], b = king[them];
    const distance = Math.abs((a & 7) - (b & 7)) + Math.abs((a >> 4) - (b >> 4));
    const drive = (3 - centrality(b & 7, b >> 4)) * 24 + (14 - distance) * 9;
    score += us === chess._turn ? drive : -drive;
  }
  return score;
}

// Most valuable victim first, by the least valuable attacker.
const moveOrder = (m) =>
  (m.captured ? VALUE[m.captured] * 10 - VALUE[m.piece] : 0) + (m.promotion ? VALUE[m.promotion] : 0);

function checkClock(clock) {
  if ((++clock.nodes & 255) === 0 && performance.now() > clock.end) throw new OutOfTime();
}

function withMove(chess, move, fn) {
  chess._makeMove(move);
  try { return fn(); } finally { chess._undoMove(); }
}

// Keep searching captures and queen promotions until the position is quiet.
function quiesce(chess, alpha, beta, clock) {
  checkClock(clock);
  const standing = evaluate(chess);
  if (standing >= beta) return beta;
  alpha = Math.max(alpha, standing);
  const moves = chess._moves({ legal: true })
    .filter((m) => m.captured || m.promotion === 'q')
    .sort((a, b) => moveOrder(b) - moveOrder(a));
  for (const move of moves) {
    const score = withMove(chess, move, () => -quiesce(chess, -beta, -alpha, clock));
    if (score >= beta) return beta;
    alpha = Math.max(alpha, score);
  }
  return alpha;
}

function search(chess, depth, alpha, beta, ply, clock) {
  checkClock(clock);
  const moves = chess._moves({ legal: true });
  if (!moves.length) return chess.isCheck() ? -MATE + ply : 0;
  if (chess._halfMoves >= 100) return 0;
  if (depth <= 0) return quiesce(chess, alpha, beta, clock);
  moves.sort((a, b) => moveOrder(b) - moveOrder(a));
  for (const move of moves) {
    const score = withMove(chess, move, () => -search(chess, depth - 1, -beta, -alpha, ply + 1, clock));
    if (score >= beta) return score;
    alpha = Math.max(alpha, score);
  }
  return alpha;
}

/**
 * Picks a move for the side to move.
 * @param {string} fen
 * @param {object} options
 * @param {Record<string, number>} options.seen  how often each positionKey has occurred in the game
 * @param {number} options.ms                    thinking time
 * @param {number} options.maxDepth              how many plies to look ahead at most
 * @param {number} options.noise                 random error per move, in centipawns
 * @returns {Promise<{from: string, to: string, promotion?: string, score: number} | null>} score is in
 *   centipawns for the side to move; null when there is no move
 */
export async function findBestMove(fen, { seen = {}, ms = 1200, maxDepth = 12, noise = 4 } = {}) {
  const chess = new Chess(fen);
  const byScore = (a, b) => b.score - a.score;
  let ranked = chess._moves({ legal: true })
    .map((move) => ({ move, score: moveOrder(move) + Math.random() }))
    .sort(byScore);
  let best = ranked[0];
  if (!best) return null;

  const deadline = performance.now() + ms;
  for (let depth = 1; depth <= maxDepth; depth++) {
    const scored = [];
    let top = -INFINITY;
    try {
      for (const { move } of ranked) {
        const clock = { nodes: 0, end: depth === 1 ? Infinity : deadline }; // depth 1 always finishes
        if (performance.now() > clock.end) throw new OutOfTime();
        let score = withMove(chess, move, () =>
          (seen[positionKey(chess)] || 0) >= 2
            ? 0 // would be a threefold repetition
            : -search(chess, depth - 1, -INFINITY, -top + noise + 8, 1, clock));
        score += Math.random() * noise; // variety between games, and mistakes on the easy levels
        scored.push({ move, score });
        top = Math.max(top, score);
      }
    } catch (err) {
      if (!(err instanceof OutOfTime)) throw err;
      // use the unfinished depth only if it got as far as the previous best move
      scored.sort(byScore);
      if (scored.some((s) => s.move === best.move)) best = scored[0];
      break;
    }
    ranked = scored.sort(byScore);
    best = ranked[0];
    if (best.score > MATE - 1000) break;
  }
  return { from: squareName(best.move.from), to: squareName(best.move.to), promotion: best.move.promotion, score: best.score };
}
