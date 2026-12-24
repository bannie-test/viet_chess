// Looks back over a finished game: how good was each move, and what would have been better?

import { t } from './i18n.js';
import { Chess } from './vendor/chess.js';

const SEARCH = { ms: 350, maxDepth: 4, noise: 0 };
const WON = 1000; // beyond this a side is simply winning, so differences no longer matter
const cap = (score) => Math.max(-WON, Math.min(WON, score));

export const GRADES = {
  best: { label: 'Nước hay nhất', mark: '★' },
  good: { label: 'Nước tốt', mark: '' },
  slip: { label: 'Chưa chính xác', mark: '?!' },
  error: { label: 'Sai lầm', mark: '?' },
  blunder: { label: 'Sai lầm lớn', mark: '??' },
};

// loss: how much worse the position became for the player, in centipawns
export function grade(loss, isBest) {
  if (isBest) return 'best';
  if (loss >= 300) return 'blunder';
  if (loss >= 150) return 'error';
  if (loss >= 70) return 'slip';
  return 'good';
}

/**
 * Searches every position of the game in a worker, one after the other.
 * @param {{start: string, moves: string[]}} game
 * @param {object} options
 * @param {(done: number, total: number) => void} options.onProgress
 * @param {AbortSignal} options.signal
 * @returns {Promise<{scores: number[], moves: {grade: string, best: object, bestSan: string}[]}>}
 *   scores has one entry per position, in centipawns for White
 */
export async function analyse({ start, moves }, { onProgress = () => {}, signal } = {}) {
  const chess = new Chess(start);
  const worker = new Worker(new URL('./engine-worker.js', import.meta.url), { type: 'module' });
  const ask = (fen) => new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => resolve(data.move);
    worker.onerror = reject;
    signal?.addEventListener('abort', () => reject(signal.reason), { once: true });
    worker.postMessage({ fen, options: SEARCH });
  });
  const lookAt = async () => {
    const side = chess.turn() === 'w' ? 1 : -1;
    if (chess.isCheckmate()) return { score: -side * WON };
    if (chess.isGameOver()) return { score: 0 };
    const best = await ask(chess.fen());
    return { score: side * cap(best.score), best };
  };

  try {
    signal?.throwIfAborted();
    const scores = [], graded = [];
    let here = await lookAt();
    scores.push(here.score);
    for (const [i, san] of moves.entries()) {
      const { best } = here;
      const side = chess.turn() === 'w' ? 1 : -1;
      const bestSan = new Chess(chess.fen()).move(best).san;
      const played = chess.move(san);
      const isBest = played.from === best.from && played.to === best.to && played.promotion === best.promotion;
      const next = await lookAt();
      const loss = Math.max(0, side * (here.score - next.score));
      graded.push({ grade: grade(loss, isBest || played.san.endsWith('#')), best, bestSan });
      scores.push(next.score);
      here = next;
      onProgress(i + 1, moves.length);
    }
    return { scores, moves: graded };
  } finally {
    worker.terminate();
  }
}

export function toPgn({ start, moves, player, winner, date, online }, level) {
  const chess = new Chess(start);
  for (const move of moves) chess.move(move);
  const computer = online ? t('Doi thu') : t('May ({level})', { level });
  chess.setHeader('Event', 'Cosplayed Chess');
  chess.setHeader('Date', new Date(date).toISOString().slice(0, 10).replaceAll('-', '.'));
  chess.setHeader('White', player === 'b' ? computer : t(player ? 'Nguoi choi' : 'Phe Son'));
  chess.setHeader('Black', player === 'w' ? computer : t(player ? 'Nguoi choi' : 'Phe Cham'));
  const result = winner === 'w' ? '1-0' : winner === 'b' ? '0-1' : '1/2-1/2';
  chess.setHeader('Result', result);
  const pgn = chess.pgn();
  return pgn.endsWith(result) ? pgn : `${pgn.replace(/ \*$/, '')} ${result}`;
}
