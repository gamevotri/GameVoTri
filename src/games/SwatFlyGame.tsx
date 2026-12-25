import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../lib/sound';
import type {GameState, MiniGameProps} from '../types';

interface FlyEntity {
  id: number;
  x: number; // percentage 10–90
  y: number; // percentage 14–86
  vx: number;
  vy: number;
  isGolden: boolean;
}

interface SplatMark {
  id: number;
  x: number;
  y: number;
  label: string;
}

const ROUND_SECONDS = 30;

function makeFly(id: number): FlyEntity {
  const isGolden = Math.random() < 0.2;
  const speed = isGolden ? 24 : 15;
  const angle = Math.random() * Math.PI * 2;
  return {
    id,
    x: 15 + Math.random() * 70,
    y: 18 + Math.random() * 64,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    isGolden,
  };
}

export function SwatFlyGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [flies, setFlies] = useState<FlyEntity[]>([]);
  const [splats, setSplats] = useState<SplatMark[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);

  const nextIdRef = useRef(1);
  const scoreRef = useRef(0);
  scoreRef.current = score;

  const startGame = useCallback(() => {
    nextIdRef.current = 1;
    setFlies([makeFly(nextIdRef.current++), makeFly(nextIdRef.current++), makeFly(nextIdRef.current++)]);
    setSplats([]);
    setScore(0);
    setCombo(0);
    setTimeLeft(ROUND_SECONDS);
    setGameState('PLAYING');
    onPlayStart();
    playSound('click', muted);
  }, [muted, onPlayStart]);

  // Countdown timer
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setGameState('GAME_OVER');
          onScore(scoreRef.current, 'higher');
          playSound('win', muted);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameState, muted, onScore]);

  // Buzzing fly movement loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      setFlies((prev) =>
        prev.map((fly) => {
          let vx = fly.vx + (Math.random() - 0.5) * 40 * dt;
          let vy = fly.vy + (Math.random() - 0.5) * 40 * dt;
          const maxSpd = fly.isGolden ? 34 : 24;
          const spd = Math.hypot(vx, vy);
          if (spd > maxSpd) {
            vx = (vx / spd) * maxSpd;
            vy = (vy / spd) * maxSpd;
          }

          let x = fly.x + vx * dt;
          let y = fly.y + vy * dt;

          if (x < 9 || x > 91) {
            vx = -vx;
            x = Math.min(91, Math.max(9, x));
          }
          if (y < 14 || y > 86) {
            vy = -vy;
            y = Math.min(86, Math.max(14, y));
          }

          return {...fly, x, y, vx, vy};
        }),
      );

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [gameState]);

  const handleSwat = (fly: FlyEntity) => {
    if (gameState !== 'PLAYING') return;
    const nextCombo = combo + 1;
    const pts = fly.isGolden ? 3 : nextCombo > 0 && nextCombo % 5 === 0 ? 2 : 1;

    setScore((s) => s + pts);
    setCombo(nextCombo);
    playSound(fly.isGolden || pts > 1 ? 'combo' : 'pop', muted);

    const splatId = nextIdRef.current++;
    setSplats((prev) => [
      ...prev.slice(-6),
      {id: splatId, x: fly.x, y: fly.y, label: `+${pts}`},
    ]);
    window.setTimeout(() => {
      setSplats((prev) => prev.filter((s) => s.id !== splatId));
    }, 650);

    setFlies((prev) => {
      const remaining = prev.filter((f) => f.id !== fly.id);
      const nextFly = makeFly(nextIdRef.current++);
      const extras = remaining.length < 2 ? [makeFly(nextIdRef.current++)] : [];
      return [...remaining, nextFly, ...extras];
    });
  };

  const handleMiss = () => {
    if (gameState !== 'PLAYING') return;
    setCombo(0);
    playSound('tick', muted);
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
        <div className="w-20 h-20 rounded-xl bg-[#f3f0e7] border border-hairline flex items-center justify-center mb-5">
          <svg viewBox="0 0 64 64" className="w-14 h-14" aria-hidden="true">
            <ellipse cx="22" cy="24" rx="14" ry="8" transform="rotate(-24 22 24)" fill="#ffffff" stroke="#1a1917" strokeWidth="2.5" />
            <ellipse cx="42" cy="24" rx="14" ry="8" transform="rotate(24 42 24)" fill="#ffffff" stroke="#1a1917" strokeWidth="2.5" />
            <ellipse cx="32" cy="36" rx="11" ry="15" fill="#1a1917" />
            <circle cx="27" cy="23" r="4.5" fill="#e04626" stroke="#1a1917" strokeWidth="2" />
            <circle cx="37" cy="23" r="4.5" fill="#e04626" stroke="#1a1917" strokeWidth="2" />
          </svg>
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2">
          Đập Ruồi Siêu Tốc
        </h3>
        <p className="text-ink-muted max-w-md mb-8 leading-relaxed">
          Mấy con ruồi vo ve khó chịu quá! Đập trúng ruồi thường +1 điểm, ruồi vàng chạy nhanh +3 điểm trong 30 giây.
        </p>
        <button
          onClick={startGame}
          className="px-7 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer whitespace-nowrap"
        >
          Bắt đầu đập
        </button>
        {highScore !== undefined && highScore > 0 && (
          <p className="mt-6 text-sm text-ink-muted tabular-nums">
            Kỷ lục hiện tại: <strong className="text-ink font-mono">{highScore} điểm</strong>
          </p>
        )}
      </div>
    );
  }

  if (gameState === 'GAME_OVER') {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center animate-pop-in">
        <p className="text-sm text-ink-muted mb-2">Hết giờ 30 giây</p>
        <p className="font-mono text-5xl font-semibold text-ink tabular-nums mb-2">
          {score} điểm
        </p>
        <p className="text-ink-muted mb-6">
          {score >= 38
            ? 'Căn bếp sạch bóng không còn bóng dáng con ruồi nào!'
            : score >= 20
              ? 'Tay đập chuẩn xác phết đấy.'
              : 'Lũ ruồi lạng lách hơi gắt, làm lại ván nữa nhé.'}
        </p>
        <button
          onClick={startGame}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          Chơi lại
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center w-full py-2 select-none">
      <div className="w-full max-w-lg flex items-center justify-between border-b border-hairline pb-3 mb-4 text-sm">
        <div>
          <span className="text-ink-muted block text-xs">Điểm số</span>
          <span className="font-mono text-3xl font-semibold text-ink tabular-nums">{score}</span>
        </div>
        <div className="text-center">
          <span className="text-ink-muted block text-xs">Chuỗi trúng</span>
          <span className="font-mono text-lg font-medium text-ink tabular-nums">×{combo}</span>
        </div>
        <div className="text-right">
          <span className="text-ink-muted block text-xs">Còn lại</span>
          <span className={`font-mono text-2xl font-semibold tabular-nums ${timeLeft <= 5 ? 'text-accent' : 'text-ink'}`}>
            {timeLeft}s
          </span>
        </div>
      </div>

      {/* Kitchen wall arena */}
      <div
        onClick={handleMiss}
        className="relative w-full max-w-lg h-72 sm:h-80 rounded-xl border-2 border-ink bg-[#f4f1e8] overflow-hidden cursor-crosshair"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(26,25,23,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(26,25,23,0.05) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      >
        {splats.map((splat) => (
          <span
            key={splat.id}
            className="pointer-events-none absolute font-display font-bold text-lg text-accent animate-float-up"
            style={{left: `${splat.x}%`, top: `${splat.y}%`}}
          >
            {splat.label}
          </span>
        ))}

        {flies.map((fly) => (
          <button
            key={fly.id}
            type="button"
            aria-label={fly.isGolden ? 'Ruồi vàng' : 'Ruồi thường'}
            onClick={(e) => {
              e.stopPropagation();
              handleSwat(fly);
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center cursor-pointer active:scale-75 transition-transform focus-visible:outline-none"
            style={{left: `${fly.x}%`, top: `${fly.y}%`}}
          >
            <svg viewBox="0 0 64 64" className="w-11 h-11 drop-shadow-xs" aria-hidden="true">
              <ellipse cx="22" cy="24" rx="14" ry="8" transform="rotate(-24 22 24)" fill={fly.isGolden ? '#fff8dc' : '#ffffff'} stroke="#1a1917" strokeWidth="2.6" />
              <ellipse cx="42" cy="24" rx="14" ry="8" transform="rotate(24 42 24)" fill={fly.isGolden ? '#fff8dc' : '#ffffff'} stroke="#1a1917" strokeWidth="2.6" />
              <ellipse cx="32" cy="36" rx="11" ry="15" fill={fly.isGolden ? '#d99b26' : '#1a1917'} stroke="#1a1917" strokeWidth="2" />
              <circle cx="27" cy="23" r="4.5" fill="#e04626" stroke="#1a1917" strokeWidth="2" />
              <circle cx="37" cy="23" r="4.5" fill="#e04626" stroke="#1a1917" strokeWidth="2" />
            </svg>
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs text-ink-muted">
        Nhấn trúng ruồi thường +1 điểm · Ruồi vàng +3 điểm · Đập trượt sẽ mất chuỗi.
      </p>
    </div>
  );
}
