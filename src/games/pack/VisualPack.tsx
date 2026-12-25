import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';

interface PackProps extends MiniGameProps {
  num: number;
}

const PALETTE = ['#e04626', '#2d6a54', '#d99b26', '#2e6fa8', '#7c55a8', '#e67e8b', '#52b5a8'];

function randHex() {
  return PALETTE[Math.floor(Math.random() * PALETTE.length)];
}

function makeLightToDark() {
  const hue = Math.floor(Math.random() * 360);
  const items = [82, 68, 54, 40, 26].map((l, idx) => ({id: idx, l, color: `hsl(${hue}, 64%, ${l}%)`}));
  return items.sort(() => Math.random() - 0.5);
}

function makeHarmonyRound() {
  const baseHue = Math.floor(Math.random() * 360);
  const compHue = (baseHue + 180) % 360;
  const wrongHues = [
    (baseHue + 70) % 360,
    (baseHue + 125) % 360,
    (baseHue + 235) % 360,
  ];
  const opts = [
    {hue: compHue, ok: true, label: 'Bổ túc hài hòa'},
    ...wrongHues.map((h) => ({hue: h, ok: false, label: 'Lệch tông'})),
  ].sort(() => Math.random() - 0.5);
  return {baseHue, opts};
}

function floodFillGrid(grid: number[], newColor: number): number[] {
  const size = 6;
  const target = grid[0];
  if (target === newColor) return grid;
  const next = [...grid];
  const stack: Array<[number, number]> = [[0, 0]];
  const seen = new Set<string>(['0,0']);
  while (stack.length > 0) {
    const [r, c] = stack.pop()!;
    next[r * size + c] = newColor;
    for (const [dr, dc] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nr = r + dr;
      const nc = c + dc;
      const k = `${nr},${nc}`;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size && !seen.has(k) && grid[nr * size + nc] === target) {
        seen.add(k);
        stack.push([nr, nc]);
      }
    }
  }
  return next;
}

export function VisualPack({num, muted, onScore, onPlayStart}: PackProps) {
  const [score, setScore] = useState(0);
  const [bgHex, setBgHex] = useState('#e04626');
  const [bgHist, setBgHist] = useState<string[]>(['#e04626']);
  const [oddIdx, setOddIdx] = useState(() => Math.floor(Math.random() * 9));
  const [hueBase, setHueBase] = useState(() => Math.floor(Math.random() * 360));
  // 63: Mix It interactive swirl pad
  const [mixA, setMixA] = useState('#e04626');
  const [mixB, setMixB] = useState('#2e6fa8');
  const [mixRatio, setMixRatio] = useState(50);
  const [mixSwirl, setMixSwirl] = useState(0);
  const mixDragRef = useRef<{active: boolean; moved: boolean}>({active: false, moved: false});

  // 64: Light to Dark
  const [swatches, setSwatches] = useState(() => makeLightToDark());
  const [pickSwatch, setPickSwatch] = useState<number | null>(null);

  // 68: Color Eraser
  const [erased, setErased] = useState<boolean[]>(() => Array(16).fill(false));
  const erasingRef = useRef(false);
  const eraserGridRef = useRef<HTMLDivElement | null>(null);

  // 69: Beat the Color (30s)
  const [beatTarget, setBeatTarget] = useState(0);
  const [beatNow, setBeatNow] = useState(1);
  const [beatTime, setBeatTime] = useState(30);
  const [beatStarted, setBeatStarted] = useState(false);

  // 70: Perfect Circles
  const [circleStack, setCircleStack] = useState<Array<{r: number; color: string}>>([{r: 100, color: '#2d6a54'}]);
  const [ringRadius, setRingRadius] = useState(120);
  const ringDirRef = useRef(-1);

  // 73: Domino Effect
  const [dominoDown, setDominoDown] = useState<number>(-1);
  const [dominoDir, setDominoDir] = useState<'right' | 'left'>('right');

  // 74: Polygon Spin (interactive flick momentum + radial morph)
  const [sides, setSides] = useState(5);
  const [rot, setRot] = useState(0);
  const [autoSpin, setAutoSpin] = useState(true);
  const [polyInner, setPolyInner] = useState(1.0);
  const polyVelRef = useRef(1.2);
  const polyDragRef = useRef<{lastAng: number; moved: boolean} | null>(null);

  // 75: Color Harmony
  const [harmony, setHarmony] = useState(() => makeHarmonyRound());
  const [harmonyMsg, setHarmonyMsg] = useState('');

  // 78: Fill the Screen (real 6x6 flood fill)
  const [fillGrid, setFillGrid] = useState<number[]>(() => Array.from({length: 36}, () => Math.floor(Math.random() * 4)));
  const [fillMoves, setFillMoves] = useState(0);

  // 65: Glow Chaser timer
  const [glowTime, setGlowTime] = useState(30);
  const [glowPlaying, setGlowPlaying] = useState(false);
  const glowOrbRef = useRef({x: 240, y: 145, vx: 2.3, vy: 1.9, trail: [] as Array<{x: number; y: number; c: string}>, hue: 18});

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxRef = useRef<Array<any>>([]);
  const pointerRef = useRef({x: 240, y: 145});
  const startedRef = useRef(false);
  const drawDownRef = useRef(false);
  const lastPtRef = useRef<{x: number; y: number} | null>(null);
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const timersRef = useRef<number[]>([]);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;

  const defer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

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

  // 65 Glow Chaser 30s countdown
  useEffect(() => {
    if (num !== 65 || !glowPlaying || glowTime <= 0) return;
    const t = window.setInterval(() => setGlowTime((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [num, glowPlaying, glowTime]);

  // 69 Beat the Color cycler + 30s countdown
  useEffect(() => {
    if (num !== 69 || !beatStarted || beatTime <= 0) return;
    const c = window.setInterval(() => {
      setBeatNow(Math.random() < 0.34 ? beatTarget : Math.floor(Math.random() * 5));
    }, 640);
    const t = window.setInterval(() => setBeatTime((s) => Math.max(0, s - 1)), 1000);
    return () => {
      window.clearInterval(c);
      window.clearInterval(t);
    };
  }, [num, beatStarted, beatTarget, beatTime]);

  // 70 Perfect Circles pulse ring
  useEffect(() => {
    if (num !== 70) return;
    const t = window.setInterval(() => {
      setRingRadius((r) => {
        let next = r + ringDirRef.current * 2.2;
        if (next < 28) {
          next = 28;
          ringDirRef.current = 1;
        } else if (next > 118) {
          next = 118;
          ringDirRef.current = -1;
        }
        return next;
      });
    }, 24);
    return () => window.clearInterval(t);
  }, [num]);

  // 74 inertia & auto spin
  useEffect(() => {
    if (num !== 74) return;
    const t = window.setInterval(() => {
      if (polyDragRef.current) return;
      const targetVel = autoSpin ? 1.4 : 0;
      polyVelRef.current = polyVelRef.current * 0.96 + targetVel * 0.04;
      if (Math.abs(polyVelRef.current) > 0.02) {
        setRot((r) => (r + polyVelRef.current + 360) % 360);
      }
    }, 24);
    return () => window.clearInterval(t);
  }, [num, autoSpin]);

  // Canvas loop for visual toys (65, 66, 67, 71, 72, 76, 77, 79, 80)
  const isCanvasGame = [65, 66, 67, 71, 72, 76, 77, 79, 80].includes(num);

  useEffect(() => {
    if (!isCanvasGame) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (num === 77) {
      fxRef.current = Array.from({length: 8}, () => ({
        x: 60 + Math.random() * 360,
        y: 60 + Math.random() * 180,
        vx: (Math.random() - 0.5) * 3.8,
        vy: (Math.random() - 0.5) * 3.8,
        r: 14 + Math.random() * 10,
        c: randHex(),
      }));
    } else if (num === 72) {
      fxRef.current = Array.from({length: 36}, (_, i) => ({
        x: 60 + ((i * 39) % 360),
        y: 40 + ((i * 57) % 210),
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        r: 3.5 + (i % 3),
        c: PALETTE[i % PALETTE.length],
      }));
    } else if (num === 79 || num === 76) {
      ctx.fillStyle = num === 79 ? '#121824' : '#faf7f2';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (num === 80) {
      const kinds = ['circle', 'square', 'diamond', 'triangle'];
      fxRef.current = Array.from({length: 10}, (_, i) => ({
        x: 64 + (i % 5) * 86,
        y: 86 + Math.floor(i / 5) * 116,
        r: 26,
        c: PALETTE[i % PALETTE.length],
        kind: kinds[i % kinds.length],
        burst: false,
      }));
    }

    let raf = 0;
    const loop = () => {
      if (num === 79 || num === 76) {
        raf = window.requestAnimationFrame(loop);
        return;
      }

      if (num === 71) {
        ctx.fillStyle = 'rgba(18,24,38,0.22)';
      } else if (num === 72 || num === 65) {
        ctx.fillStyle = '#18202c';
      } else if (num === 66) {
        ctx.fillStyle = '#e5f2f7';
      } else {
        ctx.fillStyle = '#f4efe6';
      }
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 65: Glow Chaser (live moving glowing orb leaving trail!)
      if (num === 65) {
        const orb = glowOrbRef.current;
        orb.x += orb.vx;
        orb.y += orb.vy;
        if (orb.x < 24 || orb.x > canvas.width - 24) orb.vx *= -1;
        if (orb.y < 24 || orb.y > canvas.height - 24) orb.vy *= -1;
        orb.hue = (orb.hue + 2) % 360;
        orb.trail.push({x: orb.x, y: orb.y, c: `hsl(${orb.hue}, 88%, 62%)`});
        if (orb.trail.length > 26) orb.trail.shift();

        orb.trail.forEach((pt, idx) => {
          const frac = (idx + 1) / orb.trail.length;
          ctx.fillStyle = pt.c;
          ctx.globalAlpha = frac * 0.55;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 18 * frac, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.fillStyle = `hsl(${orb.hue}, 95%, 72%)`;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      // 66: Ripple Touch | 67: Circle Wave
      else if (num === 66 || num === 67) {
        fxRef.current = fxRef.current.filter((r) => r.alpha > 0.02);
        for (const r of fxRef.current) {
          r.radius += num === 67 ? 3.0 : 2.1;
          r.alpha *= num === 67 ? 0.96 : 0.972;
          ctx.strokeStyle = r.c;
          ctx.globalAlpha = r.alpha;
          ctx.lineWidth = num === 67 ? 7 : 3;
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // 71: Firework Pop
      else if (num === 71) {
        fxRef.current = fxRef.current.filter((p) => p.life > 0.02);
        for (const p of fxRef.current) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.085;
          p.life *= 0.955;
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.c;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      // 72: Particle Play (swarms follow cursor smoothly!)
      else if (num === 72) {
        const target = pointerRef.current;
        for (const p of fxRef.current) {
          const dx = target.x - p.x;
          const dy = target.y - p.y;
          const d = Math.max(20, Math.hypot(dx, dy));
          p.vx += (dx / d) * 0.28;
          p.vy += (dy / d) * 0.28;
          p.vx *= 0.94;
          p.vy *= 0.94;
          p.x += p.vx;
          p.y += p.vy;
          ctx.fillStyle = p.c;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(target.x, target.y, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 77: Bouncy Colors (with elastic ball-to-ball collisions!)
      else if (num === 77) {
        const balls = fxRef.current;
        for (let i = 0; i < balls.length; i++) {
          const a = balls[i];
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < a.r) {
            a.x = a.r;
            a.vx = Math.abs(a.vx);
          } else if (a.x > canvas.width - a.r) {
            a.x = canvas.width - a.r;
            a.vx = -Math.abs(a.vx);
          }
          if (a.y < a.r) {
            a.y = a.r;
            a.vy = Math.abs(a.vy);
          } else if (a.y > canvas.height - a.r) {
            a.y = canvas.height - a.r;
            a.vy = -Math.abs(a.vy);
          }
          for (let j = i + 1; j < balls.length; j++) {
            const b = balls[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy);
            const minD = a.r + b.r;
            if (dist < minD && dist > 0.01) {
              const nx = dx / dist;
              const ny = dy / dist;
              const overlap = (minD - dist) / 2;
              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;
              const dvx = a.vx - b.vx;
              const dvy = a.vy - b.vy;
              const dot = dvx * nx + dvy * ny;
              if (dot > 0) {
                a.vx -= dot * nx;
                a.vy -= dot * ny;
                b.vx += dot * nx;
                b.vy += dot * ny;
              }
            }
          }
        }
        for (const b of balls) {
          ctx.fillStyle = b.c;
          ctx.strokeStyle = '#1a1917';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      // 80: Shape Dissolve (varied shapes shattering into colored dust!)
      else if (num === 80) {
        for (const sh of fxRef.current) {
          if (sh.burst) {
            sh.x += sh.vx;
            sh.y += sh.vy;
            sh.vy += 0.08;
            sh.r *= 0.94;
          }
          if (sh.r <= 2) continue;
          ctx.fillStyle = sh.c;
          if (sh.kind === 'circle') {
            ctx.beginPath();
            ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
            ctx.fill();
          } else if (sh.kind === 'square') {
            ctx.fillRect(sh.x - sh.r * 0.85, sh.y - sh.r * 0.85, sh.r * 1.7, sh.r * 1.7);
          } else if (sh.kind === 'diamond') {
            ctx.beginPath();
            ctx.moveTo(sh.x, sh.y - sh.r);
            ctx.lineTo(sh.x + sh.r, sh.y);
            ctx.lineTo(sh.x, sh.y + sh.r);
            ctx.lineTo(sh.x - sh.r, sh.y);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.moveTo(sh.x, sh.y - sh.r);
            ctx.lineTo(sh.x + sh.r, sh.y + sh.r * 0.85);
            ctx.lineTo(sh.x - sh.r, sh.y + sh.r * 0.85);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [isCanvasGame, num]);

  const handleCanvasInteract = (clientX: number, clientY: number, isMove = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    pointerRef.current = {x, y};

    if (num === 65 && !isMove) {
      if (!glowPlaying) {
        setGlowPlaying(true);
        setGlowTime(30);
      }
      if (glowTime <= 0) return;
      const orb = glowOrbRef.current;
      if (Math.hypot(x - orb.x, y - orb.y) < 34) {
        playSound('pop', mutedRef.current);
        bump(1);
        orb.x = 40 + Math.random() * (canvas.width - 80);
        orb.y = 40 + Math.random() * (canvas.height - 80);
        const spd = 2.4 + Math.min(score * 0.14, 2.8);
        const ang = Math.random() * Math.PI * 2;
        orb.vx = Math.cos(ang) * spd;
        orb.vy = Math.sin(ang) * spd;
      } else {
        playSound('error', mutedRef.current);
      }
      return;
    }

    if (num === 79) {
      ctx.save();
      const hue = (Date.now() / 15) % 360;
      const col = `hsl(${hue}, 95%, 65%)`;
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      if (isMove && lastPtRef.current) {
        ctx.beginPath();
        ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.restore();
      lastPtRef.current = {x, y};
      if (!isMove) bump(1);
      return;
    }

    if (num === 76) {
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const prev = lastPtRef.current ?? {x, y};
      ctx.strokeStyle = `hsl(${(Date.now() / 18) % 360}, 78%, 52%)`;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const x1 = cx + (prev.x - cx) * Math.cos(a) - (prev.y - cy) * Math.sin(a);
        const y1 = cy + (prev.x - cx) * Math.sin(a) + (prev.y - cy) * Math.cos(a);
        const x2 = cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a);
        const y2 = cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      lastPtRef.current = {x, y};
      if (!isMove) bump(1);
      return;
    }

    if (num === 66 && !isMove) {
      const c = ['#2e6fa8', '#52b5a8', '#3c8eb5'][Math.floor(Math.random() * 3)];
      fxRef.current.push({x, y, radius: 6, alpha: 0.9, c});
      defer(() => fxRef.current.push({x, y, radius: 4, alpha: 0.65, c}), 130);
      playSound('pop', mutedRef.current);
      bump(1);
    } else if (num === 67 && !isMove) {
      for (let i = 0; i < 4; i++) {
        const c = PALETTE[i % PALETTE.length];
        defer(() => fxRef.current.push({x, y, radius: 8, alpha: 0.9, c}), i * 95);
      }
      playSound('combo', mutedRef.current);
      bump(1);
    } else if (num === 71 && !isMove) {
      const c = randHex();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const sp = 1.4 + Math.random() * 3.1;
        fxRef.current.push({x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 3.5 + Math.random() * 2, c, life: 1});
      }
      playSound('pop', mutedRef.current);
      bump(1);
    } else if (num === 72 && !isMove) {
      playSound('click', mutedRef.current);
      bump(1);
    } else if (num === 77 && !isMove && fxRef.current.length < 28) {
      fxRef.current.push({x, y, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, r: 12 + Math.random() * 10, c: randHex()});
      playSound('pop', mutedRef.current);
      bump(1);
    } else if (num === 80) {
      const toAdd: any[] = [];
      for (const sh of fxRef.current) {
        if (!sh.burst && sh.r > 12 && Math.hypot(sh.x - x, sh.y - y) < sh.r + 12) {
          sh.burst = true;
          sh.vx = (Math.random() - 0.5) * 4;
          sh.vy = -2 - Math.random() * 2;
          for (let d = 0; d < 10; d++) {
            toAdd.push({
              x: sh.x,
              y: sh.y,
              vx: (Math.random() - 0.5) * 5.2,
              vy: (Math.random() - 0.8) * 4.6,
              r: 6 + Math.random() * 4,
              c: sh.c,
              kind: 'circle',
              burst: true,
            });
          }
          playSound('pop', mutedRef.current);
          bump(1);
        }
      }
      fxRef.current.push(...toAdd);
    }
  };

  const resetVisual = () => {
    clearTimers();
    setErased(Array(16).fill(false));
    setDominoDown(-1);
    setHueBase(Math.floor(Math.random() * 360));
    setOddIdx(Math.floor(Math.random() * 9));
    setFillGrid(Array.from({length: 36}, () => Math.floor(Math.random() * 4)));
    setFillMoves(0);
    setSwatches(makeLightToDark());
    setPickSwatch(null);
    setGlowTime(30);
    setGlowPlaying(false);
    setBeatTime(30);
    setBeatStarted(false);
    setCircleStack([{r: 100, color: '#2d6a54'}]);
    setHarmony(makeHarmonyRound());
    setHarmonyMsg('');
    if (isCanvasGame && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.fillStyle = num === 79 ? '#121824' : '#faf7f2';
        ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      if (num === 80) {
        const kinds = ['circle', 'square', 'diamond', 'triangle'];
        fxRef.current = Array.from({length: 10}, (_, i) => ({
          x: 64 + (i % 5) * 86,
          y: 86 + Math.floor(i / 5) * 116,
          r: 26,
          c: PALETTE[i % PALETTE.length],
          kind: kinds[i % kinds.length],
          burst: false,
        }));
      }
    }
  };

  const header = (
    <div className="w-full flex items-center justify-between text-sm text-ink-muted tabular-nums mb-4">
      <span>
        {num === 78 ? 'Bảng' : num === 64 || num === 75 ? 'Màn' : 'Điểm'}{' '}
        <strong className="text-ink font-mono">{score}</strong>
        {num === 65 && <span className="ml-3">Còn <strong className="text-ink font-mono">{glowTime}s</strong></span>}
        {num === 69 && <span className="ml-3">Còn <strong className="text-ink font-mono">{beatTime}s</strong></span>}
        {num === 78 && <span className="ml-3">Bước <strong className="text-ink font-mono">{fillMoves}</strong></span>}
      </span>
      <button
        type="button"
        onClick={resetVisual}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Làm mới
      </button>
    </div>
  );

  if (isCanvasGame) {
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <div className="relative w-full max-w-[480px]">
          <canvas
            ref={canvasRef}
            width={480}
            height={290}
            className="w-full rounded-2xl border border-hairline cursor-crosshair touch-none block"
            onPointerDown={(e) => {
              drawDownRef.current = true;
              handleCanvasInteract(e.clientX, e.clientY, false);
            }}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              pointerRef.current = {
                x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
                y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
              };
              if (drawDownRef.current) handleCanvasInteract(e.clientX, e.clientY, true);
            }}
            onPointerUp={() => {
              drawDownRef.current = false;
              lastPtRef.current = null;
            }}
            onPointerCancel={() => {
              drawDownRef.current = false;
              lastPtRef.current = null;
            }}
          />
          {num === 65 && glowTime <= 0 && (
            <div className="absolute inset-0 rounded-2xl bg-paper/85 flex flex-col items-center justify-center gap-3 text-center p-4">
              <p className="font-display text-2xl font-bold text-ink">Hết giờ! Bắt được {score} lần.</p>
              <button
                type="button"
                onClick={() => {
                  setScore(0);
                  resetVisual();
                }}
                className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
              >
                Chơi lại 30s
              </button>
            </div>
          )}
        </div>
        <p className="text-xs text-ink-muted text-center mt-2">
          {num === 65
            ? 'Đuổi theo và chạm vào đốm sáng đang lướt trong 30 giây.'
            : num === 66
              ? 'Chạm mặt nước tạo những vòng sóng lan tỏa êm dịu.'
              : num === 67
                ? 'Gõ nhịp tạo chuỗi vòng tròn đồng tâm nở rộng.'
                : num === 71
                  ? 'Chạm bầu trời đêm để bắn những chùm pháo hoa.'
                  : num === 72
                    ? 'Rê chuột hoặc chạm kéo để dẫn đàn hạt sáng bay theo tay.'
                    : num === 76
                      ? 'Vẽ một nét duy nhất tạo kính vạn hoa 8 cánh đối xứng.'
                      : num === 77
                        ? 'Chạm thêm bóng màu — các bóng tự va chạm bật nảy nhau.'
                        : num === 79
                          ? 'Kéo tay vẽ nét neon phát sáng trên nền tối.'
                          : 'Chạm các hình khối để làm chúng vỡ tan thành bụi màu.'}
        </p>
      </div>
    );
  }

  // 61: Color Shift
  if (num === 61) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <button
          type="button"
          onClick={() => {
            const next = randHex();
            setBgHex(next);
            setBgHist((h) => [next, ...h.slice(0, 6)]);
            playSound('click', muted);
            bump(1);
          }}
          style={{backgroundColor: bgHex}}
          className="w-full h-[220px] rounded-2xl border-2 border-ink/20 text-white font-display text-2xl font-bold cursor-pointer transition-colors duration-300"
        >
          {bgHex.toUpperCase()} · Chạm đổi màu
        </button>
        <div className="flex items-center gap-2">
          {bgHist.map((hex, i) => (
            <span key={i} style={{backgroundColor: hex}} className="w-6 h-6 rounded-full border border-ink/20 block" />
          ))}
        </div>
      </div>
    );
  }

  // 62: Color Oddity
  if (num === 62) {
    const diff = Math.max(4, 18 - Math.floor(score * 0.9));
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <div className="grid grid-cols-3 gap-2.5 w-full max-w-[290px]">
          {Array.from({length: 9}, (_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (idx === oddIdx) {
                  playSound('pop', muted);
                  bump(1);
                  setOddIdx(Math.floor(Math.random() * 9));
                  setHueBase(Math.floor(Math.random() * 360));
                } else {
                  playSound('error', muted);
                }
              }}
              style={{
                backgroundColor: `hsl(${hueBase}, 62%, ${idx === oddIdx ? Math.min(76, 48 + diff) : 48}%)`,
              }}
              className="h-22 rounded-xl border border-ink/15 cursor-pointer"
            />
          ))}
        </div>
        <p className="text-xs text-ink-muted mt-3">Tìm ô màu sáng hơn một chút giữa 9 ô vuông.</p>
      </div>
    );
  }

  // 63: Mix It (Interactive finger-swirl mixing bowl + live blend ratio!)
  if (num === 63) {
    const parse = (h: string) => [
      parseInt(h.slice(1, 3), 16),
      parseInt(h.slice(3, 5), 16),
      parseInt(h.slice(5, 7), 16),
    ];
    const [r1, g1, b1] = parse(mixA);
    const [r2, g2, b2] = parse(mixB);
    const t = mixRatio / 100;
    const r = Math.round(r1 * (1 - t) + r2 * t);
    const g = Math.round(g1 * (1 - t) + g2 * t);
    const b = Math.round(b1 * (1 - t) + b2 * t);
    const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
    const updatePad = (clientX: number, clientY: number, el: HTMLDivElement) => {
      const rect = el.getBoundingClientRect();
      const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      setMixRatio(Math.round(px * 100));
      setMixSwirl(Math.round((py - 0.5) * 360));
    };
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setMixA(randHex())} title="Đổi màu A" style={{backgroundColor: mixA}} className="w-14 h-14 rounded-xl border-2 border-ink cursor-pointer" />
          <div
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              mixDragRef.current = {active: true, moved: false};
              updatePad(e.clientX, e.clientY, e.currentTarget);
            }}
            onPointerMove={(e) => {
              if (!mixDragRef.current.active) return;
              mixDragRef.current.moved = true;
              updatePad(e.clientX, e.clientY, e.currentTarget);
            }}
            onPointerUp={() => {
              if (mixDragRef.current.active) {
                mixDragRef.current.active = false;
                playSound('pop', muted);
                bump(1);
              }
            }}
            onPointerCancel={() => {
              mixDragRef.current.active = false;
            }}
            style={{
              background: `conic-gradient(from ${mixSwirl}deg, ${mixA}, ${hex}, ${mixB}, ${hex})`,
            }}
            className="w-40 h-40 rounded-full border-3 border-ink flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing shadow-md relative"
          >
            <div style={{backgroundColor: hex}} className="w-24 h-24 rounded-full border-2 border-ink flex items-center justify-center font-mono text-xs font-bold text-white drop-shadow pointer-events-none">
              {hex}
            </div>
          </div>
          <button type="button" onClick={() => setMixB(randHex())} title="Đổi màu B" style={{backgroundColor: mixB}} className="w-14 h-14 rounded-xl border-2 border-ink cursor-pointer" />
        </div>
        <div className="text-xs text-ink-muted tabular-nums">
          Tỉ lệ pha: {100 - mixRatio}% : {mixRatio}%
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={mixRatio}
          onChange={(e) => {
            setMixRatio(Number(e.target.value));
            bump(1);
          }}
          className="w-full max-w-[300px] accent-accent"
        />
        <p className="text-xs text-ink-muted">Kéo ngón tay xoay tròn trên chén màu để khuấy trộn sắc tố!</p>
      </div>
    );
  }

  // 64: Light to Dark (swap 5 swatches strictly brightest -> darkest!)
  if (num === 64) {
    const swap = (idx: number) => {
      if (pickSwatch === null) {
        setPickSwatch(idx);
        playSound('click', muted);
        return;
      }
      if (pickSwatch === idx) {
        setPickSwatch(null);
        return;
      }
      const next = [...swatches];
      [next[pickSwatch], next[idx]] = [next[idx], next[pickSwatch]];
      setSwatches(next);
      setPickSwatch(null);
      playSound('pop', muted);
      if (next.every((s, i) => i === 0 || s.l <= next[i - 1].l)) {
        playSound('win', muted);
        bump(1);
        window.setTimeout(() => setSwatches(makeLightToDark()), 450);
      }
    };
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-xs text-ink-muted">Chạm 2 ô để đổi chỗ, xếp từ <strong>sáng nhất</strong> sang <strong>tối nhất</strong>.</p>
        <div className="grid grid-cols-5 gap-2.5 w-full max-w-[400px]">
          {swatches.map((sw, idx) => (
            <button
              key={sw.id}
              type="button"
              onClick={() => swap(idx)}
              style={{backgroundColor: sw.color}}
              className={`h-28 rounded-xl border-2 cursor-pointer transition-transform ${
                pickSwatch === idx ? 'border-accent scale-105' : 'border-ink/20'
              }`}
            />
          ))}
        </div>
      </div>
    );
  }

  // 68: Color Eraser (click or finger-swipe across grid to erase!)
  if (num === 68) {
    const eraseTile = (idx: number) => {
      setErased((prev) => {
        if (prev[idx]) return prev;
        const next = prev.map((v, i) => (i === idx ? true : v));
        playSound('pop', muted);
        bump(1);
        if (next.every(Boolean)) {
          playSound('win', muted);
          window.setTimeout(() => setErased(Array(16).fill(false)), 450);
        }
        return next;
      });
    };
    const hitCell = (clientX: number, clientY: number) => {
      const grid = eraserGridRef.current;
      if (!grid) return;
      const rect = grid.getBoundingClientRect();
      const col = Math.floor(((clientX - rect.left) / rect.width) * 4);
      const row = Math.floor(((clientY - rect.top) / rect.height) * 4);
      if (col >= 0 && col < 4 && row >= 0 && row < 4) {
        eraseTile(row * 4 + col);
      }
    };
    return (
      <div
        className="w-full flex flex-col items-center select-none"
        onPointerUp={() => (erasingRef.current = false)}
        onPointerCancel={() => (erasingRef.current = false)}
      >
        {header}
        <div
          ref={eraserGridRef}
          className="grid grid-cols-4 gap-2 w-full max-w-[300px] touch-none select-none p-1"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            erasingRef.current = true;
            hitCell(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (erasingRef.current) hitCell(e.clientX, e.clientY);
          }}
        >
          {erased.map((val, idx) => (
            <div
              key={idx}
              style={{backgroundColor: val ? '#faf8f3' : PALETTE[idx % PALETTE.length]}}
              className="h-16 rounded-xl border border-ink/20 cursor-pointer transition-colors duration-150"
            />
          ))}
        </div>
        <p className="text-xs text-ink-muted mt-3">Chạm hoặc vuốt ngón tay qua các ô để xóa trắng tinh.</p>
      </div>
    );
  }

  // 69: Beat the Color
  if (num === 69) {
    const colorPool = PALETTE.slice(0, 5);
    return (
      <div className="w-full flex flex-col items-center gap-5">
        {header}
        {beatTime <= 0 ? (
          <div className="flex flex-col items-center gap-3 py-8">
            <p className="font-display text-2xl font-bold text-ink">Hết giờ! Đạt {score} điểm.</p>
            <button
              type="button"
              onClick={() => {
                setScore(0);
                resetVisual();
              }}
              className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
            >
              Chơi lại 30s
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              Mục tiêu:
              <span
                style={{backgroundColor: colorPool[beatTarget]}}
                className="w-6 h-6 rounded-full border border-ink inline-block"
              />
            </div>
            <button
              type="button"
              onPointerDown={() => {
                if (!beatStarted) {
                  setBeatStarted(true);
                  setBeatTime(30);
                }
                if (beatTime <= 0) return;
                if (beatNow === beatTarget) {
                  playSound('pop', mutedRef.current);
                  bump(1);
                  setBeatTarget((beatTarget + 1 + Math.floor(Math.random() * 4)) % 5);
                } else {
                  playSound('error', mutedRef.current);
                }
              }}
              style={{backgroundColor: colorPool[beatNow]}}
              className="w-40 h-40 rounded-full border-4 border-ink cursor-pointer transition-colors duration-150 active:scale-95"
            />
            <p className="text-xs text-ink-muted">Chạm thật nhanh khi vòng tròn trùng màu mục tiêu phía trên.</p>
          </>
        )}
      </div>
    );
  }

  // 70: Perfect Circles
  if (num === 70) {
    const lastR = circleStack[circleStack.length - 1]?.r ?? 100;
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <button
          type="button"
          onClick={() => {
            const diff = Math.abs(ringRadius - lastR);
            const pts = diff < 8 ? 3 : diff < 18 ? 1 : 0;
            if (pts > 0) {
              playSound(pts === 3 ? 'win' : 'pop', muted);
              bump(pts);
            } else {
              playSound('error', muted);
            }
            setCircleStack((prev) => [
              ...prev.slice(-6),
              {r: Math.round(ringRadius), color: PALETTE[(prev.length + 1) % PALETTE.length]},
            ]);
          }}
          className="relative w-64 h-64 rounded-2xl border border-hairline bg-surface flex items-center justify-center cursor-pointer"
        >
          <svg viewBox="-130 -130 260 260" className="w-full h-full">
            {circleStack.map((c, idx) => (
              <circle key={idx} cx="0" cy="0" r={c.r} fill="none" stroke={c.color} strokeWidth="5" opacity="0.6" />
            ))}
            <circle cx="0" cy="0" r={ringRadius} fill="none" stroke="#1a1917" strokeWidth="4" strokeDasharray="8 6" />
          </svg>
        </button>
        <p className="text-xs text-ink-muted">Chạm đúng nhịp khi nét đứt trùng khít vòng trong để được +3 điểm.</p>
      </div>
    );
  }

  // 73: Domino Effect
  if (num === 73) {
    const trigger = (dir: 'right' | 'left') => {
      clearTimers();
      setDominoDir(dir);
      setDominoDown(-1);
      bump(1);
      for (let i = 0; i < 8; i++) {
        defer(() => {
          setDominoDown(i);
          playSound('tick', mutedRef.current);
        }, i * 100);
      }
    };
    return (
      <div className="w-full flex flex-col items-center gap-5">
        {header}
        <div className="flex items-end justify-center gap-3 h-[190px] w-full">
          {Array.from({length: 8}, (_, i) => {
            const idxOrder = dominoDir === 'right' ? i : 7 - i;
            const fallen = idxOrder <= dominoDown;
            const deg = dominoDir === 'right' ? 66 : -66;
            return (
              <button
                key={i}
                type="button"
                onClick={() => trigger(i < 4 ? 'right' : 'left')}
                style={{
                  backgroundColor: PALETTE[i % PALETTE.length],
                  transform: fallen ? `rotate(${deg}deg)` : 'rotate(0deg)',
                  transformOrigin: 'bottom center',
                }}
                className="w-7 h-28 rounded-md border-2 border-ink transition-transform duration-300 cursor-pointer"
              />
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => trigger('right')}
            className="px-5 py-2 rounded-xl bg-accent text-white font-semibold cursor-pointer text-sm"
          >
            Đẩy từ trái →
          </button>
          <button
            type="button"
            onClick={() => trigger('left')}
            className="px-5 py-2 rounded-xl border border-hairline bg-surface hover:bg-surface-muted font-semibold cursor-pointer text-sm"
          >
            ← Đẩy từ phải
          </button>
        </div>
      </div>
    );
  }

  // 74: Polygon Spin (finger flick momentum + radial star morphing!)
  if (num === 74) {
    const getAngleAndR = (clientX: number, clientY: number, el: SVGSVGElement) => {
      const r = el.getBoundingClientRect();
      const dx = ((clientX - r.left) / r.width) * 120 - 60;
      const dy = ((clientY - r.top) / r.height) * 120 - 60;
      return {ang: (Math.atan2(dy, dx) * 180) / Math.PI, dist: Math.hypot(dx, dy)};
    };
    const isStarMorph = polyInner < 0.94;
    const totalVerts = isStarMorph ? sides * 2 : sides;
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <svg
          viewBox="-60 -60 120 120"
          className="w-52 h-52 touch-none select-none cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const {ang} = getAngleAndR(e.clientX, e.clientY, e.currentTarget);
            polyDragRef.current = {lastAng: ang, moved: false};
          }}
          onPointerMove={(e) => {
            const drag = polyDragRef.current;
            if (!drag) return;
            const {ang, dist} = getAngleAndR(e.clientX, e.clientY, e.currentTarget);
            let da = ang - drag.lastAng;
            if (da > 180) da -= 360;
            if (da < -180) da += 360;
            if (Math.abs(da) > 0.6) drag.moved = true;
            drag.lastAng = ang;
            setRot((r) => (r + da + 360) % 360);
            polyVelRef.current = Math.max(-24, Math.min(24, da * 1.4));
            const nextInner = Math.max(0.38, Math.min(1.0, dist / 52));
            setPolyInner(nextInner);
          }}
          onPointerUp={() => {
            const drag = polyDragRef.current;
            polyDragRef.current = null;
            if (!drag) return;
            if (!drag.moved) {
              setSides((s) => (s >= 12 ? 3 : s + 1));
              playSound('click', muted);
            } else {
              playSound('pop', muted);
            }
            bump(1);
          }}
          onPointerCancel={() => {
            polyDragRef.current = null;
          }}
        >
          <polygon
            points={Array.from({length: totalVerts}, (_, i) => {
              const a = (i / totalVerts) * Math.PI * 2 - Math.PI / 2 + (rot * Math.PI) / 180;
              const rad = isStarMorph && i % 2 === 1 ? 48 * polyInner : 48;
              return `${Math.cos(a) * rad},${Math.sin(a) * rad}`;
            }).join(' ')}
            fill={PALETTE[sides % PALETTE.length]}
            stroke="#1a1917"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </svg>
        <div className="flex items-center gap-3 w-full max-w-[300px]">
          <span className="text-xs font-mono text-ink-muted w-14">{sides} cạnh</span>
          <input
            type="range"
            min={3}
            max={12}
            value={sides}
            onChange={(e) => {
              setSides(Number(e.target.value));
              bump(1);
            }}
            className="flex-1 accent-accent"
          />
          <button
            type="button"
            onClick={() => setAutoSpin((a) => !a)}
            className="px-2.5 py-1 rounded-lg border border-hairline bg-surface text-xs cursor-pointer"
          >
            {autoSpin ? 'Dừng' : 'Xoay'}
          </button>
        </div>
        <p className="text-xs text-ink-muted">Kéo văng để xoay quán tính hoặc kéo vào tâm để biến đa giác thành ngôi sao!</p>
      </div>
    );
  }

  // 75: Color Harmony
  if (num === 75) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-xs text-ink-muted">Chọn sắc độ <strong>bổ túc (đối diện vòng màu)</strong> hài hòa nhất với ô gốc:</p>
        <div
          style={{backgroundColor: `hsl(${harmony.baseHue}, 68%, 50%)`}}
          className="w-24 h-24 rounded-2xl border-3 border-ink"
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-[380px]">
          {harmony.opts.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (opt.ok) {
                  playSound('win', muted);
                  setHarmonyMsg('Chuẩn màu bổ túc!');
                  bump(1);
                  window.setTimeout(() => {
                    setHarmony(makeHarmonyRound());
                    setHarmonyMsg('');
                  }, 500);
                } else {
                  playSound('error', muted);
                  setHarmonyMsg('Chưa thật hài hòa, thử ô khác nhé.');
                }
              }}
              style={{backgroundColor: `hsl(${opt.hue}, 68%, 50%)`}}
              className="h-20 rounded-xl border-2 border-ink/20 hover:border-ink cursor-pointer"
            />
          ))}
        </div>
        {harmonyMsg && <p className="text-xs text-ink-muted">{harmonyMsg}</p>}
      </div>
    );
  }

  // 78: Fill the Screen (real Flood-It!)
  const floodColors = PALETTE.slice(0, 4);
  return (
    <div className="w-full flex flex-col items-center gap-4">
      {header}
      <div className="grid grid-cols-6 gap-1 w-full max-w-[270px] p-2 rounded-2xl border border-hairline bg-surface">
        {fillGrid.map((val, idx) => (
          <div
            key={idx}
            style={{backgroundColor: floodColors[val]}}
            className="aspect-square rounded-md transition-colors duration-200"
          />
        ))}
      </div>
      <div className="flex items-center gap-3">
        {floodColors.map((hex, cIdx) => (
          <button
            key={hex}
            type="button"
            onClick={() => {
              const next = floodFillGrid(fillGrid, cIdx);
              if (next === fillGrid) return;
              setFillGrid(next);
              setFillMoves((m) => m + 1);
              playSound('pop', muted);
              if (next.every((v) => v === next[0])) {
                playSound('win', muted);
                bump(1);
                window.setTimeout(() => {
                  setFillGrid(Array.from({length: 36}, () => Math.floor(Math.random() * 4)));
                  setFillMoves(0);
                }, 450);
              }
            }}
            style={{backgroundColor: hex}}
            className={`w-11 h-11 rounded-full border-2 cursor-pointer transition-transform active:scale-90 ${
              fillGrid[0] === cIdx ? 'border-ink scale-105' : 'border-ink/20'
            }`}
          />
        ))}
      </div>
      <p className="text-xs text-ink-muted">Chọn màu để loang từ góc trên trái phủ kín cả bảng.</p>
    </div>
  );
}
