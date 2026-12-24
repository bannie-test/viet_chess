// Plays the game's sounds. All of them are made in code, by www/art/am.js.

import { TIENG as TONES, ban as createMixer } from './art/am.js';

// What is heard for each event: [tone, volume]
const EVENTS = {
  select: ['nhac', 1], move: ['dat', 1], capture: ['dat', 1], promote: ['phong', 1], check: ['chieu', 1], end: ['cong', 0.7], time: ['gap', 1],
};
const DRUM = [[0.085, 0.8], [0.465, 0.8], [0.845, 1]]; // when the sticks of the opening screen meet the drum

// three taps on wood: low on time
TONES.gap = (context, output, at) => {
  for (const beat of [0, 0.14, 0.28]) TONES.nhac(context, output, at + beat);
};

export class Sound {
  constructor() {
    this.volume = 0.7; // 0 to 1
    this.context = null;
    this.scene = null; // the output of the attack or checkmate now showing, so it can be cut short
  }

  // Browsers keep audio off until the first touch.
  wake() {
    if (!this.volume) return false;
    if (!this.context) {
      try {
        this.context = new AudioContext();
        this.mixer = createMixer(this.context);
      } catch (err) {
        console.warn('No sound:', err);
        this.context = null;
        this.volume = 0;
        return false;
      }
    }
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    this.mixer.ra.gain.value = 0.9 * this.volume;
    return true;
  }

  play(event) {
    this.tone(...EVENTS[event]);
  }

  tone(name, volume = 1, inScene = false) {
    if (document.hidden || !this.wake()) return;
    const { context, mixer } = this;
    if (inScene && !this.scene) {
      this.scene = context.createGain();
      this.scene.connect(mixer.vao);
    }
    this.sound(name, volume, context.currentTime + 0.005, inScene ? this.scene : mixer.vao);
  }

  sound(name, volume, at, output) {
    const gain = this.context.createGain();
    gain.gain.value = volume;
    gain.connect(output);
    TONES[name](this.context, gain, at);
    setTimeout(() => gain.disconnect(), 5000);
  }

  hush() {
    const { scene, context } = this;
    if (!scene) return;
    this.scene = null;
    scene.gain.setTargetAtTime(0, context.currentTime, 0.03);
    setTimeout(() => scene.disconnect(), 300);
  }

  // The three beats of the opening screen, `late` seconds after the sticks began to move.
  async drum(late) {
    const asked = performance.now();
    if (!this.wake()) return;
    const { context } = this;
    await context.resume().catch(() => {});
    const start = context.currentTime - late - (performance.now() - asked) / 1000;
    for (const [at, volume] of DRUM) {
      if (start + at > context.currentTime - 0.03) this.sound('trong', volume, Math.max(context.currentTime + 0.01, start + at), this.mixer.vao);
    }
  }
}
