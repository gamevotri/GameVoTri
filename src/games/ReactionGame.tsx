import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw, Zap} from 'lucide-react';
import {playSound} from '../lib/sound';
import type {MiniGameProps} from '../types';

type Phase = 'idle' | 'waiting' | 'ready' | 'early' | 'round_result' | 'done';

const TOTAL_ROUNDS = 5;

function getRankLabel(ms: number): string {
  if (ms < 190) return 'Tốc độ ánh sáng, phản xạ siêu nhân.';
  if (ms < 240) return 'Rất nhạy bén, xứng đáng gánh đội.';
  if (ms < 300) return 'Nhanh nhẹn hơn mức trung bình.';
  if (ms < 380) return 'Ổn áp, có lẽ hơi buồn ngủ chút.';
  return 'Từ tốn chill chill, không việc gì phải vội.';
}

export function ReactionGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [results, setResults] = useState<number[]>([]);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const startTimeRef = useRef(0);
  const timeoutRef = useRef<number | undefined>(undefined);

  const clearWaitTimer = () => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = undefined;
    }
  };

  useEffect(() => clearWaitTimer, []);

  const startRound = useCallback(
    (isFresh: boolean) => {
      clearWaitTimer();
      if (isFresh) {
        setResults([]);
        setLastMs(null);
        onPlayStart();
      }
      setPhase('waiting');
      const delay = 1400 + Math.random() * 2600;
      timeoutRef.current = window.setTimeout(() => {
        startTimeRef.current = performance.now();
        setPhase('ready');
        playSound('tick', muted);
      }, delay);
    },
    [muted, onPlayStart],
  );

  const handleSurfacePress = () => {
    if (phase === 'idle') {
      startRound(true);
      return;
    }
    if (phase === 'waiting') {
      clearWaitTimer();
      setPhase('early');
      playSound('error', muted);
      return;
    }
    if (phase === 'early') {
      startRound(false);
      return;
    }
    if (phase === 'ready') {
      const elapsed = Math.round(performance.now() - startTimeRef.current);
      const nextResults = [...results, elapsed];
      setLastMs(elapsed);
      setResults(nextResults);
      playSound('pop', muted);

      if (nextResults.length >= TOTAL_ROUNDS) {
        const avg = Math.round(nextResults.reduce((a, b) => a + b, 0) / nextResults.length);
        onScore(avg, 'lower');
        setPhase('done');
        playSound('win', muted);
      } else {
        setPhase('round_result');
      }
      return;
    }
    if (phase === 'round_result') {
      startRound(false);
    }
  };

  const avgMs =
    results.length > 0
      ? Math.round(results.reduce((a, b) => a + b, 0) / results.length)
      : 0;

  if (phase === 'done') {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center animate-pop-in">
        <p className="text-sm text-ink-muted mb-2">Trung bình 5 lượt</p>
        <p className="font-mono text-5xl font-semibold text-ink tabular-nums mb-2">
          {avgMs} ms
        </p>
        <p className="text-ink-muted mb-6">{getRankLabel(avgMs)}</p>
        <div className="flex items-center justify-center gap-3 text-xs font-mono tabular-nums text-ink-muted mb-8">
          {results.map((r, i) => (
            <span key={i}>
              L{i + 1}: <strong className="text-ink">{r}ms</strong>
            </span>
          ))}
        </div>
        <button
          onClick={() => startRound(true)}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          Đo lại
        </button>
      </div>
    );
  }

  let bgClass = 'bg-slate-ink text-white';
  let headline = 'Đo Phản Xạ Chớp Mắt';
  let subline = 'Nhấn vào đây để bắt đầu (5 lượt đo trung bình)';

  if (phase === 'waiting') {
    bgClass = 'bg-accent text-white';
    headline = 'Đợi màu xanh lá...';
    subline = 'Bình tĩnh, đừng bấm sớm!';
  } else if (phase === 'ready') {
    bgClass = 'bg-sage text-white';
    headline = 'BẤM NGAY!';
    subline = 'Nhanh tay lên!';
  } else if (phase === 'early') {
    bgClass = 'bg-amber-warm text-ink';
    headline = 'Quá sớm rồi!';
    subline = 'Nhấn để thử lại lượt này.';
  } else if (phase === 'round_result' && lastMs !== null) {
    bgClass = 'bg-surface border-2 border-ink text-ink';
    headline = `${lastMs} ms`;
    subline = `Lượt ${results.length}/${TOTAL_ROUNDS} · Nhấn để qua lượt tiếp theo.`;
  }

  return (
    <div className="flex flex-col items-center w-full py-2 select-none">
      <div className="w-full max-w-lg flex items-center justify-between text-xs text-ink-muted mb-3">
        <span className="tabular-nums">
          Lượt: <strong className="text-ink font-mono">{Math.min(results.length + (phase === 'idle' ? 0 : 1), TOTAL_ROUNDS)}/{TOTAL_ROUNDS}</strong>
        </span>
        {highScore !== undefined && highScore > 0 && (
          <span className="tabular-nums">
            Kỷ lục tốt nhất: <strong className="text-ink font-mono">{highScore} ms</strong>
          </span>
        )}
      </div>

      <button
        type="button"
        onMouseDown={handleSurfacePress}
        onTouchStart={(e) => {
          e.preventDefault();
          handleSurfacePress();
        }}
        className={`w-full max-w-lg h-72 sm:h-80 rounded-xl flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-colors duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40 ${bgClass}`}
      >
        <Zap className="w-9 h-9 mb-4 opacity-90" />
        <span className="font-display text-3xl sm:text-4xl font-bold mb-2 tabular-nums">
          {headline}
        </span>
        <span className="text-sm sm:text-base opacity-90">{subline}</span>
      </button>

      {results.length > 0 && (
        <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs font-mono text-ink-muted tabular-nums">
          {results.map((ms, idx) => (
            <span key={idx}>
              Lượt {idx + 1}: <strong className="text-ink">{ms}ms</strong>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
