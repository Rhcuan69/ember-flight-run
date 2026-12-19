// Synthesised sound: a puttering prop engine, wind over the canopy, and
// little chimes for rings. No audio files — everything is WebAudio nodes
// built on the first user gesture, and the whole thing mutes cleanly.

export class FlightAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engine = null;
    this.wind = null;
  }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(ctx.destination);

    // Engine: two detuned saws through a lowpass, plus a putter LFO on gain.
    const engGain = ctx.createGain(); engGain.gain.value = 0.0;
    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass'; engFilter.frequency.value = 420; engFilter.Q.value = 2;
    const oscA = ctx.createOscillator(); oscA.type = 'sawtooth'; oscA.frequency.value = 62;
    const oscB = ctx.createOscillator(); oscB.type = 'square'; oscB.frequency.value = 31;
    const putter = ctx.createOscillator(); putter.type = 'sine'; putter.frequency.value = 11;
    const putterGain = ctx.createGain(); putterGain.gain.value = 0.35;
    const putterBase = ctx.createConstantSource(); putterBase.offset.value = 0.65;
    putter.connect(putterGain); putterGain.connect(engGain.gain);
    putterBase.connect(engGain.gain);
    oscA.connect(engFilter); oscB.connect(engFilter);
    engFilter.connect(engGain); engGain.connect(this.master);
    oscA.start(); oscB.start(); putter.start(); putterBase.start();
    this.engine = { oscA, oscB, putter, engFilter, level: engGain };

    // Wind: looping filtered noise, gain follows airspeed.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
    const noise = ctx.createBufferSource(); noise.buffer = buffer; noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass'; windFilter.frequency.value = 640; windFilter.Q.value = 0.6;
    const windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(windFilter); windFilter.connect(windGain); windGain.connect(this.master);
    noise.start();
    this.wind = { gain: windGain, filter: windFilter };
  }

  update(throttle, speed, flying) {
    if (!this.ctx || !this.engine) return;
    const t = this.ctx.currentTime;
    const rpm = flying ? 0.35 + throttle * 0.85 : 0;
    this.engine.oscA.frequency.setTargetAtTime(48 + rpm * 74, t, 0.08);
    this.engine.oscB.frequency.setTargetAtTime(24 + rpm * 37, t, 0.08);
    this.engine.putter.frequency.setTargetAtTime(7 + rpm * 15, t, 0.08);
    this.engine.engFilter.frequency.setTargetAtTime(300 + rpm * 620, t, 0.1);
    this.wind.gain.gain.setTargetAtTime(flying ? Math.min(0.22, speed / 900) : 0, t, 0.15);
    this.wind.filter.frequency.setTargetAtTime(420 + speed * 4.5, t, 0.15);
  }

  blip(freq, dur = 0.18, type = 'sine', vol = 0.22, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator(); osc.type = type; osc.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  ring(combo = 1) {
    const base = 660 * Math.pow(1.059, Math.min(combo, 8));
    this.blip(base, 0.22, 'sine', 0.25);
    this.blip(base * 1.5, 0.3, 'sine', 0.2, 0.07);
    this.blip(base * 2, 0.38, 'triangle', 0.14, 0.14);
  }

  miss() { this.blip(196, 0.3, 'triangle', 0.16); this.blip(147, 0.4, 'triangle', 0.14, 0.12); }
  thud() { this.blip(64, 0.35, 'sine', 0.4); this.blip(42, 0.5, 'sine', 0.35, 0.03); }
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => this.blip(f, 0.5, 'triangle', 0.22, i * 0.13)); }
  stallBeep() { this.blip(880, 0.09, 'square', 0.05); }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.8;
    return this.muted;
  }
}
