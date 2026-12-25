// Real recorded acoustic ASMR audio engine via Web Audio API.
// Loads compact CC0 / Pixabay-licensed foley & field-recording MP3 samples from
// /public/audio/asmr/ with round-robin variations, organic pitch/gain jitter,
// and seamless ambient loops. Falls back to subtle Web Audio synthesis only while
// a buffer is still decoding so the very first tap always responds instantaneously.

const AUDIO_BASE = `${(import.meta.env && import.meta.env.BASE_URL) || '/'}audio/asmr/`;

const SAMPLE_URLS = {
  // Real bubble wrap pops & plastic tactile button pops
  bubble1: 'bubble-1.mp3',
  bubble2: 'bubble-2.mp3',
  bubble3: 'bubble-3.mp3',
  popitA: 'popit-a.mp3',
  popitB: 'popit-b.mp3',
  // Dry soft puff/foam/marshmallow vs wet slime/jelly
  puff1: 'puff-1.mp3',
  puff2: 'puff-2.mp3',
  puff3: 'puff-3.mp3',
  squish1: 'squish-1.mp3',
  squish2: 'squish-2.mp3',
  squish3: 'squish-3.mp3',
  squishSoft: 'squish-soft.mp3',
  // Slicing, crushing & silky butter glide
  slice1: 'slice-1.mp3',
  slice2: 'slice-2.mp3',
  crush1: 'crush-1.mp3',
  crush2: 'crush-2.mp3',
  crush3: 'crush-3.mp3',
  butter: 'butter.mp3',
  // Real mechanical keyboard switches (Topre, NK Cream, Kailh Box White, Cherry MX Brown, Glorious Panda)
  keyThock: 'key-thock.mp3',
  keyThock2: 'key-thock-2.mp3',
  keyThockSpace: 'key-thock-space.mp3',
  keyCreamy: 'key-creamy.mp3',
  keyCreamy2: 'key-creamy-2.mp3',
  keyCreamySpace: 'key-creamy-space.mp3',
  keyBlue: 'key-blue.mp3',
  keyBlue2: 'key-blue-2.mp3',
  keyBrown: 'key-brown.mp3',
  keyBrown2: 'key-brown-2.mp3',
  keyPanda: 'key-panda.mp3',
  // Texture materials: wood, cork, stone, ceramic, glass, velvet, sand, pencil, zipper
  wood1: 'wood-1.mp3',
  wood2: 'wood-2.mp3',
  wood3: 'wood-3.mp3',
  cork1: 'cork-1.mp3',
  cork2: 'cork-2.mp3',
  stone1: 'stone-1.mp3',
  stone2: 'stone-2.mp3',
  stone3: 'stone-3.mp3',
  ceramic1: 'ceramic-1.mp3',
  ceramic2: 'ceramic-2.mp3',
  glass1: 'glass-1.mp3',
  glass2: 'glass-2.mp3',
  velvet1: 'velvet-1.mp3',
  velvet2: 'velvet-2.mp3',
  sand1: 'sand-1.mp3',
  pencil1: 'pencil-1.mp3',
  zipper1: 'zipper-1.mp3',
  // Water drips
  water1: 'water-1.mp3',
  water2: 'water-2.mp3',
  // Singing bowl, chimes & gong
  bowl: 'bowl.mp3',
  chime1: 'chime-1.mp3',
  chime2: 'chime-2.mp3',
  chime3: 'chime-3.mp3',
  revealRare: 'reveal-rare.mp3',
  // Blind box & paper/tape foley
  paperTear: 'paper-tear.mp3',
  paperRustle: 'paper-rustle.mp3',
  tapePeel: 'tape-peel.mp3',
  boxShake: 'box-shake.mp3',
  // Seamless field-recording ambient loops
  ambRain: 'amb-rain.mp3',
  ambFire: 'amb-fire.mp3',
  ambWaves: 'amb-waves.mp3',
  ambNight: 'amb-night.mp3',
  ambChimes: 'amb-chimes.mp3',
} as const;

type SampleKey = keyof typeof SAMPLE_URLS;

const ONESHOT_KEYS: SampleKey[] = [
  'bubble1',
  'bubble2',
  'bubble3',
  'popitA',
  'popitB',
  'puff1',
  'puff2',
  'puff3',
  'squish1',
  'squish2',
  'squish3',
  'squishSoft',
  'slice1',
  'slice2',
  'crush1',
  'crush2',
  'crush3',
  'butter',
  'keyThock',
  'keyThock2',
  'keyThockSpace',
  'keyCreamy',
  'keyCreamy2',
  'keyCreamySpace',
  'keyBlue',
  'keyBlue2',
  'keyBrown',
  'keyBrown2',
  'keyPanda',
  'wood1',
  'wood2',
  'wood3',
  'cork1',
  'cork2',
  'stone1',
  'stone2',
  'stone3',
  'ceramic1',
  'ceramic2',
  'glass1',
  'glass2',
  'velvet1',
  'velvet2',
  'sand1',
  'pencil1',
  'zipper1',
  'water1',
  'water2',
  'bowl',
  'chime1',
  'chime2',
  'chime3',
  'revealRare',
  'paperTear',
  'paperRustle',
  'tapePeel',
  'boxShake',
];

let sharedCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let pinkBuffer: AudioBuffer | null = null;
let preloadStarted = false;

const decodedBuffers = new Map<SampleKey, AudioBuffer>();
const pendingLoads = new Map<SampleKey, Promise<AudioBuffer | null>>();
const lastPickIndex = new Map<string, number>();

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!Ctor) return null;
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  if (!preloadStarted) {
    preloadStarted = true;
    // Eagerly decode all short real foley clips in the background (~180KB total)
    for (const key of ONESHOT_KEYS) {
      void loadSample(sharedCtx, key);
    }
  }
  return sharedCtx;
}

function loadSample(ctx: AudioContext, key: SampleKey): Promise<AudioBuffer | null> {
  const cached = decodedBuffers.get(key);
  if (cached) return Promise.resolve(cached);

  const existing = pendingLoads.get(key);
  if (existing) return existing;

  const promise = fetch(`${AUDIO_BASE}${SAMPLE_URLS[key]}`)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then((arr) => ctx.decodeAudioData(arr))
    .then((buf) => {
      decodedBuffers.set(key, buf);
      pendingLoads.delete(key);
      return buf;
    })
    .catch(() => {
      pendingLoads.delete(key);
      return null;
    });

  pendingLoads.set(key, promise);
  return promise;
}

/** Optional warm-up trigger called on first user interaction. */
export function preloadAsmrAudio(): void {
  getCtx();
}

function pickVariant(groupKey: string, keys: SampleKey[]): SampleKey {
  if (keys.length === 1) return keys[0];
  const prev = lastPickIndex.get(groupKey) ?? -1;
  let idx = Math.floor(Math.random() * keys.length);
  if (idx === prev) {
    idx = (idx + 1 + Math.floor(Math.random() * (keys.length - 1))) % keys.length;
  }
  lastPickIndex.set(groupKey, idx);
  return keys[idx];
}

function playSample(
  ctx: AudioContext,
  keys: SampleKey[],
  groupKey: string,
  options: {
    gain?: number;
    rate?: number;
    rateJitter?: number;
    gainJitter?: number;
    delay?: number;
    offset?: number;
    duration?: number;
    lowpass?: number;
    highpass?: number;
  } = {},
): boolean {
  const ready = keys.filter((k) => decodedBuffers.has(k));
  if (ready.length === 0) {
    for (const k of keys) void loadSample(ctx, k);
    return false;
  }

  const chosen = pickVariant(groupKey, ready);
  const buffer = decodedBuffers.get(chosen);
  if (!buffer) return false;

  const {
    gain = 0.7,
    rate = 1,
    rateJitter = 0.06,
    gainJitter = 0.08,
    delay = 0,
    offset = 0,
    duration,
    lowpass,
    highpass,
  } = options;

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const jitterMul = 1 + (Math.random() * 2 - 1) * rateJitter;
  src.playbackRate.value = Math.max(0.35, Math.min(2.4, rate * jitterMul));

  const g = ctx.createGain();
  const volMul = 1 + (Math.random() * 2 - 1) * gainJitter;
  const now = ctx.currentTime + delay;
  g.gain.setValueAtTime(Math.max(0.001, gain * volMul), now);

  let tail: AudioNode = src;
  if (highpass) {
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(highpass, now);
    tail.connect(hp);
    tail = hp;
  }
  if (lowpass) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(lowpass, now);
    tail.connect(lp);
    tail = lp;
  }
  tail.connect(g);
  g.connect(ctx.destination);

  if (duration !== undefined) {
    src.start(now, offset, Math.min(duration, Math.max(0.02, buffer.duration - offset)));
  } else {
    src.start(now, offset);
  }
  return true;
}

// --- Lightweight synth fallback used only before real samples finish decoding ---

function getWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  noiseBuffer = buf;
  return buf;
}

function getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (pinkBuffer && pinkBuffer.sampleRate === ctx.sampleRate) return pinkBuffer;
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
    b6 = white * 0.115926;
  }
  pinkBuffer = buf;
  return buf;
}

function playNoiseBurst(
  ctx: AudioContext,
  options: {
    delay?: number;
    duration: number;
    filterType: BiquadFilterType;
    freqStart: number;
    freqEnd?: number;
    q?: number;
    gainPeak: number;
    attack?: number;
  },
) {
  const {
    delay = 0,
    duration,
    filterType,
    freqStart,
    freqEnd,
    q = 1.2,
    gainPeak,
    attack = 0.002,
  } = options;
  const now = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = getWhiteNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.setValueAtTime(q, now);
  filter.frequency.setValueAtTime(freqStart, now);
  if (freqEnd && freqEnd !== freqStart) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now, Math.random() * 1.4, duration + 0.03);
}

/** Real recorded bubble pop with subtle pitch randomization. */
export function playBubblePop(muted: boolean, isBig = false): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  if (
    playSample(ctx, ['bubble1', 'bubble2', 'bubble3'], 'bubble', {
      gain: isBig ? 0.68 : 0.56,
      rate: isBig ? 0.78 : 1.05,
      rateJitter: 0.14,
      gainJitter: 0.1,
    })
  ) {
    return;
  }

  // Brief synth fallback while sample loads
  const now = ctx.currentTime;
  const pitchJitter = 0.88 + Math.random() * 0.28;
  const baseFreq = (isBig ? 240 : 410) * pitchJitter;
  playNoiseBurst(ctx, {
    duration: isBig ? 0.045 : 0.028,
    filterType: 'bandpass',
    freqStart: (isBig ? 1400 : 2300) * pitchJitter,
    freqEnd: 700,
    q: 2.2,
    gainPeak: isBig ? 0.2 : 0.14,
    attack: 0.001,
  });
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(baseFreq * 1.6, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(60, baseFreq * 0.34), now + 0.06);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.09);
}

export type SwitchProfile = 'thock' | 'creamy' | 'blue' | 'brown';

/** Real recorded mechanical keyboard switches (Topre PBT, NovelKeys Cream, Kailh Box White, Cherry MX Brown). */
export function playKeySwitch(muted: boolean, profile: SwitchProfile, isSpace = false): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const keyMap: Record<SwitchProfile, {keys: SampleKey[]; gain: number; lp?: number; rate: number}> = {
    thock: {
      keys: isSpace ? ['keyThockSpace'] : ['keyThock', 'keyThock2'],
      gain: 0.78,
      rate: 1.0,
    },
    creamy: {
      keys: isSpace ? ['keyCreamySpace'] : ['keyCreamy', 'keyCreamy2', 'keyPanda'],
      gain: 0.76,
      rate: 1.0,
    },
    blue: {
      keys: ['keyBlue', 'keyBlue2'],
      gain: 0.62,
      rate: isSpace ? 0.88 : 1.0,
    },
    brown: {
      keys: ['keyBrown', 'keyBrown2'],
      gain: 0.72,
      rate: isSpace ? 0.88 : 1.0,
    },
  };
  const cfg = keyMap[profile];
  if (
    playSample(ctx, cfg.keys, `key-${profile}-${isSpace ? 'sp' : 'k'}`, {
      gain: cfg.gain,
      rate: cfg.rate,
      rateJitter: 0.04,
      gainJitter: 0.06,
      lowpass: cfg.lp,
    })
  ) {
    return;
  }

  // Fallback while decoding
  playNoiseBurst(ctx, {
    duration: 0.032,
    filterType: profile === 'thock' ? 'lowpass' : 'bandpass',
    freqStart: profile === 'blue' ? 2800 : profile === 'thock' ? 620 : 1200,
    q: 1.5,
    gainPeak: 0.16,
  });
}

/** Real crisp knife/blade soap-cube slicing sound. */
export function playSoapSlice(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  if (
    playSample(ctx, ['slice1', 'slice2'], 'slice', {
      gain: 0.42,
      rate: 1.02,
      rateJitter: 0.14,
      gainJitter: 0.12,
    })
  ) {
    return;
  }

  playNoiseBurst(ctx, {
    duration: 0.055,
    filterType: 'bandpass',
    freqStart: 2800,
    freqEnd: 1500,
    q: 1.8,
    gainPeak: 0.11,
  });
}

/** Real wooden knock / woodblock (mõ gỗ) sample with melodic pitch multiplier. */
export function playWoodblock(muted: boolean, pitchMul = 1): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  if (
    playSample(ctx, ['wood1', 'wood2', 'wood3'], 'wood', {
      gain: 0.72,
      rate: pitchMul,
      rateJitter: 0.04,
      gainJitter: 0.07,
    })
  ) {
    return;
  }

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520 * pitchMul, now);
  osc.frequency.exponentialRampToValueAtTime(380 * pitchMul, now + 0.05);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.2, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

/** Real resonant Tibetan singing bowl recording, pitch-shifted to baseFreq. */
export function playSingingBowl(muted: boolean, baseFreq = 256): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const rate = Math.max(0.6, Math.min(1.65, baseFreq / 256));
  if (
    playSample(ctx, ['bowl'], 'bowl', {
      gain: 0.62,
      rate,
      rateJitter: 0.015,
      gainJitter: 0.04,
    })
  ) {
    return;
  }

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(baseFreq, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.12, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 3.3);
}

/** Real river stone / pebble tap recording. */
export function playStoneTap(muted: boolean, sizeFactor = 1): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const rate = 1 / Math.max(0.68, Math.min(1.5, sizeFactor));
  if (
    playSample(ctx, ['stone1', 'stone2', 'stone3'], 'stone', {
      gain: 0.68,
      rate,
      rateJitter: 0.08,
      gainJitter: 0.1,
    })
  ) {
    return;
  }

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1280 * rate, now);
  osc.frequency.exponentialRampToValueAtTime(760 * rate, now + 0.036);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.14, now + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.05);
}

/** Real recorded water drop plink for rain window & droplets. */
export function playWaterDrop(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  if (
    playSample(ctx, ['water1', 'water2'], 'water', {
      gain: 0.44,
      rate: 1.0,
      rateJitter: 0.18,
      gainJitter: 0.12,
    })
  ) {
    return;
  }

  const now = ctx.currentTime;
  const f = 580 + Math.random() * 440;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(f * 0.72, now);
  osc.frequency.exponentialRampToValueAtTime(f * 1.35, now + 0.06);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.07, now + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

/** Real glass/bell acoustic wind chime note pitched gently along pentatonic ratios. */
export function playWindChime(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const pentatonicRatios = [0.75, 0.84, 1.0, 1.12, 1.26, 1.5];
  const rate = pentatonicRatios[Math.floor(Math.random() * pentatonicRatios.length)];
  if (
    playSample(ctx, ['chime1', 'chime2', 'chime3'], 'chime', {
      gain: 0.24,
      rate,
      rateJitter: 0.03,
      gainJitter: 0.15,
    })
  ) {
    return;
  }

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(659.25 * rate, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.045, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 1.9);
}

/** Real recorded cork/silicone pop sound for Pop It dimples (side A crisp, side B deeper). */
export function playPopIt(muted: boolean, sideB = false): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  if (
    playSample(ctx, sideB ? ['popitB'] : ['popitA'], `popit-${sideB ? 'b' : 'a'}`, {
      gain: 0.68,
      rate: sideB ? 0.9 : 1.05,
      rateJitter: 0.1,
      gainJitter: 0.08,
    })
  ) {
    return;
  }

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(sideB ? 290 : 470, now);
  osc.frequency.exponentialRampToValueAtTime(sideB ? 115 : 170, now + 0.065);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.085);
}

export type SquishMode = boolean | 'puff' | 'slime' | 'sponge';

/** Real dry soft puff/sponge/marshmallow squeeze vs wet slime/jelly squelch. */
export function playSquish(muted: boolean, bouncy: SquishMode = false): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const isSlime = bouncy === 'slime';
  const keys: SampleKey[] = isSlime
    ? ['squish1', 'squish2', 'squish3']
    : ['puff1', 'puff2', 'puff3'];
  if (
    playSample(ctx, keys, isSlime ? 'squish-slime' : 'squish-puff', {
      gain: isSlime ? 0.52 : 0.62,
      rate: isSlime ? 0.94 : bouncy === true ? 1.08 : 0.95,
      rateJitter: 0.12,
      gainJitter: 0.09,
      lowpass: isSlime ? 4200 : 2600,
    })
  ) {
    return;
  }

  playNoiseBurst(ctx, {
    duration: isSlime ? 0.13 : 0.08,
    filterType: 'bandpass',
    freqStart: isSlime ? 340 : 520,
    freqEnd: isSlime ? 620 : 980,
    q: 1.9,
    gainPeak: 0.07,
    attack: 0.02,
  });
}

/** Real ceramic cup / porcelain tap recording. */
export function playCeramicTap(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  playSample(ctx, ['ceramic1', 'ceramic2'], 'ceramic', {
    gain: 0.68,
    rate: 1.0,
    rateJitter: 0.08,
    gainJitter: 0.08,
  });
}

/** Real glass ding & window glass knock recording. */
export function playGlassTap(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  playSample(ctx, ['glass1', 'glass2'], 'glass', {
    gain: 0.52,
    rate: 1.0,
    rateJitter: 0.07,
    gainJitter: 0.08,
  });
}

/** Real hollow soft cork / light wood tap recording. */
export function playCorkTap(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  playSample(ctx, ['cork1', 'cork2'], 'cork', {
    gain: 0.72,
    rate: 1.05,
    rateJitter: 0.09,
    gainJitter: 0.08,
  });
}

/** Real soft fabric / velvet brush rustle recording. */
export function playVelvetBrush(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  playSample(ctx, ['velvet1', 'velvet2'], 'velvet', {
    gain: 0.42,
    rate: 0.96,
    rateJitter: 0.1,
    gainJitter: 0.12,
  });
}

/** Real crisp sand/gravel rake recording. */
export function playSandRake(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  playSample(ctx, ['sand1'], 'sand', {
    gain: 0.46,
    rate: 0.98,
    rateJitter: 0.14,
    gainJitter: 0.12,
  });
}

/** Real crisp crushing sound (paper/plastic/ice crunch) for Soft Crush blocks. */
export function playCrush(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  playSample(ctx, ['crush1', 'crush2', 'crush3'], 'crush', {
    gain: 0.52,
    rate: 1.0,
    rateJitter: 0.12,
    gainJitter: 0.1,
  });
}

/** Real adhesive tape peel recording. */
export function playTapePeel(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  playSample(ctx, ['tapePeel'], 'tape', {
    gain: 0.56,
    rate: 1.0,
    rateJitter: 0.08,
  });
}

/** Real pencil writing on paper recording. */
export function playPencilStroke(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  playSample(ctx, ['pencil1'], 'pencil', {
    gain: 0.48,
    rate: 1.0,
    rateJitter: 0.1,
  });
}

/** Real fabric zipper pull recording. */
export function playZipper(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  playSample(ctx, ['zipper1'], 'zipper', {
    gain: 0.52,
    rate: 1.0,
    rateJitter: 0.08,
  });
}

/** Real smooth silky glide sound warmed with low-pass filter for butter. */
export function playButterSlice(muted: boolean, warm = false): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  if (
    playSample(ctx, ['butter'], 'butter', {
      gain: warm ? 0.34 : 0.44,
      rate: warm ? 0.8 : 1.04,
      rateJitter: 0.09,
      gainJitter: 0.1,
      lowpass: warm ? 2000 : 3200,
    })
  ) {
    return;
  }

  playNoiseBurst(ctx, {
    duration: warm ? 0.13 : 0.075,
    filterType: 'lowpass',
    freqStart: warm ? 1200 : 1850,
    freqEnd: warm ? 420 : 680,
    q: 1.0,
    gainPeak: 0.08,
    attack: 0.008,
  });
}

/** Real recorded paper tear + adhesive tape peel when opening a blind box. */
export function playBoxTear(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const didTear = playSample(ctx, ['paperTear'], 'tear', {
    gain: 0.62,
    rate: 1.0,
    rateJitter: 0.08,
  });
  playSample(ctx, ['tapePeel', 'paperRustle'], 'rustle', {
    gain: 0.42,
    delay: 0.09,
    rateJitter: 0.08,
  });
  if (didTear) return;

  playNoiseBurst(ctx, {
    duration: 0.14,
    filterType: 'bandpass',
    freqStart: 2400,
    freqEnd: 4600,
    q: 1.4,
    gainPeak: 0.11,
  });
}

/** Real recorded rattle/dice shake sound when shaking a sealed blind box. */
export function playBoxShake(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  if (
    playSample(ctx, ['boxShake'], 'shake', {
      gain: 0.68,
      rate: 1.0,
      rateJitter: 0.1,
      duration: 0.52,
    })
  ) {
    return;
  }

  const now = ctx.currentTime;
  for (let i = 0; i < 2; i++) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const d = i * 0.065;
    osc.frequency.setValueAtTime(240 + Math.random() * 90, now + d);
    osc.frequency.exponentialRampToValueAtTime(110, now + d + 0.045);
    g.gain.setValueAtTime(0.0001, now + d);
    g.gain.linearRampToValueAtTime(0.11, now + d + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + d + 0.05);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + d);
    osc.stop(now + d + 0.06);
  }
}

/** Real bell & gong acoustic reveal chime scaled by Blind Box rarity tier. */
export function playReveal(
  muted: boolean,
  rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'secret',
): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  if (decodedBuffers.has('chime2')) {
    const arpeggios: Record<typeof rarity, number[]> = {
      common: [1.0, 1.25],
      rare: [1.0, 1.25, 1.5],
      epic: [1.0, 1.2, 1.5, 1.8],
      legendary: [0.9, 1.12, 1.35, 1.6, 2.0],
      secret: [0.75, 1.0, 1.25, 1.5, 1.87, 2.25],
    };
    arpeggios[rarity].forEach((rate, i) => {
      playSample(ctx, ['chime2'], `rev-${rarity}`, {
        gain: 0.34,
        rate,
        rateJitter: 0.01,
        delay: i * 0.075,
      });
    });
    if (rarity === 'epic' || rarity === 'legendary' || rarity === 'secret') {
      playSample(ctx, ['revealRare'], 'rev-gong', {
        gain: rarity === 'secret' ? 0.55 : 0.38,
        rate: rarity === 'secret' ? 0.92 : 1.05,
        rateJitter: 0.02,
      });
    }
    return;
  }

  // Fallback while decoding
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(523.25, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.1, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.5);
}

export interface AmbientLevels {
  rain: number; // 0..1
  fire: number; // 0..1
  waves: number; // 0..1
  chimes: number; // 0..1
  night: number; // 0..1
}

export interface AmbientController {
  update: (levels: AmbientLevels, muted: boolean) => void;
  dispose: () => void;
}

type AmbientChannel = keyof AmbientLevels;

const AMBIENT_SAMPLE_MAP: Record<AmbientChannel, SampleKey> = {
  rain: 'ambRain',
  fire: 'ambFire',
  waves: 'ambWaves',
  chimes: 'ambChimes',
  night: 'ambNight',
};

/** Persistent multi-channel ambient soundscape mixer using real crossfaded field recordings. */
export function createAmbientController(): AmbientController {
  let master: GainNode | null = null;
  let fallbackRainGain: GainNode | null = null;
  let fallbackSources: AudioScheduledSourceNode[] = [];
  const channelGains: Partial<Record<AmbientChannel, GainNode>> = {};
  const channelSources: Partial<Record<AmbientChannel, AudioBufferSourceNode>> = {};
  const channelLoading = new Set<AmbientChannel>();

  let currentLevels: AmbientLevels = {rain: 0, fire: 0, waves: 0, chimes: 0, night: 0};
  let isMuted = false;
  let disposed = false;

  const scaleFor = (ch: AmbientChannel, level: number): number => {
    switch (ch) {
      case 'rain':
        return level * 0.72;
      case 'fire':
        return level * 0.65;
      case 'waves':
        return level * 0.7;
      case 'chimes':
        return level * 0.52;
      case 'night':
        return level * 0.55;
    }
  };

  const ensureMaster = (ctx: AudioContext): GainNode => {
    if (master) return master;
    master = ctx.createGain();
    master.gain.value = isMuted ? 0 : 1;
    master.connect(ctx.destination);
    return master;
  };

  const ensureFallbackBed = (ctx: AudioContext, m: GainNode) => {
    if (fallbackRainGain || channelSources.rain) return;
    const src = ctx.createBufferSource();
    src.buffer = getPinkNoiseBuffer(ctx);
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(bp);
    bp.connect(g);
    g.connect(m);
    src.start();
    fallbackRainGain = g;
    fallbackSources.push(src);
  };

  const ensureChannelLoaded = (ctx: AudioContext, ch: AmbientChannel) => {
    if (channelSources[ch] || channelLoading.has(ch) || disposed) return;
    channelLoading.add(ch);
    const key = AMBIENT_SAMPLE_MAP[ch];
    void loadSample(ctx, key).then((buf) => {
      channelLoading.delete(ch);
      if (!buf || disposed || channelSources[ch]) return;
      const m = ensureMaster(ctx);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(g);
      g.connect(m);
      src.start();
      channelSources[ch] = src;
      channelGains[ch] = g;
      const now = ctx.currentTime;
      g.gain.setTargetAtTime(scaleFor(ch, currentLevels[ch]), now, 0.25);

      // Fade out temporary rain synth bed once real rain recording is running
      if (ch === 'rain' && fallbackRainGain) {
        fallbackRainGain.gain.setTargetAtTime(0, now, 0.2);
      }
    });
  };

  return {
    update(levels, muted) {
      currentLevels = levels;
      isMuted = muted;
      const channels: AmbientChannel[] = ['rain', 'fire', 'waves', 'chimes', 'night'];
      const anyOn = channels.some((ch) => levels[ch] > 0.01);
      if (!anyOn && !master) return;

      const ctx = getCtx();
      if (!ctx) return;
      const m = ensureMaster(ctx);
      const now = ctx.currentTime;
      m.gain.setTargetAtTime(muted ? 0 : 1, now, 0.08);

      for (const ch of channels) {
        if (levels[ch] > 0.01 && !channelSources[ch]) {
          ensureChannelLoaded(ctx, ch);
        }
        const cg = channelGains[ch];
        if (cg) {
          cg.gain.setTargetAtTime(scaleFor(ch, levels[ch]), now, 0.14);
        }
      }

      if (levels.rain > 0.01 && !channelSources.rain) {
        ensureFallbackBed(ctx, m);
        fallbackRainGain?.gain.setTargetAtTime(levels.rain * 0.28, now, 0.12);
      } else if (fallbackRainGain) {
        fallbackRainGain.gain.setTargetAtTime(0, now, 0.15);
      }
    },
    dispose() {
      disposed = true;
      for (const src of Object.values(channelSources)) {
        try {
          src?.stop();
        } catch {
          // already stopped
        }
      }
      for (const s of fallbackSources) {
        try {
          s.stop();
        } catch {
          // already stopped
        }
      }
      fallbackSources = [];
      fallbackRainGain = null;
      if (master) {
        try {
          master.disconnect();
        } catch {
          // ignore
        }
        master = null;
      }
    },
  };
}
