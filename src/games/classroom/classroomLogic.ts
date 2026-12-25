export const DEFAULT_CLASSROOM_STUDENTS: string[] = [
  'An',
  'Bình',
  'Châu',
  'Dũng',
  'Hà',
  'Huy',
  'Khánh',
  'Linh',
  'Minh',
  'Ngọc',
  'Phúc',
  'Trang',
];

export function parseRosterText(raw: string): string[] {
  const tokens = raw
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const name of tokens) {
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(name);
    }
  }
  return unique;
}

export function formatRosterText(names: ReadonlyArray<string>): string {
  return names.join('\n');
}

export type BingoGridSize = 3 | 4 | 5;

export interface BingoCell {
  index: number;
  label: string;
  isFree: boolean;
}

export function shuffleArray<T>(items: ReadonlyArray<T>, rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createBingoGrid(
  terms: ReadonlyArray<string>,
  size: BingoGridSize,
  freeCenter: boolean,
  rng: () => number = Math.random,
): BingoCell[] {
  const total = size * size;
  const centerIndex = size % 2 === 1 && freeCenter ? Math.floor(total / 2) : -1;
  const pool = terms.map((t) => t.trim()).filter(Boolean);
  const fallback = Array.from({length: 75}, (_, i) => String(i + 1));
  const source = pool.length > 0 ? pool : fallback;

  const picked: string[] = [];
  while (picked.length < total) {
    const batch = shuffleArray(source, rng);
    for (const item of batch) {
      if (picked.length >= total) break;
      picked.push(item);
    }
  }

  let cursor = 0;
  return Array.from({length: total}, (_, index) => {
    if (index === centerIndex) {
      return {index, label: 'FREE', isFree: true};
    }
    const label = picked[cursor++] ?? String(index + 1);
    return {index, label, isFree: false};
  });
}

export function checkBingoLines(marked: ReadonlyArray<boolean>, size: BingoGridSize): number[][] {
  if (marked.length !== size * size) return [];
  const lines: number[][] = [];

  for (let r = 0; r < size; r++) {
    const row: number[] = [];
    for (let c = 0; c < size; c++) {
      row.push(r * size + c);
    }
    if (row.every((idx) => marked[idx])) lines.push(row);
  }

  for (let c = 0; c < size; c++) {
    const col: number[] = [];
    for (let r = 0; r < size; r++) {
      col.push(r * size + c);
    }
    if (col.every((idx) => marked[idx])) lines.push(col);
  }

  const diag1: number[] = [];
  const diag2: number[] = [];
  for (let i = 0; i < size; i++) {
    diag1.push(i * size + i);
    diag2.push(i * size + (size - 1 - i));
  }
  if (diag1.every((idx) => marked[idx])) lines.push(diag1);
  if (diag2.every((idx) => marked[idx])) lines.push(diag2);

  return lines;
}

export function splitIntoTeams(
  names: ReadonlyArray<string>,
  teamCount: number,
  rng: () => number = Math.random,
): string[][] {
  const clean = names.map((n) => n.trim()).filter(Boolean);
  const count = Math.max(2, Math.min(8, Math.round(teamCount)));
  const teams: string[][] = Array.from({length: count}, () => []);
  const shuffled = shuffleArray(clean, rng);
  shuffled.forEach((name, idx) => {
    teams[idx % count].push(name);
  });
  return teams;
}

export function computeClickRate(clicks: number, durationSec: number): number {
  if (durationSec <= 0 || clicks <= 0) return 0;
  return Number((clicks / durationSec).toFixed(2));
}
