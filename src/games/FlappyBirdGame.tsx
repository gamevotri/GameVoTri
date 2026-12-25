import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../lib/sound';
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
import type {GameState, MiniGameProps} from '../types';

const WIDTH = 400;
const HEIGHT = 500;
const GROUND_Y = HEIGHT - 54;
const BIRD_X = 104;
const BIRD_R = 13;
const GRAVITY = 1080;
const FLAP_VY = -345;
const PIPE_W = 58;

interface Pipe {
  x: number;
  baseTopH: number;
  topH: number;
  gap: number;
  passed: boolean;
  phase: number;
  coinY: number | null;
  coinTaken: boolean;
}

const STARS = Array.from({length: 28}, (_, i) => ({
  x: (i * 97 + 19) % WIDTH,
  y: (i * 61 + 13) % 210,
  r: 1 + (i % 3) * 0.5,
  tw: i * 1.3,
}));

export function FlappyBirdGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;

  const stateRef = useRef({
    birdY: GROUND_Y * 0.48,
    birdVy: 0,
    birdScaleX: 1,
    birdScaleY: 1,
    wingPhase: 0,
    pipes: [] as Pipe[],
    score: 0,
    coins: 0,
    elapsed: 0,
    groundScroll: 0,
    flash: 0,
    phase: 'TITLE_MENU' as GameState,
    particles: new ParticlePool(64),
    shake: new ShakeController(9, 2.8),
    hitstop: new HitstopController(),
  });

  const makePipe = (x: number, curScore: number): Pipe => {
    const gap = Math.max(114, 142 - Math.min(28, curScore * 1.4));
    const minTop = 64;
    const maxTop = GROUND_Y - gap - 68;
    const topH = minTop + Math.random() * Math.max(40, maxTop - minTop);
    const hasCoin = Math.random() < 0.65;
    return {
      x,
      baseTopH: topH,
      topH,
      gap,
      passed: false,
      phase: Math.random() * Math.PI * 2,
      coinY: hasCoin ? topH + gap / 2 : null,
      coinTaken: false,
    };
  };

  const resetAndStart = useCallback(() => {
    const st = stateRef.current;
    st.birdY = GROUND_Y * 0.46;
    st.birdVy = FLAP_VY * 0.72;
    st.birdScaleX = 0.88;
    st.birdScaleY = 1.15;
    st.pipes = [makePipe(WIDTH + 48, 0), makePipe(WIDTH + 258, 0)];
    st.score = 0;
    st.coins = 0;
    st.flash = 0;
    st.particles.clear();
    st.shake.reset();
    st.hitstop.reset();
    st.phase = 'PLAYING';
    setScore(0);
    setCoins(0);
    setGameState('PLAYING');
    onPlayStartRef.current();
    playSound('jump', mutedRef.current);
  }, []);

  const flap = useCallback(() => {
    const st = stateRef.current;
    if (st.phase === 'PLAYING') {
      st.birdVy = FLAP_VY;
      st.birdScaleX = 0.84;
      st.birdScaleY = 1.2;
      st.wingPhase = Math.PI;
      st.particles.burst(BIRD_X - 10, st.birdY + 6, ['#faf8f3', '#fde68a'], {
        count: 5,
        speed: 85,
        size: 3.8,
        life: 0.35,
        gravity: 80,
      });
      playSound('jump', mutedRef.current);
    } else {
      resetAndStart();
    }
  }, [resetAndStart]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flap]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, WIDTH, HEIGHT);
    if (!ctx) return;

    const triggerCrash = () => {
      const st = stateRef.current;
      if (st.phase !== 'PLAYING') return;
      st.phase = 'GAME_OVER';
      st.flash = 0.65;
      st.hitstop.trigger(0.055);
      st.shake.add(0.95);
      st.particles.burst(BIRD_X, st.birdY, ['#f2c14e', '#e04626', '#faf8f3'], {
        count: 18,
        speed: 210,
        size: 5,
        life: 0.62,
        gravity: 380,
        kind: 'rect',
      });
      setGameState('GAME_OVER');
      onScoreRef.current(st.score, 'higher');
      playSound('impact', mutedRef.current);
    };

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = clampDt((now - lastTime) / 1000);
      lastTime = now;
      const st = stateRef.current;
      st.elapsed += rawDt;
      st.shake.update(rawDt, st.elapsed);
      st.flash = Math.max(0, st.flash - rawDt * 2.4);
      st.particles.update(rawDt);

      const simActive = st.hitstop.tick(rawDt);
      const speed = 152 + Math.min(72, st.score * 2.6);

      if (simActive) {
        st.birdScaleX += (1 - st.birdScaleX) * Math.min(1, rawDt * 12);
        st.birdScaleY += (1 - st.birdScaleY) * Math.min(1, rawDt * 12);
        st.wingPhase = Math.max(0, st.wingPhase - rawDt * 9);

        if (st.phase === 'TITLE_MENU') {
          st.groundScroll = (st.groundScroll + rawDt * 58) % 36;
          st.birdY = GROUND_Y * 0.45 + Math.sin(st.elapsed * 3.4) * 9;
          st.birdVy = Math.cos(st.elapsed * 3.4) * 32;
        } else if (st.phase === 'PLAYING') {
          st.groundScroll = (st.groundScroll + rawDt * speed) % 36;
          st.birdVy += GRAVITY * rawDt;
          st.birdY += st.birdVy * rawDt;

          const lastPipe = st.pipes[st.pipes.length - 1];
          if (!lastPipe || lastPipe.x < WIDTH - 208) {
            st.pipes.push(makePipe(WIDTH + 24, st.score));
          }

          for (const pipe of st.pipes) {
            pipe.x -= speed * rawDt;
            // Moving pipes after score 12 for thrilling depth
            if (st.score >= 12) {
              const amp = Math.min(28, 12 + (st.score - 12) * 0.9);
              pipe.topH = pipe.baseTopH + Math.sin(st.elapsed * 1.9 + pipe.phase) * amp;
            }

            if (!pipe.passed && pipe.x + PIPE_W < BIRD_X - BIRD_R) {
              pipe.passed = true;
              st.score += 1;
              setScore(st.score);
              onScoreRef.current(st.score, 'higher');
              st.particles.spawnText(BIRD_X + 18, st.birdY - 22, '+1', '#1a1917', 16, 0.55);
              playSound('eat', mutedRef.current);
            }

            // Gold coin bonus
            if (pipe.coinY !== null && !pipe.coinTaken) {
              const cy =
                st.score >= 12
                  ? pipe.topH + pipe.gap / 2
                  : pipe.coinY + Math.sin(st.elapsed * 4 + pipe.phase) * 5;
              const cx = pipe.x + PIPE_W / 2;
              if (Math.hypot(BIRD_X - cx, st.birdY - cy) < BIRD_R + 13) {
                pipe.coinTaken = true;
                st.coins += 1;
                st.score += 2;
                setCoins(st.coins);
                setScore(st.score);
                onScoreRef.current(st.score, 'higher');
                st.particles.spawnRing(cx, cy, '#f5b314', 28, 0.34);
                st.particles.burst(cx, cy, ['#f5b314', '#fef08a', '#ffffff'], {
                  count: 8,
                  speed: 120,
                  size: 4,
                  life: 0.42,
                  gravity: 160,
                  kind: 'star',
                });
                st.particles.spawnText(cx, cy - 12, '+2', '#b45309', 17, 0.65);
                playSound('coin', mutedRef.current);
              }
            }

            const withinX = BIRD_X + BIRD_R - 3 > pipe.x && BIRD_X - BIRD_R + 3 < pipe.x + PIPE_W;
            const hitTop = st.birdY - BIRD_R + 3 < pipe.topH;
            const hitBot = st.birdY + BIRD_R - 3 > pipe.topH + pipe.gap;
            if (withinX && (hitTop || hitBot)) {
              triggerCrash();
              break;
            }
          }

          st.pipes = st.pipes.filter((p) => p.x + PIPE_W > -20);

          if (st.birdY + BIRD_R >= GROUND_Y || st.birdY - BIRD_R <= 0) {
            st.birdY = Math.max(BIRD_R, Math.min(GROUND_Y - BIRD_R, st.birdY));
            triggerCrash();
          }
        }
      }

      // Compute biome blend (0 = day, 1 = golden sunset, 2 = twilight night)
      const cycle = (st.score % 36) / 12;
      let skyTop = '#9bd0e8';
      let skyBot = '#f2f7f4';
      let nightAmt = 0;
      if (cycle < 1) {
        skyTop = lerpColorHex('#8ecae6', '#f2a154', cycle * 0.85);
        skyBot = lerpColorHex('#e9f5ef', '#fde2b8', cycle * 0.85);
      } else if (cycle < 2) {
        const t = cycle - 1;
        skyTop = lerpColorHex('#e69d5a', '#1d2d44', t);
        skyBot = lerpColorHex('#fbdcb0', '#3e5c76', t);
        nightAmt = Math.max(0, (t - 0.35) / 0.65);
      } else {
        const t = cycle - 2;
        skyTop = lerpColorHex('#1d2d44', '#8ecae6', t);
        skyBot = lerpColorHex('#3e5c76', '#e9f5ef', t);
        nightAmt = Math.max(0, 1 - t * 1.4);
      }

      ctx.save();
      ctx.translate(st.shake.offsetX, st.shake.offsetY);

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, skyTop);
      sky.addColorStop(1, skyBot);
      ctx.fillStyle = sky;
      ctx.fillRect(-12, -12, WIDTH + 24, HEIGHT + 24);

      // Twinkling stars at dusk/night
      if (nightAmt > 0.05) {
        for (const s of STARS) {
          const twinkle = 0.55 + 0.45 * Math.sin(st.elapsed * 3 + s.tw);
          ctx.fillStyle = `rgba(255, 250, 210, ${nightAmt * twinkle * 0.9})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Sun / Moon orb with halo
      const orbX = WIDTH - 82;
      const orbY = 82 + Math.sin(cycle * Math.PI * 0.5) * 28;
      ctx.fillStyle = nightAmt > 0.5 ? 'rgba(248, 250, 252, 0.16)' : 'rgba(255, 240, 175, 0.28)';
      ctx.beginPath();
      ctx.arc(orbX, orbY, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = nightAmt > 0.5 ? '#f1f5f9' : '#fde073';
      ctx.beginPath();
      ctx.arc(orbX, orbY, 24, 0, Math.PI * 2);
      ctx.fill();

      // Parallax fluffy clouds
      ctx.fillStyle = nightAmt > 0.5 ? 'rgba(203, 213, 225, 0.35)' : 'rgba(255, 255, 255, 0.78)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 135 - st.elapsed * (16 + i * 3)) % (WIDTH + 140) + (WIDTH + 140)) % (WIDTH + 140) - 70;
        const cy = 72 + (i % 2) * 58 + (i === 2 ? 22 : 0);
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.arc(cx + 20, cy - 8, 18, 0, Math.PI * 2);
        ctx.arc(cx + 38, cy + 2, 16, 0, Math.PI * 2);
        ctx.arc(cx - 18, cy + 5, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant parallax hills
      ctx.fillStyle = lerpColorHex('#7ea892', '#263848', nightAmt);
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= WIDTH; x += 40) {
        const h = 42 + Math.sin((x + st.elapsed * 18) * 0.018) * 18 + Math.cos((x + st.elapsed * 10) * 0.035) * 9;
        ctx.lineTo(x, GROUND_Y - h);
      }
      ctx.lineTo(WIDTH, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Foreground soft bush line
      ctx.fillStyle = lerpColorHex('#5d9475', '#1d2d3a', nightAmt);
      const bushShift = (st.elapsed * 38) % 64;
      for (let x = -bushShift; x < WIDTH + 64; x += 64) {
        ctx.beginPath();
        ctx.arc(x, GROUND_Y, 26, Math.PI, 0);
        ctx.arc(x + 28, GROUND_Y, 19, Math.PI, 0);
        ctx.fill();
      }

      // Shaded pipes with metallic highlight & lips
      for (const pipe of st.pipes) {
        const drawPipeShaft = (x: number, y: number, w: number, h: number) => {
          if (h <= 0) return;
          const grad = ctx.createLinearGradient(x, 0, x + w, 0);
          grad.addColorStop(0, '#1f4e3d');
          grad.addColorStop(0.28, '#3f8f71');
          grad.addColorStop(0.55, '#59b08e');
          grad.addColorStop(1, '#1d4536');
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, w, h);
          ctx.strokeStyle = '#14241e';
          ctx.lineWidth = 2.2;
          ctx.strokeRect(x, y, w, h);
        };
        const drawCap = (x: number, y: number, w: number, h: number) => {
          const grad = ctx.createLinearGradient(x, 0, x + w, 0);
          grad.addColorStop(0, '#225844');
          grad.addColorStop(0.28, '#4ba281');
          grad.addColorStop(0.52, '#69c2a0');
          grad.addColorStop(1, '#1d4536');
          roundRectPath(ctx, x, y, w, h, 4);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = '#14241e';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          // Gloss stripe
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(x + 10, y + 3, 6, h - 6);
        };

        // Top pipe
        drawPipeShaft(pipe.x, -4, PIPE_W, pipe.topH + 4);
        drawCap(pipe.x - 5, pipe.topH - 22, PIPE_W + 10, 22);

        // Bottom pipe
        const botY = pipe.topH + pipe.gap;
        drawPipeShaft(pipe.x, botY, PIPE_W, GROUND_Y - botY);
        drawCap(pipe.x - 5, botY, PIPE_W + 10, 22);

        // Collectible spinning gold coin
        if (pipe.coinY !== null && !pipe.coinTaken) {
          const cy =
            st.score >= 12
              ? pipe.topH + pipe.gap / 2
              : pipe.coinY + Math.sin(st.elapsed * 4 + pipe.phase) * 5;
          const cx = pipe.x + PIPE_W / 2;
          const spin = Math.max(0.28, Math.abs(Math.cos(st.elapsed * 4.2 + pipe.phase)));
          ctx.save();
          ctx.translate(cx, cy);
          ctx.fillStyle = 'rgba(245, 179, 20, 0.25)';
          ctx.beginPath();
          ctx.arc(0, 0, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.scale(spin, 1);
          ctx.fillStyle = '#f5b314';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(-2, -2, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Ground layer with grass cap + scrolling chevrons + soil
      ctx.fillStyle = '#c89f6f';
      ctx.fillRect(-10, GROUND_Y, WIDTH + 20, HEIGHT - GROUND_Y + 12);
      ctx.fillStyle = '#5c9d6e';
      ctx.fillRect(-10, GROUND_Y, WIDTH + 20, 12);
      ctx.fillStyle = '#477e57';
      for (let x = -st.groundScroll; x < WIDTH + 40; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, GROUND_Y + 12);
        ctx.lineTo(x + 12, GROUND_Y + 12);
        ctx.lineTo(x + 6, GROUND_Y + 20);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-10, GROUND_Y);
      ctx.lineTo(WIDTH + 10, GROUND_Y);
      ctx.stroke();

      // Animated expressive Bird
      const tilt = Math.max(-0.55, Math.min(0.9, st.birdVy * 0.0022));
      ctx.save();
      ctx.translate(BIRD_X, st.birdY);
      ctx.rotate(tilt);
      ctx.scale(st.birdScaleX, st.birdScaleY);

      // Tail feathers
      ctx.fillStyle = '#e04626';
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -1);
      ctx.lineTo(-20, -6);
      ctx.lineTo(-18, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Body
      ctx.fillStyle = '#f4c542';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.ellipse(0, 0, BIRD_R + 2, BIRD_R - 1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Belly highlight
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.ellipse(2, 5, 9, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rosy cheek
      ctx.fillStyle = 'rgba(224, 70, 38, 0.45)';
      ctx.beginPath();
      ctx.ellipse(4, 2, 3.5, 2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wing (animated flap)
      const wingTilt = st.wingPhase > 0 ? -Math.sin(st.wingPhase) * 0.75 : Math.sin(st.elapsed * 14) * 0.25;
      ctx.save();
      ctx.translate(-3, 1);
      ctx.rotate(wingTilt);
      ctx.fillStyle = '#fffdf7';
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-3, 0, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Eye
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(6, -4.5, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1a1917';
      ctx.beginPath();
      ctx.arc(7.5, -4.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8.2, -5.5, 0.9, 0, Math.PI * 2);
      ctx.fill();

      // Beak
      ctx.fillStyle = '#e04626';
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(11, -1);
      ctx.lineTo(22, 2.5);
      ctx.lineTo(11, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // Pooled VFX particles & floating score popups
      st.particles.draw(ctx);

      // In-game big crisp score readout
      if (st.phase === 'PLAYING') {
        ctx.font = '700 38px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#1a1917';
        ctx.strokeText(String(st.score), WIDTH / 2, 54);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(String(st.score), WIDTH / 2, 54);
      }

      // Impact flash overlay
      if (st.flash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${st.flash})`;
        ctx.fillRect(-12, -12, WIDTH + 24, HEIGHT + 24);
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const medal = computeMedal(score, [5, 12, 24, 40]);

  return (
    <div className="flex flex-col items-center w-full py-1 select-none" data-game-state={gameState}>
      <div className="w-full max-w-[400px] flex items-center justify-between text-xs text-ink-muted mb-2 tabular-nums">
        <div className="flex items-center gap-3">
          <span>
            Điểm: <strong className="font-mono text-ink text-sm">{score}</strong>
          </span>
          <span>
            Xu: <strong className="font-mono text-[#b45309] text-sm">{coins}</strong>
          </span>
        </div>
        {highScore !== undefined && highScore > 0 && (
          <span>
            Kỷ lục: <strong className="font-mono text-ink text-sm">{highScore}</strong>
          </span>
        )}
      </div>

      <div className="relative w-full max-w-[400px] rounded-2xl overflow-hidden border-2 border-ink shadow-sm">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          onPointerDown={(e) => {
            e.preventDefault();
            flap();
          }}
          className="w-full aspect-[4/5] block cursor-pointer touch-none"
        />

        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 flex flex-col items-center justify-between py-9 px-6 text-center pointer-events-none">
            <div>
              <h3
                className="font-display text-3xl font-bold text-ink drop-shadow-[0_2px_0_rgba(255,255,255,0.85)]"
              >
                Chim Nhảy Ống
              </h3>
              <p className="text-xs font-medium text-ink/80 mt-1 bg-paper/75 px-3 py-1 rounded-full inline-block">
                Vượt ống · Ăn xu vàng (+2) · Đổi cảnh Ngày / Đêm
              </p>
            </div>
            <button
              type="button"
              data-start="true"
              onClick={resetAndStart}
              className="pointer-events-auto px-8 py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold shadow-md border-2 border-ink cursor-pointer active:scale-95 transition-transform"
            >
              Bay ngay
            </button>
          </div>
        )}

        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-ink/40 flex flex-col items-center justify-center p-5 text-center animate-pop-in">
            <div className="bg-surface border-2 border-ink rounded-2xl px-6 py-5 shadow-lg w-full max-w-[280px]">
              <p className="text-xs text-ink-muted mb-2">Kết thúc chuyến bay</p>
              <div className="flex items-center justify-center gap-4 mb-4">
                <div
                  className="w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center shrink-0"
                  style={{backgroundColor: medal.color, borderColor: medal.rim}}
                >
                  <span className="text-[10px] font-bold text-ink leading-tight">{medal.label}</span>
                </div>
                <div className="text-left">
                  <span className="text-[11px] text-ink-muted block">Điểm đạt được</span>
                  <span className="font-mono text-3xl font-bold text-ink tabular-nums leading-none">
                    {score}
                  </span>
                  {highScore !== undefined && highScore > 0 && (
                    <span className="text-[11px] text-ink-muted block mt-1 tabular-nums">
                      Kỷ lục: <strong className="text-ink font-mono">{highScore}</strong>
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                data-start="true"
                onClick={resetAndStart}
                className="inline-flex items-center justify-center gap-2 w-full px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Bay lại
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="mt-2.5 text-xs text-ink-muted">
        Chạm vào màn hình hoặc nhấn <kbd className="font-mono px-1 rounded bg-surface-muted border border-hairline">Space</kbd> / <kbd className="font-mono px-1 rounded bg-surface-muted border border-hairline">↑</kbd> để vỗ cánh.
      </p>
    </div>
  );
}
