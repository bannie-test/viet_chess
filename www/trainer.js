// Leads the player through a lesson or a puzzle on the game's board.
//
// It reports what the side panel shows through onShow, and never touches the page itself.

import { t } from './i18n.js';
import { satisfies } from './lessons.js';
import { tell } from './materials.js';

const split = (text) => ({ from: text.slice(0, 2), to: text.slice(2, 4), promotion: text[4] });
const RETRY_MS = 1300; // long enough to see what went wrong

export class Trainer {
  /**
   * @param {import('./game.js').ChessGame} game
   * @param {object} options
   * @param {(view: object) => void} options.onShow
   * @param {(id: string) => void} options.onLesson                 a lesson was finished
   * @param {(index: number, stars: number) => void} options.onPuzzle  a puzzle was solved
   */
  constructor(game, { onShow, onLesson, onPuzzle }) {
    Object.assign(this, { game, onShow, onLesson, onPuzzle });
    this.close();
  }

  openLesson(lesson) {
    this.close();
    this.lesson = lesson;
    this.load(0);
  }

  openPuzzle(puzzle, index) {
    this.close();
    this.puzzle = puzzle;
    this.index = index;
    this.slips = 0;
    this.load(0);
  }

  close() {
    clearTimeout(this.timer);
    this.lesson = this.puzzle = null;
    this.at = 0;
  }

  get step() {
    return this.lesson?.steps[this.at];
  }

  load(at) {
    clearTimeout(this.timer);
    this.at = at;
    this.path = []; // the player's moves in this step
    this.done = false;
    const { step, puzzle } = this;
    if (puzzle) {
      this.player = puzzle.fen.split(' ')[1];
      this.game.openExercise({ fen: puzzle.fen, player: this.player });
      this.show();
      return;
    }
    const reading = !step.goals && !step.want;
    this.player = step.lead ? (step.fen.split(' ')[1] === 'w' ? 'b' : 'w') : 'w';
    this.done = reading && !step.drag;
    this.game.openExercise({ fen: step.fen, player: this.player, goals: step.goals, locked: reading || !!step.lead });
    if (step.lead) this.later(() => this.game.play(split(step.lead)), 700);
    if (step.show) this.game.showHint(split(step.solution[0]));
    this.show();
  }

  later(run, ms) {
    clearTimeout(this.timer);
    this.timer = setTimeout(run, ms);
  }

  show(verdict = '', right = false) {
    this.shown = [verdict, right];
    const { lesson, puzzle, at, done } = this;
    const last = !puzzle && at === lesson.steps.length - 1;
    this.onShow({
      heading: puzzle ? t('Câu đố {n}', { n: this.index + 1 }) : t(lesson.title),
      text: puzzle
        ? tell(`${this.player === 'w' ? 'Son' : 'Chàm'} đi trước, chiếu hết trong {n} nước.`, { n: puzzle.moves })
        : tell(this.step.text),
      steps: puzzle ? null : lesson.steps.map((_, i) => i < at || (i === at && done)),
      verdict: tell(verdict, { n: puzzle ? puzzle.moves - this.path.length : 0 }),
      right,
      done,
      last,
      canHint: !done && !!(puzzle || this.step.solution),
      next: t(puzzle ? 'Câu tiếp theo' : last ? 'Xong' : 'Tiếp'),
    });
  }

  // The same again, in another language or with other names for the sides.
  refresh() {
    if (this.lesson || this.puzzle) this.show(...this.shown);
  }

  // --- what the player does ---
  settled(move) {
    if (!this.lesson && !this.puzzle) return;
    if (move.color !== this.player) { // the other side has moved, now it is the player's turn
      this.game.lock(false);
      return;
    }
    this.path.push(move.from + move.to + (move.promotion ?? ''));
    if (this.puzzle) this.checkPuzzle(move);
    else this.checkStep(move);
  }

  checkPuzzle(move) {
    const { puzzle, path, game } = this;
    if (game.chess.isCheckmate()) {
      this.finish('Chiếu hết!');
      this.onPuzzle(this.index, this.stars);
    } else if (path.length < puzzle.moves && path.at(-1) === puzzle.line[path.length * 2 - 2]) {
      game.lock(true);
      this.show('Đúng rồi, còn {n} nước nữa.', true);
      this.later(() => game.play(split(puzzle.line[path.length * 2 - 1])), 500);
    } else {
      this.slips++;
      this.retry('Chưa đúng, thử lại nhé.', () => this.again(move.before));
    }
  }

  get stars() {
    return Math.max(1, 3 - this.slips);
  }

  checkStep(move) {
    const { step, game } = this;
    const wrong = step.wrong ?? 'Chưa đúng, thử lại nhé.';
    if (step.want) {
      if (satisfies(step.want, move, game.chess)) this.finish('Đúng rồi!');
      else this.retry(wrong);
      return;
    }
    const goals = game.goals.filter((square) => square !== move.to);
    if (!goals.length) { this.finish('Đúng rồi!'); return; }
    if (step.strict && goals.length === game.goals.length) { this.retry(wrong); return; }
    game.keepTurn(goals);
    if (!game.chess.moves().length) this.retry('Hết đường đi, thử lại nhé.');
  }

  finish(verdict) {
    this.done = true;
    this.game.goals = [];
    this.game.lock(true);
    this.show(verdict, true);
    if (this.lesson && this.at === this.lesson.steps.length - 1) this.onLesson(this.lesson.id);
  }

  retry(verdict, back = () => this.load(this.at)) {
    this.game.lock(true);
    this.show(verdict);
    this.later(back, RETRY_MS);
  }

  // Takes back a wrong move in a puzzle, and keeps the right ones before it.
  again(fen) {
    this.path.pop();
    this.game.openExercise({ fen, player: this.player });
    this.show();
  }

  dragged() {
    if (!this.step?.drag || this.done) return;
    this.done = true;
    this.show('Đúng rồi!', true);
  }

  restart() {
    this.load(this.at);
  }

  hint() {
    if (this.done) return;
    const { puzzle, path, step } = this;
    const solution = puzzle ? puzzle.line.filter((_, i) => i % 2 === 0) : step.solution;
    if (puzzle) this.slips = Math.max(1, this.slips);
    if (path.some((move, i) => move !== solution[i])) this.load(this.at); // off the known path: from the start
    this.game.showHint(split(solution[this.path.length]));
  }

  // The next step, or false when the lesson is over.
  next() {
    if (!this.lesson || this.at + 1 >= this.lesson.steps.length) {
      if (this.lesson) this.onLesson(this.lesson.id);
      return false;
    }
    this.load(this.at + 1);
    return true;
  }
}
