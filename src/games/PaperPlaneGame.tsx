import {useCallback, useEffect, useRef, useState} from 'react';
import {playComboNote, playSound} from '../lib/sound';
import {playBubblePop} from '../lib/asmrAudio';
import {
  clampDt,
  computeMedal,
  HitstopController,
  lerpColorHex,
  ParticlePool,
  roundRectPath,
  setupHiDpiCanvas,
  ShakeController,
} from '../lib/gameFx';
import type {MiniGameProps} from '../types';

const CW = 520;
const CH = 308;
const PLANE_X = 112;
const PLANE_R = 10.5;
const PIPE_W = 46;
const PIPE_SPACING = 235;

interface Gate {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
  starTaken: boolean;
}

function makeGate(x: number, score: number): Gate {
  const gapH = Math.max(88, 120 - Math.floor(score / 4) * 3.5);
  const minCenter = 40 + gapH / 2;
  const maxCenter = CH - 40 - gapH / 2;
  const gapY = minCenter + Math.random() * (maxCenter - minCenter);
  return {x, gapY, gapH, passed: false, starTaken: false};
}

function circleHitsRect(cx: number, cy: number, r: number, rx: number, ry: number, rw: number, rh: number): boolean {
  const nearX = Math.max(rx, Math.min(cx, rx + rw));
  const nearY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nearX;
  const dy = cy - nearY;
  return dx * dx + dy * dy <= r * r;
}

export function PaperPlaneGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');

  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const highScoreRef = useRef(highScore ?? 0);
  const startedRef = useRef(false);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;
  highScoreRef.current = highScore ?? 0;

  const fxRef = useRef({
    particles: new ParticlePool(100),
    shake: new ShakeController(6.5, 3.2),
    hitstop: new HitstopController(),
  });

  const stateRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'gameover',
    planeY: CH / 2,
    vy: 0,
    score: 0,
    elapsed: 0,
    cloudOffset: 0,
    hillOffset: 0,
    ribbon: [] as Array<{x: number; y: number}>,
    gates: [makeGate(420, 0), makeGate(420 + PIPE_SPACING, 1), makeGate(420 + PIPE_SPACING * 2, 2)],
  });

  const resetGame = useCallback((startNow: boolean) => {
    const s = stateRef.current;
    fxRef.current.particles.clear();
    fxRef.current.shake.reset();
    fxRef.current.hitstop.reset();
    s.planeY = CH / 2;
    s.vy = startNow ? -215 : 0;
    s.score = 0;
    s.ribbon = [];
    s.gates = [makeGate(390, 0), makeGate(390 + PIPE_SPACING, 1), makeGate(390 + PIPE_SPACING * 2, 2)];
    s.phase = startNow ? 'playing' : 'ready';
    setScore(0);
    setPhase(s.phase);
    if (startNow) {
      if (!startedRef.current) {
        startedRef.current = true;
        onPlayStartRef.current();
      }
      playSound('whoosh', mutedRef.current, 1.15);
    }
  }, []);

  const flap = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'playing') {
      resetGame(true);
      return;
    }
    s.vy = -228;
    fxRef.current.particles.burst(PLANE_X - 10, s.planeY + 4, ['#ffffff', '#dbeafe'], {
      count: 4,
      speed: 75,
      size: 2.8,
      life: 0.25,
      gravity: 40,
    });
    playSound('whoosh', mutedRef.current, 1.25);
  }, [resetGame]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flap]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, CW, CH);
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();

    const endGame = () => {
      const s = stateRef.current;
      const fx = fxRef.current;
      if (s.phase === 'gameover') return;
      s.phase = 'gameover';
      setPhase('gameover');
      fx.shake.add(0.8);
      fx.hitstop.trigger(0.06);
      fx.particles.burst(PLANE_X, s.planeY, ['#faf8f3', '#e04626', '#cbd5e1'], {
        count: 18,
        speed: 190,
        size: 5,
        life: 0.56,
        gravity: 260,
        kind: 'rect',
      });
      playSound('impact', mutedRef.current);
      playSound('error', mutedRef.current);
    };

    const draw = (now: number) => {
      const dt = clampDt((now - last) / 1000, 0.04);
      last = now;
      const s = stateRef.current;
      const fx = fxRef.current;
      s.elapsed += dt;

      fx.shake.update(dt, s.elapsed);
      fx.particles.update(dt);
      const simActive = fx.hitstop.tick(dt);
      const speed = 158 + Math.min(100, s.score * 3);

      s.cloudOffset = (s.cloudOffset + dt * (s.phase === 'playing' ? 40 : 14)) % CW;
      s.hillOffset = (s.hillOffset + dt * (s.phase === 'playing' ? 68 : 22)) % CW;

      if (simActive && s.phase === 'playing') {
        s.vy += 640 * dt;
        s.planeY += s.vy * dt;

        // Scroll wind ribbon contrail
        for (const p of s.ribbon) p.x -= speed * dt;
        s.ribbon.push({x: PLANE_X - 10, y: s.planeY});
        if (s.ribbon.length > 26) s.ribbon.shift();

        if (s.planeY - PLANE_R < 0 || s.planeY + PLANE_R > CH) {
          endGame();
        }

        let maxX = 0;
        for (const g of s.gates) if (g.x > maxX) maxX = g.x;

        for (let i = 0; i < s.gates.length; i++) {
          const g = s.gates[i];
          g.x -= speed * dt;

          const topH = g.gapY - g.gapH / 2;
          const botY = g.gapY + g.gapH / 2;
          const botH = CH - botY;

          if (
            circleHitsRect(PLANE_X, s.planeY, PLANE_R, g.x, 0, PIPE_W, topH) ||
            circleHitsRect(PLANE_X, s.planeY, PLANE_R, g.x, botY, PIPE_W, botH)
          ) {
            endGame();
          }

          if (!g.starTaken && Math.hypot(PLANE_X - (g.x + PIPE_W / 2), s.planeY - g.gapY) < PLANE_R + 15) {
            g.starTaken = true;
            s.score += 1;
            setScore(s.score);
            onScoreRef.current(s.score, 'higher');
            fx.particles.spawnRing(g.x + PIPE_W / 2, g.gapY, '#f4c542', 36, 0.34);
            fx.particles.burst(g.x + PIPE_W / 2, g.gapY, ['#ffe07d', '#fff7d6'], {
              count: 8,
              speed: 130,
              size: 4,
              life: 0.42,
              gravity: 90,
              kind: 'star',
            });
            fx.particles.spawnText(g.x + PIPE_W / 2, g.gapY - 14, '+1', '#b45309', 14, 0.6);
            playBubblePop(mutedRef.current, true);
          }

          if (!g.passed && g.x + PIPE_W < PLANE_X) {
            g.passed = true;
            s.score += 1;
            setScore(s.score);
            onScoreRef.current(s.score, 'higher');
            playComboNote(Math.min(10, s.score % 11), mutedRef.current);
          }

          if (g.x + PIPE_W < -24) {
            s.gates[i] = makeGate(Math.max(CW + 24, maxX + PIPE_SPACING), s.score);
            maxX = s.gates[i].x;
          }
        }
      } else if (s.phase === 'ready') {
        s.planeY = CH / 2 + Math.sin(s.elapsed * 3.1) * 11;
      }

      // Dynamic Day -> Golden Sunset -> Twilight sky
      const cycle = (Math.sin(s.score * 0.08 - Math.PI / 2) + 1) / 2;
      const topCol = lerpColorHex('#b6dbf3', '#e8a274', cycle);
      const botCol = lerpColorHex('#f5efe0', '#fce5c8', cycle);
      const sky = ctx.createLinearGradient(0, 0, 0, CH);
      sky.addColorStop(0, topCol);
      sky.addColorStop(1, botCol);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CW, CH);

      // Sun halo
      ctx.fillStyle = 'rgba(255, 246, 208, 0.65)';
      ctx.beginPath();
      ctx.arc(415, 72 + cycle * 65, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9df';
      ctx.beginPath();
      ctx.arc(415, 72 + cycle * 65, 22, 0, Math.PI * 2);
      ctx.fill();

      // Parallax clouds
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 155 - s.cloudOffset + CW * 2) % (CW + 110)) - 55;
        const cy = 48 + (i % 2) * 68;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.arc(cx + 22, cy - 8, 17, 0, Math.PI * 2);
        ctx.arc(cx + 42, cy, 15, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant parallax hills
      ctx.fillStyle = lerpColorHex('#b5cfb4', '#c5a594', cycle);
      for (let i = -1; i < 4; i++) {
        const hx = i * 220 - (s.hillOffset % 220);
        ctx.beginPath();
        ctx.arc(hx + 110, CH + 26, 130, Math.PI, 0);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(fx.shake.offsetX, fx.shake.offsetY);

      // Styled terracotta-slate sky arches / pillars
      for (const g of s.gates) {
        const topH = Math.max(0, g.gapY - g.gapH / 2);
        const botY = g.gapY + g.gapH / 2;
        const botH = Math.max(0, CH - botY);

        const drawPillar = (y: number, h: number, isTop: boolean) => {
          if (h <= 0) return;
          const grad = ctx.createLinearGradient(g.x, 0, g.x + PIPE_W, 0);
          grad.addColorStop(0, '#3d7c64');
          grad.addColorStop(0.32, '#539c80');
          grad.addColorStop(1, '#224f3e');
          ctx.fillStyle = grad;
          ctx.fillRect(g.x, y, PIPE_W, h);
          ctx.strokeStyle = '#1a1917';
          ctx.lineWidth = 2;
          ctx.strokeRect(g.x, y, PIPE_W, h);

          const capY = isTop ? Math.max(0, h - 14) : y;
          roundRectPath(ctx, g.x - 4, capY, PIPE_W + 8, 14, 4);
          ctx.fillStyle = '#d99b26';
          ctx.fill();
          ctx.stroke();
        };

        drawPillar(0, topH, true);
        drawPillar(botY, botH, false);

        // Spinning origami gold star in the gap
        if (!g.starTaken) {
          const sx = g.x + PIPE_W / 2;
          const sy = g.gapY + Math.sin(s.elapsed * 4 + g.x) * 3;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(s.elapsed * 2.4);
          ctx.fillStyle = '#f4c542';
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const rad = k % 2 === 0 ? 11 : 5;
            const a = (k * Math.PI) / 4;
            if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
            else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Wind ribbon contrail
      if (s.ribbon.length > 2) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.72)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        s.ribbon.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();
        ctx.restore();
      }

      // Origami paper plane
      const angle = Math.max(-0.52, Math.min(0.65, s.vy / 420));
      ctx.save();
      ctx.translate(PLANE_X, s.planeY);
      ctx.rotate(angle);
      // Drop shadow
      ctx.fillStyle = 'rgba(26,25,23,0.14)';
      ctx.beginPath();
      ctx.moveTo(20, 4);
      ctx.lineTo(-14, -7);
      ctx.lineTo(-8, 4);
      ctx.lineTo(-14, 15);
      ctx.closePath();
      ctx.fill();
      // Upper wing
      ctx.fillStyle = '#faf8f3';
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(21, 0);
      ctx.lineTo(-15, -12);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-15, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Fold crease shade
      ctx.fillStyle = '#e04626';
      ctx.beginPath();
      ctx.moveTo(21, 0);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-15, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f0ebe0';
      ctx.beginPath();
      ctx.moveTo(21, 0);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-15, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      fx.particles.draw(ctx);
      ctx.restore();

      if (s.phase === 'playing') {
        ctx.fillStyle = 'rgba(26,25,23,0.88)';
        ctx.font = '700 28px "Bricolage Grotesque", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(s.score), CW / 2, 38);
      }

      if (s.phase !== 'playing') {
        ctx.fillStyle = 'rgba(248, 243, 232, 0.72)';
        ctx.fillRect(0, 0, CW, CH);
        const cardH = s.phase === 'gameover' ? 132 : 108;
        roundRectPath(ctx, (CW - 300) / 2, (CH - cardH) / 2, 300, cardH, 18);
        ctx.fillStyle = '#fffdf8';
        ctx.fill();
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = '#1a1917';
        ctx.textAlign = 'center';
        ctx.font = '700 22px "Bricolage Grotesque", sans-serif';
        ctx.fillText(
          s.phase === 'ready' ? 'Máy Bay Giấy Lượn' : `Ghi được ${s.score} điểm!`,
          CW / 2,
          CH / 2 - (s.phase === 'gameover' ? 22 : 10),
        );
        if (s.phase === 'gameover') {
          const medal = computeMedal(s.score, [6, 15, 28, 45]);
          ctx.fillStyle = '#1a1917';
          ctx.font = '600 13px "Be Vietnam Pro", sans-serif';
          ctx.fillText(`Hạng: ${medal.label} · Kỷ lục: ${Math.max(highScoreRef.current, s.score)}`, CW / 2, CH / 2 + 12);
          ctx.fillStyle = '#5c5850';
          ctx.font = '13px "Be Vietnam Pro", sans-serif';
          ctx.fillText('Chạm khung hoặc nhấn Space để bay lại', CW / 2, CH / 2 + 40);
        } else {
          ctx.fillStyle = '#5c5850';
          ctx.font = '13px "Be Vietnam Pro", sans-serif';
          ctx.fillText('Chạm / Space giữ thăng bằng qua khe', CW / 2, CH / 2 + 20);
        }
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-3 py-2" data-game-state={phase}>
      <div className="w-full flex items-center justify-between px-2 font-mono text-xs text-ink-muted tabular-nums">
        <span>
          Điểm bay: <strong className="text-ink font-bold">{score}</strong>
        </span>
        {highScore !== undefined && <span>Kỷ lục: {highScore}</span>}
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={flap}
        className="w-full aspect-[52/30.8] rounded-2xl border-2 border-ink shadow-sm touch-none select-none cursor-pointer bg-[#c7e3f5]"
      />

      <button
        type="button"
        data-start={phase !== 'playing' ? 'true' : undefined}
        onClick={flap}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer active:scale-95 transition-transform"
      >
        {phase === 'playing' ? 'Vỗ cánh (Space)' : phase === 'gameover' ? 'Bay lại' : 'Bắt đầu bay'}
      </button>
    </div>
  );
}
