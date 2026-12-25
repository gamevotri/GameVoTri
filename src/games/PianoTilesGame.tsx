import {useCallback, useEffect, useRef, useState} from 'react';
import {playSingingBowl} from '../lib/asmrAudio';
import {playSound} from '../lib/sound';
import {
  calculateComboBonus,
  clampDt,
  ParticlePool,
  roundRectPath,
  setupHiDpiCanvas,
  ShakeController,
} from '../lib/gameFx';
import type {MiniGameProps} from '../types';

interface Tile {
  id: number;
  col: number;
  y: number;
  hit: boolean;
  noteHz: number;
}

const CW = 360;
const CH = 448;
const LANES = 4;
const LANE_W = CW / LANES;
const TILE_H = 74;
const HIT_Y = CH - 92;
const LANE_KEYS = ['D', 'F', 'J', 'K'];
const LANE_COLORS = ['#e04626', '#d99b26', '#2d6a54', '#4f8cb5'];

// Recognizable classic melodies (note frequency + lane)
const SONGS: Array<{name: string; seq: Array<[number, number]>}> = [
  {
    name: 'Twinkle Twinkle',
    seq: [
      [261.63, 0], [261.63, 0], [392.0, 2], [392.0, 2],
      [440.0, 3], [440.0, 3], [392.0, 2],
      [349.23, 1], [349.23, 1], [329.63, 2], [329.63, 2],
      [293.66, 1], [293.66, 1], [261.63, 0],
    ],
  },
  {
    name: 'Ode to Joy',
    seq: [
      [329.63, 2], [329.63, 2], [349.23, 3], [392.0, 1],
      [392.0, 1], [349.23, 3], [329.63, 2], [293.66, 1],
      [261.63, 0], [261.63, 0], [293.66, 1], [329.63, 2],
      [329.63, 2], [293.66, 1], [293.66, 1],
    ],
  },
  {
    name: 'Für Elise',
    seq: [
      [659.25, 3], [622.25, 2], [659.25, 3], [622.25, 2],
      [659.25, 3], [493.88, 1], [587.33, 2], [523.25, 1],
      [440.0, 0], [261.63, 0], [329.63, 1], [440.0, 2], [493.88, 3],
    ],
  },
];

export function PianoTilesGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [songIdx, setSongIdx] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');

  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const songIdxRef = useRef(songIdx);
  const startedRef = useRef(false);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;
  songIdxRef.current = songIdx;

  const fxRef = useRef({
    particles: new ParticlePool(96),
    shake: new ShakeController(5, 3.8),
  });

  const stateRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'gameover',
    tiles: [] as Tile[],
    score: 0,
    combo: 0,
    lives: 3,
    nextId: 1,
    spawnDist: 0,
    laneFlash: [0, 0, 0, 0],
    lanePress: [0, 0, 0, 0],
    noteCursor: 0,
    elapsed: 0,
    hitPulse: 0,
  });

  const startGame = useCallback(() => {
    const s = stateRef.current;
    fxRef.current.particles.clear();
    fxRef.current.shake.reset();
    s.tiles = [];
    s.score = 0;
    s.combo = 0;
    s.lives = 3;
    s.nextId = 1;
    s.spawnDist = 140;
    s.laneFlash = [0, 0, 0, 0];
    s.lanePress = [0, 0, 0, 0];
    s.noteCursor = 0;
    s.phase = 'playing';
    setScore(0);
    setCombo(0);
    setLives(3);
    setPhase('playing');
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }
    playSound('click', mutedRef.current);
  }, []);

  const tapLane = useCallback((col: number) => {
    const s = stateRef.current;
    const fx = fxRef.current;
    if (s.phase !== 'playing') return;
    s.laneFlash[col] = 0.25;
    s.lanePress[col] = 0.14;

    let bestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < s.tiles.length; i++) {
      const t = s.tiles[i];
      if (t.hit || t.col !== col) continue;
      const center = t.y + TILE_H / 2;
      const dist = Math.abs(center - HIT_Y);
      if (dist <= 70 && dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }

    const cx = col * LANE_W + LANE_W / 2;
    if (bestIdx >= 0) {
      const tile = s.tiles[bestIdx];
      tile.hit = true;
      const isPerfect = bestDist < 26;
      s.combo += 1;
      const gained = calculateComboBonus(isPerfect ? 2 : 1, s.combo, 8, 4);
      s.score += gained;
      s.hitPulse = isPerfect ? 1 : 0.6;
      setScore(s.score);
      setCombo(s.combo);
      onScoreRef.current(s.score, 'higher');
      playSingingBowl(mutedRef.current, tile.noteHz);

      fx.particles.spawnRing(cx, HIT_Y, isPerfect ? '#f4c542' : LANE_COLORS[col], isPerfect ? 44 : 32, 0.34);
      fx.particles.burst(cx, HIT_Y, [LANE_COLORS[col], '#fff4b8', '#ffffff'], {
        count: isPerfect ? 10 : 6,
        speed: 145,
        size: 3.8,
        life: 0.4,
        gravity: 210,
        kind: isPerfect ? 'star' : 'dot',
      });
      fx.particles.spawnText(cx, HIT_Y - 40, isPerfect ? `CHUẨN +${gained}` : `TỐT +${gained}`, isPerfect ? '#b45309' : '#2d6a54', 13, 0.55);
    } else {
      s.combo = 0;
      setCombo(0);
      s.lives = Math.max(0, s.lives - 1);
      setLives(s.lives);
      fx.shake.add(0.42);
      fx.particles.spawnText(cx, HIT_Y - 36, 'TRƯỢT!', '#e04626', 14, 0.6);
      playSound('error', mutedRef.current);
      if (s.lives <= 0) {
        s.phase = 'gameover';
        setPhase('gameover');
      }
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      let col = -1;
      if (k === 'd' || k === '1') col = 0;
      else if (k === 'f' || k === '2') col = 1;
      else if (k === 'j' || k === '3') col = 2;
      else if (k === 'k' || k === '4') col = 3;
      else if (e.code === 'Space' && stateRef.current.phase !== 'playing') {
        e.preventDefault();
        startGame();
        return;
      }
      if (col >= 0) {
        e.preventDefault();
        tapLane(col);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [startGame, tapLane]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, CW, CH);
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = clampDt((now - last) / 1000, 0.04);
      last = now;
      const s = stateRef.current;
      const fx = fxRef.current;
      s.elapsed += dt;

      fx.shake.update(dt, s.elapsed);
      fx.particles.update(dt);
      s.hitPulse = Math.max(0, s.hitPulse - dt * 4);

      if (s.phase === 'playing') {
        const speed = 175 + Math.min(200, s.score * 2.1);
        s.spawnDist += speed * dt;
        const minSpacing = Math.max(96, 134 - Math.min(30, s.score * 0.35));

        if (s.spawnDist >= minSpacing) {
          s.spawnDist = 0;
          const song = SONGS[songIdxRef.current];
          const [noteHz, col] = song.seq[s.noteCursor % song.seq.length];
          s.noteCursor += 1;
          s.tiles.push({id: s.nextId++, col, y: -TILE_H, hit: false, noteHz});
        }

        let missedCount = 0;
        for (let i = s.tiles.length - 1; i >= 0; i--) {
          const t = s.tiles[i];
          t.y += speed * dt;
          if (!t.hit && t.y > HIT_Y + 54) {
            t.hit = true;
            missedCount += 1;
          }
          if (t.y > CH + 24) s.tiles.splice(i, 1);
        }

        if (missedCount > 0) {
          s.combo = 0;
          setCombo(0);
          s.lives = Math.max(0, s.lives - missedCount);
          setLives(s.lives);
          fx.shake.add(0.45);
          playSound('error', mutedRef.current);
          if (s.lives <= 0) {
            s.phase = 'gameover';
            setPhase('gameover');
          }
        }
      }

      for (let i = 0; i < LANES; i++) {
        if (s.laneFlash[i] > 0) s.laneFlash[i] = Math.max(0, s.laneFlash[i] - dt);
        if (s.lanePress[i] > 0) s.lanePress[i] = Math.max(0, s.lanePress[i] - dt);
      }

      const fever = s.combo >= 15;
      ctx.fillStyle = fever ? '#fdf5e6' : '#faf8f3';
      ctx.fillRect(0, 0, CW, CH);

      ctx.save();
      ctx.translate(fx.shake.offsetX, fx.shake.offsetY);

      // Hit zone highlight band
      const bandAlpha = 0.08 + s.hitPulse * 0.09 + (fever ? 0.05 : 0);
      ctx.fillStyle = fever
        ? `rgba(217, 155, 38, ${bandAlpha.toFixed(3)})`
        : `rgba(224, 70, 38, ${bandAlpha.toFixed(3)})`;
      ctx.fillRect(0, HIT_Y - 38, CW, 76);

      // Lane flash columns & dividers
      for (let i = 0; i < LANES; i++) {
        if (s.laneFlash[i] > 0) {
          ctx.fillStyle = LANE_COLORS[i];
          ctx.globalAlpha = s.laneFlash[i] * 0.95;
          ctx.fillRect(i * LANE_W, 0, LANE_W, CH);
          ctx.globalAlpha = 1;
        }
        if (i > 0) {
          ctx.strokeStyle = '#ddd6c7';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(i * LANE_W, 0);
          ctx.lineTo(i * LANE_W, CH);
          ctx.stroke();
        }
      }

      // Draw falling tiles
      for (const t of s.tiles) {
        const x = t.col * LANE_W + 6;
        const w = LANE_W - 12;
        if (t.hit) {
          roundRectPath(ctx, x, t.y, w, TILE_H, 10);
          ctx.fillStyle = 'rgba(45, 106, 84, 0.16)';
          ctx.fill();
          continue;
        }
        roundRectPath(ctx, x, t.y, w, TILE_H, 10);
        ctx.fillStyle = '#1f2329';
        ctx.fill();
        // Color top stripe
        roundRectPath(ctx, x + 3, t.y + 3, w - 6, 12, 6);
        ctx.fillStyle = LANE_COLORS[t.col];
        ctx.fill();
        // Subtle glossy sheen
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(x + 8, t.y + 20, w - 16, 4);
        roundRectPath(ctx, x, t.y, w, TILE_H, 10);
        ctx.strokeStyle = '#0f1114';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Hit line
      ctx.strokeStyle = fever ? '#d99b26' : '#e04626';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, HIT_Y);
      ctx.lineTo(CW, HIT_Y);
      ctx.stroke();

      // Tactile 3D piano keys at bottom
      const keyTop = CH - 52;
      for (let i = 0; i < LANES; i++) {
        const pressed = s.lanePress[i] > 0;
        const kx = i * LANE_W + 4;
        const kw = LANE_W - 8;
        const ky = keyTop + (pressed ? 3 : 0);
        const kh = 46 - (pressed ? 3 : 0);
        roundRectPath(ctx, kx, ky, kw, kh, 8);
        ctx.fillStyle = pressed ? LANE_COLORS[i] : '#fffdf9';
        ctx.fill();
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = pressed ? '#ffffff' : '#5c5850';
        ctx.fillText(LANE_KEYS[i], i * LANE_W + LANE_W / 2, ky + kh / 2 + 5);
      }

      fx.particles.draw(ctx);
      ctx.restore();

      if (s.phase !== 'playing') {
        ctx.fillStyle = 'rgba(250, 248, 243, 0.8)';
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
        ctx.fillText(
          s.phase === 'ready' ? 'Phím Đàn Rơi' : `Điểm: ${s.score}!`,
          CW / 2,
          CH / 2 - 12,
        );
        ctx.fillStyle = '#5c5850';
        ctx.font = '13px "Be Vietnam Pro", sans-serif';
        ctx.fillText(
          'Chạm đúng làn hoặc dùng phím D · F · J · K',
          CW / 2,
          CH / 2 + 18,
        );
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3 py-2" data-game-state={phase}>
      <div className="w-full flex items-center justify-between px-3 font-mono text-xs text-ink-muted tabular-nums">
        <span>
          Điểm: <strong className="text-ink font-bold">{score}</strong>
          {combo >= 3 && <span className="text-accent font-bold ml-1.5">×{combo}</span>}
        </span>
        <span>Tim: {'❤️'.repeat(lives) || '0'}</span>
        {highScore !== undefined && <span>Kỷ lục: {highScore}</span>}
      </div>

      {/* Song picker */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {SONGS.map((song, idx) => (
          <button
            key={song.name}
            type="button"
            onClick={() => setSongIdx(idx)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer border transition-colors ${
              songIdx === idx
                ? 'bg-ink text-white border-ink'
                : 'bg-surface border-hairline text-ink-muted hover:text-ink'
            }`}
          >
            {song.name}
          </button>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          if (stateRef.current.phase !== 'playing') {
            startGame();
            return;
          }
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * CW;
          const col = Math.max(0, Math.min(LANES - 1, Math.floor(x / LANE_W)));
          tapLane(col);
        }}
        className="w-full max-w-[340px] aspect-[36/44.8] rounded-2xl border-2 border-ink shadow-md touch-none select-none cursor-pointer bg-[#faf8f3]"
      />

      {phase !== 'playing' && (
        <button
          type="button"
          data-start="true"
          onClick={startGame}
          className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer active:scale-95 transition-transform"
        >
          {phase === 'gameover' ? 'Chơi lại' : 'Bắt đầu chơi đàn'}
        </button>
      )}
    </div>
  );
}
