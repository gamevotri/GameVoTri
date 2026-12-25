import {useCallback, useEffect, useRef, useState} from 'react';
import {playSound} from '../lib/sound';
import {playBubblePop, playWoodblock} from '../lib/asmrAudio';
import {
  HitstopController,
  ParticlePool,
  roundRectPath,
  setupHiDpiCanvas,
  ShakeController,
} from '../lib/gameFx';
import type {MiniGameProps} from '../types';

interface Block {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  color: string;
  active: boolean;
  kind: 'wood' | 'stone' | 'target';
}

const CW = 520;
const CH = 312;
const GROUND_Y = 260;
const SLING_X = 96;
const SLING_Y = 206;
const BALL_R = 13;
const MAX_PULL = 78;
const POWER = 0.175;
const GRAVITY = 0.34;

function buildLevel(lvl: number): Block[] {
  const idx = lvl % 4;
  if (idx === 0) {
    return [
      {x: 332, y: GROUND_Y - 62, w: 22, h: 62, vx: 0, vy: 0, hp: 2, maxHp: 2, color: '#c4834b', active: true, kind: 'wood'},
      {x: 406, y: GROUND_Y - 62, w: 22, h: 62, vx: 0, vy: 0, hp: 2, maxHp: 2, color: '#c4834b', active: true, kind: 'wood'},
      {x: 326, y: GROUND_Y - 80, w: 108, h: 18, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#d99b26', active: true, kind: 'wood'},
      {x: 367, y: GROUND_Y - 26, w: 26, h: 26, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#2d6a54', active: true, kind: 'target'},
      {x: 367, y: GROUND_Y - 106, w: 26, h: 26, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#2d6a54', active: true, kind: 'target'},
    ];
  }
  if (idx === 1) {
    return [
      {x: 310, y: GROUND_Y - 56, w: 20, h: 56, vx: 0, vy: 0, hp: 2, maxHp: 2, color: '#b57b52', active: true, kind: 'wood'},
      {x: 368, y: GROUND_Y - 56, w: 20, h: 56, vx: 0, vy: 0, hp: 2, maxHp: 2, color: '#b57b52', active: true, kind: 'wood'},
      {x: 432, y: GROUND_Y - 84, w: 22, h: 84, vx: 0, vy: 0, hp: 3, maxHp: 3, color: '#64748b', active: true, kind: 'stone'},
      {x: 304, y: GROUND_Y - 72, w: 92, h: 16, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#d99b26', active: true, kind: 'wood'},
      {x: 336, y: GROUND_Y - 26, w: 26, h: 26, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#2d6a54', active: true, kind: 'target'},
      {x: 400, y: GROUND_Y - 26, w: 26, h: 26, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#2d6a54', active: true, kind: 'target'},
      {x: 336, y: GROUND_Y - 98, w: 26, h: 26, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#2d6a54', active: true, kind: 'target'},
    ];
  }
  if (idx === 2) {
    return [
      {x: 295, y: GROUND_Y - 46, w: 22, h: 46, vx: 0, vy: 0, hp: 2, maxHp: 2, color: '#5c7c99', active: true, kind: 'stone'},
      {x: 350, y: GROUND_Y - 78, w: 20, h: 78, vx: 0, vy: 0, hp: 2, maxHp: 2, color: '#c4834b', active: true, kind: 'wood'},
      {x: 416, y: GROUND_Y - 78, w: 20, h: 78, vx: 0, vy: 0, hp: 2, maxHp: 2, color: '#c4834b', active: true, kind: 'wood'},
      {x: 344, y: GROUND_Y - 96, w: 98, h: 18, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#d99b26', active: true, kind: 'wood'},
      {x: 380, y: GROUND_Y - 26, w: 26, h: 26, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#2d6a54', active: true, kind: 'target'},
      {x: 380, y: GROUND_Y - 122, w: 26, h: 26, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#2d6a54', active: true, kind: 'target'},
      {x: 454, y: GROUND_Y - 26, w: 26, h: 26, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#2d6a54', active: true, kind: 'target'},
    ];
  }
  return [
    {x: 315, y: GROUND_Y - 64, w: 20, h: 64, vx: 0, vy: 0, hp: 2, maxHp: 2, color: '#c4834b', active: true, kind: 'wood'},
    {x: 380, y: GROUND_Y - 64, w: 20, h: 64, vx: 0, vy: 0, hp: 2, maxHp: 2, color: '#c4834b', active: true, kind: 'wood'},
    {x: 445, y: GROUND_Y - 64, w: 20, h: 64, vx: 0, vy: 0, hp: 2, maxHp: 2, color: '#c4834b', active: true, kind: 'wood'},
    {x: 310, y: GROUND_Y - 82, w: 96, h: 18, vx: 0, vy: 0, hp: 2, maxHp: 2, color: '#d99b26', active: true, kind: 'wood'},
    {x: 378, y: GROUND_Y - 82, w: 94, h: 18, vx: 0, vy: 0, hp: 2, maxHp: 2, color: '#d99b26', active: true, kind: 'wood'},
    {x: 344, y: GROUND_Y - 26, w: 26, h: 26, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#2d6a54', active: true, kind: 'target'},
    {x: 410, y: GROUND_Y - 26, w: 26, h: 26, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#2d6a54', active: true, kind: 'target'},
    {x: 377, y: GROUND_Y - 108, w: 26, h: 26, vx: 0, vy: 0, hp: 1, maxHp: 1, color: '#2d6a54', active: true, kind: 'target'},
  ];
}

export function CatapultPhysicsGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [ammo, setAmmo] = useState(5);
  const [level, setLevel] = useState(1);
  const [phase, setPhase] = useState<'aiming' | 'flying' | 'cleared' | 'gameover'>('aiming');

  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const startedRef = useRef(false);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;

  const fxRef = useRef({
    particles: new ParticlePool(120),
    shake: new ShakeController(6.5, 3.2),
    hitstop: new HitstopController(),
  });

  const stateRef = useRef({
    level: 0,
    score: 0,
    ammo: 5,
    phase: 'aiming' as 'aiming' | 'flying' | 'cleared' | 'gameover',
    flightTime: 0,
    elapsed: 0,
    ball: {x: SLING_X, y: SLING_Y, vx: 0, vy: 0, active: false},
    drag: {x: SLING_X, y: SLING_Y, dragging: false},
    blocks: buildLevel(0),
    curTrail: [] as Array<{x: number; y: number}>,
    lastTrail: [] as Array<{x: number; y: number}>,
  });

  const loadLevel = useCallback((lvlIdx: number, resetScore: boolean) => {
    const s = stateRef.current;
    fxRef.current.particles.clear();
    fxRef.current.shake.reset();
    fxRef.current.hitstop.reset();
    s.level = lvlIdx;
    if (resetScore) s.score = 0;
    s.ammo = 5;
    s.phase = 'aiming';
    s.flightTime = 0;
    s.ball = {x: SLING_X, y: SLING_Y, vx: 0, vy: 0, active: false};
    s.drag = {x: SLING_X, y: SLING_Y, dragging: false};
    s.blocks = buildLevel(lvlIdx);
    s.curTrail = [];
    s.lastTrail = [];
    setLevel(lvlIdx + 1);
    setAmmo(5);
    setPhase('aiming');
    if (resetScore) setScore(0);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, CW, CH);
    if (!ctx) return;

    const addPoints = (pts: number, x?: number, y?: number, color = '#1a1917') => {
      const s = stateRef.current;
      s.score += pts;
      setScore(s.score);
      onScoreRef.current(s.score, 'higher');
      if (x !== undefined && y !== undefined) {
        fxRef.current.particles.spawnText(x, y - 10, `+${pts}`, color, 14, 0.72);
      }
    };

    const finishShot = () => {
      const s = stateRef.current;
      s.ball.active = false;
      s.flightTime = 0;
      if (s.curTrail.length > 2) s.lastTrail = [...s.curTrail];
      s.curTrail = [];

      const remainingTargets = s.blocks.some((b) => b.active && b.kind === 'target');
      if (!remainingTargets) {
        addPoints(s.ammo * 100);
        s.phase = 'cleared';
        setPhase('cleared');
        playSound('levelup', mutedRef.current);
        return;
      }

      if (s.ammo <= 0) {
        s.phase = 'gameover';
        setPhase('gameover');
        playSound('error', mutedRef.current);
      } else {
        s.ball = {x: SLING_X, y: SLING_Y, vx: 0, vy: 0, active: false};
        s.phase = 'aiming';
        setPhase('aiming');
      }
    };

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - last) / 1000));
      last = now;
      const s = stateRef.current;
      const fx = fxRef.current;
      s.elapsed += dt;

      fx.shake.update(dt, s.elapsed);
      fx.particles.update(dt);
      const simActive = fx.hitstop.tick(dt);

      if (simActive && s.ball.active) {
        s.flightTime += 1;
        if (s.flightTime % 3 === 0) {
          s.curTrail.push({x: s.ball.x, y: s.ball.y});
          if (s.curTrail.length > 42) s.curTrail.shift();
        }
        const sub = 3;
        for (let step = 0; step < sub; step++) {
          s.ball.x += s.ball.vx / sub;
          s.ball.y += s.ball.vy / sub;
          s.ball.vy += GRAVITY / sub;

          if (s.ball.y >= GROUND_Y - BALL_R) {
            s.ball.y = GROUND_Y - BALL_R;
            if (Math.abs(s.ball.vy) > 2.4) {
              fx.shake.add(Math.min(0.28, Math.abs(s.ball.vy) * 0.03));
              fx.particles.burst(s.ball.x, GROUND_Y, ['#73573d', '#9e8468'], {
                count: 5,
                speed: 85,
                size: 3,
                life: 0.3,
                gravity: 300,
              });
            }
            s.ball.vx *= 0.8;
            s.ball.vy = -s.ball.vy * 0.35;
            if (Math.abs(s.ball.vy) < 0.7) s.ball.vy = 0;
          }

          for (const b of s.blocks) {
            if (!b.active) continue;
            const nearX = Math.max(b.x, Math.min(s.ball.x, b.x + b.w));
            const nearY = Math.max(b.y, Math.min(s.ball.y, b.y + b.h));
            const dx = s.ball.x - nearX;
            const dy = s.ball.y - nearY;
            const distSq = dx * dx + dy * dy;
            if (distSq <= BALL_R * BALL_R) {
              const dist = Math.sqrt(distSq) || 0.001;
              const nx = dx / dist;
              const ny = dy / dist;
              const impact = Math.hypot(s.ball.vx, s.ball.vy);
              s.ball.x += nx * (BALL_R - dist + 0.5);
              s.ball.y += ny * (BALL_R - dist + 0.5);

              b.vx += (s.ball.vx * 0.48) / Math.max(1, b.maxHp * 0.8);
              b.vy += s.ball.vy * 0.25 - 1.2;
              const dmg = b.kind === 'target' ? b.hp : impact > 6.5 ? 2 : 1;
              b.hp -= dmg;

              fx.shake.add(Math.min(0.45, impact * 0.036));
              if (b.kind === 'target' || b.hp <= 0) {
                s.ball.vx *= 0.78;
                s.ball.vy *= 0.78;
              } else {
                const dot = s.ball.vx * nx + s.ball.vy * ny;
                if (dot < 0) {
                  s.ball.vx -= 1.45 * dot * nx;
                  s.ball.vy -= 1.45 * dot * ny;
                }
              }

              if (b.hp <= 0) {
                b.active = false;
                const cx = b.x + b.w / 2;
                const cy = b.y + b.h / 2;
                fx.hitstop.trigger(b.kind === 'target' ? 0.045 : 0.025);
                fx.particles.spawnRing(cx, cy, b.kind === 'target' ? '#f5e8c7' : b.color, 36, 0.34);
                fx.particles.burst(
                  cx,
                  cy,
                  b.kind === 'target' ? ['#2d6a54', '#67b799', '#fff4b8'] : [b.color, '#faf8f3', '#5c4632'],
                  {count: 10, speed: 155, size: 4.5, life: 0.46, gravity: 290, kind: b.kind === 'target' ? 'star' : 'rect'},
                );
                addPoints(b.kind === 'target' ? 200 : 80, cx, cy, b.kind === 'target' ? '#2d6a54' : '#b45309');
                playBubblePop(mutedRef.current, b.kind === 'target');
              } else {
                playWoodblock(mutedRef.current, b.kind === 'stone' ? 0.85 : 1.18);
              }
            }
          }
        }

        const outOfBounds = s.ball.x > CW + 50 || s.ball.x < -50 || s.ball.y > CH + 60;
        const settled = Math.abs(s.ball.vx) < 0.22 && Math.abs(s.ball.vy) < 0.22 && s.ball.y >= GROUND_Y - BALL_R - 2;
        if (outOfBounds || settled || s.flightTime > 260) {
          finishShot();
        }
      }

      if (simActive) {
        for (const b of s.blocks) {
          if (!b.active) continue;
          b.vy += 0.3;
          b.x += b.vx;
          b.y += b.vy;
          b.vx *= 0.86;
          if (b.y + b.h > GROUND_Y) {
            b.y = GROUND_Y - b.h;
            if (Math.abs(b.vy) > 4.2 && b.kind === 'target') {
              b.active = false;
              const cx = b.x + b.w / 2;
              const cy = b.y + b.h / 2;
              fx.particles.burst(cx, cy, ['#2d6a54', '#fff4b8'], {count: 10, speed: 150, size: 4, life: 0.42, kind: 'star'});
              addPoints(200, cx, cy, '#2d6a54');
              playBubblePop(mutedRef.current, true);
            }
            b.vy = 0;
          }
          for (const other of s.blocks) {
            if (other === b || !other.active) continue;
            const overlapX = b.x + b.w > other.x + 2 && b.x < other.x + other.w - 2;
            if (overlapX && b.vy >= 0 && b.y + b.h >= other.y && b.y + b.h <= other.y + 12) {
              b.y = other.y - b.h;
              b.vy = 0;
            }
          }
        }
      }

      if (s.phase === 'aiming' && !s.blocks.some((b) => b.active && b.kind === 'target')) {
        addPoints(s.ammo * 100);
        s.phase = 'cleared';
        setPhase('cleared');
        playSound('levelup', mutedRef.current);
      }

      // Sky & parallax hills
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#c8e3f4');
      sky.addColorStop(1, '#f7f1e3');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CW, GROUND_Y);

      // Sun & drifting clouds
      ctx.fillStyle = 'rgba(255, 246, 204, 0.85)';
      ctx.beginPath();
      ctx.arc(438, 52, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      for (let i = 0; i < 3; i++) {
        const cx = ((i * 195 + s.elapsed * (8 + i * 2)) % (CW + 110)) - 55;
        const cy = 48 + i * 26;
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.arc(cx + 18, cy - 6, 14, 0, Math.PI * 2);
        ctx.arc(cx + 34, cy + 1, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#bcd3b8';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.quadraticCurveTo(130, 178, 280, GROUND_Y);
      ctx.quadraticCurveTo(410, 168, CW, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(fx.shake.offsetX, fx.shake.offsetY);

      // Ground grass & soil strata
      ctx.fillStyle = '#628a52';
      ctx.fillRect(0, GROUND_Y, CW, 11);
      ctx.fillStyle = '#73573d';
      ctx.fillRect(0, GROUND_Y + 11, CW, CH - GROUND_Y);
      ctx.fillStyle = '#5c442f';
      ctx.fillRect(0, GROUND_Y + 26, CW, CH - GROUND_Y);

      // Previous shot ghost trail
      for (let i = 0; i < s.lastTrail.length; i++) {
        const pt = s.lastTrail[i];
        ctx.fillStyle = 'rgba(26,25,23,0.16)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Current shot trail
      for (let i = 0; i < s.curTrail.length; i++) {
        const pt = s.curTrail[i];
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Spare ammo queue resting next to slingshot
      const spareCount = s.phase === 'flying' ? s.ammo : Math.max(0, s.ammo - 1);
      for (let i = 0; i < spareCount; i++) {
        const ax = SLING_X - 28 - i * 18;
        const ay = GROUND_Y - 7;
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.arc(ax, ay, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Slingshot back fork
      ctx.strokeStyle = '#3d2c1d';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(SLING_X, GROUND_Y);
      ctx.lineTo(SLING_X, SLING_Y + 8);
      ctx.lineTo(SLING_X - 13, SLING_Y - 14);
      ctx.stroke();

      // Aim trajectory preview
      if (s.drag.dragging && s.phase === 'aiming') {
        const dx = SLING_X - s.drag.x;
        const dy = SLING_Y - s.drag.y;
        let simX = s.drag.x;
        let simY = s.drag.y;
        let simVx = dx * POWER;
        let simVy = dy * POWER;
        for (let step = 0; step < 38; step++) {
          simX += simVx;
          simY += simVy;
          simVy += GRAVITY;
          if (simY >= GROUND_Y - BALL_R || simX > CW) break;
          if (step % 2 === 0) {
            ctx.fillStyle = `rgba(224,70,38,${(0.75 - step / 55).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(simX, simY, 3.2 - step * 0.03, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.strokeStyle = '#2b1b12';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(SLING_X - 13, SLING_Y - 14);
        ctx.lineTo(s.drag.x, s.drag.y);
        ctx.stroke();
      }

      // Blocks & expressive target critters
      for (const b of s.blocks) {
        if (!b.active) continue;
        if (b.kind === 'target') {
          const cx = b.x + b.w / 2;
          const cy = b.y + b.h / 2;
          const bob = Math.sin(s.elapsed * 3.5 + b.x) * 1.1;
          ctx.fillStyle = '#2d6a54';
          ctx.strokeStyle = '#1a1917';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(cx, cy + bob, b.w / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Expressive eyes
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(cx - 4.5, cy - 2 + bob, 3.2, 0, Math.PI * 2);
          ctx.arc(cx + 4.5, cy - 2 + bob, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1a1917';
          ctx.beginPath();
          ctx.arc(cx - 4.5, cy - 2 + bob, 1.5, 0, Math.PI * 2);
          ctx.arc(cx + 4.5, cy - 2 + bob, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8ad4b8';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 4.5 + bob, 5, 3, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = b.color;
          ctx.fillRect(b.x, b.y, b.w, b.h);
          // Wood grain or stone bevel lines
          if (b.kind === 'wood') {
            ctx.strokeStyle = 'rgba(72,40,18,0.28)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            if (b.h > b.w) {
              ctx.moveTo(b.x + 5, b.y + 4);
              ctx.lineTo(b.x + 5, b.y + b.h - 4);
              ctx.moveTo(b.x + b.w - 6, b.y + 6);
              ctx.lineTo(b.x + b.w - 6, b.y + b.h - 6);
            } else {
              ctx.moveTo(b.x + 4, b.y + 5);
              ctx.lineTo(b.x + b.w - 4, b.y + 5);
              ctx.moveTo(b.x + 8, b.y + b.h - 5);
              ctx.lineTo(b.x + b.w - 8, b.y + b.h - 5);
            }
            ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 4);
          }
          ctx.strokeStyle = '#1a1917';
          ctx.lineWidth = 2;
          ctx.strokeRect(b.x, b.y, b.w, b.h);
          if (b.hp < b.maxHp) {
            ctx.strokeStyle = 'rgba(26,25,23,0.72)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(b.x + 3, b.y + 3);
            ctx.lineTo(b.x + b.w * 0.55, b.y + b.h * 0.5);
            ctx.lineTo(b.x + b.w - 4, b.y + b.h - 5);
            ctx.stroke();
          }
        }
      }

      // Projectile ball
      if (s.ammo > 0 || s.ball.active) {
        const bx = s.ball.active ? s.ball.x : s.drag.dragging ? s.drag.x : SLING_X;
        const by = s.ball.active ? s.ball.y : s.drag.dragging ? s.drag.y : SLING_Y;
        const bg = ctx.createRadialGradient(bx - 4, by - 4, 2, bx, by, BALL_R);
        bg.addColorStop(0, '#ff8d70');
        bg.addColorStop(0.6, '#e04626');
        bg.addColorStop(1, '#9c2812');
        ctx.fillStyle = bg;
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(bx, by, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Front band & fork
      if (s.drag.dragging && s.phase === 'aiming') {
        ctx.strokeStyle = '#2b1b12';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(SLING_X + 13, SLING_Y - 14);
        ctx.lineTo(s.drag.x, s.drag.y);
        ctx.stroke();
      }
      ctx.strokeStyle = '#4a3522';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(SLING_X, SLING_Y + 8);
      ctx.lineTo(SLING_X + 13, SLING_Y - 14);
      ctx.stroke();

      fx.particles.draw(ctx);
      ctx.restore();

      if (s.phase === 'cleared' || s.phase === 'gameover') {
        ctx.fillStyle = 'rgba(247, 241, 227, 0.78)';
        ctx.fillRect(0, 0, CW, CH);
        roundRectPath(ctx, (CW - 290) / 2, (CH - 130) / 2, 290, 130, 18);
        ctx.fillStyle = '#fffdf8';
        ctx.fill();
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = '#1a1917';
        ctx.textAlign = 'center';
        ctx.font = '700 22px "Bricolage Grotesque", sans-serif';
        ctx.fillText(
          s.phase === 'cleared' ? `Qua màn ${s.level + 1}!` : 'Hết đạn rồi!',
          CW / 2,
          CH / 2 - 22,
        );
        if (s.phase === 'cleared') {
          const stars = s.ammo >= 3 ? 3 : s.ammo >= 1 ? 2 : 1;
          ctx.font = '24px sans-serif';
          ctx.fillStyle = '#d99b26';
          ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), CW / 2, CH / 2 + 12);
        }
        ctx.fillStyle = '#5c5850';
        ctx.font = '13px "Be Vietnam Pro", sans-serif';
        ctx.fillText(
          s.phase === 'cleared' ? 'Nhấn "Màn tiếp theo" để phá tiếp' : 'Nhấn "Thử lại màn này" để bắn lại',
          CW / 2,
          CH / 2 + 40,
        );
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const toCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CW,
      y: ((e.clientY - rect.top) / rect.height) * CH,
    };
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-3 py-2" data-game-state={phase}>
      <div className="w-full flex items-center justify-between px-2 font-mono text-xs text-ink-muted tabular-nums">
        <span>
          Màn {level} · Đạn: <strong className="text-ink">{ammo}</strong>
        </span>
        <span>
          Điểm: <strong className="text-ink font-bold">{score}</strong>
        </span>
        {highScore !== undefined && <span>Kỷ lục: {highScore}</span>}
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          const s = stateRef.current;
          if (s.phase !== 'aiming') return;
          if (!startedRef.current) {
            startedRef.current = true;
            onPlayStartRef.current();
          }
          const p = toCanvas(e);
          if (Math.hypot(p.x - SLING_X, p.y - SLING_Y) < 95) {
            e.currentTarget.setPointerCapture(e.pointerId);
            s.drag = {x: p.x, y: p.y, dragging: true};
          }
        }}
        onPointerMove={(e) => {
          const s = stateRef.current;
          if (!s.drag.dragging) return;
          const p = toCanvas(e);
          const dx = p.x - SLING_X;
          const dy = p.y - SLING_Y;
          const dist = Math.min(MAX_PULL, Math.hypot(dx, dy));
          const ang = Math.atan2(dy, dx);
          s.drag.x = SLING_X + Math.cos(ang) * dist;
          s.drag.y = Math.min(GROUND_Y - BALL_R, SLING_Y + Math.sin(ang) * dist);
        }}
        onPointerUp={() => {
          const s = stateRef.current;
          if (!s.drag.dragging) return;
          const dx = SLING_X - s.drag.x;
          const dy = SLING_Y - s.drag.y;
          s.drag.dragging = false;
          if (Math.hypot(dx, dy) > 10) {
            s.ball = {
              x: s.drag.x,
              y: s.drag.y,
              vx: dx * POWER,
              vy: dy * POWER,
              active: true,
            };
            s.ammo = Math.max(0, s.ammo - 1);
            setAmmo(s.ammo);
            s.phase = 'flying';
            s.flightTime = 0;
            s.curTrail = [];
            setPhase('flying');
            playSound('whoosh', mutedRef.current, 1.0);
          }
        }}
        onPointerCancel={() => {
          stateRef.current.drag.dragging = false;
        }}
        className="w-full aspect-[52/31.2] rounded-2xl border-2 border-ink touch-none select-none cursor-crosshair shadow-sm bg-[#f7f1e3]"
      />

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {phase === 'cleared' ? (
          <button
            type="button"
            data-start="true"
            onClick={() => loadLevel(stateRef.current.level + 1, false)}
            className="px-5 py-2 rounded-lg bg-sage hover:opacity-90 text-white text-sm font-semibold cursor-pointer"
          >
            Màn tiếp theo
          </button>
        ) : phase === 'gameover' ? (
          <button
            type="button"
            data-start="true"
            onClick={() => loadLevel(stateRef.current.level, false)}
            className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
          >
            Thử lại màn này
          </button>
        ) : (
          <span className="text-xs text-ink-muted">Kéo ngược dây thun để ngắm bắn hạ mục tiêu xanh</span>
        )}
        <button
          type="button"
          onClick={() => loadLevel(0, true)}
          className="px-4 py-2 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-xs font-semibold text-ink cursor-pointer"
        >
          Chơi lại từ màn 1
        </button>
      </div>
    </div>
  );
}
