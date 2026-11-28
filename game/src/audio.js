// All of Gobble Run's sound is synthesized with the WebAudio API —
// no audio files, no network. Every effect is a short oscillator or
// noise burst through a gain envelope. The context is created lazily
// on the first user gesture (browsers block audio before one) and
// everything is a no-op while muted or before that gesture.
export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _tone(freq, endFreq, seconds, type, volume) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 1), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  _noise(seconds, volume, lowpass) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  // A wing flap: a soft whoosh up.
  flap() {
    this._noise(0.12, 0.22, 900);
    this._tone(320, 520, 0.1, 'sine', 0.1);
  }

  // Corn or feather: a bright two-note blip.
  pickup() {
    this._tone(660, 660, 0.07, 'triangle', 0.22);
    window.setTimeout(() => this._tone(880, 880, 0.09, 'triangle', 0.22), 55);
  }

  // Bumping an obstacle: a dull thud.
  thud() {
    this._tone(140, 55, 0.22, 'square', 0.28);
    this._noise(0.14, 0.2, 420);
  }

  // The farmer grabs the turkey: a descending slide.
  caught() {
    this._tone(420, 90, 0.55, 'sawtooth', 0.2);
  }

  // Escaped: a little rising arpeggio.
  escaped() {
    [523, 659, 784, 1047].forEach((f, i) => {
      window.setTimeout(() => this._tone(f, f, 0.16, 'triangle', 0.24), i * 90);
    });
  }

  // Game over: three low notes down.
  gameOver() {
    [392, 330, 262].forEach((f, i) => {
      window.setTimeout(() => this._tone(f, f, 0.22, 'triangle', 0.22), i * 130);
    });
  }
}
