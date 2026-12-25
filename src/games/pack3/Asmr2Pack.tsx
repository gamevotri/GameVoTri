import {useCallback, useEffect, useRef, useState} from 'react';
import {
  createAmbientController,
  playBubblePop,
  playCeramicTap,
  playGlassTap,
  playSandRake,
  playSingingBowl,
  playSoapSlice,
  playSquish,
  playStoneTap,
  playVelvetBrush,
  playWaterDrop,
  playWindChime,
  playWoodblock,
} from '../../lib/asmrAudio';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const NOTE_NAMES = ['C', 'D', 'E', 'G', 'A', 'C2', 'D2', 'E2'];
const PASTELS = ['#e88d8f', '#6cb2a2', '#e8c468', '#7ba7cc', '#a68ac9', '#f0a680'];

interface Asmr2PackProps extends MiniGameProps {
  num: number;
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

// ---------- #254 Bubble Wrap ----------
function BubbleWrapGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [bubbles, setBubbles] = useState<boolean[]>(Array(24).fill(false));
  const gridRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const popAt = (idx: number) => {
    setBubbles((prev) => {
      if (idx < 0 || idx >= prev.length || prev[idx]) return prev;
      const next = [...prev];
      next[idx] = true;
      playBubblePop(muted, idx % 5 === 0);
      bump();
      return next;
    });
  };

  const hitIndex = (clientX: number, clientY: number) => {
    const el = gridRef.current;
    if (!el) return -1;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return -1;
    const col = Math.min(5, Math.max(0, Math.floor((x / rect.width) * 6)));
    const row = Math.min(3, Math.max(0, Math.floor((y / rect.height) * 4)));
    return row * 6 + col;
  };

  const left = bubbles.filter((b) => !b).length;
  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div
        ref={gridRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = true;
          const idx = hitIndex(e.clientX, e.clientY);
          if (idx >= 0) popAt(idx);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          const idx = hitIndex(e.clientX, e.clientY);
          if (idx >= 0) popAt(idx);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        className="grid grid-cols-6 gap-2.5 p-4 rounded-2xl border-2 border-ink bg-[#e6eff4] touch-none select-none cursor-pointer"
      >
        {bubbles.map((pop, i) => (
          <div
            key={i}
            className={`w-12 h-12 rounded-full border-2 transition-all pointer-events-none ${
              pop
                ? 'border-ink/15 bg-white/40 scale-90'
                : 'border-ink/35 bg-gradient-to-br from-white via-[#d4ecf7] to-[#a9d4e8] shadow-sm'
            }`}
          />
        ))}
      </div>
      <div className="flex items-center gap-3 text-xs font-mono text-ink-muted">
        <span>Còn {left}/24 · Vuốt liên tiếp để nổ bóng!</span>
        <button
          type="button"
          onClick={() => {
            setBubbles(Array(24).fill(false));
            playSound('click', muted);
          }}
          className="px-3.5 py-1.5 rounded-lg border border-hairline bg-surface font-sans font-semibold text-ink cursor-pointer"
        >
          Thay tấm mới
        </button>
      </div>
    </div>
  );
}

// ---------- #255 Soft Crush ----------
function SoftCrushGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [crushed, setCrushed] = useState<boolean[]>(Array(9).fill(false));
  return (
    <div className="w-full max-w-sm mx-auto flex flex-col items-center gap-4">
      <div className="grid grid-cols-3 gap-3 w-full">
        {crushed.map((isCrushed, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              if (isCrushed) return;
              setCrushed((prev) => prev.map((v, idx) => (idx === i ? true : v)));
              playSoapSlice(muted);
              bump();
            }}
            className="h-24 rounded-xl border-2 border-ink flex items-center justify-center cursor-pointer relative overflow-hidden"
            style={{backgroundColor: isCrushed ? '#f0ece4' : PASTELS[i % PASTELS.length]}}
          >
            {isCrushed ? (
              <div className="grid grid-cols-3 gap-1">
                {Array.from({length: 9}).map((_, k) => (
                  <span
                    key={k}
                    className="w-2.5 h-2.5 rounded-sm"
                    style={{backgroundColor: PASTELS[i % PASTELS.length], transform: `rotate(${k * 27}deg)`}}
                  />
                ))}
              </div>
            ) : (
              <span className="font-mono text-xs font-bold text-white drop-shadow-sm">Chạm</span>
            )}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setCrushed(Array(9).fill(false))}
        className="px-4 py-2 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink cursor-pointer"
      >
        Đổ khối mới
      </button>
    </div>
  );
}

// ---------- #256 Foam Squeeze ----------
function FoamSqueezeGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const [pinch, setPinch] = useState<{x: number; y: number; active: boolean}>({x: 150, y: 100, active: false});

  const updatePinch = (clientX: number, clientY: number, el: SVGSVGElement) => {
    const rect = el.getBoundingClientRect();
    const x = Math.max(40, Math.min(260, ((clientX - rect.left) / rect.width) * 300));
    const y = Math.max(30, Math.min(170, ((clientY - rect.top) / rect.height) * 200));
    setPinch({x, y, active: true});
  };

  const dx = (pinch.x - 150) * 0.28;
  const dy = (pinch.y - 100) * 0.28;
  const topDip = pinch.active && pinch.y < 100 ? 44 + (100 - pinch.y) * 0.22 : pinch.active ? 54 : 34;
  const botDip = pinch.active && pinch.y >= 100 ? 156 - (pinch.y - 100) * 0.22 : pinch.active ? 146 : 166;
  const leftDip = pinch.active && pinch.x < 150 ? 44 + (150 - pinch.x) * 0.22 : pinch.active ? 50 : 32;
  const rightDip = pinch.active && pinch.x >= 150 ? 256 - (pinch.x - 150) * 0.22 : pinch.active ? 250 : 268;
  const pathD = `M ${leftDip} ${topDip} Q ${pinch.active ? pinch.x : 150} ${pinch.active ? topDip + Math.max(0, 120 - pinch.y) * 0.22 : 28}, ${rightDip} ${topDip} Q ${rightDip - (pinch.active ? 12 : -10)} 100, ${rightDip} ${botDip} Q ${pinch.active ? pinch.x : 150} ${pinch.active ? botDip - Math.max(0, pinch.y - 80) * 0.22 : 172}, ${leftDip} ${botDip} Q ${leftDip + (pinch.active ? 12 : -10)} 100, ${leftDip} ${topDip} Z`;

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4 py-2">
      <svg
        viewBox="0 0 300 200"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updatePinch(e.clientX, e.clientY, e.currentTarget);
          playSquish(muted, 'puff');
          bump();
        }}
        onPointerMove={(e) => {
          if (!pinch.active) return;
          updatePinch(e.clientX, e.clientY, e.currentTarget);
        }}
        onPointerUp={() => setPinch({x: 150, y: 100, active: false})}
        onPointerCancel={() => setPinch({x: 150, y: 100, active: false})}
        className="w-full max-w-sm rounded-2xl border-2 border-ink bg-[#faf5ea] touch-none select-none cursor-grab active:cursor-grabbing"
      >
        <path
          d={pathD}
          fill="#f2d679"
          stroke="#1a1917"
          strokeWidth="3.5"
          className={pinch.active ? '' : 'transition-all duration-700 ease-out'}
        />
        {Array.from({length: 24}).map((_, i) => {
          const bx = 66 + (i % 6) * 33;
          const by = 60 + Math.floor(i / 6) * 26;
          const pullX = pinch.active ? (pinch.x - bx) * 0.14 + dx * 0.2 : 0;
          const pullY = pinch.active ? (pinch.y - by) * 0.14 + dy * 0.2 : 0;
          return (
            <circle
              key={i}
              cx={bx + pullX}
              cy={by + pullY}
              r={pinch.active ? 4.2 : 5}
              fill="#c99e3c"
              opacity="0.45"
              className={pinch.active ? '' : 'transition-all duration-700 ease-out'}
            />
          );
        })}
        {pinch.active && <circle cx={pinch.x} cy={pinch.y} r="14" fill="rgba(26,25,23,0.12)" />}
      </svg>
      <p className="text-sm font-medium text-ink text-center">
        {pinch.active ? 'Miếng bọt biển đang lún theo ngón tay...' : 'Ấn và miết ngón tay lên miếng bọt biển để bóp méo!'}
      </p>
      <span className="text-xs font-mono text-ink-muted">Đã bóp {count} lần</span>
    </div>
  );
}

// ---------- #265 Fruit Slice ----------
const FRUITS = [
  {name: 'Dưa hấu', outer: '#2d6a54', inner: '#e85d5d'},
  {name: 'Cam tươi', outer: '#e07a26', inner: '#f7b955'},
  {name: 'Kiwi', outer: '#7a5c3b', inner: '#8cc468'},
  {name: 'Chanh vàng', outer: '#d9b526', inner: '#f7e58b'},
];

function FruitSliceGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const [idx, setIdx] = useState(0);
  const [slicedAngle, setSlicedAngle] = useState<number | null>(null);
  const [slash, setSlash] = useState<{x1: number; y1: number; x2: number; y2: number} | null>(null);
  const fruit = FRUITS[idx];

  const toSvg = (clientX: number, clientY: number, el: SVGSVGElement) => {
    const r = el.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * 320,
      y: ((clientY - r.top) / r.height) * 200,
    };
  };

  const resetFruit = () => {
    setSlicedAngle(null);
    setSlash(null);
    setIdx((i) => (i + 1) % FRUITS.length);
    playSound('click', muted);
  };

  const angle = slicedAngle ?? 0;

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4 py-2">
      <svg
        viewBox="0 0 320 200"
        onPointerDown={(e) => {
          if (slicedAngle !== null) {
            resetFruit();
            return;
          }
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = toSvg(e.clientX, e.clientY, e.currentTarget);
          setSlash({x1: p.x, y1: p.y, x2: p.x, y2: p.y});
        }}
        onPointerMove={(e) => {
          if (!slash || slicedAngle !== null) return;
          const p = toSvg(e.clientX, e.clientY, e.currentTarget);
          setSlash((prev) => (prev ? {...prev, x2: p.x, y2: p.y} : null));
        }}
        onPointerUp={() => {
          if (!slash || slicedAngle !== null) {
            setSlash(null);
            return;
          }
          const len = Math.hypot(slash.x2 - slash.x1, slash.y2 - slash.y1);
          const distCenter = Math.hypot((slash.x1 + slash.x2) / 2 - 160, (slash.y1 + slash.y2) / 2 - 100);
          if (len > 36 && distCenter < 95) {
            const deg = (Math.atan2(slash.y2 - slash.y1, slash.x2 - slash.x1) * 180) / Math.PI;
            setSlicedAngle(deg);
            playSoapSlice(muted);
            bump();
          }
          setSlash(null);
        }}
        onPointerCancel={() => setSlash(null)}
        className="w-full aspect-[16/10] rounded-2xl border-2 border-ink bg-[#f2e8da] touch-none select-none cursor-crosshair"
      >
        <defs>
          <clipPath id="fruit-top">
            <rect x="-80" y="-80" width="160" height="80" />
          </clipPath>
          <clipPath id="fruit-bot">
            <rect x="-80" y="0" width="160" height="80" />
          </clipPath>
        </defs>
        <g transform={`translate(160, 100) rotate(${angle})`}>
          <g
            transform={slicedAngle !== null ? 'translate(0, -14) rotate(-8)' : 'translate(0, 0)'}
            className="transition-transform duration-300"
            clipPath={slicedAngle !== null ? 'url(#fruit-top)' : undefined}
          >
            <circle cx="0" cy="0" r="52" fill={fruit.inner} stroke={fruit.outer} strokeWidth="7" />
            <circle cx="-18" cy="-16" r="3" fill="#1a1917" opacity="0.6" />
            <circle cx="14" cy="-22" r="3" fill="#1a1917" opacity="0.6" />
          </g>
          {slicedAngle !== null && (
            <g
              transform="translate(0, 14) rotate(8)"
              className="transition-transform duration-300"
              clipPath="url(#fruit-bot)"
            >
              <circle cx="0" cy="0" r="52" fill={fruit.inner} stroke={fruit.outer} strokeWidth="7" />
              <circle cx="-16" cy="18" r="3" fill="#1a1917" opacity="0.6" />
              <circle cx="20" cy="14" r="3" fill="#1a1917" opacity="0.6" />
            </g>
          )}
        </g>
        {slash && (
          <line
            x1={slash.x1}
            y1={slash.y1}
            x2={slash.x2}
            y2={slash.y2}
            stroke="#1a1917"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="6 4"
          />
        )}
      </svg>
      <p className="text-sm font-medium text-ink text-center">
        {slicedAngle !== null
          ? `Chém gọn ${fruit.name}! Chạm để lấy quả tiếp theo.`
          : `Vuốt ngón tay ngang quả ${fruit.name} để chém đôi (${count} quả)`}
      </p>
    </div>
  );
}

// ---------- #268 Paper Shred ----------
function PaperShredGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const maxStrips = 10;
  const [torn, setTorn] = useState<boolean[]>(() => Array(maxStrips).fill(false));
  const [pullIdx, setPullIdx] = useState<number | null>(null);
  const [pullPx, setPullPx] = useState(0);
  const startYRef = useRef(0);

  const tornCount = torn.filter(Boolean).length;

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div className="w-full h-56 rounded-2xl border-2 border-ink bg-[#ede7da] flex items-end justify-center gap-1 p-5 touch-none select-none">
        {torn.map((isCut, i) => (
          <div
            key={i}
            onPointerDown={(e) => {
              if (isCut) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setPullIdx(i);
              setPullPx(0);
              startYRef.current = e.clientY;
            }}
            onPointerMove={(e) => {
              if (pullIdx !== i) return;
              const dy = Math.max(0, Math.min(72, e.clientY - startYRef.current));
              setPullPx(dy);
              if (dy > 44) {
                setTorn((prev) => prev.map((v, idx) => (idx === i ? true : v)));
                setPullIdx(null);
                setPullPx(0);
                playSoapSlice(muted);
                bump();
              }
            }}
            onPointerUp={() => {
              if (pullIdx === i && pullPx < 8) {
                setTorn((prev) => prev.map((v, idx) => (idx === i ? true : v)));
                playSoapSlice(muted);
                bump();
              }
              setPullIdx(null);
              setPullPx(0);
            }}
            onPointerCancel={() => {
              setPullIdx(null);
              setPullPx(0);
            }}
            className={`flex-1 rounded-sm border border-ink/25 bg-[#faf8f3] cursor-grab active:cursor-grabbing ${
              pullIdx === i ? '' : 'transition-all duration-300'
            }`}
            style={{
              height: isCut ? `${62 + (i % 3) * 14}%` : '88%',
              transform: isCut
                ? `translateY(${16 + (i % 2) * 8}px) rotate(${(i % 2 === 0 ? -1 : 1) * 4}deg)`
                : pullIdx === i
                  ? `translateY(${pullPx * 0.4}px) rotate(${(i % 2 === 0 ? -1 : 1) * (pullPx * 0.08)}deg)`
                  : 'none',
            }}
          />
        ))}
      </div>
      <div className="flex items-center gap-3">
        <p className="text-sm font-medium text-ink">
          {tornCount === 0 ? 'Kéo dải giấy xuống để xé xoẹt!' : `Đã xé ${tornCount}/${maxStrips} dải giấy`}
        </p>
        {tornCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setTorn(Array(maxStrips).fill(false));
              playSound('click', muted);
            }}
            className="px-3 py-1 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink cursor-pointer"
          >
            Tờ mới
          </button>
        )}
      </div>
    </div>
  );
}

// ---------- #271 Water Drop ----------
function WaterDropGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dropsRef = useRef<Array<{x: number; y: number; targetY: number; vy: number}>>([]);
  const ripplesRef = useRef<Array<{x: number; y: number; r: number}>>([]);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    const loop = () => {
      ctx.fillStyle = '#d3e7f2';
      ctx.fillRect(0, 0, 520, 300);
      ctx.fillStyle = '#b9d8e8';
      ctx.fillRect(0, 120, 520, 180);

      dropsRef.current = dropsRef.current.filter((d) => {
        d.vy += 0.4;
        d.y += d.vy;
        ctx.fillStyle = '#4f8cb5';
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, 6, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        if (d.y >= d.targetY) {
          ripplesRef.current.push({x: d.x, y: d.targetY, r: 4});
          playWaterDrop(mutedRef.current);
          return false;
        }
        return true;
      });

      ripplesRef.current = ripplesRef.current.filter((rp) => {
        rp.r += 1.8;
        const alpha = Math.max(0, 1 - rp.r / 95);
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();
        return rp.r < 95;
      });

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-3">
      <canvas
        ref={canvasRef}
        width={520}
        height={300}
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 520;
          const y = Math.max(135, ((e.clientY - rect.top) / rect.height) * 300);
          dropsRef.current.push({x, y: 12, targetY: y, vy: 2});
          bump();
        }}
        className="w-full rounded-xl border-2 border-ink touch-none cursor-pointer"
      />
      <span className="text-xs font-mono text-ink-muted">Chạm để thả giọt nước rơi xuống mặt hồ · {count} giọt</span>
    </div>
  );
}

// ---------- #272 Liquid Pour & #279 Pour Perfect ----------
function PourGame({muted, onPlayStart, onScore, isPerfect}: MiniGameProps & {isPerfect: boolean}) {
  const {bump} = useBump({onPlayStart, onScore});
  const [fillPct, setFillPct] = useState(0);
  const [targetPct, setTargetPct] = useState(76);
  const [pouring, setPouring] = useState(false);
  const [msg, setMsg] = useState(isPerfect ? 'Rót sát vạch đỏ nhất có thể mà không tràn!' : 'Nhấn giữ để rót nước giữa hai chiếc cốc.');
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    if (!pouring) return;
    const id = window.setInterval(() => {
      setFillPct((p) => {
        const next = Math.min(100, p + 2.2);
        if (Math.round(next) % 10 === 0) playWaterDrop(mutedRef.current);
        return next;
      });
    }, 55);
    return () => window.clearInterval(id);
  }, [pouring]);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div className="flex items-end gap-8">
        <div
          className={`w-16 h-24 rounded-b-xl border-2 border-ink bg-[#84c3df] transition-transform duration-300 ${
            pouring ? 'rotate-45 translate-x-3 -translate-y-4' : ''
          }`}
        />
        <div className="relative w-32 h-44 rounded-b-2xl border-4 border-ink bg-surface overflow-hidden">
          {isPerfect && (
            <div className="absolute inset-x-0 border-t-2 border-dashed border-accent z-10" style={{bottom: `${targetPct}%`}} />
          )}
          <div className="absolute bottom-0 inset-x-0 bg-[#5aa9cf] transition-all duration-75" style={{height: `${fillPct}%`}} />
        </div>
      </div>
      <p className="text-sm font-medium text-ink">{msg}</p>
      <div className="flex gap-2">
        <button
          type="button"
          onPointerDown={() => setPouring(true)}
          onPointerUp={() => {
            setPouring(false);
            if (isPerfect) {
              const diff = Math.round(Math.abs(fillPct - targetPct));
              const pts = Math.max(0, 100 - diff * 3);
              setMsg(`Lệch ${diff}% · Đạt ${pts} điểm!`);
              bump(pts);
            } else {
              setMsg(`Đã rót ${Math.round(fillPct)}% cốc nước.`);
              bump(Math.round(fillPct));
            }
          }}
          onPointerLeave={() => setPouring(false)}
          onPointerCancel={() => setPouring(false)}
          className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer select-none"
        >
          Nhấn giữ để rót
        </button>
        <button
          type="button"
          onClick={() => {
            setFillPct(0);
            setTargetPct(52 + Math.floor(Math.random() * 36));
            setMsg('Đã thay cốc rỗng mới.');
          }}
          className="px-4 py-2.5 rounded-lg border border-hairline bg-surface text-sm font-medium cursor-pointer"
        >
          Đổ cốc mới
        </button>
      </div>
    </div>
  );
}

// ---------- #273 Color Drip / #278 Ink Flow ----------
function PigmentCanvasGame({muted, onPlayStart, onScore, isInk}: MiniGameProps & {isInk: boolean}) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inkColor, setInkColor] = useState(isInk ? '#1a1917' : '#4f8cb5');
  const colRef = useRef(inkColor);
  const mutedRef = useRef(muted);
  colRef.current = inkColor;
  mutedRef.current = muted;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = isInk ? '#f4f0e6' : '#eaf3f7';
    ctx.fillRect(0, 0, 520, 300);

    const drop = (x: number, y: number) => {
      const r0 = isInk ? 8 : 14;
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = colRef.current;
        ctx.globalAlpha = isInk ? 0.14 : 0.18;
        ctx.beginPath();
        ctx.arc(x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 18, r0 + i * 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      playWaterDrop(mutedRef.current);
      bump();
    };

    const onDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      drop(((e.clientX - rect.left) / rect.width) * 520, ((e.clientY - rect.top) / rect.height) * 300);
    };
    canvas.addEventListener('pointerdown', onDown);
    return () => canvas.removeEventListener('pointerdown', onDown);
  }, [isInk, bump]);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-3">
      <canvas ref={canvasRef} width={520} height={300} className="w-full rounded-xl border-2 border-ink touch-none cursor-crosshair" />
      <div className="flex items-center gap-2">
        {(isInk ? ['#1a1917', '#4a4e57', '#7b61a8', '#2d6a54'] : PASTELS).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setInkColor(c)}
            className={`w-7 h-7 rounded-full cursor-pointer ${inkColor === c ? 'ring-2 ring-ink ring-offset-2' : ''}`}
            style={{backgroundColor: c}}
          />
        ))}
        <span className="ml-2 text-xs font-mono text-ink-muted">{count} giọt</span>
      </div>
    </div>
  );
}

// ---------- #274 Water Ripple ----------
function WaterRippleGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let ripples: Array<{x: number; y: number; r: number}> = [];
    let raf = 0;
    const loop = () => {
      ctx.fillStyle = '#cfe5f0';
      ctx.fillRect(0, 0, 520, 300);
      ripples = ripples.filter((rp) => {
        rp.r += 1.7;
        const a = Math.max(0, 1 - rp.r / 120);
        ctx.strokeStyle = `rgba(45,106,138,${a})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        return rp.r < 120;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const add = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      ripples.push({x: ((e.clientX - rect.left) / rect.width) * 520, y: ((e.clientY - rect.top) / rect.height) * 300, r: 4});
      playWaterDrop(mutedRef.current);
      bump();
    };
    canvas.addEventListener('pointerdown', add);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', add);
    };
  }, [bump]);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-3">
      <canvas ref={canvasRef} width={520} height={300} className="w-full rounded-xl border-2 border-ink cursor-pointer" />
      <span className="text-xs font-mono text-ink-muted">Chạm tạo sóng đồng tâm · {count} vòng sóng</span>
    </div>
  );
}

// ---------- #275 Bubble Bath & #280 Floating Bubbles ----------
function FloatingBubblesGame({muted, onPlayStart, onScore, isBath}: MiniGameProps & {isBath: boolean}) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const makeList = () =>
    Array.from({length: isBath ? 14 : 10}, (_, i) => ({
      id: i + Math.random(),
      x: 10 + Math.random() * 80,
      y: 12 + Math.random() * 76,
      sz: isBath ? 36 + (i % 4) * 10 : 40 + (i % 3) * 12,
    }));
  const [list, setList] = useState(makeList);

  const pop = (id: number) => {
    setList((prev) => prev.filter((b) => b.id !== id));
    playBubblePop(muted, Math.random() < 0.3);
    bump();
  };

  return (
    <div className="w-full max-w-lg mx-auto flex flex-col items-center gap-3">
      <div
        className="w-full aspect-[16/10] rounded-2xl border-2 border-ink relative overflow-hidden"
        style={{background: isBath ? '#e3f1f6' : 'linear-gradient(180deg, #dceaf7, #f4eef7)'}}
      >
        {list.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => pop(b.id)}
            style={{left: `${b.x}%`, top: `${b.y}%`, width: `${b.sz}px`, height: `${b.sz}px`}}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-white/45 hover:scale-110 transition-transform cursor-pointer shadow-sm"
          />
        ))}
        {list.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-ink-muted">Đã vỡ hết bóng!</div>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setList(makeList())}
          className="px-4 py-2 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink cursor-pointer"
        >
          {isBath ? 'Thêm lớp bọt mới' : 'Thổi đợt bóng mới'}
        </button>
        <span className="text-xs font-mono text-ink-muted">Đã nổ {count} bóng</span>
      </div>
    </div>
  );
}

// ---------- #276 Liquid Mix ----------
function LiquidMixGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [colors, setColors] = useState(['#e88d8f', '#7ba7cc']);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const paintBase = useCallback((cA: string, cB: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 520, 300);
    grad.addColorStop(0, cA);
    grad.addColorStop(0.5, cA);
    grad.addColorStop(0.5, cB);
    grad.addColorStop(1, cB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 520, 300);
  }, []);

  useEffect(() => {
    paintBase(colors[0], colors[1]);
  }, [colors, paintBase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let drawing = false;
    let lastPt: {x: number; y: number} | null = null;
    const mixHex = (a: string, b: string) => {
      const pa = parseInt(a.slice(1), 16);
      const pb = parseInt(b.slice(1), 16);
      const r = Math.round((((pa >> 16) & 255) + ((pb >> 16) & 255)) / 2);
      const g = Math.round((((pa >> 8) & 255) + ((pb >> 8) & 255)) / 2);
      const bl = Math.round(((pa & 255) + (pb & 255)) / 2);
      return `rgba(${r},${g},${bl},0.45)`;
    };
    const swirl = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 520;
      const y = ((e.clientY - rect.top) / rect.height) * 300;
      const blended = mixHex(colors[0], colors[1]);
      ctx.lineCap = 'round';
      if (lastPt) {
        ctx.strokeStyle = blended;
        ctx.lineWidth = 34;
        ctx.beginPath();
        ctx.moveTo(lastPt.x, lastPt.y);
        ctx.lineTo(x, y);
        ctx.stroke();

        ctx.strokeStyle = x < 260 ? colors[1] : colors[0];
        ctx.globalAlpha = 0.32;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(lastPt.x + 12, lastPt.y - 8);
        ctx.lineTo(x + 12, y - 8);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      lastPt = {x, y};
      if (Math.random() < 0.16) playWaterDrop(mutedRef.current);
      bump();
    };
    const down = (e: PointerEvent) => {
      drawing = true;
      lastPt = null;
      swirl(e);
    };
    const move = (e: PointerEvent) => {
      if (drawing) swirl(e);
    };
    const up = () => {
      drawing = false;
      lastPt = null;
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [bump, colors]);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-3">
      <canvas ref={canvasRef} width={520} height={300} className="w-full rounded-xl border-2 border-ink touch-none cursor-crosshair" />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            const cA = PASTELS[Math.floor(Math.random() * PASTELS.length)];
            const cB = PASTELS[(PASTELS.indexOf(cA) + 1 + Math.floor(Math.random() * (PASTELS.length - 1))) % PASTELS.length];
            setColors([cA, cB]);
            playWaterDrop(muted);
          }}
          className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
        >
          Đổ hai dòng màu mới
        </button>
        <span className="text-xs font-mono text-ink-muted">Kéo ngón tay khuấy đều màu · {count} nét</span>
      </div>
    </div>
  );
}

// ---------- #277 Rain Window & #291 Rain Drops ----------
function RainGlassGame({muted, onPlayStart, onScore, isAutoSound}: MiniGameProps & {isAutoSound: boolean}) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rainOn, setRainOn] = useState(isAutoSound);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    if (!rainOn) return;
    const id = window.setInterval(() => playWaterDrop(mutedRef.current), 700);
    return () => window.clearInterval(id);
  }, [rainOn]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const drops = Array.from({length: 22}, () => ({
      x: Math.random() * 520,
      y: Math.random() * 300,
      vy: 0.4 + Math.random() * 0.9,
      r: 3 + Math.random() * 4,
    }));
    let raf = 0;
    const loop = () => {
      ctx.fillStyle = '#293a4d';
      ctx.fillRect(0, 0, 520, 300);
      drops.forEach((d) => {
        d.y += d.vy;
        if (d.y > 310) {
          d.y = -8;
          d.x = Math.random() * 520;
        }
        ctx.fillStyle = 'rgba(210, 232, 248, 0.72)';
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.r * 0.85, d.r * 1.2, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      drops.push({
        x: ((e.clientX - rect.left) / rect.width) * 520,
        y: ((e.clientY - rect.top) / rect.height) * 300,
        vy: 1.4,
        r: 6,
      });
      playWaterDrop(mutedRef.current);
      bump();
    };
    canvas.addEventListener('pointerdown', onDown);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onDown);
    };
  }, [bump]);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-3">
      <canvas ref={canvasRef} width={520} height={300} className="w-full rounded-xl border-2 border-ink cursor-pointer" />
      <div className="flex items-center gap-3">
        {isAutoSound && (
          <button
            type="button"
            onClick={() => setRainOn((r) => !r)}
            className="px-4 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink cursor-pointer"
          >
            {rainOn ? 'Tạm dừng tí tách' : 'Bật mưa rơi'}
          </button>
        )}
        <span className="text-xs font-mono text-ink-muted">Đã thêm {count} giọt mưa</span>
      </div>
    </div>
  );
}

// ---------- #281 Sand Swipe ----------
function SandSwipeGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const resetSand = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#e8dcc2';
    ctx.fillRect(0, 0, 520, 300);
    ctx.strokeStyle = 'rgba(130,104,64,0.22)';
    ctx.lineWidth = 2;
    for (let y = 12; y < 300; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(520, y);
      ctx.stroke();
    }
  }, []);

  useEffect(() => {
    resetSand();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let drawing = false;
    const rake = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 520;
      const y = ((e.clientY - rect.top) / rect.height) * 300;
      ctx.strokeStyle = 'rgba(155, 126, 80, 0.5)';
      ctx.lineWidth = 4;
      [-10, 0, 10].forEach((off) => {
        ctx.beginPath();
        ctx.arc(x, y + off, 3, 0, Math.PI * 2);
        ctx.stroke();
      });
      if (Math.random() < 0.25) playSandRake(mutedRef.current);
      bump();
    };
    const down = (e: PointerEvent) => { drawing = true; rake(e); };
    const move = (e: PointerEvent) => { if (drawing) rake(e); };
    const up = () => { drawing = false; };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [bump, resetSand]);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-3">
      <canvas ref={canvasRef} width={520} height={300} className="w-full rounded-xl border-2 border-ink touch-none cursor-crosshair" />
      <div className="flex items-center gap-3">
        <button type="button" onClick={resetSand} className="px-4 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink cursor-pointer">
          Cào phẳng cát
        </button>
        <span className="text-xs font-mono text-ink-muted">{count} nét</span>
      </div>
    </div>
  );
}

// ---------- #284 Glass Touch ----------
function GlassTouchGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const panes = [
    {label: 'Đỏ', bg: '#e8a2a2', freq: 523.25},
    {label: 'Vàng', bg: '#f2df9b', freq: 587.33},
    {label: 'Ngọc', bg: '#9fd4c2', freq: 659.25},
    {label: 'Lam', bg: '#9ec4e0', freq: 783.99},
    {label: 'Tím', bg: '#c5b0de', freq: 880.0},
    {label: 'Hồng', bg: '#f0b9d1', freq: 1046.5},
  ];
  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3">
      <div className="grid grid-cols-3 gap-2.5 w-full">
        {panes.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              playSingingBowl(muted, p.freq);
              bump();
            }}
            style={{backgroundColor: p.bg}}
            className="h-24 rounded-xl border-2 border-ink/60 font-semibold text-ink hover:brightness-105 active:scale-95 transition-transform cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>
      <span className="text-xs font-mono text-ink-muted">Đã chạm {count} lần</span>
    </div>
  );
}

// ---------- #285 Velvet Brush ----------
function VelvetBrushGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#6f2e42';
    ctx.fillRect(0, 0, 520, 300);
    let drawing = false;
    const swipe = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 520;
      const y = ((e.clientY - rect.top) / rect.height) * 300;
      ctx.fillStyle = 'rgba(225, 160, 182, 0.25)';
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.fill();
      if (Math.random() < 0.2) playVelvetBrush(mutedRef.current);
      bump();
    };
    const down = (e: PointerEvent) => { drawing = true; swipe(e); };
    const move = (e: PointerEvent) => { if (drawing) swipe(e); };
    const up = () => { drawing = false; };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [bump]);
  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-3">
      <canvas ref={canvasRef} width={520} height={300} className="w-full rounded-xl border-2 border-ink touch-none cursor-crosshair" />
      <span className="text-xs font-mono text-ink-muted">Vuốt lên mặt vải nhung mềm · {count} nét</span>
    </div>
  );
}

// ---------- #286 Paper Fold ----------
const FOLD_STATES = [
  {label: 'Tờ vuông phẳng', path: 'M20 20 H140 V140 H20 Z'},
  {label: 'Gấp chéo tam giác', path: 'M20 140 L140 20 L140 140 Z'},
  {label: 'Gấp hình cánh diều', path: 'M80 18 L138 82 L80 142 L22 82 Z'},
  {label: 'Gấp nếp máy bay', path: 'M14 96 L146 28 L98 136 L76 92 Z'},
];

function PaperFoldGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [step, setStep] = useState(0);
  const startRef = useRef<{x: number; y: number} | null>(null);
  const st = FOLD_STATES[step];

  const stepFold = (dir: 1 | -1) => {
    setStep((s) => (s + dir + FOLD_STATES.length) % FOLD_STATES.length);
    playSoapSlice(muted);
    bump();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          startRef.current = {x: e.clientX, y: e.clientY};
        }}
        onPointerUp={(e) => {
          const stPt = startRef.current;
          startRef.current = null;
          if (!stPt) return;
          const dx = e.clientX - stPt.x;
          const dy = e.clientY - stPt.y;
          if (Math.hypot(dx, dy) < 12) {
            stepFold(1);
          } else {
            stepFold(dx + dy >= 0 ? 1 : -1);
          }
        }}
        className="w-56 h-56 rounded-2xl border-2 border-ink bg-[#f5efe4] flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing hover:bg-[#eee5d6]"
      >
        <svg viewBox="0 0 160 160" className="w-44 h-44 pointer-events-none">
          <path d={st.path} fill="#e88d8f" stroke="#1a1917" strokeWidth="4" strokeLinejoin="round" />
        </svg>
      </div>
      <p className="text-sm font-medium text-ink">Nếp {step + 1}/4: {st.label} (vuốt hoặc chạm để gấp)</p>
    </div>
  );
}

// ---------- #288 Gravel Crunch ----------
function GravelCrunchGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const [stones, setStones] = useState(() =>
    Array.from({length: 18}, (_, i) => ({
      x: 12 + ((i * 29) % 76),
      y: 16 + ((i * 37) % 68),
      c: ['#8b877f', '#a6a095', '#6e6a63', '#c2bbb0'][i % 4],
    })),
  );
  const draggingRef = useRef(false);
  const lastSoundRef = useRef(0);

  const pushStones = (clientX: number, clientY: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * 100;
    const py = ((clientY - rect.top) / rect.height) * 100;
    setStones((prev) =>
      prev.map((s) => {
        const dx = s.x - px;
        const dy = s.y - py;
        const dist = Math.hypot(dx, dy);
        if (dist > 28 || dist < 0.1) return s;
        const force = (1 - dist / 28) * 14;
        return {
          ...s,
          x: Math.max(8, Math.min(92, s.x + (dx / dist) * force)),
          y: Math.max(12, Math.min(88, s.y + (dy / dist) * force)),
        };
      }),
    );
    const now = performance.now();
    if (now - lastSoundRef.current > 85) {
      lastSoundRef.current = now;
      playStoneTap(muted, 1.05 + Math.random() * 0.4);
      bump();
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto flex flex-col items-center gap-3">
      <div
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = true;
          pushStones(e.clientX, e.clientY, e.currentTarget);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          pushStones(e.clientX, e.clientY, e.currentTarget);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        className="w-full aspect-[16/10] rounded-2xl border-2 border-ink bg-[#d4cec3] relative overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
      >
        {stones.map((s, i) => (
          <div
            key={i}
            className="w-8 h-6 rounded-full border border-ink/50 absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-150 pointer-events-none"
            style={{left: `${s.x}%`, top: `${s.y}%`, backgroundColor: s.c}}
          />
        ))}
      </div>
      <span className="text-xs font-mono text-ink-muted">Xoa ngón tay gạt đá cuội nghe lạo xạo · {count} lần</span>
    </div>
  );
}

// ---------- #289 Soft Brush (real destination-out dust wipe) ----------
function SoftBrushGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const resetDust = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(245, 240, 228, 0.92)';
    ctx.fillRect(0, 0, 520, 300);
  }, []);

  useEffect(() => {
    resetDust();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let drawing = false;
    const brush = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 520;
      const y = ((e.clientY - rect.top) / rect.height) * 300;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      if (Math.random() < 0.2) playVelvetBrush(mutedRef.current);
      bump();
    };
    const down = (e: PointerEvent) => { drawing = true; brush(e); };
    const move = (e: PointerEvent) => { if (drawing) brush(e); };
    const up = () => { drawing = false; };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [bump, resetDust]);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-3">
      <div className="relative w-full aspect-[520/300] rounded-xl border-2 border-ink overflow-hidden bg-[#a67d4f]">
        <div className="absolute inset-0 flex items-center justify-center font-display text-xl text-[#f5efe4]/85 pointer-events-none">
          Mặt gỗ sạch bóng
        </div>
        <canvas ref={canvasRef} width={520} height={300} className="relative z-10 w-full h-full touch-none cursor-crosshair" />
      </div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={resetDust} className="px-4 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink cursor-pointer">
          Phủ bụi lại
        </button>
        <span className="text-xs font-mono text-ink-muted">{count} nét quét</span>
      </div>
    </div>
  );
}

// ---------- #290 Texture Match & #299 Soft Tapping ----------
function TextureDeckGame({muted, onPlayStart, onScore, isTap}: MiniGameProps & {isTap: boolean}) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const [msg, setMsg] = useState(isTap ? 'Gõ nhịp lên 4 chất liệu dịu tai.' : 'Chạm từng ô để nghe âm chất liệu.');
  const mats = [
    {label: 'Gỗ trầm', bg: '#b07a4a', fn: () => playWoodblock(muted, 0.95)},
    {label: 'Đá cuội', bg: '#8d8981', fn: () => playStoneTap(muted, 1.0)},
    {label: isTap ? 'Gốm sứ' : 'Kính thanh', bg: '#9ec6db', fn: () => (isTap ? playCeramicTap(muted) : playGlassTap(muted))},
    {label: 'Bọt biển', bg: '#e8d294', fn: () => playSquish(muted, 'puff')},
  ];
  return (
    <div className="w-full max-w-md mx-auto grid grid-cols-2 gap-3.5">
      {mats.map((m) => (
        <button
          key={m.label}
          type="button"
          onClick={() => {
            m.fn();
            setMsg(`Âm chất liệu: ${m.label}`);
            bump();
          }}
          style={{backgroundColor: m.bg}}
          className="h-28 rounded-xl border-2 border-ink font-display font-bold text-ink text-lg active:scale-95 transition-transform cursor-pointer"
        >
          {m.label}
        </button>
      ))}
      <p className="col-span-2 text-center text-xs font-mono text-ink-muted">{msg} · {count} lần</p>
    </div>
  );
}

// ---------- #292 Wind Chimes ----------
function WindChimesGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const [sway, setSway] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const rowRef = useRef<HTMLDivElement | null>(null);
  const lastIdxRef = useRef<number | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const ringAt = (clientX: number) => {
    const el = rowRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    if (x < 0 || x >= rect.width) return;
    const idx = Math.min(5, Math.max(0, Math.floor((x / rect.width) * 6)));
    if (lastIdxRef.current === idx) return;
    lastIdxRef.current = idx;
    setSway(idx);
    playWindChime(muted);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setSway(null), 260);
    bump();
  };

  return (
    <div className="w-full max-w-lg mx-auto flex flex-col items-center gap-4">
      <div className="w-full flex flex-col items-center">
        <div className="w-full h-4 rounded-full bg-[#7c5a3c] border-2 border-ink" />
        <div
          ref={rowRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            draggingRef.current = true;
            lastIdxRef.current = null;
            ringAt(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            ringAt(e.clientX);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
            lastIdxRef.current = null;
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
            lastIdxRef.current = null;
          }}
          className="flex justify-center gap-3 w-full px-6 touch-none select-none cursor-pointer"
        >
          {PENTATONIC.slice(0, 6).map((f, i) => (
            <div
              key={f}
              style={{height: `${155 - i * 14}px`}}
              className={`w-10 rounded-b-full border-2 border-ink bg-gradient-to-b from-[#d9c19c] to-[#b59469] transition-transform origin-top pointer-events-none ${
                sway === i ? 'rotate-6' : ''
              }`}
            />
          ))}
        </div>
      </div>
      <span className="text-xs font-mono text-ink-muted">Vuốt ngang dãy ống để thổi chuông · {count} tiếng</span>
    </div>
  );
}

// ---------- #293 Tiny Piano ----------
function TinyPianoGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const [activeKey, setActiveKey] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const keysRef = useRef<HTMLDivElement | null>(null);
  const lastIdxRef = useRef<number | null>(null);
  const draggingRef = useRef(false);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const playAt = (clientX: number) => {
    const el = keysRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    if (x < 0 || x >= rect.width) return;
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, Math.floor((x / rect.width) * PENTATONIC.length)));
    if (lastIdxRef.current === idx) return;
    lastIdxRef.current = idx;
    setActiveKey(idx);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setActiveKey(null), 180);
    playSingingBowl(muted, PENTATONIC[idx]);
    bump();
  };

  return (
    <div className="w-full max-w-lg mx-auto flex flex-col items-center gap-4">
      <div className="w-full p-3 rounded-2xl border-2 border-ink bg-[#6e5239]">
        <div
          ref={keysRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            draggingRef.current = true;
            lastIdxRef.current = null;
            playAt(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            playAt(e.clientX);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
            lastIdxRef.current = null;
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
            lastIdxRef.current = null;
          }}
          className="flex gap-1.5 h-44 touch-none select-none cursor-pointer"
        >
          {PENTATONIC.map((freq, i) => (
            <div
              key={freq}
              className={`flex-1 rounded-b-xl border border-ink flex items-end justify-center pb-3 font-mono text-xs font-bold transition-transform pointer-events-none ${
                activeKey === i ? 'translate-y-1 bg-[#f0d8a8] text-ink' : 'bg-[#faf8f3] text-ink-muted'
              }`}
            >
              {NOTE_NAMES[i]}
            </div>
          ))}
        </div>
      </div>
      <span className="text-xs font-mono text-ink-muted">Vuốt lướt hoặc gõ từng phím đàn · {count} nốt nhạc</span>
    </div>
  );
}

// ---------- #295 Ocean Waves ----------
function OceanWavesGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ampRef = useRef(18);
  const focusXRef = useRef(260);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let t = 0;
    let raf = 0;
    const loop = () => {
      t += 0.04;
      ampRef.current = Math.max(12, ampRef.current * 0.985);
      ctx.fillStyle = '#d7eaf4';
      ctx.fillRect(0, 0, 520, 300);
      [0, 1, 2].forEach((layer) => {
        ctx.fillStyle = ['#4f93b5', '#347494', '#235975'][layer];
        ctx.beginPath();
        ctx.moveTo(0, 300);
        for (let x = 0; x <= 520; x += 16) {
          const near = Math.exp(-Math.pow((x - focusXRef.current) / 110, 2));
          const boost = ampRef.current * (0.6 + near * 0.8);
          const y = 140 + layer * 42 + Math.sin(x * 0.015 + t + layer * 1.4) * (boost + layer * 4);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(520, 300);
        ctx.closePath();
        ctx.fill();
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    let dragging = false;
    let lastSound = 0;
    const stir = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      focusXRef.current = ((e.clientX - rect.left) / rect.width) * 520;
      ampRef.current = 46;
      const now = performance.now();
      if (now - lastSound > 160) {
        lastSound = now;
        playSquish(mutedRef.current, false);
        bump();
      }
    };
    const down = (e: PointerEvent) => { dragging = true; stir(e); };
    const move = (e: PointerEvent) => { if (dragging) stir(e); };
    const up = () => { dragging = false; };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [bump]);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-3">
      <canvas ref={canvasRef} width={520} height={300} className="w-full rounded-xl border-2 border-ink touch-none cursor-grab active:cursor-grabbing" />
      <span className="text-xs font-mono text-ink-muted">Kéo ngón tay qua mặt biển để dâng sóng rì rào · {count} đợt sóng</span>
    </div>
  );
}

// ---------- #296 Night Crickets ----------
function NightCricketsGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [crickets, setCrickets] = useState([false, false, false, false, false, false]);
  const ambientRef = useRef<ReturnType<typeof createAmbientController> | null>(null);

  useEffect(() => {
    const ctrl = createAmbientController();
    ambientRef.current = ctrl;
    return () => {
      ctrl.dispose();
      ambientRef.current = null;
    };
  }, []);

  useEffect(() => {
    const active = crickets.filter(Boolean).length / crickets.length;
    ambientRef.current?.update({rain: 0, fire: 0, waves: 0, chimes: active * 0.25, night: active}, muted);
  }, [crickets, muted]);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4">
      <div className="w-full rounded-2xl bg-[#1a2232] border-2 border-ink p-6 grid grid-cols-3 gap-4">
        {crickets.map((on, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setCrickets((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
              playWindChime(muted);
              bump();
            }}
            className={`h-20 rounded-xl border border-white/15 flex items-center justify-center text-xs font-semibold cursor-pointer transition-all ${
              on ? 'bg-[#d9b85b] text-ink shadow-[0_0_18px_rgba(217,184,91,0.5)]' : 'bg-white/5 text-white/60'
            }`}
          >
            {on ? 'Đang kêu' : 'Yên lặng'}
          </button>
        ))}
      </div>
      <span className="text-xs text-ink-muted">Bật các đốm sáng đêm để hòa âm tiếng côn trùng dịu êm.</span>
    </div>
  );
}

// ---------- #298 Paper Crinkle ----------
function PaperCrinkleGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {count, bump} = useBump({onPlayStart, onScore});
  const [crinkle, setCrinkle] = useState(0);
  const draggingRef = useRef(false);
  const lastSoundRef = useRef(0);
  const scale = 1 - crinkle * 0.34;
  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4 py-2">
      <div
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingRef.current = true;
          setCrinkle((c) => (c >= 0.96 ? 0 : Math.min(1, c + 0.25)));
          playSoapSlice(muted);
          bump();
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          const speed = Math.hypot(e.movementX, e.movementY);
          if (speed < 1.5) return;
          setCrinkle((c) => Math.min(1, c + speed * 0.0028));
          const now = performance.now();
          if (now - lastSoundRef.current > 110) {
            lastSoundRef.current = now;
            playSoapSlice(muted);
            bump();
          }
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        className="w-56 h-56 rounded-2xl border-2 border-ink bg-[#efeae0] flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing"
      >
        <div
          className="w-36 h-36 bg-[#d6c2a2] border-2 border-ink transition-transform duration-150 flex items-center justify-center font-mono text-xs font-bold text-ink pointer-events-none"
          style={{
            transform: `scale(${scale}) rotate(${crinkle * 48}deg)`,
            borderRadius: `${crinkle * 42}% ${30 + crinkle * 36}% ${10 + crinkle * 45}% ${crinkle * 48}%`,
          }}
        >
          {crinkle < 0.1 ? 'Phẳng' : crinkle >= 0.95 ? 'Nhàu 100%!' : `Vò ${Math.round(crinkle * 100)}%`}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs font-mono text-ink-muted">Chà ngón tay để vò giấy kraft · {count} lần</span>
        {crinkle > 0 && (
          <button
            type="button"
            onClick={() => {
              setCrinkle(0);
              playSound('click', muted);
            }}
            className="px-3 py-1 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink cursor-pointer"
          >
            Vuốt phẳng
          </button>
        )}
      </div>
    </div>
  );
}

// ---------- #300 Ambient Mixer ----------
function AmbientMixerGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const {bump} = useBump({onPlayStart, onScore});
  const [levels, setLevels] = useState({rain: 0.4, fire: 0, waves: 0.25, chimes: 0.2, night: 0});
  const ambientRef = useRef<ReturnType<typeof createAmbientController> | null>(null);

  useEffect(() => {
    const ctrl = createAmbientController();
    ambientRef.current = ctrl;
    return () => {
      ctrl.dispose();
      ambientRef.current = null;
    };
  }, []);

  useEffect(() => {
    ambientRef.current?.update(levels, muted);
  }, [levels, muted]);

  const channels: Array<{key: keyof typeof levels; label: string}> = [
    {key: 'rain', label: 'Tiếng mưa'},
    {key: 'fire', label: 'Lửa trại'},
    {key: 'waves', label: 'Sóng biển'},
    {key: 'chimes', label: 'Chuông gió'},
    {key: 'night', label: 'Đêm yên tĩnh'},
  ];

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-3.5 py-2">
      {channels.map((ch) => (
        <label key={ch.key} className="flex flex-col gap-1">
          <div className="flex justify-between text-xs font-medium text-ink">
            <span>{ch.label}</span>
            <span className="font-mono text-ink-muted">{Math.round(levels[ch.key] * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={levels[ch.key]}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setLevels((prev) => ({...prev, [ch.key]: v}));
              bump();
            }}
            className="w-full accent-[#e04626]"
          />
        </label>
      ))}
    </div>
  );
}

export function Asmr2Pack(props: Asmr2PackProps) {
  switch (props.num) {
    case 254:
      return <BubbleWrapGame {...props} />;
    case 255:
      return <SoftCrushGame {...props} />;
    case 256:
      return <FoamSqueezeGame {...props} />;
    case 265:
      return <FruitSliceGame {...props} />;
    case 268:
      return <PaperShredGame {...props} />;
    case 271:
      return <WaterDropGame {...props} />;
    case 272:
      return <PourGame {...props} isPerfect={false} />;
    case 273:
      return <PigmentCanvasGame {...props} isInk={false} />;
    case 274:
      return <WaterRippleGame {...props} />;
    case 275:
      return <FloatingBubblesGame {...props} isBath={true} />;
    case 276:
      return <LiquidMixGame {...props} />;
    case 277:
      return <RainGlassGame {...props} isAutoSound={false} />;
    case 278:
      return <PigmentCanvasGame {...props} isInk={true} />;
    case 279:
      return <PourGame {...props} isPerfect={true} />;
    case 280:
      return <FloatingBubblesGame {...props} isBath={false} />;
    case 281:
      return <SandSwipeGame {...props} />;
    case 284:
      return <GlassTouchGame {...props} />;
    case 285:
      return <VelvetBrushGame {...props} />;
    case 286:
      return <PaperFoldGame {...props} />;
    case 288:
      return <GravelCrunchGame {...props} />;
    case 289:
      return <SoftBrushGame {...props} />;
    case 290:
      return <TextureDeckGame {...props} isTap={false} />;
    case 291:
      return <RainGlassGame {...props} isAutoSound={true} />;
    case 292:
      return <WindChimesGame {...props} />;
    case 293:
      return <TinyPianoGame {...props} />;
    case 295:
      return <OceanWavesGame {...props} />;
    case 296:
      return <NightCricketsGame {...props} />;
    case 298:
      return <PaperCrinkleGame {...props} />;
    case 299:
      return <TextureDeckGame {...props} isTap={true} />;
    case 300:
    default:
      return <AmbientMixerGame {...props} />;
  }
}
