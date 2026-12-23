// Short sounds made in code: wooden pieces, a drum for check, a bronze gong for the end of a game.

export class Sound {
  constructor() {
    this.volume = 0.7; // 0 to 1
    this.context = null;
  }

  play(name) {
    if (!this.volume) return;
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.output = this.context.createGain();
        this.output.connect(this.context.destination);
      }
      this.output.gain.value = this.volume * 1.4;
      // browsers keep audio suspended until the first tap
      if (this.context.state === 'suspended') this.context.resume();
      this[name](this.context.currentTime + 0.01);
    } catch (err) {
      console.warn('No sound:', err);
      this.volume = 0;
    }
  }

  tone(at, { from, to = from, seconds, volume, type = 'sine' }) {
    const wave = this.context.createOscillator(), gain = this.context.createGain();
    wave.type = type;
    wave.frequency.setValueAtTime(from, at);
    wave.frequency.exponentialRampToValueAtTime(to, at + seconds);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    wave.connect(gain).connect(this.output);
    wave.start(at);
    wave.stop(at + seconds);
  }

  move(at) {
    this.tone(at, { from: 420, to: 180, seconds: 0.09, volume: 0.3, type: 'triangle' });
    this.tone(at, { from: 1300, to: 700, seconds: 0.03, volume: 0.12, type: 'square' });
  }

  capture(at) {
    this.move(at);
    this.move(at + 0.09);
  }

  check(at) {
    for (const beat of [0, 0.16]) this.tone(at + beat, { from: 170, to: 70, seconds: 0.28, volume: 0.6 });
  }

  // low on time
  time(at) {
    for (const beat of [0, 0.14, 0.28]) this.tone(at + beat, { from: 880, seconds: 0.09, volume: 0.25, type: 'triangle' });
  }

  end(at) {
    [[196, 0.35], [294, 0.18], [523, 0.1], [787, 0.06]].forEach(([from, volume]) =>
      this.tone(at, { from, to: from * 0.985, seconds: 2.2, volume }));
  }
}
