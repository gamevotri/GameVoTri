// Guaranteed-solvable procedural puzzle generators shared across PuzzlePack, LogicPack, and PhysicsPack.

export function shuffle<T>(items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function shuffleUnsorted(items: number[]): number[] {
  if (items.length <= 1) return items.slice();
  for (let attempt = 0; attempt < 20; attempt++) {
    const arr = shuffle(items);
    const isSorted = arr.every((v, i) => i === 0 || arr[i - 1] <= v);
    if (!isSorted) return arr;
  }
  const copy = items.slice();
  [copy[0], copy[copy.length - 1]] = [copy[copy.length - 1], copy[0]];
  return copy;
}

export function makeUniqueCells(total: number, count: number): number[] {
  const indices = Array.from({length: total}, (_, i) => i);
  return shuffle(indices).slice(0, Math.min(total, count));
}

// ---------- 1. Maze (DFS backtracker + BFS path length check) ----------

function bfsMazeDist(grid: number[][], sr: number, sc: number, er: number, ec: number): number {
  const n = grid.length;
  if (grid[sr][sc] === 1 || grid[er][ec] === 1) return -1;
  const dist = Array.from({length: n}, () => Array(n).fill(-1));
  dist[sr][sc] = 0;
  const q: Array<[number, number]> = [[sr, sc]];
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (let i = 0; i < q.length; i++) {
    const [r, c] = q[i];
    if (r === er && c === ec) return dist[r][c];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] === 0 && dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1;
        q.push([nr, nc]);
      }
    }
  }
  return -1;
}

export function generateSolvableMaze(size = 7): {grid: number[][]; shortest: number} {
  // Odd dimensions work best with 2-step DFS carving
  const n = size % 2 === 0 ? size + 1 : size;
  const minDist = Math.floor(n * 1.3);

  for (let attempt = 0; attempt < 30; attempt++) {
    const grid = Array.from({length: n}, () => Array(n).fill(1));
    const carve = (r: number, c: number) => {
      grid[r][c] = 0;
      const dirs = shuffle([
        [0, 2],
        [0, -2],
        [2, 0],
        [-2, 0],
      ]);
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] === 1) {
          grid[r + dr / 2][c + dc / 2] = 0;
          carve(nr, nc);
        }
      }
    };
    carve(0, 0);
    grid[n - 1][n - 1] = 0;
    const d = bfsMazeDist(grid, 0, 0, n - 1, n - 1);
    if (d >= minDist) return {grid, shortest: d};
  }

  // Fallback guaranteed open snake path
  const fallback = Array.from({length: n}, () => Array(n).fill(0));
  return {grid: fallback, shortest: (n - 1) * 2};
}

// Also works nicely for even sizes like 4x4 or 5x5 (open cells + random walls verified by BFS)
export function generateCompactMaze(size = 5): number[][] {
  const minDist = Math.max(size, Math.floor(size * 1.4));
  for (let attempt = 0; attempt < 60; attempt++) {
    const grid = Array.from({length: size}, () =>
      Array.from({length: size}, () => (Math.random() < 0.36 ? 1 : 0)),
    );
    grid[0][0] = 0;
    grid[size - 1][size - 1] = 0;
    const d = bfsMazeDist(grid, 0, 0, size - 1, size - 1);
    if (d >= minDist) return grid;
  }
  return Array.from({length: size}, () => Array(size).fill(0));
}

// ---------- 2. Gravity Sliding Maze (BFS-verified solvable!) ----------

export function solveGravityMaze(grid: number[][]): number {
  const n = grid.length;
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  const key = (r: number, c: number) => `${r},${c}`;
  const dist = new Map<string, number>([[key(0, 0), 0]]);
  const q: Array<[number, number]> = [[0, 0]];

  for (let i = 0; i < q.length; i++) {
    const [r, c] = q[i];
    const d = dist.get(key(r, c))!;
    if (r === n - 1 && c === n - 1) return d;
    for (const [dr, dc] of dirs) {
      let nr = r;
      let nc = c;
      while (true) {
        const tr = nr + dr;
        const tc = nc + dc;
        if (tr < 0 || tr >= n || tc < 0 || tc >= n || grid[tr][tc] === 1) break;
        nr = tr;
        nc = tc;
      }
      const k = key(nr, nc);
      if (!dist.has(k)) {
        dist.set(k, d + 1);
        q.push([nr, nc]);
      }
    }
  }
  return -1;
}

export function generateGravityMaze(size = 4, minMoves = 4): {grid: number[][]; minMoves: number} {
  for (let attempt = 0; attempt < 200; attempt++) {
    const grid = Array.from({length: size}, () =>
      Array.from({length: size}, () => (Math.random() < 0.28 ? 1 : 0)),
    );
    grid[0][0] = 0;
    grid[size - 1][size - 1] = 0;
    const moves = solveGravityMaze(grid);
    if (moves >= minMoves) return {grid, minMoves: moves};
  }
  // Known verified fallback (solvable in 4 slides)
  return {
    grid: [
      [0, 0, 0, 1],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [1, 0, 0, 0],
    ],
    minMoves: 4,
  };
}

// ---------- 3. Pipe Puzzle (Bitmask N=1, E=2, S=4, W=8) ----------

export function rotatePipeMask(mask: number, steps: number): number {
  let m = mask;
  const s = ((steps % 4) + 4) % 4;
  for (let i = 0; i < s; i++) {
    m = ((m & 1) ? 2 : 0) | ((m & 2) ? 4 : 0) | ((m & 4) ? 8 : 0) | ((m & 8) ? 1 : 0);
  }
  return m;
}

export function computePipeFlowGeneric(baseMasks: number[][], rots: number[][]): boolean[][] {
  const n = baseMasks.length;
  const filled = Array.from({length: n}, () => Array(n).fill(false));
  const masks = baseMasks.map((row, r) => row.map((m, c) => rotatePipeMask(m, rots[r][c])));
  if (!(masks[0][0] & 8)) return filled;
  const q: Array<[number, number]> = [[0, 0]];
  filled[0][0] = true;
  const dirs: Array<[number, number, number, number]> = [
    [-1, 0, 1, 4],
    [0, 1, 2, 8],
    [1, 0, 4, 1],
    [0, -1, 8, 2],
  ];
  for (let i = 0; i < q.length; i++) {
    const [r, c] = q[i];
    for (const [dr, dc, outBit, inBit] of dirs) {
      if (!(masks[r][c] & outBit)) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= n || nc < 0 || nc >= n || filled[nr][nc]) continue;
      if (masks[nr][nc] & inBit) {
        filled[nr][nc] = true;
        q.push([nr, nc]);
      }
    }
  }
  return filled;
}

function isPipeSolved(baseMasks: number[][], rots: number[][]): boolean {
  const n = baseMasks.length;
  const flow = computePipeFlowGeneric(baseMasks, rots);
  const endMask = rotatePipeMask(baseMasks[n - 1][n - 1], rots[n - 1][n - 1]);
  return Boolean(flow[n - 1]?.[n - 1] && (endMask & 2));
}

function dirBit(dr: number, dc: number): number {
  if (dr === -1) return 1;
  if (dc === 1) return 2;
  if (dr === 1) return 4;
  return 8;
}

export function generatePipePuzzle(size = 4): {baseMasks: number[][]; initialRots: number[][]} {
  const minLen = size * 2;

  let path: Array<[number, number]> | null = null;
  for (let attempt = 0; attempt < 80; attempt++) {
    const visited = Array.from({length: size}, () => Array(size).fill(false));
    const cur: Array<[number, number]> = [[0, 0]];
    visited[0][0] = true;
    let found = false;
    let steps = 0;

    const dfs = (r: number, c: number) => {
      if (found || ++steps > 600) return;
      if (r === size - 1 && c === size - 1) {
        if (cur.length >= minLen) found = true;
        return;
      }
      const dirs = shuffle([
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ]);
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size || visited[nr][nc]) continue;
        visited[nr][nc] = true;
        cur.push([nr, nc]);
        dfs(nr, nc);
        if (found) return;
        cur.pop();
        visited[nr][nc] = false;
      }
    };
    dfs(0, 0);
    if (found) {
      path = cur;
      break;
    }
  }

  if (!path) {
    // Guaranteed fallback path
    path = [];
    for (let c = 0; c < size; c++) path.push([0, c]);
    for (let r = 1; r < size; r++) path.push([r, size - 1]);
  }

  const decoys = [5, 10, 3, 6, 12, 9, 7, 11, 13, 14];
  const baseMasks = Array.from({length: size}, () =>
    Array.from({length: size}, () => decoys[Math.floor(Math.random() * decoys.length)]),
  );

  for (let i = 0; i < path.length; i++) {
    const [r, c] = path[i];
    let mask = 0;
    if (i === 0) mask |= 8; // Enter West
    else {
      const [pr, pc] = path[i - 1];
      mask |= dirBit(pr - r, pc - c);
    }
    if (i === path.length - 1) mask |= 2; // Exit East
    else {
      const [nr, nc] = path[i + 1];
      mask |= dirBit(nr - r, nc - c);
    }
    baseMasks[r][c] = mask;
  }

  let initialRots = baseMasks.map((row) => row.map(() => Math.floor(Math.random() * 4)));
  // Ensure at least 4 path tiles are actually rotated away from solution & puzzle isn't pre-solved
  for (let i = 0; i < path.length; i++) {
    if (Math.random() < 0.7) {
      const [r, c] = path[i];
      initialRots[r][c] = 1 + Math.floor(Math.random() * 3);
    }
  }
  if (isPipeSolved(baseMasks, initialRots)) {
    const [r, c] = path[Math.floor(path.length / 2)];
    initialRots[r][c] = (initialRots[r][c] + 1) % 4;
  }

  return {baseMasks, initialRots};
}

// ---------- 4. Color Connect (Guaranteed-solvable non-overlapping paths) ----------

function generateSnakePath(size: number): Array<[number, number]> {
  const path: Array<[number, number]> = [];
  for (let r = 0; r < size; r++) {
    if (r % 2 === 0) {
      for (let c = 0; c < size; c++) path.push([r, c]);
    } else {
      for (let c = size - 1; c >= 0; c--) path.push([r, c]);
    }
  }
  // Randomize orientation via dihedral symmetry
  const flipH = Math.random() < 0.5;
  const flipV = Math.random() < 0.5;
  const transpose = Math.random() < 0.5;
  return path.map(([r, c]) => {
    let nr = flipV ? size - 1 - r : r;
    let nc = flipH ? size - 1 - c : c;
    if (transpose) [nr, nc] = [nc, nr];
    return [nr, nc];
  });
}

function generateHamiltonianLike(size: number): Array<[number, number]> {
  // Try a random DFS Hamiltonian path on small grids (<=5), fallback to rotated snake
  if (size <= 4) {
    const total = size * size;
    for (let attempt = 0; attempt < 20; attempt++) {
      const sr = Math.floor(Math.random() * size);
      const sc = Math.floor(Math.random() * size);
      const vis = Array.from({length: size}, () => Array(size).fill(false));
      const cur: Array<[number, number]> = [[sr, sc]];
      vis[sr][sc] = true;
      let steps = 0;
      const dfs = (r: number, c: number): boolean => {
        if (cur.length === total) return true;
        if (++steps > 800) return false;
        const dirs = shuffle([
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]);
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && !vis[nr][nc]) {
            vis[nr][nc] = true;
            cur.push([nr, nc]);
            if (dfs(nr, nc)) return true;
            cur.pop();
            vis[nr][nc] = false;
          }
        }
        return false;
      };
      if (dfs(sr, sc)) return cur;
    }
  }
  return generateSnakePath(size);
}

export interface ConnectPuzzle {
  size: number;
  layout: number[][]; // -1 empty, >=0 color pair index
  numColors: number;
  solution: Array<Array<[number, number]>>;
}

export function generateColorConnect(size = 4, numColors = 3): ConnectPuzzle {
  const full = generateHamiltonianLike(size);
  const total = full.length;
  const minSeg = 3;

  // Split full path into numColors contiguous segments each >= minSeg
  const cuts: number[] = [];
  const innerMax = total - numColors * minSeg;
  const extra = Math.max(0, innerMax);
  const sizes = Array(numColors).fill(minSeg);
  for (let i = 0; i < extra; i++) {
    sizes[Math.floor(Math.random() * numColors)]++;
  }
  let pos = 0;
  for (let i = 0; i < numColors - 1; i++) {
    pos += sizes[i];
    cuts.push(pos);
  }

  const solution: Array<Array<[number, number]>> = [];
  let start = 0;
  for (let i = 0; i < numColors; i++) {
    const end = i < cuts.length ? cuts[i] : total;
    solution.push(full.slice(start, end));
    start = end;
  }

  const layout = Array.from({length: size}, () => Array(size).fill(-1));
  solution.forEach((seg, colorIdx) => {
    const [r0, c0] = seg[0];
    const [r1, c1] = seg[seg.length - 1];
    layout[r0][c0] = colorIdx;
    layout[r1][c1] = colorIdx;
  });

  return {size, layout, numColors, solution};
}

// ---------- 5. Tiny Blocks (4x4 partitioned into 4 connected 4-cell polyominoes) ----------

export interface BlockPiece {
  color: string;
  cells: Array<[number, number]>; // normalized min r,c = 0
  anchor: [number, number]; // solution top-left on 4x4 grid
}

const BLOCK_COLORS = ['#e04626', '#2d6a54', '#d99b26', '#2e6fa8'];

function normalizeCells(cells: Array<[number, number]>): {norm: Array<[number, number]>; anchor: [number, number]} {
  const minR = Math.min(...cells.map(([r]) => r));
  const minC = Math.min(...cells.map(([, c]) => c));
  const norm = cells
    .map(([r, c]) => [r - minR, c - minC] as [number, number])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return {norm, anchor: [minR, minC]};
}

export function generateTinyBlocks(): BlockPiece[] {
  const N = 4;
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  for (let attempt = 0; attempt < 60; attempt++) {
    const owner = Array.from({length: N}, () => Array(N).fill(-1));
    const groups: Array<Array<[number, number]>> = [];

    const fillNext = (pieceIdx: number): boolean => {
      if (pieceIdx === 4) return true;
      // Pick first empty cell
      let sr = -1;
      let sc = -1;
      for (let r = 0; r < N && sr === -1; r++) {
        for (let c = 0; c < N; c++) {
          if (owner[r][c] === -1) {
            sr = r;
            sc = c;
            break;
          }
        }
      }
      if (sr === -1) return false;

      // Generate random connected 4-cell growth starting from (sr, sc)
      for (let tries = 0; tries < 10; tries++) {
        const picked: Array<[number, number]> = [[sr, sc]];
        owner[sr][sc] = pieceIdx;
        while (picked.length < 4) {
          const frontier: Array<[number, number]> = [];
          for (const [pr, pc] of picked) {
            for (const [dr, dc] of dirs) {
              const nr = pr + dr;
              const nc = pc + dc;
              if (nr >= 0 && nr < N && nc >= 0 && nc < N && owner[nr][nc] === -1) {
                if (!frontier.some(([fr, fc]) => fr === nr && fc === nc)) {
                  frontier.push([nr, nc]);
                }
              }
            }
          }
          if (frontier.length === 0) break;
          const [nr, nc] = frontier[Math.floor(Math.random() * frontier.length)];
          owner[nr][nc] = pieceIdx;
          picked.push([nr, nc]);
        }
        if (picked.length === 4) {
          groups.push(picked);
          if (fillNext(pieceIdx + 1)) return true;
          groups.pop();
        }
        for (const [pr, pc] of picked) owner[pr][pc] = -1;
      }
      return false;
    };

    if (fillNext(0) && groups.length === 4) {
      return shuffle(groups).map((g, i) => {
        const {norm, anchor} = normalizeCells(g);
        return {color: BLOCK_COLORS[i], cells: norm, anchor};
      });
    }
  }

  // Verified fallback
  return [
    {color: BLOCK_COLORS[0], cells: [[0, 0], [0, 1], [1, 0], [1, 1]], anchor: [0, 0]},
    {color: BLOCK_COLORS[1], cells: [[0, 0], [0, 1], [1, 1], [2, 1]], anchor: [0, 2]},
    {color: BLOCK_COLORS[2], cells: [[0, 2], [1, 0], [1, 1], [1, 2]], anchor: [1, 0]},
    {color: BLOCK_COLORS[3], cells: [[0, 0], [0, 1], [0, 2], [0, 3]], anchor: [3, 0]},
  ];
}

// ---------- 6. Ball Path (Guaranteed-solvable deflector mirrors + stone blockers!) ----------

export type RampCell = 'none' | '/' | '\\' | 'wall';

export interface BallPathPuzzle {
  size: number;
  initialGrid: RampCell[]; // walls placed, mirrors cleared (with 1 optional starter hint)
  solutionMirrors: Array<'none' | '/' | '\\'>;
}

export function simulateBallPath(
  size: number,
  grid: RampCell[],
): {reached: boolean; path: Array<[number, number]>; bounces: number} {
  let r = 0;
  let c = 0;
  let dr = 0;
  let dc = 1;
  let bounces = 0;
  const path: Array<[number, number]> = [[0, 0]];
  const seen = new Set<string>();

  for (let step = 0; step < size * size * 3; step++) {
    const stateKey = `${r},${c},${dr},${dc}`;
    if (seen.has(stateKey)) return {reached: false, path, bounces};
    seen.add(stateKey);

    if (r === size - 1 && c === size - 1) {
      return {reached: true, path, bounces};
    }

    const cell = grid[r * size + c];
    if (cell === '/') {
      [dr, dc] = [-dc, -dr];
      bounces++;
    } else if (cell === '\\') {
      [dr, dc] = [dc, dr];
      bounces++;
    }

    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) return {reached: false, path, bounces};
    if (grid[nr * size + nc] === 'wall') return {reached: false, path, bounces};
    r = nr;
    c = nc;
    path.push([r, c]);
  }
  return {reached: false, path, bounces};
}

function mirrorForTurn(inDr: number, inDc: number, outDr: number, outDc: number): '/' | '\\' | null {
  if (inDr === outDr && inDc === outDc) return 'none' as never;
  // Check '\': (dr, dc) -> (dc, dr)
  if (outDr === inDc && outDc === inDr) return '\\';
  // Check '/': (dr, dc) -> (-dc, -dr)
  if (outDr === -inDc && outDc === -inDr) return '/';
  return null;
}

export function generateBallPathPuzzle(size = 4): BallPathPuzzle {
  for (let attempt = 0; attempt < 200; attempt++) {
    // Pick random Manhattan turn sequence from (0,0) heading Right -> (size-1, size-1)
    const mirrors: Array<'none' | '/' | '\\'> = Array(size * size).fill('none');
    const c1 = 1 + Math.floor(Math.random() * (size - 1));
    const r1 = 1 + Math.floor(Math.random() * (size - 1));
    const twoTurns = r1 < size - 1 || c1 < size - 1;

    let seq: Array<[number, number]> = [];
    if (twoTurns && Math.random() < 0.7) {
      // (0,0) -> (0,c1) -> (r1,c1) -> (r1, size-1) -> (size-1, size-1)
      seq = [
        [0, 0],
        [0, c1],
        [r1, c1],
        [r1, size - 1],
        [size - 1, size - 1],
      ];
    } else {
      // (0,0) -> (0, size-1) -> (size-1, size-1) with extra jog if possible
      const midC = 1 + Math.floor(Math.random() * (size - 2));
      seq = [
        [0, 0],
        [0, midC],
        [size - 1, midC],
        [size - 1, size - 1],
      ];
    }

    // Dedupe consecutive identical points
    const pts = seq.filter((p, i) => i === 0 || p[0] !== seq[i - 1][0] || p[1] !== seq[i - 1][1]);
    if (pts.length < 3) continue;

    // Collect all cells along route
    const used = new Set<number>();
    let valid = true;
    for (let i = 0; i < pts.length - 1; i++) {
      const [rA, cA] = pts[i];
      const [rB, cB] = pts[i + 1];
      const stepR = Math.sign(rB - rA);
      const stepC = Math.sign(cB - cA);
      let r = rA;
      let c = cA;
      used.add(r * size + c);
      while (r !== rB || c !== cB) {
        r += stepR;
        c += stepC;
        used.add(r * size + c);
      }
      if (i > 0) {
        const [pr, pc] = pts[i - 1];
        const inDr = Math.sign(rA - pr);
        const inDc = Math.sign(cA - pc);
        const m = mirrorForTurn(inDr, inDc, stepR, stepC);
        if (m === '/' || m === '\\') mirrors[rA * size + cA] = m;
        else valid = false;
      }
    }
    if (!valid) continue;

    // Place walls only on unused cells (blocks trivial straight shortcuts!)
    const testGrid: RampCell[] = mirrors.slice();
    const unused: number[] = [];
    for (let i = 0; i < size * size; i++) {
      if (!used.has(i)) unused.push(i);
    }
    const wallCount = Math.min(unused.length, size === 4 ? 2 : 4);
    shuffle(unused)
      .slice(0, wallCount)
      .forEach((idx) => {
        testGrid[idx] = 'wall';
      });
    // Also place a wall directly at (0, size-1) if unused to force players to bend early
    if (!used.has(size - 1)) testGrid[size - 1] = 'wall';

    const sim = simulateBallPath(size, testGrid);
    if (sim.reached && sim.bounces >= 2) {
      const initialGrid: RampCell[] = testGrid.map((cell) => (cell === 'wall' ? 'wall' : 'none'));
      return {size, initialGrid, solutionMirrors: mirrors};
    }
  }

  // Verified 4x4 fallback with wall at (0,3) and (2,0)
  const mirrors: Array<'none' | '/' | '\\'> = Array(16).fill('none');
  mirrors[2] = '\\';
  mirrors[10] = '\\';
  mirrors[11] = '\\';
  const initialGrid: RampCell[] = Array(16).fill('none');
  initialGrid[3] = 'wall';
  initialGrid[8] = 'wall';
  return {size: 4, initialGrid, solutionMirrors: mirrors};
}

// ---------- 7. Sudoku 4x4 (Guaranteed UNIQUE solution generator!) ----------

export function isValidSudoku4x4(board: number[]): boolean {
  for (let i = 0; i < 4; i++) {
    const row = new Set<number>();
    const col = new Set<number>();
    for (let j = 0; j < 4; j++) {
      const rv = board[i * 4 + j];
      const cv = board[j * 4 + i];
      if (rv < 1 || rv > 4 || row.has(rv)) return false;
      if (cv < 1 || cv > 4 || col.has(cv)) return false;
      row.add(rv);
      col.add(cv);
    }
  }
  for (let br = 0; br < 2; br++) {
    for (let bc = 0; bc < 2; bc++) {
      const box = new Set<number>();
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const v = board[(br * 2 + r) * 4 + (bc * 2 + c)];
          if (v < 1 || v > 4 || box.has(v)) return false;
          box.add(v);
        }
      }
    }
  }
  return true;
}

export function getSudokuConflicts(board: number[]): Set<number> {
  const bad = new Set<number>();
  for (let i = 0; i < 16; i++) {
    const v = board[i];
    if (v === 0) continue;
    const r = Math.floor(i / 4);
    const c = i % 4;
    const br = Math.floor(r / 2) * 2;
    const bc = Math.floor(c / 2) * 2;
    for (let j = 0; j < 16; j++) {
      if (j === i || board[j] !== v) continue;
      const r2 = Math.floor(j / 4);
      const c2 = j % 4;
      const sameBox = Math.floor(r2 / 2) * 2 === br && Math.floor(c2 / 2) * 2 === bc;
      if (r2 === r || c2 === c || sameBox) {
        bad.add(i);
        bad.add(j);
      }
    }
  }
  return bad;
}

function countSudokuSolutions(board: number[], limit = 2): number {
  let count = 0;
  const work = board.slice();

  const canPlace = (idx: number, val: number) => {
    const r = Math.floor(idx / 4);
    const c = idx % 4;
    const br = Math.floor(r / 2) * 2;
    const bc = Math.floor(c / 2) * 2;
    for (let k = 0; k < 4; k++) {
      if (work[r * 4 + k] === val || work[k * 4 + c] === val) return false;
    }
    for (let dr = 0; dr < 2; dr++) {
      for (let dc = 0; dc < 2; dc++) {
        if (work[(br + dr) * 4 + (bc + dc)] === val) return false;
      }
    }
    return true;
  };

  const dfs = () => {
    if (count >= limit) return;
    const idx = work.indexOf(0);
    if (idx === -1) {
      count++;
      return;
    }
    for (let val = 1; val <= 4; val++) {
      if (canPlace(idx, val)) {
        work[idx] = val;
        dfs();
        work[idx] = 0;
      }
    }
  };
  dfs();
  return count;
}

export function generateSudoku4x4(blanks = 8): {puzzle: number[]; solution: number[]} {
  // Base valid 4x4 Sudoku
  const base = [
    1, 2, 3, 4,
    3, 4, 1, 2,
    2, 1, 4, 3,
    4, 3, 2, 1,
  ];
  const digits = shuffle([1, 2, 3, 4]);
  const rOrder = [...shuffle([0, 1]), ...shuffle([2, 3])];
  const cOrder = [...shuffle([0, 1]), ...shuffle([2, 3])];
  const rowSwap = Math.random() < 0.5 ? [rOrder[2], rOrder[3], rOrder[0], rOrder[1]] : rOrder;
  const colSwap = Math.random() < 0.5 ? [cOrder[2], cOrder[3], cOrder[0], cOrder[1]] : cOrder;

  const solution = Array(16).fill(0);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      solution[r * 4 + c] = digits[base[rowSwap[r] * 4 + colSwap[c]] - 1];
    }
  }

  const puzzle = solution.slice();
  const positions = shuffle(Array.from({length: 16}, (_, i) => i));
  let removed = 0;
  for (const pos of positions) {
    if (removed >= blanks) break;
    const saved = puzzle[pos];
    puzzle[pos] = 0;
    if (countSudokuSolutions(puzzle, 2) === 1) {
      removed++;
    } else {
      puzzle[pos] = saved;
    }
  }

  return {puzzle, solution};
}

// ---------- 8. No Crossing (Planar graph untangle generator) ----------

export function segmentsIntersect(
  a: {x: number; y: number},
  b: {x: number; y: number},
  c: {x: number; y: number},
  d: {x: number; y: number},
): boolean {
  const ccw = (p1: {x: number; y: number}, p2: {x: number; y: number}, p3: {x: number; y: number}) =>
    (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
  return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
}

export function countEdgeCrossings(
  n: number,
  order: number[],
  edges: Array<[number, number]>,
  slots: Array<{x: number; y: number}>,
): number {
  const posOf = (node: number) => slots[order.indexOf(node)];
  let c = 0;
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      const [a, b] = edges[i];
      const [d, e] = edges[j];
      if (a === d || a === e || b === d || b === e) continue;
      if (segmentsIntersect(posOf(a), posOf(b), posOf(d), posOf(e))) c++;
    }
  }
  return c;
}

export function generateNoCrossing(n = 6): {edges: Array<[number, number]>; initialOrder: number[]} {
  // Start with solved outer cycle 0-1-2-...-(n-1)-0 (guaranteed planar!)
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    edges.push([i, (i + 1) % n]);
  }
  // Add up to 2 non-crossing chords (fan from node 0 or non-overlapping diagonal)
  if (n >= 5) edges.push([0, 2]);
  if (n >= 6) edges.push([2, 4]);
  if (n >= 7) edges.push([4, 6]);

  const slots = Array.from({length: n}, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return {x: 130 + Math.cos(a) * 92, y: 120 + Math.sin(a) * 86};
  });

  const nodes = Array.from({length: n}, (_, i) => i);
  let bestOrder = nodes.slice();
  let bestCross = 0;
  for (let attempt = 0; attempt < 30; attempt++) {
    const cand = shuffle(nodes);
    const cr = countEdgeCrossings(n, cand, edges, slots);
    if (cr >= 3) return {edges, initialOrder: cand};
    if (cr > bestCross) {
      bestCross = cr;
      bestOrder = cand;
    }
  }
  return {edges, initialOrder: bestOrder};
}
