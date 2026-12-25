import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Undo2} from 'lucide-react';
import {playComboNote, playSound} from '../lib/sound';
import {
  addRandomTile2048,
  emptyBoard2048,
  hasMoves2048,
  maxTileValue,
  moveBoard2048,
} from './game2048Logic';
import type {Board2048, Dir2048} from './game2048Logic';
import type {GameState, MiniGameProps} from '../types';

interface Snapshot {
  board: Board2048;
  score: number;
  moves: number;
}

const TILE_STYLES: Record<number, string> = {
  0: 'bg-[#e5dfd2] text-transparent',
  2: 'bg-[#faf8f3] text-[#1a1917] shadow-[0_2px_0_#d4cec0]',
  4: 'bg-[#f2e8d2] text-[#1a1917] shadow-[0_2px_0_#cec3ab]',
  8: 'bg-[#f4c96b] text-[#1a1917] shadow-[0_2px_0_#c99c38]',
  16: 'bg-[#ed9f47] text-white shadow-[0_2px_0_#b97423]',
  32: 'bg-[#ee7a5e] text-white shadow-[0_2px_0_#b94e36]',
  64: 'bg-[#e04626] text-white shadow-[0_2px_0_#a22d14]',
  128: 'bg-[#7aa896] text-white shadow-[0_3px_0_#4f7867]',
  256: 'bg-[#2d6a54] text-white shadow-[0_3px_0_#1c4838]',
  512: 'bg-[#3d5673] text-white shadow-[0_3px_0_#26384d]',
  1024: 'bg-[#263447] text-[#f7e2a8] shadow-[0_3px_0_#141c26]',
  2048: 'bg-[#1a1917] text-[#f5ca5a] shadow-[0_3px_0_#000000] ring-2 ring-[#f5ca5a]/70',
};

const MAX_UNDO = 3;

export function Game2048({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [board, setBoard] = useState<Board2048>(() => emptyBoard2048());
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [won2048, setWon2048] = useState(false);
  const [dismissedWin, setDismissedWin] = useState(false);
  const [spawnKey, setSpawnKey] = useState<string | null>(null);
  const [mergedKeys, setMergedKeys] = useState<Record<string, number>>({});
  const [floatGain, setFloatGain] = useState<{id: number; text: string; big: boolean} | null>(null);
  const [shakeTick, setShakeTick] = useState(0);
  const [moveSeq, setMoveSeq] = useState(0);

  const touchStartRef = useRef<{x: number; y: number} | null>(null);
  const streakRef = useRef(0);
  const floatIdRef = useRef(0);
  const newRecordRef = useRef(false);

  const startGame = useCallback(() => {
    const first = addRandomTile2048(emptyBoard2048());
    const second = addRandomTile2048(first.board);
    setBoard(second.board);
    setScore(0);
    setMoves(0);
    setHistory([]);
    setWon2048(false);
    setDismissedWin(false);
    setSpawnKey(second.spawned ? `${second.spawned.r}-${second.spawned.c}` : null);
    setMergedKeys({});
    setFloatGain(null);
    streakRef.current = 0;
    newRecordRef.current = false;
    setMoveSeq((n) => n + 1);
    setGameState('PLAYING');
    onPlayStart();
    playSound('click', muted);
  }, [muted, onPlayStart]);

  const applyMove = useCallback(
    (dir: Dir2048) => {
      if (gameState !== 'PLAYING') return;
      const res = moveBoard2048(board, dir);
      if (!res.moved) return;

      setHistory((prev) => [...prev.slice(-(MAX_UNDO - 1)), {board, score, moves}]);
      const spawnedRes = addRandomTile2048(res.board);
      const nextScore = score + res.gained;
      const nextMoves = moves + 1;

      setBoard(spawnedRes.board);
      setScore(nextScore);
      setMoves(nextMoves);
      setMoveSeq((n) => n + 1);
      setSpawnKey(spawnedRes.spawned ? `${spawnedRes.spawned.r}-${spawnedRes.spawned.c}` : null);

      const mMap: Record<string, number> = {};
      for (const m of res.mergedCells) {
        mMap[`${m.r}-${m.c}`] = m.value;
      }
      setMergedKeys(mMap);

      if (highScore !== undefined && nextScore > highScore && highScore > 0 && !newRecordRef.current) {
        newRecordRef.current = true;
      }
      onScore(nextScore, 'higher');

      if (res.gained > 0) {
        streakRef.current = Math.min(10, streakRef.current + 1);
        floatIdRef.current += 1;
        setFloatGain({
          id: floatIdRef.current,
          text: `+${res.gained}`,
          big: res.maxMergeValue >= 128,
        });
        if (res.maxMergeValue >= 128) {
          setShakeTick((s) => s + 1);
          playSound('combo', muted);
        } else {
          playComboNote(streakRef.current - 1, muted);
        }
      } else {
        streakRef.current = 0;
        playSound('click', muted);
      }

      if (!won2048 && maxTileValue(spawnedRes.board) >= 2048) {
        setWon2048(true);
        setShakeTick((s) => s + 1);
        playSound('win', muted);
      }

      if (!hasMoves2048(spawnedRes.board)) {
        setGameState('GAME_OVER');
        setShakeTick((s) => s + 1);
        playSound('error', muted);
      }
    },
    [board, gameState, highScore, moves, muted, onScore, score, won2048],
  );

  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        applyMove('UP');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        applyMove('DOWN');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        applyMove('LEFT');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        applyMove('RIGHT');
      } else if (e.key === 'z' || e.key === 'Z') {
        if (history.length > 0) {
          const prev = history[history.length - 1];
          setBoard(prev.board);
          setScore(prev.score);
          setMoves(prev.moves);
          setHistory((h) => h.slice(0, -1));
          setMergedKeys({});
          setSpawnKey(null);
          playSound('tick', muted);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, applyMove, history, muted]);

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setBoard(prev.board);
    setScore(prev.score);
    setMoves(prev.moves);
    setHistory((h) => h.slice(0, -1));
    setMergedKeys({});
    setSpawnKey(null);
    playSound('tick', muted);
  };

  const bestTile = maxTileValue(board);

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
        <div className="grid grid-cols-2 gap-2 w-28 p-2 rounded-xl bg-[#d6d0c2] border-2 border-ink mb-5 shadow-sm">
          <div className="h-11 rounded-md bg-[#faf8f3] shadow-[0_2px_0_#d4cec0] flex items-center justify-center font-mono font-bold text-ink">2</div>
          <div className="h-11 rounded-md bg-[#f4c96b] shadow-[0_2px_0_#c99c38] flex items-center justify-center font-mono font-bold text-ink">8</div>
          <div className="h-11 rounded-md bg-[#e04626] shadow-[0_2px_0_#a22d14] text-white flex items-center justify-center font-mono font-bold">64</div>
          <div className="h-11 rounded-md bg-[#1a1917] shadow-[0_2px_0_#000] text-[#f5ca5a] flex items-center justify-center font-mono font-bold text-xs">2048</div>
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2">
          Hợp Nhất 2048
        </h3>
        <p className="text-ink-muted max-w-md mb-7 leading-relaxed">
          Trượt các ô vuông theo 4 hướng để ghép số giống nhau. Có hỗ trợ hoàn tác 3 bước liên tiếp và hiệu ứng combo mượt mà.
        </p>
        <button
          type="button"
          data-start="true"
          onClick={startGame}
          className="px-7 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-sm"
        >
          Bắt đầu chơi
        </button>
        {highScore !== undefined && highScore > 0 && (
          <p className="mt-5 text-sm text-ink-muted tabular-nums">
            Kỷ lục hiện tại: <strong className="text-ink font-mono">{highScore.toLocaleString('vi-VN')} điểm</strong>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center w-full py-1 select-none" data-game-state={gameState}>
      <div className="w-full max-w-[380px] flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-4">
          <div className="relative">
            <span className="text-[11px] uppercase tracking-wider text-ink-muted block">Điểm</span>
            <span className="font-mono text-2xl font-bold text-ink tabular-nums leading-none">
              {score.toLocaleString('vi-VN')}
            </span>
            {floatGain && (
              <span
                key={floatGain.id}
                className={`absolute left-1/2 -top-2 font-mono font-bold pointer-events-none animate-float-up whitespace-nowrap ${
                  floatGain.big ? 'text-accent text-base' : 'text-sage text-sm'
                }`}
              >
                {floatGain.text}
              </span>
            )}
          </div>
          <div className="h-8 w-px bg-hairline" />
          <div>
            <span className="text-[11px] uppercase tracking-wider text-ink-muted block">Ô lớn</span>
            <span className="font-mono text-base font-bold text-ink tabular-nums leading-tight">
              {bestTile}
            </span>
          </div>
          <div>
            <span className="text-[11px] uppercase tracking-wider text-ink-muted block">Bước</span>
            <span className="font-mono text-base font-semibold text-ink tabular-nums leading-tight">
              {moves}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            title="Hoàn tác (Z)"
            aria-label={`Hoàn tác (${history.length})`}
            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border border-hairline bg-surface hover:bg-surface-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="tabular-nums">{history.length}</span>
          </button>
          <button
            type="button"
            onClick={startGame}
            title="Ván mới"
            aria-label="Ván mới"
            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border border-hairline bg-surface hover:bg-surface-muted cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Mới</span>
          </button>
        </div>
      </div>

      <div
        key={shakeTick}
        className={`relative w-full max-w-[380px] aspect-square rounded-2xl bg-[#cec7b8] border-2 border-ink p-2.5 grid grid-cols-4 grid-rows-4 gap-2.5 touch-none shadow-[0_6px_0_#1a191718] ${
          shakeTick > 0 ? 'animate-game-shake' : ''
        }`}
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchStartRef.current = {x: t.clientX, y: t.clientY};
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStartRef.current.x;
          const dy = t.clientY - touchStartRef.current.y;
          touchStartRef.current = null;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
          if (Math.abs(dx) > Math.abs(dy)) {
            applyMove(dx > 0 ? 'RIGHT' : 'LEFT');
          } else {
            applyMove(dy > 0 ? 'DOWN' : 'UP');
          }
        }}
      >
        {board.flatMap((row, r) =>
          row.map((val, c) => {
            const cellKey = `${r}-${c}`;
            const isMerged = mergedKeys[cellKey] !== undefined && val > 0;
            const isSpawned = spawnKey === cellKey && val > 0;
            const animClass = isMerged
              ? 'animate-tile-merge'
              : isSpawned
                ? 'animate-tile-spawn'
                : '';

            return (
              <div
                key={cellKey}
                className="rounded-xl bg-[#e5dfd2] flex items-center justify-center overflow-hidden"
              >
                {val > 0 && (
                  <div
                    key={`${moveSeq}-${cellKey}-${val}`}
                    className={`w-full h-full rounded-xl flex items-center justify-center font-mono font-bold tabular-nums ${
                      TILE_STYLES[val] || 'bg-[#1a1917] text-[#f5ca5a] ring-2 ring-[#f5ca5a]/60'
                    } ${val >= 1024 ? 'text-xl' : val >= 128 ? 'text-2xl' : 'text-3xl'} ${animClass}`}
                  >
                    {val}
                  </div>
                )}
              </div>
            );
          }),
        )}

        {won2048 && !dismissedWin && gameState === 'PLAYING' && (
          <div className="absolute inset-0 bg-paper/94 rounded-2xl flex flex-col items-center justify-center p-6 text-center animate-pop-in">
            <h4 className="font-display text-3xl font-bold text-ink mb-2">Đạt mốc 2048!</h4>
            <p className="text-sm text-ink-muted mb-5">
              Xuất sắc sau <strong className="text-ink font-mono">{moves}</strong> bước. Bạn có thể chơi tiếp để phá kỷ lục.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setDismissedWin(true)}
                className="px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
              >
                Chơi tiếp
              </button>
              <button
                type="button"
                onClick={startGame}
                className="px-5 py-2.5 rounded-lg bg-surface border border-hairline text-sm font-semibold cursor-pointer"
              >
                Ván mới
              </button>
            </div>
          </div>
        )}

        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-paper/94 rounded-2xl flex flex-col items-center justify-center p-6 text-center animate-pop-in">
            <p className="text-xs font-medium text-ink-muted mb-1">
              {newRecordRef.current ? 'Kỷ lục mới!' : 'Hết nước đi rồi'}
            </p>
            <p className="font-mono text-4xl font-bold text-ink tabular-nums mb-1">
              {score.toLocaleString('vi-VN')}
            </p>
            <p className="text-xs text-ink-muted mb-5 tabular-nums">
              Ô cao nhất: <strong className="text-ink font-mono">{bestTile}</strong> · {moves} bước
            </p>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Chơi lại
            </button>
          </div>
        )}
      </div>

      {/* Compact directional pad for one-handed & mobile play */}
      <div className="mt-3 flex items-center gap-2 sm:hidden">
        <button
          type="button"
          aria-label="Trượt trái"
          onClick={() => applyMove('LEFT')}
          className="w-11 h-11 rounded-lg bg-surface border border-hairline flex items-center justify-center text-ink active:bg-surface-muted"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Trượt xuống"
          onClick={() => applyMove('DOWN')}
          className="w-11 h-11 rounded-lg bg-surface border border-hairline flex items-center justify-center text-ink active:bg-surface-muted"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Trượt lên"
          onClick={() => applyMove('UP')}
          className="w-11 h-11 rounded-lg bg-surface border border-hairline flex items-center justify-center text-ink active:bg-surface-muted"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Trượt phải"
          onClick={() => applyMove('RIGHT')}
          className="w-11 h-11 rounded-lg bg-surface border border-hairline flex items-center justify-center text-ink active:bg-surface-muted"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      <p className="mt-2.5 text-xs text-ink-muted text-center">
        Phím mũi tên / WASD hoặc vuốt trực tiếp · Nhấn <kbd className="font-mono px-1 rounded bg-surface-muted border border-hairline">Z</kbd> để hoàn tác.
      </p>
    </div>
  );
}
