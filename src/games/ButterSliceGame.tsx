import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playButterSlice} from '../lib/asmrAudio';
import type {MiniGameProps} from '../types';

interface ButterPat {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  warm: boolean;
}

const TOTAL_SLICES = 12;

export function ButterSliceGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [warmMode, setWarmMode] = useState(false);
  const [slicesLeft, setSlicesLeft] = useState(TOTAL_SLICES);
  const [totalCut, setTotalCut] = useState(0);
  const [sticksDone, setSticksDone] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const warmRef = useRef(false);
  const slicesLeftRef = useRef(TOTAL_SLICES);
  const patsRef = useRef<ButterPat[]>([]);
  const knifeRef = useRef<{x: number; y: number; down: boolean; lastSliceX: number}>({
    x: 0,
    y: 0,
    down: false,
    lastSliceX: -999,
  });
  const mutedRef = useRef(muted);
  const startedRef = useRef(false);

  warmRef.current = warmMode;
  mutedRef.current = muted;
  slicesLeftRef.current = slicesLeft;

  const resetStick = useCallback(() => {
    slicesLeftRef.current = TOTAL_SLICES;
    setSlicesLeft(TOTAL_SLICES);
    patsRef.current = [];
  }, []);

  const performSlice = useCallback(
    (x: number, y: number, w: number, h: number) => {
      if (slicesLeftRef.current <= 0) return;

      const stickX = w * 0.16;
      const stickW = w * 0.68;
      const sliceW = stickW / TOTAL_SLICES;
      const currentRight = stickX + slicesLeftRef.current * sliceW;

      // Trigger cut when dragging over the right active edge of the butter stick
      if (y < h * 0.16 || y > h * 0.78) return;
      if (x < currentRight - sliceW * 1.4 || x > currentRight + 28) return;
      if (Math.abs(x - knifeRef.current.lastSliceX) < 12 && knifeRef.current.down) return;

      if (!startedRef.current) {
        startedRef.current = true;
        onPlayStart();
      }

      knifeRef.current.lastSliceX = x;
      playButterSlice(mutedRef.current, warmRef.current);

      const nextLeft = slicesLeftRef.current - 1;
      slicesLeftRef.current = nextLeft;
      setSlicesLeft(nextLeft);

      patsRef.current.push({
        x: currentRight - sliceW / 2,
        y: h * 0.45,
        vx: 2.2 + Math.random() * 2.1,
        vy: -2.4 - Math.random() * 1.2,
        rot: 0.08,
        vrot: 0.05 + Math.random() * 0.06,
        w: sliceW + 2,
        h: warmRef.current ? 46 : 58,
        warm: warmRef.current,
      });

      setTotalCut((prev) => {
        const next = prev + 1;
        onScore(next, 'higher');
        return next;
      });

      if (nextLeft === 0) {
        setSticksDone((s) => s + 1);
        window.setTimeout(() => {
          slicesLeftRef.current = TOTAL_SLICES;
          setSlicesLeft(TOTAL_SLICES);
          patsRef.current = [];
        }, 700);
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
      const h = 320;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    const draw = () => {
      const w = canvas.clientWidth || 520;
      const h = canvas.clientHeight || 320;
      const warm = warmRef.current;
      const leftCount = slicesLeftRef.current;

      // Soft warm breakfast table backdrop
      ctx.fillStyle = warm ? '#f7ecdc' : '#eef1f0';
      ctx.fillRect(0, 0, w, h);

      // Ceramic dish plate
      ctx.fillStyle = 'rgba(130,115,96,0.16)';
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.67, w * 0.44, 58, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#faf8f4';
      ctx.strokeStyle = '#d4cdc0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.65, w * 0.44, 54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Butter wrapper paper hint beneath stick
      const stickX = w * 0.16;
      const stickW = w * 0.68;
      const sliceW = stickW / TOTAL_SLICES;
      const remainW = leftCount * sliceW;

      ctx.fillStyle = '#efe6d0';
      ctx.strokeStyle = '#d8cbb0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(stickX - 10, h * 0.56, stickW + 20, 44, 6);
      ctx.fill();
      ctx.stroke();

      // Remaining butter stick
      if (leftCount > 0) {
        const sy = h * 0.34;
        const sh = 76;

        // Melted butter puddle in warm mode
        if (warm) {
          ctx.fillStyle = 'rgba(247,214,98,0.6)';
          ctx.beginPath();
          ctx.ellipse(stickX + remainW / 2, sy + sh + 6, remainW * 0.56, 12, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Front block face
        ctx.fillStyle = warm ? '#f7d863' : '#fae48c';
        ctx.beginPath();
        ctx.roundRect(stickX, sy, remainW, sh, 8);
        ctx.fill();

        // Top glossy highlight bevel
        ctx.fillStyle = warm ? '#fff0ad' : '#fff5c7';
        ctx.beginPath();
        ctx.roundRect(stickX, sy, remainW, 24, [8, 8, 2, 2]);
        ctx.fill();

        // Bottom warm shade
        ctx.fillStyle = warm ? '#e3b83b' : '#e6c858';
        ctx.beginPath();
        ctx.roundRect(stickX, sy + sh - 16, remainW, 16, [2, 2, 8, 8]);
        ctx.fill();

        // Outline
        ctx.strokeStyle = '#c9a336';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(stickX, sy, remainW, sh, 8);
        ctx.stroke();

        // Score guide ticks
        ctx.strokeStyle = 'rgba(180,140,35,0.38)';
        ctx.lineWidth = 1.5;
        for (let i = 1; i < leftCount; i++) {
          const lx = stickX + i * sliceW;
          ctx.beginPath();
          ctx.moveTo(lx, sy + 2);
          ctx.lineTo(lx, sy + 18);
          ctx.stroke();
        }

        // Highlight cut target line on the right edge
        const cutX = stickX + remainW - sliceW;
        ctx.strokeStyle = '#e04626';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cutX, sy - 16);
        ctx.lineTo(cutX, sy + sh + 12);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Sliced tumbling butter pats
      const floorY = h * 0.72;
      for (const p of patsRef.current) {
        if (p.y < floorY) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.28;
          p.rot += p.vrot;
        } else {
          p.y = floorY;
          p.vx *= 0.85;
          p.vrot = 0;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.warm ? '#f7d863' : '#fae48c';
        ctx.strokeStyle = '#c9a336';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff5c7';
        ctx.fillRect(-p.w / 2 + 2, -p.h / 2 + 2, p.w - 4, 10);
        ctx.restore();
      }

      // Warm butter knife at cursor
      if (knifeRef.current.down) {
        ctx.save();
        ctx.translate(knifeRef.current.x, knifeRef.current.y);
        ctx.rotate(0.25);
        ctx.fillStyle = '#e8edf2';
        ctx.strokeStyle = '#6c7680';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(-6, -12, 12, 68, [4, 4, 8, 8]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#9c6c42';
        ctx.beginPath();
        ctx.roundRect(-8, -56, 16, 46, 6);
        ctx.fill();
        ctx.restore();
      }

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="w-full flex flex-col items-center gap-4 select-none">
      <div className="w-full flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3 text-ink-muted tabular-nums">
          <span>
            Đã cắt <strong className="text-ink font-mono">{totalCut}</strong> lát
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Còn <strong className="text-ink font-mono">{slicesLeft}</strong>/{TOTAL_SLICES}
          </span>
          {sticksDone > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Thanh <strong className="text-ink font-mono">{sticksDone}</strong>
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
            <button
              type="button"
              onClick={() => setWarmMode(false)}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                !warmMode ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Bơ lạnh
            </button>
            <button
              type="button"
              onClick={() => setWarmMode(true)}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                warmMode ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Tan chảy
            </button>
          </div>
          <button
            type="button"
            onClick={resetStick}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Thanh mới
          </button>
        </div>
      </div>

      <div className="w-full rounded-2xl overflow-hidden border border-hairline bg-[#eef1f0]">
        <canvas
          ref={canvasRef}
          className="w-full h-[320px] block touch-none cursor-crosshair"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const rect = e.currentTarget.getBoundingClientRect();
            const lw = e.currentTarget.clientWidth || rect.width;
            const lh = e.currentTarget.clientHeight || rect.height;
            const x = (e.clientX - rect.left) * (rect.width > 0 ? lw / rect.width : 1);
            const y = (e.clientY - rect.top) * (rect.height > 0 ? lh / rect.height : 1);
            knifeRef.current = {x, y, down: true, lastSliceX: -999};
            performSlice(x, y, lw, lh);
          }}
          onPointerMove={(e) => {
            if (!knifeRef.current.down) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const lw = e.currentTarget.clientWidth || rect.width;
            const lh = e.currentTarget.clientHeight || rect.height;
            const x = (e.clientX - rect.left) * (rect.width > 0 ? lw / rect.width : 1);
            const y = (e.clientY - rect.top) * (rect.height > 0 ? lh / rect.height : 1);
            knifeRef.current.x = x;
            knifeRef.current.y = y;
            performSlice(x, y, lw, lh);
          }}
          onPointerUp={() => {
            knifeRef.current.down = false;
          }}
          onPointerLeave={() => {
            knifeRef.current.down = false;
          }}
        />
      </div>

      <p className="text-xs text-ink-muted text-center">
        Chạm hoặc kéo dao dọc theo vạch đứt màu đỏ để thái từng lát bơ mịn màng rơi xuống đĩa sứ.
      </p>
    </div>
  );
}
