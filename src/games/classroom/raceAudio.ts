// Procedural Web Audio API background music for classroom races.
// Zero external files required — cheerful upbeat synth/marimba pulse that
// accelerates during the final stretch and stops cleanly when paused/unmounted.

class RaceMusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private playing = false;
  private intensity: 'normal' | 'final' = 'normal';
  private volume = 0.14;

  // Bright C-major / F-major / G-major / Am progression (MIDI notes)
  private readonly bassLine = [
    48, 48, 55, 55, 53, 53, 60, 55,
    57, 57, 53, 53, 55, 55, 52, 55,
  ];
  private readonly melodyLine = [
    72, 76, 79, 76, 74, 77, 81, 77,
    76, 79, 84, 79, 79, 76, 74, 71,
    72, 76, 79, 84, 81, 77, 74, 77,
    79, 83, 86, 83, 84, 79, 76, 72,
  ];
  private readonly finalMelodyLine = [
    79, 84, 88, 84, 86, 81, 84, 88,
    88, 86, 84, 81, 83, 86, 91, 86,
  ];

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private scheduleNote(
    midi: number,
    durSec: number,
    type: OscillatorType,
    peak: number,
    startAt: number,
  ): void {
    const ctx = this.ctx;
    const out = this.master;
    if (!ctx || !out) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(this.midiToFreq(midi), startAt);
    g.gain.setValueAtTime(0.0001, startAt);
    g.gain.linearRampToValueAtTime(peak, startAt + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + durSec);
    osc.connect(g);
    g.connect(out);
    osc.start(startAt);
    osc.stop(startAt + durSec + 0.02);
  }

  private scheduleKick(startAt: number): void {
    const ctx = this.ctx;
    const out = this.master;
    if (!ctx || !out) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, startAt);
    osc.frequency.exponentialRampToValueAtTime(48, startAt + 0.085);
    g.gain.setValueAtTime(0.28, startAt);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.11);
    osc.connect(g);
    g.connect(out);
    osc.start(startAt);
    osc.stop(startAt + 0.13);
  }

  private scheduleHat(startAt: number, accent: boolean): void {
    const ctx = this.ctx;
    const out = this.master;
    if (!ctx || !out) return;
    const len = Math.floor(ctx.sampleRate * 0.035);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(accent ? 0.075 : 0.035, startAt);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.032);
    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(startAt);
  }

  private tick = (): void => {
    if (!this.playing) return;
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime + 0.015;
    const bpm = this.intensity === 'final' ? 148 : 124;
    const stepMs = (60_000 / bpm) / 2; // 8th-note steps
    const stepDur = stepMs / 1000;

    const i = this.step;
    // Soft kick on beats 1 and 3 (every 2 steps in final stretch)
    if (i % 4 === 0 || (this.intensity === 'final' && i % 4 === 2)) {
      this.scheduleKick(now);
    }
    // Crisp hi-hat on offbeats
    if (i % 2 === 1) {
      this.scheduleHat(now, i % 4 === 3);
    }
    // Bouncy triangle bass
    const bassMidi = this.bassLine[i % this.bassLine.length];
    if (i % 2 === 0 || this.intensity === 'final') {
      this.scheduleNote(bassMidi, stepDur * 0.9, 'triangle', 0.22, now);
    }
    // Bright marimba-like lead
    const melPool = this.intensity === 'final' ? this.finalMelodyLine : this.melodyLine;
    const melMidi = melPool[i % melPool.length];
    this.scheduleNote(melMidi, stepDur * 0.85, 'sine', 0.14, now);
    this.scheduleNote(melMidi + 12, stepDur * 0.35, 'triangle', 0.035, now);

    this.step += 1;
    this.timer = window.setTimeout(this.tick, stepMs);
  };

  start(intensity: 'normal' | 'final' = 'normal'): void {
    this.intensity = intensity;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.master) {
      this.master.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.08);
    }
    if (this.playing) return;
    this.playing = true;
    this.step = 0;
    this.tick();
  }

  setIntensity(intensity: 'normal' | 'final'): void {
    this.intensity = intensity;
  }

  stop(): void {
    this.playing = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }
}

export const raceMusic = new RaceMusicEngine();
