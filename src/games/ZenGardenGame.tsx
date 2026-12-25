import {useCallback, useEffect, useRef, useState} from 'react';
import {playSound} from '../lib/sound';
import {playWaterDrop} from '../lib/asmrAudio';
import type {MiniGameProps} from '../types';

const CW = 520;
const CH = 310;

interface Stone {
  x: number;
  y: number;
  r: number;
}

const DEFAULT_STONES: Stone[] = [
  {x: 150, y: 120, r: 22},
  {x: 365, y: 190, r: 28},
];

export function ZenGardenGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'rake' | 'stone'>('rake');
  const [strokes, setStrokes] = useState(0);

  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const modeRef = useRef<'rake' | 'stone'>('rake');
  const startedRef = useRef(false);
  const strokesRef = useRef(0);
  const stonesRef = useRef<Stone[]>(DEFAULT_STONES.map((s) => ({...s})));
  const dragStoneRef = useRef<number>(-1);
  const lastPtRef = useRef<{x: number; y: number} | null>(null);
  const drawingRef = useRef(false);
  const soundTickRef = useRef(0);

  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;
  modeRef.current = mode;

  const paintBaseSand = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#e8dcc2';
    ctx.fillRect(0, 0, CW, CH);
    for (let y = 12; y < CH; y += 16) {
      ctx.strokeStyle = 'rgba(255, 252, 240, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y - 1);
      ctx.lineTo(CW, y - 1);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(130, 105, 68, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y + 1);
      ctx.lineTo(CW, y + 1);
      ctx.stroke();
    }
  }, []);

  const drawStone = useCallback((ctx: CanvasRenderingContext2D, s: Stone) => {
    // Ripples around stone
    for (let k = 1; k <= 2; k++) {
      ctx.strokeStyle = `rgba(120, 96, 60, ${0.28 - k * 0.08})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 3, s.r + k * 10, (s.r + k * 10) * 0.78, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Shadow
    ctx.fillStyle = 'rgba(60, 48, 32, 0.22)';
    ctx.beginPath();
    ctx.ellipse(s.x + 3, s.y + 6, s.r, s.r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pebble body
    const g = ctx.createRadialGradient(s.x - s.r * 0.3, s.y - s.r * 0.3, 4, s.x, s.y, s.r);
    g.addColorStop(0, '#8f9699');
    g.addColorStop(1, '#4f5457');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.r, s.r * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f3233';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }, []);

  const resetGarden = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    stonesRef.current = DEFAULT_STONES.map((s) => ({...s}));
    paintBaseSand(ctx);
    stonesRef.current.forEach((s) => drawStone(ctx, s));
    strokesRef.current = 0;
    setStrokes(0);
    playSound('click', mutedRef.current);
  }, [paintBaseSand, drawStone]);

  // Initialize ONCE on mount — toggling mute never wipes the sand!
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    paintBaseSand(ctx);
    stonesRef.current.forEach((s) => drawStone(ctx, s));
  }, [paintBaseSand, drawStone]);

  const toCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CW,
      y: ((e.clientY - rect.top) / rect.height) * CH,
    };
  };

  const rakeSegment = (from: {x: number; y: number}, to: {x: number; y: number}) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.hypot(dx, dy);
    if (len < 1.5) return;

    const nx = -dy / len;
    const ny = dx / len;

    ctx.lineCap = 'round';
    // 4 parallel zen rake teeth with sand shadow & highlight bevel
    for (const off of [-15, -5, 5, 15]) {
      ctx.strokeStyle = 'rgba(255, 250, 236, 0.42)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(from.x + nx * (off - 1.5), from.y + ny * (off - 1.5));
      ctx.lineTo(to.x + nx * (off - 1.5), to.y + ny * (off - 1.5));
      ctx.stroke();

      ctx.strokeStyle = 'rgba(138, 112, 74, 0.32)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(from.x + nx * off, from.y + ny * off);
      ctx.lineTo(to.x + nx * off, to.y + ny * off);
      ctx.stroke();
    }

    strokesRef.current += 1;
    soundTickRef.current += 1;
    if (soundTickRef.current % 6 === 0) {
      setStrokes(strokesRef.current);
      onScoreRef.current(strokesRef.current, 'higher');
    }
    if (soundTickRef.current % 22 === 0) {
      playWaterDrop(mutedRef.current);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-3 py-2">
      <div className="w-full flex items-center justify-between px-2 font-mono text-xs text-ink-muted tabular-nums">
        <span>Nét cào thiền: <strong className="text-ink font-bold">{strokes}</strong></span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode('rake')}
            className={`px-3 py-1 rounded-md border text-xs font-medium cursor-pointer ${
              mode === 'rake' ? 'bg-accent text-white border-ink' : 'bg-surface border-hairline text-ink'
            }`}
          >
            Cào cát
          </button>
          <button
            type="button"
            onClick={() => setMode('stone')}
            className={`px-3 py-1 rounded-md border text-xs font-medium cursor-pointer ${
              mode === 'stone' ? 'bg-sage text-white border-ink' : 'bg-surface border-hairline text-ink'
            }`}
          >
            Đặt đá
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={CW}
        height={CH}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          if (!startedRef.current) {
            startedRef.current = true;
            onPlayStartRef.current();
          }
          const pt = toCanvas(e);
          if (modeRef.current === 'stone') {
            const hit = stonesRef.current.findIndex((s) => Math.hypot(pt.x - s.x, pt.y - s.y) <= s.r + 6);
            if (hit >= 0) {
              dragStoneRef.current = hit;
            } else {
              const canvas = canvasRef.current;
              const ctx = canvas?.getContext('2d');
              const stone: Stone = {x: pt.x, y: pt.y, r: 16 + Math.random() * 10};
              stonesRef.current.push(stone);
              if (ctx) drawStone(ctx, stone);
              playWaterDrop(mutedRef.current);
            }
            return;
          }
          drawingRef.current = true;
          lastPtRef.current = pt;
        }}
        onPointerMove={(e) => {
          const pt = toCanvas(e);
          if (modeRef.current === 'stone' && dragStoneRef.current >= 0) {
            const canvas = canvasRef.current;
            const ctx = canvas?.getContext('2d');
            stonesRef.current[dragStoneRef.current].x = pt.x;
            stonesRef.current[dragStoneRef.current].y = pt.y;
            if (ctx) {
              paintBaseSand(ctx);
              stonesRef.current.forEach((s) => drawStone(ctx, s));
            }
            return;
          }
          if (!drawingRef.current || !lastPtRef.current) return;
          rakeSegment(lastPtRef.current, pt);
          lastPtRef.current = pt;
        }}
        onPointerUp={() => {
          drawingRef.current = false;
          dragStoneRef.current = -1;
          lastPtRef.current = null;
        }}
        onPointerCancel={() => {
          drawingRef.current = false;
          dragStoneRef.current = -1;
          lastPtRef.current = null;
        }}
        className="w-full aspect-[52/31] rounded-2xl border-2 border-ink touch-none select-none cursor-crosshair shadow-sm bg-[#e8dcc2]"
      />

      <button
        type="button"
        onClick={resetGarden}
        className="px-5 py-2 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-sm font-medium text-ink cursor-pointer"
      >
        Làm phẳng lại cát
      </button>
    </div>
  );
}
