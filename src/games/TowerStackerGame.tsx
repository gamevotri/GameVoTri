import {useCallback, useEffect, useRef, useState} from 'react';
import {playComboNote, playSound} from '../lib/sound';
import {playWoodblock} from '../lib/asmrAudio';
import {
  clampDt,
  computeMedal,
  damp,
  HitstopController,
  lerpColorHex,
  ParticlePool,
  roundRectPath,
  setupHiDpiCanvas,
  ShakeController,
} from '../lib/gameFx';
import type {MiniGameProps} from '../types';

interface Layer {
  x: number;
  w: number;
  color: string;
  shade: string;
  top: string;
  perfect: boolean;
}

interface Debris {
  x: number;
  y: number;
  w: number;
  vy: number;
  vx: number;
  vr: number;
  rot: number;
  color: string;
  shade: string;
  alpha: number;
}

const CW = 520;
const CH = 360;
const BLOCK_H = 26;
const EXTRUDE = 8;
const BASE_Y = 308;
const INITIAL_W = 166;

const PALETTE = [
  {main: '#e04626', shade: '#a93018', top: '#f47b5f'},
  {main: '#2d6a54', shade: '#1c4637', top: '#539e82'},
  {main: '#d99b26', shade: '#9e6d12', top: '#f1c662'},
  {main: '#4f8cb5', shade: '#2f6185', top: '#7cb4d8'},
  {main: '#7b61a8', shade: '#523d78', top: '#a790cf'},
  {main: '#c76b5c', shade: '#914337', top: '#e4988c'},
];

const STARS = Array.from({length: 36}, (_, i) => ({
  x: ((i * 173 + 29) % CW),
  y: ((i * 97 + 17) % (CH * 0.72)),
  r: (i % 3) === 0 ? 1.8 : 1.1,
  phase: i * 1.13,
}));

function pickPalette(i: number) {
  return PALETTE[i % PALETTE.length];
}

export function TowerStackerGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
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
    particles: new ParticlePool(110),
    shake: new ShakeController(7, 3.0),
    hitstop: new HitstopController(),
  });

  const stateRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'gameover',
    layers: [
      {
        x: (CW - INITIAL_W) / 2,
        w: INITIAL_W,
        color: PALETTE[0].main,
        shade: PALETTE[0].shade,
        top: PALETTE[0].top,
        perfect: false,
      },
    ] as Layer[],
    cur: {x: 40, w: INITIAL_W, dir: 1, speed: 185, idx: 1},
    debris: [] as Debris[],
    camY: 0,
    targetCamY: 0,
    score: 0,
    combo: 0,
    perfectFlash: 0,
    elapsed: 0,
    dropPulse: 0,
  });

  const resetGame = useCallback((startImmediately: boolean) => {
    const s = stateRef.current;
    fxRef.current.particles.clear();
    fxRef.current.shake.reset();
    fxRef.current.hitstop.reset();
    s.layers = [
      {
        x: (CW - INITIAL_W) / 2,
        w: INITIAL_W,
        color: PALETTE[0].main,
        shade: PALETTE[0].shade,
        top: PALETTE[0].top,
        perfect: false,
      },
    ];
    s.cur = {x: 34, w: INITIAL_W, dir: 1, speed: 185, idx: 1};
    s.debris = [];
    s.camY = 0;
    s.targetCamY = 0;
    s.score = 0;
    s.combo = 0;
    s.perfectFlash = 0;
    s.dropPulse = 0;
    s.phase = startImmediately ? 'playing' : 'ready';
    setScore(0);
    setCombo(0);
    setPhase(s.phase);
    if (startImmediately) {
      if (!startedRef.current) {
        startedRef.current = true;
        onPlayStartRef.current();
      }
      playSound('click', mutedRef.current);
    }
  }, []);

  const dropBlock = useCallback(() => {
    const s = stateRef.current;
    const fx = fxRef.current;
    if (s.phase !== 'playing') {
      resetGame(true);
      return;
    }

    const prev = s.layers[s.layers.length - 1];
    const pal = pickPalette(s.cur.idx);
    const leftEdge = Math.max(prev.x, s.cur.x);
    const rightEdge = Math.min(prev.x + prev.w, s.cur.x + s.cur.w);
    const overlap = rightEdge - leftEdge;
    const layerWorldY = BASE_Y - s.layers.length * BLOCK_H;

    if (overlap <= 2) {
      s.debris.push({
        x: s.cur.x,
        y: layerWorldY,
        w: s.cur.w,
        vx: s.cur.dir * 38,
        vy: -55,
        vr: s.cur.dir * 2.5,
        rot: 0,
        color: pal.main,
        shade: pal.shade,
        alpha: 1,
      });
      s.phase = 'gameover';
      setPhase('gameover');
      fx.shake.add(0.8);
      fx.hitstop.trigger(0.06);
      playSound('impact', mutedRef.current);
      playSound('error', mutedRef.current);
      return;
    }

    let nextX = leftEdge;
    let nextW = overlap;
    const diff = Math.abs(s.cur.x - prev.x);
    const isPerfect = diff <= 6;

    if (isPerfect) {
      nextX = prev.x;
      const grow = s.combo >= 2 && prev.w < INITIAL_W ? 6 : 0;
      nextW = Math.min(INITIAL_W, prev.w + grow);
      if (grow > 0) nextX = Math.max(20, Math.min(CW - 20 - nextW, prev.x - grow / 2));
      s.combo += 1;
      s.perfectFlash = 1;
      s.dropPulse = 1;
      fx.shake.add(0.22 + Math.min(0.2, s.combo * 0.04));
      fx.particles.spawnRing(nextX + nextW / 2, layerWorldY + BLOCK_H / 2, '#f7d66b', Math.min(115, nextW * 0.72), 0.42);
      fx.particles.burst(nextX + nextW / 2, layerWorldY + 4, ['#ffe07d', '#fff7d6', pal.top], {
        count: 10 + Math.min(10, s.combo * 2),
        speed: 170,
        size: 5,
        life: 0.55,
        gravity: 210,
        kind: 'star',
      });
      fx.particles.spawnText(
        nextX + nextW / 2,
        layerWorldY - 12,
        grow > 0 ? `HOÀN HẢO ×${s.combo} (+RỘNG)` : s.combo >= 2 ? `HOÀN HẢO ×${s.combo}!` : 'CHUẨN!',
        '#d97706',
        s.combo >= 3 ? 17 : 15,
        0.85,
      );
      playComboNote(s.combo, mutedRef.current);
      playWoodblock(mutedRef.current, 1.32 + Math.min(0.5, s.combo * 0.06));
    } else {
      s.combo = 0;
      s.dropPulse = 0.6;
      const isLeftCut = s.cur.x < prev.x;
      const trimW = isLeftCut ? prev.x - s.cur.x : s.cur.x + s.cur.w - (prev.x + prev.w);
      const trimX = isLeftCut ? s.cur.x : prev.x + prev.w;
      if (trimW > 1) {
        s.debris.push({
          x: trimX,
          y: layerWorldY,
          w: trimW,
          vx: (isLeftCut ? -1 : 1) * (40 + Math.min(80, trimW)),
          vy: -35,
          vr: (isLeftCut ? -1 : 1) * 2.8,
          rot: 0,
          color: pal.main,
          shade: pal.shade,
          alpha: 1,
        });
        fx.particles.burst(isLeftCut ? prev.x : prev.x + prev.w, layerWorldY + BLOCK_H / 2, [pal.main, pal.top, '#faf8f3'], {
          count: 7,
          speed: 120,
          size: 3.5,
          life: 0.36,
          gravity: 340,
          kind: 'rect',
        });
      }
      fx.shake.add(0.14);
      playWoodblock(mutedRef.current, 0.96);
    }

    s.layers.push({x: nextX, w: nextW, color: pal.main, shade: pal.shade, top: pal.top, perfect: isPerfect});
    s.score += 1;
    setScore(s.score);
    setCombo(s.combo);
    onScoreRef.current(s.score, 'higher');

    if (s.score % 10 === 0) {
      fx.particles.spawnText(CW / 2, layerWorldY - 38, `TẦNG ${s.score}!`, '#2d6a54', 20, 1.0);
      playSound('levelup', mutedRef.current);
    }

    const visibleHeight = s.layers.length * BLOCK_H;
    s.targetCamY = Math.max(0, visibleHeight - 190);

    const nextDir = s.layers.length % 2 === 0 ? 1 : -1;
    s.cur = {
      x: nextDir === 1 ? 16 : CW - nextW - 16,
      w: nextW,
      dir: nextDir,
      speed: Math.min(355, 185 + s.score * 6.5),
      idx: s.layers.length,
    };
  }, [resetGame]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' || e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        dropBlock();
      } else if (e.key.toLowerCase() === 'r' && stateRef.current.phase !== 'ready') {
        e.preventDefault();
        resetGame(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dropBlock, resetGame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, CW, CH);
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();

    const drawBlock3D = (
      x: number,
      y: number,
      w: number,
      h: number,
      main: string,
      shade: string,
      top: string,
      glowPerfect = false,
    ) => {
      // Right bevel side
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(x + w, y);
      ctx.lineTo(x + w + EXTRUDE, y - EXTRUDE * 0.6);
      ctx.lineTo(x + w + EXTRUDE, y + h - EXTRUDE * 0.6);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Top face
      ctx.fillStyle = top;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + EXTRUDE, y - EXTRUDE * 0.6);
      ctx.lineTo(x + w + EXTRUDE, y - EXTRUDE * 0.6);
      ctx.lineTo(x + w, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Front face
      ctx.fillStyle = main;
      ctx.fillRect(x, y, w, h);

      // Subtle glossy highlight strip
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(x + 2, y + 2, Math.max(0, w - 4), 5);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x + 2, y + h - 5, Math.max(0, w - 4), 3);

      if (glowPerfect) {
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
      }

      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(x, y, w, h);
    };

    const draw = (now: number) => {
      const dt = clampDt((now - last) / 1000, 0.05);
      last = now;
      const s = stateRef.current;
      const fx = fxRef.current;
      s.elapsed += dt;

      fx.shake.update(dt, s.elapsed);
      fx.particles.update(dt);
      const simActive = fx.hitstop.tick(dt);

      if (simActive && s.phase === 'playing') {
        s.cur.x += s.cur.dir * s.cur.speed * dt;
        const maxX = CW - s.cur.w - 18;
        if (s.cur.x <= 12) {
          s.cur.x = 12;
          s.cur.dir = 1;
        } else if (s.cur.x >= maxX) {
          s.cur.x = maxX;
          s.cur.dir = -1;
        }
      }

      s.camY = damp(s.camY, s.targetCamY, 8.5, dt);
      s.perfectFlash = Math.max(0, s.perfectFlash - dt * 2.8);
      s.dropPulse = Math.max(0, s.dropPulse - dt * 4.5);

      for (let i = s.debris.length - 1; i >= 0; i--) {
        const d = s.debris[i];
        d.vy += 760 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rot += d.vr * dt;
        d.alpha -= dt * 0.85;
        if (d.alpha <= 0 || d.y - s.camY > CH + 140) s.debris.splice(i, 1);
      }

      // Dynamic altitude sky: morning -> golden sunset -> twilight -> starry space
      const alt = Math.min(1, s.score / 36);
      let topCol = '#d8eaf6';
      let botCol = '#f8f2e4';
      if (alt < 0.35) {
        const t = alt / 0.35;
        topCol = lerpColorHex('#d8eaf6', '#f2b880', t);
        botCol = lerpColorHex('#f8f2e4', '#fde6c2', t);
      } else if (alt < 0.7) {
        const t = (alt - 0.35) / 0.35;
        topCol = lerpColorHex('#f2b880', '#38466f', t);
        botCol = lerpColorHex('#fde6c2', '#c87d6b', t);
      } else {
        const t = (alt - 0.7) / 0.3;
        topCol = lerpColorHex('#38466f', '#0f172a', t);
        botCol = lerpColorHex('#c87d6b', '#1e293b', t);
      }

      const bg = ctx.createLinearGradient(0, 0, 0, CH);
      bg.addColorStop(0, topCol);
      bg.addColorStop(1, botCol);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CW, CH);

      // Stars fade in at higher floors
      if (alt > 0.42) {
        const starAlpha = Math.min(1, (alt - 0.42) / 0.45);
        for (const st of STARS) {
          const tw = 0.55 + 0.45 * Math.sin(s.elapsed * 2.5 + st.phase);
          ctx.fillStyle = `rgba(255, 250, 230, ${(starAlpha * tw).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft sun / moon orb
      const orbY = 64 + Math.min(90, s.camY * 0.08);
      const orbCol = alt > 0.62 ? 'rgba(241,245,249,0.86)' : 'rgba(255,245,204,0.85)';
      ctx.fillStyle = orbCol;
      ctx.beginPath();
      ctx.arc(CW - 88, orbY, alt > 0.62 ? 20 : 26, 0, Math.PI * 2);
      ctx.fill();

      // Parallax clouds
      const cloudAlpha = Math.max(0.08, 0.72 - alt * 0.62);
      ctx.fillStyle = `rgba(255,255,255,${cloudAlpha.toFixed(2)})`;
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 155 + s.elapsed * (4 + i * 2) + 30) % (CW + 110)) - 55;
        const cy = ((68 + i * 68 + s.camY * (0.14 + (i % 2) * 0.06)) % (CH + 60)) - 20;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.arc(cx + 22, cy - 7, 17, 0, Math.PI * 2);
        ctx.arc(cx + 42, cy + 1, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant city silhouette fading downward as tower rises
      const cityY = CH - 24 + s.camY * 0.42;
      if (cityY < CH + 120) {
        ctx.fillStyle = 'rgba(44, 58, 75, 0.12)';
        const buildings = [
          [18, 56], [52, 82], [96, 48], [134, 68], [338, 72], [386, 54], [430, 88], [478, 60],
        ];
        for (const [bx, bh] of buildings) {
          ctx.fillRect(bx, cityY - bh, 32, bh + 80);
        }
      }

      ctx.save();
      ctx.translate(fx.shake.offsetX, s.camY + fx.shake.offsetY);

      // Ground pedestal
      const pedY = BASE_Y + BLOCK_H;
      ctx.fillStyle = '#c8beae';
      ctx.fillRect(0, pedY, CW, 160);
      ctx.fillStyle = '#b4a894';
      ctx.fillRect(0, pedY, CW, 10);
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, pedY);
      ctx.lineTo(CW, pedY);
      ctx.stroke();

      // Floor milestone dashed lines every 10 layers
      for (let m = 10; m <= Math.max(10, s.layers.length + 6); m += 10) {
        const my = BASE_Y - m * BLOCK_H;
        if (my + s.camY < -20 || my + s.camY > CH + 20) continue;
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = alt > 0.55 ? 'rgba(255,255,255,0.22)' : 'rgba(26,25,23,0.16)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(16, my + BLOCK_H);
        ctx.lineTo(CW - 16, my + BLOCK_H);
        ctx.stroke();
        ctx.fillStyle = alt > 0.55 ? 'rgba(255,255,255,0.55)' : 'rgba(26,25,23,0.45)';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`Tầng ${m}`, 18, my + BLOCK_H - 5);
        ctx.restore();
      }

      // Draw stacked layers
      for (let i = 0; i < s.layers.length; i++) {
        const l = s.layers[i];
        const y = BASE_Y - i * BLOCK_H;
        if (y + s.camY > CH + 44 || y + s.camY < -44) continue;
        const isTop = i === s.layers.length - 1;
        drawBlock3D(l.x, y, l.w, BLOCK_H, l.color, l.shade, l.top, isTop && s.perfectFlash > 0.1);
      }

      // Alignment ghost guide lines & moving block
      if (s.phase === 'playing') {
        const prev = s.layers[s.layers.length - 1];
        const y = BASE_Y - s.layers.length * BLOCK_H;
        const pal = pickPalette(s.cur.idx);
        const nearPerfect = Math.abs(s.cur.x - prev.x) <= 6;

        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = nearPerfect ? 'rgba(217, 119, 6, 0.8)' : alt > 0.55 ? 'rgba(255,255,255,0.22)' : 'rgba(26,25,23,0.18)';
        ctx.lineWidth = nearPerfect ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(prev.x, y - 16);
        ctx.lineTo(prev.x, y + BLOCK_H);
        ctx.moveTo(prev.x + prev.w, y - 16);
        ctx.lineTo(prev.x + prev.w, y + BLOCK_H);
        ctx.stroke();
        ctx.restore();

        drawBlock3D(s.cur.x, y, s.cur.w, BLOCK_H, pal.main, pal.shade, pal.top, nearPerfect);
      }

      // Falling debris
      for (const d of s.debris) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, d.alpha);
        ctx.translate(d.x + d.w / 2, d.y + BLOCK_H / 2);
        ctx.rotate(d.rot);
        ctx.fillStyle = d.shade;
        ctx.fillRect(-d.w / 2 + 3, -BLOCK_H / 2 - 3, d.w, BLOCK_H);
        ctx.fillStyle = d.color;
        ctx.fillRect(-d.w / 2, -BLOCK_H / 2, d.w, BLOCK_H);
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-d.w / 2, -BLOCK_H / 2, d.w, BLOCK_H);
        ctx.restore();
      }

      // Pooled FX particles & floating text
      fx.particles.draw(ctx);
      ctx.restore();

      // Subtle top flash on perfect drop
      if (s.perfectFlash > 0) {
        ctx.fillStyle = `rgba(255, 232, 150, ${(s.perfectFlash * 0.16).toFixed(3)})`;
        ctx.fillRect(0, 0, CW, CH);
      }

      // On-canvas floating score during active play
      if (s.phase === 'playing') {
        ctx.save();
        ctx.font = `700 ${28 + s.dropPulse * 6}px "Bricolage Grotesque", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = alt > 0.55 ? 'rgba(255,255,255,0.94)' : 'rgba(26,25,23,0.88)';
        ctx.fillText(String(s.score), CW / 2, 42);
        ctx.restore();
      }

      // Ready / Gameover overlays
      if (s.phase !== 'playing') {
        ctx.fillStyle = 'rgba(250, 248, 243, 0.78)';
        ctx.fillRect(0, 0, CW, CH);

        const cardW = 310;
        const cardH = s.phase === 'gameover' ? 148 : 114;
        const cx = (CW - cardW) / 2;
        const cy = (CH - cardH) / 2;
        roundRectPath(ctx, cx, cy, cardW, cardH, 18);
        ctx.fillStyle = '#fffdf8';
        ctx.fill();
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#1a1917';
        ctx.font = '700 22px "Bricolage Grotesque", sans-serif';
        ctx.fillText(
          s.phase === 'ready' ? 'Tháp Chồng Vô Tận' : `Tháp cao ${s.score} tầng!`,
          CW / 2,
          cy + 40,
        );

        if (s.phase === 'gameover') {
          const medal = computeMedal(s.score, [8, 16, 28, 45]);
          ctx.fillStyle = medal.color;
          ctx.beginPath();
          ctx.arc(CW / 2 - 58, cy + 76, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = medal.rim;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#1a1917';
          ctx.font = '600 13px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(`Hạng: ${medal.label}  ·  Kỷ lục: ${Math.max(highScoreRef.current, s.score)}`, CW / 2 - 38, cy + 81);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#5c5850';
          ctx.font = '13px "Be Vietnam Pro", sans-serif';
          ctx.fillText('Chạm khung hoặc nhấn Space để chơi lại', CW / 2, cy + 116);
        } else {
          ctx.fillStyle = '#5c5850';
          ctx.font = '13px "Be Vietnam Pro", sans-serif';
          ctx.fillText('Xếp khít để giữ chiều rộng và lên chuỗi', CW / 2, cy + 74);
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
          Số tầng: <strong className="text-ink font-bold">{score}</strong>
        </span>
        {combo > 0 && <span className="text-accent font-bold">Chuỗi chuẩn ×{combo}</span>}
        {highScore !== undefined && <span>Kỷ lục: {highScore}</span>}
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={dropBlock}
        className="w-full aspect-[52/36] rounded-2xl border-2 border-ink shadow-sm touch-none select-none cursor-pointer bg-[#f8f3e8]"
      />

      <button
        type="button"
        data-start={phase !== 'playing' ? 'true' : undefined}
        onClick={dropBlock}
        className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer active:scale-95 transition-transform"
      >
        {phase === 'playing' ? 'Thả tầng (Space)' : phase === 'gameover' ? 'Chơi lại' : 'Bắt đầu xếp tháp'}
      </button>
    </div>
  );
}
