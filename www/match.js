// Keeps the board and an online room the same. The server decides the order of moves, the clocks and how
// the game ended; the board checks that every move is a legal one.

import { Room } from './online.js';
import { canMate } from './clock.js';
import { TEAM_NAME } from './game.js';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const other = (side) => (side === 'w' ? 'b' : 'w');
const toMove = (text) => ({ from: text.slice(0, 2), to: text.slice(2, 4), promotion: text[4] });

export class Match {
  // onStart(view): a game begins or is loaded, before it is on the board
  // onView(view): something may have changed   onGone(), onConnection(connected): see Room
  constructor(game, seat, { onStart, onView, onGone, onConnection }) {
    this.game = game;
    this.seat = { id: seat.id, token: seat.token };
    this.onStart = onStart;
    this.onView = onView;
    this.view = null;
    this.shown = 0; // the number of the game that is on the board
    this.room = new Room(seat, { onView: (view) => this.receive(view), onGone, onConnection });
  }

  get onBoard() {
    return this.shown > 0 && this.game.remote && this.game.mode === 'play';
  }

  receive(view) {
    this.view = view;
    if (this.onBoard) this.sync();
    this.onView(view);
  }

  // Puts the room's game on the board.
  show() {
    const { view, game } = this;
    this.shown = view.game;
    this.broken = false;
    this.onStart(view);
    game.openGame({ start: START, moves: view.moves.map(toMove), player: view.you, level: game.level, remote: true });
    this.sync();
  }

  get played() {
    return this.game.chess.history({ verbose: true }).map((move) => move.lan);
  }

  sync() {
    const { view, game } = this;
    if (this.shown !== view.game) { this.show(); return; }
    if (game.moving) return; // comes back when the move has settled
    const { played } = this;
    const { moves } = view;
    const agree = moves.slice(0, played.length).every((move, i) => move === played[i]);
    if (agree && moves.length === played.length + 1 && !game.result) {
      try {
        game.play(toMove(moves.at(-1)));
      } catch {
        this.stop();
      }
      return;
    }
    if (agree && played.length === moves.length + 1 && view.status === 'playing') {
      this.send(); // the server has not got this player's move yet
      return;
    }
    if (!agree || played.length !== moves.length) {
      if (game.result && this.broken) return;
      game.openGame({ start: START, moves: moves.map(toMove), player: view.you, level: game.level, remote: true });
      if (this.played.length !== moves.length) { this.stop(); return; }
    }
    if (view.status === 'over' && !game.result) this.finish();
  }

  // A move was made on the board, by either side.
  moved(move) {
    if (this.onBoard && move.color === this.view.you) this.send();
  }
  // A move has finished its animation.
  settled() {
    if (this.onBoard) this.sync();
  }

  send() {
    const { played, game } = this;
    const { chess } = game;
    this.act('move', {
      ply: played.length - 1, move: played.at(-1),
      ended: chess.isCheckmate() ? 'mate' : chess.isGameOver() ? 'draw' : null,
    });
  }

  finish() {
    const { reason, winner, you } = this.view;
    const { game } = this;
    const loser = winner && other(winner);
    const wins = winner && `Phe ${TEAM_NAME[winner]} thắng`;
    if (reason === 'resign') game.finish({ title: winner === you ? 'Đối thủ đầu hàng' : 'Đầu hàng', note: wins, winner });
    else if (reason === 'left') game.finish({ title: 'Bỏ ván', note: `Phe ${TEAM_NAME[loser]} rời ván, phe ${TEAM_NAME[winner]} thắng`, winner });
    else if (reason === 'agreed') game.finish({ title: 'Hòa cờ', note: 'Hai bên đồng ý hòa', winner: null });
    else if (reason === 'abort') game.finish({ title: 'Đã hủy ván', note: 'Ván dừng trước khi hai bên cùng đi, không tính thắng thua', winner: null });
    else if (reason === 'time') {
      game.finish(canMate(game.chess, winner)
        ? { title: 'Hết giờ', note: wins, winner }
        : { title: 'Hòa cờ', note: `Phe ${TEAM_NAME[loser]} hết giờ, bên kia không đủ quân để thắng`, winner: null });
    } else this.stop(); // a mate or draw that is not on the board
  }

  // The other app sent something that the rules do not allow.
  stop() {
    this.broken = true;
    this.game.finish({ title: 'Ván bị dừng', note: 'Đối thủ gửi một nước không hợp lệ', winner: null });
  }

  act(action, more = {}) {
    return this.room.act(action, { game: this.view?.game, ...more });
  }

  refresh() { return this.room.refresh(); }

  // Gives up the seat. A game still going on is lost.
  leave() {
    const gone = this.act('leave');
    this.room.close();
    return gone;
  }
}
