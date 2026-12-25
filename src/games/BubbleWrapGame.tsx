import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playBubblePop} from '../lib/asmrAudio';
import type {MiniGameProps} from '../types';

interface BubbleCell {
  id: number;
  popped: boolean;
  isBig: boolean;
  popAt: number;
}

const GRID_OPTIONS = [
  {size: 5, label: '5×5'},
  {size: 6, label: '6×6'},
  {size: 7, label: '7×7'},
];

function makeSheet(size: number, seedBase: number): BubbleCell[] {
  const total = size * size;
  return Array.from({length: total}, (_, i) => ({
    id: seedBase + i,
    popped: false,
    isBig: Math.random() < 0.14,
    popAt: 0,
  }));
}

export function BubbleWrapGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [gridSize, setGridSize] = useState(6);
  const [autoRefill, setAutoRefill] = useState(true);
  const [sheetSeed, setSheetSeed] = useState(1);
  const [bubbles, setBubbles] = useState<BubbleCell[]>(() => makeSheet(6, 100));
  const [totalPopped, setTotalPopped] = useState(0);
  const [sheetsDone, setSheetsDone] = useState(0);
  const isPointerDownRef = useRef(false);
  const startedRef = useRef(false);

  useEffect(() => {
    const up = () => {
      isPointerDownRef.current = false;
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, []);

  const resetSheet = useCallback((size: number, nextSeed: number) => {
    setGridSize(size);
    setSheetSeed(nextSeed);
    setBubbles(makeSheet(size, nextSeed * 100));
  }, []);

  const popIndex = useCallback(
    (idx: number) => {
      setBubbles((prev) => {
        const cell = prev[idx];
        if (!cell || cell.popped) return prev;

        if (!startedRef.current) {
          startedRef.current = true;
          onPlayStart();
        }

        playBubblePop(muted, cell.isBig);

        const next = prev.slice();
        next[idx] = {...cell, popped: true, popAt: Date.now()};

        const remaining = next.filter((b) => !b.popped).length;

        // Defer counters outside render mutation
        queueMicrotask(() => {
          setTotalPopped((t) => {
            const val = t + (cell.isBig ? 2 : 1);
            onScore(val, 'higher');
            return val;
          });
          if (remaining === 0) {
            setSheetsDone((s) => s + 1);
            if (autoRefill) {
              window.setTimeout(() => {
                setSheetSeed((s) => {
                  const ns = s + 1;
                  setBubbles(makeSheet(gridSize, ns * 100));
                  return ns;
                });
              }, 260);
            }
          }
        });

        return next;
      });
    },
    [autoRefill, gridSize, muted, onPlayStart, onScore],
  );

  const remaining = bubbles.filter((b) => !b.popped).length;

  return (
    <div className="w-full flex flex-col items-center gap-5 select-none">
      {/* Top quiet stats & controls */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3 text-ink-muted tabular-nums">
          <span>
            Đã bóp <strong className="text-ink font-mono">{totalPopped}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Còn <strong className="text-ink font-mono">{remaining}</strong>/{bubbles.length}
          </span>
          {sheetsDone > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Tấm <strong className="text-ink font-mono">{sheetsDone}</strong>
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
            {GRID_OPTIONS.map((opt) => (
              <button
                key={opt.size}
                type="button"
                onClick={() => resetSheet(opt.size, sheetSeed + 1)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  gridSize === opt.size
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAutoRefill((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              autoRefill
                ? 'bg-[#e8f1ee] border-sage/40 text-sage'
                : 'bg-surface border-hairline text-ink-muted hover:text-ink'
            }`}
          >
            Tự nạp: {autoRefill ? 'Bật' : 'Tắt'}
          </button>

          <button
            type="button"
            onClick={() => resetSheet(gridSize, sheetSeed + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Cuộn mới
          </button>
        </div>
      </div>

      {/* Bubble Sheet Surface */}
      <div
        className="w-full max-w-[440px] rounded-2xl border border-hairline p-4 sm:p-5 bg-[#e6eef2] shadow-inner touch-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.65), rgba(214,228,236,0.65))',
        }}
        onPointerDown={() => {
          isPointerDownRef.current = true;
        }}
      >
        <div
          className="grid gap-2 sm:gap-2.5"
          style={{gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`}}
        >
          {bubbles.map((b, idx) => (
            <button
              key={b.id}
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                isPointerDownRef.current = true;
                popIndex(idx);
              }}
              onPointerEnter={() => {
                if (isPointerDownRef.current) {
                  popIndex(idx);
                }
              }}
              aria-label={b.popped ? 'Đã bóp' : b.isBig ? 'Bóng nổ lớn' : 'Bóng nổ'}
              className={`relative aspect-square rounded-full transition-transform duration-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                b.popped
                  ? 'scale-92 bg-[#cfdbe3] border border-[#b4c4ce] shadow-inner'
                  : b.isBig
                    ? 'scale-100 bg-gradient-to-br from-[#fff5dc] via-[#f7dc94] to-[#dfb14c] border border-[#c99632] shadow-[0_3px_0_rgba(140,100,22,0.35),inset_0_2px_6px_rgba(255,255,255,0.9)] hover:scale-[1.04] active:scale-90'
                    : 'scale-100 bg-gradient-to-br from-[#ffffff] via-[#eef6fb] to-[#c9dde9] border border-[#9db8c9] shadow-[0_3px_0_rgba(79,112,135,0.28),inset_0_2px_6px_rgba(255,255,255,0.95)] hover:scale-[1.04] active:scale-90'
              }`}
            >
              {!b.popped && (
                <>
                  <span
                    className={`absolute top-[18%] left-[22%] w-[28%] h-[20%] rounded-full -rotate-25 pointer-events-none ${
                      b.isBig ? 'bg-white/80' : 'bg-white/95'
                    }`}
                  />
                  <span className="absolute bottom-[20%] right-[20%] w-[12%] h-[10%] rounded-full bg-white/55 pointer-events-none" />
                </>
              )}
              {b.popped && (
                <span className="absolute inset-[28%] rounded-full border border-dashed border-[#96a9b5]/60 pointer-events-none" />
              )}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-ink-muted text-center">
        Giữ chuột hoặc ngón tay kéo lướt qua để bóp hàng loạt. Bóng vàng cho tiếng nổ trầm và cộng 2 điểm.
      </p>
    </div>
  );
}
