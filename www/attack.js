// Captures and checkmate acted out by the full, jointed pieces of www/art.
//
// The light pieces on the board are hidden while their full doubles act in their place, so the rest of the
// board can go on: only the "full" version of an attack moves the camera.

import { Group, Matrix4, Quaternion, Vector3 } from 'three';
import { lich as attackTones, LICH_HET as mateTones } from './art/am.js';
import { setNhe } from './art/core.js';
import { canh } from './art/dien.js';
import { MOC as MATE_TIMES, het } from './art/het.js';

const HIT = { tot: 'trong', ma: 'bui', tuong: 'bui', xe: 'trong', hau: 'sen', vua: 'muc' };
const RETURN_MS = 520;
const TURN = 2 * Math.PI;

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
const nearTurn = (from, to) => to - Math.round((to - from) / TURN) * TURN; // the same angle, the short way round

// Calls play(name, volume) for each tone as its time comes.
function scheduled(tones, play) {
  let next = 0;
  return (time) => {
    while (next < tones.length && time >= tones[next][0]) {
      const [at, name, volume = 1] = tones[next++];
      if (time - at < 0.25) play(name, volume); // not after a pause
    }
  };
}

function shrink(pieces, scale) {
  for (const piece of pieces) {
    piece.visible = scale > 0.02;
    piece.scale.setScalar(Math.max(0.001, scale));
  }
}

function dispose(object) {
  object.traverse(({ geometry, material }) => {
    geometry?.dispose();
    material?.uniforms?.map?.value?.dispose();
  });
}

export class AttackStage {
  // narrow: an upright screen, most often a phone, which has less memory
  constructor({ renderer, scene, camera, narrow }) {
    Object.assign(this, { renderer, scene, camera, narrow });
    setNhe(narrow ? 512 : 1024); // the largest texture of a full piece
    this.frame = new Group(); // turns the stage so the attack runs from left to right on it
    this.frame.matrixAutoUpdate = false;
    this.stage = new Group();
    this.frame.add(this.stage);
    scene.add(this.frame);
    this.eye = { quaternion: new Quaternion() }; // the camera as seen from the stage
    this.play = canh(this.stage, this.eye, { ban: 1, KT: 0.52, gon: narrow ? [3, 4] : [6, 6] });
    this.play.cat();
    this.warmed = new Set();
    this.run = null;
    this.timer = 0;
  }

  isReady({ attacker, victim, side }) {
    return this.warmed.has(attacker + victim + side) && !this.play.buoc(victim, side, attacker).length;
  }

  // Sends everything of an attack to the graphics chip beforehand, so it starts without a hitch.
  warm({ attacker, victim, side }) {
    const { play, renderer, scene, camera } = this;
    play.bay();
    play.chon(victim, side, attacker, HIT[attacker]);
    renderer.compile(this.stage, camera, scene);
    this.stage.traverse(({ material }) => {
      for (const { value } of Object.values(material?.uniforms ?? {})) if (value?.isTexture) renderer.initTexture(value);
    });
    play.cat();
    this.warmed.add(attacker + victim + side);
  }

  // Builds one attack a step at a time, and resolves when it can start.
  async ready(attack) {
    clearTimeout(this.timer);
    const { attacker, victim, side } = attack;
    for (let steps; (steps = this.play.buoc(victim, side, attacker)).length;) {
      steps[0]();
      await new Promise((resolve) => setTimeout(resolve, 16));
    }
    if (!this.run) this.warm(attack);
  }

  // Builds the attacks of a list while nothing else happens, a piece at a time.
  prepare(attacks) {
    clearTimeout(this.timer);
    const queue = attacks.filter((attack) => !this.isReady(attack)).slice(0, 3);
    const next = () => {
      if (!queue.length) return;
      if (!this.run) {
        const [attack] = queue;
        const [build] = this.play.buoc(attack.victim, attack.side, attack.attacker);
        if (build) build();
        else { this.warm(attack); queue.shift(); }
      }
      this.timer = setTimeout(next, 40);
    };
    this.timer = setTimeout(next, 120);
  }

  /**
   * Starts an attack and returns it; the caller steps it, draws it and may finish it early.
   * @param {object} options
   * @param {object} options.attack    { attacker, victim, side } as for prepare()
   * @param {Group} options.piece      the light piece that attacks    @param {Group} options.taken  the one it takes
   * @param {number[]} options.to      [x, z] where the attacker ends up
   * @param {object} options.tray      { x, z, scale } where the taken piece ends up
   * @param {Group[]} options.others   all other pieces on the board
   * @param {boolean} options.full     at full length, with the camera
   * @param {number} options.rate      how much faster than designed, for a full one
   * @param {number} options.yaw       where the camera is now
   * @param {(name: string, volume: number) => void} options.tone
   */
  start(options) {
    clearTimeout(this.timer);
    if (!this.isReady(options.attack)) {
      for (const build of this.play.buoc(options.attack.victim, options.attack.side, options.attack.attacker)) build();
      this.warm(options.attack);
    }
    this.run = new Attack(this, options);
    return this.run;
  }

  dispose() {
    clearTimeout(this.timer);
    this.run?.finish();
    this.play.cat();
    this.play.huy();
    this.scene.remove(this.frame);
  }
}

class Attack {
  constructor(theatre, { attack, piece, taken, to, tray, others, full, rate, yaw, tone }) {
    Object.assign(this, { theatre, attack, piece, taken, to, tray, full, tone });
    const { play, frame, camera, narrow } = theatre;
    const { attacker, victim, side } = attack;
    play.bay();
    play.chon(victim, side, attacker, HIT[attacker]);
    play.thang();
    play.cat();
    const act = play.N;
    this.act = act;

    // from the attacker to its victim
    this.from = piece.position.clone();
    this.at = taken.position.clone();
    const way = this.at.clone().sub(this.from).setY(0);
    const length = way.length();
    way.divideScalar(length);
    const middle = this.at.clone().addScaledVector(way, -act.D);
    this.stop = this.at.clone().addScaledVector(way, -2 * act.D); // where it strikes from
    frame.matrix.makeRotationY(Math.atan2(-way.z, way.x)).setPosition(middle.x, 0, middle.z);
    frame.matrixWorldNeedsUpdate = true;
    this.unturn = new Quaternion().setFromRotationMatrix(frame.matrix).invert();

    // the camera: the side it has to turn least for, a little to the back of the attacker
    const heading = Math.atan2(way.x, way.z);
    let best = null;
    for (const hand of [1, -1]) {
      for (let angle = 1.07; angle <= 1.67; angle += 0.05) {
        const goal = nearTurn(yaw, heading + hand * angle);
        const turn = Math.abs(goal - yaw) + (hand * (way.z * middle.x - way.x * middle.z) > 0 ? 0 : 0.05);
        if (!best || turn < best.turn) best = { turn, goal, hand };
      }
    }
    const centre = new Vector3(act.cx || 112, 0, 0).applyMatrix4(frame.matrix);
    const room = narrow ? (act.hat ? 1.1 : 0.86) : 1.42;
    this.view = {
      x: centre.x, y: (act.cy || 356) - 14, z: centre.z, yaw: best.goal, pitch: 0.22,
      distance: 2620 * (act.xa || 1) * Math.max(1, room / camera.aspect),
    };

    // pieces that would stand in the way sink out of sight: before the camera, or just inside the attack
    const seen = [Math.sin(best.goal), Math.cos(best.goal)];
    this.hidden = others.filter(({ position }) => {
      const dx = position.x - middle.x, dz = position.z - middle.z;
      const along = Math.abs(dx * way.x + dz * way.z), beside = Math.abs(dx * way.z - dz * way.x);
      if (!full) return along < act.D + 80 && beside < 170;
      const before = dx * seen[0] + dz * seen[1], across = Math.abs(dz * seen[0] - dx * seen[1]);
      return (along < act.D + (act.hat ? 640 : 300) && beside < 300) || (before > -820 && across < 900);
    });

    const spot = new Vector3(tray.x, 0, tray.z).applyMatrix4(new Matrix4().copy(frame.matrix).invert());
    play.khay([spot.x, 0, spot.z], [act.D + 400, 0, -70 * best.hand], tray.scale);

    this.turned = { piece: piece.userData.model.rotation.y, taken: taken.userData.model.rotation.y };
    this.facing = { piece: nearTurn(this.turned.piece, heading), taken: nearTurn(this.turned.taken, heading + Math.PI) };
    this.approach = full ? Math.min(900, 480 + length * 0.16) / rate : 160;
    this.rate = full ? rate : act.dai / (0.2 + 0.22 * act.dai); // the short version takes 0.65 to 0.9 s in all
    this.hop = attacker === 'ma' ? 460 : 60;
    const tones = attackTones(attacker, act).filter(([time]) => full || time >= act.tr - 0.03);
    this.tones = scheduled(tones, tone);
    this.phase = 'approach';
    this.time = 0;
    this.zoom = 0; // how far the camera has gone from its usual place to this.view
    if (attacker !== 'ma') tone('truot', full ? 1 : 0.6);
  }

  // Moves on by `ms`. False once it is over.
  step(ms) {
    const { piece, taken, act, theatre } = this;
    this.time += ms;
    if (this.phase === 'approach') {
      const t = clamp(this.time / this.approach), k = smooth(t);
      this.zoom = smooth(this.time / (this.approach * 1.05));
      piece.position.lerpVectors(this.from, this.stop, k);
      piece.userData.model.position.y = Math.sin(Math.PI * t) * this.hop;
      piece.userData.model.rotation.y = mix(this.turned.piece, this.facing.piece, smooth(t * 1.4));
      taken.userData.model.rotation.y = mix(this.turned.taken, this.facing.taken, k);
      shrink(this.hidden, 1 - smooth(t * 1.5));
      if (t < 1) return true;
      if (this.attack.attacker === 'ma') this.tone('dat', 1);
      piece.userData.model.position.y = 0;
      piece.visible = taken.visible = false;
      theatre.play.bay();
      theatre.play.chon(this.attack.victim, this.attack.side, this.attack.attacker, HIT[this.attack.attacker]);
      theatre.play.thang();
      this.phase = 'strike';
      this.time = 0;
    } else if (this.phase === 'strike') {
      const seconds = this.time * this.rate / 1000;
      this.tones(seconds);
      if (seconds >= act.vo + act.ve) this.toTray();
      if (seconds >= act.dai) this.endStrike();
    } else {
      const k = smooth(this.time / RETURN_MS);
      this.zoom = this.zoomed * (1 - k);
      piece.position.set(mix(this.at.x, this.to[0], k), 0, mix(this.at.z, this.to[1], k));
      piece.userData.model.rotation.y = mix(this.facing.piece, nearTurn(this.facing.piece, this.turned.piece), k);
      shrink(this.hidden, k);
      if (this.time >= RETURN_MS) { this.finish(); return false; }
    }
    return true;
  }

  // Poses the actors. Comes after the camera has been placed; the stage must not be turned meanwhile.
  draw(camera) {
    if (this.phase !== 'strike') return;
    const { stage, frame, eye, play } = this.theatre;
    eye.quaternion.copy(this.unturn).multiply(camera.quaternion);
    stage.parent = null;
    stage.matrixWorld.identity();
    play.dat(Math.min(this.act.dai, this.time * this.rate / 1000));
    stage.parent = frame;
  }

  get shake() {
    return this.full && this.phase === 'strike' ? this.theatre.play.rung : 0;
  }

  toTray() {
    const { taken, tray } = this;
    taken.position.set(tray.x, 0, tray.z);
    taken.scale.setScalar(tray.scale);
    taken.visible = true;
  }

  endStrike() {
    this.toTray();
    this.theatre.play.cat();
    this.piece.visible = true;
    this.piece.position.copy(this.at);
    this.piece.userData.model.rotation.y = this.facing.piece;
    this.zoomed = this.zoom;
    this.phase = 'return';
    this.time = 0;
  }

  // Goes on to the way back at once: the player has seen enough.
  skip() {
    if (this.phase === 'return') return;
    this.piece.userData.model.position.y = 0;
    if (this.phase === 'approach') shrink(this.hidden, 0);
    this.endStrike();
  }

  finish() {
    const { piece, taken, theatre } = this;
    if (theatre.run !== this) return;
    theatre.play.cat();
    theatre.run = null;
    this.toTray();
    piece.visible = true;
    piece.position.set(this.to[0], 0, this.to[1]);
    piece.userData.model.position.y = 0;
    piece.userData.model.rotation.y = this.turned.piece;
    taken.userData.model.rotation.y = this.turned.taken;
    shrink(this.hidden, 1);
    this.zoom = 0;
  }
}

// Checkmate: the piece that gives check takes a winner's pose, then the king drops its crown and bows.
export class Mate {
  /**
   * @param {object} options
   * @param {Group} options.king, options.checker   the light pieces
   * @param {{king: string, checker: string}} options.sides   'son' and so on
   * @param {string} options.kind      of the piece that gives check, 'hau' for example
   * @param {(x: number, z: number) => boolean} options.free   whether a square of the board is empty
   */
  constructor({ scene, camera, narrow, king, checker, sides, kind, others, free, square, yaw, tone }) {
    Object.assign(this, { king, checker, scene });
    const K = king.position, C = checker.position;
    const toKing = Math.atan2(K.x - C.x, K.z - C.z), toChecker = toKing + Math.PI;
    const [first] = [1, -1].map((hand) => ({ hand, yaw: nearTurn(yaw, toKing + hand * 0.95) }))
      .sort((a, b) => Math.abs(a.yaw - yaw) - Math.abs(b.yaw - yaw));
    const second = nearTurn(first.yaw, toChecker - first.hand * 0.95);

    // the crown falls to an empty square, on the camera's side if it can
    let crown = second, best = -Infinity;
    for (let i = 0; i < 8; i++) {
      const angle = i * TURN / 8;
      const facing = Math.cos(angle - second);
      const worth = Math.cos(angle - second - first.hand * 1.1) - (facing > 0.85 ? 1.2 : 0) - (facing < -0.3 ? 1.5 : 0)
        - (free(K.x + Math.round(Math.sin(angle)) * square, K.z + Math.round(Math.cos(angle)) * square) ? 0 : 5);
      if (worth > best) { best = worth; crown = angle; }
    }

    const turnedKing = king.userData.model.rotation.y, turnedChecker = checker.userData.model.rotation.y;
    this.act = het({
      wv: king, wc: checker, phev: sides.king, phec: sides.checker, kc: kind, mu: crown,
      hv: nearTurn(turnedKing, toChecker), hc: nearTurn(turnedChecker, toKing), rv: turnedKing, rc: turnedChecker,
    });
    this.effect = this.act.TG.G;
    this.effect.visible = false;
    scene.add(this.effect);

    this.hidden = others.filter(({ position }) => [[K, second], [C, first.yaw]].some(([centre, angle]) => {
      const dx = position.x - centre.x, dz = position.z - centre.z, sin = Math.sin(angle), cos = Math.cos(angle);
      const before = dx * sin + dz * cos, across = Math.abs(dx * cos - dz * sin);
      return (before > -860 && across < 800) || (before >= 0 && across < 900);
    }));
    this.path = { from: C.clone(), to: K.clone(), yaw: [first.yaw, second] };
    this.view = { x: C.x, y: 285, z: C.z, yaw: first.yaw, pitch: 0.2, distance: 2350 * Math.max(1, (narrow ? 0.8 : 1.2) / camera.aspect) };
    this.tones = scheduled(mateTones(kind), tone);
    this.time = 0;
    this.zoom = 0;
    this.over = false;
  }

  // The seal is stamped on the picture from here on.
  get stamped() { return this.over || this.time >= MATE_TIMES.dau; }

  step(ms) {
    if (this.over) return false;
    this.time += ms / 1000;
    const { time, path, view } = this;
    this.tones(time);
    const back = smooth((time - MATE_TIMES.lui) / (MATE_TIMES.het - MATE_TIMES.lui));
    const across = smooth((time - MATE_TIMES.lia) / (MATE_TIMES.vua - MATE_TIMES.lia));
    this.zoom = smooth(time / MATE_TIMES.toi) * (1 - back);
    view.x = mix(path.from.x, path.to.x, across);
    view.z = mix(path.from.z, path.to.z, across);
    view.yaw = mix(...path.yaw, across);
    shrink(this.hidden, time < MATE_TIMES.lui ? 1 - smooth(time / 0.6) : back);
    if (time >= MATE_TIMES.het) { this.finish(); return false; }
    return true;
  }

  draw(camera) { if (!this.over) this.act.dat(this.time, camera); }

  get shake() { return this.over ? 0 : this.act.rung(this.time); }

  // To the end: the king stays bowed, its crown beside it.
  finish() {
    if (this.over) return;
    this.over = true;
    this.act.dat(MATE_TIMES.het + 1);
    this.act.thaChieu();
    this.effect.visible = false;
    this.zoom = 0;
    shrink(this.hidden, 1);
  }

  skip() { this.finish(); }

  // Takes the acting pieces off the board.
  clear() {
    this.finish();
    this.scene.remove(this.effect);
    dispose(this.act.L.G);
    dispose(this.act.W.G);
    dispose(this.effect);
  }
}
