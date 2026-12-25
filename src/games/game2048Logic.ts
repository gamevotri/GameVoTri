// Pure decoupled logic for 2048 so rules, merges, spawns, and win/loss checks
// can be unit-tested independently from React rendering.

export type Board2048 = number[][];
export type Dir2048 = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface MoveResult2048 {
  board: Board2048;
  gained: number;
  moved: boolean;
  mergedCells: Array<{r: number; c: number; value: number}>;
  maxMergeValue: number;
}

export function emptyBoard2048(): Board2048 {
  return Array.from({length: 4}, () => [0, 0, 0, 0]);
}

export function cloneBoard2048(board: Board2048): Board2048 {
  return board.map((r) => [...r]);
}

export function maxTileValue(board: Board2048): number {
  let max = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (board[r][c] > max) max = board[r][c];
    }
  }
  return max;
}

export function addRandomTile2048(
  board: Board2048,
  rng: () => number = Math.random,
): {board: Board2048; spawned: {r: number; c: number; value: number} | null} {
  const copy = cloneBoard2048(board);
  const empty: Array<[number, number]> = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (copy[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return {board: copy, spawned: null};
  const [rr, cc] = empty[Math.floor(rng() * empty.length)];
  const value = rng() < 0.9 ? 2 : 4;
  copy[rr][cc] = value;
  return {board: copy, spawned: {r: rr, c: cc, value}};
}

export function slideRowLeft2048(row: number[]): {
  row: number[];
  gained: number;
  moved: boolean;
  mergedCols: Array<{c: number; value: number}>;
} {
  const nonZero = row.filter((v) => v !== 0);
  const merged: number[] = [];
  const mergedCols: Array<{c: number; value: number}> = [];
  let gained = 0;

  for (let i = 0; i < nonZero.length; i++) {
    if (nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      mergedCols.push({c: merged.length, value: val});
      merged.push(val);
      gained += val;
      i++;
    } else {
      merged.push(nonZero[i]);
    }
  }

  while (merged.length < 4) merged.push(0);
  const moved = merged.some((v, idx) => v !== row[idx]);
  return {row: merged, gained, moved, mergedCols};
}

function rotateCW(b: Board2048): Board2048 {
  return Array.from({length: 4}, (_, r) => Array.from({length: 4}, (_, c) => b[3 - c][r]));
}

function mapCoordsBack(r: number, c: number, rotationsBack: number): {r: number; c: number} {
  let nr = r;
  let nc = c;
  for (let i = 0; i < rotationsBack; i++) {
    const tmpR = nc;
    const tmpC = 3 - nr;
    nr = tmpR;
    nc = tmpC;
  }
  return {r: nr, c: nc};
}

export function moveBoard2048(board: Board2048, dir: Dir2048): MoveResult2048 {
  let working = cloneBoard2048(board);
  const rotations = dir === 'LEFT' ? 0 : dir === 'DOWN' ? 1 : dir === 'RIGHT' ? 2 : 3;
  for (let i = 0; i < rotations; i++) working = rotateCW(working);

  let gained = 0;
  let moved = false;
  let maxMergeValue = 0;
  const rawMerges: Array<{r: number; c: number; value: number}> = [];

  working = working.map((row, rIdx) => {
    const res = slideRowLeft2048(row);
    gained += res.gained;
    if (res.moved) moved = true;
    for (const mc of res.mergedCols) {
      rawMerges.push({r: rIdx, c: mc.c, value: mc.value});
      if (mc.value > maxMergeValue) maxMergeValue = mc.value;
    }
    return res.row;
  });

  const back = (4 - rotations) % 4;
  for (let i = 0; i < back; i++) working = rotateCW(working);

  const mergedCells = rawMerges.map((m) => {
    const mapped = mapCoordsBack(m.r, m.c, back);
    return {r: mapped.r, c: mapped.c, value: m.value};
  });

  return {board: working, gained, moved, mergedCells, maxMergeValue};
}

export function hasMoves2048(board: Board2048): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const val = board[r][c];
      if (val === 0) return true;
      if (r < 3 && board[r + 1][c] === val) return true;
      if (c < 3 && board[r][c + 1] === val) return true;
    }
  }
  return false;
}
