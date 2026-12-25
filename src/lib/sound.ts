// Synthesized sound effects via Web Audio API — no external audio files needed.
// Includes a soft dynamics compressor to prevent clipping during rapid combos.

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

function getAudio(): {ctx: AudioContext; out: AudioNode} | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();

    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.14;

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.85;
    masterGain.connect(comp);
    comp.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return {ctx: audioCtx, out: masterGain || audioCtx.destination};
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.floor(ctx.sampleRate * 0.5);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

export type SoundEffect =
  | 'click'
  | 'pop'
  | 'combo'
  | 'error'
  | 'win'
  | 'tick'
  | 'merge'
  | 'eat'
  | 'jump'
  | 'land'
  | 'coin'
  | 'impact'
  | 'shatter'
  | 'levelup'
  | 'whoosh'
  | 'bonk'
  | 'sparkle';

function jitter(amount = 0.06): number {
  return 1 + (Math.random() * 2 - 1) * amount;
}

export function playSound(effect: SoundEffect, muted: boolean, pitchMul = 1): void {
  if (muted) return;
  const audio = getAudio();
  if (!audio) return;
  const {ctx, out} = audio;
  const now = ctx.currentTime;

  const playTone = (
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.12,
    delay = 0,
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    const f0 = Math.max(40, freqStart * pitchMul);
    const f1 = Math.max(40, freqEnd * pitchMul);
    osc.frequency.setValueAtTime(f0, now + delay);
    if (f0 !== f1) {
      osc.frequency.exponentialRampToValueAtTime(f1, now + delay + duration);
    }
    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.linearRampToValueAtTime(gainPeak, now + delay + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now + delay);
    osc.stop(now + delay + duration + 0.025);
  };

  const playNoise = (
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    gainPeak: number,
    delay = 0,
    q = 1.4,
  ) => {
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(60, freqStart), now + delay);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), now + delay + duration);
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.linearRampToValueAtTime(gainPeak, now + delay + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(now + delay, Math.random() * 0.25, duration + 0.02);
  };

  switch (effect) {
    case 'click': {
      const j = jitter(0.05);
      playTone(480 * j, 640 * j, 0.055, 'triangle', 0.09);
      break;
    }
    case 'pop': {
      const j = jitter(0.08);
      playTone(290 * j, 710 * j, 0.085, 'sine', 0.14);
      playNoise(0.022, 'bandpass', 2200 * j, 900, 0.06, 0, 2.2);
      break;
    }
    case 'eat': {
      const j = jitter(0.07);
      playTone(500 * j, 860 * j, 0.075, 'sine', 0.12);
      playTone(760 * j, 1080 * j, 0.075, 'triangle', 0.09, 0.042);
      break;
    }
    case 'merge': {
      const j = jitter(0.04);
      playTone(330 * j, 520 * j, 0.11, 'triangle', 0.11);
      playTone(660 * j, 880 * j, 0.09, 'sine', 0.06, 0.03);
      break;
    }
    case 'combo': {
      playTone(523.25, 659.25, 0.095, 'triangle', 0.12, 0);
      playTone(659.25, 783.99, 0.12, 'triangle', 0.12, 0.055);
      playTone(1046.5, 1046.5, 0.14, 'sine', 0.07, 0.11);
      break;
    }
    case 'coin': {
      const j = jitter(0.03);
      playTone(987.77 * j, 987.77 * j, 0.065, 'sine', 0.11, 0);
      playTone(1318.51 * j, 1318.51 * j, 0.18, 'triangle', 0.11, 0.06);
      playTone(1975.53 * j, 1975.53 * j, 0.16, 'sine', 0.05, 0.065);
      break;
    }
    case 'jump': {
      const j = jitter(0.06);
      playTone(230 * j, 520 * j, 0.11, 'triangle', 0.11);
      playTone(320 * j, 640 * j, 0.08, 'sine', 0.06);
      break;
    }
    case 'land': {
      const j = jitter(0.08);
      playTone(150 * j, 68 * j, 0.09, 'sine', 0.14);
      playNoise(0.045, 'lowpass', 520, 180, 0.07);
      break;
    }
    case 'whoosh': {
      const j = jitter(0.08);
      playNoise(0.11, 'bandpass', 550 * j, 1600 * j, 0.08, 0, 1.5);
      break;
    }
    case 'bonk': {
      const j = jitter(0.07);
      playTone(320 * j, 130 * j, 0.12, 'triangle', 0.16);
      playNoise(0.04, 'bandpass', 900, 380, 0.09);
      break;
    }
    case 'impact': {
      const j = jitter(0.07);
      playTone(165 * j, 52 * j, 0.16, 'triangle', 0.18);
      playNoise(0.11, 'lowpass', 950, 220, 0.14);
      break;
    }
    case 'shatter': {
      playTone(260, 80, 0.22, 'sawtooth', 0.09);
      playNoise(0.16, 'bandpass', 3200, 900, 0.16, 0, 1.1);
      playNoise(0.12, 'highpass', 2400, 4800, 0.1, 0.03, 0.9);
      break;
    }
    case 'sparkle': {
      playTone(1046.5, 1318.5, 0.11, 'sine', 0.09, 0);
      playTone(1567.98, 2093, 0.15, 'sine', 0.07, 0.055);
      break;
    }
    case 'levelup': {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        playTone(f, f, 0.13, 'triangle', 0.11, idx * 0.065);
        playTone(f * 2, f * 2, 0.11, 'sine', 0.04, idx * 0.065 + 0.01);
      });
      break;
    }
    case 'tick': {
      const j = jitter(0.05);
      playTone(720 * j, 490 * j, 0.032, 'triangle', 0.06);
      break;
    }
    case 'error': {
      playTone(240, 155, 0.14, 'sawtooth', 0.075, 0);
      playTone(175, 105, 0.22, 'sawtooth', 0.075, 0.07);
      playNoise(0.08, 'lowpass', 620, 200, 0.06);
      break;
    }
    case 'win': {
      playTone(523.25, 523.25, 0.12, 'triangle', 0.12, 0);
      playTone(659.25, 659.25, 0.12, 'triangle', 0.12, 0.085);
      playTone(783.99, 783.99, 0.14, 'triangle', 0.12, 0.17);
      playTone(1046.5, 1046.5, 0.34, 'triangle', 0.14, 0.26);
      playTone(1567.98, 1567.98, 0.28, 'sine', 0.05, 0.28);
      break;
    }
  }
}

/** Play an ascending pentatonic combo chime scaled by streak count. */
export function playComboNote(streak: number, muted: boolean): void {
  const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  const idx = Math.min(scale.length - 1, Math.max(0, streak));
  const freq = scale[idx];
  if (muted) return;
  const audio = getAudio();
  if (!audio) return;
  const {ctx, out} = audio;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc2.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  osc2.frequency.setValueAtTime(freq * 2, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.13, now + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
  osc.connect(g);
  osc2.connect(g);
  g.connect(out);
  osc.start(now);
  osc2.start(now);
  osc.stop(now + 0.26);
  osc2.stop(now + 0.26);
}
