import {shuffleArray} from './classroomLogic';

/* ==========================================================================
   1. RANDOMIZER LOGIC (Numbers, Lists, Pairs)
   ========================================================================== */
export interface RandomNumberDrawOptions {
  min: number;
  max: number;
  count: number;
  allowDuplicates: boolean;
  exclude?: ReadonlyArray<number>;
}

export function drawRandomNumbers(
  opts: RandomNumberDrawOptions,
  rng: () => number = Math.random,
): number[] {
  const min = Math.ceil(Math.min(opts.min, opts.max));
  const max = Math.floor(Math.max(opts.min, opts.max));
  const excludeSet = new Set(opts.exclude ?? []);
  const requested = Math.max(1, Math.min(50, Math.floor(opts.count)));

  const available: number[] = [];
  for (let n = min; n <= max; n++) {
    if (!excludeSet.has(n)) {
      available.push(n);
    }
  }
  if (available.length === 0) return [];

  if (!opts.allowDuplicates) {
    return shuffleArray(available, rng).slice(0, Math.min(requested, available.length));
  }

  const picked: number[] = [];
  for (let i = 0; i < requested; i++) {
    picked.push(available[Math.floor(rng() * available.length)]);
  }
  return picked;
}

export function createRandomPairs(
  names: ReadonlyArray<string>,
  rng: () => number = Math.random,
): string[][] {
  const clean = names.map((n) => n.trim()).filter(Boolean);
  const shuffled = shuffleArray(clean, rng);
  const pairs: string[][] = [];
  for (let i = 0; i < shuffled.length; i += 2) {
    if (i + 1 < shuffled.length) {
      pairs.push([shuffled[i], shuffled[i + 1]]);
    } else if (pairs.length > 0) {
      // Append odd student to last group as trio so nobody is left alone
      pairs[pairs.length - 1].push(shuffled[i]);
    } else {
      pairs.push([shuffled[i]]);
    }
  }
  return pairs;
}

/* ==========================================================================
   2. FLASHCARD LOGIC
   ========================================================================== */
export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint?: string;
}

export function parseFlashcardLines(raw: string): FlashcardItem[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const items: FlashcardItem[] = [];
  lines.forEach((line, idx) => {
    const parts = line.includes('|')
      ? line.split('|')
      : line.includes('\t')
        ? line.split('\t')
        : line.split(' - ');
    const front = (parts[0] ?? '').trim();
    const back = (parts[1] ?? '').trim();
    const hint = (parts[2] ?? '').trim();
    if (front && back) {
      items.push({
        id: `fc-${idx + 1}-${front.slice(0, 12).toLowerCase().replace(/\s+/g, '-')}`,
        front,
        back,
        ...(hint ? {hint} : {}),
      });
    }
  });
  return items;
}

export function formatFlashcardLines(cards: ReadonlyArray<FlashcardItem>): string {
  return cards.map((c) => (c.hint ? `${c.front} | ${c.back} | ${c.hint}` : `${c.front} | ${c.back}`)).join('\n');
}

/* ==========================================================================
   3. WORD SEARCH LOGIC
   ========================================================================== */
export type WordSearchDifficulty = 'easy' | 'medium' | 'hard';

export interface WordSearchCellCoord {
  row: number;
  col: number;
}

export interface PlacedWord {
  word: string;
  displayWord: string;
  cells: WordSearchCellCoord[];
}

export interface WordSearchPuzzle {
  size: number;
  grid: string[][];
  placedWords: PlacedWord[];
  unplacedWords: string[];
}

const VIETNAMESE_UPPER_FALLBACK = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function normalizeWordForGrid(raw: string): string {
  return raw
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase();
}

export function parseWordSearchTerms(raw: string): Array<{display: string; normalized: string}> {
  const seen = new Set<string>();
  const result: Array<{display: string; normalized: string}> = [];
  for (const part of raw.split(/[\n,;]+/)) {
    const display = part.trim();
    const normalized = normalizeWordForGrid(display);
    if (normalized.length < 2 || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push({display, normalized});
  }
  return result;
}

function getDirections(difficulty: WordSearchDifficulty): Array<[number, number]> {
  const easy: Array<[number, number]> = [
    [0, 1], // right
    [1, 0], // down
  ];
  const medium: Array<[number, number]> = [
    ...easy,
    [1, 1], // down-right
    [-1, 1], // up-right
  ];
  const hard: Array<[number, number]> = [
    ...medium,
    [0, -1], // left
    [-1, 0], // up
    [-1, -1], // up-left
    [1, -1], // down-left
  ];
  if (difficulty === 'easy') return easy;
  if (difficulty === 'medium') return medium;
  return hard;
}

export function generateWordSearch(
  rawTerms: ReadonlyArray<{display: string; normalized: string}>,
  size: number,
  difficulty: WordSearchDifficulty = 'medium',
  rng: () => number = Math.random,
): WordSearchPuzzle {
  const safeSize = Math.max(6, Math.min(16, Math.round(size)));
  const grid: string[][] = Array.from({length: safeSize}, () => Array(safeSize).fill(''));
  const directions = getDirections(difficulty);
  const placedWords: PlacedWord[] = [];
  const unplacedWords: string[] = [];

  // Place longest words first for higher success rate
  const sorted = [...rawTerms]
    .filter((t) => t.normalized.length >= 2)
    .sort((a, b) => b.normalized.length - a.normalized.length);

  for (const term of sorted) {
    const word = term.normalized;
    if (word.length > safeSize) {
      unplacedWords.push(term.display);
      continue;
    }

    let placed = false;
    const maxAttempts = 120;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const [dr, dc] = directions[Math.floor(rng() * directions.length)];
      const startRow = Math.floor(rng() * safeSize);
      const startCol = Math.floor(rng() * safeSize);
      const endRow = startRow + dr * (word.length - 1);
      const endCol = startCol + dc * (word.length - 1);
      if (endRow < 0 || endRow >= safeSize || endCol < 0 || endCol >= safeSize) continue;

      let fits = true;
      const coords: WordSearchCellCoord[] = [];
      for (let i = 0; i < word.length; i++) {
        const r = startRow + dr * i;
        const c = startCol + dc * i;
        const existing = grid[r][c];
        if (existing !== '' && existing !== word[i]) {
          fits = false;
          break;
        }
        coords.push({row: r, col: c});
      }

      if (fits) {
        for (let i = 0; i < word.length; i++) {
          const {row, col} = coords[i];
          grid[row][col] = word[i];
        }
        placedWords.push({
          word,
          displayWord: term.display,
          cells: coords,
        });
        placed = true;
        break;
      }
    }

    if (!placed) {
      unplacedWords.push(term.display);
    }
  }

  for (let r = 0; r < safeSize; r++) {
    for (let c = 0; c < safeSize; c++) {
      if (grid[r][c] === '') {
        grid[r][c] =
          VIETNAMESE_UPPER_FALLBACK[Math.floor(rng() * VIETNAMESE_UPPER_FALLBACK.length)];
      }
    }
  }

  return {size: safeSize, grid, placedWords, unplacedWords};
}

export function getSelectionLineCells(
  start: WordSearchCellCoord,
  end: WordSearchCellCoord,
): WordSearchCellCoord[] | null {
  const dr = end.row - start.row;
  const dc = end.col - start.col;
  const absR = Math.abs(dr);
  const absC = Math.abs(dc);

  if (dr === 0 && dc === 0) return [{row: start.row, col: start.col}];
  if (dr !== 0 && dc !== 0 && absR !== absC) return null;

  const steps = Math.max(absR, absC);
  const stepR = dr === 0 ? 0 : dr / absR;
  const stepC = dc === 0 ? 0 : dc / absC;
  const cells: WordSearchCellCoord[] = [];
  for (let i = 0; i <= steps; i++) {
    cells.push({row: start.row + stepR * i, col: start.col + stepC * i});
  }
  return cells;
}

export function matchSelectedWord(
  puzzle: WordSearchPuzzle,
  cells: ReadonlyArray<WordSearchCellCoord>,
  alreadyFound: ReadonlySet<string>,
): PlacedWord | null {
  if (cells.length < 2) return null;
  const forward = cells.map((c) => puzzle.grid[c.row]?.[c.col] ?? '').join('');
  const backward = [...forward].reverse().join('');
  return (
    puzzle.placedWords.find(
      (pw) =>
        !alreadyFound.has(pw.word) &&
        (pw.word === forward || pw.word === backward),
    ) ?? null
  );
}

/* ==========================================================================
   4. MATCHING PAIRS LOGIC
   ========================================================================== */
export interface MatchingPairItem {
  id: string;
  left: string;
  right: string;
}

export function parseMatchingPairs(raw: string): MatchingPairItem[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: MatchingPairItem[] = [];
  lines.forEach((line, idx) => {
    const parts = line.includes('|')
      ? line.split('|')
      : line.includes('=')
        ? line.split('=')
        : line.split(' - ');
    const left = (parts[0] ?? '').trim();
    const right = (parts[1] ?? '').trim();
    if (left && right) {
      out.push({id: `mp-${idx + 1}`, left, right});
    }
  });
  return out;
}

export function formatMatchingPairs(pairs: ReadonlyArray<MatchingPairItem>): string {
  return pairs.map((p) => `${p.left} | ${p.right}`).join('\n');
}

/* ==========================================================================
   5. WORD & SENTENCE SCRAMBLE LOGIC
   ========================================================================== */
export type ScrambleMode = 'letters' | 'sentence';

export interface ScrambleItem {
  id: string;
  answer: string;
  hint?: string;
}

export function parseScrambleLines(raw: string): ScrambleItem[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: ScrambleItem[] = [];
  lines.forEach((line, idx) => {
    const parts = line.split('|');
    const answer = (parts[0] ?? '').trim();
    const hint = (parts[1] ?? '').trim();
    if (answer) {
      out.push({id: `sc-${idx + 1}`, answer, ...(hint ? {hint} : {})});
    }
  });
  return out;
}

export function formatScrambleLines(items: ReadonlyArray<ScrambleItem>): string {
  return items.map((item) => (item.hint ? `${item.answer} | ${item.hint}` : item.answer)).join('\n');
}

export function scrambleTokens(
  answer: string,
  mode: ScrambleMode,
  rng: () => number = Math.random,
): string[] {
  const rawTokens =
    mode === 'sentence'
      ? answer
          .trim()
          .split(/\s+/)
          .filter(Boolean)
      : Array.from(answer.replace(/\s+/g, '').toUpperCase());

  if (rawTokens.length <= 1) return rawTokens;

  let shuffled = shuffleArray(rawTokens, rng);
  // Ensure the scrambled result differs from the original order when possible
  const originalKey = rawTokens.join('|');
  for (let attempt = 0; attempt < 8 && shuffled.join('|') === originalKey; attempt++) {
    shuffled = shuffleArray(rawTokens, rng);
  }
  return shuffled;
}

export function checkScrambleAnswer(
  guessTokens: ReadonlyArray<string>,
  answer: string,
  mode: ScrambleMode,
): boolean {
  if (mode === 'sentence') {
    const expected = answer.trim().split(/\s+/).filter(Boolean).join(' ').toLowerCase();
    const actual = guessTokens.join(' ').trim().toLowerCase();
    return expected === actual;
  }
  const expected = answer.replace(/\s+/g, '').toUpperCase();
  const actual = guessTokens.join('').replace(/\s+/g, '').toUpperCase();
  return expected === actual;
}

/* ==========================================================================
   6. TIMER FORMATTING & CUSTOM DURATION / LONG RACE HELPERS
   ========================================================================== */
export function formatTimerSeconds(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function clampDurationSeconds(value: number, min = 3, max = 180): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value * 10) / 10));
}

export const RACE_MAX_DURATION_SEC = 900;
export const RACE_2D_START_X = 86;
export const RACE_2D_SPEED_PX_PER_SEC = 340;
export const RACE_3D_SPEED_UNITS_PER_SEC = 5.4;
export const RACE_BOOST_PADS_PER_SEC = 0.65;
export const RACE_EVENT_INTERVAL_SEC = 1.55;

/** Constant-speed 2D race distance (start to finish line) strictly proportional to duration. */
export function computeRaceTrackDistance(durationSec: number): number {
  const safeDur = clampDurationSeconds(durationSec, 5, RACE_MAX_DURATION_SEC);
  return Math.round(safeDur * RACE_2D_SPEED_PX_PER_SEC);
}

export function computeRaceTrackLength(durationSec: number, _viewportWidth = 760): number {
  return RACE_2D_START_X + computeRaceTrackDistance(durationSec);
}

/** Constant-speed 3D world track length strictly proportional to duration. */
export function computeRace3DWorldLength(durationSec: number): number {
  const safeDur = clampDurationSeconds(durationSec, 5, RACE_MAX_DURATION_SEC);
  return Math.round(safeDur * RACE_3D_SPEED_UNITS_PER_SEC * 10) / 10;
}

/** Number of boost pads scaled proportionally to duration so density stays constant. */
export function computeRaceBoostCount(durationSec: number): number {
  const safeDur = clampDurationSeconds(durationSec, 5, RACE_MAX_DURATION_SEC);
  return Math.max(3, Math.round(safeDur * RACE_BOOST_PADS_PER_SEC));
}

/** Expected number of timed random events at the constant per-second event cadence. */
export function computeExpectedRaceEvents(durationSec: number): number {
  const safeDur = clampDurationSeconds(durationSec, 5, RACE_MAX_DURATION_SEC);
  return Math.max(1, Math.floor(Math.max(0, safeDur - 1.4) / RACE_EVENT_INTERVAL_SEC));
}

export function computeRaceCameraX(
  leaderWorldX: number,
  trackLength: number,
  viewportWidth = 760,
): number {
  const maxCamera = Math.max(0, trackLength - viewportWidth + 110);
  const desired = leaderWorldX - viewportWidth * 0.6;
  return Math.max(0, Math.min(maxCamera, desired));
}

export const RACE_MAX_PER_HEAT = 10;

export interface RaceHeatPlan {
  needsHeats: boolean;
  heats: string[][];
  qualifiersPerHeat: number;
}

/** Split large rosters into balanced heats so every track stays legible. */
export function splitRosterIntoHeats(
  students: ReadonlyArray<string>,
  maxPerHeat: number = RACE_MAX_PER_HEAT,
  pickCount: number = 1,
): RaceHeatPlan {
  const clean = students.map((s) => s.trim()).filter(Boolean);
  const safeMax = Math.max(4, Math.floor(maxPerHeat));
  if (clean.length <= safeMax) {
    return {
      needsHeats: false,
      heats: [clean],
      qualifiersPerHeat: Math.min(clean.length, Math.max(1, pickCount)),
    };
  }
  const heatCount = Math.ceil(clean.length / safeMax);
  const heats: string[][] = Array.from({length: heatCount}, () => []);
  // Round-robin distribution produces evenly sized heats (e.g. 12 -> 6 & 6)
  clean.forEach((name, idx) => {
    heats[idx % heatCount].push(name);
  });
  const minFinalists = Math.max(pickCount + 1, Math.min(clean.length, 4));
  const targetFinalists = Math.min(safeMax, Math.max(minFinalists, 6));
  const qualifiersPerHeat = Math.max(
    1,
    Math.min(Math.floor(clean.length / heatCount) - 1, Math.ceil(targetFinalists / heatCount)),
  );
  return {
    needsHeats: true,
    heats,
    qualifiersPerHeat: Math.max(1, qualifiersPerHeat),
  };
}

/** Compute how many finishers must cross the line before showing the win modal. */
export function computeRequiredFinishers(activeCount: number, targetCount: number): number {
  const safeActive = Math.max(1, Math.floor(activeCount));
  const safeTarget = Math.max(1, Math.floor(targetCount));
  // Always wait for at least top-3 podium (or targetCount if larger), capped by active racers
  return Math.min(safeActive, Math.max(3, safeTarget));
}

/** Pick trailing racers to peel off and leave the track permanently. */
export function selectDropOffRacers(
  racers: ReadonlyArray<{name: string; progress: number; droppedOff?: boolean; finished?: boolean}>,
  keepMinimum: number,
  fraction: number = 0.25,
): string[] {
  const active = racers.filter((r) => !r.droppedOff && !r.finished);
  const maxDrop = active.length - Math.max(2, keepMinimum);
  if (maxDrop <= 0) return [];
  const count = Math.max(1, Math.min(maxDrop, Math.round(active.length * fraction)));
  const sortedAsc = [...active].sort((a, b) => a.progress - b.progress);
  return sortedAsc.slice(0, count).map((r) => r.name);
}

/** Compute the pack median progress of still-active racers. */
export function computePackMedianProgress(
  racers: ReadonlyArray<{progress: number; droppedOff?: boolean}>,
): number {
  const active = racers
    .filter((r) => !r.droppedOff)
    .map((r) => r.progress)
    .sort((a, b) => a - b);
  if (active.length === 0) return 0;
  const mid = Math.floor(active.length / 2);
  return active.length % 2 === 1 ? active[mid] : (active[mid - 1] + active[mid]) / 2;
}

/**
 * Soft rubber-band factor relative to the pack median so temporary boosts/events
 * never let one racer permanently escape the pack before the final sprint.
 */
export function computePackCohesionFactor(
  distFromMedian: number,
  leaderProg: number,
  maxLeadGap: number,
  maxLagGap: number,
): number {
  if (leaderProg >= 0.88) return 1;
  if (distFromMedian > maxLeadGap) {
    const ratio = (distFromMedian - maxLeadGap) / Math.max(1, maxLeadGap);
    return Math.max(0.32, 0.72 - ratio * 0.4);
  }
  if (distFromMedian > maxLeadGap * 0.45) {
    return 0.85;
  }
  if (distFromMedian < -maxLagGap) {
    const ratio = (-distFromMedian - maxLagGap) / Math.max(1, maxLagGap);
    return Math.min(1.95, 1.45 + ratio * 0.4);
  }
  if (distFromMedian < -maxLagGap * 0.45) {
    return 1.25;
  }
  return 1;
}

export type RaceEventKind =
  | 'surge'
  | 'boost'
  | 'stumble'
  | 'comeback'
  | 'whirlpool'
  | 'swap'
  | 'tailwind'
  | 'sleepy'
  | 'ufo'
  | 'cloud_carry'
  | 'tornado'
  | 'rainbow_portal'
  | 'meteor'
  | 'dropoff';

export interface RaceTwistEvent {
  kind: RaceEventKind;
  targetName: string;
  secondaryName?: string;
  label: string;
  banner: string;
  speedMultiplier: number;
  durationSec: number;
  /** Probability [0..1] that racer gets pulled back toward the pack once the temporary burst ends. */
  pullbackChance: number;
  /** Extra temporary slow multiplier applied during pullback. */
  pullbackMultiplier: number;
  affectsAll?: boolean;
  affectsLeaders?: boolean;
}

const SURGE_LABELS = ['Gió thuận!', 'Sóng đẩy!', 'Nhịp vàng!'];
const BOOST_LABELS = ['BOOST ⚡', 'Tăng áp!', 'Tên lửa!'];
const STUMBLE_LABELS = ['Tạm chậm!', 'Gió ngược!', 'Mắc rong!'];
const COMEBACK_LABELS = ['Lật kèo!', 'Bứt phá!', 'Đảo chiều!'];
const SLEEPY_LABELS = ['Ngủ gật!', 'Ngắm mây!', 'Mỏi cánh!'];

export function createRaceTwistEvent(
  racers: ReadonlyArray<{name: string; progress: number; droppedOff?: boolean; finished?: boolean}>,
  kind: RaceEventKind,
  rng: () => number = Math.random,
): RaceTwistEvent | null {
  const active = racers.filter((r) => !r.droppedOff && !r.finished);
  if (active.length < 2) return null;
  const sorted = [...active].sort((a, b) => b.progress - a.progress);

  if (kind === 'ufo') {
    const target = sorted[Math.floor(rng() * sorted.length)];
    const carryForward = rng() < 0.52;
    return {
      kind: 'ufo',
      targetName: target.name,
      label: 'Bị UFO hút! 🛸',
      banner: carryForward
        ? `UFO xuất hiện! Hút ${target.name} bay vút lên rồi thả về gần đàn!`
        : `UFO ghé thăm! ${target.name} bị chùm sáng hút lơ lửng giữa trời!`,
      speedMultiplier: carryForward ? 1.48 : 0.42,
      durationSec: 1.55,
      pullbackChance: 0.9,
      pullbackMultiplier: 0.48,
    };
  }

  if (kind === 'cloud_carry') {
    const pool = sorted.length >= 3 ? sorted.slice(1) : sorted;
    const target = pool[Math.floor(rng() * pool.length)];
    const ahead = rng() < 0.58;
    return {
      kind: 'cloud_carry',
      targetName: target.name,
      label: 'Mây cuỗm đi! ☁️',
      banner: ahead
        ? `Một đám mây cuỗm ${target.name} lướt vèo lên rồi hạ lại!`
        : `Gió lạ! Đám mây bồng bềnh nhấc ${target.name} đi lạc hướng!`,
      speedMultiplier: ahead ? 1.52 : 0.46,
      durationSec: 1.5,
      pullbackChance: 0.88,
      pullbackMultiplier: 0.5,
    };
  }

  if (kind === 'tornado') {
    return {
      kind: 'tornado',
      targetName: sorted[0].name,
      label: 'Lốc xoáy! 🌪️',
      banner: 'Lốc xoáy kỳ quái quét qua! Cả nhóm dẫn đầu quay mòng mòng!',
      speedMultiplier: 0.48,
      durationSec: 1.4,
      pullbackChance: 0,
      pullbackMultiplier: 1,
      affectsLeaders: true,
    };
  }

  if (kind === 'rainbow_portal') {
    const trailerPool = sorted.slice(Math.floor(sorted.length / 2));
    const target = trailerPool[Math.floor(rng() * trailerPool.length)] ?? sorted[sorted.length - 1];
    return {
      kind: 'rainbow_portal',
      targetName: target.name,
      label: 'Cầu vồng! 🌈',
      banner: `Cổng cầu vồng mở ra! ${target.name} cưỡi cầu vồng phóng tới!`,
      speedMultiplier: 1.62,
      durationSec: 1.2,
      pullbackChance: 0.9,
      pullbackMultiplier: 0.46,
    };
  }

  if (kind === 'meteor') {
    const leaderPool = sorted.slice(0, Math.min(2, sorted.length));
    const target = leaderPool[Math.floor(rng() * leaderPool.length)];
    return {
      kind: 'meteor',
      targetName: target.name,
      label: 'Mưa sao rơi! ☄️',
      banner: `Mưa sao băng rơi sát làn! ${target.name} phải né gấp!`,
      speedMultiplier: 0.34,
      durationSec: 1.75,
      pullbackChance: 0,
      pullbackMultiplier: 1,
    };
  }

  if (kind === 'stumble') {
    const leaderPool = sorted.slice(0, Math.min(2, sorted.length));
    const target = leaderPool[Math.floor(rng() * leaderPool.length)];
    const label = STUMBLE_LABELS[Math.floor(rng() * STUMBLE_LABELS.length)];
    return {
      kind,
      targetName: target.name,
      label,
      banner: `${target.name} ${label.toLowerCase()}`,
      speedMultiplier: 0.44,
      durationSec: 1.75,
      pullbackChance: 0,
      pullbackMultiplier: 1,
    };
  }

  if (kind === 'sleepy') {
    const pool = sorted.slice(0, Math.min(3, sorted.length));
    const target = pool[Math.floor(rng() * pool.length)];
    const label = SLEEPY_LABELS[Math.floor(rng() * SLEEPY_LABELS.length)];
    return {
      kind,
      targetName: target.name,
      label,
      banner: `${target.name} bỗng ${label.toLowerCase()} zZz`,
      speedMultiplier: 0.28,
      durationSec: 1.6,
      pullbackChance: 0,
      pullbackMultiplier: 1,
    };
  }

  if (kind === 'whirlpool') {
    return {
      kind,
      targetName: sorted[0].name,
      label: 'Xoáy cản!',
      banner: 'Cơn xoáy bất ngờ! Tốp dẫn đầu bị chao đảo!',
      speedMultiplier: 0.5,
      durationSec: 1.8,
      pullbackChance: 0,
      pullbackMultiplier: 1,
      affectsLeaders: true,
    };
  }

  if (kind === 'tailwind') {
    return {
      kind,
      targetName: sorted[0].name,
      label: 'Gió mùa!',
      banner: 'Gió thuận thổi qua! Cả đoàn cùng tăng tốc!',
      speedMultiplier: 1.32,
      durationSec: 1.3,
      pullbackChance: 0.65,
      pullbackMultiplier: 0.72,
      affectsAll: true,
    };
  }

  if (kind === 'swap' && sorted.length >= 2) {
    const idxA = Math.floor(rng() * Math.min(3, sorted.length));
    const backStart = Math.max(idxA + 1, Math.floor(sorted.length / 2));
    const backPool = sorted.slice(backStart);
    const b = backPool[Math.floor(rng() * backPool.length)] ?? sorted[sorted.length - 1];
    const a = sorted[idxA];
    return {
      kind,
      targetName: b.name,
      secondaryName: a.name,
      label: 'Đổi chỗ!',
      banner: `Cổng dịch chuyển! ${b.name} ↔ ${a.name} hoán đổi vị trí!`,
      speedMultiplier: 1,
      durationSec: 1.25,
      pullbackChance: 0.88,
      pullbackMultiplier: 0.52,
    };
  }

  if (kind === 'boost') {
    // Visual-heavy temporary boost — very high pullback chance returns racer right back to the pack!
    const target = sorted[Math.floor(rng() * sorted.length)];
    const label = BOOST_LABELS[Math.floor(rng() * BOOST_LABELS.length)];
    return {
      kind: 'boost',
      targetName: target.name,
      label,
      banner: `BOOST! ${target.name} bứt tốc thoáng qua!`,
      speedMultiplier: 1.58,
      durationSec: 1.05,
      pullbackChance: 0.92,
      pullbackMultiplier: 0.45,
    };
  }

  if (kind === 'comeback') {
    const trailerPool = sorted.slice(Math.floor(sorted.length / 2));
    const target = trailerPool[Math.floor(rng() * trailerPool.length)] ?? sorted[sorted.length - 1];
    const label = COMEBACK_LABELS[Math.floor(rng() * COMEBACK_LABELS.length)];
    return {
      kind,
      targetName: target.name,
      label,
      banner: `Lật ngược thế cờ! ${target.name} lao vút lên rồi hòa vào đàn!`,
      speedMultiplier: 1.6,
      durationSec: 1.15,
      pullbackChance: 0.9,
      pullbackMultiplier: 0.46,
    };
  }

  const midPool = sorted.slice(1);
  const target = midPool[Math.floor(rng() * midPool.length)] ?? sorted[0];
  const label = SURGE_LABELS[Math.floor(rng() * SURGE_LABELS.length)];
  return {
    kind: 'surge',
    targetName: target.name,
    label,
    banner: `${target.name} nhận ${label.toLowerCase()}`,
    speedMultiplier: 1.44,
    durationSec: 1.05,
    pullbackChance: 0.86,
    pullbackMultiplier: 0.52,
  };
}

export type BoostShape = 'lightning' | 'rocket' | 'star' | 'wave';

export interface BoostPadSpec {
  progress: number;
  lane: number;
  shape: BoostShape;
  used: boolean;
}

const BOOST_SHAPES: BoostShape[] = ['lightning', 'rocket', 'star', 'wave'];

/** Return temporary visual burst multiplier and duration for each distinct boost shape. */
export function getBoostShapeMeta(shape: BoostShape): {
  label: string;
  mult: number;
  durationSec: number;
  color: string;
} {
  switch (shape) {
    case 'rocket':
      return {label: 'Tên lửa 🚀', mult: 1.66, durationSec: 1.0, color: '#ea580c'};
    case 'star':
      return {label: 'Ngôi sao ⭐', mult: 1.5, durationSec: 1.15, color: '#d97706'};
    case 'wave':
      return {label: 'Lướt sóng 〰', mult: 1.44, durationSec: 1.1, color: '#0284c7'};
    case 'lightning':
    default:
      return {label: 'Tia chớp ⚡', mult: 1.56, durationSec: 1.02, color: '#eab308'};
  }
}

/** Generate varied visual boost pad coordinates along a normalized [0..1] race course. */
export function createBoostPads(
  laneCount: number,
  padCount: number = 9,
  rng: () => number = Math.random,
): BoostPadSpec[] {
  const safeLanes = Math.max(1, laneCount);
  const safeCount = Math.max(1, Math.round(padCount));
  const pads: BoostPadSpec[] = [];
  const spanStart = 0.08;
  const spanLen = 0.82; // 0.08 .. 0.90
  const step = spanLen / safeCount;
  for (let i = 0; i < safeCount; i++) {
    const jitter = (rng() - 0.5) * Math.min(0.035, step * 0.55);
    const progress = spanStart + (i + 0.5) * step + jitter;
    const shape = BOOST_SHAPES[(i + Math.floor(rng() * BOOST_SHAPES.length)) % BOOST_SHAPES.length];
    pads.push({
      progress: Math.max(0.06, Math.min(0.92, progress)),
      lane: Math.floor(rng() * safeLanes),
      shape,
      used: false,
    });
  }
  return pads;
}

export interface CardTableLayout {
  cols: number;
  rows: number;
  gapX: number;
  gapY: number;
  padX: number;
  padTop: number;
  padBottom: number;
  cardW: number;
  cardH: number;
  gridW: number;
  gridH: number;
  startX: number;
  stageH: number;
  deckX: number;
  deckY: number;
  maxShuffleSpreadX: number;
  maxShuffleLiftY: number;
}

/** Auto-compute the largest playing-card grid that fits ALL cards and animations inside the visible stage. */
export function computeCardTableLayout(
  count: number,
  stageW: number,
  availH: number = 480,
): CardTableLayout {
  const safeCount = Math.max(1, Math.floor(count));
  const safeW = Math.max(280, Math.floor(stageW));
  const safeAvailH = Math.max(280, Math.min(680, Math.floor(availH)));

  const compact = safeCount >= 24 || safeW < 520;
  const padX = safeW >= 640 ? (compact ? 12 : 18) : 10;
  const padTop = compact ? 50 : 54;
  const padBottom = compact ? 14 : 18;
  const gapX = safeCount >= 32 ? 6 : safeCount >= 18 ? 8 : safeW >= 620 ? 12 : 8;
  const gapY = safeCount >= 32 ? 6 : safeCount >= 18 ? 8 : safeW >= 620 ? 12 : 8;

  const usableW = Math.max(120, safeW - padX * 2);
  const usableH = Math.max(160, safeAvailH - padTop - padBottom);
  const aspect = 1.24;

  let bestCols = 1;
  let bestCardW = 0;
  const maxCols = Math.min(safeCount, Math.max(3, Math.floor(usableW / 40)));

  for (let cols = 1; cols <= maxCols; cols++) {
    const rows = Math.ceil(safeCount / cols);
    const maxWByCols = (usableW - gapX * (cols - 1)) / cols;
    const maxHByRows = (usableH - gapY * (rows - 1)) / rows;
    const candidateW = Math.min(132, maxWByCols, maxHByRows / aspect);
    if (candidateW > bestCardW) {
      bestCardW = candidateW;
      bestCols = cols;
    }
  }

  const cardW = Math.max(34, Math.floor(bestCardW));
  const cardH = Math.max(42, Math.floor(cardW * aspect));
  const cols = bestCols;
  const rows = Math.max(1, Math.ceil(safeCount / cols));
  const gridW = cols * cardW + (cols - 1) * gapX;
  const gridH = rows * cardH + (rows - 1) * gapY;
  const startX = Math.max(padX, (safeW - gridW) / 2);
  const stageH = Math.min(safeAvailH, Math.max(280, padTop + gridH + padBottom));
  const deckX = (safeW - cardW) / 2;
  const deckY = padTop + Math.max(0, (stageH - padTop - padBottom - cardH) / 2);

  const maxShuffleSpreadX = Math.max(10, Math.min(cardW * 1.35, (safeW - cardW) / 2 - padX));
  const maxShuffleLiftY = Math.max(6, Math.min(28, deckY - padTop - 4));

  return {
    cols,
    rows,
    gapX,
    gapY,
    padX,
    padTop,
    padBottom,
    cardW,
    cardH,
    gridW,
    gridH,
    startX,
    stageH,
    deckX,
    deckY,
    maxShuffleSpreadX,
    maxShuffleLiftY,
  };
}



