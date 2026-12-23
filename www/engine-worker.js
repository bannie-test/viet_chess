// Runs the engine off the main thread, so the board keeps moving while the computer thinks.

import { findBestMove } from './engine.js';

self.onmessage = async ({ data: { id, fen, options } }) => {
  self.postMessage({ id, move: await findBestMove(fen, options) });
};
