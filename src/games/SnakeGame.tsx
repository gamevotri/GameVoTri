import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw} from 'lucide-react';
import {playComboNote, playSound} from '../lib/sound';
import {
  clampDt,
  HitstopController,
  ParticlePool,
  roundRectPath,
  setupHiDpiCanvas,
  ShakeController,
} from '../lib/gameFx';
import type {GameState, MiniGameProps} from '../types';

type Point = {x: number; y: number};
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type WallMode = 'wall' | 'wrap';
type SpeedMode = 'chill' | 'normal' | 'turbo';

const GRID = 16;
const BOARD_PX = 400;
const CELL = BOARD_PX / GRID;
const BASE_STEP: Record<SpeedMode, number> = {
  chill: 0.195,
  normal: 0.135,
  turbo: 0.095,
};

function randomEmptyCell(snake: Point[], exclude?: Point | null): Point {
  const occupied = new Set(snake.map((p) => `${p.x},${p.y}`));
  if (exclude) occupied.add(`${exclude.x},${exclude.y}`);
  const free: Point[] = [];
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (!occupied.has(`${x},${y}`)) free.push({x, y});
    }
  }
  return free[Math.floor(Math.random() * free.length)] || {x: 0, y: 0};
}

function isOpposite(a: Direction, b: Direction): boolean {
  return (
    (a === 'UP' && b === 'DOWN') ||
    (a === 'DOWN' && b === 'UP') ||
    (a === 'LEFT' && b === 'RIGHT') ||
    (a === 'RIGHT' && b === 'LEFT')
  );
}

export function SnakeGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [length, setLength] = useState(3);
  const [wallMode, setWallMode] = useState<WallMode>('wall');
  const [speedMode, setSpeedMode] = useState<SpeedMode>('normal');

  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const wallModeRef = useRef(wallMode);
  const speedModeRef = useRef(speedMode);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;
  wallModeRef.current = wallMode;
  speedModeRef.current = speedMode;

  const touchStartRef = useRef<{x: number; y: number} | null>(null);

  const stRef = useRef({
    phase: 'TITLE_MENU' as GameState,
    snake: [
      {x: 7, y: 8},
      {x: 6, y: 8},
      {x: 5, y: 8},
    ] as Point[],
    prevSnake: [
      {x: 7, y: 8},
      {x: 6, y: 8},
      {x: 5, y: 8},
    ] as Point[],
    dir: 'RIGHT' as Direction,
    queue: [] as Direction[],
    food: {x: 12, y: 8} as Point,
    goldFood: null as (Point & {ttl: number; maxTtl: number}) | null,
    score: 0,
    eaten: 0,
    stepAccum: 0,
    elapsed: 0,
    particles: new ParticlePool(64),
    shake: new ShakeController(8, 3.0),
    hitstop: new HitstopController(),
  });

  const enqueueDir = useCallback((next: Direction) => {
    const s = stRef.current;
    const lastPlanned = s.queue.length > 0 ? s.queue[s.queue.length - 1] : s.dir;
    if (next === lastPlanned || isOpposite(lastPlanned, next)) return;
    if (s.queue.length < 2) s.queue.push(next);
  }, []);

  const startGame = useCallback(() => {
    const s = stRef.current;
    const init: Point[] = [
      {x: 7, y: 8},
      {x: 6, y: 8},
      {x: 5, y: 8},
    ];
    s.snake = init.map((p) => ({...p}));
    s.prevSnake = init.map((p) => ({...p}));
    s.dir = 'RIGHT';
    s.queue = [];
    s.food = randomEmptyCell(init);
    s.goldFood = null;
    s.score = 0;
    s.eaten = 0;
    s.stepAccum = 0;
    s.particles.clear();
    s.shake.reset();
    s.hitstop.reset();
    s.phase = 'PLAYING';
    setScore(0);
    setLength(3);
    setGameState('PLAYING');
    onPlayStartRef.current();
    playSound('click', mutedRef.current);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      if (k === ' ' && stRef.current.phase !== 'PLAYING') {
        startGame();
        return;
      }
      if (k === 'arrowup' || k === 'w') enqueueDir('UP');
      else if (k === 'arrowdown' || k === 's') enqueueDir('DOWN');
      else if (k === 'arrowleft' || k === 'a') enqueueDir('LEFT');
      else if (k === 'arrowright' || k === 'd') enqueueDir('RIGHT');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enqueueDir, startGame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, BOARD_PX, BOARD_PX);
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const drawApple = (px: number, py: number, golden: boolean, pulse: number) => {
      ctx.save();
      ctx.translate(px, py);
      const scale = 1 + Math.sin(pulse) * 0.08;
      ctx.scale(scale, scale);

      // Shadow
      ctx.fillStyle = 'rgba(26,25,23,0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 7, 8, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Body
      ctx.fillStyle = golden ? '#f5b314' : '#e04626';
      ctx.strokeStyle = golden ? '#92400e' : '#7f1d1d';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 8.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Gloss highlight
      ctx.fillStyle = golden ? '#fef9c3' : 'rgba(255,255,255,0.48)';
      ctx.beginPath();
      ctx.ellipse(-3, -3, 3.2, 2.2, -0.5, 0, Math.PI * 2);
      ctx.fill();

      // Stem + leaf
      ctx.strokeStyle = '#5c3a21';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.quadraticCurveTo(1, -12, 3, -12);
      ctx.stroke();
      ctx.fillStyle = '#3f9142';
      ctx.beginPath();
      ctx.ellipse(4.5, -9.5, 4, 2, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = clampDt((now - lastTime) / 1000);
      lastTime = now;
      const s = stRef.current;
      s.elapsed += dt;
      s.shake.update(dt, s.elapsed);
      s.particles.update(dt);

      const simActive = s.hitstop.tick(dt);
      const stepTime = Math.max(0.068, BASE_STEP[speedModeRef.current] - s.eaten * 0.0018);

      if (simActive && s.phase === 'PLAYING') {
        if (s.goldFood) {
          s.goldFood.ttl -= dt;
          if (s.goldFood.ttl <= 0) s.goldFood = null;
        }

        s.stepAccum += dt;
        while (s.stepAccum >= stepTime && s.phase === 'PLAYING') {
          s.stepAccum -= stepTime;
          if (s.queue.length > 0) {
            const nextDir = s.queue.shift()!;
            if (!isOpposite(s.dir, nextDir)) s.dir = nextDir;
          }

          s.prevSnake = s.snake.map((p) => ({...p}));
          const head = s.snake[0];
          let nx = head.x + (s.dir === 'RIGHT' ? 1 : s.dir === 'LEFT' ? -1 : 0);
          let ny = head.y + (s.dir === 'DOWN' ? 1 : s.dir === 'UP' ? -1 : 0);

          if (wallModeRef.current === 'wrap') {
            nx = (nx + GRID) % GRID;
            ny = (ny + GRID) % GRID;
          } else if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) {
            s.phase = 'GAME_OVER';
            s.hitstop.trigger(0.06);
            s.shake.add(0.85);
            setGameState('GAME_OVER');
            onScoreRef.current(s.score, 'higher');
            playSound('impact', mutedRef.current);
            break;
          }

          const ateFood = nx === s.food.x && ny === s.food.y;
          const ateGold = s.goldFood !== null && nx === s.goldFood.x && ny === s.goldFood.y;

          const bodyToCheck = ateFood || ateGold ? s.snake : s.snake.slice(0, -1);
          if (bodyToCheck.some((p) => p.x === nx && p.y === ny)) {
            s.phase = 'GAME_OVER';
            s.hitstop.trigger(0.06);
            s.shake.add(0.85);
            setGameState('GAME_OVER');
            onScoreRef.current(s.score, 'higher');
            playSound('impact', mutedRef.current);
            break;
          }

          const nextHead = {x: nx, y: ny};
          s.snake.unshift(nextHead);
          if (!ateFood && !ateGold) {
            s.snake.pop();
          }

          if (ateFood) {
            s.eaten += 1;
            s.score += 1;
            setScore(s.score);
            setLength(s.snake.length);
            onScoreRef.current(s.score, 'higher');
            const fx = (s.food.x + 0.5) * CELL;
            const fy = (s.food.y + 0.5) * CELL;
            s.particles.burst(fx, fy, ['#e04626', '#f28b73', '#86efac'], {
              count: 10,
              speed: 120,
              size: 4,
              life: 0.42,
              gravity: 190,
            });
            s.particles.spawnRing(fx, fy, '#e04626', 24, 0.3);
            s.particles.spawnText(fx, fy - 10, '+1', '#1a1917', 14, 0.58);
            s.food = randomEmptyCell(s.snake, s.goldFood);
            if (!s.goldFood && s.eaten % 5 === 0) {
              const gp = randomEmptyCell(s.snake, s.food);
              s.goldFood = {...gp, ttl: 6.5, maxTtl: 6.5};
            }
            playComboNote(Math.min(10, s.eaten - 1), mutedRef.current);
          } else if (ateGold && s.goldFood) {
            s.eaten += 1;
            s.score += 3;
            setScore(s.score);
            setLength(s.snake.length);
            onScoreRef.current(s.score, 'higher');
            const gx = (s.goldFood.x + 0.5) * CELL;
            const gy = (s.goldFood.y + 0.5) * CELL;
            s.shake.add(0.28);
            s.particles.burst(gx, gy, ['#f5b314', '#fef08a', '#ffffff'], {
              count: 14,
              speed: 155,
              size: 4.5,
              life: 0.5,
              gravity: 170,
              kind: 'star',
            });
            s.particles.spawnRing(gx, gy, '#f5b314', 32, 0.38);
            s.particles.spawnText(gx, gy - 12, '+3', '#b45309', 17, 0.7);
            s.goldFood = null;
            playSound('coin', mutedRef.current);
          }
        }
      }

      const alpha = s.phase === 'PLAYING' ? Math.min(1, s.stepAccum / stepTime) : 1;

      ctx.save();
      ctx.translate(s.shake.offsetX, s.shake.offsetY);

      // Garden checker turf
      for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#e3eedc' : '#d6e6cc';
          ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        }
      }

      // Wrap-around soft border indicator
      if (wallModeRef.current === 'wrap') {
        ctx.strokeStyle = 'rgba(45, 106, 84, 0.45)';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(2, 2, BOARD_PX - 4, BOARD_PX - 4);
        ctx.setLineDash([]);
      }

      // Food items
      const foodPx = (s.food.x + 0.5) * CELL;
      const foodPy = (s.food.y + 0.5) * CELL;
      drawApple(foodPx, foodPy, false, s.elapsed * 4.5);

      if (s.goldFood) {
        const gPx = (s.goldFood.x + 0.5) * CELL;
        const gPy = (s.goldFood.y + 0.5) * CELL;
        const ratio = Math.max(0, s.goldFood.ttl / s.goldFood.maxTtl);
        ctx.strokeStyle = '#d99b26';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(gPx, gPy, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();
        drawApple(gPx, gPy, true, s.elapsed * 7);
      }

      // Helper for smooth interpolated cell coordinate (handles wrap edges cleanly)
      const interpPos = (idx: number): {x: number; y: number} => {
        const cur = s.snake[idx];
        const prev = s.prevSnake[Math.min(idx, s.prevSnake.length - 1)] || cur;
        let dx = cur.x - prev.x;
        let dy = cur.y - prev.y;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
          return {x: (cur.x + 0.5) * CELL, y: (cur.y + 0.5) * CELL};
        }
        return {
          x: (prev.x + dx * alpha + 0.5) * CELL,
          y: (prev.y + dy * alpha + 0.5) * CELL,
        };
      };

      // Snake shadow
      for (let i = s.snake.length - 1; i >= 0; i--) {
        const pos = interpPos(i);
        const r = Math.max(6, (CELL * 0.44) * (1 - (i / Math.max(4, s.snake.length)) * 0.28));
        ctx.fillStyle = 'rgba(26,25,23,0.14)';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y + 3, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Snake body segments (tail to head)
      for (let i = s.snake.length - 1; i >= 1; i--) {
        const pos = interpPos(i);
        const taper = 1 - (i / Math.max(4, s.snake.length)) * 0.3;
        const r = CELL * 0.45 * taper;
        ctx.fillStyle = i % 2 === 0 ? '#2d6a54' : '#3a8468';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.fill();
        // Subtle ridge dot
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc(pos.x - 1.5, pos.y - 1.5, r * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expressive Snake head
      const hPos = interpPos(0);
      const dirAngle =
        s.dir === 'RIGHT' ? 0 : s.dir === 'DOWN' ? Math.PI / 2 : s.dir === 'LEFT' ? Math.PI : -Math.PI / 2;

      ctx.save();
      ctx.translate(hPos.x, hPos.y);
      ctx.rotate(dirAngle);

      // Flickering forked tongue
      if (Math.sin(s.elapsed * 9) > 0.35 && s.phase === 'PLAYING') {
        ctx.strokeStyle = '#e04626';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        const len = 13 + Math.sin(s.elapsed * 22) * 2.5;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(len, 0);
        ctx.lineTo(len + 3, -3);
        ctx.moveTo(len, 0);
        ctx.lineTo(len + 3, 3);
        ctx.stroke();
      }

      // Head silhouette
      ctx.fillStyle = '#1f503f';
      roundRectPath(ctx, -10, -10, 21, 20, 8);
      ctx.fill();

      // Eyes looking toward food direction
      const targetAngle = Math.atan2(foodPy - hPos.y, foodPx - hPos.x) - dirAngle;
      const ex = Math.cos(targetAngle) * 1.6;
      const ey = Math.sin(targetAngle) * 1.6;
      for (const side of [-5, 5]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(3.5, side, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#121417';
        ctx.beginPath();
        ctx.arc(3.5 + ex, side + ey, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      s.particles.draw(ctx);
      ctx.restore();

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex flex-col items-center w-full py-1 select-none" data-game-state={gameState}>
      <div className="w-full max-w-[400px] flex flex-wrap items-center justify-between gap-2 mb-2.5 text-xs">
        <div className="flex items-center gap-3 tabular-nums">
          <span className="text-ink-muted">
            Điểm: <strong className="font-mono text-ink text-sm">{score}</strong>
          </span>
          <span className="text-ink-muted">
            Dài: <strong className="font-mono text-ink text-sm">{length}</strong>
          </span>
          {highScore !== undefined && highScore > 0 && (
            <span className="text-ink-muted">
              Kỷ lục: <strong className="font-mono text-ink">{highScore}</strong>
            </span>
          )}
        </div>
        <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
          <button
            type="button"
            onClick={() => setWallMode('wall')}
            className={`px-2 py-0.5 rounded-md font-medium cursor-pointer ${
              wallMode === 'wall' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
            }`}
          >
            Tường cứng
          </button>
          <button
            type="button"
            onClick={() => setWallMode('wrap')}
            className={`px-2 py-0.5 rounded-md font-medium cursor-pointer ${
              wallMode === 'wrap' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
            }`}
          >
            Xuyên tường
          </button>
        </div>
      </div>

      <div
        className="relative w-full max-w-[400px] aspect-square rounded-2xl overflow-hidden border-2 border-ink shadow-sm touch-none"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchStartRef.current = {x: t.clientX, y: t.clientY};
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStartRef.current.x;
          const dy = t.clientY - touchStartRef.current.y;
          touchStartRef.current = null;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
          if (Math.abs(dx) > Math.abs(dy)) enqueueDir(dx > 0 ? 'RIGHT' : 'LEFT');
          else enqueueDir(dy > 0 ? 'DOWN' : 'UP');
        }}
      >
        <canvas ref={canvasRef} width={BOARD_PX} height={BOARD_PX} className="w-full h-full block" />

        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-paper/78 flex flex-col items-center justify-center p-5 text-center">
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-1.5">
              Rắn Săn Mồi
            </h3>
            <p className="text-xs text-ink-muted max-w-xs mb-4">
              Di chuyển siêu mượt, ăn táo đỏ (+1) và táo vàng đếm giờ (+3). Chọn tốc độ:
            </p>
            <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline mb-5 text-xs">
              {(
                [
                  ['chill', 'Thư giãn'],
                  ['normal', 'Chuẩn'],
                  ['turbo', 'Siêu tốc'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSpeedMode(k)}
                  className={`px-3 py-1 rounded-md font-medium cursor-pointer ${
                    speedMode === k ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              data-start="true"
              onClick={startGame}
              className="px-7 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold border-2 border-ink cursor-pointer"
            >
              Bắt đầu chơi
            </button>
          </div>
        )}

        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-paper/88 flex flex-col items-center justify-center p-5 text-center animate-pop-in">
            <p className="text-xs text-ink-muted mb-1">Va chạm rồi!</p>
            <p className="font-mono text-4xl font-bold text-ink tabular-nums mb-1">{score}</p>
            <p className="text-xs text-ink-muted mb-5 tabular-nums">
              Độ dài đạt được: <strong className="text-ink font-mono">{length} đốt</strong>
            </p>
            <button
              type="button"
              data-start="true"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold border-2 border-ink cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Chơi lại
            </button>
          </div>
        )}
      </div>

      {/* Tactile directional pad */}
      <div className="mt-3.5 grid grid-cols-3 gap-2 w-40">
        <div />
        <button
          type="button"
          aria-label="Lên"
          onPointerDown={(e) => {
            e.preventDefault();
            enqueueDir('UP');
          }}
          className="h-10 rounded-lg bg-surface border border-hairline flex items-center justify-center hover:bg-surface-muted active:scale-95 cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
        <div />
        <button
          type="button"
          aria-label="Trái"
          onPointerDown={(e) => {
            e.preventDefault();
            enqueueDir('LEFT');
          }}
          className="h-10 rounded-lg bg-surface border border-hairline flex items-center justify-center hover:bg-surface-muted active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Xuống"
          onPointerDown={(e) => {
            e.preventDefault();
            enqueueDir('DOWN');
          }}
          className="h-10 rounded-lg bg-surface border border-hairline flex items-center justify-center hover:bg-surface-muted active:scale-95 cursor-pointer"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Phải"
          onPointerDown={(e) => {
            e.preventDefault();
            enqueueDir('RIGHT');
          }}
          className="h-10 rounded-lg bg-surface border border-hairline flex items-center justify-center hover:bg-surface-muted active:scale-95 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
