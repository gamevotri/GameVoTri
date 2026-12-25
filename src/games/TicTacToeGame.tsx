import {useCallback, useEffect, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../lib/sound';
import type {MiniGameProps} from '../types';

type Cell = 'X' | 'O' | null;
type Mode = 'pvp' | 'bot';
type BoardSize = 3 | 9;

function checkWin(board: Cell[], size: BoardSize): {winner: 'X' | 'O'; line: number[]} | null {
  const needed = size === 3 ? 3 : 5;
  const dirs: Array<[number, number]> = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const player = board[r * size + c];
      if (!player) continue;
      for (const [dr, dc] of dirs) {
        const line: number[] = [r * size + c];
        for (let k = 1; k < needed; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) break;
          if (board[nr * size + nc] !== player) break;
          line.push(nr * size + nc);
        }
        if (line.length === needed) {
          return {winner: player, line};
        }
      }
    }
  }
  return null;
}

function scorePositionForBot(board: Cell[], size: BoardSize, idx: number, player: 'X' | 'O'): number {
  const r = Math.floor(idx / size);
  const c = idx % size;
  const dirs: Array<[number, number]> = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];
  let total = 0;

  for (const [dr, dc] of dirs) {
    let count = 1;
    for (const sign of [-1, 1]) {
      for (let k = 1; k < (size === 3 ? 3 : 5); k++) {
        const nr = r + dr * k * sign;
        const nc = c + dc * k * sign;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) break;
        if (board[nr * size + nc] === player) count++;
        else break;
      }
    }
    total += count * count * count;
  }
  return total;
}

function pickBotMove(board: Cell[], size: BoardSize): number {
  const empty: number[] = [];
  board.forEach((cell, i) => {
    if (!cell) empty.push(i);
  });
  if (empty.length === 0) return -1;

  // Immediate win or block
  for (const player of ['O', 'X'] as const) {
    for (const idx of empty) {
      const next = [...board];
      next[idx] = player;
      if (checkWin(next, size)) return idx;
    }
  }

  // Center bias + heuristic
  const center = Math.floor(size / 2);
  let bestIdx = empty[0];
  let bestScore = -1;
  for (const idx of empty) {
    const r = Math.floor(idx / size);
    const c = idx % size;
    const dist = Math.abs(r - center) + Math.abs(c - center);
    const score =
      scorePositionForBot(board, size, idx, 'O') * 1.15 +
      scorePositionForBot(board, size, idx, 'X') +
      Math.max(0, size - dist) * 0.5;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  }
  return bestIdx;
}

interface TicTacToeGameProps extends MiniGameProps {
  defaultMode?: Mode;
  playerLabels?: [string, string];
  onTournamentFinish?: (winnerSlot: 0 | 1 | 'draw') => void;
}

export function TicTacToeGame({
  muted,
  onScore,
  onPlayStart,
  defaultMode,
  playerLabels,
  onTournamentFinish,
}: TicTacToeGameProps) {
  const [boardSize, setBoardSize] = useState<BoardSize>(3);
  const [mode, setMode] = useState<Mode>(defaultMode ?? 'pvp');
  const [started, setStarted] = useState(() => Boolean(playerLabels));
  const [board, setBoard] = useState<Cell[]>(() => Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [scores, setScores] = useState({X: 0, O: 0});
  const [result, setResult] = useState<{winner: 'X' | 'O' | 'draw'; line: number[]} | null>(null);
  const [botThinking, setBotThinking] = useState(false);

  const resetBoard = useCallback(
    (nextSize: BoardSize = boardSize, nextMode: Mode = mode) => {
      setBoardSize(nextSize);
      setMode(nextMode);
      setBoard(Array(nextSize * nextSize).fill(null));
      setTurn('X');
      setResult(null);
      setBotThinking(false);
      setStarted(true);
      onPlayStart();
      playSound('click', muted);
    },
    [boardSize, mode, muted, onPlayStart],
  );

  const applyMove = useCallback(
    (idx: number, player: 'X' | 'O', currentBoard: Cell[]) => {
      if (currentBoard[idx] || result) return;
      const next = [...currentBoard];
      next[idx] = player;
      setBoard(next);
      playSound('pop', muted);

      const win = checkWin(next, boardSize);
      if (win) {
        const nextWinnerScore = scores[win.winner] + 1;
        setResult({winner: win.winner, line: win.line});
        setScores((prev) => ({...prev, [win.winner]: prev[win.winner] + 1}));
        if (win.winner === 'X') onScore(nextWinnerScore, 'higher');
        onTournamentFinish?.(win.winner === 'X' ? 0 : 1);
        playSound('win', muted);
        return;
      }

      if (next.every((c) => c !== null)) {
        setResult({winner: 'draw', line: []});
        onTournamentFinish?.('draw');
        playSound('error', muted);
        return;
      }

      setTurn(player === 'X' ? 'O' : 'X');
    },
    [boardSize, muted, onScore, onTournamentFinish, result, scores],
  );

  // Bot turn
  useEffect(() => {
    if (!started || mode !== 'bot' || turn !== 'O' || result) return;
    setBotThinking(true);
    const timer = window.setTimeout(() => {
      const move = pickBotMove(board, boardSize);
      setBotThinking(false);
      if (move >= 0) {
        applyMove(move, 'O', board);
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [started, mode, turn, result, board, boardSize, applyMove]);

  if (!started) {
    return (
      <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
        <div className="grid grid-cols-3 gap-1.5 w-28 mb-5">
          {['X', '', 'O', '', 'X', '', 'O', '', 'X'].map((mark, i) => (
            <div
              key={i}
              className="aspect-square rounded-md bg-surface border border-hairline flex items-center justify-center font-display font-bold text-lg"
            >
              <span className={mark === 'X' ? 'text-accent' : 'text-slate-ink'}>{mark}</span>
            </div>
          ))}
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2">
          Cờ Caro / X O
        </h3>
        <p className="text-ink-muted max-w-md mb-6 leading-relaxed">
          Chơi 2 người ngay trên cùng màn hình hoặc đấu thử với máy. Chọn bảng X O 3×3 nhanh gọn hoặc Caro 9×9 (5 quân liên tiếp).
        </p>

        <div className="flex flex-wrap justify-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setMode('pvp')}
            className={`px-4 py-2 text-sm font-medium rounded-lg border cursor-pointer transition-colors ${
              mode === 'pvp'
                ? 'bg-ink text-white border-ink'
                : 'bg-surface text-ink border-hairline hover:bg-surface-muted'
            }`}
          >
            2 người cùng máy
          </button>
          <button
            type="button"
            onClick={() => setMode('bot')}
            className={`px-4 py-2 text-sm font-medium rounded-lg border cursor-pointer transition-colors ${
              mode === 'bot'
                ? 'bg-ink text-white border-ink'
                : 'bg-surface text-ink border-hairline hover:bg-surface-muted'
            }`}
          >
            Chơi với máy
          </button>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => resetBoard(3, mode)}
            className="px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer whitespace-nowrap"
          >
            Chơi X O (3×3)
          </button>
          <button
            type="button"
            onClick={() => resetBoard(9, mode)}
            className="px-6 py-3 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-ink font-semibold cursor-pointer whitespace-nowrap"
          >
            Chơi Caro (9×9)
          </button>
        </div>
      </div>
    );
  }

  const winSet = new Set(result?.line || []);

  return (
    <div className="flex flex-col items-center w-full py-2 select-none">
      {/* Compact Score & Turn HUD */}
      <div className="w-full max-w-md flex items-center justify-between border-b border-hairline pb-3 mb-4 text-sm">
        <div className="tabular-nums">
          <span className="font-bold text-accent mr-1.5">{playerLabels?.[0] || 'X'}</span>
          <strong className="font-mono text-lg text-ink">{scores.X}</strong>
        </div>

        <div className="text-center font-medium text-ink">
          {result
            ? result.winner === 'draw'
              ? 'Hòa nhau!'
              : `${result.winner === 'X' ? playerLabels?.[0] || 'X' : playerLabels?.[1] || 'O'} chiến thắng!`
            : botThinking
              ? 'Máy đang tính...'
              : `Lượt của ${turn === 'X' ? playerLabels?.[0] || 'X' : playerLabels?.[1] || 'O'}`}
        </div>

        <div className="tabular-nums">
          <strong className="font-mono text-lg text-ink mr-1.5">{scores.O}</strong>
          <span className="font-bold text-slate-ink">
            {playerLabels?.[1] || 'O'}
            {mode === 'bot' ? ' (Máy)' : ''}
          </span>
        </div>
      </div>

      {/* Board */}
      <div
        className={`w-full grid ${
          boardSize === 3 ? 'max-w-[300px] grid-cols-3 gap-2' : 'max-w-[400px] grid-cols-9 gap-1'
        }`}
      >
        {board.map((cell, idx) => {
          const isWin = winSet.has(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={Boolean(cell) || Boolean(result) || botThinking}
              onClick={() => applyMove(idx, turn, board)}
              aria-label={`Ô ${idx + 1}${cell ? `: ${cell}` : ''}`}
              className={`aspect-square rounded-lg border flex items-center justify-center font-display font-bold transition-colors cursor-pointer disabled:cursor-default ${
                isWin
                  ? 'bg-[#fdece8] border-accent'
                  : 'bg-surface border-hairline hover:bg-surface-muted'
              } ${boardSize === 3 ? 'text-4xl' : 'text-lg sm:text-xl'}`}
            >
              <span className={cell === 'X' ? 'text-accent' : 'text-slate-ink'}>{cell}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => resetBoard(boardSize, mode)}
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
