// Moves by voice: the microphone, and the conversation around one move.

import { likelyPhrases, readAnswer, readGuesses, sayMove, writeMove } from './spoken.js';

// ------------------------------------------------- the phone or the browser ---
// Both offer listen(phrases, onPartial) -> guesses, speak(text) and stop(). Failures carry a `code`.

function phoneEars(Voice) {
  let onPartial = null;
  Voice.addListener('partial', ({ text }) => onPartial?.(text));
  return {
    available: async () => (await Voice.available()).available,
    async listen(phrases, partial) {
      onPartial = partial;
      try { return (await Voice.listen({ phrases })).guesses; } finally { if (onPartial === partial) onPartial = null; }
    },
    speak: (text) => Voice.speak({ text }),
    stop: () => Voice.stop(),
  };
}

function browserEars(Recognition) {
  let current = null, endSpeech = null;
  const CODE = { 'not-allowed': 'denied', 'service-not-allowed': 'denied', 'audio-capture': 'denied', network: 'network', 'no-speech': 'nothing', aborted: 'stopped' };
  return {
    available: async () => true,
    listen: (phrases, onPartial) => new Promise((resolve, reject) => {
      current?.abort();
      const fail = (code) => reject(Object.assign(new Error('Did not hear a move'), { code }));
      const ears = current = Object.assign(new Recognition(), { lang: 'vi-VN', maxAlternatives: 5, interimResults: true });
      ears.onresult = ({ results }) => {
        const last = results[results.length - 1];
        if (last.isFinal) resolve(Array.from(last, ({ transcript }) => transcript));
        else onPartial(last[0].transcript);
      };
      ears.onerror = ({ error }) => fail(CODE[error] ?? 'broken');
      ears.onend = () => { if (current === ears) current = null; fail('nothing'); }; // does nothing after a result
      try { ears.start(); } catch { fail('broken'); }
    }),
    speak: (text) => new Promise((resolve) => {
      const voice = window.speechSynthesis?.getVoices().find(({ lang }) => /^vi/i.test(lang));
      if (!voice) { resolve(); return; }
      const line = Object.assign(new SpeechSynthesisUtterance(text), { voice, lang: voice.lang });
      endSpeech = line.onend = line.onerror = () => resolve();
      speechSynthesis.speak(line);
    }),
    stop: async () => { current?.abort(); window.speechSynthesis?.cancel(); endSpeech?.(); },
  };
}

// Null where there is no speech recognition at all.
export async function findEars(plugin) {
  const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  const ears = plugin ? phoneEars(plugin) : Recognition ? browserEars(Recognition) : null;
  try { return ears && await ears.available() ? ears : null; } catch { return null; }
}

// --------------------------------------------------------- the conversation ---
const TROUBLE = {
  denied: 'Game chưa được dùng micrô. Hãy cho phép trong phần cài đặt của máy.',
  network: 'Nhận giọng nói cần có mạng. Hãy kiểm tra mạng rồi thử lại.',
  nothing: 'Chưa nghe thấy gì. Hãy bấm micrô rồi nói lại.',
  busy: 'Micrô đang bận. Hãy thử lại.',
  broken: 'Máy này chưa nhận được giọng nói tiếng Việt.',
};
const TRIES = 3; // how often it goes on listening by itself for one move

export class VoiceMoves {
  /**
   * @param {object} game     the ChessGame
   * @param {object} ears     from findEars()
   * @param {object} options
   * @param {() => object} options.settings            { voiceConfirm, voiceSpeak, autoQueen }
   * @param {(view: object | null) => void} options.onView
   *   { listening, text, moves } for the page to show, or null when it is over
   */
  constructor(game, ears, { settings, onView }) {
    Object.assign(this, { game, ears, settings, onView });
    this.round = 0; // goes up when the conversation starts, ends or is cut short
    this.asked = null; // the move waiting for a yes or no
    this.active = false;
  }

  start() {
    if (!this.game.canPlay) return;
    this.stop();
    this.active = true;
    this.tries = 0;
    this.fen = this.game.chess.fen();
    this.legal = this.game.chess.moves({ verbose: true });
    this.hear('Hãy nói nước đi, ví dụ "Mã F3"');
  }

  // Ends the conversation. A question on the board goes too.
  stop() {
    this.round++;
    const { active, asked } = this;
    this.active = false;
    this.asked = null;
    if (!active) return;
    this.ears.stop().catch(() => {});
    if (asked && this.game.pending) this.game.confirm(false);
    this.onView(null);
  }

  // The page calls this whenever the game changes: a move by hand, a move taken back, another game.
  sync() {
    if (!this.active) return;
    if (this.game.chess.fen() !== this.fen || !this.game.canPlay || (this.asked && !this.game.pending)) this.stop();
  }

  show(text, extra = {}) {
    this.onView({ listening: false, text, moves: [], ...extra });
  }

  // Says something, and then waits for an answer. Null when the conversation went on without it.
  async listen(text, { say = '', moves = [] } = {}) {
    const round = ++this.round;
    if (say && this.settings().voiceSpeak) {
      this.show(text, { moves });
      await this.ears.speak(say).catch(() => {}); // speaking first, or it would hear itself
      if (round !== this.round) return null;
    }
    this.show(text, { moves, listening: true });
    try {
      const guesses = await this.ears.listen(likelyPhrases(this.legal), (heard) => {
        if (round === this.round) this.show(text, { moves, listening: true, heard });
      });
      return round === this.round ? guesses : null;
    } catch (err) {
      if (round !== this.round) return null;
      if (err.code === 'stopped') { this.stop(); return null; }
      this.show(this.asked ? text : TROUBLE[err.code] ?? TROUBLE.broken, { moves });
      return null;
    }
  }

  async hear(text, options) {
    this.tries++;
    const guesses = await this.listen(text, options);
    if (guesses) this.understand(guesses, options?.moves);
  }

  // Works out the move. With `choices`, the answer may be just what sets them apart: "b1", or "Hậu".
  understand(guesses, choices = []) {
    let read = null;
    if (choices.length) {
      const { to } = choices[0];
      const short = guesses.flatMap((text) => [text, `${text} ${to}`, `${to} ${text}`]);
      read = readGuesses(short, choices);
      if (read.moves.length !== 1) read = null;
    }
    read ??= readGuesses(guesses, this.legal);
    let { moves } = read;
    const promotions = moves.length > 1 && moves.every(({ from, to, promotion }) => promotion && from === moves[0].from && to === moves[0].to);
    if (promotions && this.settings().autoQueen) moves = moves.filter(({ promotion }) => promotion === 'q');
    if (!moves.length) {
      if (readAnswer(guesses) === false) { this.stop(); return; } // "thôi"
      const text = read.understood ? `Không có nước "${read.text.trim()}". Hãy nói nước khác.` : `Chưa hiểu "${read.text.trim()}". Hãy nói lại.`;
      if (this.tries < TRIES) this.hear(text, { say: read.understood ? 'Không đi được nước đó' : 'Bạn nói lại nhé' });
      else this.show(text);
      return;
    }
    if (moves.length > 1) {
      const text = promotions ? 'Phong quân gì?' : 'Bạn muốn đi nước nào?';
      if (this.tries < TRIES + 1) this.hear(text, { say: text, moves });
      else this.show(text, { moves });
      return;
    }
    if (read.sure && !this.settings().voiceConfirm) this.play(moves[0]);
    else this.ask(moves[0]);
  }

  // The player picked one of the moves on screen by hand.
  pick(move) {
    if (this.active) this.play(move);
  }

  play(move) {
    const { game, fen } = this;
    this.asked = null;
    this.stop();
    if (game.canPlay && game.chess.fen() === fen) game.play({ from: move.from, to: move.to, promotion: move.promotion });
  }

  async ask(move, again = false) {
    if (!again && !this.game.propose(move)) { this.stop(); return; }
    this.asked = move;
    const guesses = await this.listen(`${writeMove(move)}?`, { say: again ? 'Đúng hay không?' : `${sayMove(move)}, đúng không?` });
    if (!guesses) return;
    const answer = readAnswer(guesses);
    if (answer) { this.play(move); return; }
    if (answer === null) {
      // neither yes nor no: perhaps another move, said right away
      const { moves } = readGuesses(guesses, this.legal);
      const other = moves.length && !moves.includes(move);
      if (!other) {
        if (!again) this.ask(move, true); // once more, then the buttons are left
        else this.show(`${writeMove(move)}?`);
        return;
      }
    }
    this.asked = null;
    this.game.confirm(false);
    if (answer === null) this.understand(guesses);
    else if (this.tries < TRIES) this.hear('Vậy bạn muốn đi nước nào?', { say: 'Vậy bạn đi nước nào?' });
    else this.stop();
  }
}
