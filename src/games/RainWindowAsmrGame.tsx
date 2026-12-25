import {useEffect, useRef, useState} from 'react';
import {createAmbientController, playWaterDrop} from '../lib/asmrAudio';
import type {AmbientController, AmbientLevels} from '../lib/asmrAudio';
import type {MiniGameProps} from '../types';

const PRESETS: Array<{label: string; levels: AmbientLevels}> = [
  {label: 'Mưa đêm', levels: {rain: 0.72, fire: 0.15, waves: 0, chimes: 0.22, night: 0.2}},
  {label: 'Lửa trại', levels: {rain: 0.18, fire: 0.78, waves: 0.12, chimes: 0, night: 0.25}},
  {label: 'Biển yên', levels: {rain: 0.1, fire: 0, waves: 0.78, chimes: 0.4, night: 0.15}},
  {label: 'Tắt hết', levels: {rain: 0, fire: 0, waves: 0, chimes: 0, night: 0}},
];

const CHANNELS: Array<{key: keyof AmbientLevels; label: string}> = [
  {key: 'rain', label: 'Mưa rơi'},
  {key: 'fire', label: 'Lửa trại'},
  {key: 'waves', label: 'Sóng biển'},
  {key: 'chimes', label: 'Chuông gió'},
  {key: 'night', label: 'Đêm ấm'},
];

interface Drop {
  x: number;
  y: number;
  r: number;
  vy: number;
  drift: number;
  trail: number;
}

interface Bokeh {
  x: number;
  y: number;
  r: number;
  color: string;
  alpha: number;
}

export function RainWindowAsmrGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [levels, setLevels] = useState<AmbientLevels>(PRESETS[0].levels);
  const [minutesRelaxed, setMinutesRelaxed] = useState(0);
  const [secondsActive, setSecondsActive] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ambientRef = useRef<AmbientController | null>(null);
  const dropsRef = useRef<Drop[]>([]);
  const bokehRef = useRef<Bokeh[]>([]);
  const levelsRef = useRef(levels);
  const startedRef = useRef(false);

  levelsRef.current = levels;

  // Create and dispose ambient audio controller
  useEffect(() => {
    const controller = createAmbientController();
    ambientRef.current = controller;
    return () => {
      controller.dispose();
      ambientRef.current = null;
    };
  }, []);

  // Push slider/mute changes to audio graph
  useEffect(() => {
    ambientRef.current?.update(levels, muted);
  }, [levels, muted]);

  // Track relaxation session time
  useEffect(() => {
    const isAnyPlaying =
      !muted &&
      (levels.rain > 0.02 ||
        levels.fire > 0.02 ||
        levels.waves > 0.02 ||
        levels.chimes > 0.02 ||
        levels.night > 0.02);

    if (!isAnyPlaying) return;

    const timer = window.setInterval(() => {
      setSecondsActive((s) => {
        const next = s + 1;
        if (next % 15 === 0) {
          const mins = Math.max(1, Math.round(next / 60));
          setMinutesRelaxed(mins);
          onScore(next, 'higher');
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [levels, muted, onScore]);

  const markStarted = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
  };

  // Rain glass canvas animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const seedScene = (w: number, h: number) => {
      const palette = ['#f5b873', '#ffcf8f', '#89b7d6', '#e07a5f', '#ffe8b8'];
      bokehRef.current = Array.from({length: 14}, () => ({
        x: Math.random() * w,
        y: h * (0.28 + Math.random() * 0.6),
        r: 18 + Math.random() * 34,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 0.14 + Math.random() * 0.18,
      }));
      dropsRef.current = Array.from({length: 34}, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.6 + Math.random() * 3.4,
        vy: 0.25 + Math.random() * 0.9,
        drift: (Math.random() - 0.5) * 0.18,
        trail: 8 + Math.random() * 26,
      }));
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(parent.clientWidth, 280);
      const h = 290;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedScene(w, h);
    };

    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    const render = () => {
      const w = canvas.clientWidth || 540;
      const h = canvas.clientHeight || 290;
      const rainAmt = levelsRef.current.rain;

      // Evening city sky gradient behind wet glass
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#141e2b');
      grad.addColorStop(0.58, '#233245');
      grad.addColorStop(1, '#313a46');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft warm bokeh lights
      for (const b of bokehRef.current) {
        const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r);
        g.addColorStop(0, b.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = b.alpha + (levelsRef.current.fire > 0.2 ? 0.06 : 0);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Warm fireplace glow along bottom sill when fire channel is active
      if (levelsRef.current.fire > 0.05) {
        const glow = ctx.createLinearGradient(0, h - 80, 0, h);
        glow.addColorStop(0, 'rgba(240,130,60,0)');
        glow.addColorStop(1, `rgba(240,130,60,${0.28 * levelsRef.current.fire})`);
        ctx.fillStyle = glow;
        ctx.fillRect(0, h - 80, w, 80);
      }

      // Subtle falling diagonal rain streaks
      const streakCount = Math.floor(14 + rainAmt * 55);
      ctx.strokeStyle = 'rgba(210,232,250,0.18)';
      ctx.lineWidth = 1;
      for (let i = 0; i < streakCount; i++) {
        const sx = ((i * 79 + Date.now() * 0.14) % (w + 40)) - 20;
        const sy = ((i * 113 + Date.now() * (0.45 + rainAmt * 0.5)) % (h + 40)) - 20;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 5, sy + 16);
        ctx.stroke();
      }

      // Sliding glass droplets
      const speedMul = 0.35 + rainAmt * 1.4;
      for (const d of dropsRef.current) {
        d.y += d.vy * speedMul;
        d.x += d.drift;
        if (d.y > h + 16) {
          d.y = -12;
          d.x = Math.random() * w;
        }
        if (d.x < 0) d.x = w;
        if (d.x > w) d.x = 0;

        // Water trail
        ctx.strokeStyle = 'rgba(200,226,245,0.22)';
        ctx.lineWidth = Math.max(1, d.r * 0.65);
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x, d.y - d.trail * (0.5 + rainAmt * 0.5));
        ctx.stroke();

        // Droplet body
        ctx.fillStyle = 'rgba(232,244,255,0.68)';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();

        // Specular dot
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.3, Math.max(0.7, d.r * 0.3), 0, Math.PI * 2);
        ctx.fill();
      }

      // Minimal wooden window frame silhouette
      ctx.strokeStyle = '#191b20';
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, w, h);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  const handleGlassTap = (clientX: number, clientY: number) => {
    markStarted();
    playWaterDrop(muted);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? (canvas.clientWidth || rect.width) / rect.width : 1;
    const scaleY = rect.height > 0 ? (canvas.clientHeight || rect.height) / rect.height : 1;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    // Trigger ambient audio start on user gesture
    ambientRef.current?.update(levels, muted);

    // Spawn 3 fresh sliding drops at tap spot
    for (let i = 0; i < 3; i++) {
      dropsRef.current.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 10,
        r: 2.8 + Math.random() * 2.5,
        vy: 0.9 + Math.random() * 1.1,
        drift: (Math.random() - 0.5) * 0.3,
        trail: 18 + Math.random() * 18,
      });
    }
    if (dropsRef.current.length > 68) {
      dropsRef.current.splice(0, dropsRef.current.length - 68);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="w-full flex flex-col gap-5 select-none">
      {/* Top quiet presets & session timer */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3 text-ink-muted tabular-nums">
          <span>
            Thư giãn <strong className="text-ink font-mono">{formatTimer(secondsActive)}</strong>
          </span>
          {minutesRelaxed > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{minutesRelaxed} phút</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                markStarted();
                setLevels(p.levels);
              }}
              className="px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Rain Window */}
      <div className="w-full rounded-2xl overflow-hidden border border-hairline bg-[#141e2b]">
        <canvas
          ref={canvasRef}
          className="w-full h-[290px] block cursor-pointer touch-none"
          onPointerDown={(e) => handleGlassTap(e.clientX, e.clientY)}
        />
      </div>

      {/* 5-channel ambient sound mixer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {CHANNELS.map((ch) => {
          const val = Math.round(levels[ch.key] * 100);
          return (
            <label
              key={ch.key}
              className="flex flex-col gap-1.5 p-3 rounded-xl border border-hairline bg-surface text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-ink">{ch.label}</span>
                <span className="font-mono text-ink-muted tabular-nums">{val}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={val}
                onChange={(e) => {
                  markStarted();
                  const v = Number(e.target.value) / 100;
                  setLevels((prev) => ({...prev, [ch.key]: v}));
                }}
                className="w-full accent-[#2d6a54] cursor-pointer"
              />
            </label>
          );
        })}
      </div>

      <p className="text-xs text-ink-muted text-center">
        Chạm lên khung kính mưa để tạo giọt nước chảy kèm tiếng rơi nhẹ. Kéo các thanh trượt để pha âm thanh theo sở thích.
      </p>
    </div>
  );
}
