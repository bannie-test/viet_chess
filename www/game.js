// The playable 3D chess game: scene, camera, input, animation and rules.
//
//   import { ChessGame } from './game.js';
//   const game = new ChessGame(canvas, { onChange: (state) => {}, onDrag: () => {} });
//
// It is always in one of three modes: 'play' (a game), 'exercise' (lessons and puzzles, led by the
// caller through onSettled) or 'view' (stepping through a finished game).
//
// The canvas fills its parent element. Throws if WebGL is not available.

import * as THREE from 'three';
import { Chess } from './vendor/chess.js';
import { SQUARE, createBoard } from './board.js';
import { LEVELS, findBestMove, positionKey } from './engine.js';
import { localSan, moveText, pieceName, t } from './i18n.js';
import { MATERIALS, SIDE, TEAM_NAME, tellResult } from './materials.js';
import { KINDS, loadSide } from './models.js';

const SHADOW_RADIUS = { vua: 118, hau: 108, tuong: 122, ma: 122, xe: 116, tot: 100 };

const TOP_DOWN = 1.5605; // just short of 90°, so "up" stays defined
const YAW = { w: 0, b: Math.PI };
const PITCH = 0.86, PITCH_NARROW = 1.02; // upright screens have the height to look more from above
const TRAY_SCALE = 0.52;
const TRAY_ROW = 15; // on upright screens, captured pieces in one row before and one behind the board
const NARROW = 1.25; // below this width / height there is no room for captured pieces beside the board
const SPEED = { cham: 1.7, vua: 1, nhanh: 0.5, tat: 0 }; // how long moves take, relative to normal
const ATTACK_RATE = { cham: 0.8, vua: 1, nhanh: 1.5 }; // how fast attacks at full length are


const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const opponent = (color) => (color === 'w' ? 'b' : 'w');
const squareCenter = (square) => [
  (square.charCodeAt(0) - 97 - 3.5) * SQUARE,
  (3.5 - (Number(square[1]) - 1)) * SQUARE,
];

const shadowGeometry = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
const shadowMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.34, depthWrite: false });

// ---------------------------------------------------------- square markers ---
const plainColor = (hex) => new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);
function markerMaterial(hex, opacity, extra) {
  return new THREE.MeshBasicMaterial({ color: plainColor(hex), transparent: true, opacity, depthWrite: false, ...extra });
}

function frameGeometry(width) {
  const outer = SQUARE / 2 - 3, inner = outer - width;
  const path = (points) => points.map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape(path([[-outer, -outer], [outer, -outer], [outer, outer], [-outer, outer]]));
  shape.holes.push(new THREE.Path(path([[-inner, -inner], [-inner, inner], [inner, inner], [inner, -inner]])));
  return new THREE.ShapeGeometry(shape);
}

const flat = (geometry) => geometry.rotateX(-Math.PI / 2);
const MARKER = {
  square: flat(new THREE.PlaneGeometry(SQUARE - 6, SQUARE - 6)),
  dot: flat(new THREE.CircleGeometry(46, 40)),
  ring: flat(new THREE.RingGeometry(140, 164, 56)),
  frame: flat(frameGeometry(18)),
};
const PAINT = {
  move: markerMaterial(0x2f7a55, 0.95),
  moveThrough: markerMaterial(0x2f7a55, 0.6, { depthTest: false }), // visible through pieces in front
  selected: markerMaterial(0x2f7a55, 0.5),
  lastMove: markerMaterial(0x35689a, 0.55),
  goal: markerMaterial(0x8f2415, 0.9),
  goalThrough: markerMaterial(0x8f2415, 0.45, { depthTest: false }),
  goalFill: markerMaterial(0xd8432b, 0.4),
  hint: markerMaterial(0x8f2415, 0.6),
  hintThrough: markerMaterial(0x8f2415, 0.6, { depthTest: false }),
  check: markerMaterial(0xd8432b, 0.75),
  cursor: markerMaterial(0x1d1714, 0.95),
};

// -------------------------------------------------------------------- game ---
export class ChessGame {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {object} [options]
   * @param {(state: object) => void} [options.onChange]  called with everything the UI shows
   * @param {() => void} [options.onDrag]                 the player started turning the board by hand
   * @param {(name: 'select'|'move'|'capture'|'promote'|'check'|'end', acted: boolean) => void} [options.onSound]
   *   acted: an attack or the checkmate scene has already sounded it
   * @param {(name: string, volume: number, scene: 'attack'|'mate') => void} [options.onTone]  a tone of a scene
   * @param {() => void} [options.onHush]                 the scene was cut short
   * @param {(move: object) => void} [options.onMove]     a move was made, before its animation
   * @param {(move: object) => void} [options.onSettled]  a move finished its animation
   * @param {(ms: number) => number} [options.thinkTime]  shortens the computer's thinking time to suit the clock
   * @param {object} [options.settings]                   see configure()
   * @param {object} [options.saved]                      a game from save(), to carry on with
   */
  constructor(canvas, {
    onChange = () => {}, onDrag = () => {}, onSound = () => {}, onTone = () => {}, onHush = () => {}, onMove = () => {}, onSettled = () => {},
    thinkTime = (ms) => ms, settings = {}, saved = null,
  } = {}) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.onDrag = onDrag;
    this.onSound = onSound;
    this.onTone = onTone;
    this.onHush = onHush;
    this.onMove = onMove;
    this.onSettled = onSettled;
    this.thinkTime = thinkTime;
    this.settings = {
      confirm: false, autoQueen: false, targets: true, lastMove: true, coords: true, flip: false,
      speed: 'vua', view: 'nghieng', material: 'dongho', attacks: true, ...settings,
    };

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the print shader writes final colours
    this.renderer.setClearColor(0, 0);
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';

    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(24, 1, 500, 24000);
    this.cameraGoal = null;
    this.bottom = 'w'; // the side nearest the viewer

    this.pieceLayer = new THREE.Group();
    this.markerLayer = new THREE.Group();
    this.trayLayer = new THREE.Group();
    this.scene.add(this.pieceLayer, this.markerLayer, this.trayLayer);

    this.mode = 'play';
    this.chess = new Chess();
    this.ended = null; // { title, note, winner } when a game ends by resignation, time or agreement
    this.goals = []; // squares to reach, in an exercise
    this.locked = false; // the exercise is not waiting for a move
    this.review = null; // { start, moves, ply } in 'view' mode
    this.player = 'w'; // the side the person plays; null for two players
    this.remote = false; // the other side is a person elsewhere, whose moves the caller plays
    this.brisk = false; // the game is against the clock: attacks are short and leave the camera alone
    this.level = 'vua'; // a key of LEVELS
    this.pieces = new Map(); // square -> piece group
    this.tweens = [];
    this.actions = new Set(); // moves still being shown; the rules are always ahead of them
    this.theatre = null; // acts out captures; loaded after the board
    this.cinema = null; // the attack or checkmate that has the camera
    this.mate = null; // the checkmate scene, also after it has ended
    this.zoom = 0; // how far the camera is on its way to this.closeUp
    this.closeUp = null;
    this.waiting = []; // called when the camera is back
    this.ready = false;
    this.disposed = false;
    this.worker = null; // exists only while the engine is thinking
    this.hint = null; // a move suggested to the player
    this.hinting = false;
    this.cursor = null; // keyboard cursor square
    this.clearSelection();
    if (saved) this.restore(saved);
    [this.yaw, this.pitch] = this.homeView(this.player || 'w');

    this.raycaster = new THREE.Raycaster();
    this.boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.frame = 0;
    this.lastTime = 0;

    this.bindInput();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement);
    canvas.addEventListener('webglcontextrestored', () => this.repaint()); // Android may drop it in the background
    this.load();
  }

  async load() {
    // the board coordinates are painted once, so their font has to be there first
    const font = document.fonts.load('400 48px Lalezar', 'abcdefgh12345678').catch(() => {});
    await Promise.all([this.loadMaterial(), font]);
    if (this.disposed) return;
    this.drawBoard();
    this.ready = true;
    this.resize();
    this.refresh();
    setTimeout(() => this.openTheatre(), 200);
  }

  // Loads the pieces of the chosen material. False when another one was chosen meanwhile.
  async loadMaterial() {
    const { material } = this.settings;
    const { sides } = MATERIALS[material];
    const [w, b] = await Promise.all([loadSide(sides.w), loadSide(sides.b)]);
    if (this.disposed || material !== this.settings.material) {
      w.dispose();
      b.dispose();
      return false;
    }
    const before = this.sets;
    this.sets = { w, b };
    this.material = material;
    PAINT.lastMove.color.copy(plainColor(MATERIALS[material].lastMove));
    shadowMaterial.color.copy(plainColor(MATERIALS[material].shadow));
    if (before) { this.placePieces(); before.w.dispose(); before.b.dispose(); }
    return true;
  }

  async changeMaterial() {
    try {
      if (!await this.loadMaterial()) return;
    } catch (err) {
      console.warn('Could not change the material:', err);
      return;
    }
    this.drawBoard();
    this.openTheatre();
    this.refresh();
  }

  async openTheatre() {
    try {
      const { AttackStage, Mate } = await import('./attack.js');
      if (this.disposed) return;
      this.Mate = Mate;
      this.endScenes();
      this.theatre?.dispose();
      this.theatre = new AttackStage({ renderer: this.renderer, scene: this.scene, camera: this.camera, narrow: this.narrow });
    } catch (err) {
      console.warn('Playing without attacks:', err);
    }
  }

  // The graphics memory was lost. The full pieces do not keep their pictures, so they are built again.
  repaint() {
    if (!this.ready) return;
    this.drawBoard();
    this.placePieces();
    if (this.theatre) this.openTheatre();
    this.update();
  }

  createPiece(type, color) {
    const kind = KINDS[type];
    const model = this.sets[color].models[kind].clone();
    if (color === 'w') model.rotation.y = Math.PI;
    const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
    shadow.scale.setScalar(SHADOW_RADIUS[kind] + 22);
    shadow.position.set(14, 1.2, -10);
    shadow.raycast = () => {};
    const piece = new THREE.Group();
    piece.add(model, shadow);
    piece.userData = { type, color, model, p: model }; // `p` is what www/art/het.js calls it
    return piece;
  }

  // Changes any of the settings, at any time.
  configure(settings) {
    const before = this.settings;
    this.settings = { ...before, ...settings };
    if (!this.ready) return;
    if (before.material !== this.settings.material) this.changeMaterial();
    else if (before.coords !== this.settings.coords) this.drawBoard();
    if (before.view !== this.settings.view) this.lookFrom(this.bottom);
    this.pending = null;
    this.update();
  }

  drawBoard() {
    if (this.board) {
      this.scene.remove(this.board);
      this.board.traverse(({ material }) => { material?.uniforms?.map?.value?.dispose(); material?.map?.dispose(); material?.dispose(); });
    }
    this.board = createBoard({ material: this.material, coordinates: this.settings.coords });
    this.scene.add(this.board);
  }

  // ---------------------------------------------------------- saved games ---
  save() {
    const moves = this.chess.history({ verbose: true });
    return {
      start: moves.length ? moves[0].before : this.chess.fen(),
      moves: moves.map((move) => move.san),
      player: this.player,
      level: this.level,
      ended: this.ended,
    };
  }

  // Anything unreadable is ignored, which leaves a new game.
  restore({ start, moves, player, level, ended }) {
    try {
      const chess = new Chess(start);
      for (const move of moves) chess.move(move);
      this.chess = chess;
      this.ended = ended ?? null;
      if ([null, 'w', 'b'].includes(player)) this.player = player;
      if (Object.hasOwn(LEVELS, level)) this.level = level;
    } catch (err) {
      console.warn('Could not restore the saved game:', err);
    }
  }

  // ------------------------------------------------------------- commands ---
  enter(mode) {
    this.interrupt();
    this.mode = mode;
    this.remote = false;
    this.ended = null;
    this.goals = [];
    this.locked = false;
    this.review = null;
  }

  newGame({ player = this.player, level = this.level } = {}) {
    if (!this.ready) return;
    this.enter('play');
    this.player = player;
    this.level = level;
    this.chess = new Chess();
    this.lookFrom(player || 'w');
    this.refresh();
  }

  // Carries on with a game from save(). With `remote`, against somebody elsewhere: see this.remote.
  openGame(saved) {
    if (!this.ready) return;
    this.enter('play');
    this.remote = !!saved.remote;
    this.chess = new Chess();
    this.restore(saved);
    this.lookFrom(this.player || (this.settings.flip ? this.chess.turn() : 'w'));
    this.refresh();
  }

  // Ends the game for a reason that is not on the board.
  finish(ended) {
    if (this.mode !== 'play' || this.result) return;
    this.interrupt();
    this.ended = ended;
    this.onSound('end');
    this.update();
  }

  undo() {
    if (!this.ready || this.mode !== 'play' || this.result || this.remote) return;
    this.interrupt();
    this.chess.undo();
    // against the computer, go back to the person's own turn
    if (this.player && this.chess.turn() !== this.player) this.chess.undo();
    if (!this.player && this.settings.flip) this.lookFrom(this.chess.turn());
    this.refresh();
  }

  // --- exercises ---
  // Sets up a position for the player. Kings may be missing. The caller reacts in onSettled.
  openExercise({ fen, player = 'w', goals = [], locked = false }) {
    if (!this.ready) return;
    this.enter('exercise');
    this.player = player;
    this.goals = goals;
    this.locked = locked;
    this.chess = new Chess(fen, { skipValidation: true });
    this.lookFrom(player);
    this.refresh();
  }

  // Lets the player move again without a reply. This forgets the moves so far.
  keepTurn(goals) {
    const fen = this.chess.fen().split(' ');
    fen[1] = this.player;
    fen[3] = '-';
    this.chess.load(fen.join(' '), { skipValidation: true });
    this.goals = goals;
    this.update();
  }

  lock(locked) {
    this.locked = locked;
    this.clearSelection();
    this.update();
  }

  // --- stepping through a finished game ---
  openReview({ start, moves, player }, ply = moves.length) {
    if (!this.ready) return;
    this.enter('view');
    this.player = player;
    this.review = { start, moves, ply: -1 };
    this.lookFrom(player || 'w');
    this.goTo(ply);
  }

  goTo(ply) {
    const { review } = this;
    if (!review) return;
    const to = clamp(ply, 0, review.moves.length);
    this.hint = null;
    if (to === review.ply + 1 && review.ply >= 0) { // one step on: show it as a move
      review.ply = to;
      this.play(review.moves[to - 1]);
      return;
    }
    review.ply = to;
    this.chess = new Chess(review.start);
    for (const move of review.moves.slice(0, to)) this.chess.move(move);
    this.refresh();
  }

  showHint(move) {
    this.hint = move;
    this.update();
  }

  // Shows a good move for the side to play.
  async suggest() {
    if (!this.canPlay || this.hinting || this.remote) return;
    this.clearSelection();
    this.hinting = true;
    this.update();
    const move = await this.think(LEVELS.kho);
    if (!move) return; // something else happened meanwhile
    this.hinting = false;
    this.showHint(move);
  }

  // Asks the computer for a draw. True, false, or null when the game moved on meanwhile.
  async offerDraw() {
    if (!this.canPlay || !this.player || this.hinting) return null;
    this.clearSelection();
    this.hinting = true;
    this.update();
    const move = await this.think(LEVELS.kho);
    if (!move) return null;
    this.hinting = false;
    this.update();
    // it accepts when it is clearly worse, or when a long game is level
    return move.score > 150 || (Math.abs(move.score) < 40 && this.chess.history().length >= 60);
  }

  // The move waiting for a yes or no, when moves have to be confirmed.
  confirm(yes) {
    const { pending } = this;
    if (!pending) return;
    this.pending = null;
    if (yes) this.play(pending);
    else { this.clearSelection(); this.update(); }
  }

  // Shows a move and waits for confirm(). False when it cannot be made now.
  propose({ from, to, promotion }) {
    if (!this.canPlay) return false;
    const targets = this.chess.moves({ square: from, verbose: true });
    if (!targets.some((move) => move.to === to && move.promotion === promotion)) return false;
    this.stopThinking();
    this.clearSelection();
    this.selected = from;
    this.targets = targets;
    this.pending = { from, to, promotion };
    this.prepareAttacks(targets);
    this.update();
    return true;
  }

  promote(type) {
    if (this.promotion) this.play({ from: this.promotion.from, to: this.promotion.to, promotion: type });
  }

  loadFen(fen) {
    if (!this.ready) return;
    this.interrupt();
    this.ended = null;
    this.chess.load(fen);
    this.refresh();
  }

  // The [yaw, pitch] a side sees by default.
  homeView(color) {
    return this.settings.view === 'tren' ? [YAW[color], TOP_DOWN] : this.sideView(color);
  }

  sideView(color) {
    const { clientWidth, clientHeight } = this.canvas.parentElement;
    return [YAW[color], clientWidth < clientHeight * NARROW ? PITCH_NARROW : PITCH];
  }

  lookFrom(color) {
    this.bottom = color;
    this.turnTo(...this.homeView(color));
  }

  setView(name) {
    if (name === 'tren') {
      // looking from above keeps whichever side is nearer at the bottom
      const yaw = this.cameraGoal ? this.cameraGoal[0] : this.yaw;
      this.bottom = Math.cos(yaw) < 0 ? 'b' : 'w';
      this.turnTo(YAW[this.bottom], TOP_DOWN);
    } else {
      this.bottom = name === 'son' ? 'w' : 'b';
      this.turnTo(...this.sideView(this.bottom));
    }
    this.notify();
  }

  // Goes round the views: this side, from above, the other side.
  nextView() {
    const pitch = this.cameraGoal ? this.cameraGoal[1] : this.pitch;
    if (pitch < TOP_DOWN - 0.05) this.setView('tren');
    else this.setView(TEAM[opponent(this.bottom)]);
  }

  turnTo(yaw, pitch) {
    const nearest = yaw + Math.round((this.yaw - yaw) / (2 * Math.PI)) * 2 * Math.PI;
    if (this.reducedMotion.matches || !this.ready) {
      this.yaw = nearest;
      this.pitch = pitch;
      this.cameraGoal = null;
    } else {
      this.cameraGoal = [nearest, pitch];
    }
    this.requestFrame();
  }

  dispose() {
    this.disposed = true;
    this.theatre?.dispose();
    this.stopThinking();
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  // ---------------------------------------------------------------- rules ---
  clearSelection() {
    this.selected = null;
    this.targets = [];
    this.promotion = null;
    this.pending = null;
  }

  interrupt() {
    this.stopThinking();
    this.clearSelection();
  }

  stopThinking() {
    this.stopEngine();
    this.hinting = false;
    this.hint = null;
  }

  refresh() {
    this.placePieces();
    this.update();
    this.playComputer();
  }

  update() {
    this.drawMarkers();
    this.notify();
  }

  // How the game ended: { title, note, winner: 'w' | 'b' | null }, or null while it goes on.
  get result() {
    if (this.ended) return this.ended;
    const { chess } = this;
    if (this.mode === 'exercise' || !chess.isGameOver()) return null;
    const team = SIDE[chess.turn()], winner = opponent(chess.turn());
    if (chess.isCheckmate()) return { title: 'Chiếu hết', note: `Phe ${SIDE[winner]} thắng`, winner };
    let note = '50 nước không ăn quân, không đi Tốt';
    if (chess.isStalemate()) note = `Phe ${team} hết nước đi`;
    else if (chess.isInsufficientMaterial()) note = 'Hai bên không còn đủ quân để thắng';
    else if (chess.isThreefoldRepetition()) note = 'Thế cờ lặp lại ba lần';
    return { title: 'Hòa cờ', note, winner: null };
  }

  // Moves are still being shown. In a game that stops nobody from making the next one.
  get moving() {
    return this.actions.size > 0;
  }

  get canPlay() {
    if (!this.ready || this.mode === 'view' || this.locked || this.result) return false;
    if (this.mode === 'exercise' && this.moving) return false;
    return !this.player || this.chess.turn() === this.player;
  }

  isTarget(square) {
    return this.targets.some((move) => move.to === square);
  }

  // Selects a piece, or plays the selected piece to a square.
  tap(square) {
    if (!this.canPlay) return;
    if (!this.hint || square !== this.hint.from) this.stopThinking(); // keep a hint while it is followed
    const moves = square ? this.targets.filter((move) => move.to === square) : [];
    if (square && this.pending?.to === square) { this.confirm(true); return; } // a second tap on the square is a yes
    this.promotion = null;
    this.pending = null;
    if (moves.length) {
      const { from, to } = moves[0];
      const request = moves.length > 1 ? { from, to, promotion: 'q' } : { from, to };
      const inGame = this.mode === 'play'; // exercises always ask for the piece, and never to confirm
      if (moves.length > 1 && !(inGame && this.settings.autoQueen)) {
        this.promotion = moves[0]; // one move per promotion piece: ask which
      } else if (inGame && this.settings.confirm) {
        this.pending = request;
      } else {
        this.play(request);
        return;
      }
      this.update();
      return;
    }
    const piece = square && this.chess.get(square);
    if (piece && piece.color === this.chess.turn() && square !== this.selected) {
      this.selected = square;
      this.targets = this.chess.moves({ square, verbose: true });
      this.onSound('select', false);
      this.prepareAttacks(this.targets);
    } else {
      this.clearSelection();
    }
    this.update();
  }

  // Makes a move. The rules, the clock and the next player go on at once; showing it takes a while longer.
  play(request) {
    const captures = this.chess.history({ verbose: true })
      .filter((m) => m.captured && m.color === this.chess.turn()).length;
    const move = this.chess.move(request);
    this.stopThinking();
    this.clearSelection();
    this.onMove(move);

    const takenOn = move.captured && (move.isEnPassant() ? move.to[0] + move.from[1] : move.to);
    const style = move.captured ? this.attackStyle(move) : null;
    // a piece that takes part again has to arrive first
    const castling = move.isKingsideCastle() || move.isQueensideCastle();
    const rookFrom = castling && (move.isKingsideCastle() ? 'h' : 'a') + move.to[1];
    const involved = [move.from, takenOn, rookFrom].map((square) => square && this.pieces.get(square)).filter(Boolean);
    for (const action of [...this.actions]) {
      if ((this.cinema && action.run === this.cinema) || (style && action.run) || action.run?.hidden.some((piece) => involved.includes(piece)) ||
        action.pieces.some((piece) => involved.includes(piece))) this.finishAction(action);
    }

    const piece = this.pieces.get(move.from);
    this.pieces.delete(move.from);
    const action = { move, style, pieces: [piece], run: null };
    this.actions.add(action);
    const [x, z] = squareCenter(move.to);
    let taken = null, tray = null;
    if (move.captured) {
      taken = this.pieces.get(takenOn);
      this.pieces.delete(takenOn);
      taken.userData.slot = captures;
      this.trayLayer.add(taken); // also removes it from pieceLayer
      const [trayX, trayZ] = this.traySpot(taken.userData.color, captures);
      tray = { x: trayX, z: trayZ, scale: TRAY_SCALE };
    }
    this.pieces.set(move.to, piece);
    if (castling) {
      const to = (move.isKingsideCastle() ? 'f' : 'd') + move.to[1];
      const rook = this.pieces.get(rookFrom);
      this.pieces.delete(rookFrom);
      this.pieces.set(to, rook);
      action.pieces.push(rook);
      const [rookX, rookZ] = squareCenter(to);
      this.animate(rook, { x: rookX, z: rookZ, hop: 0, ms: 460 });
    }

    if (style) {
      action.run = this.theatre.start({
        attack: this.attackOf(move), piece, taken, to: [x, z], tray, full: style === 'full',
        others: this.pieceLayer.children.filter((other) => other !== piece),
        rate: ATTACK_RATE[this.settings.speed], yaw: this.yaw,
        tone: (name, volume) => this.onTone(name, volume, 'attack'),
      });
      if (style === 'full') this.direct(action.run);
      this.requestFrame();
    } else {
      if (taken) this.animate(taken, { ...tray, hop: 420, ms: 620 });
      const jump = move.piece === 'n' ? { hop: 560, ms: 560 } : { hop: 130, ms: 440 };
      this.animate(piece, { x, z, ...jump, done: () => this.settle(action) });
    }
    this.update();
    if (this.mode === 'play' && !this.result) {
      if (!this.fullAttacks) this.prepareAttacks(this.chess.moves({ verbose: true }));
      this.playComputer();
    }
  }

  // A move has been shown to its end.
  settle(action) {
    if (!this.actions.delete(action)) return;
    const { move, style, pieces: [piece] } = action;
    if (this.cinema && this.cinema === action.run) this.direct(null);
    if (move.promotion) {
      this.pieceLayer.remove(piece);
      const promoted = this.createPiece(move.promotion, move.color);
      const [x, z] = squareCenter(move.to);
      promoted.position.set(x, 0, z);
      this.pieceLayer.add(promoted);
      this.pieces.set(move.to, promoted);
    }
    const latest = this.chess.history({ verbose: true }).at(-1)?.after === move.after; // no move was made since
    const mated = latest && this.mode === 'play' && this.chess.isCheckmate();
    const scene = mated && this.showMate(move);
    this.onSound(move.captured ? 'capture' : 'move', !!style);
    if (move.promotion) this.onSound('promote', false);
    if (latest && this.result) this.onSound('end', scene);
    else if (/[+#]$/.test(move.san)) this.onSound('check', false);
    if (this.mode === 'play' && !this.player && this.settings.flip && !this.result) this.lookFrom(this.chess.turn());
    this.update();
    this.onSettled(move);
  }

  // Jumps to the end of a move that is being shown.
  finishAction(action) {
    if (!this.actions.has(action)) return;
    if (action.mate) { this.mate.finish(); this.endMate(action); return; }
    if (action.run) { action.run.finish(); this.onHush(); }
    for (const tween of this.tweens.filter(({ piece }) => action.pieces.includes(piece))) {
      this.tweens.splice(this.tweens.indexOf(tween), 1);
      tween.piece.position.set(tween.to.x, 0, tween.to.z);
      tween.piece.userData.model.position.y = 0;
    }
    this.settle(action);
  }

  // --- attacks and checkmate ---
  get lively() {
    return !!this.theatre && this.settings.attacks && !!SPEED[this.settings.speed] && !this.reducedMotion.matches;
  }

  // At full length only where nobody is waiting: in a game without a clock on one phone.
  get fullAttacks() {
    return this.mode === 'play' && !this.brisk && !this.remote;
  }

  attackOf({ piece, captured, color }) {
    return { attacker: KINDS[piece], victim: KINDS[captured], side: MATERIALS[this.material].sides[color] };
  }

  // 'full', 'short', or null for a plain move.
  attackStyle(move) {
    if (!this.lively) return null;
    if (this.fullAttacks) return 'full';
    return this.theatre.isReady(this.attackOf(move)) ? 'short' : null; // never wait for a short one
  }

  prepareAttacks(moves) {
    if (this.lively) this.theatre.prepare(moves.filter((move) => move.captured).map((move) => this.attackOf(move)));
  }

  // Gives the camera to a scene, or takes it back.
  direct(scene) {
    this.cinema = scene;
    if (scene) this.closeUp = scene.view;
    else for (const go of this.waiting.splice(0)) go();
    this.markerLayer.visible = !scene;
  }

  // True when the scene shows, or its last picture when attacks are off.
  showMate({ to, color }) {
    if (!this.theatre) return false;
    const loser = opponent(color);
    const [kingOn] = this.chess.findPiece({ type: 'k', color: loser });
    const attackers = this.chess.attackers(kingOn, color);
    const from = attackers.includes(to) ? to : attackers[0];
    const king = this.pieces.get(kingOn), checker = this.pieces.get(from);
    const { sides } = MATERIALS[this.material];
    this.mate = new this.Mate({
      scene: this.scene, camera: this.camera, narrow: this.narrow, king, checker,
      sides: { king: sides[loser], checker: sides[color] }, kind: KINDS[checker.userData.type],
      others: this.pieceLayer.children.filter((piece) => piece !== king && piece !== checker),
      free: (x, z) => Math.abs(x) < SQUARE * 4 && Math.abs(z) < SQUARE * 4 &&
        !this.pieceLayer.children.some(({ position }) => Math.hypot(position.x - x, position.z - z) < 60),
      square: SQUARE, yaw: this.yaw, tone: (name, volume) => this.onTone(name, volume, 'mate'),
    });
    if (!this.lively) { this.mate.finish(); return false; }
    this.actions.add({ mate: true, pieces: [king, checker], run: this.mate });
    this.direct(this.mate);
    this.requestFrame();
    return true;
  }

  endMate(action) {
    if (!this.actions.delete(action)) return;
    this.direct(null);
    this.update();
  }

  // The player has seen enough of the scene. False when there is none.
  skipScene() {
    if (!this.cinema || this.cinema.phase === 'return') return false;
    this.cinema.skip();
    this.onHush();
    this.requestFrame();
    return true;
  }

  // Drops everything that is being shown, without showing its end.
  endScenes() {
    if (this.actions.size && this.theatre?.run) this.onHush();
    this.actions.clear();
    this.tweens.length = 0;
    this.theatre?.run?.finish();
    if (this.mate) { if (!this.mate.over) this.onHush(); this.mate.clear(); this.mate = null; }
    if (this.cinema) this.direct(null);
  }

  async playComputer() {
    if (!this.ready || this.mode !== 'play' || this.result) return;
    if (!this.player || this.remote || this.chess.turn() === this.player) return;
    const level = LEVELS[this.level];
    const move = await this.think({ ...level, ms: this.thinkTime(level.ms) }, async (found) => {
      const taken = this.chess.get(found.to)?.type; // en passant is rare enough to build on the spot
      if (taken && this.lively && this.fullAttacks) await this.theatre.ready(this.attackOf({ piece: this.chess.get(found.from).type, captured: taken, color: this.chess.turn() }));
      if (this.cinema) await new Promise((resolve) => this.waiting.push(resolve)); // let the player's attack end
    });
    if (move) this.play(move);
  }

  // Runs the engine on the current position. Resolves to null when the search was abandoned.
  // `before` is waited for once the move is known.
  async think(options, before = null) {
    this.stopEngine();
    const fen = this.chess.fen();
    const search = { fen, options: { ...options, seen: this.positionsSeen() } };
    const pause = new Promise((resolve) => setTimeout(resolve, 350)); // an instant reply is hard to follow
    let worker = null;
    let move = null;
    try {
      worker = new Worker(new URL('./engine-worker.js', import.meta.url), { type: 'module' });
      this.worker = worker;
      move = await new Promise((resolve, reject) => {
        worker.onmessage = ({ data }) => resolve(data.move);
        worker.onerror = reject;
        worker.postMessage(search);
      });
    } catch (err) {
      console.warn('The engine worker failed, thinking on the main thread:', err);
      move = await findBestMove(fen, { ...search.options, ms: Math.min(options.ms, 800) });
    }
    await pause;
    const current = () => !this.disposed && this.worker === worker && this.chess.fen() === fen;
    if (move && before && current()) await before(move);
    if (this.disposed || this.worker !== worker || this.chess.fen() !== fen) return null;
    this.stopEngine();
    return move;
  }

  stopEngine() {
    this.worker?.terminate();
    this.worker = null;
  }

  // How often each position has occurred, so the engine can avoid or seek repetition.
  positionsSeen() {
    const moves = this.chess.history({ verbose: true });
    const replay = new Chess(moves.length ? moves[0].before : this.chess.fen());
    const seen = {};
    const count = () => { const key = positionKey(replay); seen[key] = (seen[key] || 0) + 1; };
    count();
    for (const move of moves) { replay.move(move.san); count(); }
    return seen;
  }

  // ------------------------------------------------------------- UI state ---
  describe() {
    const { chess, result } = this;
    if (this.cinema && this.cinema === this.mate) return [t('Chiếu hết'), t('Chạm để bỏ qua')];
    if (this.cinema) {
      const { move } = [...this.actions].find(({ run }) => run === this.cinema);
      return [t('{piece} ăn {captured}', { piece: pieceName(move.piece), captured: pieceName(move.captured, true) }), t('Chạm để bỏ qua')];
    }
    if (result) return [tellResult(result.title), tellResult(result.note)];
    if (this.promotion) return [t('Phong cấp'), t('Chọn quân thay cho Tốt')];
    if (this.pending) {
      const { from, to, promotion } = this.pending;
      return [t('Xác nhận'), `${moveText(this.targets.find((move) => move.from === from && move.to === to && move.promotion === promotion))}?`];
    }
    const piece = (square) => pieceName(chess.get(square).type);
    let hint = t('Chọn một quân để đi');
    if (this.player && chess.turn() !== this.player) hint = t(this.remote ? 'Chờ đối thủ đi' : 'Máy đang nghĩ');
    else if (this.hinting) hint = t('Máy đang tính');
    else if (this.hint) hint = t('Gợi ý: {piece} {from} đến {to}', { piece: piece(this.hint.from), from: this.hint.from.toUpperCase(), to: this.hint.to.toUpperCase() });
    else if (this.selected) hint = t(this.settings.targets ? '{piece} {square}: chọn ô có dấu xanh' : '{piece} {square}: chọn ô để đến', { piece: piece(this.selected), square: this.selected.toUpperCase() });
    else if (this.cursor) hint = t('Đang ở ô {square}', { square: this.cursor.toUpperCase() });
    return [t('Lượt phe {side}', { side: TEAM_NAME[chess.turn()] }), chess.isCheck() ? t('Vua đang bị chiếu. {hint}', { hint }) : hint];
  }

  notify() {
    if (this.disposed) return;
    const played = this.chess.history({ verbose: true });
    const [title, note] = this.describe();
    const taken = { w: [], b: [] }; // what each side has captured
    for (const move of played) if (move.captured) taken[move.color].push(move.captured);
    this.onChange({
      ready: this.ready,
      mode: this.mode,
      title,
      note,
      moves: played.map((move) => localSan(move.san)),
      ply: this.review ? this.review.ply : played.length,
      taken,
      turn: this.chess.turn(),
      bottom: this.bottom,
      promoting: !!this.promotion,
      confirming: !!this.pending,
      remote: this.remote,
      canUndo: !this.remote && !this.result && played.length > (this.player === 'b' ? 1 : 0),
      canHint: !this.remote && this.canPlay && !this.hinting,
      player: this.player,
      level: this.level,
      result: this.moving ? null : this.result,
      stamp: this.mate?.stamped ? tellResult(this.result?.note ?? '') : '', // for the seal over the checkmate scene
    });
  }

  // ---------------------------------------------------------------- scene ---
  get narrow() {
    const { clientWidth, clientHeight } = this.canvas.parentElement;
    return clientWidth < clientHeight * NARROW;
  }

  // Captured pieces stand beside the board in two columns, or on upright screens in rows before and behind it.
  traySpot(color, index) {
    const side = color === 'b' ? 1 : -1;
    if (this.narrow) return [side * (index - (TRAY_ROW - 1) / 2) * 192, side * 1665];
    return [
      SQUARE * 4 + 280 + (index % 2) * 190,
      side * (1390 - Math.floor(index / 2) * 190),
    ];
  }

  placePieces() {
    this.endScenes();
    this.pieceLayer.clear();
    this.trayLayer.clear();
    this.pieces.clear();
    for (const { square, type, color } of this.chess.board().flat().filter(Boolean)) {
      const piece = this.createPiece(type, color);
      const [x, z] = squareCenter(square);
      piece.position.set(x, 0, z);
      this.pieceLayer.add(piece);
      this.pieces.set(square, piece);
    }
    const taken = { w: 0, b: 0 };
    for (const move of this.chess.history({ verbose: true })) {
      if (!move.captured) continue;
      const color = opponent(move.color);
      const piece = this.createPiece(move.captured, color);
      const [x, z] = this.traySpot(color, taken[color]);
      piece.userData.slot = taken[color]++;
      piece.position.set(x, 0, z);
      piece.scale.setScalar(TRAY_SCALE);
      this.trayLayer.add(piece);
    }
  }

  mark(square, geometry, material, height, renderOrder = -1) {
    const mesh = new THREE.Mesh(geometry, material);
    const [x, z] = squareCenter(square);
    mesh.position.set(x, height, z);
    mesh.renderOrder = renderOrder;
    this.markerLayer.add(mesh);
  }

  drawMarkers() {
    this.markerLayer.clear();
    const last = this.chess.history({ verbose: true }).at(-1);
    if (last && this.settings.lastMove) for (const square of [last.from, last.to]) this.mark(square, MARKER.square, PAINT.lastMove, 2);
    if (this.chess.isCheck()) {
      const [king] = this.chess.findPiece({ type: 'k', color: this.chess.turn() });
      this.mark(king, MARKER.square, PAINT.check, 2.4);
    }
    if (this.selected) {
      this.mark(this.selected, MARKER.square, PAINT.selected, 2.8);
      this.mark(this.selected, MARKER.frame, PAINT.move, 3.2);
    }
    if (this.hint) {
      this.mark(this.hint.from, MARKER.frame, PAINT.hint, 3.2);
      this.mark(this.hint.to, MARKER.square, PAINT.hint, 2.8);
      this.mark(this.hint.to, MARKER.frame, PAINT.hintThrough, 3.3, 10);
    }
    for (const square of this.goals) {
      this.mark(square, MARKER.square, PAINT.goalFill, 2.6);
      this.mark(square, MARKER.frame, PAINT.goal, 3.1);
      this.mark(square, MARKER.ring, PAINT.goalThrough, 3.3, 10);
    }
    if (this.pending) this.mark(this.pending.to, MARKER.square, PAINT.selected, 2.9);
    if (this.settings.targets || this.mode === 'exercise') for (const square of new Set(this.targets.map((move) => move.to))) {
      const captures = this.targets.some((move) => move.to === square && move.captured);
      const shape = captures ? MARKER.ring : MARKER.dot;
      this.mark(square, shape, PAINT.move, 3.2);
      this.mark(square, shape, PAINT.moveThrough, 3.3, 10);
    }
    if (this.cursor) this.mark(this.cursor, MARKER.frame, PAINT.cursor, 3.8);
    this.requestFrame();
  }

  animate(piece, { x, z, scale = piece.scale.x, hop, ms, done }) {
    ms *= SPEED[this.settings.speed] ?? 1;
    if (this.reducedMotion.matches || !ms) {
      piece.position.set(x, 0, z);
      piece.scale.setScalar(scale);
      this.requestFrame();
      done?.();
      return;
    }
    const from = { x: piece.position.x, z: piece.position.z, scale: piece.scale.x };
    this.tweens.push({ piece, from, to: { x, z, scale }, hop, ms, elapsed: 0, done });
    this.requestFrame();
  }

  stepTweens(dt) {
    const finished = [];
    for (const tween of [...this.tweens]) {
      const { piece, from, to } = tween;
      tween.elapsed += dt;
      const t = Math.min(1, tween.elapsed / tween.ms);
      const eased = t * t * (3 - 2 * t);
      piece.position.x = from.x + (to.x - from.x) * eased;
      piece.position.z = from.z + (to.z - from.z) * eased;
      piece.scale.setScalar(from.scale + (to.scale - from.scale) * eased);
      piece.userData.model.position.y = t < 1 ? Math.sin(Math.PI * t) * tween.hop : 0;
      if (t < 1) continue;
      this.tweens.splice(this.tweens.indexOf(tween), 1);
      if (tween.done) finished.push(tween.done);
    }
    for (const done of finished) done();
  }

  stepScenes(dt) {
    for (const action of [...this.actions]) {
      if (!action.run) continue;
      const stamped = action.run.stamped;
      const going = action.run.step(dt);
      if (action.mate) {
        if (!going) this.endMate(action);
        else if (stamped !== action.run.stamped) this.notify();
      } else if (!going) this.settle(action);
    }
    if (this.cinema) this.zoom = this.cinema.zoom;
    else if (this.zoom) this.zoom = this.zoom < 0.003 ? 0 : this.zoom * Math.exp(-dt / 110);
  }

  requestFrame() {
    if (this.frame || this.disposed) return;
    if (performance.now() - this.lastTime > 80) this.lastTime = performance.now(); // was idle
    this.frame = requestAnimationFrame((now) => this.tick(now));
  }

  tick(now) {
    this.frame = 0;
    if (this.disposed) return;
    const dt = clamp(now - this.lastTime, 0, 50);
    this.lastTime = now;
    if (this.cameraGoal) {
      const [yaw, pitch] = this.cameraGoal;
      const k = 1 - Math.exp(-dt / 110);
      this.yaw += (yaw - this.yaw) * k;
      this.pitch += (pitch - this.pitch) * k;
      if (Math.abs(yaw - this.yaw) + Math.abs(pitch - this.pitch) < 0.002) {
        [this.yaw, this.pitch] = this.cameraGoal;
        this.cameraGoal = null;
      }
    }
    this.stepTweens(dt);
    this.stepScenes(dt);
    this.render();
    if (this.cameraGoal || this.tweens.length || this.zoom || [...this.actions].some(({ run }) => run)) this.requestFrame();
  }

  render() {
    const { camera } = this;
    // step back on narrow screens, and at diagonal angles where the board is widest
    const narrow = camera.aspect < NARROW;
    let distance = Math.max(7400, (narrow ? 8500 : 10100) / camera.aspect) * (1 + 0.36 * Math.abs(Math.sin(2 * this.yaw)));
    let { yaw, pitch } = this;
    let x = narrow ? 0 : 210, y = 20, z = 0; // off the middle, it leaves room for the captured pieces
    if (this.zoom) {
      const { closeUp, zoom } = this;
      const mix = (from, to) => from + (to - from) * zoom;
      const turns = Math.round((closeUp.yaw - yaw) / (2 * Math.PI)) * 2 * Math.PI;
      distance = mix(distance, closeUp.distance);
      yaw = mix(yaw, closeUp.yaw - turns);
      pitch = mix(pitch, closeUp.pitch);
      x = mix(x, closeUp.x);
      y = mix(y, closeUp.y);
      z = mix(z, closeUp.z);
    }
    camera.position.set(
      distance * Math.sin(yaw) * Math.cos(pitch) + x,
      y + distance * Math.sin(pitch),
      distance * Math.cos(yaw) * Math.cos(pitch) + z,
    );
    camera.lookAt(x, y, z);
    camera.updateMatrixWorld();
    for (const { run } of this.actions) run?.draw(camera);
    const shake = this.cinema?.shake;
    if (shake) {
      const now = performance.now();
      camera.position.x += Math.sin(now * 0.14) * shake * 0.6;
      camera.position.y += Math.cos(now * 0.173) * shake;
    }
    this.board?.userData.face(yaw);
    this.renderer.render(this.scene, camera);
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas.parentElement;
    if (!width || !height || this.disposed) return;
    this.renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    for (const piece of this.trayLayer.children) {
      const [x, z] = this.traySpot(piece.userData.color, piece.userData.slot);
      piece.position.set(x, 0, z);
    }
    this.render();
  }

  // ---------------------------------------------------------------- input ---
  aim(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((event.clientY - rect.top) / rect.height) * 2,
    ), this.camera);
  }

  // Where the pointer meets the board surface: { point, square }, or null off the board.
  boardHit() {
    const point = this.raycaster.ray.intersectPlane(this.boardPlane, new THREE.Vector3());
    if (!point) return null;
    const col = Math.floor(point.x / SQUARE + 4), row = Math.floor(4 - point.z / SQUARE);
    if (col < 0 || row < 0 || col > 7 || row > 7) return null;
    return { point, square: 'abcdefgh'[col] + (row + 1) };
  }

  // The square a click means. Tall pieces hide the squares behind them, so weigh both.
  pick(event) {
    this.aim(event);
    const { chess } = this;
    const hit = this.boardHit();
    const under = hit?.square ?? null;
    if (under && this.isTarget(under)) {
      const [x, z] = squareCenter(under);
      if (Math.hypot(hit.point.x - x, hit.point.z - z) < 70) return under; // right on a move dot
    }

    this.scene.updateMatrixWorld();
    const bodies = [...this.pieces.values()].map((piece) => piece.userData.model);
    const [touched] = this.raycaster.intersectObjects(bodies, true);
    if (touched) {
      let node = touched.object;
      while (node && !node.userData.model) node = node.parent;
      const [square] = [...this.pieces].find(([, piece]) => piece === node);
      const underIsTarget = under && this.isTarget(under);
      if (square === this.selected && underIsTarget) return under;
      if (chess.get(square).color === chess.turn() || this.isTarget(square)) return square;
      return underIsTarget ? under : square;
    }
    if (under && (this.isTarget(under) || chess.get(under))) return under;

    // a near miss: take the closest of the player's pieces whose bounding box is hit
    let nearest = null, best = Infinity;
    for (const [square, piece] of this.pieces) {
      if (piece.userData.color !== chess.turn()) continue;
      const [x, z] = squareCenter(square);
      const box = new THREE.Box3(new THREE.Vector3(x - 105, 0, z - 105), new THREE.Vector3(x + 105, 500, z + 105));
      const point = this.raycaster.ray.intersectBox(box, new THREE.Vector3());
      const distance = point ? point.distanceTo(this.camera.position) : Infinity;
      if (distance < best) { best = distance; nearest = square; }
    }
    return nearest || under;
  }

  bindInput() {
    const { canvas } = this;
    let press = null;

    canvas.addEventListener('pointerdown', (event) => {
      if (event.button) return;
      press = { x: event.clientX, y: event.clientY, dragging: false };
      try { canvas.setPointerCapture(event.pointerId); } catch { /* pointer already gone */ }
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!press) {
        this.aim(event);
        const square = this.boardHit()?.square;
        const piece = square && this.chess.get(square);
        const active = square && this.canPlay && (this.isTarget(square) || piece?.color === this.chess.turn());
        canvas.style.cursor = active ? 'pointer' : 'grab';
        return;
      }
      const dx = event.clientX - press.x, dy = event.clientY - press.y;
      if (!press.dragging) {
        if (Math.hypot(dx, dy) < 7) return;
        press.dragging = true;
        this.cameraGoal = null;
        canvas.style.cursor = 'grabbing';
        this.onDrag();
      }
      this.yaw -= dx * 0.006;
      this.pitch = clamp(this.pitch + dy * 0.005, 0.16, TOP_DOWN);
      press.x = event.clientX;
      press.y = event.clientY;
      this.requestFrame();
    });
    canvas.addEventListener('pointerup', (event) => {
      const wasClick = press && !press.dragging;
      press = null;
      canvas.style.cursor = 'grab';
      if (!wasClick || this.skipScene()) return;
      this.cursor = null;
      this.tap(this.pick(event));
    });
    canvas.addEventListener('pointercancel', () => { press = null; });
    canvas.addEventListener('keydown', (event) => this.onKey(event));
  }

  onKey(event) {
    if (['Escape', 'Enter', ' '].includes(event.key) && this.skipScene()) { event.preventDefault(); return; }
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    if (step) {
      const side = Math.cos(this.yaw) < 0 ? -1 : 1; // arrows follow the screen, not the board
      const start = this.cursor || this.selected || (side > 0 ? 'e2' : 'e7');
      const [dx, dy] = this.cursor ? step : [0, 0]; // the first press only shows the cursor
      const col = clamp(start.charCodeAt(0) - 97 + dx * side, 0, 7);
      const row = clamp(Number(start[1]) - 1 + dy * side, 0, 7);
      this.cursor = 'abcdefgh'[col] + (row + 1);
      this.update();
    } else if ((event.key === 'Enter' || event.key === ' ') && this.cursor) {
      this.tap(this.cursor);
    } else if (event.key === 'Escape') {
      this.cursor = null;
      this.tap(null);
      this.update();
    } else {
      return;
    }
    event.preventDefault();
  }
}
