import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../lib/sound';
import type {GameState, MiniGameProps} from '../types';

interface FlyingBill {
  id: number;
  label: string;
  bg: string;
  tilt: number;
}

const DENOMINATIONS = [
  {value: 50, label: '50K', bg: '#f2b8a2'},
  {value: 100, label: '100K', bg: '#b8dfc4'},
  {value: 200, label: '200K', bg: '#f4c7a1'},
  {value: 500, label: '500K', bg: '#a8d5dc'},
];

const ROUND_SECONDS = 20;

function getMoneyQuote(totalK: number): string {
  if (totalK >= 20000) return 'Đếm kiểu này ngân hàng cũng phải nể!';
  if (totalK >= 10000) return 'Đủ tiền chốt đơn nguyên năm trà sữa rồi.';
  if (totalK >= 5000) return 'Tới tháng lương mơ ước rồi đấy.';
  if (totalK >= 1500) return 'Đủ tiền ăn sáng cả tuần rồi.';
  return 'Cứ gạt tiếp đi, tiền ảo nhưng cảm giác thật.';
}

export function CountMoneyGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [billIndex, setBillIndex] = useState(0);
  const [countBills, setCountBills] = useState(0);
  const [totalK, setTotalK] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [flying, setFlying] = useState<FlyingBill[]>([]);

  const totalRef = useRef(0);
  const flyIdRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const swipedRef = useRef(false);
  const flyTimersRef = useRef<number[]>([]);
  totalRef.current = totalK;

  useEffect(() => {
    return () => {
      flyTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const startGame = useCallback(() => {
    setBillIndex(Math.floor(Math.random() * DENOMINATIONS.length));
    setCountBills(0);
    setTotalK(0);
    setTimeLeft(ROUND_SECONDS);
    setFlying([]);
    setGameState('PLAYING');
    onPlayStart();
    playSound('click', muted);
  }, [muted, onPlayStart]);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setGameState('GAME_OVER');
          onScore(totalRef.current, 'higher');
          playSound('win', muted);
          return 0;
        }
        if (prev <= 5) {
          playSound('tick', muted);
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameState, muted, onScore]);

  const flickBill = useCallback(() => {
    if (gameState !== 'PLAYING') return;
    const current = DENOMINATIONS[billIndex];
    const nextTotal = totalRef.current + current.value;
    setTotalK(nextTotal);
    setCountBills((c) => c + 1);
    setBillIndex(Math.floor(Math.random() * DENOMINATIONS.length));
    playSound(current.value === 500 ? 'combo' : 'pop', muted);

    const id = ++flyIdRef.current;
    const tilt = (Math.random() - 0.5) * 26;
    setFlying((prev) => [...prev.slice(-6), {id, label: current.label, bg: current.bg, tilt}]);
    const tId = window.setTimeout(() => {
      setFlying((prev) => prev.filter((b) => b.id !== id));
    }, 520);
    flyTimersRef.current.push(tId);
  }, [billIndex, gameState, muted]);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.code === 'Space' || e.key === 'ArrowUp') && !e.repeat) {
        e.preventDefault();
        flickBill();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, flickBill]);

  const formatVnd = (k: number) => `${(k * 1000).toLocaleString('vi-VN')} đ`;

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
        <div className="w-40 h-20 rounded-xl bg-[#a8d5dc] border-2 border-ink flex items-center justify-between px-4 mb-5 shadow-[0_6px_0_#1a1917]">
          <span className="font-mono font-bold text-ink text-lg">500K</span>
          <span className="w-8 h-8 rounded-full border-2 border-ink bg-white/70" />
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2">
          Đếm Tiền Mỏi Tay
        </h3>
        <p className="text-ink-muted max-w-md mb-8 leading-relaxed">
          Chạm liên tục, vuốt lên hoặc nhấn phím Space để đếm nhanh xấp tiền polymer trong 20 giây. Tiền ảo nhưng tiếng đếm nghe cực đã!
        </p>
        <button
          onClick={startGame}
          className="px-7 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer whitespace-nowrap"
        >
          Bắt đầu đếm
        </button>
        {highScore !== undefined && highScore > 0 && (
          <p className="mt-6 text-sm text-ink-muted tabular-nums">
            Kỷ lục hiện tại: <strong className="text-ink font-mono">{formatVnd(highScore)}</strong>
          </p>
        )}
      </div>
    );
  }

  if (gameState === 'GAME_OVER') {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center animate-pop-in">
        <p className="text-sm text-ink-muted mb-2">Tổng cộng sau 20 giây ({countBills} tờ)</p>
        <p className="font-mono text-4xl sm:text-5xl font-semibold text-ink tabular-nums mb-2">
          {formatVnd(totalK)}
        </p>
        <p className="text-ink-muted mb-6">{getMoneyQuote(totalK)}</p>
        <button
          onClick={startGame}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          Đếm lại xấp mới
        </button>
      </div>
    );
  }

  const current = DENOMINATIONS[billIndex];

  return (
    <div className="flex flex-col items-center w-full py-2 select-none">
      <div className="w-full max-w-md flex items-center justify-between border-b border-hairline pb-3 mb-5 text-sm">
        <div>
          <span className="text-ink-muted block text-xs">Tổng đã đếm</span>
          <span className="font-mono text-xl sm:text-2xl font-semibold text-ink tabular-nums">
            {formatVnd(totalK)}
          </span>
        </div>
        <div className="text-center">
          <span className="text-ink-muted block text-xs">Số tờ</span>
          <span className="font-mono text-lg font-medium text-ink tabular-nums">{countBills}</span>
        </div>
        <div className="text-right">
          <span className="text-ink-muted block text-xs">Còn lại</span>
          <span className={`font-mono text-2xl font-semibold tabular-nums ${timeLeft <= 5 ? 'text-accent' : 'text-ink'}`}>
            {timeLeft}s
          </span>
        </div>
      </div>

      {/* Bill Stack Arena */}
      <div
        className="relative w-full max-w-md h-64 sm:h-72 rounded-xl bg-surface-muted/70 flex items-center justify-center overflow-hidden touch-none"
        onTouchStart={(e) => {
          touchStartYRef.current = e.touches[0].clientY;
          swipedRef.current = false;
        }}
        onTouchEnd={(e) => {
          if (touchStartYRef.current === null) return;
          const dy = touchStartYRef.current - e.changedTouches[0].clientY;
          touchStartYRef.current = null;
          if (dy > 24) {
            swipedRef.current = true;
            flickBill();
          }
        }}
      >
        {/* Flying flicked notes */}
        {flying.map((bill) => (
          <div
            key={bill.id}
            className="pointer-events-none absolute left-1/2 top-1/2 w-56 sm:w-64 h-28 sm:h-32 rounded-xl border-2 border-ink flex items-center justify-between px-5 opacity-90 animate-float-up"
            style={{
              backgroundColor: bill.bg,
              marginTop: '-64px',
              transform: `translate(-50%, -40px) rotate(${bill.tilt}deg)`,
            }}
          >
            <span className="font-mono font-bold text-xl text-ink">{bill.label}</span>
            <span className="w-10 h-10 rounded-full border-2 border-ink bg-white/75" />
          </div>
        ))}

        {/* Under-stack shadows */}
        <div className="absolute w-56 sm:w-64 h-28 sm:h-32 rounded-xl border-2 border-ink bg-[#d9d2c2] translate-y-4 translate-x-1" />
        <div className="absolute w-56 sm:w-64 h-28 sm:h-32 rounded-xl border-2 border-ink bg-[#e8e2d5] translate-y-2" />

        {/* Active interactive bill */}
        <button
          type="button"
          onClick={() => {
            if (swipedRef.current) {
              swipedRef.current = false;
              return;
            }
            flickBill();
          }}
          className="relative w-56 sm:w-64 h-28 sm:h-32 rounded-xl border-2 border-ink flex flex-col justify-between p-4 text-left cursor-pointer active:-translate-y-2 transition-transform shadow-sm focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40"
          style={{backgroundColor: current.bg}}
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-mono font-bold text-2xl text-ink">{current.label}</span>
            <span className="text-xs font-medium text-ink/75">GIẤY VÔ TRI</span>
          </div>
          <div className="flex items-end justify-between w-full">
            <span className="text-xs text-ink/70">Chạm để gạt tờ tiếp theo</span>
            <span className="font-mono font-bold text-sm text-ink">{current.value}.000đ</span>
          </div>
        </button>
      </div>

      <p className="mt-3 text-xs text-ink-muted text-center">
        Chạm tờ tiền, vuốt lên hoặc nhấn phím Space / Mũi tên lên thật nhanh.
      </p>
    </div>
  );
}
