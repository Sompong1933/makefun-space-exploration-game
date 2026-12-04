// Synthesised sound effects. Everything is WebAudio oscillators and noise
// made at run time — no audio files, no network. The context is created
// lazily on the first user gesture so browsers allow it.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.humOsc = null;
    this.humGain = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.humGain) this.humGain.gain.value = 0;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = lowpass || 900;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
  }

  // Continuous engine hum while thrusting; call every frame with on/off.
  setThrust(on) {
    const ctx = this.ensure();
    if (!ctx) return;
    if (!this.humOsc) {
      this.humOsc = ctx.createOscillator();
      this.humOsc.type = 'sawtooth';
      this.humOsc.frequency.value = 52;
      this.humGain = ctx.createGain();
      this.humGain.gain.value = 0;
      this.humOsc.connect(this.humGain);
      this.humGain.connect(ctx.destination);
      this.humOsc.start();
    }
    const target = on && !this.muted ? 0.045 : 0;
    this.humGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  }

  scanTick() {
    this.tone(1180, 0.07, 'square', 0.05);
  }

  discovered() {
    this.tone(523, 0.16, 'sine', 0.14);
    setTimeout(() => this.tone(659, 0.16, 'sine', 0.14), 90);
    setTimeout(() => this.tone(784, 0.28, 'sine', 0.16), 180);
  }

  hit() {
    this.noise(0.22, 0.22, 500);
    this.tone(90, 0.22, 'sine', 0.2, 45);
  }

  pulse() {
    this.tone(320, 0.3, 'sine', 0.14, 90);
    this.noise(0.18, 0.1, 1400);
  }

  alarm() {
    this.tone(440, 0.14, 'square', 0.07, 620);
  }

  dock() {
    this.tone(392, 0.12, 'sine', 0.12);
    setTimeout(() => this.tone(523, 0.2, 'sine', 0.12), 110);
  }

  victory() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.34, 'sine', 0.15), i * 150));
  }

  gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'triangle', 0.14), i * 200));
  }
}
