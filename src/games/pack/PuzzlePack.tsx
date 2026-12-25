import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../../lib/sound';
import {
  computePipeFlowGeneric,
  countEdgeCrossings,
  generateBallPathPuzzle,
  generateColorConnect,
  generateNoCrossing,
  generatePipePuzzle,
  generateSolvableMaze,
  generateTinyBlocks,
  rotatePipeMask,
  shuffleUnsorted,
  type BallPathPuzzle,
  type BlockPiece,
  type ConnectPuzzle,
  type RampCell,
} from '../../lib/puzzleGen';
import type {MiniGameProps} from '../../types';

interface PackProps extends MiniGameProps {
  num: number;
}

const HUES = ['#e04626', '#2d6a54', '#d99b26', '#2e6fa8', '#7c55a8'];

// ---------- Shared Generators ----------

function makeMath(allowMul = true) {
  const ops = allowMul ? ['+', '-', '×'] : ['+', '-'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const a = op === '×' ? 2 + Math.floor(Math.random() * 8) : 3 + Math.floor(Math.random() * 18);
  const b = op === '×' ? 2 + Math.floor(Math.random() * 8) : 2 + Math.floor(Math.random() * 14);
  const ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
  const options = new Set([ans]);
  while (options.size < 4) {
    const delta = (Math.floor(Math.random() * 7) - 3) || 2;
    options.add(ans + delta);
  }
  return {
    q: `${a} ${op} ${b} = ?`,
    ans,
    opts: [...options].sort(() => Math.random() - 0.5),
  };
}

function makeEquationTable() {
  const rows: Array<{text: string; wrong: boolean}> = [];
  const wrongIdx = Math.floor(Math.random() * 6);
  for (let i = 0; i < 6; i++) {
    const op = i % 3 === 0 ? '+' : i % 3 === 1 ? '-' : '×';
    const a = op === '×' ? 2 + Math.floor(Math.random() * 7) : 4 + Math.floor(Math.random() * 15);
    const b = op === '×' ? 2 + Math.floor(Math.random() * 7) : 2 + Math.floor(Math.random() * 10);
    const right = op === '+' ? a + b : op === '-' ? a - b : a * b;
    const shown = i === wrongIdx ? right + (Math.random() < 0.5 ? 1 : -1) * (1 + Math.floor(Math.random() * 3)) : right;
    rows.push({text: `${a} ${op} ${b} = ${shown}`, wrong: i === wrongIdx});
  }
  return rows;
}

// Helper ensuring mirror target always has 3-6 lit cells (never blank/pre-solved)
function makeMirrorTarget(): boolean[] {
  for (let attempt = 0; attempt < 20; attempt++) {
    const arr = Array.from({length: 9}, () => Math.random() > 0.45);
    const count = arr.filter(Boolean).length;
    if (count >= 3 && count <= 6) return arr;
  }
  return [true, false, true, false, true, false, true, false, false];
}

function hasCrushMove(grid: number[], n = 5): boolean {
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const v = grid[r * n + c];
      if (c + 1 < n && grid[r * n + c + 1] === v) return true;
      if (r + 1 < n && grid[(r + 1) * n + c] === v) return true;
    }
  }
  return false;
}

function makeCrushBoard(n = 5): number[] {
  for (let attempt = 0; attempt < 10; attempt++) {
    const g = Array.from({length: n * n}, () => Math.floor(Math.random() * 4));
    if (hasCrushMove(g, n)) return g;
  }
  const g = Array.from({length: n * n}, () => Math.floor(Math.random() * 4));
  g[0] = g[1];
  return g;
}

function makeNoCrossingSlots(n: number): Array<{x: number; y: number}> {
  return Array.from({length: n}, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return {x: 130 + Math.cos(a) * 92, y: 120 + Math.sin(a) * 86};
  });
}

const SHADOW_ITEMS: Array<{name: string; path: string}> = [
  {name: 'Ngôi nhà', path: 'M50 14 L14 48 H24 V86 H76 V48 H86 Z'},
  {name: 'Cây thông', path: 'M50 10 L22 46 H34 L18 72 H42 V90 H58 V72 H82 L66 46 H78 Z'},
  {name: 'Ngôi sao', path: 'M50 10 L61 36 L90 38 L68 57 L75 86 L50 70 L25 86 L32 57 L10 38 L39 36 Z'},
  {name: 'Trái tim', path: 'M50 86 C20 62 12 44 12 31 C12 18 22 10 34 10 C42 10 47 15 50 22 C53 15 58 10 66 10 C78 10 88 18 88 31 C88 44 80 62 50 86 Z'},
  {name: 'Thuyền buồm', path: 'M48 16 V64 H18 Z M54 24 V64 H80 Z M12 68 H88 L76 86 H24 Z'},
  {name: 'Tên lửa', path: 'M50 8 C66 24 68 52 68 68 L80 82 L62 76 H38 L20 82 L32 68 C32 52 34 24 50 8 Z'},
  {name: 'Vương miện', path: 'M12 76 L18 28 L38 50 L50 22 L62 50 L82 28 L88 76 Z'},
  {name: 'Cốc cà phê', path: 'M18 26 H70 V68 C70 80 60 88 44 88 C28 88 18 80 18 68 Z M70 36 H82 C88 36 90 44 90 50 C90 58 84 64 70 64'},
];

const SHAPE_TARGETS: Array<{name: string; need: string[]}> = [
  {name: 'Ngôi nhà', need: ['triangle', 'square']},
  {name: 'Kem ốc quế', need: ['circle', 'triangle']},
  {name: 'Thuyền buồm', need: ['triangle', 'rect']},
  {name: 'Người tuyết', need: ['circle', 'circle']},
  {name: 'Chìa khóa cổ', need: ['circle', 'rect']},
];

// Color Connect layouts are procedurally generated via generateColorConnect()

const FIT_SHAPES = [
  {name: 'Tam giác', path: 'M50 16 L84 82 H16 Z'},
  {name: 'Hình thoi', path: 'M50 12 L84 50 L50 88 L16 50 Z'},
  {name: 'Lục giác', path: 'M50 12 L84 31 V69 L50 88 L16 69 V31 Z'},
  {name: 'Chữ L', path: 'M24 14 H50 V58 H82 V84 H24 Z'},
  {name: 'Chữ T', path: 'M14 18 H86 V42 H62 V84 H38 V42 H14 Z'},
  {name: 'Mũi tên', path: 'M50 12 L84 48 H64 V86 H36 V48 H16 Z'},
];

export function PuzzlePack({num, muted, onScore, onPlayStart}: PackProps) {
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);

  // 21: Color Connect (guaranteed-solvable procedural Flow puzzle!)
  const [connPuzzle, setConnPuzzle] = useState<ConnectPuzzle>(() => generateColorConnect(4, 3));
  const [connPaths, setConnPaths] = useState<Record<number, Array<[number, number]>>>({});
  const [activeConnColor, setActiveConnColor] = useState<number | null>(null);
  const [connShowHint, setConnShowHint] = useState(false);

  // 22: Tiny Blocks (procedural 4x4 connected polyomino tiling!)
  const [blockPieces, setBlockPieces] = useState<BlockPiece[]>(() => generateTinyBlocks());
  const [blockBoard, setBlockBoard] = useState<Array<{piece: number; color: string} | null>>(() =>
    Array(16).fill(null),
  );
  const [selectedPiece, setSelectedPiece] = useState<number>(0);
  const [placedPieces, setPlacedPieces] = useState<number[]>([]);
  const [hoverCell, setHoverCell] = useState<number | null>(null);
  const [showBlockHint, setShowBlockHint] = useState(false);

  // 23: Missing Piece (3x3 pattern matrix)
  const [matrixRule, setMatrixRule] = useState(0);

  // 24: Rotate & Fit
  const [angles, setAngles] = useState<number[]>(() =>
    Array.from({length: 9}, () => [90, 180, 270][Math.floor(Math.random() * 3)]),
  );

  // 25: Memory Match (geometric symbols)
  const [memDeck, setMemDeck] = useState<number[]>(() =>
    [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5].sort(() => Math.random() - 0.5),
  );
  const [memFlipped, setMemFlipped] = useState<number[]>([]);
  const [memMatched, setMemMatched] = useState<number[]>([]);

  // 26: Number Order (swap sort guaranteed unsorted initially!)
  const [nums, setNums] = useState<number[]>(() => shuffleUnsorted(Array.from({length: 9}, (_, i) => i + 1)));
  const [numPick, setNumPick] = useState<number | null>(null);
  const [orderSec, setOrderSec] = useState(0);

  // 27: Mini Maze (BFS-verified solvable maze, scales 7x7 -> 9x9 -> 11x11!)
  const [mazeGrid, setMazeGrid] = useState<number[][]>(() => generateSolvableMaze(7).grid);
  const [mazePos, setMazePos] = useState({r: 0, c: 0});
  const mazeSwipeRef = useRef<{x: number; y: number} | null>(null);

  // 28: Color Crush (flood-fill cluster smash with deadlock prevention!)
  const [crushGrid, setCrushGrid] = useState<number[]>(() => makeCrushBoard(5));

  // 29, 33: odd index
  const [oddIdx, setOddIdx] = useState(() => Math.floor(Math.random() * 9));

  // 30: Ball Path (procedural stone walls + guaranteed >=2 bounce mirror path!)
  const [ballPuzzle, setBallPuzzle] = useState<BallPathPuzzle>(() => generateBallPathPuzzle(4));
  const [ramps, setRamps] = useState<RampCell[]>(() => ballPuzzle.initialGrid.slice());
  const [ballState, setBallState] = useState<{r: number; c: number; dr: number; dc: number; active: boolean} | null>(
    null,
  );
  const [ballMsg, setBallMsg] = useState('Chạm ô trống đặt gương / hoặc \\ để dẫn bóng tránh tường đá tới ★!');

  // 31: Pipe Puzzle (procedural 4x4 -> 5x5 guaranteed-solvable pipe network!)
  const [pipeData, setPipeData] = useState<{baseMasks: number[][]; initialRots: number[][]}>(() =>
    generatePipePuzzle(4),
  );
  const [pipeRots, setPipeRots] = useState<number[][]>(() => pipeData.initialRots.map((r) => r.slice()));

  // 32: Perfect Fit
  const [fitSeed, setFitSeed] = useState(() => Math.floor(Math.random() * FIT_SHAPES.length));

  // 34: Mirror Match (never empty/pre-solved!)
  const [mirrorTarget, setMirrorTarget] = useState<boolean[]>(() => makeMirrorTarget());
  const [mirrorMine, setMirrorMine] = useState<boolean[]>(() => Array(9).fill(false));

  // 35: Color Spectrum (guaranteed unsorted initially!)
  const [spectrum, setSpectrum] = useState<number[]>(() => shuffleUnsorted([0, 1, 2, 3, 4]));
  const [specPick, setSpecPick] = useState<number | null>(null);

  // 36: Spot the Mistake (6 equations)
  const [eqRows, setEqRows] = useState(() => makeEquationTable());

  // 37: Shape Builder
  const [builderLevel, setBuilderLevel] = useState(0);
  const [pickedShapes, setPickedShapes] = useState<string[]>([]);

  // 38: No Crossing (procedural planar untangle scaling 5 -> 6 -> 7 nodes!)
  const [ncPuzzle, setNcPuzzle] = useState<{edges: Array<[number, number]>; initialOrder: number[]}>(() =>
    generateNoCrossing(5),
  );
  const [nodeOrder, setNodeOrder] = useState<number[]>(() => ncPuzzle.initialOrder.slice());
  const [nodePick, setNodePick] = useState<number | null>(null);

  // 39: Math Minute (60s countdown!)
  const [mathQ, setMathQ] = useState(() => makeMath(true));
  const [mathTime, setMathTime] = useState(60);

  // 40: Shadow Guess
  const [shadowIdx, setShadowIdx] = useState(() => Math.floor(Math.random() * SHADOW_ITEMS.length));

  const ballTimerRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const stageWonRef = useRef(false);
  const startedRef = useRef(false);
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;

  const defer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    window.clearTimeout(ballTimerRef.current);
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const markStart = useCallback(() => {
    if (!startedRef.current) {
      startedRef.current = true;
      setStarted(true);
      onPlayStartRef.current();
    }
  }, []);

  const winStage = useCallback(
    (delta = 1, lowerVal?: number) => {
      playSound('win', mutedRef.current);
      markStart();
      if (lowerVal !== undefined) {
        setScore(lowerVal);
        onScoreRef.current(lowerVal, 'lower');
      } else {
        setScore((s) => {
          const next = s + delta;
          onScoreRef.current(next, 'higher');
          return next;
        });
      }
    },
    [markStart],
  );

  const winStageRef = useRef(winStage);
  winStageRef.current = winStage;

  // 26 live stopwatch
  useEffect(() => {
    if (num !== 26 || !started) return;
    const t = window.setInterval(() => setOrderSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [num, started]);

  // 39 60s countdown
  useEffect(() => {
    if (num !== 39 || !started || mathTime <= 0) return;
    const t = window.setInterval(() => setMathTime((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [num, started, mathTime]);

  // 24 auto check rotate & fit
  useEffect(() => {
    if (num !== 24 || stageWonRef.current) return;
    if (angles.every((a) => a % 360 === 0)) {
      stageWonRef.current = true;
      winStageRef.current();
      defer(() => {
        stageWonRef.current = false;
        setAngles(Array.from({length: 9}, () => [90, 180, 270][Math.floor(Math.random() * 3)]));
      }, 450);
    }
  }, [angles, defer, num]);

  // 31 pipe flow computation (generic for any procedural size!)
  const pipeFlow = useMemo(
    () => (num === 31 ? computePipeFlowGeneric(pipeData.baseMasks, pipeRots) : []),
    [num, pipeData.baseMasks, pipeRots],
  );
  useEffect(() => {
    if (num !== 31 || stageWonRef.current) return;
    const n = pipeData.baseMasks.length;
    if (pipeRots.length !== n) return;
    const maskEnd = rotatePipeMask(pipeData.baseMasks[n - 1][n - 1], pipeRots[n - 1][n - 1]);
    if (pipeFlow[n - 1]?.[n - 1] && (maskEnd & 2)) {
      stageWonRef.current = true;
      winStageRef.current();
      defer(() => {
        stageWonRef.current = false;
        const nextSize = score + 1 >= 2 ? 5 : 4;
        const nextPipe = generatePipePuzzle(nextSize);
        setPipeData(nextPipe);
        setPipeRots(nextPipe.initialRots.map((r) => r.slice()));
      }, 650);
    }
  }, [defer, num, pipeData.baseMasks, pipeFlow, pipeRots, score]);

  // 34 mirror match check
  useEffect(() => {
    if (num !== 34 || stageWonRef.current) return;
    if (
      mirrorTarget.every((val, idx) => {
        const r = Math.floor(idx / 3);
        const c = idx % 3;
        return mirrorMine[r * 3 + (2 - c)] === val;
      })
    ) {
      stageWonRef.current = true;
      winStageRef.current();
      defer(() => {
        stageWonRef.current = false;
        setMirrorTarget(makeMirrorTarget());
        setMirrorMine(Array(9).fill(false));
      }, 450);
    }
  }, [defer, mirrorMine, mirrorTarget, num]);

  // 27 keyboard controls for maze
  useEffect(() => {
    if (num !== 27) return;
    const size = mazeGrid.length;
    const onKey = (e: KeyboardEvent) => {
      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp' || e.key === 'w') dr = -1;
      else if (e.key === 'ArrowDown' || e.key === 's') dr = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'a') dc = -1;
      else if (e.key === 'ArrowRight' || e.key === 'd') dc = 1;
      else return;
      e.preventDefault();
      markStart();
      setMazePos((p) => {
        const nr = p.r + dr;
        const nc = p.c + dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size || mazeGrid[nr][nc] === 1) {
          playSound('error', muted);
          return p;
        }
        playSound('click', muted);
        if (nr === size - 1 && nc === size - 1) {
          winStage();
          const nextSize = score + 1 >= 4 ? 11 : score + 1 >= 2 ? 9 : 7;
          defer(() => {
            setMazeGrid(generateSolvableMaze(nextSize).grid);
            setMazePos({r: 0, c: 0});
          }, 300);
        }
        return {r: nr, c: nc};
      });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [defer, markStart, mazeGrid, muted, num, score, winStage]);

  // 30 animated marble rolling through deflectors & walls
  useEffect(() => {
    if (num !== 30 || !ballState?.active) return;
    const sz = ballPuzzle.size;
    ballTimerRef.current = window.setTimeout(() => {
      setBallState((prev) => {
        if (!prev || !prev.active) return prev;
        let {r, c, dr, dc} = prev;
        if (r === sz - 1 && c === sz - 1) {
          winStage();
          setBallMsg('Tuyệt vời! Bóng đã lăn trúng đích xanh!');
          const nextSz = score + 1 >= 3 ? 5 : 4;
          defer(() => {
            const p = generateBallPathPuzzle(nextSz);
            setBallPuzzle(p);
            setRamps(p.initialGrid.slice());
            setBallMsg('Màn mới! Đặt gương / hoặc \\ tránh tường đá để tới ★.');
          }, 650);
          return null;
        }
        const cell = ramps[r * sz + c];
        if (cell === '/') {
          [dr, dc] = [-dc, -dr];
        } else if (cell === '\\') {
          [dr, dc] = [dc, dr];
        }
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= sz || nc < 0 || nc >= sz) {
          playSound('error', muted);
          setBallMsg('Bóng trượt ra ngoài mất rồi. Chỉnh lại gương / hoặc \\ nhé!');
          return null;
        }
        if (ramps[nr * sz + nc] === 'wall') {
          playSound('error', muted);
          setBallMsg('Bóng đụng tường đá rồi! Hãy đặt gương đổi hướng trước ô đó.');
          return null;
        }
        return {r: nr, c: nc, dr, dc, active: true};
      });
    }, 290);
    return () => window.clearTimeout(ballTimerRef.current);
  }, [ballPuzzle.size, ballState, defer, muted, num, ramps, score, winStage]);

  const resetCurrent = () => {
    clearTimers();
    stageWonRef.current = false;
    const nextConn = generateColorConnect(score >= 3 ? 5 : 4, score >= 3 ? 4 : 3);
    setConnPuzzle(nextConn);
    setConnPaths({});
    setActiveConnColor(null);
    setConnShowHint(false);
    setBlockPieces(generateTinyBlocks());
    setBlockBoard(Array(16).fill(null));
    setPlacedPieces([]);
    setSelectedPiece(0);
    setHoverCell(null);
    setShowBlockHint(false);
    setMatrixRule((m) => (m + 1) % 3);
    setAngles(Array.from({length: 9}, () => [90, 180, 270][Math.floor(Math.random() * 3)]));
    setMemDeck([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5].sort(() => Math.random() - 0.5));
    setMemFlipped([]);
    setMemMatched([]);
    setNums(shuffleUnsorted(Array.from({length: 9}, (_, i) => i + 1)));
    setNumPick(null);
    setOrderSec(0);
    const mzSize = score >= 4 ? 11 : score >= 2 ? 9 : 7;
    setMazeGrid(generateSolvableMaze(mzSize).grid);
    setMazePos({r: 0, c: 0});
    setCrushGrid(makeCrushBoard(5));
    setOddIdx(Math.floor(Math.random() * 9));
    const bp = generateBallPathPuzzle(score >= 3 ? 5 : 4);
    setBallPuzzle(bp);
    setRamps(bp.initialGrid.slice());
    setBallState(null);
    setBallMsg('Chạm ô trống đặt gương / hoặc \\ để dẫn bóng tránh tường đá tới ★!');
    const nextPipe = generatePipePuzzle(score >= 2 ? 5 : 4);
    setPipeData(nextPipe);
    setPipeRots(nextPipe.initialRots.map((r) => r.slice()));
    setFitSeed(Math.floor(Math.random() * FIT_SHAPES.length));
    setMirrorTarget(makeMirrorTarget());
    setMirrorMine(Array(9).fill(false));
    setSpectrum(shuffleUnsorted([0, 1, 2, 3, 4]));
    setSpecPick(null);
    setEqRows(makeEquationTable());
    setPickedShapes([]);
    const ncNodes = score >= 4 ? 7 : score >= 2 ? 6 : 5;
    const ncNext = generateNoCrossing(ncNodes);
    setNcPuzzle(ncNext);
    setNodeOrder(ncNext.initialOrder.slice());
    setNodePick(null);
    setMathQ(makeMath(true));
    setMathTime(60);
    setShadowIdx(Math.floor(Math.random() * SHADOW_ITEMS.length));
  };

  const header = (
    <div className="w-full flex items-center justify-between text-sm text-ink-muted tabular-nums mb-3">
      <span>
        {num === 26 ? 'Thời gian' : num === 39 ? `Còn ${mathTime}s · Đúng` : 'Hoàn thành'}{' '}
        <strong className="text-ink font-mono">{num === 26 ? `${orderSec}s` : score}</strong>
      </span>
      <button
        type="button"
        onClick={resetCurrent}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Làm mới
      </button>
    </div>
  );

  // 21: Color Connect (guaranteed-solvable procedural Flow puzzle with backtrack!)
  if (num === 21) {
    const layout = connPuzzle.layout;
    const sz = connPuzzle.size;
    const handleCell = (r: number, c: number) => {
      markStart();
      const dot = layout[r][c];
      // Clicking an endpoint when idle OR clicking its own color resets that color and starts fresh
      if (dot >= 0 && (activeConnColor === null || (activeConnColor !== dot && (connPaths[activeConnColor]?.length ?? 0) <= 1))) {
        setActiveConnColor(dot);
        setConnPaths((p) => ({...p, [dot]: [[r, c]]}));
        playSound('click', muted);
        return;
      }
      if (activeConnColor === null) {
        // Clicking an existing path segment removes that color so player never gets stuck
        const owner = Object.entries(connPaths).find(([, pts]) => pts.some(([pr, pc]) => pr === r && pc === c));
        if (owner) {
          const k = Number(owner[0]);
          setConnPaths((p) => {
            const next = {...p};
            delete next[k];
            return next;
          });
          playSound('click', muted);
        }
        return;
      }
      const cur = connPaths[activeConnColor] || [];
      if (cur.length === 0) return;

      // Allow backtracking onto previous cell or clicking start dot to cancel
      const existingIdx = cur.findIndex(([pr, pc]) => pr === r && pc === c);
      if (existingIdx >= 0) {
        if (existingIdx === 0 && cur.length === 1) {
          setActiveConnColor(null);
          setConnPaths((p) => {
            const next = {...p};
            delete next[activeConnColor];
            return next;
          });
        } else {
          setConnPaths((p) => ({...p, [activeConnColor]: cur.slice(0, existingIdx + 1)}));
        }
        playSound('click', muted);
        return;
      }

      const [lr, lc] = cur[cur.length - 1];
      if (Math.abs(lr - r) + Math.abs(lc - c) !== 1) return;
      if (dot >= 0 && dot !== activeConnColor) return;
      const usedByOther = Object.entries(connPaths).some(
        ([k, path]) => Number(k) !== activeConnColor && path.some(([pr, pc]) => pr === r && pc === c),
      );
      if (usedByOther) return;
      const nextPath: Array<[number, number]> = [...cur, [r, c]];
      const nextAll = {...connPaths, [activeConnColor]: nextPath};
      setConnPaths(nextAll);
      playSound('click', muted);
      if (dot === activeConnColor && nextPath.length > 1) {
        setActiveConnColor(null);
        playSound('pop', muted);
        const solved = Array.from({length: connPuzzle.numColors}, (_, col) => col).every((col) => {
          const path = nextAll[col] || [];
          return path.length >= 2 && layout[path[path.length - 1][0]][path[path.length - 1][1]] === col;
        });
        if (solved) {
          winStage();
          defer(() => {
            const nextSize = score + 1 >= 3 ? 5 : 4;
            const nextPairs = nextSize === 5 ? 4 : 3;
            setConnPuzzle(generateColorConnect(nextSize, nextPairs));
            setConnPaths({});
            setActiveConnColor(null);
            setConnShowHint(false);
          }, 550);
        }
      }
    };
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted text-center">
          Chạm chấm màu rồi chạm ô kề nhau để nối tới chấm cùng màu (chạm lại ô cũ để quay lui).
        </p>
        <div
          className="grid gap-1.5 w-full max-w-[310px]"
          style={{gridTemplateColumns: `repeat(${sz}, minmax(0, 1fr))`}}
        >
          {layout.map((row, r) =>
            row.map((dot, c) => {
              const pathOwner = Object.entries(connPaths).find(([, pts]) =>
                pts.some(([pr, pc]) => pr === r && pc === c),
              );
              const hintOwner = connShowHint ? connPuzzle.solution[0]?.some(([pr, pc]) => pr === r && pc === c) : false;
              const bg = pathOwner ? HUES[Number(pathOwner[0])] : hintOwner ? `${HUES[0]}30` : '#faf8f3';
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleCell(r, c)}
                  style={{backgroundColor: dot >= 0 ? '#faf8f3' : bg}}
                  className="aspect-square rounded-xl border-2 border-ink/20 flex items-center justify-center cursor-pointer"
                >
                  {dot >= 0 && (
                    <span
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 border-ink block transition-transform ${
                        activeConnColor === dot ? 'scale-110' : ''
                      }`}
                      style={{backgroundColor: HUES[dot]}}
                    />
                  )}
                </button>
              );
            }),
          )}
        </div>
        <button
          type="button"
          onClick={() => setConnShowHint((h) => !h)}
          className="px-4 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
        >
          {connShowHint ? 'Ẩn gợi ý' : 'Gợi ý đường màu đỏ'}
        </button>
      </div>
    );
  }

  // 22: Tiny Blocks (infinite guaranteed-solvable procedural 4x4 polyomino tiling!)
  if (num === 22) {
    const pieces = blockPieces;
    const previewCells = new Set<number>();
    let previewValid = false;
    if (hoverCell !== null && !placedPieces.includes(selectedPiece) && pieces[selectedPiece]) {
      const r0 = Math.floor(hoverCell / 4);
      const c0 = hoverCell % 4;
      const coords = pieces[selectedPiece].cells.map(([dr, dc]) => [r0 + dr, c0 + dc]);
      previewValid = coords.every(([r, c]) => r >= 0 && r < 4 && c >= 0 && c < 4 && blockBoard[r * 4 + c] === null);
      coords.forEach(([r, c]) => {
        if (r >= 0 && r < 4 && c >= 0 && c < 4) previewCells.add(r * 4 + c);
      });
    }
    const hintCells = new Set<number>();
    if (showBlockHint && pieces[selectedPiece]) {
      const [ar, ac] = pieces[selectedPiece].anchor;
      pieces[selectedPiece].cells.forEach(([dr, dc]) => {
        hintCells.add((ar + dr) * 4 + (ac + dc));
      });
    }
    const removePiece = (pieceIdx: number) => {
      setBlockBoard((prev) => prev.map((cell) => (cell?.piece === pieceIdx ? null : cell)));
      setPlacedPieces((prev) => prev.filter((i) => i !== pieceIdx));
      setSelectedPiece(pieceIdx);
      playSound('click', muted);
    };
    const tryPlace = (idx: number) => {
      const existing = blockBoard[idx];
      if (existing) {
        removePiece(existing.piece);
        return;
      }
      if (placedPieces.includes(selectedPiece)) return;
      const r0 = Math.floor(idx / 4);
      const c0 = idx % 4;
      const piece = pieces[selectedPiece];
      const coords = piece.cells.map(([dr, dc]) => [r0 + dr, c0 + dc]);
      if (coords.some(([r, c]) => r < 0 || r >= 4 || c < 0 || c >= 4 || blockBoard[r * 4 + c] !== null)) {
        playSound('error', muted);
        return;
      }
      markStart();
      playSound('pop', muted);
      const nextBoard = blockBoard.slice();
      coords.forEach(([r, c]) => {
        nextBoard[r * 4 + c] = {piece: selectedPiece, color: piece.color};
      });
      const nextPlaced = [...placedPieces, selectedPiece];
      setBlockBoard(nextBoard);
      setPlacedPieces(nextPlaced);
      setHoverCell(null);
      setShowBlockHint(false);
      if (nextPlaced.length === pieces.length) {
        winStage();
        defer(() => {
          setBlockPieces(generateTinyBlocks());
          setBlockBoard(Array(16).fill(null));
          setPlacedPieces([]);
          setSelectedPiece(0);
          setShowBlockHint(false);
        }, 550);
      } else {
        const nextIdx = [0, 1, 2, 3].find((i) => !nextPlaced.includes(i));
        if (nextIdx !== undefined) setSelectedPiece(nextIdx);
      }
    };
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted text-center">
          Chọn 1 khối rồi chạm vào khay 4×4 để xếp khít (chạm lại khối đã đặt để gỡ).
        </p>
        <div
          className="grid grid-cols-4 gap-1.5 w-full max-w-[260px]"
          onPointerLeave={() => setHoverCell(null)}
        >
          {blockBoard.map((cell, idx) => {
            const isPreview = !cell && previewCells.has(idx);
            const isHint = !cell && hintCells.has(idx);
            return (
              <button
                key={idx}
                type="button"
                onPointerEnter={() => setHoverCell(idx)}
                onClick={() => tryPlace(idx)}
                style={{
                  backgroundColor: cell
                    ? cell.color
                    : isPreview
                      ? previewValid
                        ? '#a7d7b8'
                        : '#f2b8ad'
                      : isHint
                        ? `${pieces[selectedPiece].color}35`
                        : '#faf8f3',
                }}
                className={`h-14 rounded-lg border-2 cursor-pointer transition-colors ${
                  isHint ? 'border-dashed border-ink' : 'border-ink/20'
                }`}
              />
            );
          })}
        </div>
        <div className="flex flex-wrap justify-center gap-2 mt-1">
          {pieces.map((p, i) => {
            const done = placedPieces.includes(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => (done ? removePiece(i) : setSelectedPiece(i))}
                className={`p-2 rounded-xl border-2 cursor-pointer transition-opacity ${
                  done ? 'opacity-40 border-hairline bg-surface-muted' : selectedPiece === i ? 'border-ink bg-surface' : 'border-hairline bg-surface-muted'
                }`}
              >
                <div className="grid grid-cols-4 gap-0.5 w-14 h-14">
                  {[0, 1, 2, 3].map((r) =>
                    [0, 1, 2, 3].map((c) => {
                      const on = p.cells.some(([dr, dc]) => dr === r && dc === c);
                      return (
                        <div
                          key={`${r}-${c}`}
                          style={{backgroundColor: on ? p.color : 'transparent'}}
                          className="rounded-xs"
                        />
                      );
                    }),
                  )}
                </div>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setShowBlockHint((h) => !h)}
          className="px-4 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
        >
          {showBlockHint ? 'Ẩn gợi ý' : 'Gợi ý vị trí mảnh đang chọn'}
        </button>
      </div>
    );
  }

  // 23: Missing Piece (3x3 pattern matrix)
  if (num === 23) {
    // Row determines shape, col determines color
    const shapes = ['circle', 'square', 'diamond'];
    const rowCols = [0, 1, 2].map((i) => (i + matrixRule) % 3);
    const ansShape = shapes[2];
    const ansColor = HUES[rowCols[2]];
    const options = [
      {shape: shapes[2], color: HUES[rowCols[2]], ok: true},
      {shape: shapes[0], color: HUES[rowCols[2]], ok: false},
      {shape: shapes[2], color: HUES[rowCols[0]], ok: false},
      {shape: shapes[1], color: HUES[rowCols[1]], ok: false},
    ].sort((a, b) => (a.color + a.shape).localeCompare(b.color + b.shape));
    const drawShape = (sh: string, col: string) => (
      <span
        style={{backgroundColor: col}}
        className={`block ${sh === 'circle' ? 'w-9 h-9 rounded-full' : sh === 'square' ? 'w-8 h-8 rounded-md' : 'w-7 h-7 rotate-45'}`}
      />
    );
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-xs text-ink-muted">Quan sát quy luật hàng & cột để tìm ô còn thiếu (?).</p>
        <div className="grid grid-cols-3 gap-2 w-full max-w-[240px]">
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const missing = r === 2 && c === 2;
              return (
                <div
                  key={`${r}-${c}`}
                  className={`h-18 rounded-xl border-2 flex items-center justify-center ${
                    missing ? 'border-dashed border-accent bg-accent/10 font-mono text-2xl font-bold text-accent' : 'border-hairline bg-surface'
                  }`}
                >
                  {missing ? '?' : drawShape(shapes[r], HUES[rowCols[c]])}
                </div>
              );
            }),
          )}
        </div>
        <div className="flex gap-2.5">
          {options.map((o, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (o.shape === ansShape && o.color === ansColor) {
                  winStage();
                  setMatrixRule((m) => (m + 1) % 3);
                } else {
                  playSound('error', muted);
                }
              }}
              className="w-16 h-16 rounded-xl border-2 border-hairline bg-surface hover:border-ink flex items-center justify-center cursor-pointer"
            >
              {drawShape(o.shape, o.color)}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 24: Rotate & Fit (real 3x3 motif frame alignment)
  if (num === 24) {
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">Chạm xoay từng mảnh ghép cho tới khi tất cả vạch đỏ khớp hướng lên trên.</p>
        <div className="grid grid-cols-3 gap-2 w-full max-w-[280px]">
          {angles.map((deg, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                markStart();
                playSound('click', muted);
                setAngles((prev) => prev.map((a, i) => (i === idx ? (a + 90) % 360 : a)));
              }}
              className="h-22 rounded-xl border-2 border-hairline bg-surface hover:border-accent flex items-center justify-center cursor-pointer"
            >
              <svg viewBox="0 0 64 64" className="w-14 h-14 transition-transform duration-150" style={{transform: `rotate(${deg}deg)`}}>
                <rect x="4" y="4" width="56" height="56" rx="10" fill="#f3ece2" stroke="#1a1917" strokeWidth="3" />
                <path d="M12 18 H52" stroke="#e04626" strokeWidth="8" strokeLinecap="round" />
                <circle cx="32" cy="40" r="8" fill="#2d6a54" />
              </svg>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 25: Memory Match (geometric SVG symbols)
  if (num === 25) {
    const icons = ['●', '▲', '◆', '★', '♥', '☾'];
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <div className="grid grid-cols-4 gap-2.5 w-full max-w-[360px]">
          {memDeck.map((val, idx) => {
            const shown = memFlipped.includes(idx) || memMatched.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (shown || memFlipped.length >= 2) return;
                  markStart();
                  playSound('click', muted);
                  const next = [...memFlipped, idx];
                  setMemFlipped(next);
                  if (next.length === 2) {
                    const [a, b] = next;
                    if (memDeck[a] === memDeck[b]) {
                      const nextMatched = [...memMatched, a, b];
                      setMemMatched(nextMatched);
                      setMemFlipped([]);
                      playSound('pop', muted);
                      if (nextMatched.length === memDeck.length) {
                        winStage();
                        defer(resetCurrent, 450);
                      }
                    } else {
                      defer(() => setMemFlipped([]), 550);
                    }
                  }
                }}
                style={{backgroundColor: shown ? HUES[val % HUES.length] : '#2c3a4b'}}
                className="h-18 rounded-xl border-2 border-ink/20 text-white font-display text-2xl font-bold cursor-pointer"
              >
                {shown ? icons[val] : '?'}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 26: Number Order (swap-sort ascending 1..9 with live seconds score)
  if (num === 26) {
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">Chạm 2 ô để đổi chỗ cho tới khi xếp đúng 1 → 9 tăng dần.</p>
        <div className="grid grid-cols-3 gap-2.5 w-full max-w-[280px]">
          {nums.map((nVal, idx) => {
            const inPlace = nVal === idx + 1;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  markStart();
                  if (numPick === null) {
                    setNumPick(idx);
                    playSound('click', muted);
                  } else if (numPick === idx) {
                    setNumPick(null);
                  } else {
                    const next = nums.slice();
                    [next[numPick], next[idx]] = [next[idx], next[numPick]];
                    setNums(next);
                    setNumPick(null);
                    playSound('pop', muted);
                    if (next.every((v, i) => v === i + 1)) {
                      winStage(0, Math.max(1, orderSec));
                      defer(() => {
                        setNums(shuffleUnsorted(Array.from({length: 9}, (_, i) => i + 1)));
                        setOrderSec(0);
                      }, 500);
                    }
                  }
                }}
                className={`h-20 rounded-xl border-2 font-mono text-2xl font-bold cursor-pointer ${
                  numPick === idx
                    ? 'border-ink bg-accent text-white'
                    : inPlace
                      ? 'border-sage bg-sage/20 text-ink'
                      : 'border-hairline bg-surface text-ink'
                }`}
              >
                {nVal}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 27: Mini Maze (BFS-verified solvable maze scaling 7 -> 9 -> 11 + swipe!)
  if (num === 27) {
    const size = mazeGrid.length;
    const move = (dr: number, dc: number) => {
      markStart();
      const nr = mazePos.r + dr;
      const nc = mazePos.c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size || mazeGrid[nr][nc] === 1) {
        playSound('error', muted);
        return;
      }
      playSound('click', muted);
      setMazePos({r: nr, c: nc});
      if (nr === size - 1 && nc === size - 1) {
        winStage();
        const nextSize = score + 1 >= 4 ? 11 : score + 1 >= 2 ? 9 : 7;
        defer(() => {
          setMazeGrid(generateSolvableMaze(nextSize).grid);
          setMazePos({r: 0, c: 0});
        }, 300);
      }
    };
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">Mê cung {size}×{size} — vuốt trực tiếp hoặc dùng mũi tên tới ô xanh.</p>
        <div
          className="grid gap-0.5 w-full max-w-[300px] bg-surface-muted p-1.5 rounded-xl border border-hairline touch-none select-none cursor-grab active:cursor-grabbing"
          style={{gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`}}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            mazeSwipeRef.current = {x: e.clientX, y: e.clientY};
          }}
          onPointerUp={(e) => {
            const st = mazeSwipeRef.current;
            mazeSwipeRef.current = null;
            if (!st) return;
            const dx = e.clientX - st.x;
            const dy = e.clientY - st.y;
            if (Math.hypot(dx, dy) < 16) return;
            if (Math.abs(dx) > Math.abs(dy)) move(0, dx > 0 ? 1 : -1);
            else move(dy > 0 ? 1 : -1, 0);
          }}
          onPointerCancel={() => {
            mazeSwipeRef.current = null;
          }}
        >
          {mazeGrid.map((row, r) =>
            row.map((cell, c) => {
              const isPlayer = mazePos.r === r && mazePos.c === c;
              const isGoal = r === size - 1 && c === size - 1;
              return (
                <div
                  key={`${r}-${c}`}
                  className={`aspect-square rounded-xs flex items-center justify-center ${
                    cell === 1 ? 'bg-[#2c3a4b]' : isGoal ? 'bg-sage/40 border border-sage' : 'bg-surface'
                  }`}
                >
                  {isPlayer && <span className="w-4/5 h-4/5 rounded-full bg-accent block" />}
                </div>
              );
            }),
          )}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <div />
          <button type="button" onClick={() => move(-1, 0)} className="px-4 py-2 rounded-lg bg-surface border border-hairline cursor-pointer">↑</button>
          <div />
          <button type="button" onClick={() => move(0, -1)} className="px-4 py-2 rounded-lg bg-surface border border-hairline cursor-pointer">←</button>
          <button type="button" onClick={() => move(1, 0)} className="px-4 py-2 rounded-lg bg-surface border border-hairline cursor-pointer">↓</button>
          <button type="button" onClick={() => move(0, 1)} className="px-4 py-2 rounded-lg bg-surface border border-hairline cursor-pointer">→</button>
        </div>
      </div>
    );
  }

  // 28: Color Crush (real flood-fill cluster smash with gravity!)
  if (num === 28) {
    const N = 5;
    const smash = (startIdx: number) => {
      const targetColor = crushGrid[startIdx];
      const visited = new Set<number>([startIdx]);
      const stack = [startIdx];
      while (stack.length > 0) {
        const cur = stack.pop()!;
        const r = Math.floor(cur / N);
        const c = cur % N;
        const neigh = [
          r > 0 ? cur - N : -1,
          r < N - 1 ? cur + N : -1,
          c > 0 ? cur - 1 : -1,
          c < N - 1 ? cur + 1 : -1,
        ];
        for (const nb of neigh) {
          if (nb >= 0 && !visited.has(nb) && crushGrid[nb] === targetColor) {
            visited.add(nb);
            stack.push(nb);
          }
        }
      }
      if (visited.size < 2) {
        playSound('error', muted);
        return;
      }
      const next = crushGrid.slice();
      for (let c = 0; c < N; c++) {
        const colVals: number[] = [];
        for (let r = N - 1; r >= 0; r--) {
          if (!visited.has(r * N + c)) colVals.push(next[r * N + c]);
        }
        while (colVals.length < N) colVals.push(Math.floor(Math.random() * 4));
        for (let r = N - 1, k = 0; r >= 0; r--, k++) next[r * N + c] = colVals[k];
      }
      // Prevent deadlock when no >=2 cluster exists
      setCrushGrid(hasCrushMove(next, N) ? next : makeCrushBoard(N));
      winStage(visited.size);
    };
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">Chạm cụm từ 2 khối cùng màu liền kề trở lên để phá vỡ!</p>
        <div className="grid grid-cols-5 gap-1.5 w-full max-w-[300px]">
          {crushGrid.map((cIdx, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => smash(idx)}
              style={{backgroundColor: HUES[cIdx]}}
              className="h-14 rounded-xl border-2 border-ink/20 cursor-pointer active:scale-90 transition-transform"
            />
          ))}
        </div>
      </div>
    );
  }

  // 29: Size Matters
  if (num === 29) {
    const diff = Math.max(4, 14 - Math.floor(score / 2));
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">Tìm hình tròn có kích thước khác biệt nhẹ trong nhóm.</p>
        <div className="grid grid-cols-3 gap-3 w-full max-w-[290px]">
          {Array.from({length: 9}, (_, idx) => {
            const isOdd = idx === oddIdx;
            const sz = isOdd ? 34 + diff : 34;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (isOdd) {
                    winStage();
                    setOddIdx(Math.floor(Math.random() * 9));
                  } else {
                    playSound('error', muted);
                  }
                }}
                className="h-22 rounded-xl border-2 border-hairline bg-surface flex items-center justify-center cursor-pointer"
              >
                <span style={{width: `${sz}px`, height: `${sz}px`}} className="rounded-full bg-sage block" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 30: Ball Path (procedural stone walls + guaranteed >=2 bounce mirror solution!)
  if (num === 30) {
    const sz = ballPuzzle.size;
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted text-center">{ballMsg}</p>
        <div
          className="grid gap-1.5 w-full max-w-[300px]"
          style={{gridTemplateColumns: `repeat(${sz}, minmax(0, 1fr))`}}
        >
          {ramps.map((val, idx) => {
            const r = Math.floor(idx / sz);
            const c = idx % sz;
            const isStart = r === 0 && c === 0;
            const isGoal = r === sz - 1 && c === sz - 1;
            const isWall = val === 'wall';
            const hasBall = ballState && ballState.r === r && ballState.c === c;
            return (
              <button
                key={idx}
                type="button"
                disabled={isWall}
                onClick={() => {
                  if (isStart || isGoal || isWall || ballState?.active) return;
                  playSound('click', muted);
                  setRamps((prev) =>
                    prev.map((v, i) => (i === idx ? (v === 'none' ? '\\' : v === '\\' ? '/' : 'none') : v)),
                  );
                }}
                className={`aspect-square rounded-xl border-2 flex items-center justify-center font-mono text-2xl font-bold ${
                  isWall
                    ? 'bg-[#2c3a4b] border-ink text-white cursor-not-allowed'
                    : isStart
                      ? 'bg-accent/15 border-accent text-accent'
                      : isGoal
                        ? 'bg-sage/25 border-sage text-sage'
                        : 'bg-surface border-hairline text-ink cursor-pointer hover:border-accent'
                }`}
              >
                {hasBall ? (
                  <span className="w-7 h-7 rounded-full bg-accent border-2 border-ink block" />
                ) : val === '/' ? (
                  '/'
                ) : val === '\\' ? (
                  '\\'
                ) : isStart ? (
                  '→'
                ) : isGoal ? (
                  '★'
                ) : (
                  ''
                )}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={Boolean(ballState?.active)}
            onClick={() => {
              markStart();
              setBallMsg('Bóng đang lăn...');
              setBallState({r: 0, c: 0, dr: 0, dc: 1, active: true});
            }}
            className="px-6 py-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
          >
            Thả bóng
          </button>
          <button
            type="button"
            onClick={() => {
              const hintIdx = ballPuzzle.solutionMirrors.findIndex((m, i) => m !== 'none' && ramps[i] !== m);
              if (hintIdx >= 0) {
                setRamps((prev) => prev.map((v, i) => (i === hintIdx ? ballPuzzle.solutionMirrors[hintIdx] : v)));
                setBallMsg('Đã gợi ý 1 gương đúng hướng!');
                playSound('pop', muted);
              }
            }}
            className="px-4 py-2 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
          >
            Gợi ý 1 gương
          </button>
        </div>
      </div>
    );
  }

  // 31: Pipe Puzzle (procedural 4x4 -> 5x5 guaranteed-solvable water-flow pipes!)
  if (num === 31) {
    const n = pipeData.baseMasks.length;
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted text-center">
          Xoay ống ({n}×{n}) để nước xanh chảy từ cửa vào trái trên sang cửa ra phải dưới.
        </p>
        <div
          className="grid gap-1.5 w-full max-w-[310px] bg-surface-muted p-2 rounded-xl border border-hairline"
          style={{gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`}}
        >
          {pipeData.baseMasks.map((row, r) =>
            row.map((baseMask, c) => {
              const mask = rotatePipeMask(baseMask, pipeRots[r]?.[c] ?? 0);
              const wet = pipeFlow[r]?.[c];
              const col = wet ? '#2e86c1' : '#8d99a6';
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => {
                    markStart();
                    playSound('click', muted);
                    setPipeRots((prev) =>
                      prev.map((rw, ri) => rw.map((v, ci) => (ri === r && ci === c ? (v + 1) % 4 : v))),
                    );
                  }}
                  className="aspect-square rounded-lg bg-surface border border-hairline cursor-pointer p-0 overflow-hidden"
                >
                  <svg viewBox="0 0 60 60" className="w-full h-full">
                    <circle cx="30" cy="30" r="8" fill={col} />
                    {(mask & 1) !== 0 && <rect x="23" y="0" width="14" height="30" fill={col} />}
                    {(mask & 2) !== 0 && <rect x="30" y="23" width="30" height="14" fill={col} />}
                    {(mask & 4) !== 0 && <rect x="23" y="30" width="14" height="30" fill={col} />}
                    {(mask & 8) !== 0 && <rect x="0" y="23" width="30" height="14" fill={col} />}
                  </svg>
                </button>
              );
            }),
          )}
        </div>
      </div>
    );
  }

  // 32: Perfect Fit (cavity silhouette + 4 piece choices)
  if (num === 32) {
    const target = FIT_SHAPES[fitSeed];
    const choices = [
      fitSeed,
      (fitSeed + 1) % FIT_SHAPES.length,
      (fitSeed + 2) % FIT_SHAPES.length,
      (fitSeed + 3) % FIT_SHAPES.length,
    ].sort((a, b) => FIT_SHAPES[a].name.localeCompare(FIT_SHAPES[b].name));
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-xs text-ink-muted">Chọn mảnh ghép vừa khít với khuôn rỗng bên trên.</p>
        <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-ink bg-surface-muted p-3">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <path d={target.path} fill="#d6d0c4" stroke="#1a1917" strokeWidth="3" strokeDasharray="5 4" />
          </svg>
        </div>
        <div className="grid grid-cols-4 gap-2.5">
          {choices.map((ci) => (
            <button
              key={ci}
              type="button"
              onClick={() => {
                if (ci === fitSeed) {
                  winStage();
                  setFitSeed((s) => (s + 1 + Math.floor(Math.random() * (FIT_SHAPES.length - 1))) % FIT_SHAPES.length);
                } else {
                  playSound('error', muted);
                }
              }}
              className="w-18 h-18 rounded-xl border-2 border-hairline bg-surface hover:border-accent p-2.5 cursor-pointer"
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <path d={FIT_SHAPES[ci].path} fill={HUES[ci % HUES.length]} stroke="#1a1917" strokeWidth="3" />
              </svg>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 33: Flip Finder (horizontally mirrored asymmetric glyph)
  if (num === 33) {
    const glyphs = ['F', 'R', 'P', 'G', 'L', 'K'];
    const g = glyphs[score % glyphs.length];
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">Tìm duy nhất ký tự bị lật ngược trái-phải.</p>
        <div className="grid grid-cols-3 gap-3 w-full max-w-[290px]">
          {Array.from({length: 9}, (_, idx) => {
            const isOdd = idx === oddIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (isOdd) {
                    winStage();
                    setOddIdx(Math.floor(Math.random() * 9));
                  } else {
                    playSound('error', muted);
                  }
                }}
                className="h-22 rounded-xl border-2 border-hairline bg-surface hover:border-accent flex items-center justify-center cursor-pointer"
              >
                <span
                  style={{transform: isOdd ? 'scaleX(-1)' : 'none'}}
                  className="font-display text-4xl font-bold text-ink inline-block"
                >
                  {g}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 34: Mirror Match
  if (num === 34) {
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <p className="text-xs text-ink-muted mb-3">Chạm bên phải để tô đối xứng theo mẫu bên trái.</p>
        <div className="flex items-center gap-5">
          <div className="grid grid-cols-3 gap-1.5">
            {mirrorTarget.map((on, idx) => (
              <div
                key={idx}
                className={`w-11 h-11 rounded-md border ${on ? 'bg-sage border-ink' : 'bg-surface border-hairline'}`}
              />
            ))}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {mirrorMine.map((on, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  markStart();
                  playSound('click', muted);
                  setMirrorMine((prev) => prev.map((v, i) => (i === idx ? !v : v)));
                }}
                className={`w-11 h-11 rounded-md border cursor-pointer ${on ? 'bg-accent border-ink' : 'bg-surface border-hairline'}`}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 35: Color Spectrum
  if (num === 35) {
    const shades = ['#f6dfd8', '#efb8aa', '#e68b76', '#e04626', '#9e2810'];
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-xs text-ink-muted">Chạm 2 ô để đổi chỗ sao cho màu đi từ sáng đến tối.</p>
        <div className="flex items-center gap-2">
          {spectrum.map((val, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                markStart();
                if (specPick === null) {
                  setSpecPick(idx);
                } else {
                  const next = spectrum.slice();
                  [next[specPick], next[idx]] = [next[idx], next[specPick]];
                  setSpectrum(next);
                  setSpecPick(null);
                  playSound('click', muted);
                  if (next.every((v, i) => v === i)) {
                    winStage();
                    defer(resetCurrent, 400);
                  }
                }
              }}
              style={{backgroundColor: shades[val]}}
              className={`w-14 h-28 rounded-xl border-2 cursor-pointer ${
                specPick === idx ? 'border-ink scale-105' : 'border-ink/20'
              }`}
            />
          ))}
        </div>
      </div>
    );
  }

  // 36: Spot the Mistake (6 equations, find the 1 wrong one)
  if (num === 36) {
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">Tìm duy nhất một phép tính bị SAI kết quả bên dưới!</p>
        <div className="grid grid-cols-2 gap-2.5 w-full max-w-[340px]">
          {eqRows.map((row, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (row.wrong) {
                  winStage();
                  setEqRows(makeEquationTable());
                } else {
                  playSound('error', muted);
                }
              }}
              className="py-4 rounded-xl border-2 border-hairline bg-surface hover:border-accent font-mono text-base font-bold text-ink cursor-pointer"
            >
              {row.text}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 37: Shape Builder (pick the exact primitives that compose target object)
  if (num === 37) {
    const target = SHAPE_TARGETS[builderLevel % SHAPE_TARGETS.length];
    const pool = [
      {id: 'triangle', label: 'Tam giác'},
      {id: 'square', label: 'Vuông'},
      {id: 'circle', label: 'Tròn'},
      {id: 'rect', label: 'Chữ nhật'},
    ];
    const check = (next: string[]) => {
      const a = [...next].sort().join(',');
      const b = [...target.need].sort().join(',');
      if (a === b) {
        winStage();
        defer(() => {
          setBuilderLevel((l) => l + 1);
          setPickedShapes([]);
        }, 400);
      } else if (next.length >= target.need.length) {
        playSound('error', muted);
        setPickedShapes([]);
      }
    };
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-sm font-semibold text-ink">Chọn đúng 2 hình ghép thành: {target.name}</p>
        <div className="flex gap-2 min-h-[3.5rem] items-center">
          {pickedShapes.length === 0 ? (
            <span className="text-xs text-ink-muted">Chưa chọn mảnh nào</span>
          ) : (
            pickedShapes.map((p, i) => (
              <span key={i} className="px-3 py-1.5 rounded-lg bg-sage text-white text-xs font-semibold">
                {pool.find((x) => x.id === p)?.label}
              </span>
            ))
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 w-full max-w-[300px]">
          {pool.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                markStart();
                playSound('click', muted);
                const next = [...pickedShapes, s.id];
                setPickedShapes(next);
                check(next);
              }}
              className="py-4 rounded-xl border-2 border-hairline bg-surface hover:border-accent font-semibold text-sm text-ink cursor-pointer"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 38: No Crossing (procedural planar graph untangle scaling 5 -> 6 -> 7 nodes!)
  if (num === 38) {
    const n = nodeOrder.length;
    const slots = makeNoCrossingSlots(n);
    const edges = ncPuzzle.edges;
    const posOf = (node: number) => slots[nodeOrder.indexOf(node)];
    const crossings = countEdgeCrossings(n, nodeOrder, edges, slots);
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted text-center">
          Chạm 2 điểm để đổi chỗ sao cho không còn dây cắt nhau (còn <strong className="text-accent">{crossings}</strong> giao cắt).
        </p>
        <svg viewBox="0 0 260 240" className="w-full max-w-[280px] rounded-xl bg-surface border border-hairline">
          {edges.map(([a, b], i) => {
            const p1 = posOf(a);
            const p2 = posOf(b);
            return (
              <line
                key={i}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={crossings === 0 ? '#2d6a54' : '#e04626'}
                strokeWidth="4"
              />
            );
          })}
          {Array.from({length: n}, (_, node) => {
            const p = posOf(node);
            const picked = nodePick === node;
            return (
              <g
                key={node}
                className="cursor-pointer"
                onClick={() => {
                  markStart();
                  if (nodePick === null) {
                    setNodePick(node);
                    playSound('click', muted);
                  } else if (nodePick === node) {
                    setNodePick(null);
                  } else {
                    const next = nodeOrder.slice();
                    const i1 = next.indexOf(nodePick);
                    const i2 = next.indexOf(node);
                    [next[i1], next[i2]] = [next[i2], next[i1]];
                    setNodeOrder(next);
                    setNodePick(null);
                    playSound('pop', muted);
                    if (countEdgeCrossings(n, next, edges, slots) === 0) {
                      winStage();
                      const nextN = score + 1 >= 4 ? 7 : score + 1 >= 2 ? 6 : 5;
                      defer(() => {
                        const np = generateNoCrossing(nextN);
                        setNcPuzzle(np);
                        setNodeOrder(np.initialOrder.slice());
                      }, 650);
                    }
                  }
                }}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={picked ? 19 : 15}
                  fill={picked ? '#e04626' : '#2c3a4b'}
                  stroke="#1a1917"
                  strokeWidth="2.5"
                />
                <text x={p.x} y={p.y + 5} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700">
                  {node + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  // 39: Math Minute (60s rapid-fire)
  if (num === 39) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        {mathTime <= 0 ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <p className="font-display text-2xl font-bold text-ink">Hết giờ! Đúng {score} câu.</p>
            <button
              type="button"
              onClick={resetCurrent}
              className="px-6 py-2.5 rounded-lg bg-accent text-white font-semibold cursor-pointer"
            >
              Chơi lại 60s
            </button>
          </div>
        ) : (
          <>
            <div className="font-display text-4xl font-bold text-ink">{mathQ.q}</div>
            <div className="grid grid-cols-2 gap-3 w-full max-w-[300px]">
              {mathQ.opts.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    markStart();
                    if (opt === mathQ.ans) {
                      winStage();
                      setMathQ(makeMath(true));
                    } else {
                      playSound('error', muted);
                    }
                  }}
                  className="py-4 rounded-xl border-2 border-hairline bg-surface hover:border-accent font-mono text-xl font-bold text-ink cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  // 40: Shadow Guess (real black silhouette SVG + 4 labeled choices)
  const target = SHADOW_ITEMS[shadowIdx];
  const shadowChoices = [
    shadowIdx,
    (shadowIdx + 1) % SHADOW_ITEMS.length,
    (shadowIdx + 2) % SHADOW_ITEMS.length,
    (shadowIdx + 3) % SHADOW_ITEMS.length,
  ].sort((a, b) => SHADOW_ITEMS[a].name.localeCompare(SHADOW_ITEMS[b].name));

  return (
    <div className="w-full flex flex-col items-center gap-4">
      {header}
      <p className="text-xs text-ink-muted">Nhìn bóng đen bên dưới và đoán đúng tên hình gốc!</p>
      <div className="w-40 h-40 rounded-2xl border-2 border-hairline bg-surface p-4 flex items-center justify-center">
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <path d={target.path} fill="#1a1917" />
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-2.5 w-full max-w-[320px]">
        {shadowChoices.map((ci) => (
          <button
            key={ci}
            type="button"
            onClick={() => {
              if (ci === shadowIdx) {
                winStage();
                setShadowIdx((s) => (s + 1 + Math.floor(Math.random() * (SHADOW_ITEMS.length - 1))) % SHADOW_ITEMS.length);
              } else {
                playSound('error', muted);
              }
            }}
            className="py-3 rounded-xl border-2 border-hairline bg-surface hover:border-accent font-semibold text-sm text-ink cursor-pointer"
          >
            {SHADOW_ITEMS[ci].name}
          </button>
        ))}
      </div>
    </div>
  );
}
