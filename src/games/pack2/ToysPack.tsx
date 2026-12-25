import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playBubblePop, playKeySwitch, playSquish} from '../../lib/asmrAudio';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';

interface PackProps extends MiniGameProps {
  num: number;
}

const COLORS = ['#e04626', '#2d6a54', '#d99b26', '#2e6fa8', '#7c55a8', '#e67e8b'];

export function ToysPack({num, muted, onScore, onPlayStart}: PackProps) {
  const [score, setScore] = useState(0);
  const startedRef = useRef(false);

  const [popped, setPopped] = useState<boolean[]>(() => Array(25).fill(false));
  const [floatingPops, setFloatingPops] = useState<Array<{id: number; x: number; y: number; r: number; c: string}>>([]);
  const [switches, setSwitches] = useState<boolean[]>([false, true, false, false, true, false]);
  const [spinDeg, setSpinDeg] = useState(0);
  const spinVelRef = useRef(0);
  const spinDragRef = useRef<{lastAng: number; moved: boolean} | null>(null);
  const [jellyJump, setJellyJump] = useState(false);
  const [jellyPull, setJellyPull] = useState({dx: 0, dy: 0, active: false});
  const jellyStartRef = useRef<{x: number; y: number} | null>(null);
  const [whackIdx, setWhackIdx] = useState(0);
  const [wobble, setWobble] = useState(false);
  const [faceCfg, setFaceCfg] = useState({color: 0, eyes: 0, nose: 0, mouth: 0});
  const [facePos, setFacePos] = useState({eyes: {x: 0, y: 0}, nose: {x: 0, y: 0}, mouth: {x: 0, y: 0}});
  const faceDragRef = useRef<{part: 'eyes' | 'nose' | 'mouth'; sx: number; sy: number; ox: number; oy: number} | null>(null);
  const [surpriseIdx, setSurpriseIdx] = useState(0);
  const [confetti, setConfetti] = useState<Array<{id: number; x: number; y: number; c: string; rot: number; scaleX?: number}>>([]);
  const [rainItems, setRainItems] = useState<Array<{id: number; x: number; y: number; c: string; kind: number}>>([]);
  const [basketX, setBasketX] = useState(50);
  const boxDragRef = useRef<{active: boolean; lastX: number; lastY: number; moved: boolean}>({active: false, lastX: 0, lastY: 0, moved: false});
  const splatDragRef = useRef<{active: boolean; lastX: number; lastY: number}>({active: false, lastX: 0, lastY: 0});
  const bubbleGridRef = useRef<HTMLDivElement | null>(null);
  const bubbleDownRef = useRef(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wormRef = useRef<Array<{x: number; y: number}>>([{x: 240, y: 140}]);
  const mouseRef = useRef({x: 240, y: 140});
  const boxBallsRef = useRef(
    Array.from({length: 8}, (_, i) => ({
      x: 80 + i * 42,
      y: 120 + (i % 2) * 30,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4,
      c: COLORS[i % COLORS.length],
    })),
  );
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const basketXRef = useRef(basketX);
  const bounceImpulseRef = useRef<{vx: number; vy: number} | null>(null);
  const timersRef = useRef<number[]>([]);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;
  basketXRef.current = basketX;

  const defer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const bump = useCallback((d = 1) => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }
    setScore((s) => {
      const n = s + d;
      onScoreRef.current(n, 'higher');
      return n;
    });
  }, []);

  const bumpRef = useRef(bump);
  bumpRef.current = bump;

  // 183: Pop Pop Pop spawning bubbles anywhere
  useEffect(() => {
    if (num !== 183) return;
    const spawn = () =>
      setFloatingPops((prev) =>
        [
          ...prev.slice(-9),
          {
            id: Date.now() + Math.random(),
            x: 12 + Math.random() * 76,
            y: 16 + Math.random() * 68,
            r: 36 + Math.floor(Math.random() * 20),
            c: COLORS[Math.floor(Math.random() * COLORS.length)],
          },
        ],
      );
    spawn();
    const t = window.setInterval(spawn, 650);
    return () => window.clearInterval(t);
  }, [num]);

  // 184: Whack mole timer
  useEffect(() => {
    if (num !== 184) return;
    const t = window.setInterval(() => setWhackIdx(Math.floor(Math.random() * 9)), 750);
    return () => window.clearInterval(t);
  }, [num]);

  // 186: Shape Rain | 193: Star Catcher with basket
  useEffect(() => {
    if (num !== 186 && num !== 193) return;
    const t = window.setInterval(() => {
      setRainItems((prev) => {
        const next: typeof prev = [];
        for (const it of prev) {
          const ny = it.y + 8;
          if (num === 193 && ny >= 82 && ny <= 98 && Math.abs(it.x - basketXRef.current) < 12) {
            playSound('pop', mutedRef.current);
            bumpRef.current(1);
            continue;
          }
          if (ny < 105) next.push({...it, y: ny});
        }
        if (Math.random() < 0.55) {
          next.push({
            id: Date.now() + Math.random(),
            x: 10 + Math.random() * 80,
            y: -5,
            c: num === 193 ? '#ffd25a' : COLORS[Math.floor(Math.random() * COLORS.length)],
            kind: Math.floor(Math.random() * 3),
          });
        }
        return next.slice(-14);
      });
    }, 115);
    return () => window.clearInterval(t);
  }, [num]);

  // 195: Spinny Thing momentum decay loop
  useEffect(() => {
    if (num !== 195) return;
    const t = window.setInterval(() => {
      if (spinDragRef.current) return;
      if (Math.abs(spinVelRef.current) > 0.08) {
        spinVelRef.current *= 0.965;
        setSpinDeg((d) => (d + spinVelRef.current + 360) % 360);
      } else {
        spinVelRef.current = 0;
      }
    }, 20);
    return () => window.clearInterval(t);
  }, [num]);

  // Interactive canvas toys: 185 (Wobble Box), 188 (Rubber Bounce), 192 (Wiggle Worm), 198 (Tiny Tornado)
  useEffect(() => {
    if (![185, 188, 192, 198].includes(num)) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let angle = 0;
    let bx = 240;
    let by = 90;
    let bvx = 3.8;
    let bvy = 2.4;

    const loop = () => {
      angle += 0.09;
      ctx.fillStyle = num === 185 ? '#e9dfd0' : '#f2ede4';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (num === 185) {
        ctx.strokeStyle = '#5c4b3c';
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
        for (const b of boxBallsRef.current) {
          b.vy += 0.22;
          b.x += b.vx;
          b.y += b.vy;
          if (b.x < 22 || b.x > canvas.width - 22) {
            b.vx *= -0.82;
            b.x = Math.max(22, Math.min(canvas.width - 22, b.x));
          }
          if (b.y < 22 || b.y > canvas.height - 22) {
            b.vy *= -0.78;
            b.y = Math.max(22, Math.min(canvas.height - 22, b.y));
          }
          ctx.fillStyle = b.c;
          ctx.strokeStyle = '#1a1917';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (num === 192) {
        const trail = wormRef.current;
        const head = trail[0];
        trail.unshift({
          x: head.x + (mouseRef.current.x - head.x) * 0.16,
          y: head.y + (mouseRef.current.y - head.y) * 0.16,
        });
        if (trail.length > 18) trail.pop();
        for (let i = trail.length - 1; i >= 0; i--) {
          const r = Math.max(8, 22 - i * 0.7);
          ctx.fillStyle = COLORS[i % COLORS.length];
          ctx.strokeStyle = '#1a1917';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(trail[i].x, trail[i].y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (i === 0) {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(trail[0].x - 7, trail[0].y - 5, 4, 0, Math.PI * 2);
            ctx.arc(trail[0].x + 7, trail[0].y - 5, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1a1917';
            ctx.beginPath();
            ctx.arc(trail[0].x - 7, trail[0].y - 5, 2, 0, Math.PI * 2);
            ctx.arc(trail[0].x + 7, trail[0].y - 5, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (num === 198) {
        for (let i = 0; i < 20; i++) {
          const r = 16 + i * 5.8;
          const a = angle * (1.2 + i * 0.04) + i * 0.6;
          const x = mouseRef.current.x + Math.cos(a) * r;
          const y = mouseRef.current.y + Math.sin(a) * (r * 0.52);
          ctx.fillStyle = COLORS[i % COLORS.length];
          ctx.beginPath();
          ctx.arc(x, y, 6.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        if (bounceImpulseRef.current) {
          bvx = bounceImpulseRef.current.vx;
          bvy = bounceImpulseRef.current.vy;
          bounceImpulseRef.current = null;
        }
        bvy += 0.28;
        bx += bvx;
        by += bvy;
        if (bx < 26 || bx > canvas.width - 26) {
          bvx *= -0.9;
          bx = Math.max(26, Math.min(canvas.width - 26, bx));
        }
        if (by > canvas.height - 26) {
          by = canvas.height - 26;
          bvy = -Math.max(4, Math.abs(bvy) * 0.86);
        }
        if (by < 26) {
          by = 26;
          bvy = Math.abs(bvy) * 0.85;
        }
        ctx.fillStyle = '#e04626';
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bx, by, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [num]);

  const spawnBurst = (count = 14) => {
    const batch = Array.from({length: count}, () => ({
      id: Date.now() + Math.random(),
      x: 15 + Math.random() * 70,
      y: 15 + Math.random() * 70,
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
      rot: Math.floor(Math.random() * 360),
    }));
    setConfetti((p) => [...p.slice(-18), ...batch]);
    defer(() => setConfetti((p) => p.slice(batch.length)), 750);
  };

  const header = (
    <div className="w-full flex items-center justify-between text-sm text-ink-muted tabular-nums mb-4">
      <span>
        Điểm / Lượt <strong className="text-ink font-mono">{score}</strong>
      </span>
      <button
        type="button"
        onClick={() => {
          setPopped(Array(25).fill(false));
          setFloatingPops([]);
          setSwitches([false, false, false, false, false, false]);
          setConfetti([]);
          setFacePos({eyes: {x: 0, y: 0}, nose: {x: 0, y: 0}, mouth: {x: 0, y: 0}});
        }}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Làm mới
      </button>
    </div>
  );

  // 181: Button Masher
  if (num === 181) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <button
          type="button"
          onClick={() => {
            playSound('pop', muted);
            setWobble(true);
            window.setTimeout(() => setWobble(false), 90);
            bump(1);
          }}
          className={`w-48 h-48 rounded-full bg-accent border-4 border-ink text-white font-display text-3xl font-bold shadow-[0_8px_0_#1a1917] active:translate-y-1 active:shadow-none cursor-pointer transition-transform ${
            wobble ? 'scale-95' : ''
          }`}
        >
          {score}
        </button>
        <p className="text-xs text-ink-muted">Bấm càng nhanh càng tốt để số nhảy liên tục!</p>
      </div>
    );
  }

  // 182: Satisfying Click (4 mechanical switch pads)
  if (num === 182) {
    const profiles: Array<{label: string; p: 'thock' | 'creamy' | 'brown' | 'blue'; c: string}> = [
      {label: 'Thock', p: 'thock', c: '#2c3a4b'},
      {label: 'Creamy', p: 'creamy', c: '#2d6a54'},
      {label: 'Brown', p: 'brown', c: '#d99b26'},
      {label: 'Blue', p: 'blue', c: '#e04626'},
    ];
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <div className="grid grid-cols-2 gap-3 w-full max-w-[320px]">
          {profiles.map((sw) => (
            <button
              key={sw.label}
              type="button"
              onClick={() => {
                playKeySwitch(muted, sw.p);
                bump(1);
              }}
              style={{backgroundColor: sw.c}}
              className="h-24 rounded-2xl border-2 border-ink text-white font-display text-lg font-bold shadow-[0_4px_0_#1a1917] active:translate-y-1 active:shadow-none cursor-pointer"
            >
              {sw.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 183: Pop Pop Pop (floating bubbles appearing anywhere!)
  if (num === 183) {
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <div className="relative w-full h-[270px] rounded-2xl border border-hairline bg-[#e4eff2] overflow-hidden">
          {floatingPops.map((b) => (
            <button
              key={b.id}
              type="button"
              onPointerDown={() => {
                playBubblePop(muted);
                bump(1);
                setFloatingPops((prev) => prev.filter((x) => x.id !== b.id));
              }}
              style={{left: `${b.x}%`, top: `${b.y}%`, width: b.r, height: b.r, backgroundColor: b.c}}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow cursor-pointer hover:scale-110 transition-transform"
            />
          ))}
        </div>
      </div>
    );
  }

  // 184: Tiny Whack
  if (num === 184) {
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <div className="grid grid-cols-3 gap-3 w-full max-w-[300px]">
          {Array.from({length: 9}, (_, idx) => (
            <button
              key={idx}
              type="button"
              onPointerDown={() => {
                if (idx === whackIdx) {
                  playSound('pop', muted);
                  bump(1);
                  setWhackIdx(Math.floor(Math.random() * 9));
                }
              }}
              className="h-22 rounded-2xl border-2 border-hairline bg-[#d9c7ad] flex items-center justify-center cursor-pointer"
            >
              {idx === whackIdx && (
                <span className="w-12 h-12 rounded-full bg-[#8c5a3c] border-3 border-ink flex items-center justify-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-white block" />
                  <span className="w-2 h-2 rounded-full bg-white block" />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 185: Wobble Box (canvas box of bouncing marbles: drag/swipe to fling marbles + Shake button!)
  if (num === 185) {
    const shake = () => {
      boxBallsRef.current.forEach((b) => {
        b.vx = (Math.random() - 0.5) * 14;
        b.vy = -6 - Math.random() * 8;
      });
      setWobble(true);
      defer(() => setWobble(false), 220);
      playSound('combo', muted);
      bump(1);
    };
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <canvas
          ref={canvasRef}
          width={480}
          height={240}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const r = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * 480;
            const py = ((e.clientY - r.top) / r.height) * 240;
            boxDragRef.current = {active: true, lastX: px, lastY: py, moved: false};
          }}
          onPointerMove={(e) => {
            if (!boxDragRef.current.active) return;
            const r = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * 480;
            const py = ((e.clientY - r.top) / r.height) * 240;
            const vx = px - boxDragRef.current.lastX;
            const vy = py - boxDragRef.current.lastY;
            boxDragRef.current.lastX = px;
            boxDragRef.current.lastY = py;
            if (Math.hypot(vx, vy) > 2) boxDragRef.current.moved = true;
            boxBallsRef.current.forEach((b) => {
              const d = Math.hypot(b.x - px, b.y - py);
              if (d < 88) {
                b.vx += vx * 0.45;
                b.vy += vy * 0.45;
              }
            });
          }}
          onPointerUp={() => {
            if (!boxDragRef.current.active) return;
            const moved = boxDragRef.current.moved;
            boxDragRef.current.active = false;
            if (!moved) shake();
            else {
              playSound('pop', muted);
              bump(1);
            }
          }}
          onPointerCancel={() => {
            boxDragRef.current.active = false;
          }}
          className={`w-full max-w-[480px] rounded-2xl border border-hairline touch-none cursor-grab active:cursor-grabbing transition-transform ${wobble ? 'rotate-2 scale-102' : ''}`}
        />
        <button type="button" onClick={shake} className="px-6 py-2 rounded-xl bg-accent text-white font-semibold text-sm cursor-pointer">
          Lắc hộp!
        </button>
        <p className="text-xs text-ink-muted">Kéo quét ngón tay trong hộp để vẩy các viên bi, hoặc bấm Lắc hộp.</p>
      </div>
    );
  }

  // 186: Shape Rain (tap falling shapes) | 193: Star Catcher (move basket!)
  if (num === 186 || num === 193) {
    const updateBasket = (clientX: number, el: HTMLDivElement) => {
      if (num !== 193) return;
      const rect = el.getBoundingClientRect();
      setBasketX(Math.max(10, Math.min(90, ((clientX - rect.left) / rect.width) * 100)));
    };
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <div
          className="relative w-full h-[270px] rounded-2xl border border-hairline bg-[#1f293d] overflow-hidden touch-none"
          onPointerDown={(e) => updateBasket(e.clientX, e.currentTarget)}
          onPointerMove={(e) => updateBasket(e.clientX, e.currentTarget)}
        >
          {rainItems.map((it) => (
            <button
              key={it.id}
              type="button"
              onPointerDown={(e) => {
                if (num !== 186) return;
                e.stopPropagation();
                playSound('pop', muted);
                bump(1);
                setRainItems((p) => p.filter((x) => x.id !== it.id));
              }}
              style={{left: `${it.x}%`, top: `${it.y}%`, backgroundColor: it.c}}
              className={`absolute w-9 h-9 -translate-x-1/2 border-2 border-white flex items-center justify-center ${
                num === 193
                  ? 'rounded-full text-ink font-bold pointer-events-none'
                  : `cursor-pointer ${it.kind === 0 ? 'rounded-full' : it.kind === 1 ? 'rounded-md' : 'rotate-45 rounded-sm'}`
              }`}
            >
              {num === 193 ? '★' : ''}
            </button>
          ))}
          {num === 193 && (
            <div
              style={{left: `${basketX}%`}}
              className="absolute bottom-3 -translate-x-1/2 w-24 h-7 rounded-b-xl bg-[#e04626] border-2 border-white pointer-events-none"
            />
          )}
        </div>
        {num === 193 && <p className="text-xs text-ink-muted mt-2">Rê chuột hoặc chạm kéo chiếc giỏ đỏ hứng sao vàng.</p>}
      </div>
    );
  }

  // 187: Face Mixer (mix & directly drag eyes, nose, mouth!)
  if (num === 187) {
    const skins = ['#f2cf7e', '#f28b73', '#8cb5a4', '#4f8cb5', '#e67e8b'];
    const mouths = ['M42 78 Q60 94 78 78', 'M44 80 L76 80', 'M44 84 Q60 68 76 84'];
    const toSvg = (cx: number, cy: number, svg: SVGSVGElement) => {
      const r = svg.getBoundingClientRect();
      return {x: ((cx - r.left) / r.width) * 120, y: ((cy - r.top) / r.height) * 120};
    };
    const startPart = (part: 'eyes' | 'nose' | 'mouth') => (e: React.PointerEvent<SVGGElement>) => {
      e.stopPropagation();
      const svg = e.currentTarget.ownerSVGElement;
      if (!svg) return;
      svg.setPointerCapture(e.pointerId);
      const pt = toSvg(e.clientX, e.clientY, svg);
      faceDragRef.current = {part, sx: pt.x, sy: pt.y, ox: facePos[part].x, oy: facePos[part].y};
    };
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <svg
          width="192"
          height="192"
          viewBox="0 0 120 120"
          className="rounded-3xl border-2 border-hairline bg-surface p-2 touch-none select-none"
          onPointerMove={(e) => {
            const d = faceDragRef.current;
            if (!d) return;
            const pt = toSvg(e.clientX, e.clientY, e.currentTarget);
            setFacePos((prev) => ({
              ...prev,
              [d.part]: {
                x: Math.max(-32, Math.min(32, d.ox + pt.x - d.sx)),
                y: Math.max(-32, Math.min(32, d.oy + pt.y - d.sy)),
              },
            }));
          }}
          onPointerUp={() => {
            if (faceDragRef.current) {
              faceDragRef.current = null;
              playSound('pop', muted);
              bump(1);
            }
          }}
          onPointerCancel={() => {
            faceDragRef.current = null;
          }}
        >
          <circle cx="60" cy="60" r="46" fill={skins[faceCfg.color]} stroke="#1a1917" strokeWidth="4" />
          <g transform={`translate(${facePos.eyes.x} ${facePos.eyes.y})`} onPointerDown={startPart('eyes')} className="cursor-grab">
            <rect x="34" y="38" width="52" height="20" fill="transparent" />
            <circle cx="44" cy="48" r={faceCfg.eyes === 0 ? 5.5 : 8} fill="#1a1917" />
            <circle cx="76" cy="48" r={faceCfg.eyes === 0 ? 5.5 : 8} fill="#1a1917" />
          </g>
          <g transform={`translate(${facePos.nose.x} ${facePos.nose.y})`} onPointerDown={startPart('nose')} className="cursor-grab">
            <circle cx="60" cy="62" r="12" fill="transparent" />
            {faceCfg.nose === 0 ? (
              <circle cx="60" cy="62" r="5.5" fill="#e04626" />
            ) : (
              <polygon points="60,54 66,66 54,66" fill="#1a1917" />
            )}
          </g>
          <g transform={`translate(${facePos.mouth.x} ${facePos.mouth.y})`} onPointerDown={startPart('mouth')} className="cursor-grab">
            <rect x="38" y="68" width="44" height="28" fill="transparent" />
            <path d={mouths[faceCfg.mouth]} stroke="#1a1917" strokeWidth="5" fill="none" strokeLinecap="round" />
          </g>
        </svg>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setFaceCfg((c) => ({...c, color: (c.color + 1) % 5}))} className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs cursor-pointer">Màu da</button>
          <button type="button" onClick={() => setFaceCfg((c) => ({...c, eyes: (c.eyes + 1) % 2}))} className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs cursor-pointer">Mắt</button>
          <button type="button" onClick={() => setFaceCfg((c) => ({...c, nose: (c.nose + 1) % 2}))} className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs cursor-pointer">Mũi</button>
          <button type="button" onClick={() => setFaceCfg((c) => ({...c, mouth: (c.mouth + 1) % 3}))} className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs cursor-pointer">Miệng</button>
        </div>
        <p className="text-xs text-ink-muted">Bấm nút đổi nét hoặc kéo trực tiếp mắt, mũi, miệng đi khắp khuôn mặt!</p>
      </div>
    );
  }

  // 188 / 192 / 198: Interactive canvas toys
  if ([188, 192, 198].includes(num)) {
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <canvas
          ref={canvasRef}
          width={480}
          height={270}
          className="w-full max-w-[480px] rounded-2xl border border-hairline cursor-crosshair touch-none"
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            mouseRef.current = {
              x: ((e.clientX - rect.left) / rect.width) * 480,
              y: ((e.clientY - rect.top) / rect.height) * 270,
            };
          }}
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - rect.left) / rect.width) * 480;
            const py = ((e.clientY - rect.top) / rect.height) * 270;
            mouseRef.current = {x: px, y: py};
            if (num === 188) {
              bounceImpulseRef.current = {
                vx: (px < 240 ? 1 : -1) * (4 + Math.random() * 4),
                vy: -8 - Math.random() * 3,
              };
              playSound('pop', muted);
            }
            bump(1);
          }}
        />
      </div>
    );
  }

  // 189: Splat! (tap or fling finger to spray directional paint splatters!)
  if (num === 189) {
    const addSplat = (x: number, y: number, ang: number, scaleX = 1) => {
      const c = COLORS[Math.floor(Math.random() * COLORS.length)];
      setConfetti((prev) => [
        ...prev.slice(-28),
        {id: Date.now() + Math.random(), x, y, c, rot: ang, scaleX},
      ]);
      playSound('pop', muted);
      bump(1);
    };
    return (
      <div className="w-full flex flex-col items-center gap-2">
        {header}
        <div
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            splatDragRef.current = {active: true, lastX: x, lastY: y};
            addSplat(x, y, Math.floor(Math.random() * 360), 1);
          }}
          onPointerMove={(e) => {
            if (!splatDragRef.current.active) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            const dx = x - splatDragRef.current.lastX;
            const dy = y - splatDragRef.current.lastY;
            if (Math.hypot(dx, dy) > 8) {
              const ang = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
              splatDragRef.current.lastX = x;
              splatDragRef.current.lastY = y;
              addSplat(x, y, ang, 1.45);
            }
          }}
          onPointerUp={() => {
            splatDragRef.current.active = false;
          }}
          onPointerCancel={() => {
            splatDragRef.current.active = false;
          }}
          className="relative w-full h-[260px] rounded-2xl border border-hairline bg-[#faf8f3] overflow-hidden cursor-crosshair touch-none select-none"
        >
          {confetti.map((s) => (
            <span
              key={s.id}
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
                backgroundColor: s.c,
                transform: `translate(-50%,-50%) rotate(${s.rot}deg) scaleX(${s.scaleX ?? 1})`,
              }}
              className="absolute w-12 h-10 rounded-full opacity-85 block pointer-events-none"
            />
          ))}
        </div>
        <p className="text-xs text-ink-muted">Chạm hoặc quệt tay mạnh để vẩy sơn tung tóe!</p>
      </div>
    );
  }

  // 190: Tiny Explosion | 199: Confetti Pop
  if (num === 190 || num === 199) {
    return (
      <div className="relative w-full h-[290px] flex flex-col items-center justify-center gap-4 overflow-hidden">
        {header}
        {confetti.map((c) => (
          <span
            key={c.id}
            style={{left: `${c.x}%`, top: `${c.y}%`, backgroundColor: c.c, transform: `rotate(${c.rot}deg)`}}
            className={`absolute pointer-events-none animate-ping ${num === 199 ? 'w-3 h-6 rounded-sm' : 'w-6 h-6 rounded-full'}`}
          />
        ))}
        <button
          type="button"
          onClick={() => {
            spawnBurst(num === 199 ? 18 : 12);
            playSound('win', muted);
            bump(1);
          }}
          className="px-8 py-5 rounded-3xl bg-accent border-4 border-ink text-white font-display text-2xl font-bold shadow-[0_6px_0_#1a1917] active:translate-y-1 active:shadow-none cursor-pointer"
        >
          {num === 199 ? 'Bắn pháo giấy!' : 'BÙM!'}
        </button>
      </div>
    );
  }

  // 191: Jelly Jump | 197: Squish It (elastic finger-pull & squish SVG jelly!)
  if (num === 191 || num === 197) {
    const {dx, dy, active} = jellyPull;
    const isJump = num === 191;
    const fill = isJump ? '#7c55a8' : '#e67e8b';
    const sx = active ? 1 + Math.max(-0.22, Math.min(0.32, (Math.abs(dx) - Math.abs(dy) * 0.4) / 90)) : jellyJump ? 0.85 : 1;
    const sy = active ? 1 + Math.max(-0.35, Math.min(0.32, (-Math.abs(dy) * 0.5 + (dy < -12 ? -dy * 0.4 : 0)) / 90)) : jellyJump ? 1.18 : 1;
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <svg
          viewBox="0 0 220 200"
          className="w-60 h-52 touch-none select-none cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            jellyStartRef.current = {x: e.clientX, y: e.clientY};
            setJellyPull({dx: 0, dy: 18, active: true});
            playSquish(muted, isJump);
            bump(1);
          }}
          onPointerMove={(e) => {
            if (!jellyStartRef.current) return;
            const ddx = Math.max(-54, Math.min(54, e.clientX - jellyStartRef.current.x));
            const ddy = Math.max(-54, Math.min(54, e.clientY - jellyStartRef.current.y));
            setJellyPull({dx: ddx, dy: ddy, active: true});
          }}
          onPointerUp={() => {
            jellyStartRef.current = null;
            setJellyPull({dx: 0, dy: 0, active: false});
            if (isJump) {
              setJellyJump(true);
              defer(() => setJellyJump(false), 260);
            }
          }}
          onPointerCancel={() => {
            jellyStartRef.current = null;
            setJellyPull({dx: 0, dy: 0, active: false});
          }}
        >
          <ellipse cx="110" cy="176" rx={58 * sx} ry="10" fill="#1a1917" opacity="0.14" />
          <g
            style={{
              transform: `translate(${110 + dx * 0.35}px, ${130 + (jellyJump ? -42 : dy * 0.25)}px) scale(${sx}, ${sy}) skewX(${dx * 0.25}deg)`,
              transition: active ? 'none' : 'transform 0.35s cubic-bezier(0.22, 1.4, 0.36, 1)',
            }}
          >
            <path d="M-54,42 C-62,-18 -46,-54 0,-54 C46,-54 62,-18 54,42 Z" fill={fill} stroke="#1a1917" strokeWidth="4" strokeLinejoin="round" />
            <ellipse cx="-24" cy="-24" rx="10" ry="6" fill="#ffffff" opacity="0.45" transform="rotate(-25 -24 -24)" />
            <circle cx="-18" cy="-4" r="5" fill="#1a1917" />
            <circle cx="18" cy="-4" r="5" fill="#1a1917" />
            <path d={active ? 'M-8 10 Q0 4 8 10' : 'M-10 8 Q0 18 10 8'} stroke="#1a1917" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </g>
        </svg>
        <p className="text-xs text-ink-muted">
          {isJump ? 'Nhấn kéo rồi thả để khối thạch nhảy tưng đàn hồi!' : 'Ấn giữ và kéo sang hai bên để bóp nặn khối thạch mềm!'}
        </p>
      </div>
    );
  }

  // 194: Mini Bubble Wrap (supports continuous finger-swipe popping!)
  if (num === 194) {
    const popAt = (idx: number) => {
      setPopped((prev) => {
        if (prev[idx]) return prev;
        playBubblePop(muted);
        bump(1);
        const next = prev.slice();
        next[idx] = true;
        if (next.every(Boolean)) {
          defer(() => setPopped(Array(25).fill(false)), 260);
        }
        return next;
      });
    };
    const hitBubble = (cx: number, cy: number) => {
      const grid = bubbleGridRef.current;
      if (!grid) return;
      const r = grid.getBoundingClientRect();
      const col = Math.floor(((cx - r.left) / r.width) * 5);
      const row = Math.floor(((cy - r.top) / r.height) * 5);
      if (col >= 0 && col < 5 && row >= 0 && row < 5) popAt(row * 5 + col);
    };
    return (
      <div className="w-full flex flex-col items-center gap-2">
        {header}
        <div
          ref={bubbleGridRef}
          className="grid grid-cols-5 gap-2.5 p-4 rounded-2xl border border-hairline bg-[#e6eef2] w-full max-w-[320px] touch-none select-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            bubbleDownRef.current = true;
            hitBubble(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (bubbleDownRef.current) hitBubble(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            bubbleDownRef.current = false;
          }}
          onPointerCancel={() => {
            bubbleDownRef.current = false;
          }}
        >
          {popped.map((isPop, idx) => (
            <div
              key={idx}
              className={`aspect-square rounded-full border-2 cursor-pointer transition-transform ${
                isPop ? 'bg-[#c4d5df] border-[#96abb8] scale-90' : 'bg-white border-[#82a3b8] hover:scale-105'
              }`}
            />
          ))}
        </div>
        <p className="text-xs text-ink-muted">Chạm hoặc vuốt ngón tay qua cả dãy để bóp nổ liên hoàn!</p>
      </div>
    );
  }

  // 195: Spinny Thing (true finger-flick angular momentum!)
  if (num === 195) {
    const getAng = (cx: number, cy: number, el: SVGSVGElement) => {
      const r = el.getBoundingClientRect();
      return (Math.atan2(cy - (r.top + r.height / 2), cx - (r.left + r.width / 2)) * 180) / Math.PI;
    };
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <svg
          viewBox="0 0 120 120"
          className="w-48 h-48 touch-none select-none cursor-grab active:cursor-grabbing"
          style={{transform: `rotate(${spinDeg}deg)`}}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            spinDragRef.current = {lastAng: getAng(e.clientX, e.clientY, e.currentTarget), moved: false};
          }}
          onPointerMove={(e) => {
            const d = spinDragRef.current;
            if (!d) return;
            const ang = getAng(e.clientX, e.clientY, e.currentTarget);
            let da = ang - d.lastAng;
            if (da > 180) da -= 360;
            if (da < -180) da += 360;
            if (Math.abs(da) > 0.5) d.moved = true;
            d.lastAng = ang;
            setSpinDeg((cur) => (cur + da + 360) % 360);
            spinVelRef.current = Math.max(-32, Math.min(32, da * 1.5));
          }}
          onPointerUp={() => {
            const d = spinDragRef.current;
            spinDragRef.current = null;
            if (!d) return;
            if (!d.moved) {
              spinVelRef.current += 16;
            }
            playSound('combo', muted);
            bump(1);
          }}
          onPointerCancel={() => {
            spinDragRef.current = null;
          }}
        >
          {[0, 90, 180, 270].map((deg, i) => (
            <path key={deg} d="M60 60 L60 8 L96 40 Z" fill={COLORS[i]} stroke="#1a1917" strokeWidth="3" transform={`rotate(${deg} 60 60)`} />
          ))}
          <circle cx="60" cy="60" r="10" fill="#faf8f3" stroke="#1a1917" strokeWidth="3" />
        </svg>
        <p className="text-xs text-ink-muted">Vẩy tay xoay chong chóng theo bất kỳ chiều nào để nó quay tít!</p>
      </div>
    );
  }

  // 196: Silly Switch
  if (num === 196) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="grid grid-cols-3 gap-3 w-full max-w-[300px]">
          {switches.map((on, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                playKeySwitch(muted, on ? 'brown' : 'blue');
                setSwitches((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
                bump(1);
              }}
              className={`h-24 rounded-2xl border-2 border-ink flex flex-col items-center justify-center font-mono text-xs font-bold cursor-pointer transition-colors ${
                on ? 'bg-sage text-white' : 'bg-surface text-ink-muted'
              }`}
            >
              <span>{on ? 'BẬT' : 'TẮT'}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 200: What Happens? (cycling grand mystery effects!)
  const surprises = [
    {label: 'BÙM PHÁO GIẤY!', bg: '#fce8e3'},
    {label: 'DISCO CẦU VỒNG!', bg: '#ede7f6'},
    {label: 'ĐỈNH CHÓP #200!', bg: '#e3f2ec'},
    {label: 'ỦA GÌ VẬY TRỜI?', bg: '#f5eedb'},
    {label: 'XẢ STRESS THÔI!', bg: '#e3edf5'},
  ];
  const sItem = surprises[surpriseIdx % surprises.length];
  return (
    <div style={{backgroundColor: sItem.bg}} className="relative w-full h-[290px] rounded-2xl p-4 flex flex-col items-center justify-center gap-4 overflow-hidden transition-colors duration-300">
      {header}
      {confetti.map((c) => (
        <span key={c.id} style={{left: `${c.x}%`, top: `${c.y}%`, backgroundColor: c.c}} className="absolute w-4 h-4 rounded-full pointer-events-none animate-ping" />
      ))}
      <button
        type="button"
        onClick={() => {
          spawnBurst(14);
          setSurpriseIdx((i) => i + 1);
          playSound('win', muted);
          bump(1);
        }}
        className="w-44 h-44 rounded-3xl bg-accent border-4 border-ink text-white font-display text-lg font-bold shadow-[0_6px_0_#1a1917] active:translate-y-1 active:shadow-none cursor-pointer"
      >
        #200 · {sItem.label}
      </button>
    </div>
  );
}
