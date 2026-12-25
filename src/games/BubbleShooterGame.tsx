import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowLeftRight} from 'lucide-react';
import {playComboNote, playSound} from '../lib/sound';
import {playBubblePop} from '../lib/asmrAudio';
import {
  clampDt,
  HitstopController,
  ParticlePool,
  roundRectPath,
  setupHiDpiCanvas,
  ShakeController,
} from '../lib/gameFx';
import type {MiniGameProps} from '../types';

const CW = 420;
const CH = 448;
const R = 18;
const ROW_H = R * Math.sqrt(3);
const COLS = 10;
const MAX_ROWS = 12;
const SHOOTER_X = CW / 2;
const SHOOTER_Y = CH - 36;
const DANGER_Y = CH - 80;

const COLORS = ['#e04626', '#2d6a54', '#d99b26', '#4f8cb5', '#7b61a8'];
const COLOR_DARK = ['#9e2c15', '#1b4435', '#96680f', '#2e5d7d', '#4d3a70'];
const COLOR_LIGHT = ['#ff8e73', '#67b799', '#fae08a', '#93c5e8', '#bfa6e8'];

function colsInRow(row: number): number {
  return row % 2 === 0 ? COLS : COLS - 1;
}

function cellCenter(row: number, col: number): {x: number; y: number} {
  const offset = (CW - colsInRow(row) * R * 2) / 2 + R;
  return {x: offset + col * R * 2, y: 28 + row * ROW_H};
}

function neighbors(row: number, col: number): Array<[number, number]> {
  const even = row % 2 === 0;
  const deltas: Array<[number, number]> = even
    ? [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ];
  const out: Array<[number, number]> = [];
  for (const [dr, dc] of deltas) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < MAX_ROWS && nc >= 0 && nc < colsInRow(nr)) {
      out.push([nr, nc]);
    }
  }
  return out;
}

function createInitialGrid(rows = 4, colorCount = 4): number[][] {
  return Array.from({length: MAX_ROWS}, (_, r) =>
    Array.from({length: colsInRow(r)}, () => (r < rows ? Math.floor(Math.random() * colorCount) : -1)),
  );
}

function pickAmmoColor(grid: number[][]): number {
  const present = new Set<number>();
  for (let r = 0; r < MAX_ROWS; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] >= 0) present.add(grid[r][c]);
    }
  }
  const arr = [...present];
  if (arr.length === 0) return Math.floor(Math.random() * 4);
  return arr[Math.floor(Math.random() * arr.length)];
}

export function BubbleShooterGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [combo, setCombo] = useState(0);
  const [phase, setPhase] = useState<'playing' | 'gameover'>('playing');

  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const startedRef = useRef(false);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;

  const fxRef = useRef({
    particles: new ParticlePool(120),
    shake: new ShakeController(5, 3.4),
    hitstop: new HitstopController(),
  });

  const stateRef = useRef({
    grid: createInitialGrid(),
    ammo: 0,
    nextAmmo: 1,
    aimAngle: -Math.PI / 2,
    bullet: null as null | {x: number; y: number; vx: number; vy: number; color: number; trail: Array<{x: number; y: number}>},
    score: 0,
    wave: 1,
    combo: 0,
    shotsSinceDrop: 0,
    elapsed: 0,
    dangerPulse: 0,
    phase: 'playing' as 'playing' | 'gameover',
    falling: [] as Array<{x: number; y: number; vx: number; vy: number; color: number; rot: number; vRot: number}>,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.ammo = pickAmmoColor(s.grid);
    s.nextAmmo = pickAmmoColor(s.grid);
  }, []);

  const swapAmmo = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'playing' || s.bullet) return;
    const tmp = s.ammo;
    s.ammo = s.nextAmmo;
    s.nextAmmo = tmp;
    playSound('whoosh', mutedRef.current, 1.25);
  }, []);

  const resetGame = useCallback(() => {
    const s = stateRef.current;
    fxRef.current.particles.clear();
    fxRef.current.shake.reset();
    fxRef.current.hitstop.reset();
    s.grid = createInitialGrid();
    s.ammo = pickAmmoColor(s.grid);
    s.nextAmmo = pickAmmoColor(s.grid);
    s.bullet = null;
    s.falling = [];
    s.score = 0;
    s.wave = 1;
    s.combo = 0;
    s.shotsSinceDrop = 0;
    s.phase = 'playing';
    setScore(0);
    setWave(1);
    setCombo(0);
    setPhase('playing');
    playSound('click', mutedRef.current);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        swapAmmo();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        resetGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [swapAmmo, resetGame]);

  const updateAim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CW;
    const y = ((e.clientY - rect.top) / rect.height) * CH;
    let ang = Math.atan2(y - SHOOTER_Y, x - SHOOTER_X);
    if (ang > -0.18) ang = -0.18;
    if (ang < -Math.PI + 0.18) ang = -Math.PI + 0.18;
    stateRef.current.aimAngle = ang;
  };

  const fire = () => {
    const s = stateRef.current;
    if (s.phase !== 'playing') {
      resetGame();
      return;
    }
    if (s.bullet) return;
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }
    const speed = 640;
    s.bullet = {
      x: SHOOTER_X,
      y: SHOOTER_Y,
      vx: Math.cos(s.aimAngle) * speed,
      vy: Math.sin(s.aimAngle) * speed,
      color: s.ammo,
      trail: [],
    };
    s.ammo = s.nextAmmo;
    s.nextAmmo = pickAmmoColor(s.grid);
    playSound('whoosh', mutedRef.current, 1.05);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, CW, CH);
    if (!ctx) return;

    const findNearestEmpty = (bx: number, by: number): [number, number] => {
      const s = stateRef.current;
      let bestR = 0;
      let bestC = 0;
      let bestDist = Infinity;
      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < colsInRow(r); c++) {
          if (s.grid[r][c] >= 0) continue;
          const pt = cellCenter(r, c);
          const d = Math.hypot(pt.x - bx, pt.y - by);
          if (d < bestDist) {
            bestDist = d;
            bestR = r;
            bestC = c;
          }
        }
      }
      return [bestR, bestC];
    };

    const snapBullet = (bx: number, by: number, color: number) => {
      const s = stateRef.current;
      const fx = fxRef.current;
      const [bestR, bestC] = findNearestEmpty(bx, by);
      s.grid[bestR][bestC] = color;

      const cluster: Array<[number, number]> = [[bestR, bestC]];
      const seen = new Set<string>([`${bestR},${bestC}`]);
      for (let i = 0; i < cluster.length; i++) {
        const [r, c] = cluster[i];
        for (const [nr, nc] of neighbors(r, c)) {
          const key = `${nr},${nc}`;
          if (!seen.has(key) && s.grid[nr][nc] === color) {
            seen.add(key);
            cluster.push([nr, nc]);
          }
        }
      }

      const snapPt = cellCenter(bestR, bestC);

      if (cluster.length >= 3) {
        s.combo += 1;
        setCombo(s.combo);
        let gained = cluster.length * 10;
        for (const [r, c] of cluster) {
          const pt = cellCenter(r, c);
          fx.particles.spawnRing(pt.x, pt.y, COLORS[s.grid[r][c]], R * 1.9, 0.34);
          fx.particles.burst(pt.x, pt.y, [COLORS[color], COLOR_LIGHT[color], '#ffffff'], {
            count: 6,
            speed: 140,
            size: 3.6,
            life: 0.42,
            gravity: 220,
          });
          s.falling.push({
            x: pt.x,
            y: pt.y,
            vx: (Math.random() - 0.5) * 110,
            vy: -95 - Math.random() * 40,
            color: s.grid[r][c],
            rot: 0,
            vRot: (Math.random() - 0.5) * 8,
          });
          s.grid[r][c] = -1;
        }

        const anchored = new Set<string>();
        const q: Array<[number, number]> = [];
        for (let c = 0; c < colsInRow(0); c++) {
          if (s.grid[0][c] >= 0) {
            anchored.add(`0,${c}`);
            q.push([0, c]);
          }
        }
        for (let i = 0; i < q.length; i++) {
          const [r, c] = q[i];
          for (const [nr, nc] of neighbors(r, c)) {
            const key = `${nr},${nc}`;
            if (!anchored.has(key) && s.grid[nr][nc] >= 0) {
              anchored.add(key);
              q.push([nr, nc]);
            }
          }
        }
        let droppedCount = 0;
        for (let r = 0; r < MAX_ROWS; r++) {
          for (let c = 0; c < colsInRow(r); c++) {
            if (s.grid[r][c] >= 0 && !anchored.has(`${r},${c}`)) {
              const pt = cellCenter(r, c);
              s.falling.push({
                x: pt.x,
                y: pt.y,
                vx: (Math.random() - 0.5) * 70,
                vy: -55,
                color: s.grid[r][c],
                rot: 0,
                vRot: (Math.random() - 0.5) * 10,
              });
              s.grid[r][c] = -1;
              gained += 15;
              droppedCount++;
            }
          }
        }

        const comboBonus = s.combo > 1 ? s.combo * 10 : 0;
        gained += comboBonus;
        s.score += gained;
        setScore(s.score);
        onScoreRef.current(s.score, 'higher');
        fx.shake.add(Math.min(0.45, 0.14 + cluster.length * 0.04 + droppedCount * 0.03));
        fx.hitstop.trigger(droppedCount > 0 ? 0.04 : 0.02);
        fx.particles.spawnText(
          snapPt.x,
          snapPt.y - 6,
          droppedCount > 0 ? `+${gained} (RƠI ${droppedCount}!)` : s.combo >= 2 ? `+${gained} ×${s.combo}` : `+${gained}`,
          COLORS[color],
          droppedCount > 0 ? 15 : 14,
          0.78,
        );
        playBubblePop(mutedRef.current, true);
        playComboNote(Math.min(9, s.combo), mutedRef.current);
        s.shotsSinceDrop = 0;
      } else {
        s.combo = 0;
        setCombo(0);
        fx.particles.spawnRing(snapPt.x, snapPt.y, COLORS[color], R * 1.4, 0.24);
        playSound('pop', mutedRef.current, 0.9);
        s.shotsSinceDrop += 1;
      }

      let remaining = 0;
      let lowestY = 0;
      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < colsInRow(r); c++) {
          if (s.grid[r][c] >= 0) {
            remaining++;
            const pt = cellCenter(r, c);
            if (pt.y + R > lowestY) lowestY = pt.y + R;
          }
        }
      }
      if (remaining === 0) {
        s.wave += 1;
        setWave(s.wave);
        const rowsToFill = Math.min(6, 3 + s.wave);
        const colorCount = Math.min(COLORS.length, 3 + Math.floor(s.wave / 2));
        s.grid = createInitialGrid(rowsToFill, colorCount);
        s.ammo = pickAmmoColor(s.grid);
        s.nextAmmo = pickAmmoColor(s.grid);
        fx.particles.spawnText(CW / 2, CH / 2 - 20, `QUA MÀN ${s.wave}!`, '#2d6a54', 22, 1.1);
        playSound('levelup', mutedRef.current);
      } else {
        const nextValid = pickAmmoColor(s.grid);
        let hasAmmo = false;
        let hasNext = false;
        for (let r = 0; r < MAX_ROWS; r++) {
          for (let c = 0; c < colsInRow(r); c++) {
            if (s.grid[r][c] === s.ammo) hasAmmo = true;
            if (s.grid[r][c] === s.nextAmmo) hasNext = true;
          }
        }
        if (!hasAmmo) s.ammo = nextValid;
        if (!hasNext) s.nextAmmo = nextValid;

        if (lowestY >= DANGER_Y) {
          s.phase = 'gameover';
          setPhase('gameover');
          fx.shake.add(0.65);
          playSound('error', mutedRef.current);
        }
      }
    };

    const drawBubbleSymbol = (x: number, y: number, colorIdx: number, radius: number) => {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.68)';
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.6;
      const sr = radius * 0.28;
      if (colorIdx === 0) {
        // diamond
        ctx.beginPath();
        ctx.moveTo(x, y - sr);
        ctx.lineTo(x + sr, y);
        ctx.lineTo(x, y + sr);
        ctx.lineTo(x - sr, y);
        ctx.closePath();
        ctx.stroke();
      } else if (colorIdx === 1) {
        // triangle
        ctx.beginPath();
        ctx.moveTo(x, y - sr);
        ctx.lineTo(x + sr, y + sr * 0.8);
        ctx.lineTo(x - sr, y + sr * 0.8);
        ctx.closePath();
        ctx.stroke();
      } else if (colorIdx === 2) {
        // star dot
        ctx.beginPath();
        ctx.arc(x, y, sr * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else if (colorIdx === 3) {
        // ring
        ctx.beginPath();
        ctx.arc(x, y, sr * 0.85, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // plus
        ctx.beginPath();
        ctx.moveTo(x - sr, y);
        ctx.lineTo(x + sr, y);
        ctx.moveTo(x, y - sr);
        ctx.lineTo(x, y + sr);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawBubble = (x: number, y: number, colorIdx: number, radius = R - 1, alpha = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(
        x - radius * 0.34,
        y - radius * 0.36,
        radius * 0.12,
        x,
        y,
        radius,
      );
      grad.addColorStop(0, COLOR_LIGHT[colorIdx]);
      grad.addColorStop(0.58, COLORS[colorIdx]);
      grad.addColorStop(1, COLOR_DARK[colorIdx]);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      drawBubbleSymbol(x, y + radius * 0.08, colorIdx, radius);

      // Glossy specular crescent
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      ctx.beginPath();
      ctx.ellipse(x - radius * 0.32, y - radius * 0.35, radius * 0.28, radius * 0.16, -0.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(26,25,23,0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    const traceAimPath = (angle: number) => {
      const s = stateRef.current;
      const points: Array<{x: number; y: number}> = [{x: SHOOTER_X, y: SHOOTER_Y}];
      let ax = SHOOTER_X;
      let ay = SHOOTER_Y;
      let dx = Math.cos(angle) * 7;
      let dy = Math.sin(angle) * 7;
      let hit = false;
      for (let i = 0; i < 120 && !hit; i++) {
        ax += dx;
        ay += dy;
        if (ax <= R) {
          ax = R;
          dx = -dx;
          points.push({x: ax, y: ay});
        } else if (ax >= CW - R) {
          ax = CW - R;
          dx = -dx;
          points.push({x: ax, y: ay});
        }
        if (ay <= R + 6) {
          hit = true;
          break;
        }
        for (let r = 0; r < MAX_ROWS && !hit; r++) {
          for (let c = 0; c < colsInRow(r); c++) {
            if (s.grid[r][c] < 0) continue;
            const pt = cellCenter(r, c);
            if (Math.hypot(pt.x - ax, pt.y - ay) <= R * 1.82) {
              hit = true;
              break;
            }
          }
        }
      }
      points.push({x: ax, y: ay});
      const [lr, lc] = findNearestEmpty(ax, ay);
      return {points, ghost: cellCenter(lr, lc)};
    };

    let raf = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = clampDt((now - last) / 1000, 0.035);
      last = now;
      const s = stateRef.current;
      const fx = fxRef.current;
      s.elapsed += dt;

      fx.shake.update(dt, s.elapsed);
      fx.particles.update(dt);
      const simActive = fx.hitstop.tick(dt);

      if (simActive && s.bullet) {
        const substeps = 4;
        const stepDt = dt / substeps;
        for (let k = 0; k < substeps && s.bullet; k++) {
          s.bullet.x += s.bullet.vx * stepDt;
          s.bullet.y += s.bullet.vy * stepDt;
          if (s.bullet.x <= R) {
            s.bullet.x = R;
            s.bullet.vx = -s.bullet.vx;
            playSound('tick', mutedRef.current, 1.3);
          } else if (s.bullet.x >= CW - R) {
            s.bullet.x = CW - R;
            s.bullet.vx = -s.bullet.vx;
            playSound('tick', mutedRef.current, 1.3);
          }
          if (s.bullet.y <= R + 6) {
            const b = s.bullet;
            s.bullet = null;
            snapBullet(b.x, b.y, b.color);
            break;
          }
          for (let r = 0; r < MAX_ROWS && s.bullet; r++) {
            for (let c = 0; c < colsInRow(r); c++) {
              if (s.grid[r][c] < 0) continue;
              const pt = cellCenter(r, c);
              if (Math.hypot(pt.x - s.bullet.x, pt.y - s.bullet.y) <= R * 1.85) {
                const b = s.bullet;
                s.bullet = null;
                snapBullet(b.x, b.y, b.color);
                break;
              }
            }
          }
        }
        if (s.bullet) {
          s.bullet.trail.push({x: s.bullet.x, y: s.bullet.y});
          if (s.bullet.trail.length > 9) s.bullet.trail.shift();
        }
      }

      for (let i = s.falling.length - 1; i >= 0; i--) {
        const f = s.falling[i];
        f.vy += 680 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.rot += f.vRot * dt;
        if (f.y > CH + 36) s.falling.splice(i, 1);
      }

      // Compute lowest bubble for danger warning pulse
      let lowestY = 0;
      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < colsInRow(r); c++) {
          if (s.grid[r][c] >= 0) {
            lowestY = Math.max(lowestY, cellCenter(r, c).y + R);
          }
        }
      }
      const nearDanger = lowestY >= DANGER_Y - ROW_H * 1.8;
      s.dangerPulse = nearDanger ? 0.5 + 0.5 * Math.sin(s.elapsed * 8) : 0;

      // Soft textured background
      const bg = ctx.createLinearGradient(0, 0, 0, CH);
      bg.addColorStop(0, '#e3edf5');
      bg.addColorStop(1, '#f4f0e7');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CW, CH);

      ctx.save();
      ctx.translate(fx.shake.offsetX, fx.shake.offsetY);

      // Subtle ceiling rail
      ctx.fillStyle = '#2c3a4b';
      ctx.fillRect(0, 0, CW, 10);

      // Danger line
      ctx.strokeStyle = nearDanger
        ? `rgba(224,70,38,${(0.45 + s.dangerPulse * 0.45).toFixed(2)})`
        : 'rgba(224,70,38,0.28)';
      ctx.lineWidth = nearDanger ? 2.5 : 2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(0, DANGER_Y);
      ctx.lineTo(CW, DANGER_Y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Predictive wall-bounce aim line + ghost target circle
      if (s.phase === 'playing' && !s.bullet) {
        const {points, ghost} = traceAimPath(s.aimAngle);
        ctx.save();
        ctx.strokeStyle = COLORS[s.ammo];
        ctx.globalAlpha = 0.48;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = COLORS[s.ammo];
        ctx.beginPath();
        ctx.arc(ghost.x, ghost.y, R - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // Grid bubbles
      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < colsInRow(r); c++) {
          const val = s.grid[r][c];
          if (val < 0) continue;
          const pt = cellCenter(r, c);
          drawBubble(pt.x, pt.y, val);
        }
      }

      // Falling bubbles
      for (const f of s.falling) drawBubble(f.x, f.y, f.color, R * 0.85, 0.92);

      // Flying bullet & ribbon trail
      if (s.bullet) {
        for (let i = 0; i < s.bullet.trail.length; i++) {
          const t = (i + 1) / s.bullet.trail.length;
          const tp = s.bullet.trail[i];
          ctx.fillStyle = COLORS[s.bullet.color];
          ctx.globalAlpha = t * 0.28;
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, R * 0.65 * t, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        drawBubble(s.bullet.x, s.bullet.y, s.bullet.color);
      }

      // Shooter barrel + turret
      ctx.save();
      ctx.translate(SHOOTER_X, SHOOTER_Y);
      ctx.rotate(s.aimAngle + Math.PI / 2);
      ctx.fillStyle = '#3b4d63';
      roundRectPath(ctx, -10, -34, 20, 26, 6);
      ctx.fill();
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#2c3a4b';
      ctx.beginPath();
      ctx.arc(SHOOTER_X, SHOOTER_Y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 2;
      ctx.stroke();
      drawBubble(SHOOTER_X, SHOOTER_Y, s.ammo, 15.5);

      // Next bubble tray
      ctx.fillStyle = '#5c5850';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Kế tiếp', 16, CH - 32);
      drawBubble(82, CH - 36, s.nextAmmo, 12.5);

      fx.particles.draw(ctx);
      ctx.restore();

      if (s.phase === 'gameover') {
        ctx.fillStyle = 'rgba(237,243,247,0.84)';
        ctx.fillRect(0, 0, CW, CH);
        roundRectPath(ctx, (CW - 280) / 2, (CH - 120) / 2, 280, 120, 18);
        ctx.fillStyle = '#fffdf8';
        ctx.fill();
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = '#1a1917';
        ctx.textAlign = 'center';
        ctx.font = '700 22px "Bricolage Grotesque", sans-serif';
        ctx.fillText('Bong bóng chạm vạch!', CW / 2, CH / 2 - 12);
        ctx.fillStyle = '#5c5850';
        ctx.font = '14px "Be Vietnam Pro", sans-serif';
        ctx.fillText(`Điểm: ${s.score} · Nhấn để chơi lại`, CW / 2, CH / 2 + 20);
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3 py-2" data-game-state={phase}>
      <div className="w-full flex items-center justify-between px-3 font-mono text-xs text-ink-muted tabular-nums">
        <span>Màn {wave}</span>
        <span>
          Điểm: <strong className="text-ink font-bold">{score}</strong>
          {combo >= 2 && <span className="text-accent font-bold ml-1.5">×{combo}</span>}
        </span>
        {highScore !== undefined && <span>Kỷ lục: {highScore}</span>}
      </div>

      <canvas
        ref={canvasRef}
        onPointerMove={updateAim}
        onPointerDown={(e) => {
          if (e.button === 2) {
            swapAmmo();
            return;
          }
          updateAim(e);
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={(e) => {
          if (e.button === 2) return;
          fire();
        }}
        onContextMenu={(e) => {
          e.preventDefault();
        }}
        className="w-full max-w-[380px] aspect-[42/44.8] rounded-2xl border-2 border-ink shadow-md touch-none select-none cursor-crosshair bg-[#edf3f7]"
      />

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={swapAmmo}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-xs font-semibold text-ink cursor-pointer"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          Đổi màu (Space)
        </button>
        <button
          type="button"
          data-start={phase === 'gameover' ? 'true' : undefined}
          onClick={resetGame}
          className="px-4 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-xs font-semibold text-white cursor-pointer"
        >
          {phase === 'gameover' ? 'Chơi lại' : 'Màn mới'}
        </button>
      </div>
    </div>
  );
}
