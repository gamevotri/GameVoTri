import {useCallback, useEffect, useRef, useState} from 'react';
import {playBubblePop, playReveal, playWindChime, playWoodblock} from '../../lib/asmrAudio';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';

const PALETTE = ['#e04626', '#2d6a54', '#d99b26', '#2c3a4b', '#7b61a8', '#4f8cb5', '#f28b73', '#8cb5a4'];
const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

interface LuckPackProps extends MiniGameProps {
  num: number;
}

function randomHex() {
  return `#${Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, '0')}`;
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return {r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255};
}

function getColorMood(hex: string) {
  const {r, g, b} = hexToRgb(hex);
  const bright = (r * 299 + g * 587 + b * 114) / 1000;
  const max = Math.max(r, g, b);
  if (max === r && r - g > 30) return bright > 140 ? 'Ấm áp · Hoàng hôn' : 'Nồng nhiệt · Đỏ trầm';
  if (max === g && g - r > 20) return bright > 150 ? 'Tươi mát · Lá non' : 'Bình yên · Rừng sâu';
  if (max === b && b - r > 20) return bright > 150 ? 'Trong trẻo · Bầu trời' : 'Sâu lắng · Biển đêm';
  if (r > 180 && g > 160 && b < 140) return 'Rạng rỡ · Nắng mật';
  return bright > 160 ? 'Dịu nhẹ · Pastel' : 'Tối giản · Hiện đại';
}

function isLightHex(hex: string) {
  const {r, g, b} = hexToRgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

function makeDeck() {
  const deck: Array<{suit: string; rank: string}> = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({suit, rank});
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function useBump({onPlayStart, onScore}: Pick<MiniGameProps, 'onPlayStart' | 'onScore'>) {
  const startedRef = useRef(false);
  const onPlayStartRef = useRef(onPlayStart);
  const onScoreRef = useRef(onScore);
  onPlayStartRef.current = onPlayStart;
  onScoreRef.current = onScore;
  const [count, setCount] = useState(0);
  const bump = useCallback((scoreOverride?: number) => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }
    setCount((c) => {
      const next = c + 1;
      onScoreRef.current(scoreOverride ?? next, 'higher');
      return next;
    });
  }, []);
  return {count, bump};
}

// ---------- #205 Mystery Door ----------
const DOOR_PRIZES = [
  {name: 'Kho báu vàng', icon: '👑', bg: '#f7ebd0'},
  {name: 'Chú mèo đang ngủ', icon: '🐈', bg: '#f3e7dc'},
  {name: 'Cánh đồng hoa cúc', icon: '🌼', bg: '#eef3df'},
  {name: 'Một ly trà sữa trân châu', icon: '🧋', bg: '#f0e6dc'},
  {name: 'Chiếc chìa khóa bí ẩn', icon: '🗝️', bg: '#e8ebf0'},
  {name: 'Hộp kẹo cầu vồng', icon: '🍬', bg: '#f5e4ea'},
  {name: 'Bản đồ đảo lạ', icon: '🗺️', bg: '#efe8d5'},
  {name: 'Đèn lồng giấy', icon: '🏮', bg: '#f6e2dc'},
];

function MysteryDoorGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [doors, setDoors] = useState<Array<{name: string; icon: string; bg: string} | null>>([null, null, null]);
  const [msg, setMsg] = useState('Chọn một trong ba cánh cửa gỗ để mở điều bất ngờ.');

  const openDoor = (i: number) => {
    if (doors[i]) return;
    const prize = DOOR_PRIZES[Math.floor(Math.random() * DOOR_PRIZES.length)];
    setDoors((prev) => prev.map((d, idx) => (idx === i ? prize : d)));
    setMsg(`Cửa 0${i + 1} mở ra: ${prize.name}!`);
    playReveal(muted, 'rare');
    bump();
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-5 py-2">
      <div className="grid grid-cols-3 gap-4 w-full">
        {[0, 1, 2].map((i) => {
          const prize = doors[i];
          const wood = ['#8c6239', '#6e5239', '#5a6148'][i];
          return (
            <button
              key={i}
              type="button"
              onClick={() => openDoor(i)}
              className="relative h-48 rounded-t-full rounded-b-lg border-2 border-ink overflow-hidden cursor-pointer transition-transform hover:-translate-y-0.5"
              style={{backgroundColor: prize ? prize.bg : '#2a241f'}}
            >
              {prize ? (
                <div className="flex flex-col items-center justify-center gap-2 p-2 h-full">
                  <span className="text-4xl">{prize.icon}</span>
                  <span className="text-xs font-semibold text-ink text-center leading-tight">{prize.name}</span>
                </div>
              ) : (
                <div
                  className="w-full h-full flex flex-col items-center justify-center relative"
                  style={{backgroundColor: wood}}
                >
                  <div className="w-3/4 h-3/4 rounded-t-full border border-white/25 flex items-center justify-center">
                    <span className="font-mono text-xl font-bold text-[#f7ebd0]">0{i + 1}</span>
                  </div>
                  <div className="absolute right-4 top-1/2 w-3.5 h-3.5 rounded-full bg-[#e5b84b] border border-ink" />
                </div>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-sm font-medium text-ink text-center">{msg}</p>
      {doors.some(Boolean) && (
        <button
          type="button"
          onClick={() => {
            setDoors([null, null, null]);
            setMsg('Đã khép lại cả ba cánh cửa. Mời bạn chọn lại!');
            playSound('click', muted);
          }}
          className="px-4 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-semibold text-ink cursor-pointer"
        >
          Đóng lại cả 3 cửa
        </button>
      )}
    </div>
  );
}

// ---------- #206 Lucky Number ----------
function LuckyNumberGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [maxVal, setMaxVal] = useState(999);
  const [display, setDisplay] = useState(777);
  const [rolling, setRolling] = useState(false);
  const [history, setHistory] = useState<number[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
  }, []);

  const roll = () => {
    if (rolling) return;
    setRolling(true);
    let ticks = 0;
    const finalNum = 1 + Math.floor(Math.random() * maxVal);
    timerRef.current = window.setInterval(() => {
      ticks += 1;
      setDisplay(1 + Math.floor(Math.random() * maxVal));
      playWoodblock(muted, 1.0 + (ticks % 4) * 0.1);
      if (ticks >= 12) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setDisplay(finalNum);
        setHistory((prev) => [finalNum, ...prev].slice(0, 6));
        setRolling(false);
        playReveal(muted, finalNum % 11 === 0 ? 'legendary' : 'rare');
        bump(finalNum);
      }
    }, 55);
  };

  const digits = String(display).padStart(String(maxVal).length, '0').split('');

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-5 py-2">
      <div className="flex gap-2">
        {[100, 999, 9999].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              if (!rolling) setMaxVal(m);
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold cursor-pointer ${
              maxVal === m ? 'bg-ink text-surface border-ink' : 'bg-surface border-hairline text-ink'
            }`}
          >
            1–{m}
          </button>
        ))}
      </div>
      <div className="flex gap-2.5">
        {digits.map((d, i) => (
          <div
            key={i}
            className="w-16 h-24 rounded-xl border-2 border-ink bg-surface flex items-center justify-center font-mono text-5xl font-bold text-ink shadow-sm"
          >
            {d}
          </div>
        ))}
      </div>
      <button
        type="button"
        disabled={rolling}
        onClick={roll}
        className="px-7 py-2.5 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-60 text-white font-semibold cursor-pointer"
      >
        {rolling ? 'Đang quay số...' : 'Quay số may mắn'}
      </button>
      {history.length > 0 && (
        <div className="text-xs font-mono text-ink-muted">
          Gần đây: {history.join(' · ')}
        </div>
      )}
    </div>
  );
}

// ---------- #207 Random Button ----------
const BUTTON_FX = [
  {name: 'Pháo giấy rực rỡ', bg: '#f6ebd4', kind: 'confetti'},
  {name: 'Sóng lan đồng tâm', bg: '#ddeaf2', kind: 'ripple'},
  {name: 'Rung lắc nhẹ nhàng', bg: '#f4dfda', kind: 'shake'},
  {name: 'Mưa sao băng', bg: '#1e2436', kind: 'stars'},
  {name: 'Đổi sắc cầu vồng', bg: '#efe4f4', kind: 'rainbow'},
  {name: 'Bong bóng bay lên', bg: '#e0f0ec', kind: 'bubbles'},
] as const;

function RandomButtonGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const [fx, setFx] = useState<(typeof BUTTON_FX)[number] | null>(null);
  const [tick, setTick] = useState(0);
  const [shaking, setShaking] = useState(false);
  const shakeTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
  }, []);

  const press = () => {
    const next = BUTTON_FX[Math.floor(Math.random() * BUTTON_FX.length)];
    setFx(next);
    setTick((t) => t + 1);
    if (next.kind === 'shake') {
      setShaking(true);
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => setShaking(false), 260);
    }
    const sounds = [
      () => playBubblePop(muted, true),
      () => playWindChime(muted),
      () => playReveal(muted, 'epic'),
      () => playWoodblock(muted, 0.8 + Math.random() * 0.7),
      () => playSound('combo', muted),
    ];
    sounds[Math.floor(Math.random() * sounds.length)]();
    bump();
  };

  const dark = fx?.kind === 'stars';

  return (
    <div
      className={`w-full max-w-md mx-auto rounded-2xl border-2 border-ink p-6 flex flex-col items-center justify-center gap-5 relative overflow-hidden min-h-[260px] transition-all duration-150 ${
        shaking ? 'translate-x-2 -rotate-1' : ''
      }`}
      style={{backgroundColor: fx?.bg ?? '#f2e8e4'}}
    >
      {fx?.kind === 'ripple' && (
        <div key={tick} className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-24 h-24 rounded-full border-4 border-[#4f8cb5]/50 animate-ping" />
        </div>
      )}
      {fx?.kind === 'confetti' && (
        <div key={tick} className="pointer-events-none absolute inset-0">
          {Array.from({length: 14}).map((_, i) => (
            <span
              key={i}
              className="absolute w-3 h-3 rounded-sm"
              style={{
                left: `${10 + ((i * 37 + tick * 13) % 80)}%`,
                top: `${10 + ((i * 29 + tick * 17) % 75)}%`,
                backgroundColor: PALETTE[i % PALETTE.length],
                transform: `rotate(${i * 32}deg)`,
              }}
            />
          ))}
        </div>
      )}
      {fx?.kind === 'stars' && (
        <div key={tick} className="pointer-events-none absolute inset-0">
          {Array.from({length: 12}).map((_, i) => (
            <span
              key={i}
              className="absolute text-[#f2cf7e] text-lg"
              style={{
                left: `${8 + ((i * 41 + tick * 19) % 84)}%`,
                top: `${8 + ((i * 23 + tick * 11) % 80)}%`,
              }}
            >
              ✦
            </span>
          ))}
        </div>
      )}
      {fx?.kind === 'bubbles' && (
        <div key={tick} className="pointer-events-none absolute inset-0">
          {Array.from({length: 10}).map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full border-2 border-[#2d6a54]/40 bg-white/40"
              style={{
                width: `${16 + (i % 4) * 10}px`,
                height: `${16 + (i % 4) * 10}px`,
                left: `${10 + ((i * 31 + tick * 7) % 78)}%`,
                top: `${12 + ((i * 37 + tick * 13) % 72)}%`,
              }}
            />
          ))}
        </div>
      )}
      {fx?.kind === 'rainbow' && (
        <div
          key={tick}
          className="pointer-events-none absolute inset-x-0 top-0 h-3"
          style={{background: 'linear-gradient(90deg, #e04626, #d99b26, #2d6a54, #4f8cb5, #7b61a8)'}}
        />
      )}

      <button
        type="button"
        onClick={press}
        className="relative z-10 w-36 h-36 rounded-full border-4 border-ink bg-accent hover:bg-accent-hover active:translate-y-1.5 text-white font-display font-bold text-lg shadow-[0_8px_0_#1a1917] active:shadow-[0_2px_0_#1a1917] transition-all cursor-pointer"
      >
        BẤM ĐI!
      </button>
      <p className={`relative z-10 text-sm font-medium ${dark ? 'text-white' : 'text-ink'}`}>
        {fx ? `Hiệu ứng #${count}: ${fx.name}` : 'Bấm nút đỏ để xem chuyện gì xảy ra.'}
      </p>
    </div>
  );
}

// ---------- #208 Card Draw ----------
function CardDrawGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [deck, setDeck] = useState(() => makeDeck());
  const [card, setCard] = useState<{suit: string; rank: string} | null>(null);
  const [drawn, setDrawn] = useState<Array<{suit: string; rank: string}>>([]);
  const [dragOffset, setDragOffset] = useState({x: 0, y: 0, dragging: false});
  const startRef = useRef<{x: number; y: number; moved: boolean} | null>(null);

  const draw = useCallback(() => {
    setDeck((cur) => {
      const nextDeck = cur.length === 0 ? makeDeck() : cur;
      const [top, ...rest] = nextDeck;
      setCard(top);
      setDrawn((prev) => [top, ...prev].slice(0, 5));
      return rest;
    });
    playWoodblock(muted, 1.25);
    bump();
  }, [bump, muted]);

  const shuffle = () => {
    setDeck(makeDeck());
    setCard(null);
    setDrawn([]);
    setDragOffset({x: 0, y: 0, dragging: false});
    playSound('click', muted);
  };

  const isRed = card?.suit === '♥' || card?.suit === '♦';

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4 py-2">
      <div className="relative flex items-center justify-center w-48 h-64">
        <div className="absolute w-44 h-60 rounded-2xl border-2 border-ink/40 bg-surface-muted translate-x-1.5 translate-y-1.5" />
        <div
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            startRef.current = {x: e.clientX, y: e.clientY, moved: false};
            setDragOffset({x: 0, y: 0, dragging: true});
          }}
          onPointerMove={(e) => {
            const st = startRef.current;
            if (!st) return;
            const dx = e.clientX - st.x;
            const dy = e.clientY - st.y;
            if (Math.hypot(dx, dy) > 8) st.moved = true;
            setDragOffset({x: dx, y: dy * 0.35, dragging: true});
          }}
          onPointerUp={() => {
            const st = startRef.current;
            startRef.current = null;
            if (!st) return;
            if (Math.abs(dragOffset.x) > 55 || !st.moved) {
              draw();
            }
            setDragOffset({x: 0, y: 0, dragging: false});
          }}
          onPointerCancel={() => {
            startRef.current = null;
            setDragOffset({x: 0, y: 0, dragging: false});
          }}
          style={{
            transform: `translate(${dragOffset.x}px, ${dragOffset.y}px) rotate(${dragOffset.x * 0.14}deg)`,
          }}
          className={`relative z-10 w-44 h-60 rounded-2xl border-2 border-ink bg-surface flex flex-col justify-between p-4 shadow-sm touch-none select-none cursor-grab active:cursor-grabbing ${
            dragOffset.dragging ? '' : 'transition-transform duration-300 ease-out'
          }`}
        >
          {card ? (
            <>
              <div className={`font-mono text-xl font-bold leading-none ${isRed ? 'text-accent' : 'text-ink'}`}>
                {card.rank}
                <span className="ml-0.5">{card.suit}</span>
              </div>
              <div className={`text-6xl text-center ${isRed ? 'text-accent' : 'text-ink'}`}>{card.suit}</div>
              <div className={`font-mono text-xl font-bold leading-none self-end rotate-180 ${isRed ? 'text-accent' : 'text-ink'}`}>
                {card.rank}
                <span className="ml-0.5">{card.suit}</span>
              </div>
            </>
          ) : (
            <div className="w-full h-full rounded-xl border border-dashed border-ink/30 flex flex-col items-center justify-center gap-1 bg-surface-muted px-3 text-center">
              <span className="font-mono text-sm font-bold text-ink">52 lá</span>
              <span className="text-[11px] text-ink-muted">Vuốt hoặc chạm lá bài để rút</span>
            </div>
          )}
        </div>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={draw}
          className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
        >
          Rút bài ({deck.length}/52)
        </button>
        <button
          type="button"
          onClick={shuffle}
          className="px-4 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-medium text-ink cursor-pointer"
        >
          Tráo bộ
        </button>
      </div>
      {drawn.length > 0 && (
        <div className="flex gap-1.5 text-xs font-mono">
          {drawn.map((c, i) => (
            <span
              key={i}
              className={`px-2 py-1 rounded border border-hairline bg-surface ${
                c.suit === '♥' || c.suit === '♦' ? 'text-accent' : 'text-ink'
              }`}
            >
              {c.rank}
              {c.suit}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- #209 Mystery Color ----------
function MysteryColorGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [hex, setHex] = useState('#4f8cb5');
  const [history, setHistory] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const reveal = () => {
    const next = randomHex();
    setHex(next);
    setHistory((prev) => [next, ...prev].slice(0, 6));
    setCopied(false);
    playBubblePop(muted);
    bump();
  };

  const copy = () => {
    navigator.clipboard?.writeText(hex.toUpperCase()).catch(() => {});
    setCopied(true);
    playSound('click', muted);
  };

  const mood = getColorMood(hex);
  const {r, g, b} = hexToRgb(hex);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div
        className="w-full h-48 rounded-2xl border-2 border-ink flex flex-col items-center justify-center gap-2 transition-colors duration-500 p-4"
        style={{backgroundColor: hex}}
      >
        <button
          type="button"
          onClick={copy}
          className="px-4 py-2 rounded-lg bg-surface text-ink font-mono text-lg font-bold border border-ink/20 cursor-pointer hover:bg-surface-muted"
        >
          {copied ? 'Đã sao chép!' : hex.toUpperCase()}
        </button>
        <span className={`text-xs font-medium ${isLightHex(hex) ? 'text-ink' : 'text-white'}`}>
          {mood} · RGB({r}, {g}, {b})
        </span>
      </div>
      <button
        type="button"
        onClick={reveal}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Khám phá màu bí ẩn
      </button>
      {history.length > 0 && (
        <div className="flex gap-2">
          {history.map((h, i) => (
            <button
              key={`${h}-${i}`}
              type="button"
              onClick={() => setHex(h)}
              title={h.toUpperCase()}
              className="w-8 h-8 rounded-full border border-ink cursor-pointer"
              style={{backgroundColor: h}}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- #211 Pick a Cup ----------
function PickACupGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [ballIdx, setBallIdx] = useState(() => Math.floor(Math.random() * 3));
  const [picked, setPicked] = useState<number | null>(null);
  const [shuffling, setShuffling] = useState(false);
  const [msg, setMsg] = useState('Chọn chiếc cốc đang úp viên ngọc đỏ.');
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const choose = (i: number) => {
    if (shuffling) return;
    if (picked !== null) {
      setShuffling(true);
      setPicked(null);
      setMsg('Đang tráo cốc...');
      playSound('click', muted);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setBallIdx(Math.floor(Math.random() * 3));
        setShuffling(false);
        setMsg('Tráo xong! Viên ngọc đỏ đang nằm ở cốc nào?');
      }, 450);
      return;
    }
    setPicked(i);
    if (i === ballIdx) {
      setMsg('Chuẩn luôn! Viên ngọc đỏ nằm ngay dưới cốc này.');
      playReveal(muted, 'epic');
      bump();
    } else {
      setMsg(`Hụt rồi! Ngọc nằm dưới cốc số ${ballIdx + 1}. Chạm để tráo lại.`);
      playSound('error', muted);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-5 py-2">
      <div className="grid grid-cols-3 gap-5 w-full">
        {[0, 1, 2].map((i) => {
          const lifted = picked !== null;
          const hasBall = i === ballIdx;
          return (
            <button
              key={i}
              type="button"
              onClick={() => choose(i)}
              className="relative h-40 flex flex-col items-center justify-end cursor-pointer"
            >
              {lifted && hasBall && (
                <div className="absolute bottom-8 w-10 h-10 rounded-full bg-accent border-2 border-ink shadow-sm" />
              )}
              <div
                className={`w-24 h-20 rounded-t-3xl border-2 border-ink transition-transform duration-300 ${
                  lifted
                    ? i === picked
                      ? '-translate-y-12 bg-surface-muted'
                      : '-translate-y-9 bg-[#3f5368]'
                    : shuffling
                      ? 'translate-x-2 bg-[#2c3a4b]'
                      : 'bg-[#2c3a4b] hover:-translate-y-1'
                }`}
              />
              <span className="mt-2 font-mono text-xs text-ink-muted">Cốc {i + 1}</span>
            </button>
          );
        })}
      </div>
      <p className="text-sm font-medium text-ink text-center">{msg}</p>
    </div>
  );
}

// ---------- #213 Random Animal ----------
const ANIMALS = [
  {name: 'Mèo cam', desc: 'Lười biếng thích ngủ trưa trên nắng.', color: '#e8954f', kind: 'cat'},
  {name: 'Gấu trúc', desc: 'Ăn trúc cả ngày và lăn tròn.', color: '#d8dde3', kind: 'panda'},
  {name: 'Thỏ trắng', desc: 'Tai dài vểnh lên nghe tiếng cà rốt.', color: '#f2eae0', kind: 'bunny'},
  {name: 'Cáo đỏ', desc: 'Lanh lợi, hay tò mò trong rừng thu.', color: '#d95838', kind: 'fox'},
  {name: 'Ếch xanh', desc: 'Ngồi lá sen kêu ộp ộp mỗi khi mưa.', color: '#5fa378', kind: 'frog'},
  {name: 'Chim cánh cụt', desc: 'Lạch bạch đáng yêu dưới trời tuyết.', color: '#394f6b', kind: 'penguin'},
  {name: 'Shiba vàng', desc: 'Luôn mỉm cười đầy tự hào.', color: '#e0a943', kind: 'shiba'},
  {name: 'Cá voi xanh', desc: 'Bơi thong dong giữa đại dương.', color: '#4f8cb5', kind: 'whale'},
] as const;

function AnimalSvg({kind, color}: {kind: (typeof ANIMALS)[number]['kind']; color: string}) {
  return (
    <svg viewBox="0 0 120 120" className="w-32 h-32">
      {(kind === 'cat' || kind === 'fox' || kind === 'shiba') && (
        <>
          <polygon points="24,52 30,20 52,40" fill={color} stroke="#1a1917" strokeWidth="3.5" strokeLinejoin="round" />
          <polygon points="96,52 90,20 68,40" fill={color} stroke="#1a1917" strokeWidth="3.5" strokeLinejoin="round" />
        </>
      )}
      {kind === 'bunny' && (
        <>
          <ellipse cx="42" cy="28" rx="10" ry="22" fill={color} stroke="#1a1917" strokeWidth="3.5" />
          <ellipse cx="78" cy="28" rx="10" ry="22" fill={color} stroke="#1a1917" strokeWidth="3.5" />
          <ellipse cx="42" cy="28" rx="4" ry="13" fill="#f2b5c4" />
          <ellipse cx="78" cy="28" rx="4" ry="13" fill="#f2b5c4" />
        </>
      )}
      {kind === 'panda' && (
        <>
          <circle cx="30" cy="30" r="14" fill="#1a1917" />
          <circle cx="90" cy="30" r="14" fill="#1a1917" />
        </>
      )}
      {kind === 'frog' && (
        <>
          <circle cx="36" cy="34" r="14" fill={color} stroke="#1a1917" strokeWidth="3.5" />
          <circle cx="84" cy="34" r="14" fill={color} stroke="#1a1917" strokeWidth="3.5" />
        </>
      )}
      <ellipse cx="60" cy="68" rx={kind === 'whale' ? 48 : 40} ry={kind === 'whale' ? 32 : 36} fill={color} stroke="#1a1917" strokeWidth="3.5" />
      {kind === 'panda' && (
        <>
          <ellipse cx="44" cy="64" rx="11" ry="9" fill="#1a1917" />
          <ellipse cx="76" cy="64" rx="11" ry="9" fill="#1a1917" />
        </>
      )}
      {kind === 'penguin' && <ellipse cx="60" cy="76" rx="26" ry="24" fill="#faf8f3" />}
      {kind === 'whale' && <path d="M18 76 Q60 92 102 76 L98 86 Q60 102 22 86 Z" fill="#faf8f3" />}
      {kind === 'fox' && <path d="M24 76 Q60 102 96 76 Q80 98 60 102 Q40 98 24 76 Z" fill="#faf8f3" />}
      <circle cx={kind === 'frog' ? 36 : 44} cy={kind === 'frog' ? 34 : 62} r="4.5" fill={kind === 'panda' ? '#faf8f3' : '#1a1917'} />
      <circle cx={kind === 'frog' ? 84 : 76} cy={kind === 'frog' ? 34 : 62} r="4.5" fill={kind === 'panda' ? '#faf8f3' : '#1a1917'} />
      {kind === 'penguin' ? (
        <polygon points="52,70 68,70 60,82" fill="#e8954f" stroke="#1a1917" strokeWidth="2" />
      ) : kind === 'whale' ? (
        <path d="M52 72 Q60 78 68 72" fill="none" stroke="#1a1917" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="60" cy="73" r="4" fill="#1a1917" />
          <path d="M50 81 Q60 88 70 81" fill="none" stroke="#1a1917" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function RandomAnimalGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [idx, setIdx] = useState(0);
  const animal = ANIMALS[idx];

  const summon = () => {
    let next = Math.floor(Math.random() * ANIMALS.length);
    if (next === idx) next = (next + 1) % ANIMALS.length;
    setIdx(next);
    playBubblePop(muted);
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4 py-2">
      <div className="w-full rounded-2xl border-2 border-ink bg-[#f8f5ef] p-6 flex flex-col items-center gap-2">
        <AnimalSvg kind={animal.kind} color={animal.color} />
        <p className="font-display text-2xl font-bold text-ink">{animal.name}</p>
        <p className="text-sm text-ink-muted text-center">{animal.desc}</p>
      </div>
      <button
        type="button"
        onClick={summon}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Triệu hồi bạn mới
      </button>
    </div>
  );
}

// ---------- #214 Lucky Star ----------
const WISHES = [
  'Hôm nay bạn sẽ gặp một niềm vui nhỏ bất ngờ!',
  'Món ăn ngon nhất đang chờ bạn vào bữa tối.',
  'Việc đang lo rồi sẽ nhẹ như lông hồng.',
  'Có người vừa nghĩ thật tốt về bạn đấy.',
  'Nghỉ tay uống một ngụm nước mát đi nào!',
  'Một cơ hội thú vị đang lặng lẽ tới gần.',
  'Sự kiên nhẫn của bạn sắp được đền đáp.',
  'Cười nhẹ một cái, mọi thứ sẽ dễ thương hơn.',
];
const SKY_STARS = [
  [14, 24], [28, 52], [44, 20], [62, 38], [78, 18],
  [88, 56], [52, 68], [22, 76], [72, 74], [36, 40],
];

function LuckyStarGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [wish, setWish] = useState('Chạm vào một ngôi sao trên bầu trời đêm để nhận lời nhắn.');
  const [active, setActive] = useState<number | null>(null);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div className="relative w-full aspect-[16/10] rounded-2xl border-2 border-ink bg-[#1b2236] overflow-hidden">
        {SKY_STARS.map(([x, y], i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setActive(i);
              setWish(WISHES[Math.floor(Math.random() * WISHES.length)]);
              playWindChime(muted);
              bump();
            }}
            style={{left: `${x}%`, top: `${y}%`}}
            className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform ${
              active === i ? 'text-[#ffe082] scale-150' : 'text-[#dce5f5] hover:scale-125'
            }`}
          >
            <span className="text-2xl">✦</span>
          </button>
        ))}
        <div className="absolute bottom-3 inset-x-4 text-center text-xs font-mono text-[#a9b8d4]">
          Bầu trời sao ước nguyện
        </div>
      </div>
      <p className="text-sm font-medium text-ink text-center min-h-[2.2rem]">{wish}</p>
    </div>
  );
}

// ---------- #217 Random Weather ----------
const WEATHER_LIST = [
  {name: 'Nắng ấm', bg: '#f6ebd0', fg: '#d99b26', note: 'Trời trong veo, hợp đi dạo.', kind: 'sun'},
  {name: 'Mưa rào', bg: '#cfdce8', fg: '#3f6d94', note: 'Nghe tiếng mưa ngủ trưa hết sẩy.', kind: 'rain'},
  {name: 'Tuyết rơi', bg: '#e6ecf2', fg: '#5a7899', note: 'Lạnh buốt, nhớ uống ca cao nóng.', kind: 'snow'},
  {name: 'Gió nhẹ', bg: '#dcebe3', fg: '#2d6a54', note: 'Mát rượi, cây lá đung đưa.', kind: 'wind'},
  {name: 'Hoàng hôn', bg: '#f2cfc0', fg: '#c94c2c', note: 'Ánh cam rực rỡ cuối ngày.', kind: 'sunset'},
  {name: 'Sương mù', bg: '#dcdfe0', fg: '#5f6368', note: 'Mơ màng như Đà Lạt sáng sớm.', kind: 'fog'},
] as const;

function RandomWeatherGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [idx, setIdx] = useState(0);
  const w = WEATHER_LIST[idx];

  const nextWeather = () => {
    let next = Math.floor(Math.random() * WEATHER_LIST.length);
    if (next === idx) next = (next + 1) % WEATHER_LIST.length;
    setIdx(next);
    playWindChime(muted);
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div
        className="w-full aspect-[16/10] rounded-2xl border-2 border-ink relative overflow-hidden flex flex-col items-center justify-end p-5 transition-colors duration-500"
        style={{backgroundColor: w.bg}}
      >
        <svg viewBox="0 0 320 200" className="absolute inset-0 w-full h-full">
          {w.kind === 'sun' && (
            <>
              <circle cx="160" cy="78" r="34" fill="#f0b63a" />
              {Array.from({length: 8}).map((_, i) => {
                const a = (i / 8) * Math.PI * 2;
                return (
                  <line
                    key={i}
                    x1={160 + Math.cos(a) * 44}
                    y1={78 + Math.sin(a) * 44}
                    x2={160 + Math.cos(a) * 58}
                    y2={78 + Math.sin(a) * 58}
                    stroke="#f0b63a"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                );
              })}
            </>
          )}
          {w.kind === 'rain' && (
            <>
              <path d="M90 76 Q90 48 122 48 Q138 26 172 34 Q202 30 212 54 Q238 56 234 78 Z" fill="#6f879e" />
              {Array.from({length: 12}).map((_, i) => (
                <line
                  key={i}
                  x1={95 + i * 12}
                  y1={92 + (i % 3) * 14}
                  x2={86 + i * 12}
                  y2={122 + (i % 3) * 14}
                  stroke="#3f6d94"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              ))}
            </>
          )}
          {w.kind === 'snow' && (
            <>
              {Array.from({length: 16}).map((_, i) => (
                <circle key={i} cx={25 + i * 18} cy={28 + ((i * 37) % 120)} r={4 + (i % 3)} fill="#ffffff" />
              ))}
            </>
          )}
          {w.kind === 'wind' && (
            <>
              {[50, 82, 114].map((y, i) => (
                <path
                  key={i}
                  d={`M40 ${y} Q140 ${y - 16} 210 ${y} T280 ${y - 8}`}
                  fill="none"
                  stroke="#2d6a54"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              ))}
            </>
          )}
          {w.kind === 'sunset' && (
            <>
              <circle cx="160" cy="132" r="46" fill="#e04626" />
              <rect x="0" y="132" width="320" height="68" fill="#5b3438" />
            </>
          )}
          {w.kind === 'fog' && (
            <>
              {[42, 74, 106, 138].map((y, i) => (
                <rect key={i} x={24 + (i % 2) * 32} y={y} width="240" height="14" rx="7" fill="#faf8f3" opacity="0.72" />
              ))}
            </>
          )}
        </svg>
        <div className="relative z-10 px-4 py-1.5 rounded-lg bg-surface/90 border border-ink/20 text-center">
          <p className="font-display text-lg font-bold text-ink">{w.name}</p>
          <p className="text-xs text-ink-muted">{w.note}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={nextWeather}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Đổi thời tiết ngẫu nhiên
      </button>
    </div>
  );
}

// ---------- #221 Yes or No? ----------
function YesNoGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<'YES' | 'NO' | null>(null);
  const [thinking, setThinking] = useState(false);
  const mutedRef = useRef(muted);
  const timerRef = useRef<number | null>(null);
  mutedRef.current = muted;

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const ask = () => {
    if (thinking) return;
    setThinking(true);
    setAnswer(null);
    playSound('click', mutedRef.current);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const yes = Math.random() < 0.5;
      setAnswer(yes ? 'YES' : 'NO');
      setThinking(false);
      playReveal(mutedRef.current, yes ? 'rare' : 'common');
      bump();
    }, 520);
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4 py-2">
      <input
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Nhập câu hỏi bạn đang phân vân..."
        className="w-full px-4 py-2.5 rounded-lg border border-hairline bg-surface text-sm text-ink"
      />
      <div
        className={`w-44 h-44 rounded-full border-2 border-ink flex items-center justify-center font-display text-4xl font-bold text-white transition-all duration-300 ${
          thinking ? 'animate-spin' : ''
        }`}
        style={{
          backgroundColor: answer === 'YES' ? '#2d6a54' : answer === 'NO' ? '#e04626' : '#2c3a4b',
        }}
      >
        {thinking ? '…' : answer ?? '?'}
      </div>
      <button
        type="button"
        onClick={ask}
        disabled={thinking}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-60 text-white font-semibold cursor-pointer"
      >
        Nhận câu trả lời
      </button>
      <p className="text-sm font-medium text-ink text-center">
        {answer === 'YES'
          ? 'YES — Triển luôn không cần nghĩ nhiều!'
          : answer === 'NO'
            ? 'NO — Khoan đã, để dịp khác nhé!'
            : 'Nghĩ kỹ câu hỏi rồi nhấn nút.'}
      </p>
    </div>
  );
}

// ---------- #224 Random Face ----------
const SKIN_TONES = ['#fce4d0', '#f4d0b2', '#e0b18a', '#f2e4e8', '#e2eedd'];
const MOODS = ['Vui vẻ', 'Ngạc nhiên', 'Ngầu lòi', 'Bối rối', 'Cười tít mắt', 'Buồn ngủ'];

function RandomFaceGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [f, setF] = useState({skin: 0, eye: 0, brow: 0, mouth: 0, hat: 0, mood: 0});

  const randomize = () => {
    setF({
      skin: Math.floor(Math.random() * SKIN_TONES.length),
      eye: Math.floor(Math.random() * 4),
      brow: Math.floor(Math.random() * 3),
      mouth: Math.floor(Math.random() * 4),
      hat: Math.floor(Math.random() * 4),
      mood: Math.floor(Math.random() * MOODS.length),
    });
    playBubblePop(muted);
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div className="w-full rounded-2xl border-2 border-ink bg-[#f8f5ef] p-6 flex flex-col items-center gap-2">
        <svg viewBox="0 0 140 140" className="w-36 h-36">
          {f.hat === 1 && <path d="M36 44 Q70 10 104 44 Z" fill="#e04626" stroke="#1a1917" strokeWidth="3.5" />}
          {f.hat === 2 && <rect x="44" y="14" width="52" height="28" rx="6" fill="#2c3a4b" stroke="#1a1917" strokeWidth="3.5" />}
          {f.hat === 3 && <circle cx="70" cy="28" r="14" fill="#d99b26" stroke="#1a1917" strokeWidth="3.5" />}
          <circle cx="70" cy="76" r="46" fill={SKIN_TONES[f.skin]} stroke="#1a1917" strokeWidth="4" />
          {/* brows */}
          {f.brow === 0 && (
            <>
              <path d="M44 56 L58 56" stroke="#1a1917" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M82 56 L96 56" stroke="#1a1917" strokeWidth="3.5" strokeLinecap="round" />
            </>
          )}
          {f.brow === 1 && (
            <>
              <path d="M44 52 L58 59" stroke="#1a1917" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M96 52 L82 59" stroke="#1a1917" strokeWidth="3.5" strokeLinecap="round" />
            </>
          )}
          {f.brow === 2 && (
            <>
              <path d="M44 58 Q51 50 58 58" fill="none" stroke="#1a1917" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M82 58 Q89 50 96 58" fill="none" stroke="#1a1917" strokeWidth="3.5" strokeLinecap="round" />
            </>
          )}
          {/* eyes */}
          {f.eye === 0 && (
            <>
              <circle cx="51" cy="70" r="6" fill="#1a1917" />
              <circle cx="89" cy="70" r="6" fill="#1a1917" />
            </>
          )}
          {f.eye === 1 && (
            <>
              <path d="M43 72 Q51 62 59 72" fill="none" stroke="#1a1917" strokeWidth="4" strokeLinecap="round" />
              <path d="M81 72 Q89 62 97 72" fill="none" stroke="#1a1917" strokeWidth="4" strokeLinecap="round" />
            </>
          )}
          {f.eye === 2 && (
            <>
              <circle cx="51" cy="70" r="9" fill="#faf8f3" stroke="#1a1917" strokeWidth="3" />
              <circle cx="53" cy="70" r="3.5" fill="#1a1917" />
              <circle cx="89" cy="70" r="9" fill="#faf8f3" stroke="#1a1917" strokeWidth="3" />
              <circle cx="87" cy="70" r="3.5" fill="#1a1917" />
            </>
          )}
          {f.eye === 3 && (
            <>
              <line x1="43" y1="70" x2="59" y2="70" stroke="#1a1917" strokeWidth="4" strokeLinecap="round" />
              <circle cx="89" cy="70" r="6" fill="#1a1917" />
            </>
          )}
          {/* cheeks */}
          <circle cx="38" cy="86" r="6" fill="#f28b73" opacity="0.5" />
          <circle cx="102" cy="86" r="6" fill="#f28b73" opacity="0.5" />
          {/* mouth */}
          {f.mouth === 0 && <path d="M50 96 Q70 112 90 96" fill="none" stroke="#1a1917" strokeWidth="4" strokeLinecap="round" />}
          {f.mouth === 1 && <circle cx="70" cy="100" r="8" fill="#1a1917" />}
          {f.mouth === 2 && <line x1="54" y1="98" x2="86" y2="98" stroke="#1a1917" strokeWidth="4" strokeLinecap="round" />}
          {f.mouth === 3 && <path d="M50 102 Q70 88 90 102" fill="none" stroke="#1a1917" strokeWidth="4" strokeLinecap="round" />}
        </svg>
        <p className="font-mono text-xs text-ink-muted">Biểu cảm: {MOODS[f.mood]}</p>
      </div>
      <button
        type="button"
        onClick={randomize}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Đổi khuôn mặt mới
      </button>
    </div>
  );
}

// ---------- #225 Color Picker ----------
function ColorPickerGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [hex, setHex] = useState('#e04626');
  const [copied, setCopied] = useState(false);

  const pick = () => {
    setHex(randomHex());
    setCopied(false);
    playWoodblock(muted, 1.3);
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div className="w-full grid grid-cols-5 gap-2">
        {PALETTE.slice(0, 5).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              setHex(p);
              setCopied(false);
              playSound('click', muted);
            }}
            className={`h-10 rounded-lg border cursor-pointer ${hex === p ? 'border-2 border-ink' : 'border-ink/25'}`}
            style={{backgroundColor: p}}
          />
        ))}
      </div>
      <div
        className="w-full h-36 rounded-xl border-2 border-ink flex items-center justify-between px-5 transition-colors"
        style={{backgroundColor: hex}}
      >
        <span className="px-3 py-1.5 rounded bg-surface font-mono text-lg font-bold text-ink border border-ink/20">
          {hex.toUpperCase()}
        </span>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(hex.toUpperCase()).catch(() => {});
            setCopied(true);
            playSound('click', muted);
          }}
          className="px-3 py-1.5 rounded bg-surface text-xs font-semibold text-ink border border-ink/20 cursor-pointer"
        >
          {copied ? 'Đã copy' : 'Copy Hex'}
        </button>
      </div>
      <button
        type="button"
        onClick={pick}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Chọn màu ngẫu nhiên
      </button>
    </div>
  );
}

// ---------- #226 Lucky Slot ----------
const SLOT_ICONS = ['★', '◆', '♥', '☀', '☾'];

function LuckySlotGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [reels, setReels] = useState(['★', '◆', '♥']);
  const [spinning, setSpinning] = useState(false);
  const [msg, setMsg] = useState('Quay ba ô biểu tượng để săn bộ ba trùng khớp!');
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
  }, []);

  const spin = () => {
    if (spinning) return;
    setSpinning(true);
    setMsg('Đang quay...');
    const finalReels = [0, 1, 2].map(() => SLOT_ICONS[Math.floor(Math.random() * SLOT_ICONS.length)]);
    let step = 0;
    timerRef.current = window.setInterval(() => {
      step += 1;
      setReels([
        step >= 8 ? finalReels[0] : SLOT_ICONS[Math.floor(Math.random() * SLOT_ICONS.length)],
        step >= 13 ? finalReels[1] : SLOT_ICONS[Math.floor(Math.random() * SLOT_ICONS.length)],
        step >= 18 ? finalReels[2] : SLOT_ICONS[Math.floor(Math.random() * SLOT_ICONS.length)],
      ]);
      if (step === 8 || step === 13) playWoodblock(muted, 1.3);
      if (step >= 18) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setSpinning(false);
        const win = finalReels[0] === finalReels[1] && finalReels[1] === finalReels[2];
        const pair = !win && (finalReels[0] === finalReels[1] || finalReels[1] === finalReels[2] || finalReels[0] === finalReels[2]);
        setMsg(win ? 'NỔ HŨ! Trùng cả 3 biểu tượng!' : pair ? 'Suýt trúng! Trùng 2 biểu tượng.' : 'Thử thêm lượt nữa nhé.');
        playReveal(muted, win ? 'legendary' : pair ? 'rare' : 'common');
        bump(win ? 10 : pair ? 2 : 1);
      }
    }, 55);
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-5 py-2">
      <div className="grid grid-cols-3 gap-3 w-full p-3 rounded-2xl border-2 border-ink bg-[#2c3a4b]">
        {reels.map((sym, i) => (
          <div
            key={i}
            className="h-28 rounded-xl border-2 border-ink bg-surface flex items-center justify-center font-display text-5xl text-accent"
          >
            {sym}
          </div>
        ))}
      </div>
      <button
        type="button"
        disabled={spinning}
        onClick={spin}
        className="px-7 py-2.5 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-60 text-white font-semibold cursor-pointer"
      >
        {spinning ? 'Đang quay...' : 'Quay Slot'}
      </button>
      <p className="text-sm font-medium text-ink text-center">{msg}</p>
    </div>
  );
}

// ---------- #227 Random Shape ----------
function RandomShapeGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [sides, setSides] = useState(5);
  const [innerRatio, setInnerRatio] = useState(0.82);
  const [rot, setRot] = useState(0);
  const [col, setCol] = useState('#4f8cb5');
  const velRef = useRef(0);
  const dragRef = useRef<{angle: number; dragging: boolean}>({angle: 0, dragging: false});

  useEffect(() => {
    let raf = 0;
    const step = () => {
      if (!dragRef.current.dragging && Math.abs(velRef.current) > 0.12) {
        setRot((r) => (r + velRef.current + 360) % 360);
        velRef.current *= 0.94;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  const drawNext = () => {
    setSides(3 + Math.floor(Math.random() * 10));
    setInnerRatio(Math.random() < 0.45 ? 0.4 + Math.random() * 0.2 : 0.78 + Math.random() * 0.24);
    setRot(Math.floor(Math.random() * 360));
    velRef.current = 0;
    setCol(PALETTE[Math.floor(Math.random() * PALETTE.length)]);
    playWoodblock(muted, 1.0 + Math.random() * 0.5);
    bump();
  };

  const totalPts = sides * 2;
  const pts = Array.from({length: totalPts})
    .map((_, i) => {
      const a = (i / totalPts) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 1 ? 56 * innerRatio : 56;
      return `${70 + Math.cos(a) * r},${70 + Math.sin(a) * r}`;
    })
    .join(' ');

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div className="w-full rounded-2xl border-2 border-ink bg-[#faf8f3] p-5 flex flex-col items-center gap-2">
        <svg
          viewBox="0 0 140 140"
          className="w-40 h-40 touch-none select-none cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const rect = e.currentTarget.getBoundingClientRect();
            const dx = e.clientX - (rect.left + rect.width / 2);
            const dy = e.clientY - (rect.top + rect.height / 2);
            dragRef.current = {angle: Math.atan2(dy, dx), dragging: true};
            velRef.current = 0;
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.dragging) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const dx = e.clientX - (rect.left + rect.width / 2);
            const dy = e.clientY - (rect.top + rect.height / 2);
            const ang = Math.atan2(dy, dx);
            let da = ((ang - dragRef.current.angle) * 180) / Math.PI;
            if (da > 180) da -= 360;
            if (da < -180) da += 360;
            dragRef.current.angle = ang;
            velRef.current = da * 1.15;
            setRot((r) => (r + da + 360) % 360);
            const dist = Math.hypot(dx, dy) / (rect.width / 2);
            setInnerRatio(Math.max(0.32, Math.min(1.05, dist)));
          }}
          onPointerUp={() => {
            dragRef.current.dragging = false;
            playWoodblock(muted, 1.1);
            bump();
          }}
          onPointerCancel={() => {
            dragRef.current.dragging = false;
          }}
        >
          <polygon
            points={pts}
            fill={col}
            stroke="#1a1917"
            strokeWidth="4"
            strokeLinejoin="round"
            transform={`rotate(${rot} 70 70)`}
          />
          <circle cx="70" cy="70" r="4" fill="#1a1917" />
        </svg>
        <p className="font-mono text-xs text-ink-muted text-center">
          {innerRatio < 0.72 ? `Ngôi sao ${sides} cánh` : `Đa giác ${sides} cạnh`} · góc {Math.round(rot)}° · Kéo xoay hoặc nắn cánh
        </p>
      </div>
      <button
        type="button"
        onClick={drawNext}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Vẽ hình ngẫu nhiên
      </button>
    </div>
  );
}

// ---------- #229 Pick a Star ----------
const STAR_FX = [
  {label: 'Tia sáng vàng', color: '#f0b63a', sym: '✦'},
  {label: 'Vòng aura tím', color: '#7b61a8', sym: '◎'},
  {label: 'Pháo sáng đỏ', color: '#e04626', sym: '✸'},
  {label: 'Ánh ngọc xanh', color: '#2d6a54', sym: '✧'},
  {label: 'Trăng lưỡi liềm', color: '#4f8cb5', sym: '☾'},
  {label: 'Hoa lấp lánh', color: '#f28b73', sym: '✿'},
  {label: 'Chớp cầu vồng', color: '#d99b26', sym: '⚡'},
];

function PickAStarGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [opened, setOpened] = useState<Array<number | null>>(Array(7).fill(null));
  const [msg, setMsg] = useState('Chọn một ngôi sao phát sáng để mở hiệu ứng ẩn!');

  const pickStar = (i: number) => {
    const fxIdx = Math.floor(Math.random() * STAR_FX.length);
    setOpened((prev) => prev.map((v, idx) => (idx === i ? fxIdx : v)));
    setMsg(`Ngôi sao #${i + 1} bung hiệu ứng: ${STAR_FX[fxIdx].label}`);
    playWindChime(muted);
    bump();
  };

  return (
    <div className="w-full max-w-lg mx-auto flex flex-col items-center gap-4">
      <div className="w-full rounded-2xl border-2 border-ink bg-[#1b2236] p-6 flex flex-wrap justify-center gap-4">
        {opened.map((fxIdx, i) => {
          const fx = fxIdx !== null ? STAR_FX[fxIdx] : null;
          return (
            <button
              key={i}
              type="button"
              onClick={() => pickStar(i)}
              className="w-16 h-16 rounded-full border-2 flex items-center justify-center text-3xl cursor-pointer transition-transform hover:scale-110"
              style={{
                borderColor: fx ? fx.color : '#ffe082',
                backgroundColor: fx ? `${fx.color}33` : 'rgba(255,224,130,0.12)',
                color: fx ? fx.color : '#ffe082',
              }}
            >
              {fx ? fx.sym : '★'}
            </button>
          );
        })}
      </div>
      <p className="text-sm font-medium text-ink text-center">{msg}</p>
    </div>
  );
}

// ---------- #230 Random Sound ----------
function RandomSoundGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [lastSound, setLastSound] = useState('Chưa phát âm thanh nào');
  const [bars, setBars] = useState([24, 48, 36, 62, 42, 28, 54, 30]);

  const trigger = () => {
    const list = [
      {name: 'Bong bóng Pop', fn: () => playBubblePop(muted, true)},
      {name: 'Mõ gỗ trầm', fn: () => playWoodblock(muted, 0.7)},
      {name: 'Mõ gỗ thanh', fn: () => playWoodblock(muted, 1.45)},
      {name: 'Chuông gió', fn: () => playWindChime(muted)},
      {name: 'Quà hiếm mở', fn: () => playReveal(muted, 'epic')},
      {name: 'Cú chạm giòn', fn: () => playSound('click', muted)},
      {name: 'Ăn điểm nhanh', fn: () => playSound('eat', muted)},
      {name: 'Chiến thắng mini', fn: () => playSound('win', muted)},
    ];
    const picked = list[Math.floor(Math.random() * list.length)];
    picked.fn();
    setLastSound(picked.name);
    setBars(Array.from({length: 8}, () => 18 + Math.floor(Math.random() * 68)));
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-5">
      <div className="w-full h-36 rounded-2xl border-2 border-ink bg-[#1e2630] px-6 flex items-end justify-between gap-2 pb-4">
        {bars.map((h, i) => (
          <div
            key={i}
            className="flex-1 rounded-t bg-[#7dd3fc] transition-all duration-200"
            style={{height: `${h}%`}}
          />
        ))}
      </div>
      <p className="text-sm font-medium text-ink">Âm vừa phát: {lastSound}</p>
      <button
        type="button"
        onClick={trigger}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Phát âm thanh ngẫu nhiên
      </button>
    </div>
  );
}

// ---------- #231 Tiny Lottery ----------
function TinyLotteryGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [picks, setPicks] = useState<number[]>([]);
  const [history, setHistory] = useState<number[][]>([]);

  const drawTicket = () => {
    const set = new Set<number>();
    while (set.size < 6) set.add(1 + Math.floor(Math.random() * 45));
    const sorted = Array.from(set).sort((a, b) => a - b);
    setPicks(sorted);
    setHistory((prev) => [sorted, ...prev].slice(0, 3));
    playReveal(muted, 'rare');
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-5">
      <div className="flex flex-wrap justify-center gap-2.5 min-h-[3.5rem]">
        {picks.length > 0 ? (
          picks.map((n, i) => (
            <div
              key={i}
              className="w-12 h-12 rounded-full border-2 border-ink flex items-center justify-center font-mono font-bold text-white"
              style={{backgroundColor: PALETTE[i % PALETTE.length]}}
            >
              {n}
            </div>
          ))
        ) : (
          <span className="text-sm text-ink-muted">Nhấn nút để rút bộ 6 số từ 1 đến 45</span>
        )}
      </div>
      <button
        type="button"
        onClick={drawTicket}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Rút vé 6 số
      </button>
      {history.length > 0 && (
        <div className="w-full flex flex-col gap-1 text-center font-mono text-xs text-ink-muted">
          {history.map((h, i) => (
            <div key={i}>Vé #{history.length - i}: {h.join(' - ')}</div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- #232 Mystery Orb ----------
const ORB_MOODS = [
  {name: 'Hào quang bình yên', c1: '#7dd3fc', c2: '#3b82f6'},
  {name: 'Hào quang mộng mơ', c1: '#e9d5ff', c2: '#7b61a8'},
  {name: 'Hào quang lửa ấm', c1: '#fde68a', c2: '#e04626'},
  {name: 'Hào quang rừng sâu', c1: '#a7f3d0', c2: '#2d6a54'},
  {name: 'Hào quang hồng mai', c1: '#fbcfe8', c2: '#d94f70'},
];

function MysteryOrbGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [orbIdx, setOrbIdx] = useState(1);
  const orb = ORB_MOODS[orbIdx];

  const touch = () => {
    let next = Math.floor(Math.random() * ORB_MOODS.length);
    if (next === orbIdx) next = (next + 1) % ORB_MOODS.length;
    setOrbIdx(next);
    playWindChime(muted);
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4 py-2">
      <button type="button" onClick={touch} className="cursor-pointer group flex flex-col items-center">
        <div
          className="w-40 h-40 rounded-full border-2 border-ink shadow-lg transition-all duration-500 group-hover:scale-105 relative"
          style={{
            background: `radial-gradient(circle at 35% 30%, #ffffff, ${orb.c1} 35%, ${orb.c2} 95%)`,
          }}
        >
          <div className="absolute top-6 left-7 w-10 h-6 rounded-full bg-white/50 rotate-[-25deg]" />
        </div>
        <div className="w-28 h-6 -mt-2 rounded-t-lg rounded-b-xl border-2 border-ink bg-[#6b4d32]" />
      </button>
      <p className="text-sm font-medium text-ink">{orb.name}</p>
    </div>
  );
}

// ---------- #233 Random Planet Name ----------
const PLANET_PREFIX = ['Aether', 'Nova', 'Zeph', 'Lyra', 'Kora', 'Vex', 'Orbi', 'Sola', 'Talo', 'Nebu'];
const PLANET_SUFFIX = ['is', 'on', 'ia', 'ar', 'ux', 'ea', 'os', 'um', 'ix', 'or'];

function RandomPlanetNameGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [info, setInfo] = useState({
    name: 'Aetheris-07',
    sector: 'Cánh tay Orion',
    temp: '-24°C',
    gravity: '0.82g',
    color: '#4f8cb5',
  });

  const generate = () => {
    const p = PLANET_PREFIX[Math.floor(Math.random() * PLANET_PREFIX.length)];
    const s = PLANET_SUFFIX[Math.floor(Math.random() * PLANET_SUFFIX.length)];
    const num = String(1 + Math.floor(Math.random() * 98)).padStart(2, '0');
    const sectors = ['Cánh tay Orion', 'Tinh vân Mèo', 'Vành đai Bạc', 'Vùng Tối 9', 'Cụm Sao Xanh'];
    setInfo({
      name: `${p}${s}-${num}`,
      sector: sectors[Math.floor(Math.random() * sectors.length)],
      temp: `${-160 + Math.floor(Math.random() * 340)}°C`,
      gravity: `${(0.2 + Math.random() * 2.1).toFixed(2)}g`,
      color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
    });
    playWindChime(muted);
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div className="w-full rounded-2xl border-2 border-ink bg-[#1b2236] text-[#f0f4fa] p-6 flex items-center gap-5">
        <div
          className="w-20 h-20 rounded-full shrink-0 border-2 border-white/40 transition-colors"
          style={{background: `radial-gradient(circle at 30% 30%, #ffffffaa, ${info.color})`}}
        />
        <div className="flex flex-col gap-1">
          <p className="font-display text-2xl font-bold">{info.name}</p>
          <p className="font-mono text-xs text-[#a9b8d4]">{info.sector}</p>
          <p className="font-mono text-xs text-[#a9b8d4]">
            Nhiệt độ: {info.temp} · Trọng lực: {info.gravity}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={generate}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Đặt tên hành tinh mới
      </button>
    </div>
  );
}

// ---------- #234 Lucky Tile ----------
const TILE_FILLERS = ['·', '○', '◇', '△', '□', '×', '≈', '•'];

function LuckyTileGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [goldIdx, setGoldIdx] = useState(() => Math.floor(Math.random() * 9));
  const [revealed, setRevealed] = useState<Array<string | null>>(Array(9).fill(null));
  const [found, setFound] = useState(false);
  const [msg, setMsg] = useState('Lật từng ô để tìm ngôi sao vàng ẩn giấu!');

  const flip = (i: number) => {
    if (revealed[i] || found) return;
    if (i === goldIdx) {
      setRevealed((prev) => prev.map((v, idx) => (idx === i ? '★' : v)));
      setFound(true);
      setMsg('Tìm thấy rồi! Ngôi sao vàng nằm ở ô này!');
      playReveal(muted, 'legendary');
      bump();
    } else {
      const sym = TILE_FILLERS[i % TILE_FILLERS.length];
      setRevealed((prev) => prev.map((v, idx) => (idx === i ? sym : v)));
      setMsg(`Ô số ${i + 1} chưa phải ngôi sao vàng. Thử tiếp nhé!`);
      playWoodblock(muted, 0.9 + (i % 4) * 0.12);
    }
  };

  const reset = () => {
    setGoldIdx(Math.floor(Math.random() * 9));
    setRevealed(Array(9).fill(null));
    setFound(false);
    setMsg('Đã giấu lại ngôi sao vàng vào ô khác!');
    playSound('click', muted);
  };

  return (
    <div className="w-full max-w-sm mx-auto flex flex-col items-center gap-4">
      <div className="grid grid-cols-3 gap-3 w-full">
        {revealed.map((val, i) => (
          <button
            key={i}
            type="button"
            onClick={() => flip(i)}
            className={`h-24 rounded-xl border-2 border-ink font-display text-4xl cursor-pointer transition-colors ${
              val === '★'
                ? 'bg-[#f7d86a] text-ink'
                : val
                  ? 'bg-surface text-ink-muted'
                  : 'bg-surface-muted hover:bg-hairline text-ink-muted'
            }`}
          >
            {val ?? '?'}
          </button>
        ))}
      </div>
      <p className="text-sm font-medium text-ink text-center">{msg}</p>
      <button
        type="button"
        onClick={reset}
        className="px-4 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-semibold text-ink cursor-pointer"
      >
        Úp lại bảng
      </button>
    </div>
  );
}

// ---------- #235 Random Symbol ----------
const SYMBOLS_META = [
  {sym: '✦', name: 'Ngôi sao bốn cánh'},
  {sym: '◆', name: 'Hình thoi đặc'},
  {sym: '☾', name: 'Trăng lưỡi liềm'},
  {sym: '▲', name: 'Tam giác cân'},
  {sym: '♥', name: 'Trái tim'},
  {sym: '☀', name: 'Mặt trời'},
  {sym: '♫', name: 'Nốt nhạc đôi'},
  {sym: '⚡', name: 'Tia chớp'},
  {sym: '✿', name: 'Bông hoa nhỏ'},
  {sym: '∞', name: 'Vô cực'},
];

function RandomSymbolGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [idx, setIdx] = useState(0);
  const [col, setCol] = useState('#2c3a4b');
  const [angle, setAngle] = useState(0);

  const next = () => {
    setIdx(Math.floor(Math.random() * SYMBOLS_META.length));
    setCol(PALETTE[Math.floor(Math.random() * PALETTE.length)]);
    setAngle([-15, 0, 15, 30, -30][Math.floor(Math.random() * 5)]);
    playWoodblock(muted, 1.15);
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div className="w-full h-44 rounded-2xl border-2 border-ink bg-surface flex flex-col items-center justify-center gap-2">
        <span
          className="text-7xl transition-transform duration-300"
          style={{color: col, transform: `rotate(${angle}deg)`}}
        >
          {SYMBOLS_META[idx].sym}
        </span>
        <p className="font-mono text-xs text-ink-muted">
          {SYMBOLS_META[idx].name} · {col.toUpperCase()}
        </p>
      </div>
      <button
        type="button"
        onClick={next}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Nhận biểu tượng mới
      </button>
    </div>
  );
}

// ---------- #237 Mystery Potion ----------
const INGREDIENTS = [
  {name: 'Lá bạc hà', color: '#4cb08a'},
  {name: 'Bụi sao', color: '#f2cf7e'},
  {name: 'Quả mọng tím', color: '#8f5ec2'},
  {name: 'Ớt lửa', color: '#e04626'},
  {name: 'Sương mai', color: '#58a6d6'},
  {name: 'Cánh hoa đào', color: '#f28b9c'},
];

function MysteryPotionGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [mixed, setMixed] = useState<Array<(typeof INGREDIENTS)[number]>>([]);
  const [msg, setMsg] = useState('Chọn đúng 3 nguyên liệu để pha chế bình thuốc bí ẩn!');

  const add = (ing: (typeof INGREDIENTS)[number]) => {
    const next = mixed.length >= 3 ? [ing] : [...mixed, ing];
    setMixed(next);
    playBubblePop(muted);
    if (next.length === 3) {
      setMsg(`Pha xong: ${next.map((x) => x.name).join(' + ')}!`);
      playWindChime(muted);
      bump();
    } else {
      setMsg(`Đã thả ${next.length}/3 nguyên liệu...`);
    }
  };

  const c1 = mixed[0]?.color ?? '#d8e2e8';
  const c2 = mixed[1]?.color ?? c1;
  const c3 = mixed[2]?.color ?? c2;

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div className="relative w-32 h-40 rounded-b-full rounded-t-xl border-4 border-ink overflow-hidden bg-surface">
        <div
          className="absolute bottom-0 inset-x-0 transition-all duration-500"
          style={{
            height: `${mixed.length === 0 ? 18 : mixed.length * 30}%`,
            background: `linear-gradient(180deg, ${c3}, ${c2}, ${c1})`,
          }}
        />
      </div>
      <div className="grid grid-cols-3 gap-2 w-full">
        {INGREDIENTS.map((ing) => (
          <button
            key={ing.name}
            type="button"
            onClick={() => add(ing)}
            className="px-2 py-2 rounded-lg border border-ink/25 bg-surface hover:bg-surface-muted text-xs font-semibold text-ink cursor-pointer flex items-center gap-1.5 justify-center"
          >
            <span className="w-3 h-3 rounded-full shrink-0" style={{backgroundColor: ing.color}} />
            {ing.name}
          </button>
        ))}
      </div>
      <p className="text-sm font-medium text-ink text-center">{msg}</p>
    </div>
  );
}

// ---------- #238 Random Pattern ----------
function RandomPatternGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [seed, setSeed] = useState(1);
  const [fg, setFg] = useState('#2c3a4b');
  const [bg, setBg] = useState('#f2ece2');
  const [mode, setMode] = useState(0);

  const regen = () => {
    setSeed((s) => s + 1 + Math.floor(Math.random() * 9));
    setMode(Math.floor(Math.random() * 4));
    setFg(PALETTE[Math.floor(Math.random() * PALETTE.length)]);
    setBg(['#f5efe4', '#eef2f5', '#f2ecee', '#edf2ed'][Math.floor(Math.random() * 4)]);
    playWoodblock(muted, 1.1);
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div
        className="w-full aspect-[16/10] rounded-2xl border-2 border-ink overflow-hidden grid grid-cols-6 grid-rows-4"
        style={{backgroundColor: bg}}
      >
        {Array.from({length: 24}).map((_, i) => {
          const rot = ((i * 37 + seed * 19) % 4) * 90;
          return (
            <svg key={i} viewBox="0 0 40 40" className="w-full h-full">
              {mode === 0 && <path d="M0 0 L40 0 L0 40 Z" fill={fg} transform={`rotate(${rot} 20 20)`} />}
              {mode === 1 && <path d="M0 0 A40 40 0 0 1 40 40 L0 40 Z" fill={fg} transform={`rotate(${rot} 20 20)`} />}
              {mode === 2 && <circle cx="20" cy="20" r={(seed + i) % 2 === 0 ? 12 : 6} fill={fg} />}
              {mode === 3 && <polygon points="20,4 36,20 20,36 4,20" fill={(seed + i) % 2 === 0 ? fg : 'transparent'} stroke={fg} strokeWidth="3" />}
            </svg>
          );
        })}
      </div>
      <button
        type="button"
        onClick={regen}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Tạo họa tiết mới
      </button>
    </div>
  );
}

// ---------- #239 Which One? ----------
function WhichOneGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [input, setInput] = useState('');
  const [options, setOptions] = useState(['Trà sữa', 'Cà phê đá', 'Sinh tố bơ', 'Nước cam']);
  const [active, setActive] = useState<number | null>(null);
  const [picking, setPicking] = useState(false);
  const [msg, setMsg] = useState('Thêm hoặc xoá lựa chọn rồi để hệ thống chốt giúp bạn!');
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
  }, []);

  const choose = () => {
    if (picking) return;
    setPicking(true);
    let step = 0;
    const winner = Math.floor(Math.random() * options.length);
    timerRef.current = window.setInterval(() => {
      step += 1;
      setActive(step % options.length);
      playWoodblock(muted, 1.3);
      if (step >= 10 && step % options.length === winner) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setActive(winner);
        setPicking(false);
        setMsg(`Chốt đơn: ${options[winner]}!`);
        playReveal(muted, 'rare');
        bump();
      }
    }, 90);
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-3">
      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Thêm lựa chọn..."
          className="flex-1 px-3 py-2 rounded-lg border border-hairline bg-surface text-sm text-ink"
        />
        <button
          type="button"
          onClick={() => {
            const t = input.trim();
            if (!t || options.length >= 8) return;
            setOptions((prev) => [...prev, t]);
            setInput('');
          }}
          className="px-4 py-2 rounded-lg bg-ink text-surface text-xs font-semibold cursor-pointer"
        >
          Thêm
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt, i) => (
          <button
            key={`${opt}-${i}`}
            type="button"
            onClick={() => !picking && setOptions((prev) => (prev.length > 2 ? prev.filter((_, idx) => idx !== i) : prev))}
            className={`px-3 py-2 rounded-lg border text-sm font-medium cursor-pointer transition-colors ${
              active === i ? 'bg-accent text-white border-accent' : 'bg-surface border-hairline text-ink'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={picking}
        onClick={choose}
        className="self-center px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
      >
        Chọn giúp tôi
      </button>
      <p className="text-sm font-medium text-center text-ink">{msg}</p>
    </div>
  );
}

// ---------- #240 Lucky Drop (real Plinko canvas) ----------
const PLINKO_SCORES = [10, 50, 100, 200, 100, 50, 10];

function LuckyDropGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [msg, setMsg] = useState('Nhấn thả bóng hoặc chạm lên phía trên bảng đinh!');
  const [dropping, setDropping] = useState(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const ballRef = useRef<{x: number; y: number; vx: number; vy: number; active: boolean}>({
    x: 170,
    y: 16,
    vx: 0,
    vy: 0,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const W = 340;
    const H = 260;
    const pegs: Array<{x: number; y: number}> = [];
    for (let r = 0; r < 5; r++) {
      const cols = r % 2 === 0 ? 6 : 5;
      const startX = r % 2 === 0 ? 45 : 70;
      for (let c = 0; c < cols; c++) {
        pegs.push({x: startX + c * 50, y: 52 + r * 34});
      }
    }

    let raf = 0;
    const loop = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#f5efe4';
      ctx.fillRect(0, 0, W, H);

      // Buckets
      const bw = W / PLINKO_SCORES.length;
      PLINKO_SCORES.forEach((sc, i) => {
        ctx.fillStyle = sc === 200 ? '#e04626' : sc === 100 ? '#d99b26' : '#e2dbd0';
        ctx.fillRect(i * bw + 2, H - 34, bw - 4, 32);
        ctx.strokeStyle = '#1a1917';
        ctx.strokeRect(i * bw + 2, H - 34, bw - 4, 32);
        ctx.fillStyle = sc >= 100 ? '#ffffff' : '#1a1917';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(sc), i * bw + bw / 2, H - 14);
      });

      // Pegs
      pegs.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#2c3a4b';
        ctx.fill();
      });

      // Ball physics
      const b = ballRef.current;
      if (b.active) {
        b.vy += 0.24;
        b.x += b.vx;
        b.y += b.vy;
        if (b.x < 10) {
          b.x = 10;
          b.vx = Math.abs(b.vx) * 0.7;
        }
        if (b.x > W - 10) {
          b.x = W - 10;
          b.vx = -Math.abs(b.vx) * 0.7;
        }
        for (const p of pegs) {
          const dx = b.x - p.x;
          const dy = b.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d < 13 && d > 0) {
            const nx = dx / d;
            const ny = dy / d;
            b.x = p.x + nx * 13;
            b.y = p.y + ny * 13;
            const dot = b.vx * nx + b.vy * ny;
            b.vx = (b.vx - 2 * dot * nx) * 0.68 + (Math.random() - 0.5) * 0.8;
            b.vy = (b.vy - 2 * dot * ny) * 0.62;
            playWoodblock(mutedRef.current, 1.5);
          }
        }
        if (b.y >= H - 42) {
          b.active = false;
          const idx = Math.max(0, Math.min(PLINKO_SCORES.length - 1, Math.floor(b.x / bw)));
          const pts = PLINKO_SCORES[idx];
          setDropping(false);
          setMsg(`Bóng rơi trúng ô ${pts} điểm!`);
          playReveal(mutedRef.current, pts >= 100 ? 'legendary' : 'rare');
          bump(pts);
        }
      }

      if (b.active || b.y > 0) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = '#e04626';
        ctx.fill();
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [bump]);

  const dropAt = (x?: number) => {
    if (ballRef.current.active) return;
    ballRef.current = {
      x: x ?? 60 + Math.random() * 220,
      y: 18,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 0,
      active: true,
    };
    setDropping(true);
    setMsg('Bóng đang nảy qua chốt đinh...');
  };

  return (
    <div className="w-full max-w-sm mx-auto flex flex-col items-center gap-3">
      <canvas
        ref={canvasRef}
        width={340}
        height={260}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 340;
          dropAt(x);
        }}
        className="w-full rounded-xl border-2 border-ink cursor-pointer"
      />
      <button
        type="button"
        disabled={dropping}
        onClick={() => dropAt()}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-60 text-white font-semibold cursor-pointer"
      >
        Thả bóng
      </button>
      <p className="text-sm font-medium text-ink">{msg}</p>
    </div>
  );
}

// ---------- #241 Mystery Tunnel ----------
const TUNNELS = [
  {name: 'Hầm Lam', c1: '#233b6e', c2: '#6ec5e9', end: 'Bãi biển bình minh'},
  {name: 'Hầm San Hô', c1: '#6e233b', c2: '#f2a47e', end: 'Vương quốc kẹo ngọt'},
  {name: 'Hầm Ngọc Lục', c1: '#1d473a', c2: '#89d6b3', end: 'Khu rừng đom đóm'},
];

function MysteryTunnelGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [active, setActive] = useState(0);
  const speedRef = useRef(0.02);
  const [msg, setMsg] = useState('Chọn một đường hầm để lao qua!');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let offset = 0;
    let raf = 0;
    const loop = () => {
      const t = TUNNELS[active];
      offset = (offset + speedRef.current) % 1;
      speedRef.current = Math.max(0.012, speedRef.current * 0.985);
      ctx.fillStyle = t.c1;
      ctx.fillRect(0, 0, 340, 210);
      for (let i = 0; i < 8; i++) {
        const p = (i / 8 + offset) % 1;
        const r = Math.pow(p, 2.2) * 230;
        ctx.beginPath();
        ctx.arc(170, 105, r, 0, Math.PI * 2);
        ctx.strokeStyle = i % 2 === 0 ? t.c2 : '#faf8f3';
        ctx.globalAlpha = 0.25 + p * 0.7;
        ctx.lineWidth = 4 + p * 12;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3">
      <canvas ref={canvasRef} width={340} height={210} className="w-full rounded-2xl border-2 border-ink" />
      <div className="flex gap-2">
        {TUNNELS.map((t, i) => (
          <button
            key={t.name}
            type="button"
            onClick={() => {
              setActive(i);
              speedRef.current = 0.09;
              setMsg(`Cuối ${t.name}: Bạn tới ${t.end}!`);
              playWindChime(muted);
              bump();
            }}
            className="px-3.5 py-2 rounded-lg border-2 border-ink text-xs font-semibold text-white cursor-pointer"
            style={{backgroundColor: t.c1}}
          >
            {t.name}
          </button>
        ))}
      </div>
      <p className="text-sm font-medium text-ink">{msg}</p>
    </div>
  );
}

// ---------- #242 Random Firework ----------
function RandomFireworkGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Array<{x: number; y: number; vx: number; vy: number; life: number; color: string}>>([]);

  const burst = useCallback(
    (bx?: number, by?: number) => {
      const cx = bx ?? 60 + Math.random() * 220;
      const cy = by ?? 40 + Math.random() * 90;
      const baseColor = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      const n = 28 + Math.floor(Math.random() * 18);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.1;
        const spd = 1.4 + Math.random() * 3.0;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 1,
          color: i % 3 === 0 ? '#ffe082' : baseColor,
        });
      }
      playBubblePop(muted, true);
      bump();
    },
    [bump, muted],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    const loop = () => {
      ctx.fillStyle = 'rgba(20, 25, 42, 0.24)';
      ctx.fillRect(0, 0, 340, 220);
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0.02);
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.05;
        p.life *= 0.965;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };
    ctx.fillStyle = '#14192a';
    ctx.fillRect(0, 0, 340, 220);
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3">
      <canvas
        ref={canvasRef}
        width={340}
        height={220}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          burst(((e.clientX - rect.left) / rect.width) * 340, ((e.clientY - rect.top) / rect.height) * 220);
        }}
        className="w-full rounded-2xl border-2 border-ink cursor-crosshair"
      />
      <button
        type="button"
        onClick={() => burst()}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Bắn pháo hoa
      </button>
    </div>
  );
}

// ---------- #243 Lucky Fish ----------
const FISH_LIST = [
  {name: 'Cá vàng', rarity: 'Phổ biến', color: '#e8954f'},
  {name: 'Cá hề', rarity: 'Hiếm nhẹ', color: '#e04626'},
  {name: 'Cá beta xanh', rarity: 'Hiếm', color: '#4f8cb5'},
  {name: 'Cá koi vàng', rarity: 'Cực hiếm', color: '#d99b26'},
  {name: 'Cá nóc tròn', rarity: 'Vui tính', color: '#8cb5a4'},
  {name: 'Chiếc giày cũ', rarity: 'Siêu nhọ', color: '#7c5a3c'},
];

function LuckyFishGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [casting, setCasting] = useState(false);
  const [biting, setBiting] = useState(false);
  const [pullY, setPullY] = useState(0);
  const [caught, setCaught] = useState<(typeof FISH_LIST)[number] | null>(null);
  const [msg, setMsg] = useState('Chạm mặt hồ thả câu hoặc vuốt lên để giật cần!');
  const mutedRef = useRef(muted);
  const timerRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  mutedRef.current = muted;

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const reelIn = useCallback(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const f = FISH_LIST[Math.floor(Math.random() * FISH_LIST.length)];
    setCaught(f);
    setCasting(false);
    setBiting(false);
    setPullY(0);
    setMsg(`Câu được ${f.name} (${f.rarity})!`);
    playReveal(mutedRef.current, f.rarity === 'Cực hiếm' ? 'legendary' : 'rare');
    bump();
  }, [bump]);

  const cast = useCallback(() => {
    if (casting) return;
    setCasting(true);
    setBiting(false);
    setCaught(null);
    setPullY(0);
    setMsg('Đang thả phao... Chờ cá đớp rồi kéo lên!');
    playSound('click', mutedRef.current);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setBiting(true);
      setMsg('Cá cắn câu rồi! Vuốt lên hoặc chạm để giật cần!');
      playBubblePop(mutedRef.current, true);
    }, 520);
  }, [casting]);

  const bobberY = casting ? (biting ? 106 - pullY * 0.45 : 95 - pullY * 0.3) : 58;

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          startYRef.current = e.clientY;
          if (!casting) cast();
        }}
        onPointerMove={(e) => {
          if (startYRef.current === null || !casting) return;
          const upPull = Math.max(0, startYRef.current - e.clientY);
          setPullY(Math.min(70, upPull));
          if (upPull > 42 && biting) {
            startYRef.current = null;
            reelIn();
          }
        }}
        onPointerUp={() => {
          if (biting && startYRef.current !== null) {
            reelIn();
          }
          startYRef.current = null;
          setPullY(0);
        }}
        className="w-full aspect-[16/10] rounded-2xl border-2 border-ink bg-[#cbe3ee] relative overflow-hidden flex items-center justify-center touch-none select-none cursor-pointer"
      >
        <div className="absolute inset-x-0 top-0 h-1/3 bg-[#e9f2f7]" />
        <svg viewBox="0 0 260 160" className="w-full h-full relative z-10 pointer-events-none">
          <line x1="130" y1="0" x2="130" y2={bobberY} stroke="#1a1917" strokeWidth="2.5" />
          <circle cx="130" cy={bobberY} r={biting ? 8.5 : 7} fill={biting ? '#d99b26' : '#e04626'} stroke="#1a1917" strokeWidth="2" />
          {casting && (
            <ellipse
              cx="130"
              cy={bobberY}
              rx={biting ? 28 : 20}
              ry={biting ? 8 : 5}
              fill="none"
              stroke="#faf8f3"
              strokeWidth={biting ? '3' : '2'}
            />
          )}
          {caught && !casting && (
            <g transform="translate(100, 74)">
              {caught.name === 'Chiếc giày cũ' ? (
                <path d="M12 20 L34 20 L34 38 L52 40 L52 52 L10 52 Z" fill={caught.color} stroke="#1a1917" strokeWidth="3" />
              ) : (
                <>
                  <polygon points="8,24 22,12 22,36" fill={caught.color} stroke="#1a1917" strokeWidth="2.5" />
                  <ellipse cx="38" cy="24" rx="20" ry="13" fill={caught.color} stroke="#1a1917" strokeWidth="2.5" />
                  <circle cx="48" cy="20" r="2.8" fill="#1a1917" />
                </>
              )}
            </g>
          )}
        </svg>
      </div>
      <p className="text-sm font-medium text-ink text-center">{msg}</p>
      <button
        type="button"
        onClick={biting ? reelIn : cast}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        {biting ? 'Giật cần ngay!' : casting ? 'Đang đợi cá đớp...' : 'Thả câu'}
      </button>
    </div>
  );
}

// ---------- #244 Random Flag ----------
const FLAGS: Array<{name: string; colors: string[]; vertical?: boolean; star?: boolean; circle?: boolean}> = [
  {name: 'Việt Nam', colors: ['#da251d'], star: true},
  {name: 'Nhật Bản', colors: ['#faf8f3'], circle: true},
  {name: 'Pháp', colors: ['#0055a4', '#faf8f3', '#ef4135'], vertical: true},
  {name: 'Đức', colors: ['#1a1917', '#dd0000', '#ffce00']},
  {name: 'Ý', colors: ['#009246', '#faf8f3', '#ce2b37'], vertical: true},
  {name: 'Thái Lan', colors: ['#a51931', '#faf8f3', '#2d2a4a', '#faf8f3', '#a51931']},
  {name: 'Hà Lan', colors: ['#ae1c28', '#faf8f3', '#21468b']},
  {name: 'Bỉ', colors: ['#1a1917', '#fae042', '#ed2939'], vertical: true},
  {name: 'Ba Lan', colors: ['#faf8f3', '#dc143c']},
  {name: 'Indonesia', colors: ['#ce1126', '#faf8f3']},
  {name: 'Ireland', colors: ['#169b62', '#faf8f3', '#ff883e'], vertical: true},
  {name: 'Ukraine', colors: ['#0057b7', '#ffd700']},
  {name: 'Áo', colors: ['#ed2939', '#faf8f3', '#ed2939']},
  {name: 'Nga', colors: ['#faf8f3', '#0039a6', '#d52b1e']},
];

function RandomFlagGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [idx, setIdx] = useState(0);
  const flag = FLAGS[idx];

  const nextFlag = () => {
    let next = Math.floor(Math.random() * FLAGS.length);
    if (next === idx) next = (next + 1) % FLAGS.length;
    setIdx(next);
    playWoodblock(muted, 1.15);
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div className="w-64 h-40 rounded-xl border-2 border-ink overflow-hidden flex flex-col relative shadow-sm">
        {flag.vertical ? (
          <div className="flex w-full h-full">
            {flag.colors.map((c, i) => <div key={i} className="flex-1" style={{backgroundColor: c}} />)}
          </div>
        ) : (
          flag.colors.map((c, i) => <div key={i} className="flex-1" style={{backgroundColor: c}} />)
        )}
        {flag.star && (
          <span className="absolute inset-0 flex items-center justify-center text-6xl text-[#ffde00]">★</span>
        )}
        {flag.circle && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 rounded-full bg-[#bc002d]" />
          </div>
        )}
      </div>
      <p className="font-display text-xl font-bold text-ink">{flag.name}</p>
      <button
        type="button"
        onClick={nextFlag}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Đổi lá cờ ngẫu nhiên
      </button>
    </div>
  );
}

// ---------- #245 Mystery Machine ----------
const M_VERBS = ['Uống trà sữa', 'Đi dạo công viên', 'Nghe nhạc lofi', 'Chụp ảnh mây', 'Ăn bánh flan'];
const M_TWISTS = ['bằng tay trái', 'khi cười mỉm', 'cùng một người bạn', 'dưới ánh đèn vàng', 'thật chậm rãi'];
const M_COLORS = ['màu xanh rêu', 'màu đỏ san hô', 'màu vàng nắng', 'màu tím nhạt', 'màu kem sữa'];

function MysteryMachineGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [combo, setCombo] = useState([M_VERBS[0], M_TWISTS[0], M_COLORS[0]]);
  const [leverPull, setLeverPull] = useState(0);
  const startYRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);

  const pullLever = useCallback(() => {
    setCombo([
      M_VERBS[Math.floor(Math.random() * M_VERBS.length)],
      M_TWISTS[Math.floor(Math.random() * M_TWISTS.length)],
      M_COLORS[Math.floor(Math.random() * M_COLORS.length)],
    ]);
    playReveal(muted, 'rare');
    bump();
  }, [bump, muted]);

  return (
    <div className="w-full max-w-lg mx-auto flex flex-col items-center gap-4">
      <div className="w-full flex items-stretch gap-3">
        <div className="flex-1 rounded-2xl border-2 border-ink bg-[#ebe6da] p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {combo.map((part, i) => (
            <div key={i} className="rounded-xl border-2 border-ink bg-surface p-3 text-center flex items-center justify-center min-h-[4.2rem] font-semibold text-sm text-ink">
              {part}
            </div>
          ))}
        </div>
        <div
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            startYRef.current = e.clientY;
            triggeredRef.current = false;
          }}
          onPointerMove={(e) => {
            if (startYRef.current === null) return;
            const pct = Math.max(0, Math.min(1, (e.clientY - startYRef.current) / 80));
            setLeverPull(pct);
            if (pct >= 0.72 && !triggeredRef.current) {
              triggeredRef.current = true;
              pullLever();
            }
          }}
          onPointerUp={() => {
            if (!triggeredRef.current && leverPull < 0.1) {
              pullLever();
            }
            startYRef.current = null;
            setLeverPull(0);
          }}
          onPointerCancel={() => {
            startYRef.current = null;
            setLeverPull(0);
          }}
          className="w-14 rounded-2xl border-2 border-ink bg-[#d4cec3] relative flex flex-col items-center justify-start py-2 touch-none select-none cursor-grab active:cursor-grabbing"
          title="Kéo cần gạt xuống"
        >
          <div className="w-2 h-full rounded-full bg-ink/20" />
          <div
            className="absolute left-1/2 -translate-x-1/2 w-9 h-9 rounded-full border-2 border-ink bg-accent shadow-sm transition-transform duration-150"
            style={{top: `${10 + leverPull * 62}%`}}
          />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={pullLever}
          className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
        >
          Gạt cần cỗ máy
        </button>
        <span className="text-xs font-mono text-ink-muted hidden sm:inline">Hoặc kéo cần đỏ bên phải xuống</span>
      </div>
    </div>
  );
}

// ---------- #247 Lucky Balloon ----------
function LuckyBalloonGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [popped, setPopped] = useState<boolean[]>(Array(6).fill(false));
  const [msg, setMsg] = useState('Chích vỡ một quả bóng bay để nhận lời chúc bất ngờ!');

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div className="grid grid-cols-3 gap-4 w-full">
        {popped.map((isPop, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              if (isPop) return;
              setPopped((prev) => prev.map((v, idx) => (idx === i ? true : v)));
              playBubblePop(muted, true);
              setMsg(`Bốp! ${WISHES[i % WISHES.length]}`);
              bump();
            }}
            className="h-32 flex flex-col items-center justify-center cursor-pointer"
          >
            {isPop ? (
              <span className="font-mono text-sm font-bold text-accent">Bốp!</span>
            ) : (
              <div className="flex flex-col items-center hover:scale-105 transition-transform">
                <div
                  className="w-16 h-20 rounded-full border-2 border-ink relative"
                  style={{backgroundColor: PALETTE[i % PALETTE.length]}}
                >
                  <div className="w-3 h-5 rounded-full bg-white/40 absolute top-3 left-3 rotate-12" />
                </div>
                <div className="w-0.5 h-6 bg-ink/60" />
              </div>
            )}
          </button>
        ))}
      </div>
      <p className="text-sm font-medium text-ink text-center">{msg}</p>
      <button
        type="button"
        onClick={() => {
          setPopped(Array(6).fill(false));
          setMsg('Đã bơm đầy 6 quả bóng mới.');
        }}
        className="px-4 py-2 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink cursor-pointer"
      >
        Bơm bóng mới
      </button>
    </div>
  );
}

// ---------- #248 Random Portal ----------
const WORLDS = [
  {name: 'Sa mạc hoàng hôn', bg: '#e8b48a', ring: '#e04626'},
  {name: 'Đêm Neon', bg: '#1e1b3a', ring: '#7b61a8'},
  {name: 'Rừng rêu sương', bg: '#2d6a54', ring: '#a7f3d0'},
  {name: 'Hang băng xanh', bg: '#cfe6f2', ring: '#4f8cb5'},
  {name: 'Trời hoa anh đào', bg: '#f5d8e0', ring: '#d95b84'},
  {name: 'Đáy đại dương', bg: '#1c3b57', ring: '#7dd3fc'},
];

function RandomPortalGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [idx, setIdx] = useState(0);
  const w = WORLDS[idx];

  const jump = () => {
    let next = Math.floor(Math.random() * WORLDS.length);
    if (next === idx) next = (next + 1) % WORLDS.length;
    setIdx(next);
    playWindChime(muted);
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={jump}
        className="w-full aspect-[16/10] rounded-2xl border-2 border-ink flex flex-col items-center justify-center relative overflow-hidden cursor-pointer transition-colors duration-500"
        style={{backgroundColor: w.bg}}
      >
        {[120, 88, 56].map((sz, i) => (
          <div
            key={sz}
            className="rounded-full border-4 absolute animate-pulse"
            style={{width: `${sz}px`, height: `${sz}px`, borderColor: w.ring, opacity: 0.4 + i * 0.25}}
          />
        ))}
        <span className="relative z-10 px-3 py-1 rounded bg-surface/90 text-xs font-semibold text-ink border border-ink/20">
          {w.name}
        </span>
      </button>
      <button
        type="button"
        onClick={jump}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Bước qua cánh cổng
      </button>
    </div>
  );
}

// ---------- #250 Surprise Generator ----------
function SurpriseGeneratorGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const [palette, setPalette] = useState(['#e04626', '#f2cf7e', '#2c3a4b']);
  const [sides, setSides] = useState(6);
  const [msg, setMsg] = useState('Một nút bấm duy nhất tạo mới màu sắc, hình khối và âm thanh!');

  const generate = () => {
    const p = [randomHex(), randomHex(), randomHex()];
    const s = 3 + Math.floor(Math.random() * 8);
    setPalette(p);
    setSides(s);
    setMsg(`Tổ hợp #${count + 1}: Đa giác ${s} cạnh · ${p[0].toUpperCase()}`);
    playReveal(muted, count % 3 === 0 ? 'legendary' : 'rare');
    bump();
  };

  const pts = Array.from({length: sides})
    .map((_, i) => {
      const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
      return `${70 + Math.cos(a) * 48},${70 + Math.sin(a) * 48}`;
    })
    .join(' ');

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div
        className="w-full aspect-[16/10] rounded-2xl border-2 border-ink flex items-center justify-center transition-colors duration-500"
        style={{backgroundColor: palette[2]}}
      >
        <svg viewBox="0 0 140 140" className="w-36 h-36">
          <circle cx="70" cy="70" r="56" fill={palette[1]} opacity="0.55" />
          <polygon points={pts} fill={palette[0]} stroke="#faf8f3" strokeWidth="4" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="flex gap-2">
        {palette.map((c, i) => (
          <div key={i} className="w-8 h-8 rounded-full border border-ink" style={{backgroundColor: c}} />
        ))}
      </div>
      <p className="text-sm font-medium text-ink text-center">{msg}</p>
      <button
        type="button"
        onClick={generate}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
      >
        Tạo bất ngờ mới!
      </button>
    </div>
  );
}

export function LuckPack(props: LuckPackProps) {
  switch (props.num) {
    case 205:
      return <MysteryDoorGame {...props} />;
    case 206:
      return <LuckyNumberGame {...props} />;
    case 207:
      return <RandomButtonGame {...props} />;
    case 208:
      return <CardDrawGame {...props} />;
    case 209:
      return <MysteryColorGame {...props} />;
    case 211:
      return <PickACupGame {...props} />;
    case 213:
      return <RandomAnimalGame {...props} />;
    case 214:
      return <LuckyStarGame {...props} />;
    case 217:
      return <RandomWeatherGame {...props} />;
    case 221:
      return <YesNoGame {...props} />;
    case 224:
      return <RandomFaceGame {...props} />;
    case 225:
      return <ColorPickerGame {...props} />;
    case 226:
      return <LuckySlotGame {...props} />;
    case 227:
      return <RandomShapeGame {...props} />;
    case 229:
      return <PickAStarGame {...props} />;
    case 230:
      return <RandomSoundGame {...props} />;
    case 231:
      return <TinyLotteryGame {...props} />;
    case 232:
      return <MysteryOrbGame {...props} />;
    case 233:
      return <RandomPlanetNameGame {...props} />;
    case 234:
      return <LuckyTileGame {...props} />;
    case 235:
      return <RandomSymbolGame {...props} />;
    case 237:
      return <MysteryPotionGame {...props} />;
    case 238:
      return <RandomPatternGame {...props} />;
    case 239:
      return <WhichOneGame {...props} />;
    case 240:
      return <LuckyDropGame {...props} />;
    case 241:
      return <MysteryTunnelGame {...props} />;
    case 242:
      return <RandomFireworkGame {...props} />;
    case 243:
      return <LuckyFishGame {...props} />;
    case 244:
      return <RandomFlagGame {...props} />;
    case 245:
      return <MysteryMachineGame {...props} />;
    case 247:
      return <LuckyBalloonGame {...props} />;
    case 248:
      return <RandomPortalGame {...props} />;
    case 250:
    default:
      return <SurpriseGeneratorGame {...props} />;
  }
}
