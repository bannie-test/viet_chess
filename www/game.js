// The playable 3D chess game: scene, camera, input, animation and rules.
//
//   import { ChessGame } from './game.js';
//   const game = new ChessGame(canvas, { onChange: (state) => {}, onDrag: () => {} });
//
// The canvas fills its parent element. Throws if WebGL is not available.

import * as THREE from 'three';
import { Chess } from './vendor/chess.js';
import { SQUARE, createBoard } from './board.js';
import { LEVELS, findBestMove, positionKey } from './engine.js';
import { BUILDERS } from './pieces.js';

const MODEL = { k: 'vua', q: 'hau', r: 'xe', b: 'tuong', n: 'ma', p: 'tot' };
const PIECE_NAME = { k: 'Vua', q: 'Hậu', r: 'Xe', b: 'Tượng', n: 'Mã', p: 'Tốt' };
const SAN_LETTER = { K: 'V', Q: 'H', R: 'X', B: 'T', N: 'M' };
const TEAM_NAME = { w: 'Son', b: 'Chàm' };
const TEAM = { w: 'son', b: 'cham' };
const SHADOW_RADIUS = { vua: 118, hau: 108, tuong: 122, ma: 122, xe: 116, tot: 100 };

const TOP_DOWN = 1.5605; // just short of 90°, so "up" stays defined
const VIEWS = { son: [0, 0.86], cham: [Math.PI, 0.86], tren: [0, TOP_DOWN] }; // [yaw, pitch]
const TRAY_SCALE = 0.52;

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const opponent = (color) => (color === 'w' ? 'b' : 'w');
const localSan = (san) => san.replace(/[KQRBN]/g, (letter) => SAN_LETTER[letter]);
const squareCenter = (square) => [
  (square.charCodeAt(0) - 97 - 3.5) * SQUARE,
  (3.5 - (Number(square[1]) - 1)) * SQUARE,
];

// ------------------------------------------------------------ piece models ---
const models = new Map();
function pieceModel(type, color) {
  const key = type + color;
  if (!models.has(key)) models.set(key, BUILDERS[MODEL[type]](TEAM[color]));
  return models.get(key).clone();
}

const shadowGeometry = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
const shadowMaterial = new THREE.MeshBasicMaterial({
  color: 0x3a1d10, transparent: true, opacity: 0.34, depthWrite: false,
});

function createPiece(type, color) {
  const model = pieceModel(type, color);
  if (color === 'w') model.rotation.y = Math.PI;
  const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
  shadow.scale.setScalar(SHADOW_RADIUS[MODEL[type]] + 22);
  shadow.position.set(14, 1.2, -10);
  const piece = new THREE.Group();
  piece.add(model, shadow);
  piece.userData = { type, color, model };
  return piece;
}

// ---------------------------------------------------------- square markers ---
function markerMaterial(hex, opacity, extra) {
  const color = new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, ...extra });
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
   * @param {(name: 'move'|'capture'|'check'|'end') => void} [options.onSound]
   * @param {object} [options.saved]                      a game from save(), to carry on with
   */
  constructor(canvas, { onChange = () => {}, onDrag = () => {}, onSound = () => {}, saved = null } = {}) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.onDrag = onDrag;
    this.onSound = onSound;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the print shader writes final colours
    this.renderer.setClearColor(0, 0);
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';

    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(24, 1, 500, 24000);
    [this.yaw, this.pitch] = VIEWS.son;
    this.cameraGoal = null;

    this.pieceLayer = new THREE.Group();
    this.markerLayer = new THREE.Group();
    this.trayLayer = new THREE.Group();
    this.scene.add(this.pieceLayer, this.markerLayer, this.trayLayer);

    this.chess = new Chess();
    this.player = 'w'; // the side the person plays; null for two players
    this.level = 'vua'; // a key of LEVELS
    this.pieces = new Map(); // square -> piece group
    this.tweens = [];
    this.ready = false;
    this.disposed = false;
    this.moving = false;
    this.worker = null; // exists only while the engine is thinking
    this.hint = null; // a move suggested to the player
    this.hinting = false;
    this.cursor = null; // keyboard cursor square
    this.clearSelection();
    if (saved) this.restore(saved);

    this.raycaster = new THREE.Raycaster();
    this.boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.frame = 0;
    this.lastTime = 0;

    this.bindInput();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement);
    canvas.addEventListener('webglcontextrestored', () => this.requestFrame()); // Android may drop it in the background
    this.load();
  }

  // Builds one model per step so the page stays responsive.
  async load() {
    // the board coordinates are painted once, so their font has to be there first
    await document.fonts.load('400 48px Lalezar', 'abcdefgh12345678').catch(() => {});
    for (const type of 'kqrbnp') {
      for (const color of 'wb') {
        if (this.disposed) return;
        pieceModel(type, color);
        await new Promise((resolve) => setTimeout(resolve, 30));
      }
    }
    if (this.disposed) return;
    this.scene.add(createBoard());
    this.ready = true;
    this.resize();
    this.refresh();
  }

  // ---------------------------------------------------------- saved games ---
  save() {
    const moves = this.chess.history({ verbose: true });
    return {
      start: moves.length ? moves[0].before : this.chess.fen(),
      moves: moves.map((move) => move.san),
      player: this.player,
      level: this.level,
    };
  }

  // Anything unreadable is ignored, which leaves a new game.
  restore({ start, moves, player, level }) {
    try {
      const chess = new Chess(start);
      for (const move of moves) chess.move(move);
      this.chess = chess;
      if ([null, 'w', 'b'].includes(player)) this.player = player;
      if (Object.hasOwn(LEVELS, level)) this.level = level;
      if (this.player === 'b') [this.yaw, this.pitch] = VIEWS.cham;
    } catch (err) {
      console.warn('Could not restore the saved game:', err);
    }
  }

  // ------------------------------------------------------------- commands ---
  newGame() {
    if (!this.ready) return;
    this.interrupt();
    this.chess.reset();
    this.refresh();
  }

  undo() {
    if (!this.ready) return;
    this.interrupt();
    this.chess.undo();
    // against the computer, go back to the person's own turn
    if (this.player && this.chess.turn() !== this.player) this.chess.undo();
    this.refresh();
  }

  setPlayer(color) {
    if (!this.ready) return;
    this.interrupt();
    this.player = color;
    if (color) this.setView(TEAM[color]);
    this.refresh();
  }

  setLevel(level) {
    if (!this.ready) return;
    this.level = level;
    if (this.hinting || !this.worker) { this.notify(); return; }
    this.stopThinking(); // think again at the new level
    this.notify();
    this.playComputer();
  }

  // Shows a good move for the side to play.
  async suggest() {
    if (!this.canPlay || this.hinting) return;
    this.clearSelection();
    this.hinting = true;
    this.update();
    const move = await this.think(LEVELS.kho);
    if (!move) return; // something else happened meanwhile
    this.hinting = false;
    this.hint = move;
    this.update();
  }

  promote(type) {
    if (this.promotion) this.play({ from: this.promotion.from, to: this.promotion.to, promotion: type });
  }

  loadFen(fen) {
    if (!this.ready) return;
    this.interrupt();
    this.chess.load(fen);
    this.refresh();
  }

  setView(name) {
    // looking from above keeps whichever side is nearer at the bottom
    const [yaw, pitch] = name === 'tren' ? [Math.cos(this.yaw) < 0 ? Math.PI : 0, TOP_DOWN] : VIEWS[name];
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

  get canPlay() {
    return this.ready && !this.moving && !this.chess.isGameOver() &&
      (!this.player || this.chess.turn() === this.player);
  }

  isTarget(square) {
    return this.targets.some((move) => move.to === square);
  }

  // Selects a piece, or plays the selected piece to a square.
  tap(square) {
    if (!this.canPlay) return;
    this.stopThinking(); // the player has decided, so drop any hint
    const moves = square ? this.targets.filter((move) => move.to === square) : [];
    this.promotion = null;
    if (moves.length > 1) { // one move per promotion piece: ask which
      this.promotion = moves[0];
      this.update();
      return;
    }
    if (moves.length) {
      this.play({ from: moves[0].from, to: moves[0].to });
      return;
    }
    const piece = square && this.chess.get(square);
    if (piece && piece.color === this.chess.turn() && square !== this.selected) {
      this.selected = square;
      this.targets = this.chess.moves({ square, verbose: true });
    } else {
      this.clearSelection();
    }
    this.update();
  }

  play(request) {
    const captures = this.chess.history({ verbose: true })
      .filter((m) => m.captured && m.color === this.chess.turn()).length;
    const move = this.chess.move(request);
    this.stopThinking();
    this.clearSelection();
    this.moving = true;

    const piece = this.pieces.get(move.from);
    this.pieces.delete(move.from);
    if (move.captured) {
      const square = move.isEnPassant() ? move.to[0] + move.from[1] : move.to;
      const taken = this.pieces.get(square);
      this.pieces.delete(square);
      this.trayLayer.add(taken); // also removes it from pieceLayer
      const [x, z] = this.traySpot(taken.userData.color, captures);
      this.animate(taken, { x, z, scale: TRAY_SCALE, hop: 420, ms: 620 });
    }
    this.pieces.set(move.to, piece);
    if (move.isKingsideCastle() || move.isQueensideCastle()) {
      const rank = move.to[1];
      const [from, to] = move.isKingsideCastle() ? ['h' + rank, 'f' + rank] : ['a' + rank, 'd' + rank];
      const rook = this.pieces.get(from);
      this.pieces.delete(from);
      this.pieces.set(to, rook);
      const [x, z] = squareCenter(to);
      this.animate(rook, { x, z, hop: 0, ms: 460 });
    }
    this.update();

    const [x, z] = squareCenter(move.to);
    const jump = move.piece === 'n' ? { hop: 560, ms: 560 } : { hop: 130, ms: 440 };
    this.animate(piece, {
      x, z, ...jump,
      done: () => {
        this.moving = false;
        if (move.promotion) {
          this.pieceLayer.remove(piece);
          const promoted = createPiece(move.promotion, move.color);
          promoted.position.set(x, 0, z);
          this.pieceLayer.add(promoted);
          this.pieces.set(move.to, promoted);
        }
        this.onSound(this.chess.isGameOver() ? 'end' : this.chess.isCheck() ? 'check' : move.captured ? 'capture' : 'move');
        this.update();
        this.playComputer();
      },
    });
  }

  async playComputer() {
    if (!this.ready || this.moving || this.chess.isGameOver()) return;
    if (!this.player || this.chess.turn() === this.player) return;
    const move = await this.think(LEVELS[this.level]);
    if (move) this.play(move);
  }

  // Runs the engine on the current position. Resolves to null when the search was abandoned.
  async think(options) {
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
    const { chess } = this;
    const team = TEAM_NAME[chess.turn()], other = TEAM_NAME[opponent(chess.turn())];
    if (chess.isCheckmate()) return ['Chiếu hết', `Phe ${other} thắng`];
    if (chess.isStalemate()) return ['Hòa cờ', `Phe ${team} hết nước đi`];
    if (chess.isInsufficientMaterial()) return ['Hòa cờ', 'Hai bên không còn đủ quân để thắng'];
    if (chess.isThreefoldRepetition()) return ['Hòa cờ', 'Thế cờ lặp lại ba lần'];
    if (chess.isDraw()) return ['Hòa cờ', '50 nước không ăn quân, không đi Tốt'];
    if (this.promotion) return ['Phong cấp', 'Chọn quân thay cho Tốt'];
    let hint = 'Chọn một quân để đi';
    if (this.player && chess.turn() !== this.player) hint = 'Máy đang nghĩ';
    else if (this.hinting) hint = 'Đang tìm gợi ý';
    else if (this.hint) hint = `Gợi ý: ${PIECE_NAME[chess.get(this.hint.from).type]} ${this.hint.from} đến ${this.hint.to}`;
    else if (this.selected) hint = `${PIECE_NAME[chess.get(this.selected).type]} ${this.selected}: chọn ô có dấu xanh`;
    else if (this.cursor) hint = `Đang ở ô ${this.cursor}`;
    return [`Lượt phe ${team}`, chess.isCheck() ? `Vua đang bị chiếu. ${hint}` : hint];
  }

  notify() {
    if (this.disposed) return;
    const moves = this.chess.history().map(localSan);
    const rows = [];
    for (let i = 0; i < moves.length; i += 2) rows.push([i / 2 + 1, moves[i], moves[i + 1] || '']);
    const [title, note] = this.describe();
    this.onChange({
      ready: this.ready,
      title,
      note,
      rows: rows.reverse(),
      promoting: !!this.promotion,
      canUndo: moves.length > (this.player === 'b' ? 1 : 0),
      canHint: this.canPlay && !this.hinting,
      player: this.player,
      level: this.level,
      over: this.chess.isGameOver(),
    });
  }

  // ---------------------------------------------------------------- scene ---
  // Captured pieces stand beside the board, two columns per side.
  traySpot(color, index) {
    return [
      SQUARE * 4 + 280 + (index % 2) * 190,
      (color === 'b' ? 1 : -1) * (1390 - Math.floor(index / 2) * 190),
    ];
  }

  placePieces() {
    this.tweens.length = 0;
    this.moving = false;
    this.pieceLayer.clear();
    this.trayLayer.clear();
    this.pieces.clear();
    for (const { square, type, color } of this.chess.board().flat().filter(Boolean)) {
      const piece = createPiece(type, color);
      const [x, z] = squareCenter(square);
      piece.position.set(x, 0, z);
      this.pieceLayer.add(piece);
      this.pieces.set(square, piece);
    }
    const taken = { w: 0, b: 0 };
    for (const move of this.chess.history({ verbose: true })) {
      if (!move.captured) continue;
      const color = opponent(move.color);
      const piece = createPiece(move.captured, color);
      const [x, z] = this.traySpot(color, taken[color]++);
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
    if (last) for (const square of [last.from, last.to]) this.mark(square, MARKER.square, PAINT.lastMove, 2);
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
    for (const square of new Set(this.targets.map((move) => move.to))) {
      const captures = this.targets.some((move) => move.to === square && move.captured);
      const shape = captures ? MARKER.ring : MARKER.dot;
      this.mark(square, shape, PAINT.move, 3.2);
      this.mark(square, shape, PAINT.moveThrough, 3.3, 10);
    }
    if (this.cursor) this.mark(this.cursor, MARKER.frame, PAINT.cursor, 3.8);
    this.requestFrame();
  }

  animate(piece, { x, z, scale = piece.scale.x, hop, ms, done }) {
    if (this.reducedMotion.matches) {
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
    this.render();
    if (this.cameraGoal || this.tweens.length) this.requestFrame();
  }

  render() {
    const { yaw, pitch, camera } = this;
    // step back on narrow screens, and at diagonal angles where the board is widest
    const distance = Math.max(7400, 10100 / camera.aspect) * (1 + 0.36 * Math.abs(Math.sin(2 * yaw)));
    const centerX = 210; // leaves room for the captured pieces
    camera.position.set(
      distance * Math.sin(yaw) * Math.cos(pitch) + centerX,
      20 + distance * Math.sin(pitch),
      distance * Math.cos(yaw) * Math.cos(pitch),
    );
    camera.lookAt(centerX, 20, 0);
    this.renderer.render(this.scene, camera);
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas.parentElement;
    if (!width || !height || this.disposed) return;
    this.renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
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
      if (!wasClick) return;
      this.cursor = null;
      this.tap(this.pick(event));
    });
    canvas.addEventListener('pointercancel', () => { press = null; });
    canvas.addEventListener('keydown', (event) => this.onKey(event));
  }

  onKey(event) {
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
