import {useCallback, useEffect, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../lib/sound';
import type {MiniGameProps} from '../types';

type Player = 1 | 2;
type Grid = Array<Array<Player | 0>>;
type Mode = 'pvp' | 'bot';

const ROWS = 6;
const COLS = 7;

function makeGrid(): Grid {
  return Array.from({length: ROWS}, () => Array(COLS).fill(0));
}

function getDropRow(grid: Grid, col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (grid[r][col] === 0) return r;
  }
  return -1;
}

function checkConnectFour(grid: Grid): {winner: Player; cells: Array<[number, number]>} | null {
  const dirs: Array<[number, number]> = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = grid[r][c];
      if (p === 0) continue;
      for (const [dr, dc] of dirs) {
        const cells: Array<[number, number]> = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || grid[nr][nc] !== p) break;
          cells.push([nr, nc]);
        }
        if (cells.length === 4) return {winner: p, cells};
      }
    }
  }
  return null;
}

function pickBotCol(grid: Grid): number {
  const validCols: number[] = [];
  for (let c = 0; c < COLS; c++) {
    if (getDropRow(grid, c) >= 0) validCols.push(c);
  }
  if (validCols.length === 0) return -1;

  // Immediate win for bot (2) or block player (1)
  for (const player of [2, 1] as const) {
    for (const col of validCols) {
      const r = getDropRow(grid, col);
      const copy = grid.map((row) => [...row]);
      copy[r][col] = player;
      if (checkConnectFour(copy)) return col;
    }
  }

  // Prefer center columns
  const scored = validCols.map((col) => ({
    col,
    score: -Math.abs(col - 3) + Math.random() * 1.2,
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored[0].col;
}

interface ConnectFourGameProps extends MiniGameProps {
  defaultMode?: Mode;
  playerLabels?: [string, string];
  onTournamentFinish?: (winnerSlot: 0 | 1 | 'draw') => void;
}

export function ConnectFourGame({
  muted,
  onScore,
  onPlayStart,
  defaultMode,
  playerLabels,
  onTournamentFinish,
}: ConnectFourGameProps) {
  const [mode, setMode] = useState<Mode>(defaultMode ?? 'pvp');
  const [started, setStarted] = useState(() => Boolean(playerLabels));
  const [grid, setGrid] = useState<Grid>(() => makeGrid());
  const [turn, setTurn] = useState<Player>(1);
  const [result, setResult] = useState<{winner: Player | 'draw'; cells: Array<[number, number]>} | null>(null);
  const [scores, setScores] = useState({1: 0, 2: 0});
  const [thinking, setThinking] = useState(false);

  const startGame = useCallback(
    (nextMode: Mode = mode) => {
      setMode(nextMode);
      setGrid(makeGrid());
      setTurn(1);
      setResult(null);
      setThinking(false);
      setStarted(true);
      onPlayStart();
      playSound('click', muted);
    },
    [mode, muted, onPlayStart],
  );

  const dropInCol = useCallback(
    (col: number, player: Player, currentGrid: Grid) => {
      const r = getDropRow(currentGrid, col);
      if (r < 0 || result) return;
      const next = currentGrid.map((row) => [...row]);
      next[r][col] = player;
      setGrid(next);
      playSound('pop', muted);

      const win = checkConnectFour(next);
      if (win) {
        const nextWinnerScore = scores[win.winner] + 1;
        setResult({winner: win.winner, cells: win.cells});
        setScores((prev) => ({...prev, [win.winner]: prev[win.winner] + 1}));
        if (win.winner === 1) onScore(nextWinnerScore, 'higher');
        onTournamentFinish?.(win.winner === 1 ? 0 : 1);
        playSound('win', muted);
        return;
      }

      const full = next[0].every((cell) => cell !== 0);
      if (full) {
        setResult({winner: 'draw', cells: []});
        onTournamentFinish?.('draw');
        playSound('error', muted);
        return;
      }

      setTurn(player === 1 ? 2 : 1);
    },
    [muted, onScore, onTournamentFinish, result, scores],
  );

  useEffect(() => {
    if (!started || mode !== 'bot' || turn !== 2 || result) return;
    setThinking(true);
    const timer = window.setTimeout(() => {
      const col = pickBotCol(grid);
      setThinking(false);
      if (col >= 0) dropInCol(col, 2, grid);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [started, mode, turn, result, grid, dropInCol]);

  if (!started) {
    return (
      <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
        <div className="flex gap-2 mb-5">
          <span className="w-10 h-10 rounded-full bg-accent border-2 border-ink" />
          <span className="w-10 h-10 rounded-full bg-amber-warm border-2 border-ink" />
          <span className="w-10 h-10 rounded-full bg-accent border-2 border-ink" />
          <span className="w-10 h-10 rounded-full bg-amber-warm border-2 border-ink" />
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2">
          Nối 4 (Connect Four)
        </h3>
        <p className="text-ink-muted max-w-md mb-6 leading-relaxed">
          Lần lượt thả quân vào các cột. Ai nối liền 4 quân cùng màu theo hàng ngang, dọc hoặc chéo trước sẽ thắng.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => startGame('pvp')}
            className="px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer whitespace-nowrap"
          >
            2 người cùng máy
          </button>
          <button
            type="button"
            onClick={() => startGame('bot')}
            className="px-6 py-3 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-ink font-semibold cursor-pointer whitespace-nowrap"
          >
            Chơi với máy
          </button>
        </div>
      </div>
    );
  }

  const winSet = new Set((result?.cells || []).map(([r, c]) => `${r},${c}`));

  return (
    <div className="flex flex-col items-center w-full py-2 select-none">
      <div className="w-full max-w-md flex items-center justify-between border-b border-hairline pb-3 mb-4 text-sm">
        <div className="flex items-center gap-2 tabular-nums">
          <span className="w-3.5 h-3.5 rounded-full bg-accent border border-ink" />
          <span className="text-ink">{playerLabels?.[0] || 'Đỏ'}: <strong className="font-mono">{scores[1]}</strong></span>
        </div>

        <span className="font-medium text-ink">
          {result
            ? result.winner === 'draw'
              ? 'Hòa nhau!'
              : result.winner === 1
                ? `${playerLabels?.[0] || 'Quân Đỏ'} thắng!`
                : `${playerLabels?.[1] || 'Quân Vàng'} thắng!`
            : thinking
              ? 'Máy đang tính...'
              : `Lượt ${turn === 1 ? playerLabels?.[0] || 'quân Đỏ' : playerLabels?.[1] || 'quân Vàng'}`}
        </span>

        <div className="flex items-center gap-2 tabular-nums">
          <span className="text-ink">{playerLabels?.[1] || 'Vàng'}: <strong className="font-mono">{scores[2]}</strong></span>
          <span className="w-3.5 h-3.5 rounded-full bg-amber-warm border border-ink" />
        </div>
      </div>

      {/* Board */}
      <div className="w-full max-w-[420px] rounded-xl bg-slate-ink border-2 border-ink p-2.5">
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({length: COLS}, (_, col) => {
            const full = grid[0][col] !== 0;
            return (
              <div key={col} className="flex flex-col gap-1.5">
                <button
                  type="button"
                  disabled={full || Boolean(result) || thinking}
                  onClick={() => dropInCol(col, turn, grid)}
                  aria-label={`Thả vào cột ${col + 1}`}
                  className="flex flex-col gap-1.5 cursor-pointer disabled:cursor-default group focus-visible:outline-none"
                >
                  {Array.from({length: ROWS}, (_, row) => {
                    const cell = grid[row][col];
                    const isWin = winSet.has(`${row},${col}`);
                    return (
                      <div
                        key={row}
                        className={`w-full aspect-square rounded-full border-2 transition-transform ${
                          cell === 1
                            ? 'bg-accent border-ink animate-pop-in'
                            : cell === 2
                              ? 'bg-amber-warm border-ink animate-pop-in'
                              : 'bg-paper/90 border-ink/40 group-hover:bg-paper'
                        } ${isWin ? 'ring-3 ring-white' : ''}`}
                      />
                    );
                  })}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => startGame(mode)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          Ván mới
        </button>
        <button
          type="button"
          onClick={() => setStarted(false)}
          className="px-4 py-2.5 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-sm font-medium text-ink cursor-pointer whitespace-nowrap"
        >
          Đổi chế độ
        </button>
      </div>
    </div>
  );
}
