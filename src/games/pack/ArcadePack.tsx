import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';

interface PackProps extends MiniGameProps {
  num: number;
}

const W = 480;
const H = 300;

interface FallPlatform {
  y: number;
  gapX: number;
  gapW: number;
  passed: boolean;
}

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface StairPlatform {
  x: number;
  y: number;
  w: number;
  crumble: number; // 0 = intact, >0 = shaking/falling timer
  falling: boolean;
  vy: number;
  scored: boolean;
}

interface SliceShape {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  color: string;
  kind: 'circle' | 'square' | 'diamond';
  sliced: boolean;
  halfOffset: number;
}

interface GuardBlock {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export function ArcadePack({num, muted, onScore, onPlayStart}: PackProps) {
  const [score, setScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [strokes, setStrokes] = useState(0);
  const [status, setStatus] = useState<'ready' | 'playing' | 'over'>('ready');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<any>(null);
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const startedRef = useRef(false);
  const keysRef = useRef<Set<string>>(new Set());

  mutedRef.current = muted;
  onScoreRef.current = onScore;

  const makeEscapeStage = (stage: number) => {
    const walls = [
      {x: 130, y: 0, w: 18, h: stage % 2 === 0 ? 150 : 120},
      {x: 130, y: stage % 2 === 0 ? 225 : 200, w: 18, h: 110},
      {x: 290, y: 70, w: 18, h: stage % 2 === 0 ? 155 : 130},
    ];
    const spd = 1.65 + Math.min(stage * 0.25, 2.2);
    const guards: GuardBlock[] = [
      {x: 82, y: 60, w: 24, h: 24, vx: 0, vy: spd, minX: 82, maxX: 82, minY: 20, maxY: H - 44},
      {x: 210, y: H - 70, w: 26, h: 26, vx: 0, vy: -spd * 1.1, minX: 210, maxX: 210, minY: 20, maxY: H - 46},
      {x: 365, y: 120, w: 24, h: 24, vx: 0, vy: spd * 1.25, minX: 365, maxX: 365, minY: 20, maxY: H - 44},
    ];
    if (stage >= 2) {
      guards.push({
        x: 155,
        y: 140,
        w: 22,
        h: 22,
        vx: spd * 0.9,
        vy: 0,
        minX: 152,
        maxX: 266,
        minY: 140,
        maxY: 140,
      });
    }
    return {walls, guards, door: {x: W - 52, y: H / 2 - 28, w: 30, h: 56}};
  };

  const makeTargetWave = () =>
    Array.from({length: 5}, (_, i) => ({
      x: 68 + i * 86 + (Math.random() - 0.5) * 26,
      y: 52 + ((i % 2) * 58) + Math.random() * 28,
      r: 22,
      alive: true,
    }));

  const makeBounceOrbs = () =>
    Array.from({length: 4}, () => ({
      x: 56 + Math.random() * (W - 112),
      y: 44 + Math.random() * 145,
      r: 13,
      color: ['#d99b26', '#2d6a54', '#2e6fa8', '#7c55a8'][Math.floor(Math.random() * 4)],
    }));

  const initWorld = useCallback(() => {
    const bricks: Array<{x: number; y: number; w: number; h: number; alive: boolean; c: string}> = [];
    const cols = 7;
    const brickColors = ['#e04626', '#d99b26', '#2d6a54'];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < cols; c++) {
        bricks.push({x: 24 + c * 62, y: 28 + r * 26, w: 56, h: 18, alive: true, c: brickColors[r]});
      }
    }

    const stars = Array.from({length: 36}, (_, i) => ({
      x: (i * 97) % W,
      y: (i * 53) % H,
      r: i % 3 === 0 ? 1.8 : 1.1,
      phase: i * 0.7,
    }));

    const platforms: FallPlatform[] = [];
    for (let i = 0; i < 6; i++) {
      const gapW = 92;
      platforms.push({
        y: 110 + i * 54,
        gapX: 40 + Math.random() * (W - 80 - gapW),
        gapW,
        passed: false,
      });
    }

    const stairs: StairPlatform[] = [];
    for (let i = 0; i < 7; i++) {
      stairs.push({
        x: i === 0 ? W / 2 - 42 : 40 + Math.random() * (W - 150),
        y: H - 36 - i * 48,
        w: i === 0 ? 84 : 74,
        crumble: 0,
        falling: false,
        vy: 0,
        scored: i === 0,
      });
    }

    const escape = makeEscapeStage(0);

    stateRef.current = {
      px: num === 51 ? 74 : num === 60 ? 34 : W / 2,
      py: num === 48 ? H - 46 : num === 50 ? 44 : num === 54 ? H - 64 : num === 60 ? H / 2 : num === 55 ? H / 2 : H / 2,
      prevPx: num === 51 ? 74 : W / 2,
      prevPy: num === 51 ? H / 2 : num === 54 ? H - 64 : H / 2,
      vx: num === 41 ? 3.5 : num === 43 || num === 53 ? 3.2 : num === 51 ? 0 : num === 57 ? 2.4 : num === 58 ? 1.5 : 0,
      vy: num === 41 ? -2.8 : num === 43 || num === 53 ? -3.4 : num === 54 ? -8.5 : num === 57 ? -2.2 : num === 58 ? -4.5 : 0,
      bx: num === 46 ? 88 : num === 47 ? 88 : num === 57 ? W * 0.68 : num === 58 ? W / 2 : W / 2,
      by: num === 46 ? H / 2 : num === 47 ? 215 : num === 51 ? H / 2 : num === 57 ? H * 0.35 : num === 58 ? 90 : H - 62,
      prevBy: num === 47 ? 215 : H - 62,
      aiX: W - 74,
      aiY: H / 2,
      aiScore: 0,
      score: 0,
      alive: true,
      pointerX: num === 51 ? 74 : num === 60 ? 34 : W / 2,
      pointerY: num === 48 ? H - 46 : num === 51 ? H / 2 : num === 60 ? H / 2 : H / 2,
      pointerActive: false,
      grounded: true,
      lane: 1,
      carX: W * 0.5,
      roadScroll: 0,
      snake: [
        {x: 10, y: 7},
        {x: 9, y: 7},
        {x: 8, y: 7},
      ],
      snakeDir: {x: 1, y: 0},
      snakeNextDir: {x: 1, y: 0},
      food: {x: 16, y: 7},
      snakeTick: 0,
      bricks,
      bounceOrbs: makeBounceOrbs(),
      targets: makeTargetWave(),
      stairs,
      escapeWalls: escape.walls,
      escapeGuards: escape.guards,
      escapeDoor: escape.door,
      escapeStage: 0,
      dangerCorner: 0,
      items:
        num === 45
          ? Array.from({length: 4}, (_, i) => {
              const positions = [
                {x: 80, y: 70, vx: 2.3, vy: 1.9},
                {x: 400, y: 70, vx: -2.2, vy: 2.1},
                {x: 90, y: 230, vx: 2.0, vy: -2.2},
                {x: 390, y: 230, vx: -2.4, vy: -1.8},
              ];
              return {...positions[i], r: 12, gap: 90, alive: true, rot: 0};
            })
          : num === 49
            ? Array.from({length: 5}, (_, i) => ({
                x: 50 + i * 95,
                y: -30 - i * 52,
                vx: (Math.random() - 0.5) * 0.6,
                vy: 1.65 + (i % 2) * 0.35,
                r: 14 + (i % 2) * 4,
                gap: 80,
                alive: true,
                rot: i * 1.1,
              }))
            : num === 48
              ? [
                  {x: W + 60, y: 0, vx: 0, vy: 0, r: 22, h: 34, gap: 80, alive: true},
                  {x: W + 290, y: 0, vx: 0, vy: 0, r: 22, h: 42, gap: 80, alive: true},
                  {x: W + 510, y: 0, vx: 0, vy: 0, r: 34, h: 30, gap: 80, alive: true},
                ]
              : num === 55
                ? Array.from({length: 3}, (_, i) => ({
                    x: W + 110 + i * 190,
                    y: 72 + ((i * 68) % 148),
                    vx: 0,
                    vy: 0,
                    r: 42,
                    passed: false,
                    alive: true,
                  }))
                : num === 52
                  ? [
                      {x: W * 0.25, y: -50, speed: 3.1, color: '#d99b26'},
                      {x: W * 0.75, y: -210, speed: 3.6, color: '#2e6fa8'},
                      {x: W * 0.5, y: -370, speed: 3.3, color: '#2d6a54'},
                    ]
                  : Array.from({length: 4}, (_, i) => ({
                      x: num === 42 ? W + 120 + i * 185 : 120 + i * 110,
                      y: 86 + ((i * 57) % 128),
                      vx: (i % 2 === 0 ? 1 : -1) * 2.1,
                      vy: i % 2 === 0 ? 1.8 : -1.9,
                      r: 14,
                      gap: 92,
                      alive: true,
                    })),
      bullets: [] as Array<{x: number; y: number; vx?: number; vy?: number}>,
      sliceShapes: [] as SliceShape[],
      sliceTrail: [] as Array<{x: number; y: number; life: number}>,
      sliceSpawnCd: 0,
      particles: [] as StarParticle[],
      stars,
      platforms,
      fireCd: 0,
      golfShot: false,
      golfStrokes: 0,
      aiming: false,
      aimX: 88,
      aimY: num === 47 ? 215 : H / 2,
      holeX: 392,
      holeY: num === 47 ? 128 : 150,
      swishFlash: 0,
      timer: 0,
      startTime: performance.now(),
      lastSec: 0,
      lastDodgeSpawn: 0,
      groundScroll: 0,
      wingPhase: 0,
      spin: 0,
      keepFlash: 0,
      lastSliceCount: 0,
    };
    setScore(0);
    setAiScore(0);
    setStrokes(0);
    setStatus('playing');
  }, [num]);

  const start = useCallback(() => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    initWorld();
  }, [initWorld, onPlayStart]);

  const setSnakeDirection = useCallback(
    (dx: number, dy: number) => {
      const s = stateRef.current;
      if (!s || status !== 'playing') return;
      if (s.snakeDir.x === -dx && s.snakeDir.y === -dy) return;
      s.snakeNextDir = {x: dx, y: dy};
    },
    [status],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);
      const s = stateRef.current;
      if (!s || status !== 'playing') return;
      if (num === 42) {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          s.vy = -5.6;
          s.wingPhase = 1;
          playSound('pop', mutedRef.current);
        }
      } else if (num === 48) {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          if (s.grounded) {
            s.vy = -9.6;
            s.grounded = false;
            playSound('pop', mutedRef.current);
          }
        }
      } else if (num === 44) {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          setSnakeDirection(0, -1);
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          setSnakeDirection(0, 1);
        } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          setSnakeDirection(-1, 0);
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          setSnakeDirection(1, 0);
        }
      } else if (num === 52) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') s.lane = Math.max(0, s.lane - 1);
        if (e.code === 'ArrowRight' || e.code === 'KeyD') s.lane = Math.min(2, s.lane + 1);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [num, setSnakeDirection, status]);

  useEffect(() => {
    if (status !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const setScoreExact = (val: number) => {
      stateRef.current.score = val;
      setScore(val);
      onScoreRef.current(val, 'higher');
    };
    const bumpScore = (d = 1, sfx = true) => {
      stateRef.current.score += d;
      setScore(stateRef.current.score);
      onScoreRef.current(stateRef.current.score, 'higher');
      if (sfx) playSound('pop', mutedRef.current);
    };

    const fail = () => {
      stateRef.current.alive = false;
      setStatus('over');
      playSound('error', mutedRef.current);
    };

    const spawnFood = (snake: Array<{x: number; y: number}>) => {
      for (let t = 0; t < 100; t++) {
        const fx = Math.floor(Math.random() * 24);
        const fy = Math.floor(Math.random() * 15);
        if (!snake.some((seg) => seg.x === fx && seg.y === fy)) {
          return {x: fx, y: fy};
        }
      }
      return {x: 0, y: 0};
    };

    const spawnParticles = (x: number, y: number, color: string, count = 8) => {
      const s = stateRef.current;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 1.6 + Math.random() * 2.4;
        s.particles.push({x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 1, color});
      }
    };

    const loop = () => {
      const s = stateRef.current;
      if (!s || !s.alive) return;
      const keys = keysRef.current;

      s.timer += 1;
      if (num === 49) {
        ctx.fillStyle = '#121b2b';
      } else if (num === 52) {
        ctx.fillStyle = '#3a4654';
      } else if (num === 42 || num === 55) {
        ctx.fillStyle = '#cbe7f2';
      } else if (num === 46) {
        ctx.fillStyle = '#3f8a58';
      } else if (num === 47) {
        ctx.fillStyle = '#f2dfd0';
      } else if (num === 44) {
        ctx.fillStyle = '#eef3ea';
      } else if (num === 51) {
        ctx.fillStyle = '#eef5f8';
      } else if (num === 54) {
        ctx.fillStyle = '#e8f1eb';
      } else if (num === 59) {
        ctx.fillStyle = '#252126';
      } else {
        ctx.fillStyle = '#f4efe6';
      }
      ctx.fillRect(0, 0, W, H);

      // 41: Tiny Pong
      if (num === 41) {
        if (keys.has('ArrowUp') || keys.has('KeyW')) s.pointerY = Math.max(36, s.pointerY - 6);
        if (keys.has('ArrowDown') || keys.has('KeyS')) s.pointerY = Math.min(H - 36, s.pointerY + 6);
        s.py += (Math.max(34, Math.min(H - 34, s.pointerY)) - s.py) * 0.28;
        s.aiY += (Math.max(34, Math.min(H - 34, s.by)) - s.aiY) * 0.095;
        s.bx += s.vx;
        s.by += s.vy;
        if (s.by < 10) {
          s.by = 10;
          s.vy = Math.abs(s.vy);
        } else if (s.by > H - 10) {
          s.by = H - 10;
          s.vy = -Math.abs(s.vy);
        }
        if (s.bx - 10 < 28 && s.bx > 10 && Math.abs(s.by - s.py) < 38 && s.vx < 0) {
          const offset = (s.by - s.py) / 34;
          s.vx = Math.min(7.2, Math.abs(s.vx) * 1.04);
          s.vy = Math.max(-5.2, Math.min(5.2, offset * 4.4));
          s.bx = 38;
          bumpScore(1);
        }
        if (s.bx + 10 > W - 28 && s.bx < W - 10 && Math.abs(s.by - s.aiY) < 38 && s.vx > 0) {
          const offset = (s.by - s.aiY) / 34;
          s.vx = -Math.abs(s.vx);
          s.vy = Math.max(-5.0, Math.min(5.0, offset * 3.8));
          s.bx = W - 38;
        }
        if (s.bx < 0) return fail();
        if (s.bx > W) {
          bumpScore(2);
          s.bx = W / 2;
          s.by = H / 2;
          s.vx = -3.4;
          s.vy = (Math.random() - 0.5) * 3.6;
        }
        ctx.strokeStyle = '#c8c1b4';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(W / 2, 0);
        ctx.lineTo(W / 2, H);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.roundRect(16, s.py - 32, 12, 64, 6);
        ctx.fill();
        ctx.fillStyle = '#2c3a4b';
        ctx.beginPath();
        ctx.roundRect(W - 28, s.aiY - 32, 12, 64, 6);
        ctx.fill();
        ctx.fillStyle = '#2e6fa8';
        ctx.beginPath();
        ctx.arc(s.bx, s.by, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      // 42: Sky Hopper
      else if (num === 42) {
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        for (let i = 0; i < 3; i++) {
          const cx = W + 120 - ((s.timer * 0.4 + i * 190) % (W + 160));
          const cy = 48 + i * 44;
          ctx.beginPath();
          ctx.arc(cx, cy, 20, 0, Math.PI * 2);
          ctx.arc(cx + 18, cy - 6, 16, 0, Math.PI * 2);
          ctx.arc(cx + 34, cy, 18, 0, Math.PI * 2);
          ctx.fill();
        }
        s.vy += 0.27;
        s.py += s.vy;
        s.wingPhase = Math.max(0, s.wingPhase - 0.08);
        if (s.py > H - 18 || s.py < 14) return fail();

        const speed = 2.3 + Math.min(s.score * 0.08, 1.8);
        for (const obs of s.items.slice(0, 3)) {
          obs.x -= speed;
          if (obs.x < -36) {
            obs.x = W + 90;
            obs.y = 74 + Math.random() * 145;
            obs.gap = Math.max(76, 94 - s.score * 0.8);
            bumpScore(1);
          }
          const halfGap = (obs.gap || 92) / 2;
          ctx.fillStyle = '#2d6a54';
          ctx.fillRect(obs.x, 0, 30, obs.y - halfGap);
          ctx.fillRect(obs.x, obs.y + halfGap, 30, H - obs.y - halfGap);
          ctx.fillStyle = '#21523f';
          ctx.fillRect(obs.x - 4, obs.y - halfGap - 10, 38, 10);
          ctx.fillRect(obs.x - 4, obs.y + halfGap, 38, 10);
          if (obs.x < 123 && obs.x + 30 > 97 && Math.abs(s.py - obs.y) > halfGap - 11) {
            return fail();
          }
        }
        ctx.fillStyle = '#6da667';
        ctx.fillRect(0, H - 10, W, 10);
        ctx.save();
        ctx.translate(110, s.py);
        ctx.rotate(Math.max(-0.45, Math.min(0.6, s.vy * 0.07)));
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd966';
        ctx.beginPath();
        ctx.ellipse(-3, 2 - s.wingPhase * 7, 8, 5, -0.3 + s.wingPhase * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f29b2e';
        ctx.beginPath();
        ctx.moveTo(12, -3);
        ctx.lineTo(21, 1);
        ctx.lineTo(12, 5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(7, -4, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1a1917';
        ctx.beginPath();
        ctx.arc(8.5, -4, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // 43: Brick Break
      else if (num === 43) {
        if (keys.has('ArrowLeft') || keys.has('KeyA')) s.pointerX = Math.max(42, s.pointerX - 7);
        if (keys.has('ArrowRight') || keys.has('KeyD')) s.pointerX = Math.min(W - 42, s.pointerX + 7);
        s.px += (Math.max(42, Math.min(W - 42, s.pointerX)) - s.px) * 0.32;
        s.bx += s.vx;
        s.by += s.vy;
        if (s.bx < 10) {
          s.bx = 10;
          s.vx = Math.abs(s.vx);
        } else if (s.bx > W - 10) {
          s.bx = W - 10;
          s.vx = -Math.abs(s.vx);
        }
        if (s.by < 10) {
          s.by = 10;
          s.vy = Math.abs(s.vy);
        }
        for (const b of s.bricks) {
          if (!b.alive) continue;
          ctx.fillStyle = b.c;
          ctx.beginPath();
          ctx.roundRect(b.x, b.y, b.w, b.h, 4);
          ctx.fill();
          if (s.bx + 9 > b.x && s.bx - 9 < b.x + b.w && s.by + 9 > b.y && s.by - 9 < b.y + b.h) {
            b.alive = false;
            const overlapX = Math.min(s.bx + 9 - b.x, b.x + b.w - (s.bx - 9));
            const overlapY = Math.min(s.by + 9 - b.y, b.y + b.h - (s.by - 9));
            if (overlapX < overlapY) s.vx *= -1;
            else s.vy *= -1;
            bumpScore(1);
            break;
          }
        }
        if (s.bricks.every((b: any) => !b.alive)) {
          s.bricks.forEach((b: any) => (b.alive = true));
          playSound('win', mutedRef.current);
        }
        if (s.by + 10 > H - 28 && s.by < H - 10 && Math.abs(s.bx - s.px) < 46 && s.vy > 0) {
          const offset = (s.bx - s.px) / 42;
          s.vx = Math.max(-5.2, Math.min(5.2, offset * 4.5));
          s.vy = -Math.min(6.4, Math.abs(s.vy) * 1.02);
          s.by = H - 38;
        }
        if (s.by > H + 12) return fail();
        ctx.fillStyle = '#1a1917';
        ctx.beginPath();
        ctx.roundRect(s.px - 42, H - 28, 84, 12, 6);
        ctx.fill();
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.arc(s.bx, s.by, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      // 44: Little Snake
      else if (num === 44) {
        for (let r = 0; r < 15; r++) {
          for (let c = 0; c < 24; c++) {
            if ((r + c) % 2 === 0) {
              ctx.fillStyle = 'rgba(45,106,84,0.06)';
              ctx.fillRect(c * 20, r * 20, 20, 20);
            }
          }
        }
        const tickLimit = Math.max(4, 9 - Math.floor(s.score / 5));
        s.snakeTick++;
        if (s.snakeTick >= tickLimit) {
          s.snakeTick = 0;
          s.snakeDir = s.snakeNextDir;
          const head = {x: s.snake[0].x + s.snakeDir.x, y: s.snake[0].y + s.snakeDir.y};
          if (head.x < 0 || head.x >= 24 || head.y < 0 || head.y >= 15) return fail();
          if (s.snake.some((seg: any) => seg.x === head.x && seg.y === head.y)) return fail();
          s.snake.unshift(head);
          if (head.x === s.food.x && head.y === s.food.y) {
            bumpScore(1);
            s.food = spawnFood(s.snake);
          } else {
            s.snake.pop();
          }
        }
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.arc(s.food.x * 20 + 10, s.food.y * 20 + 10, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2d6a54';
        ctx.fillRect(s.food.x * 20 + 9, s.food.y * 20 + 1, 2, 4);
        s.snake.forEach((seg: any, i: number) => {
          ctx.fillStyle = i === 0 ? '#1e523e' : '#2d6a54';
          ctx.beginPath();
          ctx.roundRect(seg.x * 20 + 1.5, seg.y * 20 + 1.5, 17, 17, 5);
          ctx.fill();
          if (i === 0) {
            const ex1 = seg.x * 20 + 10 + s.snakeDir.x * 3 - s.snakeDir.y * 3.5;
            const ey1 = seg.y * 20 + 10 + s.snakeDir.y * 3 + s.snakeDir.x * 3.5;
            const ex2 = seg.x * 20 + 10 + s.snakeDir.x * 3 + s.snakeDir.y * 3.5;
            const ey2 = seg.y * 20 + 10 + s.snakeDir.y * 3 - s.snakeDir.x * 3.5;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ex1, ey1, 2.3, 0, Math.PI * 2);
            ctx.arc(ex2, ey2, 2.3, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }
      // 45: Dodge Dot
      else if (num === 45) {
        if (keys.has('ArrowLeft') || keys.has('KeyA')) s.pointerX = Math.max(14, s.pointerX - 6);
        if (keys.has('ArrowRight') || keys.has('KeyD')) s.pointerX = Math.min(W - 14, s.pointerX + 6);
        if (keys.has('ArrowUp') || keys.has('KeyW')) s.pointerY = Math.max(14, s.pointerY - 6);
        if (keys.has('ArrowDown') || keys.has('KeyS')) s.pointerY = Math.min(H - 14, s.pointerY + 6);
        s.px += (Math.max(14, Math.min(W - 14, s.pointerX)) - s.px) * 0.28;
        s.py += (Math.max(14, Math.min(H - 14, s.pointerY)) - s.py) * 0.28;

        const sec = Math.floor((performance.now() - s.startTime) / 1000);
        if (sec > s.lastSec) {
          s.lastSec = sec;
          setScoreExact(sec);
        }
        if (sec - s.lastDodgeSpawn >= 8 && s.items.length < 9) {
          s.lastDodgeSpawn = sec;
          s.items.push({
            x: s.px > W / 2 ? 30 : W - 30,
            y: s.py > H / 2 ? 30 : H - 30,
            vx: (s.px > W / 2 ? 1 : -1) * (2.1 + Math.random() * 0.9),
            vy: (Math.random() < 0.5 ? 1 : -1) * (2.0 + Math.random() * 0.8),
            r: 12,
          });
        }
        for (const it of s.items) {
          it.x += it.vx;
          it.y += it.vy;
          if (it.x < 14 || it.x > W - 14) it.vx *= -1;
          if (it.y < 14 || it.y > H - 14) it.vy *= -1;
          if (Math.hypot(it.x - s.px, it.y - s.py) < 22) return fail();
          ctx.fillStyle = '#e04626';
          ctx.beginPath();
          ctx.arc(it.x, it.y, 12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#2e6fa8';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.px, s.py, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // 46: Pocket Golf
      else if (num === 46) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        for (let gx = 0; gx < W; gx += 48) {
          ctx.fillRect(gx, 0, 24, H);
        }
        ctx.strokeStyle = '#2b5e3b';
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, W - 10, H - 10);

        ctx.fillStyle = '#182b1e';
        ctx.beginPath();
        ctx.arc(s.holeX, s.holeY, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.holeX, s.holeY);
        ctx.lineTo(s.holeX, s.holeY - 38);
        ctx.stroke();
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.moveTo(s.holeX, s.holeY - 38);
        ctx.lineTo(s.holeX + 18, s.holeY - 31 + Math.sin(s.timer * 0.1) * 2);
        ctx.lineTo(s.holeX, s.holeY - 24);
        ctx.closePath();
        ctx.fill();

        if (s.aiming && !s.golfShot) {
          const dx = s.bx - s.aimX;
          const dy = s.by - s.aimY;
          const dist = Math.min(130, Math.hypot(dx, dy));
          const angle = Math.atan2(dy, dx);
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.moveTo(s.bx, s.by);
          ctx.lineTo(s.bx + Math.cos(angle) * dist * 1.15, s.by + Math.sin(angle) * dist * 1.15);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        if (s.golfShot) {
          s.bx += s.vx;
          s.by += s.vy;
          s.vx *= 0.974;
          s.vy *= 0.974;
          if (s.bx < 20 || s.bx > W - 20) {
            s.vx *= -0.85;
            s.bx = Math.max(20, Math.min(W - 20, s.bx));
            playSound('click', mutedRef.current);
          }
          if (s.by < 20 || s.by > H - 20) {
            s.vy *= -0.85;
            s.by = Math.max(20, Math.min(H - 20, s.by));
            playSound('click', mutedRef.current);
          }
          if (Math.hypot(s.bx - s.holeX, s.by - s.holeY) < 17) {
            playSound('win', mutedRef.current);
            bumpScore(1, false);
            s.golfShot = false;
            s.vx = 0;
            s.vy = 0;
            s.bx = 76;
            s.by = 80 + Math.random() * 140;
            s.holeX = 300 + Math.random() * 125;
            s.holeY = 65 + Math.random() * 170;
          } else if (Math.hypot(s.vx, s.vy) < 0.14) {
            s.golfShot = false;
            s.vx = 0;
            s.vy = 0;
          }
        }
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.bx, s.by, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // 47: Hoop Shot
      else if (num === 47) {
        const rimLeft = 365;
        const rimRight = 411;
        const rimY = s.holeY;
        const boardX = rimRight + 6;
        ctx.fillStyle = '#d4a373';
        ctx.fillRect(0, H - 24, W, 24);
        ctx.fillStyle = '#5c4b3c';
        ctx.fillRect(boardX + 6, rimY - 12, 8, H - (rimY - 12) - 24);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2;
        ctx.fillRect(boardX, rimY - 46, 8, 66);
        ctx.strokeRect(boardX, rimY - 46, 8, 66);
        ctx.strokeStyle = s.swishFlash > 0 ? '#2d6a54' : 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rimLeft + 4, rimY + 2);
        ctx.lineTo(rimLeft + 12, rimY + 34);
        ctx.moveTo(rimRight - 4, rimY + 2);
        ctx.lineTo(rimRight - 12, rimY + 34);
        ctx.moveTo(rimLeft + 16, rimY + 2);
        ctx.lineTo(rimRight - 14, rimY + 34);
        ctx.moveTo(rimRight - 16, rimY + 2);
        ctx.lineTo(rimLeft + 14, rimY + 34);
        ctx.stroke();
        ctx.strokeStyle = '#e04626';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(rimLeft, rimY);
        ctx.lineTo(rimRight, rimY);
        ctx.stroke();
        if (s.swishFlash > 0) s.swishFlash--;

        if (s.aiming && !s.golfShot) {
          const rawDx = s.bx - s.aimX;
          const rawDy = s.by - s.aimY;
          const mag = Math.min(135, Math.hypot(rawDx, rawDy));
          const ang = Math.atan2(rawDy, rawDx);
          const vx0 = Math.cos(ang) * mag * 0.088;
          const vy0 = Math.sin(ang) * mag * 0.088;
          ctx.fillStyle = 'rgba(26,25,23,0.45)';
          for (let t = 4; t <= 40; t += 4) {
            const px = s.bx + vx0 * t;
            const py = s.by + vy0 * t + 0.5 * 0.28 * t * t;
            if (py > H - 20 || px > W) break;
            ctx.beginPath();
            ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (s.golfShot) {
          s.prevBy = s.by;
          s.vy += 0.28;
          s.bx += s.vx;
          s.by += s.vy;
          if (s.bx + 12 >= boardX && s.bx - 12 <= boardX + 10 && s.by >= rimY - 46 && s.by <= rimY + 20 && s.vx > 0) {
            s.vx *= -0.58;
            s.bx = boardX - 12;
          }
          if (s.prevBy < rimY && s.by >= rimY && s.vy > 0 && s.bx > rimLeft + 3 && s.bx < rimRight - 3) {
            s.swishFlash = 24;
            playSound('win', mutedRef.current);
            bumpScore(1, false);
            s.golfShot = false;
            s.bx = 88;
            s.by = 215;
            s.holeY = 92 + Math.random() * 88;
          } else if (s.by > H - 10 || s.bx > W + 30 || s.bx < -30) {
            s.golfShot = false;
            s.bx = 88;
            s.by = 215;
          }
        }
        ctx.fillStyle = '#e88238';
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.bx, s.by, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(s.bx - 11, s.by);
        ctx.lineTo(s.bx + 11, s.by);
        ctx.moveTo(s.bx, s.by - 11);
        ctx.lineTo(s.bx, s.by + 11);
        ctx.stroke();
      }
      // 48: One Jump
      else if (num === 48) {
        s.groundScroll = (s.groundScroll + 3.2 + Math.min(s.score * 0.09, 2.4)) % 32;
        s.vy += 0.5;
        s.py += s.vy;
        if (s.py >= H - 46) {
          s.py = H - 46;
          s.vy = 0;
          s.grounded = true;
        }
        ctx.fillStyle = '#2c3a4b';
        ctx.fillRect(0, H - 30, W, 30);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        for (let gx = -s.groundScroll; gx < W; gx += 32) {
          ctx.fillRect(gx, H - 22, 16, 4);
        }
        const speed = 3.2 + Math.min(s.score * 0.09, 2.4);
        for (const obs of s.items) {
          obs.x -= speed;
          if (obs.x < -36) {
            const maxX = Math.max(...s.items.map((o: any) => o.x));
            obs.x = Math.max(W + 30, maxX + 165 + Math.random() * 110);
            obs.h = 26 + Math.floor(Math.random() * 18);
            obs.r = Math.random() > 0.65 ? 32 : 20;
            bumpScore(1);
          }
          const oh = obs.h || 32;
          const ow = obs.r || 20;
          ctx.fillStyle = '#e04626';
          ctx.beginPath();
          ctx.roundRect(obs.x, H - 30 - oh, ow, oh, 4);
          ctx.fill();
          if (obs.x < 120 && obs.x + ow > 98 && s.py + 15 > H - 30 - oh + 4) {
            return fail();
          }
        }
        ctx.fillStyle = '#1a1917';
        ctx.beginPath();
        ctx.roundRect(96, s.py - 14, 24, 28, 6);
        ctx.fill();
        ctx.fillStyle = '#8ce0d2';
        ctx.fillRect(108, s.py - 8, 9, 6);
        const legOff = s.grounded ? Math.sin(s.timer * 0.35) * 4 : 3;
        ctx.fillStyle = '#1a1917';
        ctx.fillRect(99 + legOff, s.py + 13, 6, 4);
        ctx.fillRect(111 - legOff, s.py + 13, 6, 4);
      }
      // 49: Star Blaster
      else if (num === 49) {
        for (const st of s.stars) {
          const alpha = 0.45 + 0.45 * Math.sin(s.timer * 0.05 + st.phase);
          ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
        if (keys.has('ArrowLeft') || keys.has('KeyA')) s.pointerX = Math.max(22, s.pointerX - 6);
        if (keys.has('ArrowRight') || keys.has('KeyD')) s.pointerX = Math.min(W - 22, s.pointerX + 6);
        s.px += (Math.max(22, Math.min(W - 22, s.pointerX)) - s.px) * 0.28;
        s.fireCd++;
        if (s.fireCd > 13) {
          s.fireCd = 0;
          s.bullets.push({x: s.px, y: H - 52});
        }
        s.bullets = s.bullets.filter((b: any) => b.y > -12);
        for (const b of s.bullets) {
          b.y -= 7.5;
          ctx.fillStyle = '#ffd966';
          ctx.beginPath();
          ctx.roundRect(b.x - 2.5, b.y, 5, 13, 2);
          ctx.fill();
        }
        for (const m of s.items) {
          m.y += m.vy + Math.min(s.score * 0.04, 1.8);
          m.rot += 0.03;
          if (m.y > H + 24) {
            m.y = -24;
            m.x = 34 + Math.random() * (W - 68);
          }
          if (Math.hypot(m.x - s.px, m.y - (H - 36)) < m.r + 12) {
            return fail();
          }
          for (const b of s.bullets) {
            if (Math.hypot(b.x - m.x, b.y - m.y) < m.r + 4) {
              spawnParticles(m.x, m.y, '#e04626', 8);
              m.y = -28;
              m.x = 34 + Math.random() * (W - 68);
              b.y = -50;
              bumpScore(1);
            }
          }
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(m.rot);
          ctx.fillStyle = '#c84c31';
          ctx.strokeStyle = '#ff9c80';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let k = 0; k < 7; k++) {
            const ang = (k / 7) * Math.PI * 2;
            const rad = m.r * (k % 2 === 0 ? 1.0 : 0.78);
            const mx = Math.cos(ang) * rad;
            const my = Math.sin(ang) * rad;
            if (k === 0) ctx.moveTo(mx, my);
            else ctx.lineTo(mx, my);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        s.particles = s.particles.filter((p: StarParticle) => p.life > 0);
        for (const p of s.particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.05;
          ctx.fillStyle = `rgba(255,217,102,${Math.max(0, p.life).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#8ce0d2';
        ctx.beginPath();
        ctx.moveTo(s.px, H - 54);
        ctx.lineTo(s.px - 17, H - 22);
        ctx.lineTo(s.px, H - 29);
        ctx.lineTo(s.px + 17, H - 22);
        ctx.closePath();
        ctx.fill();
      }
      // 50: Falling Down
      else if (num === 50) {
        const riseSpeed = 1.25 + Math.min(s.score * 0.045, 2.2);
        const ballR = 11;
        const prevPy = s.py;
        let moveX = 0;
        if (keys.has('ArrowLeft') || keys.has('KeyA')) moveX -= 5.2;
        if (keys.has('ArrowRight') || keys.has('KeyD')) moveX += 5.2;
        if (moveX !== 0) {
          s.px += moveX;
          s.pointerX = s.px;
        } else if (s.pointerActive) {
          s.px += (s.pointerX - s.px) * 0.25;
        }
        s.px = Math.max(ballR, Math.min(W - ballR, s.px));
        s.vy = Math.min(6.4, s.vy + 0.42);
        s.py += s.vy;
        ctx.fillStyle = '#e04626';
        ctx.fillRect(0, 0, W, 6);
        let landed = false;
        for (const p of s.platforms as FallPlatform[]) {
          p.y -= riseSpeed;
          ctx.fillStyle = '#2c3a4b';
          ctx.fillRect(0, p.y, p.gapX, 12);
          ctx.fillRect(p.gapX + p.gapW, p.y, W - (p.gapX + p.gapW), 12);
          if (!p.passed && s.py - ballR > p.y + 12) {
            p.passed = true;
            bumpScore(1);
          }
          const inGap = s.px > p.gapX + ballR * 0.45 && s.px < p.gapX + p.gapW - ballR * 0.45;
          if (!inGap && prevPy + ballR <= p.y + 6 && s.py + ballR >= p.y && s.vy >= 0) {
            s.py = p.y - ballR;
            s.vy = 0;
            landed = true;
          }
        }
        if (landed) s.py -= riseSpeed;
        if (s.py > H - ballR) {
          s.py = H - ballR;
          s.vy = 0;
        }
        if (s.platforms.length > 0 && s.platforms[0].y < -16) {
          s.platforms.shift();
          const lastY = s.platforms[s.platforms.length - 1].y;
          const gapW = Math.max(60, 94 - s.score * 0.9);
          s.platforms.push({
            y: Math.max(H + 14, lastY + 56),
            gapX: 24 + Math.random() * (W - 48 - gapW),
            gapW,
            passed: false,
          });
        }
        if (s.py - ballR <= 6) return fail();
        ctx.fillStyle = '#e04626';
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.px, s.py, ballR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // 51: Mini Hockey (Authentic Air Hockey with mallet, friction & goal nets!)
      else if (num === 51) {
        const goalTop = 94;
        const goalBot = 206;
        const malletR = 20;
        const puckR = 12;

        // Rink markings
        ctx.strokeStyle = '#6da6c8';
        ctx.lineWidth = 3;
        ctx.strokeRect(4, 4, W - 8, H - 8);
        ctx.beginPath();
        ctx.moveTo(W / 2, 4);
        ctx.lineTo(W / 2, H - 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, 40, 0, Math.PI * 2);
        ctx.stroke();
        // Goal creases
        ctx.fillStyle = 'rgba(224,70,38,0.16)';
        ctx.fillRect(0, goalTop, 10, goalBot - goalTop);
        ctx.strokeStyle = '#e04626';
        ctx.beginPath();
        ctx.arc(0, H / 2, 56, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(46,111,168,0.16)';
        ctx.fillRect(W - 10, goalTop, 10, goalBot - goalTop);
        ctx.strokeStyle = '#2e6fa8';
        ctx.beginPath();
        ctx.arc(W, H / 2, 56, Math.PI / 2, -Math.PI / 2);
        ctx.stroke();

        // Player mallet constrained to left half
        s.prevPx = s.px;
        s.prevPy = s.py;
        const tx = Math.max(malletR + 8, Math.min(W / 2 - malletR - 4, s.pointerX));
        const ty = Math.max(malletR + 8, Math.min(H - malletR - 8, s.pointerY));
        s.px += (tx - s.px) * 0.35;
        s.py += (ty - s.py) * 0.35;
        const mvx = s.px - s.prevPx;
        const mvy = s.py - s.prevPy;

        // AI mallet on right half
        const prevAiX = s.aiX;
        const prevAiY = s.aiY;
        const targetAiX = s.bx > W / 2 ? Math.min(W - 44, s.bx + 10) : W - 56;
        const targetAiY = Math.max(malletR + 12, Math.min(H - malletR - 12, s.by));
        s.aiX += (targetAiX - s.aiX) * 0.08;
        s.aiY += (targetAiY - s.aiY) * 0.1;
        const aivx = s.aiX - prevAiX;
        const aivy = s.aiY - prevAiY;

        // Puck physics
        s.bx += s.vx;
        s.by += s.vy;
        s.vx *= 0.992;
        s.vy *= 0.992;

        if (s.by < puckR + 6) {
          s.by = puckR + 6;
          s.vy = Math.abs(s.vy) * 0.9;
        } else if (s.by > H - puckR - 6) {
          s.by = H - puckR - 6;
          s.vy = -Math.abs(s.vy) * 0.9;
        }
        const inGoalY = s.by > goalTop && s.by < goalBot;
        if (s.bx < puckR + 6) {
          if (inGoalY) {
            s.aiScore += 1;
            setAiScore(s.aiScore);
            playSound('error', mutedRef.current);
            s.bx = W * 0.38;
            s.by = H / 2;
            s.vx = 0;
            s.vy = 0;
          } else {
            s.bx = puckR + 6;
            s.vx = Math.abs(s.vx) * 0.9;
          }
        }
        if (s.bx > W - puckR - 6) {
          if (inGoalY) {
            playSound('win', mutedRef.current);
            bumpScore(1, false);
            s.bx = W * 0.62;
            s.by = H / 2;
            s.vx = 0;
            s.vy = 0;
          } else {
            s.bx = W - puckR - 6;
            s.vx = -Math.abs(s.vx) * 0.9;
          }
        }

        // Mallet collisions
        const collideMallet = (mx: number, my: number, vxM: number, vyM: number) => {
          const dx = s.bx - mx;
          const dy = s.by - my;
          const d = Math.hypot(dx, dy);
          if (d < malletR + puckR && d > 0.01) {
            const nx = dx / d;
            const ny = dy / d;
            s.bx = mx + nx * (malletR + puckR + 1);
            s.by = my + ny * (malletR + puckR + 1);
            const hitSpd = Math.hypot(vxM, vyM);
            s.vx = Math.max(-9, Math.min(9, nx * (3.8 + hitSpd * 0.7) + vxM * 0.45));
            s.vy = Math.max(-9, Math.min(9, ny * (3.8 + hitSpd * 0.7) + vyM * 0.45));
            playSound('click', mutedRef.current);
          }
        };
        collideMallet(s.px, s.py, mvx, mvy);
        collideMallet(s.aiX, s.aiY, aivx, aivy);

        // Draw mallets + puck
        ctx.fillStyle = '#e04626';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.px, s.py, malletR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#2e6fa8';
        ctx.beginPath();
        ctx.arc(s.aiX, s.aiY, malletR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#1a1917';
        ctx.beginPath();
        ctx.arc(s.bx, s.by, puckR, 0, Math.PI * 2);
        ctx.fill();
      }
      // 52: Traffic Dash (3-lane car dodger with shoulders, scrolling stripes & smooth steering)
      else if (num === 52) {
        const lanes = [W * 0.27, W * 0.5, W * 0.73];
        s.roadScroll = (s.roadScroll + 4.2 + Math.min(s.score * 0.12, 3.2)) % 36;
        // Grass shoulders
        ctx.fillStyle = '#4e8a5e';
        ctx.fillRect(0, 0, W * 0.14, H);
        ctx.fillRect(W * 0.86, 0, W * 0.14, H);
        ctx.fillStyle = '#f4efe6';
        ctx.fillRect(W * 0.14, 0, 4, H);
        ctx.fillRect(W * 0.86 - 4, 0, 4, H);
        // Scrolling dashed dividers
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        for (let y = -36 + s.roadScroll; y < H; y += 36) {
          ctx.fillRect(W * 0.385 - 2, y, 4, 20);
          ctx.fillRect(W * 0.615 - 2, y, 4, 20);
        }
        s.carX += (lanes[s.lane] - s.carX) * 0.26;

        const drawCar = (x: number, y: number, color: string, isPlayer: boolean) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.roundRect(x - 19, y - 28, 38, 56, 8);
          ctx.fill();
          ctx.fillStyle = '#1f2b38';
          ctx.beginPath();
          ctx.roundRect(x - 13, y - (isPlayer ? 13 : 10), 26, 20, 4);
          ctx.fill();
          // Lights
          ctx.fillStyle = isPlayer ? '#ffd966' : '#ff6b57';
          ctx.fillRect(x - 15, isPlayer ? y - 28 : y + 23, 8, 5);
          ctx.fillRect(x + 7, isPlayer ? y - 28 : y + 23, 8, 5);
        };

        for (const obs of s.items) {
          obs.y += obs.speed + Math.min(s.score * 0.08, 2.8);
          if (obs.y > H + 46) {
            obs.y = -50 - Math.random() * 80;
            obs.x = lanes[Math.floor(Math.random() * 3)];
            bumpScore(1);
          }
          if (Math.abs(obs.x - s.carX) < 30 && Math.abs(obs.y - (H - 54)) < 46) {
            return fail();
          }
          drawCar(obs.x, obs.y, obs.color, false);
        }
        drawCar(s.carX, H - 54, '#e04626', true);
      }
      // 53: Bounce Box (Paddle ball bouncing off walls to smash orbs inside box!)
      else if (num === 53) {
        if (keys.has('ArrowLeft') || keys.has('KeyA')) s.pointerX = Math.max(44, s.pointerX - 7);
        if (keys.has('ArrowRight') || keys.has('KeyD')) s.pointerX = Math.min(W - 44, s.pointerX + 7);
        s.px += (Math.max(44, Math.min(W - 44, s.pointerX)) - s.px) * 0.32;
        s.bx += s.vx;
        s.by += s.vy;
        if (s.bx < 12) {
          s.bx = 12;
          s.vx = Math.abs(s.vx);
        } else if (s.bx > W - 12) {
          s.bx = W - 12;
          s.vx = -Math.abs(s.vx);
        }
        if (s.by < 12) {
          s.by = 12;
          s.vy = Math.abs(s.vy);
        }
        if (s.by + 10 > H - 28 && s.by < H - 10 && Math.abs(s.bx - s.px) < 48 && s.vy > 0) {
          const offset = (s.bx - s.px) / 44;
          s.vx = Math.max(-5.2, Math.min(5.2, offset * 4.5));
          s.vy = -Math.min(6.2, Math.abs(s.vy) * 1.01);
          s.by = H - 38;
          playSound('click', mutedRef.current);
        }
        if (s.by > H + 12) return fail();

        // Target orbs inside the box
        for (const orb of s.bounceOrbs) {
          if (Math.hypot(s.bx - orb.x, s.by - orb.y) < orb.r + 10) {
            spawnParticles(orb.x, orb.y, orb.color, 6);
            bumpScore(1);
            orb.x = 46 + Math.random() * (W - 92);
            orb.y = 40 + Math.random() * 155;
            orb.color = ['#d99b26', '#2d6a54', '#2e6fa8', '#7c55a8'][Math.floor(Math.random() * 4)];
          }
          ctx.fillStyle = orb.color;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.arc(orb.x - 4, orb.y - 4, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        s.particles = s.particles.filter((p: StarParticle) => p.life > 0);
        for (const p of s.particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.06;
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = '#1a1917';
        ctx.beginPath();
        ctx.roundRect(s.px - 44, H - 28, 88, 12, 6);
        ctx.fill();
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.arc(s.bx, s.by, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      // 54: Stair Jumper (Authentic vertical climber with crumbling falling stairs!)
      else if (num === 54) {
        if (keys.has('ArrowLeft') || keys.has('KeyA')) s.pointerX = Math.max(16, s.pointerX - 6.5);
        if (keys.has('ArrowRight') || keys.has('KeyD')) s.pointerX = Math.min(W - 16, s.pointerX + 6.5);
        s.px += (Math.max(16, Math.min(W - 16, s.pointerX)) - s.px) * 0.25;
        s.prevPy = s.py;
        s.vy += 0.34;
        s.py += s.vy;

        // Scroll world down when climbing above mid-screen
        if (s.py < 120) {
          const shift = 120 - s.py;
          s.py = 120;
          for (const st of s.stairs as StairPlatform[]) {
            st.y += shift;
          }
        }

        for (const st of s.stairs as StairPlatform[]) {
          if (st.crumble > 0) {
            st.crumble += 1;
            if (st.crumble > 22) st.falling = true;
          }
          if (st.falling) {
            st.vy += 0.3;
            st.y += st.vy;
          }
          // Bounce when landing from above
          if (
            !st.falling &&
            s.vy > 0 &&
            s.prevPy + 12 <= st.y + 8 &&
            s.py + 12 >= st.y &&
            s.px > st.x - 10 &&
            s.px < st.x + st.w + 10
          ) {
            s.vy = -8.6;
            s.py = st.y - 12;
            st.crumble = Math.max(1, st.crumble);
            if (!st.scored) {
              st.scored = true;
              bumpScore(1);
            } else {
              playSound('pop', mutedRef.current);
            }
          }
          const shake = st.crumble > 0 && !st.falling ? (Math.sin(s.timer * 1.4) * 2.5) : 0;
          ctx.fillStyle = st.falling ? '#b85c4b' : st.crumble > 0 ? '#d99b26' : '#2d6a54';
          ctx.beginPath();
          ctx.roundRect(st.x + shake, st.y, st.w, 12, 5);
          ctx.fill();
        }

        // Recycle fallen stairs back at the top
        for (const st of s.stairs as StairPlatform[]) {
          if (st.y > H + 26) {
            const minY = Math.min(...(s.stairs as StairPlatform[]).map((o) => (o.falling ? 999 : o.y)));
            st.x = 32 + Math.random() * (W - 140);
            st.y = Math.min(0, minY) - 44 - Math.random() * 14;
            st.w = Math.max(58, 76 - Math.floor(s.score / 8) * 3);
            st.crumble = 0;
            st.falling = false;
            st.vy = 0;
            st.scored = false;
          }
        }

        if (s.py > H + 20) return fail();

        // Player jumper character
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.arc(s.px, s.py, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(s.px - 4, s.py - 3, 2.5, 0, Math.PI * 2);
        ctx.arc(s.px + 4, s.py - 3, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // 55: Ring Flyer (Mini airplane flying through glowing golden rings!)
      else if (num === 55) {
        if (keys.has('ArrowUp') || keys.has('KeyW')) s.pointerY = Math.max(24, s.pointerY - 6);
        if (keys.has('ArrowDown') || keys.has('KeyS')) s.pointerY = Math.min(H - 24, s.pointerY + 6);
        const tilt = (s.pointerY - s.py) * 0.04;
        s.py += (Math.max(22, Math.min(H - 22, s.pointerY)) - s.py) * 0.14;
        const speed = 2.7 + Math.min(s.score * 0.1, 2.5);

        // Clouds
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        for (let i = 0; i < 3; i++) {
          const cx = W + 100 - ((s.timer * 0.7 + i * 210) % (W + 180));
          ctx.beginPath();
          ctx.arc(cx, 52 + i * 74, 18, 0, Math.PI * 2);
          ctx.arc(cx + 16, 46 + i * 74, 14, 0, Math.PI * 2);
          ctx.fill();
        }

        // Back half of rings
        for (const r of s.items) {
          r.x -= speed;
          if (r.x < -30) {
            if (!r.passed) return fail();
            r.x = W + 100 + Math.random() * 50;
            r.y = 58 + Math.random() * (H - 116);
            r.r = Math.max(30, 42 - s.score * 0.6);
            r.passed = false;
          }
          if (!r.passed && Math.abs(r.x - 108) < 12 && Math.abs(s.py - r.y) < r.r - 4) {
            r.passed = true;
            bumpScore(1);
          }
          ctx.strokeStyle = r.passed ? '#2d6a54' : '#d99b26';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.ellipse(r.x, r.y, 12, r.r, 0, Math.PI / 2, Math.PI * 1.5);
          ctx.stroke();
        }

        // Mini paper airplane
        ctx.save();
        ctx.translate(108, s.py);
        ctx.rotate(Math.max(-0.45, Math.min(0.45, tilt)));
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(-14, -12);
        ctx.lineTo(-8, 0);
        ctx.lineTo(-14, 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f8e6df';
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(-10, -4);
        ctx.lineTo(-8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Front half of rings (creates fly-through depth!)
        for (const r of s.items) {
          ctx.strokeStyle = r.passed ? '#469e7d' : '#ffd25a';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.ellipse(r.x, r.y, 12, r.r, 0, -Math.PI / 2, Math.PI / 2);
          ctx.stroke();
        }
      }
      // 56: Target Pop (Aim & shoot marbles at stationary bullseye targets!)
      else if (num === 56) {
        // Launcher base aiming at cursor
        const ang = Math.atan2(s.pointerY - (H - 22), s.pointerX - W / 2);
        ctx.strokeStyle = 'rgba(26,25,23,0.28)';
        ctx.setLineDash([4, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(W / 2, H - 22);
        ctx.lineTo(W / 2 + Math.cos(ang) * 90, H - 22 + Math.sin(ang) * 90);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.save();
        ctx.translate(W / 2, H - 22);
        ctx.rotate(ang);
        ctx.fillStyle = '#1a1917';
        ctx.fillRect(-6, -8, 28, 16);
        ctx.restore();

        // Marbles in flight
        s.bullets = s.bullets.filter((b: any) => b.y > -20 && b.x > -20 && b.x < W + 20);
        for (const b of s.bullets) {
          b.x += b.vx;
          b.y += b.vy;
          for (const t of s.targets) {
            if (!t.alive) continue;
            const d = Math.hypot(b.x - t.x, b.y - t.y);
            if (d < t.r + 6) {
              t.alive = false;
              b.y = -100;
              spawnParticles(t.x, t.y, '#e04626', 8);
              bumpScore(d < 10 ? 2 : 1);
            }
          }
          ctx.fillStyle = '#2e6fa8';
          ctx.beginPath();
          ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        // Stationary bullseyes
        for (const t of s.targets) {
          if (!t.alive) continue;
          ctx.fillStyle = '#e04626';
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#e04626';
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r * 0.32, 0, Math.PI * 2);
          ctx.fill();
        }
        if (s.targets.every((t: any) => !t.alive)) {
          s.targets = makeTargetWave();
          playSound('win', mutedRef.current);
        }
        s.particles = s.particles.filter((p: StarParticle) => p.life > 0);
        for (const p of s.particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.06;
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      // 57: Push Away (Keep ball away from red corner danger zone!)
      else if (num === 57) {
        const sec = Math.floor((performance.now() - s.startTime) / 1000);
        if (sec > s.lastSec) {
          s.lastSec = sec;
          setScoreExact(sec);
        }
        const zoneR = Math.min(118, 86 + sec * 0.9);
        const corners = [
          {x: 0, y: H},
          {x: W, y: H},
          {x: 0, y: 0},
          {x: W, y: 0},
        ];
        const danger = corners[0];

        // Red danger corner
        ctx.fillStyle = 'rgba(224,70,38,0.22)';
        ctx.beginPath();
        ctx.arc(danger.x, danger.y, zoneR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e04626';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Gentle pull toward danger corner
        const pdx = danger.x - s.bx;
        const pdy = danger.y - s.by;
        const pdist = Math.max(1, Math.hypot(pdx, pdy));
        s.vx += (pdx / pdist) * (0.095 + Math.min(sec * 0.004, 0.09));
        s.vy += (pdy / pdist) * (0.095 + Math.min(sec * 0.004, 0.09));

        // Player pusher repels ball smoothly when nearby
        s.px += (s.pointerX - s.px) * 0.35;
        s.py += (s.pointerY - s.py) * 0.35;
        const rdx = s.bx - s.px;
        const rdy = s.by - s.py;
        const rdist = Math.hypot(rdx, rdy);
        if (rdist < 42 && rdist > 0.1) {
          const force = (42 - rdist) * 0.11;
          s.vx += (rdx / rdist) * force;
          s.vy += (rdy / rdist) * force;
          if (s.timer % 8 === 0) playSound('tick', mutedRef.current);
        }

        s.vx *= 0.97;
        s.vy *= 0.97;
        s.bx += s.vx;
        s.by += s.vy;
        if (s.bx < 16 || s.bx > W - 16) {
          s.vx *= -0.8;
          s.bx = Math.max(16, Math.min(W - 16, s.bx));
        }
        if (s.by < 16 || s.by > H - 16) {
          s.vy *= -0.8;
          s.by = Math.max(16, Math.min(H - 16, s.by));
        }
        if (Math.hypot(s.bx - danger.x, s.by - danger.y) < zoneR - 8) return fail();

        // Pusher ring
        ctx.strokeStyle = '#2e6fa8';
        ctx.lineWidth = 3;
        ctx.fillStyle = 'rgba(46,111,168,0.22)';
        ctx.beginPath();
        ctx.arc(s.px, s.py, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Target ball
        ctx.fillStyle = '#d99b26';
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(s.bx, s.by, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // 58: Keep It Up (Tap directly on the ball to juggle it off the floor!)
      else if (num === 58) {
        s.vy += 0.28 + Math.min(s.score * 0.008, 0.14);
        s.bx += s.vx;
        s.by += s.vy;
        s.spin += s.vx * 0.03;
        if (s.bx < 22 || s.bx > W - 22) {
          s.vx *= -0.86;
          s.bx = Math.max(22, Math.min(W - 22, s.bx));
        }
        if (s.by < 22) {
          s.by = 22;
          s.vy = Math.abs(s.vy) * 0.65;
        }
        if (s.by > H - 20) return fail();

        // Ground shadow
        const shadowScale = Math.max(0.25, s.by / H);
        ctx.fillStyle = 'rgba(26,25,23,0.16)';
        ctx.beginPath();
        ctx.ellipse(s.bx, H - 6, 28 * shadowScale, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Floor strip
        ctx.fillStyle = '#c8c1b4';
        ctx.fillRect(0, H - 5, W, 5);

        // Soccer/Beach ball
        ctx.save();
        ctx.translate(s.bx, s.by);
        ctx.rotate(s.spin);
        ctx.fillStyle = s.keepFlash > 0 ? '#ffd966' : '#ffffff';
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.arc(0, -11, 6, 0, Math.PI * 2);
        ctx.arc(-10, 7, 6, 0, Math.PI * 2);
        ctx.arc(10, 7, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (s.keepFlash > 0) s.keepFlash--;
      }
      // 59: Slice Rush (30s blade-swipe slicing flying geometric shapes in half!)
      else if (num === 59) {
        const rem = Math.max(0, 30 - (performance.now() - s.startTime) / 1000);
        if (rem <= 0) {
          s.alive = false;
          setStatus('over');
          playSound('win', mutedRef.current);
          return;
        }
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(`${Math.ceil(rem)}s`, W - 40, 24);

        s.sliceSpawnCd--;
        if (s.sliceSpawnCd <= 0) {
          s.sliceSpawnCd = Math.max(26, 48 - Math.floor(s.score / 5));
          const colors = ['#e04626', '#d99b26', '#2d6a54', '#52b5a8', '#e67e8b'];
          const kinds: Array<'circle' | 'square' | 'diamond'> = ['circle', 'square', 'diamond'];
          s.sliceShapes.push({
            x: 60 + Math.random() * (W - 120),
            y: H + 20,
            vx: (Math.random() - 0.5) * 3.4,
            vy: -8.6 - Math.random() * 2.2,
            r: 22,
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 0.09,
            color: colors[Math.floor(Math.random() * colors.length)],
            kind: kinds[Math.floor(Math.random() * kinds.length)],
            sliced: false,
            halfOffset: 0,
          });
        }

        s.sliceShapes = s.sliceShapes.filter((sh: SliceShape) => sh.y < H + 60);
        for (const sh of s.sliceShapes as SliceShape[]) {
          sh.vy += 0.21;
          sh.x += sh.vx;
          sh.y += sh.vy;
          sh.rot += sh.vrot;
          if (sh.sliced) {
            sh.halfOffset += 3.2;
            for (const dir of [-1, 1]) {
              ctx.save();
              ctx.translate(sh.x + dir * sh.halfOffset, sh.y);
              ctx.rotate(sh.rot + dir * 0.25);
              ctx.fillStyle = sh.color;
              ctx.beginPath();
              ctx.arc(0, 0, sh.r, dir < 0 ? Math.PI / 2 : -Math.PI / 2, dir < 0 ? Math.PI * 1.5 : Math.PI / 2);
              ctx.fill();
              ctx.restore();
            }
          } else {
            ctx.save();
            ctx.translate(sh.x, sh.y);
            ctx.rotate(sh.rot);
            ctx.fillStyle = sh.color;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            if (sh.kind === 'circle') {
              ctx.beginPath();
              ctx.arc(0, 0, sh.r, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else if (sh.kind === 'square') {
              ctx.fillRect(-sh.r * 0.85, -sh.r * 0.85, sh.r * 1.7, sh.r * 1.7);
              ctx.strokeRect(-sh.r * 0.85, -sh.r * 0.85, sh.r * 1.7, sh.r * 1.7);
            } else {
              ctx.beginPath();
              ctx.moveTo(0, -sh.r);
              ctx.lineTo(sh.r, 0);
              ctx.lineTo(0, sh.r);
              ctx.lineTo(-sh.r, 0);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
            ctx.restore();
          }
        }
        // Blade trail
        s.sliceTrail = s.sliceTrail.filter((pt: any) => pt.life > 0.05);
        for (let i = 1; i < s.sliceTrail.length; i++) {
          const a = s.sliceTrail[i - 1];
          const b = s.sliceTrail[i];
          ctx.strokeStyle = `rgba(255,255,255,${b.life.toFixed(2)})`;
          ctx.lineWidth = 4 * b.life;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          b.life -= 0.1;
        }
        if (s.sliceTrail[0]) s.sliceTrail[0].life -= 0.1;
      }
      // 60: One Screen Escape (Walls + patrolling guards + green exit door!)
      else {
        if (keys.has('ArrowLeft') || keys.has('KeyA')) s.pointerX = Math.max(16, s.pointerX - 4.5);
        if (keys.has('ArrowRight') || keys.has('KeyD')) s.pointerX = Math.min(W - 16, s.pointerX + 4.5);
        if (keys.has('ArrowUp') || keys.has('KeyW')) s.pointerY = Math.max(16, s.pointerY - 4.5);
        if (keys.has('ArrowDown') || keys.has('KeyS')) s.pointerY = Math.min(H - 16, s.pointerY + 4.5);

        const nextX = s.px + (Math.max(16, Math.min(W - 16, s.pointerX)) - s.px) * 0.25;
        const nextY = s.py + (Math.max(16, Math.min(H - 16, s.pointerY)) - s.py) * 0.25;
        const hitsWall = (x: number, y: number) =>
          s.escapeWalls.some(
            (w: any) => x + 11 > w.x && x - 11 < w.x + w.w && y + 11 > w.y && y - 11 < w.y + w.h,
          );
        if (!hitsWall(nextX, s.py)) s.px = nextX;
        if (!hitsWall(s.px, nextY)) s.py = nextY;

        // Walls
        ctx.fillStyle = '#2c3a4b';
        for (const w of s.escapeWalls) {
          ctx.beginPath();
          ctx.roundRect(w.x, w.y, w.w, w.h, 4);
          ctx.fill();
        }
        // Green exit door
        const door = s.escapeDoor;
        ctx.fillStyle = '#2d6a54';
        ctx.beginPath();
        ctx.roundRect(door.x, door.y, door.w, door.h, 6);
        ctx.fill();
        ctx.fillStyle = '#ffd966';
        ctx.beginPath();
        ctx.arc(door.x + 8, door.y + door.h / 2, 3.5, 0, Math.PI * 2);
        ctx.fill();

        if (
          s.px + 10 > door.x &&
          s.px - 10 < door.x + door.w &&
          s.py + 10 > door.y &&
          s.py - 10 < door.y + door.h
        ) {
          s.escapeStage += 1;
          const next = makeEscapeStage(s.escapeStage);
          s.escapeWalls = next.walls;
          s.escapeGuards = next.guards;
          s.escapeDoor = next.door;
          s.px = 34;
          s.py = H / 2;
          s.pointerX = 34;
          s.pointerY = H / 2;
          playSound('win', mutedRef.current);
          bumpScore(1, false);
        }

        // Patrolling guard blocks
        for (const g of s.escapeGuards as GuardBlock[]) {
          g.x += g.vx;
          g.y += g.vy;
          if (g.x < g.minX || g.x > g.maxX) g.vx *= -1;
          if (g.y < g.minY || g.y > g.maxY) g.vy *= -1;
          ctx.fillStyle = '#e04626';
          ctx.beginPath();
          ctx.roundRect(g.x, g.y, g.w, g.h, 5);
          ctx.fill();
          if (s.px + 9 > g.x && s.px - 9 < g.x + g.w && s.py + 9 > g.y && s.py - 9 < g.y + g.h) {
            return fail();
          }
        }
        // Player dot
        ctx.fillStyle = '#2e6fa8';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(s.px, s.py, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [num, status]);

  const toCanvasPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  return (
    <div className="w-full flex flex-col items-center gap-3 select-none">
      <div className="w-full max-w-[480px] flex items-center justify-between text-sm text-ink-muted tabular-nums">
        <span>
          {num === 45 || num === 57
            ? 'Sinh tồn'
            : num === 46
              ? 'Lỗ'
              : num === 51
                ? 'Tỉ số'
                : num === 54
                  ? 'Bậc'
                  : num === 55
                    ? 'Vòng'
                    : num === 58
                      ? 'Lần'
                      : num === 60
                        ? 'Màn'
                        : 'Điểm'}{' '}
          <strong className="text-ink font-mono">
            {num === 51 ? `${score} - ${aiScore}` : score}
            {num === 45 || num === 57 ? 's' : ''}
          </strong>
          {num === 46 && (
            <span className="ml-3">
              Gậy <strong className="text-ink font-mono">{strokes}</strong>
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={start}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Chơi lại
        </button>
      </div>

      <div className="relative w-full max-w-[480px] rounded-2xl overflow-hidden border border-hairline bg-[#f4efe6]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full h-auto block touch-none cursor-crosshair"
          onPointerMove={(e) => {
            const s = stateRef.current;
            if (!s) return;
            const pos = toCanvasPos(e);
            s.pointerX = pos.x;
            s.pointerY = pos.y;
            if (s.aiming) {
              s.aimX = pos.x;
              s.aimY = pos.y;
            }
            if (num === 59 && s.pointerActive && status === 'playing') {
              s.sliceTrail.push({x: pos.x, y: pos.y, life: 1});
              for (const sh of s.sliceShapes as SliceShape[]) {
                if (!sh.sliced && Math.hypot(pos.x - sh.x, pos.y - sh.y) < sh.r + 8) {
                  sh.sliced = true;
                  s.score += 1;
                  setScore(s.score);
                  onScoreRef.current(s.score, 'higher');
                  playSound('pop', mutedRef.current);
                }
              }
            }
          }}
          onPointerDown={(e) => {
            const s = stateRef.current;
            if (!s || status !== 'playing') return;
            const pos = toCanvasPos(e);
            s.pointerX = pos.x;
            s.pointerY = pos.y;
            s.pointerActive = true;
            if (num === 42) {
              s.vy = -5.6;
              s.wingPhase = 1;
              playSound('pop', mutedRef.current);
            } else if (num === 48) {
              if (s.grounded) {
                s.vy = -9.6;
                s.grounded = false;
                playSound('pop', mutedRef.current);
              }
            } else if ((num === 46 || num === 47) && !s.golfShot) {
              e.currentTarget.setPointerCapture(e.pointerId);
              s.aiming = true;
              s.aimX = pos.x;
              s.aimY = pos.y;
            } else if (num === 52) {
              s.lane = pos.x < W / 3 ? 0 : pos.x < (W * 2) / 3 ? 1 : 2;
            } else if (num === 56) {
              const ang = Math.atan2(pos.y - (H - 22), pos.x - W / 2);
              s.bullets.push({
                x: W / 2 + Math.cos(ang) * 20,
                y: H - 22 + Math.sin(ang) * 20,
                vx: Math.cos(ang) * 8.5,
                vy: Math.sin(ang) * 8.5,
              });
              playSound('click', mutedRef.current);
            } else if (num === 58) {
              if (Math.hypot(pos.x - s.bx, pos.y - s.by) < 42) {
                s.vy = -7.2;
                s.vx = (s.bx - pos.x) * 0.14;
                s.keepFlash = 8;
                s.score += 1;
                setScore(s.score);
                onScoreRef.current(s.score, 'higher');
                playSound('pop', mutedRef.current);
              }
            } else if (num === 59) {
              s.sliceTrail.push({x: pos.x, y: pos.y, life: 1});
              for (const sh of s.sliceShapes as SliceShape[]) {
                if (!sh.sliced && Math.hypot(pos.x - sh.x, pos.y - sh.y) < sh.r + 10) {
                  sh.sliced = true;
                  s.score += 1;
                  setScore(s.score);
                  onScoreRef.current(s.score, 'higher');
                  playSound('pop', mutedRef.current);
                }
              }
            }
          }}
          onPointerUp={() => {
            const s = stateRef.current;
            if (!s) return;
            s.pointerActive = false;
            if ((num === 46 || num === 47) && s.aiming && !s.golfShot) {
              const dx = s.bx - s.aimX;
              const dy = s.by - s.aimY;
              const dist = Math.hypot(dx, dy);
              s.aiming = false;
              if (dist > 8) {
                const clamped = Math.min(135, dist);
                const ang = Math.atan2(dy, dx);
                const scale = num === 46 ? 0.08 : 0.088;
                s.vx = Math.cos(ang) * clamped * scale;
                s.vy = Math.sin(ang) * clamped * scale;
                s.golfShot = true;
                if (num === 46) {
                  s.golfStrokes += 1;
                  setStrokes(s.golfStrokes);
                }
                playSound('click', mutedRef.current);
              }
            }
          }}
          onPointerCancel={() => {
            const s = stateRef.current;
            if (!s) return;
            s.pointerActive = false;
            s.aiming = false;
          }}
        />

        {status !== 'playing' && (
          <div className="absolute inset-0 bg-paper/85 flex flex-col items-center justify-center gap-3 text-center p-4">
            <p className="font-display text-2xl font-bold text-ink">
              {status === 'over'
                ? num === 45 || num === 57
                  ? `Sinh tồn: ${score} giây`
                  : `Điểm: ${score}`
                : 'Sẵn sàng chưa?'}
            </p>
            <button
              type="button"
              onClick={start}
              className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
            >
              {status === 'over' ? 'Chơi lại' : 'Bắt đầu'}
            </button>
          </div>
        )}
      </div>

      {num === 44 && (
        <div className="grid grid-cols-3 gap-1.5 w-36">
          <div />
          <button
            type="button"
            aria-label="Lên"
            onClick={() => setSnakeDirection(0, -1)}
            className="h-10 rounded-lg border border-hairline bg-surface hover:bg-surface-muted flex items-center justify-center text-ink cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Trái"
            onClick={() => setSnakeDirection(-1, 0)}
            className="h-10 rounded-lg border border-hairline bg-surface hover:bg-surface-muted flex items-center justify-center text-ink cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Xuống"
            onClick={() => setSnakeDirection(0, 1)}
            className="h-10 rounded-lg border border-hairline bg-surface hover:bg-surface-muted flex items-center justify-center text-ink cursor-pointer"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Phải"
            onClick={() => setSnakeDirection(1, 0)}
            className="h-10 rounded-lg border border-hairline bg-surface hover:bg-surface-muted flex items-center justify-center text-ink cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      <p className="text-xs text-ink-muted text-center">
        {num === 44
          ? 'Dùng phím mũi tên / WASD hoặc nút bên dưới để điều khiển rắn.'
          : num === 45
            ? 'Di chuyển chấm xanh né toàn bộ chấm đỏ bật nảy càng lâu càng tốt.'
            : num === 46
              ? 'Nhấn giữ và kéo ngược về sau để chỉnh lực, thả tay để đánh bóng vào lỗ.'
              : num === 47
                ? 'Kéo ngược để ngắm đường vòng cung chấm bi rồi thả tay ném vào rổ.'
                : num === 48
                  ? 'Chạm màn hình hoặc nhấn Space để nhảy qua chướng ngại khi chạm đất.'
                  : num === 49
                    ? 'Lái phi thuyền (chuột / mũi tên) né thiên thạch và tự động bắn vỡ.'
                    : num === 50
                      ? 'Di chuyển trái/phải để đưa bóng rơi qua khe hở trước khi bị ép lên trần.'
                      : num === 51
                        ? 'Kéo tay cầm đỏ gạt đĩa hockey lọt vào khung thành đối phương.'
                        : num === 52
                          ? 'Chạm làn trái/giữa/phải hoặc phím mũi tên để lách xe.'
                          : num === 53
                            ? 'Di chuyển thanh đỡ bóng nảy ăn toàn bộ các chấm mục tiêu.'
                            : num === 54
                              ? 'Di chuyển trái/phải nhảy lên các bậc thang trước khi chúng rơi.'
                              : num === 55
                                ? 'Điều khiển lên/xuống lái máy bay xuyên qua giữa các vòng sáng.'
                                : num === 56
                                  ? 'Chạm vào hướng bia mục tiêu để ngắm và bắn bi phá bia.'
                                  : num === 57
                                    ? 'Rê vòng xanh đẩy quả bóng tránh xa vùng đỏ nguy hiểm ở góc.'
                                    : num === 58
                                      ? 'Chạm trực tiếp vào quả bóng để tâng liên tục không cho rơi đất.'
                                      : num === 59
                                        ? 'Vuốt ngang màn hình chém đôi các hình khối bay lên trong 30 giây.'
                                        : num === 60
                                          ? 'Lách tường và khối đỏ tuần tra để chạm vào cửa xanh.'
                                          : 'Di chuyển chuột hoặc chạm kéo để điều khiển trong sân.'}
      </p>
    </div>
  );
}
