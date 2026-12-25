import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../lib/sound';
import type {GameState, MiniGameProps} from '../types';

type CritterKind = 'empty' | 'cat' | 'gold' | 'dog';

interface BoxSlot {
  kind: CritterKind;
  hit: boolean;
}

const TOTAL_BOXES = 9;
const ROUND_SECONDS = 45;

function CritterSvg({kind, hit}: {kind: CritterKind; hit: boolean}) {
  if (kind === 'empty') return null;

  if (kind === 'dog') {
    return (
      <svg viewBox="0 0 80 70" className={`w-16 h-14 transition-transform ${hit ? 'scale-90 opacity-60' : 'animate-pop-in'}`} aria-hidden="true">
        <ellipse cx="18" cy="30" rx="10" ry="18" fill="#6d5846" stroke="#1a1917" strokeWidth="2.8" transform="rotate(-16 18 30)" />
        <ellipse cx="62" cy="30" rx="10" ry="18" fill="#6d5846" stroke="#1a1917" strokeWidth="2.8" transform="rotate(16 62 30)" />
        <ellipse cx="40" cy="36" rx="24" ry="22" fill="#8b715c" stroke="#1a1917" strokeWidth="2.8" />
        {/* Grumpy brows */}
        <path d="M24 27 L34 32 M56 27 L46 32" stroke="#1a1917" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="30" cy="36" r="3" fill="#1a1917" />
        <circle cx="50" cy="36" r="3" fill="#1a1917" />
        <ellipse cx="40" cy="44" rx="5.5" ry="4" fill="#1a1917" />
        <path d="M33 51 Q40 47 47 51" stroke="#1a1917" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  const isGold = kind === 'gold';
  const fur = isGold ? '#f2c14e' : '#e58e3b';

  return (
    <svg viewBox="0 0 80 70" className={`w-16 h-14 transition-transform ${hit ? 'scale-75 opacity-50' : 'animate-pop-in'}`} aria-hidden="true">
      <polygon points="16,30 22,6 36,22" fill={fur} stroke="#1a1917" strokeWidth="2.8" strokeLinejoin="round" />
      <polygon points="64,30 58,6 44,22" fill={fur} stroke="#1a1917" strokeWidth="2.8" strokeLinejoin="round" />
      <ellipse cx="40" cy="40" rx="25" ry="22" fill={fur} stroke="#1a1917" strokeWidth="2.8" />
      {isGold && (
        <polygon points="34,12 40,2 46,12 42,18 38,18" fill="#fff7d6" stroke="#1a1917" strokeWidth="2" />
      )}
      <circle cx="30" cy="38" r="3.4" fill="#1a1917" />
      <circle cx="50" cy="38" r="3.4" fill="#1a1917" />
      <circle cx="29" cy="36.5" r="1.2" fill="#ffffff" />
      <circle cx="49" cy="36.5" r="1.2" fill="#ffffff" />
      <polygon points="36,44 44,44 40,49" fill="#e04626" />
      <path d="M32 52 Q36 56 40 51 Q44 56 48 52" stroke="#1a1917" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M10 42 L21 44 M70 42 L59 44" stroke="#1a1917" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function CatchCatGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [boxes, setBoxes] = useState<BoxSlot[]>(() =>
    Array.from({length: TOTAL_BOXES}, () => ({kind: 'empty', hit: false})),
  );
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [feedback, setFeedback] = useState('Nhấn mèo cam +1, mèo vàng +3, tránh cún -2');
  const scoreRef = useRef(0);
  const timeRef = useRef(ROUND_SECONDS);

  scoreRef.current = score;
  timeRef.current = timeLeft;

  const startGame = useCallback(() => {
    setBoxes(Array.from({length: TOTAL_BOXES}, () => ({kind: 'empty', hit: false})));
    setScore(0);
    setCombo(0);
    setTimeLeft(ROUND_SECONDS);
    setFeedback('Mèo đang chui lên kìa!');
    setGameState('PLAYING');
    onPlayStart();
    playSound('click', muted);
  }, [muted, onPlayStart]);

  // Game countdown
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setGameState('GAME_OVER');
          onScore(Math.max(0, scoreRef.current), 'higher');
          playSound('win', muted);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameState, muted, onScore]);

  // Critter spawner
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    let active = true;
    let spawnTimeout: number | undefined;

    const spawn = () => {
      if (!active) return;
      const elapsed = ROUND_SECONDS - timeRef.current;
      const stayMs = Math.max(680, 1250 - elapsed * 12);
      const nextDelay = Math.max(420, 820 - elapsed * 9);

      const idx = Math.floor(Math.random() * TOTAL_BOXES);
      const roll = Math.random();
      const kind: CritterKind = roll < 0.16 ? 'gold' : roll < 0.34 ? 'dog' : 'cat';

      setBoxes((prev) => {
        if (prev[idx].kind !== 'empty') return prev;
        const copy = [...prev];
        copy[idx] = {kind, hit: false};
        return copy;
      });

      window.setTimeout(() => {
        if (!active) return;
        setBoxes((prev) => {
          if (prev[idx].kind === kind) {
            const copy = [...prev];
            copy[idx] = {kind: 'empty', hit: false};
            return copy;
          }
          return prev;
        });
      }, stayMs);

      spawnTimeout = window.setTimeout(spawn, nextDelay);
    };

    spawn();
    return () => {
      active = false;
      if (spawnTimeout) window.clearTimeout(spawnTimeout);
    };
  }, [gameState]);

  const handleBoxClick = (index: number) => {
    if (gameState !== 'PLAYING') return;
    const slot = boxes[index];
    if (slot.kind === 'empty' || slot.hit) return;

    setBoxes((prev) => {
      const copy = [...prev];
      copy[index] = {...copy[index], hit: true};
      return copy;
    });

    window.setTimeout(() => {
      setBoxes((prev) => {
        const copy = [...prev];
        copy[index] = {kind: 'empty', hit: false};
        return copy;
      });
    }, 150);

    if (slot.kind === 'dog') {
      setScore((prev) => Math.max(0, prev - 2));
      setCombo(0);
      setFeedback('Ối! Đánh nhầm chú cún ngủ (-2 điểm)');
      playSound('error', muted);
    } else if (slot.kind === 'gold') {
      setScore((prev) => prev + 3);
      setCombo((prev) => prev + 1);
      setFeedback('Bắt trúng mèo vàng! (+3 điểm)');
      playSound('combo', muted);
    } else {
      const nextCombo = combo + 1;
      const bonus = nextCombo > 0 && nextCombo % 5 === 0 ? 2 : 1;
      setScore((prev) => prev + bonus);
      setCombo(nextCombo);
      setFeedback(bonus > 1 ? `Combo ×${nextCombo}! (+2 điểm)` : 'Bắt gọn! (+1 điểm)');
      playSound('pop', muted);
    }
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
        <div className="mb-5">
          <CritterSvg kind="cat" hit={false} />
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2">
          Bắt Mèo Chạy Trốn
        </h3>
        <p className="text-ink-muted max-w-md mb-8 leading-relaxed">
          Chạm nhanh vào mèo cam (+1 điểm) và mèo vàng (+3 điểm) vừa nhô lên khỏi thùng giấy. Né chú cún cau có (-2 điểm).
        </p>
        <button
          onClick={startGame}
          className="px-7 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          Bắt đầu chơi
        </button>
        {highScore !== undefined && highScore > 0 && (
          <p className="mt-6 text-sm text-ink-muted tabular-nums">
            Kỷ lục hiện tại: <strong className="text-ink font-mono">{highScore.toLocaleString('vi-VN')} điểm</strong>
          </p>
        )}
      </div>
    );
  }

  if (gameState === 'GAME_OVER') {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center animate-pop-in">
        <p className="text-sm text-ink-muted mb-2">Hết giờ 45 giây</p>
        <p className="font-mono text-5xl font-semibold text-ink tabular-nums mb-2">
          {score.toLocaleString('vi-VN')}
        </p>
        <p className="text-ink-muted mb-6">
          {score >= 45
            ? 'Cao thủ bắt mèo chính hiệu!'
            : score >= 25
              ? 'Phản xạ ngon lành đấy.'
              : 'Lũ mèo chạy hơi nhanh, thử lại ván nữa nhé!'}
        </p>
        <button
          onClick={startGame}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          Chơi lại
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center w-full py-3 select-none">
      <div className="w-full max-w-md flex items-center justify-between border-b border-hairline pb-4 mb-5 text-sm">
        <div>
          <span className="text-ink-muted block text-xs">Điểm số</span>
          <span className="font-mono text-3xl font-semibold text-ink tabular-nums">{score}</span>
        </div>
        <div className="text-center">
          <span className="text-ink-muted block text-xs">Chuỗi</span>
          <span className="font-mono text-lg font-medium text-ink tabular-nums">×{combo}</span>
        </div>
        <div className="text-right">
          <span className="text-ink-muted block text-xs">Thời gian</span>
          <span className={`font-mono text-2xl font-semibold tabular-nums ${timeLeft <= 8 ? 'text-accent' : 'text-ink'}`}>
            {timeLeft}s
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 w-full max-w-md">
        {boxes.map((slot, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleBoxClick(idx)}
            aria-label={
              slot.kind === 'cat'
                ? 'Mèo cam'
                : slot.kind === 'gold'
                  ? 'Mèo vàng'
                  : slot.kind === 'dog'
                    ? 'Chú cún'
                    : 'Thùng trống'
            }
            className="relative h-24 sm:h-28 rounded-xl bg-[#e8efe9] border border-hairline flex flex-col items-center justify-end pb-2 overflow-hidden cursor-pointer active:scale-95 transition-transform"
          >
            <div className="mb-3 h-14 flex items-end justify-center">
              <CritterSvg kind={slot.kind} hit={slot.hit} />
            </div>
            {/* Cardboard box front rim */}
            <div className="w-full px-2">
              <div className="h-5 w-full rounded-sm bg-[#d2b48c] border-2 border-ink" />
            </div>
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm font-medium text-ink text-center min-h-5">{feedback}</p>
    </div>
  );
}
