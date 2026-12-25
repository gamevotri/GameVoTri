import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCw} from 'lucide-react';
import {playPopIt} from '../lib/asmrAudio';
import type {MiniGameProps} from '../types';

type ShapeKey = 'square' | 'heart' | 'bear' | 'hex';

const SHAPES: Array<{key: ShapeKey; label: string; rows: number[]; colors: string[]}> = [
  {
    key: 'square',
    label: 'Vuông',
    rows: [6, 6, 6, 6, 6, 6],
    colors: ['#ef6b6b', '#f5a15a', '#f2cf66', '#69ba90', '#5b9fd6', '#9b7fd4'],
  },
  {
    key: 'heart',
    label: 'Trái tim',
    rows: [4, 6, 6, 5, 3, 1],
    colors: ['#e04626', '#eb654a', '#f28b73', '#f5a898', '#f28b73', '#e04626'],
  },
  {
    key: 'bear',
    label: 'Gấu',
    rows: [2, 6, 5, 6, 5, 4],
    colors: ['#b58559', '#c99b6d', '#dfb78e', '#c99b6d', '#b58559', '#9c6e44'],
  },
  {
    key: 'hex',
    label: 'Lục giác',
    rows: [3, 4, 5, 6, 5, 4, 3],
    colors: ['#4b7a6b', '#5d9482', '#7ab39e', '#9acbb8', '#7ab39e', '#5d9482', '#4b7a6b'],
  },
];

function buildInitial(shape: ShapeKey): boolean[] {
  const def = SHAPES.find((s) => s.key === shape)!;
  const total = def.rows.reduce((sum, n) => sum + n, 0);
  return Array.from({length: total}, () => false);
}

export function PopItGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [shape, setShape] = useState<ShapeKey>('square');
  const [mode, setMode] = useState<'free' | 'speed'>('free');
  const [sideB, setSideB] = useState(false);
  const [flipping, setFlipping] = useState(false);
  const [popped, setPopped] = useState<boolean[]>(() => buildInitial('square'));
  const [targetIdx, setTargetIdx] = useState<number | null>(null);
  const [totalPops, setTotalPops] = useState(0);
  const [speedScore, setSpeedScore] = useState(0);

  const startedRef = useRef(false);
  const dragDownRef = useRef(false);

  const shapeDef = SHAPES.find((s) => s.key === shape)!;

  useEffect(() => {
    const up = () => {
      dragDownRef.current = false;
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, []);

  const pickNextTarget = useCallback((stateArr: boolean[]) => {
    const available = stateArr.map((p, i) => (!p ? i : -1)).filter((i) => i >= 0);
    if (available.length === 0) return null;
    return available[Math.floor(Math.random() * available.length)];
  }, []);

  const flipBoard = useCallback(() => {
    setFlipping(true);
    window.setTimeout(() => {
      setSideB((b) => !b);
      const fresh = buildInitial(shape);
      setPopped(fresh);
      if (mode === 'speed') {
        setTargetIdx(Math.floor(Math.random() * fresh.length));
      } else {
        setTargetIdx(null);
      }
      setFlipping(false);
    }, 180);
  }, [mode, shape]);

  const changeShape = (nextShape: ShapeKey) => {
    setShape(nextShape);
    setSideB(false);
    const fresh = buildInitial(nextShape);
    setPopped(fresh);
    if (mode === 'speed') {
      setTargetIdx(Math.floor(Math.random() * fresh.length));
    } else {
      setTargetIdx(null);
    }
  };

  const toggleMode = (nextMode: 'free' | 'speed') => {
    setMode(nextMode);
    const fresh = buildInitial(shape);
    setPopped(fresh);
    if (nextMode === 'speed') {
      setSpeedScore(0);
      setTargetIdx(Math.floor(Math.random() * fresh.length));
    } else {
      setTargetIdx(null);
    }
  };

  const pressDimple = useCallback(
    (idx: number) => {
      if (mode === 'speed' && targetIdx !== null && idx !== targetIdx) {
        return;
      }

      setPopped((prev) => {
        if (prev[idx]) return prev;

        if (!startedRef.current) {
          startedRef.current = true;
          onPlayStart();
        }

        playPopIt(muted, sideB);
        const next = prev.slice();
        next[idx] = true;

        const remaining = next.filter((p) => !p).length;

        queueMicrotask(() => {
          setTotalPops((t) => {
            const val = t + 1;
            onScore(val, 'higher');
            return val;
          });
          if (mode === 'speed') {
            setSpeedScore((s) => s + 1);
            if (remaining > 0) {
              setTargetIdx(pickNextTarget(next));
            } else {
              window.setTimeout(flipBoard, 220);
            }
          } else if (remaining === 0) {
            window.setTimeout(flipBoard, 320);
          }
        });

        return next;
      });
    },
    [flipBoard, mode, muted, onPlayStart, onScore, pickNextTarget, sideB, targetIdx],
  );

  let cursor = 0;

  return (
    <div className="w-full flex flex-col items-center gap-5 select-none">
      {/* Top quiet stats & controls */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3 text-ink-muted tabular-nums">
          <span>
            Đã ấn <strong className="text-ink font-mono">{totalPops}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>Mặt {sideB ? 'B (Trầm)' : 'A (Giòn)'}</span>
          {mode === 'speed' && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Đúng <strong className="text-ink font-mono">{speedScore}</strong>
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
            <button
              type="button"
              onClick={() => toggleMode('free')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                mode === 'free' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Tự do
            </button>
            <button
              type="button"
              onClick={() => toggleMode('speed')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                mode === 'speed' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Ấn đèn
            </button>
          </div>

          <button
            type="button"
            onClick={flipBoard}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            Lật mặt
          </button>
        </div>
      </div>

      {/* Shape selector */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {SHAPES.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => changeShape(s.key)}
            className={`px-3 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
              shape === s.key
                ? 'bg-ink text-cream border-ink font-semibold'
                : 'bg-surface border-hairline text-ink hover:bg-surface-muted'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Silicone Pop It Board */}
      <div
        className={`w-full max-w-[440px] rounded-3xl p-5 sm:p-6 bg-[#f5efe4] border-2 border-[#d4cab8] shadow-[0_8px_0_#c6baa5] flex flex-col items-center gap-2.5 touch-none transition-transform duration-200 ${
          flipping ? 'scale-x-0' : 'scale-x-100'
        }`}
        onPointerDown={() => {
          dragDownRef.current = true;
        }}
      >
        {shapeDef.rows.map((count, rIdx) => {
          const rowColor = shapeDef.colors[rIdx % shapeDef.colors.length];
          const buttons = [];
          for (let c = 0; c < count; c++) {
            const idx = cursor++;
            const isPopped = popped[idx];
            const isTarget = mode === 'speed' && targetIdx === idx;
            buttons.push(
              <button
                key={idx}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  dragDownRef.current = true;
                  pressDimple(idx);
                }}
                onPointerEnter={() => {
                  if (dragDownRef.current && mode === 'free') {
                    pressDimple(idx);
                  }
                }}
                aria-label={isPopped ? 'Đã ấn' : 'Nút Pop It'}
                style={{
                  backgroundColor: isTarget ? '#ffd94a' : rowColor,
                  opacity: isPopped ? 0.62 : 1,
                }}
                className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 transition-transform duration-100 cursor-pointer ${
                  isTarget
                    ? 'border-[#1a1917] scale-105 ring-4 ring-[#ffd94a]/60'
                    : isPopped
                      ? 'border-black/25 scale-90 shadow-[inset_0_5px_8px_rgba(0,0,0,0.34)]'
                      : 'border-black/15 shadow-[0_4px_0_rgba(0,0,0,0.22),inset_0_4px_6px_rgba(255,255,255,0.45)] hover:scale-[1.04] active:scale-90'
                }`}
              >
                {!isPopped && (
                  <span className="absolute top-[18%] left-[22%] w-[26%] h-[16%] rounded-full bg-white/55 -rotate-25 pointer-events-none" />
                )}
                {isPopped && (
                  <span className="absolute inset-[24%] rounded-full bg-black/12 pointer-events-none" />
                )}
              </button>,
            );
          }
          return (
            <div key={rIdx} className="flex items-center justify-center gap-2 sm:gap-2.5">
              {buttons}
            </div>
          );
        })}
      </div>

      <p className="text-xs text-ink-muted text-center">
        Kéo lướt qua để ấn nhanh hàng loạt. Khi ấn hết một mặt, bảng sẽ tự lật lại để bạn ấn mặt kia với âm trầm hơn.
      </p>
    </div>
  );
}
