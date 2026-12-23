// A chess clock. It runs only between start() and stop(), so it can wait while the game is not on screen.

export class Clock {
  // minutes 0 means no limit; `left` restores a saved clock
  constructor({ minutes = 0, increment = 0, left = null } = {}, now = () => performance.now()) {
    this.minutes = minutes;
    this.increment = increment;
    this.left = left ? { ...left } : { w: minutes * 60000, b: minutes * 60000 };
    this.now = now;
    this.side = null; // whose time is running
    this.since = 0;
  }

  get limited() { return this.minutes > 0; }

  time(side) {
    const running = this.side === side ? this.now() - this.since : 0;
    return Math.max(0, this.left[side] - running);
  }

  start(side) {
    if (!this.limited || this.side === side) return;
    this.stop();
    this.side = side;
    this.since = this.now();
  }

  stop() {
    if (this.side) this.left[this.side] = this.time(this.side);
    this.side = null;
  }

  // `side` has made its move
  press(side) {
    if (!this.limited) return;
    this.stop();
    this.left[side] += this.increment * 1000;
  }

  // the side that ran out, or null
  get expired() {
    if (!this.limited) return null;
    return ['w', 'b'].find((side) => this.time(side) <= 0) ?? null;
  }

  save() {
    return { minutes: this.minutes, increment: this.increment, left: { w: this.time('w'), b: this.time('b') } };
  }
}

export function formatTime(ms) {
  if (ms < 10000) return `0:0${(Math.floor(ms / 100) / 10).toFixed(1)}`;
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

// Can this side still win on time? Not with a bare king, or a king and one bishop or knight.
export function canMate(chess, side) {
  const others = chess.board().flat().filter((p) => p && p.color === side && p.type !== 'k').map((p) => p.type);
  return others.length > 1 || (others.length === 1 && !'bn'.includes(others[0]));
}
