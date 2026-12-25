import {useCallback, useEffect, useRef, useState} from 'react';
import {playComboNote, playSound} from '../lib/sound';
import {playBubblePop, playWoodblock} from '../lib/asmrAudio';
import {
  clampDt,
  damp,
  HitstopController,
  ParticlePool,
  roundRectPath,
  setupHiDpiCanvas,
  ShakeController,
} from '../lib/gameFx';
import type {MiniGameProps} from '../types';

const COLORS = ['#e04626', '#2d6a54', '#d99b26', '#4f8cb5'];
const CW = 380;
const CH = 460;
const CX = CW / 2;
const RING_RADIUS = 68;
const RING_THICKNESS = 14;
const BALL_R = 11;
const RING_SPACING = 265;

interface Ring {
  id: number;
  y: number;
  angle: number;
  speed: number;
  kind: 'single' | 'double' | 'offset';
  innerAngle: number;
  passed: boolean;
  switcherY: number;
  switcherTaken: boolean;
}

function segmentIndexAtAngle(ringAngle: number, worldAngle: number): number {
  const twoPi = Math.PI * 2;
  let rel = (worldAngle - ringAngle) % twoPi;
  if (rel < 0) rel += twoPi;
  return Math.floor(rel / (Math.PI / 2)) % 4;
}

export function ColorSwitchGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');

  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const startedRef = useRef(false);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;

  const fxRef = useRef({
    particles: new ParticlePool(120),
    shake: new ShakeController(7, 3.0),
    hitstop: new HitstopController(),
  });

  const nextRingId = useRef(1);
  const makeRing = useCallback((y: number, difficulty: number): Ring => {
    const id = nextRingId.current++;
    const dir = id % 2 === 0 ? 1 : -1;
    const speed = dir * (1.22 + Math.min(1.55, difficulty * 0.09));
    const kind: Ring['kind'] =
      difficulty >= 8 && id % 3 === 0 ? 'double' : difficulty >= 4 && id % 2 === 0 ? 'offset' : 'single';
    return {
      id,
      y,
      angle: Math.random() * Math.PI * 2,
      innerAngle: Math.random() * Math.PI * 2,
      speed,
      kind,
      passed: false,
      switcherY: y - RING_RADIUS - 62,
      switcherTaken: false,
    };
  }, []);

  const stateRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'gameover',
    ballY: 365,
    ballVy: 0,
    ballVisible: true,
    colorIdx: 0,
    camY: 0,
    score: 0,
    elapsed: 0,
    trail: [] as Array<{y: number; color: number}>,
    rings: [] as Ring[],
  });

  const resetGame = useCallback(
    (startNow: boolean) => {
      const s = stateRef.current;
      fxRef.current.particles.clear();
      fxRef.current.shake.reset();
      fxRef.current.hitstop.reset();
      nextRingId.current = 1;
      s.ballY = 365;
      s.ballVy = startNow ? -325 : 0;
      s.ballVisible = true;
      s.colorIdx = Math.floor(Math.random() * COLORS.length);
      s.camY = 0;
      s.score = 0;
      s.trail = [];
      s.rings = [makeRing(210, 0), makeRing(210 - RING_SPACING, 1), makeRing(210 - RING_SPACING * 2, 2)];
      s.phase = startNow ? 'playing' : 'ready';
      setScore(0);
      setPhase(s.phase);
      if (startNow) {
        if (!startedRef.current) {
          startedRef.current = true;
          onPlayStartRef.current();
        }
        playSound('jump', mutedRef.current, 1.1);
      }
    },
    [makeRing],
  );

  useEffect(() => {
    resetGame(false);
  }, [resetGame]);

  const jump = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'playing') {
      resetGame(true);
      return;
    }
    s.ballVy = -335;
    fxRef.current.particles.burst(CX, s.ballY + BALL_R, [COLORS[s.colorIdx], '#ffffff'], {
      count: 4,
      speed: 70,
      size: 2.8,
      life: 0.25,
      gravity: 160,
    });
    playSound('jump', mutedRef.current, 1.08);
  }, [resetGame]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [jump]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, CW, CH);
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();

    const fail = () => {
      const s = stateRef.current;
      const fx = fxRef.current;
      if (s.phase === 'gameover') return;
      s.phase = 'gameover';
      s.ballVisible = false;
      setPhase('gameover');
      fx.shake.add(0.85);
      fx.hitstop.trigger(0.06);
      fx.particles.spawnRing(CX, s.ballY, COLORS[s.colorIdx], 72, 0.45);
      fx.particles.burst(CX, s.ballY, COLORS, {
        count: 26,
        speed: 250,
        size: 5,
        life: 0.72,
        gravity: 340,
        kind: 'dot',
      });
      playSound('shatter', mutedRef.current);
      playWoodblock(mutedRef.current, 0.7);
    };

    const drawRingArc = (y: number, radius: number, thickness: number, angle: number) => {
      ctx.save();
      ctx.translate(CX, y);
      ctx.rotate(angle);
      ctx.lineWidth = thickness;
      ctx.lineCap = 'butt';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, radius, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
        ctx.strokeStyle = COLORS[i];
        ctx.stroke();
      }
      ctx.restore();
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

      if (simActive && s.phase === 'playing') {
        s.ballVy += 880 * dt;
        s.ballY += s.ballVy * dt;

        s.trail.push({y: s.ballY, color: s.colorIdx});
        if (s.trail.length > 10) s.trail.shift();

        const desiredCam = s.ballY - 270;
        if (desiredCam < s.camY) s.camY = damp(s.camY, desiredCam, 12, dt);

        if (s.ballY - s.camY > CH + 26) {
          fail();
        }
      }

      for (const ring of s.rings) {
        if (simActive) {
          ring.angle += ring.speed * dt;
          ring.innerAngle -= ring.speed * 1.15 * dt;
        }
        if (s.phase !== 'playing') continue;

        if (!ring.passed && s.ballY <= ring.y) {
          ring.passed = true;
          s.score += 1;
          setScore(s.score);
          onScoreRef.current(s.score, 'higher');
          fx.particles.spawnRing(CX, ring.y, '#fde68a', 46, 0.36);
          fx.particles.burst(CX, ring.y, ['#fde68a', '#ffffff', COLORS[s.colorIdx]], {
            count: 10,
            speed: 155,
            size: 4.5,
            life: 0.45,
            gravity: 160,
            kind: 'star',
          });
          playBubblePop(mutedRef.current, true);
          playComboNote(Math.min(10, s.score % 11), mutedRef.current);
        }

        if (!ring.switcherTaken && Math.abs(s.ballY - ring.switcherY) < BALL_R + 14) {
          ring.switcherTaken = true;
          s.colorIdx = (s.colorIdx + 1 + Math.floor(Math.random() * 3)) % COLORS.length;
          fx.particles.spawnRing(CX, ring.switcherY, COLORS[s.colorIdx], 38, 0.3);
          playSound('sparkle', mutedRef.current);
        }

        // Outer ring collision
        const checkArc = (radius: number, thick: number, angle: number) => {
          const distFromCenter = Math.abs(s.ballY - ring.y);
          const outer = radius + thick / 2 + BALL_R - 2;
          const inner = radius - thick / 2 - BALL_R + 2;
          if (distFromCenter >= inner && distFromCenter <= outer) {
            const hitAngle = s.ballY >= ring.y ? Math.PI / 2 : (Math.PI * 3) / 2;
            const seg = segmentIndexAtAngle(angle, hitAngle);
            if (seg !== s.colorIdx) fail();
          }
        };

        checkArc(RING_RADIUS, RING_THICKNESS, ring.angle);
        if (ring.kind === 'double') {
          checkArc(RING_RADIUS - 22, 10, ring.innerAngle);
        } else if (ring.kind === 'offset') {
          const distTop = Math.abs(s.ballY - (ring.y - RING_RADIUS - 18));
          if (distTop < 8) {
            // decorative pulse ring — safe
          }
        }
      }

      let minRingY = Infinity;
      for (const r of s.rings) if (r.y < minRingY) minRingY = r.y;
      for (let i = 0; i < s.rings.length; i++) {
        if (s.rings[i].y - s.camY > CH + RING_RADIUS + 90) {
          s.rings[i] = makeRing(minRingY - RING_SPACING, s.score + 2);
          minRingY = s.rings[i].y;
        }
      }

      // Rich deep slate background
      const bg = ctx.createLinearGradient(0, 0, 0, CH);
      bg.addColorStop(0, '#14171f');
      bg.addColorStop(1, '#202634');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CW, CH);

      ctx.save();
      ctx.translate(fx.shake.offsetX, -s.camY + fx.shake.offsetY);

      for (const ring of s.rings) {
        const screenY = ring.y - s.camY;
        if (screenY < -160 || screenY > CH + 160) continue;

        drawRingArc(ring.y, RING_RADIUS, RING_THICKNESS, ring.angle);
        if (ring.kind === 'double') {
          drawRingArc(ring.y, RING_RADIUS - 22, 10, ring.innerAngle);
        }

        if (!ring.passed) {
          ctx.save();
          ctx.translate(CX, ring.y);
          ctx.rotate(s.elapsed * 2.2);
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const rad = k % 2 === 0 ? 10 : 4.5;
            const a = (k * Math.PI) / 4;
            if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
            else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        if (!ring.switcherTaken) {
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(CX, ring.switcherY);
            ctx.arc(CX, ring.switcherY, 12, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
            ctx.closePath();
            ctx.fillStyle = COLORS[i];
            ctx.fill();
          }
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(CX, ring.switcherY, 12, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Ball trail
      for (let i = 0; i < s.trail.length; i++) {
        const t = (i + 1) / s.trail.length;
        ctx.fillStyle = COLORS[s.trail[i].color];
        ctx.globalAlpha = t * 0.3;
        ctx.beginPath();
        ctx.arc(CX, s.trail[i].y, BALL_R * (0.45 + t * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (s.ballVisible) {
        ctx.fillStyle = COLORS[s.colorIdx];
        ctx.beginPath();
        ctx.arc(CX, s.ballY, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath();
        ctx.arc(CX - 3, s.ballY - 3, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }

      fx.particles.draw(ctx);
      ctx.restore();

      if (s.phase === 'playing') {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = '700 30px "Bricolage Grotesque", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(s.score), CX, 42);
      }

      if (s.phase !== 'playing') {
        ctx.fillStyle = 'rgba(20, 23, 31, 0.72)';
        ctx.fillRect(0, 0, CW, CH);
        roundRectPath(ctx, (CW - 280) / 2, (CH - 118) / 2, 280, 118, 18);
        ctx.fillStyle = '#1f2636';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.font = '700 22px "Bricolage Grotesque", sans-serif';
        ctx.fillText(
          s.phase === 'ready' ? 'Vòng Xoay Màu' : `Đã vượt ${s.score} vòng!`,
          CX,
          CH / 2 - 12,
        );
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.font = '13px "Be Vietnam Pro", sans-serif';
        ctx.fillText(
          s.phase === 'ready' ? 'Chạm / Space để nhảy qua đúng màu' : 'Chạm để chơi lại ngay',
          CX,
          CH / 2 + 18,
        );
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [makeRing]);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3 py-2" data-game-state={phase}>
      <div className="w-full flex items-center justify-between px-3 font-mono text-xs text-ink-muted tabular-nums">
        <span>
          Vòng đã qua: <strong className="text-ink font-bold">{score}</strong>
        </span>
        {highScore !== undefined && <span>Kỷ lục: {highScore}</span>}
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={jump}
        className="w-full max-w-[360px] aspect-[38/46] rounded-2xl border-2 border-ink shadow-md touch-none select-none cursor-pointer bg-[#181a1f]"
      />

      <button
        type="button"
        data-start={phase !== 'playing' ? 'true' : undefined}
        onClick={jump}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer active:scale-95 transition-transform"
      >
        {phase === 'playing' ? 'Nhảy lên (Space)' : phase === 'gameover' ? 'Chơi lại' : 'Bắt đầu'}
      </button>
    </div>
  );
}
