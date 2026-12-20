export class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  public muted = false;

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.78;
    this.master.connect(this.ctx.destination);

    this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Forest wind loop
    const wind = this.ctx.createBufferSource();
    wind.buffer = this.noiseBuf;
    wind.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 340;
    bp.Q.value = 0.65;
    const wg = this.ctx.createGain();
    wg.gain.value = 0.16;
    const lfo = this.ctx.createOscillator();
    const lg = this.ctx.createGain();
    lfo.frequency.value = 0.1;
    lg.gain.value = 0.09;
    lfo.connect(lg);
    lg.connect(wg.gain);
    lfo.start();
    wind.connect(bp);
    bp.connect(wg);
    wg.connect(this.master);
    wind.start();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.78, this.ctx.currentTime, 0.05);
    }
  }

  burst(
    type: BiquadFilterType,
    f0: number,
    f1: number,
    vol: number,
    dur: number,
    pan?: number
  ) {
    if (!this.ctx || !this.master || !this.noiseBuf || this.muted) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(Math.max(40, f0), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f);
    f.connect(g);
    let out: AudioNode = g;
    if (pan !== undefined && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      out = p;
    }
    out.connect(this.master);
    s.start(t, Math.random());
    s.stop(t + dur + 0.04);
  }

  thump(freq: number, vol: number, dur = 0.22) {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(24, freq * 0.42), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.02);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.04);
  }

  step(run: boolean, crouch: boolean) {
    if (crouch) this.burst('lowpass', 420, 140, 0.08, 0.12);
    else this.burst('lowpass', run ? 950 : 620, 180, run ? 0.34 : 0.2, 0.13);
  }

  swing() {
    this.burst('bandpass', 420, 1750, 0.2, 0.24);
  }

  chop() {
    this.burst('lowpass', 1400, 180, 0.55, 0.18);
    this.thump(118, 0.65, 0.2);
  }

  hitFlesh() {
    this.burst('lowpass', 950, 120, 0.5, 0.16);
    this.thump(92, 0.5, 0.18);
  }

  pickup() {
    this.burst('bandpass', 900, 1750, 0.16, 0.11);
  }

  craft() {
    this.thump(150, 0.45, 0.14);
    this.burst('bandpass', 650, 1200, 0.2, 0.14);
  }

  armorEquip() {
    this.burst('bandpass', 1100, 480, 0.35, 0.22);
    this.thump(190, 0.32, 0.15);
  }

  bowDraw() {
    this.burst('bandpass', 280, 520, 0.12, 0.22);
  }

  bowRelease() {
    this.burst('highpass', 1200, 420, 0.28, 0.14);
    this.thump(180, 0.28, 0.14);
  }

  gunshot(kind: 'p' | 's' | 'r' | 'fl') {
    if (kind === 's') {
      this.burst('lowpass', 2400, 130, 0.95, 0.52);
      this.burst('highpass', 1400, 3200, 0.45, 0.24);
      this.thump(68, 0.9, 0.35);
    } else if (kind === 'r') {
      this.burst('lowpass', 3200, 180, 0.9, 0.46);
      this.burst('highpass', 1800, 4200, 0.5, 0.2);
      this.thump(90, 0.78, 0.28);
    } else if (kind === 'fl') {
      this.burst('bandpass', 1800, 500, 0.5, 0.4);
      this.thump(130, 0.5, 0.22);
    } else {
      this.burst('lowpass', 2800, 220, 0.75, 0.32);
      this.burst('highpass', 1600, 3600, 0.32, 0.12);
      this.thump(105, 0.65, 0.2);
    }
  }

  glassShatter() {
    this.burst('highpass', 2800, 6200, 0.45, 0.22);
    this.burst('bandpass', 1200, 380, 0.65, 0.55); // fire whoosh
  }

  ignite() {
    this.burst('bandpass', 480, 1400, 0.4, 0.45);
  }

  bonePickup() {
    this.burst('highpass', 1800, 900, 0.28, 0.11);
    setTimeout(() => this.burst('highpass', 2400, 1100, 0.22, 0.09), 70);
  }

  scream(pan: number, low = false, distVol = 0.6) {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    const vib = this.ctx.createOscillator();
    const vg = this.ctx.createGain();

    const base = low ? 155 : 410;
    const dur = low ? 2.1 : 1.05;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(base, t);
    o.frequency.linearRampToValueAtTime(base * 2.15, t + 0.3);
    o.frequency.linearRampToValueAtTime(base * 0.68, t + dur);

    vib.frequency.value = low ? 6 : 11;
    vg.gain.value = base * 0.08;
    vib.connect(vg);
    vg.connect(o.frequency);
    vib.start(t);

    f.type = 'bandpass';
    f.frequency.value = low ? 750 : 1200;
    f.Q.value = 1.4;

    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(distVol, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    o.connect(f);
    f.connect(g);
    if (p) {
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      p.connect(this.master);
    } else {
      g.connect(this.master);
    }
    o.start(t);
    o.stop(t + dur + 0.08);
    vib.stop(t + dur + 0.08);
    this.burst('bandpass', 2200, 700, distVol * 0.45, 0.4, pan);
  }

  click(pan: number) {
    this.burst('highpass', 1900, 3600, 0.16, 0.045, pan);
  }

  heartbeat(tension: number) {
    this.thump(54, 0.45 * tension, 0.16);
    setTimeout(() => this.thump(44, 0.34 * tension, 0.15), 175);
  }

  mutantRoar(pan = 0, distVol = 0.72) {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o2.type = 'triangle';
    o.frequency.setValueAtTime(78, t);
    o.frequency.linearRampToValueAtTime(126, t + 0.35);
    o.frequency.exponentialRampToValueAtTime(48, t + 1.45);
    o2.frequency.setValueAtTime(56, t);
    o2.frequency.exponentialRampToValueAtTime(34, t + 1.45);
    f.type = 'lowpass';
    f.frequency.value = 520;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(distVol, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    o.connect(f);
    o2.connect(f);
    f.connect(g);
    if (this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      p.connect(this.master);
    } else {
      g.connect(this.master);
    }
    o.start(t);
    o2.start(t);
    o.stop(t + 1.55);
    o2.stop(t + 1.55);
    this.burst('lowpass', 720, 140, distVol * 0.55, 0.9, pan);
  }

  skinMutant() {
    this.burst('bandpass', 620, 260, 0.42, 0.28);
    this.thump(86, 0.35, 0.16);
  }

  dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.master = null;
    }
  }
}
