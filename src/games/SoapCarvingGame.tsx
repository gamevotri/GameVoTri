import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSoapSlice} from '../lib/asmrAudio';
import type {MiniGameProps} from '../types';

interface SoapTheme {
  id: string;
  label: string;
  top: string;
  side: string;
  edge: string;
  accent: string;
}

const THEMES: SoapTheme[] = [
  {
    id: 'lavender',
    label: 'Oải hương',
    top: '#c7b8e6',
    side: '#a392c7',
    edge: '#e4dcf4',
    accent: '#8271aa',
  },
  {
    id: 'mint',
    label: 'Bạc hà',
    top: '#9cd6c2',
    side: '#74b39d',
    edge: '#cfece2',
    accent: '#4d8c77',
  },
  {
    id: 'honey',
    label: 'Mật ong',
    top: '#f2cf7e',
    side: '#d9ac4c',
    edge: '#fae8bc',
    accent: '#b88a28',
  },
  {
    id: 'peach',
    label: 'Đào sữa',
    top: '#f4b5a6',
    side: '#d98f7e',
    edge: '#fad9d1',
    accent: '#b86858',
  },
];

interface Cube {
  row: number;
  col: number;
  sliced: boolean;
}

interface FallingCube {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  color: string;
  sideColor: string;
  alpha: number;
}

const COLS = 8;
const ROWS = 5;

function makeCubes(): Cube[] {
  const arr: Cube[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      arr.push({row: r, col: c, sliced: false});
    }
  }
  return arr;
}

export function SoapCarvingGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [themeIdx, setThemeIdx] = useState(0);
  const [barsDone, setBarsDone] = useState(0);
  const [cubesSliced, setCubesSliced] = useState(0);
  const [remaining, setRemaining] = useState(ROWS * COLS);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cubesRef = useRef<Cube[]>(makeCubes());
  const fallingRef = useRef<FallingCube[]>([]);
  const bladeRef = useRef<{x: number; y: number; active: boolean}>({x: 0, y: 0, active: false});
  const themeRef = useRef<SoapTheme>(THEMES[0]);
  const mutedRef = useRef(muted);
  const startedRef = useRef(false);
  const rafRef = useRef(0);

  themeRef.current = THEMES[themeIdx];
  mutedRef.current = muted;

  const resetBar = useCallback((nextThemeIdx?: number) => {
    if (nextThemeIdx !== undefined) setThemeIdx(nextThemeIdx);
    cubesRef.current = makeCubes();
    fallingRef.current = [];
    setRemaining(ROWS * COLS);
  }, []);

  const getBoardMetrics = (w: number, h: number) => {
    const cubeSize = Math.min((w - 84) / COLS, (h - 96) / ROWS, 48);
    const boardW = cubeSize * COLS;
    const boardH = cubeSize * ROWS;
    const startX = (w - boardW) / 2;
    const startY = (h - boardH) / 2 - 12;
    return {cubeSize, boardW, boardH, startX, startY};
  };

  const trySliceAt = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const lw = canvas.clientWidth || rect.width;
      const lh = canvas.clientHeight || rect.height;
      const x = (clientX - rect.left) * (rect.width > 0 ? lw / rect.width : 1);
      const y = (clientY - rect.top) * (rect.height > 0 ? lh / rect.height : 1);
      bladeRef.current = {x, y, active: true};

      const {cubeSize, startX, startY} = getBoardMetrics(lw, lh);
      const col = Math.floor((x - startX) / cubeSize);
      const row = Math.floor((y - startY) / cubeSize);

      if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;
      const idx = row * COLS + col;
      const cube = cubesRef.current[idx];
      if (!cube || cube.sliced) return;

      if (!startedRef.current) {
        startedRef.current = true;
        onPlayStart();
      }

      cube.sliced = true;
      playSoapSlice(mutedRef.current);

      const t = themeRef.current;
      fallingRef.current.push({
        x: startX + col * cubeSize + cubeSize / 2,
        y: startY + row * cubeSize + cubeSize / 2,
        vx: (Math.random() - 0.5) * 3.2 + (col < COLS / 2 ? -1.1 : 1.1),
        vy: -2.2 - Math.random() * 1.6,
        rot: (Math.random() - 0.5) * 0.2,
        vrot: (Math.random() - 0.5) * 0.14,
        size: cubeSize - 3,
        color: t.top,
        sideColor: t.side,
        alpha: 1,
      });

      const left = cubesRef.current.filter((c) => !c.sliced).length;
      setRemaining(left);
      setCubesSliced((prev) => {
        const next = prev + 1;
        onScore(next, 'higher');
        return next;
      });

      if (left === 0) {
        setBarsDone((b) => b + 1);
        window.setTimeout(() => {
          setThemeIdx((ti) => (ti + 1) % THEMES.length);
          cubesRef.current = makeCubes();
          setRemaining(ROWS * COLS);
        }, 620);
      }
    },
    [onPlayStart, onScore],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(parent.clientWidth, 280);
      const h = 340;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const w = canvas.clientWidth || 520;
      const h = canvas.clientHeight || 340;
      const t = themeRef.current;
      const {cubeSize, boardW, boardH, startX, startY} = getBoardMetrics(w, h);

      // Soft warm wooden desk background
      ctx.fillStyle = '#efe7da';
      ctx.fillRect(0, 0, w, h);

      // Wooden cutting board
      const pad = 18;
      ctx.fillStyle = '#b9936a';
      ctx.beginPath();
      ctx.roundRect(startX - pad, startY - pad + 8, boardW + pad * 2, boardH + pad * 2, 16);
      ctx.fill();

      ctx.fillStyle = '#d4b38c';
      ctx.beginPath();
      ctx.roundRect(startX - pad, startY - pad, boardW + pad * 2, boardH + pad * 2, 16);
      ctx.fill();

      // Subtle wood grain lines
      ctx.strokeStyle = 'rgba(130,90,48,0.14)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const gy = startY - pad + 18 + i * ((boardH + pad * 2 - 30) / 5);
        ctx.beginPath();
        ctx.moveTo(startX - pad + 10, gy);
        ctx.lineTo(startX + boardW + pad - 10, gy + (i % 2 === 0 ? 3 : -3));
        ctx.stroke();
      }

      // Base translucent soap bed beneath remaining cubes
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.roundRect(startX - 2, startY - 2, boardW + 4, boardH + 4, 6);
      ctx.fill();

      // Draw unsliced soap cubes with 3D bevel extrusion
      for (const cube of cubesRef.current) {
        if (cube.sliced) continue;
        const cx = startX + cube.col * cubeSize;
        const cy = startY + cube.row * cubeSize;
        const s = cubeSize - 2;

        // Side depth
        ctx.fillStyle = t.side;
        ctx.beginPath();
        ctx.roundRect(cx + 1, cy + 7, s, s, 5);
        ctx.fill();

        // Top face
        ctx.fillStyle = t.top;
        ctx.beginPath();
        ctx.roundRect(cx + 1, cy + 1, s, s, 5);
        ctx.fill();

        // Crisp bevel highlight
        ctx.strokeStyle = t.edge;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + 5, cy + 3);
        ctx.lineTo(cx + s - 4, cy + 3);
        ctx.stroke();

        // Subtle score line border
        ctx.strokeStyle = t.accent;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1;
        ctx.strokeRect(cx + 1.5, cy + 1.5, s - 1, s - 1);
        ctx.globalAlpha = 1;
      }

      // Animate falling sliced cubes
      const nextFalling: FallingCube[] = [];
      for (const fc of fallingRef.current) {
        fc.x += fc.vx;
        fc.y += fc.vy;
        fc.vy += 0.34;
        fc.rot += fc.vrot;
        if (fc.y > h - 24) {
          fc.alpha -= 0.04;
        }
        if (fc.alpha > 0.02 && fc.y < h + 60) {
          nextFalling.push(fc);
          ctx.save();
          ctx.globalAlpha = fc.alpha;
          ctx.translate(fc.x, fc.y);
          ctx.rotate(fc.rot);
          ctx.fillStyle = fc.sideColor;
          ctx.beginPath();
          ctx.roundRect(-fc.size / 2, -fc.size / 2 + 5, fc.size, fc.size, 5);
          ctx.fill();
          ctx.fillStyle = fc.color;
          ctx.beginPath();
          ctx.roundRect(-fc.size / 2, -fc.size / 2, fc.size, fc.size, 5);
          ctx.fill();
          ctx.restore();
        }
      }
      fallingRef.current = nextFalling;

      // Draw wooden-handled carving knife near cursor when dragging
      if (bladeRef.current.active) {
        const bx = bladeRef.current.x;
        const by = bladeRef.current.y;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-0.55);
        // Steel blade
        ctx.fillStyle = '#e5e9ed';
        ctx.strokeStyle = '#6c7680';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(42, -9);
        ctx.lineTo(42, 6);
        ctx.lineTo(6, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Wooden handle
        ctx.fillStyle = '#7a5130';
        ctx.beginPath();
        ctx.roundRect(40, -10, 44, 15, 5);
        ctx.fill();
        ctx.restore();
      }

      rafRef.current = window.requestAnimationFrame(draw);
    };

    rafRef.current = window.requestAnimationFrame(draw);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div className="w-full flex flex-col items-center gap-4 select-none">
      {/* Stats & themes */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3 text-ink-muted tabular-nums">
          <span>
            Đã cắt <strong className="text-ink font-mono">{cubesSliced}</strong> viên
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Còn <strong className="text-ink font-mono">{remaining}</strong>/{ROWS * COLS}
          </span>
          {barsDone > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Bánh <strong className="text-ink font-mono">{barsDone}</strong>
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {THEMES.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => resetBar(idx)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors cursor-pointer ${
                themeIdx === idx
                  ? 'bg-surface border-ink text-ink font-semibold'
                  : 'bg-surface border-hairline text-ink-muted hover:text-ink'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-ink/20"
                style={{backgroundColor: t.top}}
              />
              {t.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => resetBar()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Bánh mới
          </button>
        </div>
      </div>

      {/* Interactive carving board canvas */}
      <div className="w-full rounded-2xl overflow-hidden border border-hairline bg-[#efe7da]">
        <canvas
          ref={canvasRef}
          className="w-full h-[340px] block touch-none cursor-crosshair"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            trySliceAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (bladeRef.current.active || e.buttons > 0) {
              trySliceAt(e.clientX, e.clientY);
            }
          }}
          onPointerUp={() => {
            bladeRef.current.active = false;
          }}
          onPointerLeave={() => {
            bladeRef.current.active = false;
          }}
        />
      </div>

      <p className="text-xs text-ink-muted text-center">
        Giữ chuột hoặc ngón tay kéo ngang qua bánh xà phòng để gọt từng viên nhỏ rớt xuống với tiếng giòn rụm.
      </p>
    </div>
  );
}
