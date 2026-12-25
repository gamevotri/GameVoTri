import {useCallback, useEffect, useState} from 'react';
import {RotateCcw, Undo2} from 'lucide-react';
import {playSound} from '../lib/sound';
import type {MiniGameProps} from '../types';

type Color = 'w' | 'b';
type PieceType = 'p' | 'r' | 'n' | 'b' | 'q' | 'k';
interface Piece {
  c: Color;
  t: PieceType;
}
type Board = Array<Array<Piece | null>>;
type Pos = [number, number];
type Mode = 'pvp' | 'bot';

const PIECE_GLYPHS: Record<Color, Record<PieceType, string>> = {
  w: {k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙'},
  b: {k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟'},
};

const PIECE_VALUE: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

function createInitialBoard(): Board {
  const back: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: Board = Array.from({length: 8}, () => Array(8).fill(null));
  for (let c = 0; c < 8; c++) {
    board[0][c] = {c: 'b', t: back[c]};
    board[1][c] = {c: 'b', t: 'p'};
    board[6][c] = {c: 'w', t: 'p'};
    board[7][c] = {c: 'w', t: back[c]};
  }
  return board;
}

function cloneBoard(b: Board): Board {
  return b.map((row) => row.map((p) => (p ? {...p} : null)));
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function findKing(board: Board, color: Color): Pos | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.c === color && p.t === 'k') return [r, c];
    }
  }
  return null;
}

function getPseudoMoves(board: Board, r: number, c: number): Pos[] {
  const p = board[r][c];
  if (!p) return [];
  const moves: Pos[] = [];
  const enemy: Color = p.c === 'w' ? 'b' : 'w';

  const slide = (dirs: Array<[number, number]>) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push([nr, nc]);
        } else {
          if (target.c === enemy) moves.push([nr, nc]);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  };

  if (p.t === 'p') {
    const dir = p.c === 'w' ? -1 : 1;
    const startRow = p.c === 'w' ? 6 : 1;
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push([r + dir, c]);
      if (r === startRow && !board[r + dir * 2][c]) {
        moves.push([r + dir * 2, c]);
      }
    }
    for (const dc of [-1, 1]) {
      if (inBounds(r + dir, c + dc) && board[r + dir][c + dc]?.c === enemy) {
        moves.push([r + dir, c + dc]);
      }
    }
  } else if (p.t === 'n') {
    for (const [dr, dc] of [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ]) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc]?.c !== p.c) moves.push([nr, nc]);
    }
  } else if (p.t === 'b') {
    slide([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
  } else if (p.t === 'r') {
    slide([[-1, 0], [1, 0], [0, -1], [0, 1]]);
  } else if (p.t === 'q') {
    slide([[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]);
  } else if (p.t === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && board[nr][nc]?.c !== p.c) moves.push([nr, nc]);
      }
    }
  }

  return moves;
}

function isSquareAttacked(board: Board, tr: number, tc: number, byColor: Color): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.c !== byColor) continue;
      if (p.t === 'p') {
        const dir = byColor === 'w' ? -1 : 1;
        if (r + dir === tr && Math.abs(c - tc) === 1) return true;
      } else {
        const moves = getPseudoMoves(board, r, c);
        if (moves.some(([mr, mc]) => mr === tr && mc === tc)) return true;
      }
    }
  }
  return false;
}

function isInCheck(board: Board, color: Color): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king[0], king[1], color === 'w' ? 'b' : 'w');
}

function applyPieceMove(board: Board, from: Pos, to: Pos): Board {
  const next = cloneBoard(board);
  const piece = next[from[0]][from[1]];
  if (!piece) return next;
  next[from[0]][from[1]] = null;
  if (piece.t === 'p' && (to[0] === 0 || to[0] === 7)) {
    next[to[0]][to[1]] = {c: piece.c, t: 'q'};
  } else {
    next[to[0]][to[1]] = piece;
  }
  return next;
}

function getLegalMoves(board: Board, r: number, c: number): Pos[] {
  const p = board[r][c];
  if (!p) return [];
  return getPseudoMoves(board, r, c).filter((to) => {
    const simulated = applyPieceMove(board, [r, c], to);
    return !isInCheck(simulated, p.c);
  });
}

function getAllLegalMoves(board: Board, color: Color): Array<{from: Pos; to: Pos}> {
  const all: Array<{from: Pos; to: Pos}> = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.c === color) {
        for (const to of getLegalMoves(board, r, c)) {
          all.push({from: [r, c], to});
        }
      }
    }
  }
  return all;
}

function evaluateBoard(board: Board): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const centerBonus = (3.5 - Math.abs(c - 3.5)) * 4 + (3.5 - Math.abs(r - 3.5)) * 4;
      const val = PIECE_VALUE[p.t] + centerBonus;
      score += p.c === 'b' ? val : -val;
    }
  }
  return score;
}

function formatMove(from: Pos, to: Pos): string {
  const files = 'abcdefgh';
  return `${files[from[1]]}${8 - from[0]}→${files[to[1]]}${8 - to[0]}`;
}

interface ChessGameProps extends MiniGameProps {
  defaultMode?: Mode;
  playerLabels?: [string, string];
  onTournamentFinish?: (winnerSlot: 0 | 1 | 'draw') => void;
}

export function ChessGame({
  muted,
  onPlayStart,
  defaultMode,
  playerLabels,
  onTournamentFinish,
}: ChessGameProps) {
  const [mode, setMode] = useState<Mode>(defaultMode ?? 'pvp');
  const [started, setStarted] = useState(() => Boolean(playerLabels));
  const [board, setBoard] = useState<Board>(() => createInitialBoard());
  const [turn, setTurn] = useState<Color>('w');
  const [selected, setSelected] = useState<Pos | null>(null);
  const [history, setHistory] = useState<Board[]>([]);
  const [moveLog, setMoveLog] = useState<string[]>([]);
  const [status, setStatus] = useState<string>('');
  const [gameOver, setGameOver] = useState(false);
  const [thinking, setThinking] = useState(false);

  const startGame = useCallback(
    (nextMode: Mode = mode) => {
      setMode(nextMode);
      setBoard(createInitialBoard());
      setTurn('w');
      setSelected(null);
      setHistory([]);
      setMoveLog([]);
      setStatus('');
      setGameOver(false);
      setThinking(false);
      setStarted(true);
      onPlayStart();
      playSound('click', muted);
    },
    [mode, muted, onPlayStart],
  );

  const executeMove = useCallback(
    (from: Pos, to: Pos, currentBoard: Board, currentTurn: Color) => {
      const captured = Boolean(currentBoard[to[0]][to[1]]);
      const nextBoard = applyPieceMove(currentBoard, from, to);
      const nextTurn: Color = currentTurn === 'w' ? 'b' : 'w';

      setHistory((prev) => [...prev, currentBoard]);
      setBoard(nextBoard);
      setMoveLog((prev) => [...prev.slice(-11), formatMove(from, to)]);
      setSelected(null);

      const legalNext = getAllLegalMoves(nextBoard, nextTurn);
      const check = isInCheck(nextBoard, nextTurn);

      if (legalNext.length === 0) {
        setGameOver(true);
        if (check) {
          const winnerName =
            currentTurn === 'w'
              ? playerLabels?.[0] || 'Quân Trắng'
              : playerLabels?.[1] || 'Quân Đen';
          setStatus(`Chiếu bí! ${winnerName} thắng!`);
          onTournamentFinish?.(currentTurn === 'w' ? 0 : 1);
          playSound('win', muted);
        } else {
          setStatus('Hòa cờ (hết nước đi hợp lệ).');
          onTournamentFinish?.('draw');
          playSound('error', muted);
        }
      } else {
        setStatus(check ? `Chiếu tướng ${nextTurn === 'w' ? 'Trắng' : 'Đen'}!` : '');
        playSound(captured || check ? 'combo' : 'pop', muted);
      }

      setTurn(nextTurn);
    },
    [muted, onTournamentFinish, playerLabels],
  );

  // Bot (Black) turn with material + 1-ply lookahead
  useEffect(() => {
    if (!started || mode !== 'bot' || turn !== 'b' || gameOver) return;
    setThinking(true);
    const timer = window.setTimeout(() => {
      const moves = getAllLegalMoves(board, 'b');
      if (moves.length === 0) {
        setThinking(false);
        return;
      }
      let bestMove = moves[0];
      let bestVal = -Infinity;
      for (const mv of moves) {
        const after = applyPieceMove(board, mv.from, mv.to);
        const val = evaluateBoard(after) + (Math.random() - 0.5) * 18;
        if (val > bestVal) {
          bestVal = val;
          bestMove = mv;
        }
      }
      setThinking(false);
      executeMove(bestMove.from, bestMove.to, board, 'b');
    }, 520);
    return () => window.clearTimeout(timer);
  }, [started, mode, turn, gameOver, board, executeMove]);

  const legalTargets = selected ? getLegalMoves(board, selected[0], selected[1]) : [];
  const targetSet = new Set(legalTargets.map(([r, c]) => `${r},${c}`));

  const handleCellClick = (r: number, c: number) => {
    if (gameOver || thinking) return;
    if (mode === 'bot' && turn === 'b') return;

    const clickedPiece = board[r][c];
    if (selected && targetSet.has(`${r},${c}`)) {
      executeMove(selected, [r, c], board, turn);
      return;
    }

    if (clickedPiece && clickedPiece.c === turn) {
      setSelected([r, c]);
      playSound('click', muted);
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || thinking) return;
    const steps = mode === 'bot' && turn === 'w' && history.length >= 2 ? 2 : 1;
    const targetIdx = history.length - steps;
    setBoard(history[targetIdx]);
    setHistory((prev) => prev.slice(0, targetIdx));
    setMoveLog((prev) => prev.slice(0, -steps));
    setTurn(targetIdx % 2 === 0 ? 'w' : 'b');
    setGameOver(false);
    setStatus('');
    setSelected(null);
    playSound('click', muted);
  };

  if (!started) {
    return (
      <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
        <div className="text-5xl mb-4 select-none tracking-widest text-ink">
          ♔ ♛ ♞
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2">
          Cờ Vua
        </h3>
        <p className="text-ink-muted max-w-md mb-6 leading-relaxed">
          Đầy đủ luật đi quân hợp lệ, phong hậu khi tốt tới cuối bàn, phát hiện chiếu tướng và chiếu bí. Chọn đấu 2 người hoặc chơi với máy.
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

  return (
    <div className="flex flex-col items-center w-full py-2 select-none">
      <div className="w-full max-w-[400px] flex items-center justify-between border-b border-hairline pb-3 mb-3 text-sm">
        <span className="font-semibold text-ink">
          {gameOver
            ? status
            : thinking
              ? 'Quân Đen (Máy) đang đi...'
              : status
                ? status
                : `Lượt: ${turn === 'w' ? `${playerLabels?.[0] || 'Quân Trắng'} (Trắng)` : `${playerLabels?.[1] || 'Quân Đen'} (Đen)`}`}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0 || thinking}
            aria-label="Đi lại"
            className="p-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => startGame(mode)}
            aria-label="Ván mới"
            className="p-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Chess Board */}
      <div className="w-full max-w-[400px] aspect-square grid grid-cols-8 grid-rows-8 border-2 border-ink rounded-lg overflow-hidden">
        {board.flatMap((row, r) =>
          row.map((piece, c) => {
            const isDark = (r + c) % 2 === 1;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const isTarget = targetSet.has(`${r},${c}`);

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleCellClick(r, c)}
                aria-label={`Ô ${'abcdefgh'[c]}${8 - r}`}
                className={`relative flex items-center justify-center text-2xl sm:text-3xl leading-none cursor-pointer transition-colors ${
                  isSel
                    ? 'bg-[#f2cf7e]'
                    : isDark
                      ? 'bg-[#b59469]'
                      : 'bg-[#f2ead9]'
                }`}
              >
                {isTarget && (
                  <span
                    className={`pointer-events-none absolute rounded-full ${
                      piece
                        ? 'inset-1 border-3 border-accent'
                        : 'w-3 h-3 bg-ink/35'
                    }`}
                  />
                )}
                {piece && (
                  <span
                    className={`relative z-10 ${
                      piece.c === 'w'
                        ? 'text-white drop-shadow-[0_1px_1px_rgba(26,25,23,0.95)]'
                        : 'text-[#1a1917]'
                    }`}
                  >
                    {PIECE_GLYPHS[piece.c][piece.t]}
                  </span>
                )}
              </button>
            );
          }),
        )}
      </div>

      <div className="w-full max-w-[400px] mt-3 flex items-center justify-between gap-3 text-xs text-ink-muted">
        <span className="truncate font-mono">
          {moveLog.length > 0 ? moveLog.slice(-4).join(' · ') : 'Chọn quân Trắng để bắt đầu'}
        </span>
        <button
          type="button"
          onClick={() => setStarted(false)}
          className="underline underline-offset-4 hover:text-ink cursor-pointer whitespace-nowrap shrink-0"
        >
          Đổi chế độ
        </button>
      </div>
    </div>
  );
}
