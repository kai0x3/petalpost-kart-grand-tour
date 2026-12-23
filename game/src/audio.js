// Synthesized WebAudio: engine hum, drift squeal, gate chimes, item jingles
// and a gentle valley waltz. No audio files, everything is oscillators.

export class ValleyAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.musicTimer = 0;
    this.noteIndex = 0;
  }

  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
  }

  setEngine(speedRatio, drifting) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(70 + speedRatio * 190 + (drifting ? 26 : 0), t, 0.06);
    this.engineGain.gain.setTargetAtTime(0.028 + speedRatio * 0.05, t, 0.09);
  }

  tone(freq, dur = 0.16, type = 'sine', gain = 0.14, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  gate(chain) { this.tone(620 + chain * 110, 0.22, 'triangle', 0.16); this.tone(930 + chain * 110, 0.3, 'sine', 0.1, 0.05); }
  bank() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.15, i * 0.07)); }
  item() { this.tone(880, 0.12, 'square', 0.07); this.tone(1175, 0.18, 'square', 0.07, 0.08); }
  spin() { this.tone(420, 0.4, 'sawtooth', 0.1); this.tone(280, 0.5, 'sawtooth', 0.08, 0.12); }
  boost() { this.tone(392, 0.35, 'triangle', 0.14); this.tone(784, 0.4, 'triangle', 0.12, 0.06); }
  count(final) { this.tone(final ? 1047 : 587, final ? 0.5 : 0.22, 'square', 0.12); }
  fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.42, 'triangle', 0.16, i * 0.14)); }

  // Slow waltz in C: melody notes scheduled a beat at a time from update().
  updateMusic(dt, racing) {
    if (!this.ctx || this.muted || !racing) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.42;
    const melody = [523, 659, 784, 659, 587, 659, 523, 440, 494, 587, 659, 587, 523, 0, 392, 0];
    const bass = [131, 196, 147, 196, 175, 196, 131, 196];
    const note = melody[this.noteIndex % melody.length];
    if (note) this.tone(note, 0.4, 'triangle', 0.055);
    if (this.noteIndex % 2 === 0) this.tone(bass[(this.noteIndex / 2) % bass.length], 0.8, 'sine', 0.07);
    this.noteIndex++;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
