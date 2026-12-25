import {createContext, useCallback, useContext, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../../lib/sound';
import {clampDt, ParticlePool, setupHiDpiCanvas, ShakeController} from '../../lib/gameFx';
import type {MiniGameProps} from '../../types';
import {MiniDpad, useDualKeys, VirtualJoystick} from './Controls2P';
import type {Vec2} from './Controls2P';

const Tournament2PContext = createContext<{
  playerLabels?: [string, string];
  onTournamentFinish?: (winnerSlot: 0 | 1 | 'draw') => void;
}>({});

export type TwoPlayerMode =
  | 'pong'
  | 'hockey'
  | 'snake'
  | 'dodge'
  | 'blaster'
  | 'traffic'
  | 'lines'
  | 'sumo'
  | 'quickdraw'
  | 'mash'
  | 'colortap'
  | 'quicktouch'
  | 'math'
  | 'whack';

export const TWO_PLAYER_MAP: Record<string, TwoPlayerMode> = {
  'm-041': 'pong',
  'm-051': 'hockey',
  'm-044': 'snake',
  'ran-san-moi': 'snake',
  'm-045': 'dodge',
  'm-049': 'blaster',
  'm-052': 'traffic',
  'm-007': 'lines',
  'm-057': 'sumo',
  'm-101': 'quickdraw',
  'phan-xa': 'quickdraw',
  'm-105': 'mash',
  'm-001': 'colortap',
  'm-010': 'quicktouch',
  'm-039': 'math',
  'm-184': 'whack',
};

const P1_COL = '#2c6a9c';
const P2_COL = '#e04626';

function ScoreHeader({s1, s2, label1 = 'P1 (Xanh)', label2 = 'P2 (Đỏ)', unit = '', winner, onReset}: {
  s1: number;
  s2: number;
  label1?: string;
  label2?: string;
  unit?: string;
  winner: string | null;
  onReset: () => void;
}) {
  const {playerLabels, onTournamentFinish} = useContext(Tournament2PContext);
  const lastReportedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!onTournamentFinish || !winner) {
      lastReportedRef.current = null;
      return;
    }
    if (lastReportedRef.current === winner) return;
    const isP1Win = winner.startsWith('P1') && winner.includes('thắng');
    const isP2Win = winner.startsWith('P2') && winner.includes('thắng');
    const isDraw = winner.startsWith('Hòa') || winner.startsWith('Cùng');
    if (isP1Win || isP2Win || isDraw) {
      lastReportedRef.current = winner;
      onTournamentFinish(isDraw ? 'draw' : isP1Win ? 0 : 1);
    }
  }, [winner, onTournamentFinish]);

  const resolvedLabel1 = playerLabels?.[0] || label1;
  const resolvedLabel2 = playerLabels?.[1] || label2;

  return (
    <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
      <span className="font-bold" style={{color: P1_COL}}>
        {resolvedLabel1}: {s1}{unit}
      </span>
      <span className="text-ink-muted font-semibold">
        {winner ?? 'Đang so tài 2 người'}
      </span>
      <div className="flex items-center gap-2">
        <span className="font-bold" style={{color: P2_COL}}>
          {resolvedLabel2}: {s2}{unit}
        </span>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-hairline bg-surface hover:bg-surface-muted text-ink font-sans font-semibold cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Đấu lại
        </button>
      </div>
    </div>
  );
}

// ---------- 1. PONG 2P (m-041) ----------
function Pong2P({muted, onPlayStart, onScore}: MiniGameProps) {
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [winner, setWinner] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const joy1 = useRef<Vec2>({x: 0, y: 0});
  const joy2 = useRef<Vec2>({x: 0, y: 0});
  const keys = useDualKeys();
  const started = useRef(false);
  const mutedRef = useRef(muted);
  const onPlayStartRef = useRef(onPlayStart);
  const onScoreRef = useRef(onScore);
  mutedRef.current = muted;
  onPlayStartRef.current = onPlayStart;
  onScoreRef.current = onScore;

  useEffect(() => {
    if (!started.current) {
      started.current = true;
      onPlayStartRef.current();
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = 520;
    const H = 300;
    const ctx = setupHiDpiCanvas(canvas, W, H);
    if (!ctx) return;
    const padH = 68;
    const particles = new ParticlePool(48);
    const shake = new ShakeController(5, 3.8);
    const trail: Array<{x: number; y: number}> = [];
    const st = {
      y1: H / 2 - padH / 2,
      y2: H / 2 - padH / 2,
      bx: W / 2,
      by: H / 2,
      vx: Math.random() < 0.5 ? 3.8 : -3.8,
      vy: (Math.random() - 0.5) * 4,
      s1: 0,
      s2: 0,
      over: false,
    };
    const serve = (dir: number) => {
      st.bx = W / 2;
      st.by = H / 2;
      st.vx = dir * 3.9;
      st.vy = (Math.random() - 0.5) * 4.2;
      trail.length = 0;
    };
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    const loop = (now: number) => {
      const dt = clampDt((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;
      const scale = dt * 60;
      shake.update(dt, elapsed);
      particles.update(dt);

      const k = keys.current;
      const v1 = (k.p1.down ? 1 : 0) - (k.p1.up ? 1 : 0) + joy1.current.y;
      const v2 = (k.p2.down ? 1 : 0) - (k.p2.up ? 1 : 0) + joy2.current.y;
      if (!st.over) {
        st.y1 = Math.max(8, Math.min(H - padH - 8, st.y1 + v1 * 5.2 * scale));
        st.y2 = Math.max(8, Math.min(H - padH - 8, st.y2 + v2 * 5.2 * scale));
        st.bx += st.vx * scale;
        st.by += st.vy * scale;
        trail.push({x: st.bx, y: st.by});
        if (trail.length > 10) trail.shift();
        if (st.by < 8 || st.by > H - 8) {
          st.vy *= -1;
          st.by = Math.max(8, Math.min(H - 8, st.by));
          particles.burst(st.bx, st.by, ['#ffffff', '#94a3b8'], {count: 4, speed: 90, size: 2.5, life: 0.25, gravity: 0});
          playSound('tick', mutedRef.current, 1.15);
        }
        if (st.bx < 28 && st.by > st.y1 - 6 && st.by < st.y1 + padH + 6 && st.vx < 0) {
          st.vx = -st.vx * 1.06;
          st.vx = Math.min(9.5, Math.max(-9.5, st.vx));
          st.vy += ((st.by - (st.y1 + padH / 2)) / padH) * 4;
          shake.add(0.22);
          particles.burst(26, st.by, [P1_COL, '#93c5fd', '#ffffff'], {count: 7, speed: 120, size: 3.2, life: 0.3, gravity: 0});
          playSound('pop', mutedRef.current);
        }
        if (st.bx > W - 28 && st.by > st.y2 - 6 && st.by < st.y2 + padH + 6 && st.vx > 0) {
          st.vx = -st.vx * 1.06;
          st.vx = Math.min(9.5, Math.max(-9.5, st.vx));
          st.vy += ((st.by - (st.y2 + padH / 2)) / padH) * 4;
          shake.add(0.22);
          particles.burst(W - 26, st.by, [P2_COL, '#fca5a5', '#ffffff'], {count: 7, speed: 120, size: 3.2, life: 0.3, gravity: 0});
          playSound('pop', mutedRef.current);
        }
        if (st.bx < 0) {
          st.s2 += 1;
          setScores([st.s1, st.s2]);
          shake.add(0.5);
          playSound('combo', mutedRef.current);
          onScoreRef.current(Math.max(st.s1, st.s2), 'higher');
          if (st.s2 >= 7) { st.over = true; setWinner('P2 (Đỏ) thắng!'); playSound('win', mutedRef.current); }
          else serve(1);
        } else if (st.bx > W) {
          st.s1 += 1;
          setScores([st.s1, st.s2]);
          shake.add(0.5);
          playSound('combo', mutedRef.current);
          onScoreRef.current(Math.max(st.s1, st.s2), 'higher');
          if (st.s1 >= 7) { st.over = true; setWinner('P1 (Xanh) thắng!'); playSound('win', mutedRef.current); }
          else serve(-1);
        }
      }

      ctx.fillStyle = '#1f2933';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(shake.offsetX, shake.offsetY);
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = P1_COL;
      ctx.fillRect(14, st.y1, 12, padH);
      ctx.fillStyle = P2_COL;
      ctx.fillRect(W - 26, st.y2, 12, padH);
      for (let i = 0; i < trail.length; i++) {
        const t = (i + 1) / trail.length;
        ctx.fillStyle = `rgba(250,248,243,${(t * 0.35).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(trail[i].x, trail[i].y, 7 * t, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#faf8f3';
      ctx.beginPath(); ctx.arc(st.bx, st.by, 8, 0, Math.PI * 2); ctx.fill();
      particles.draw(ctx);
      ctx.restore();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [round, keys]);

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-3">
      <ScoreHeader s1={scores[0]} s2={scores[1]} winner={winner} onReset={() => { setScores([0, 0]); setWinner(null); setRound((r) => r + 1); }} />
      <canvas ref={canvasRef} className="w-full aspect-[52/30] rounded-xl border-2 border-ink bg-[#1f2933]" />
      <div className="w-full flex items-center justify-between px-2">
        <VirtualJoystick label="P1 (Xanh)" hint="W / S" color={P1_COL} verticalOnly onChange={(v) => { joy1.current = v; }} />
        <span className="text-[11px] font-mono text-ink-muted hidden sm:block">Chạm 7 điểm thắng</span>
        <VirtualJoystick label="P2 (Đỏ)" hint="↑ / ↓" color={P2_COL} verticalOnly onChange={(v) => { joy2.current = v; }} />
      </div>
    </div>
  );
}

// ---------- 2. AIR HOCKEY 2P (m-051) ----------
function Hockey2P({muted, onPlayStart, onScore}: MiniGameProps) {
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [winner, setWinner] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const joy1 = useRef<Vec2>({x: 0, y: 0});
  const joy2 = useRef<Vec2>({x: 0, y: 0});
  const keys = useDualKeys();
  const started = useRef(false);
  const mutedRef = useRef(muted);
  const onPlayStartRef = useRef(onPlayStart);
  const onScoreRef = useRef(onScore);
  mutedRef.current = muted;
  onPlayStartRef.current = onPlayStart;
  onScoreRef.current = onScore;

  useEffect(() => {
    if (!started.current) { started.current = true; onPlayStartRef.current(); }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = 520;
    const H = 300;
    const ctx = setupHiDpiCanvas(canvas, W, H);
    if (!ctx) return;
    const particles = new ParticlePool(48);
    const shake = new ShakeController(5, 3.8);
    const trail: Array<{x: number; y: number}> = [];
    const goalTop = 98;
    const goalBot = 202;
    const st = {
      p1: {x: 82, y: H / 2, r: 22},
      p2: {x: W - 82, y: H / 2, r: 22},
      pk: {x: W / 2, y: H / 2, vx: (Math.random() < 0.5 ? 1 : -1) * 2.5, vy: (Math.random() - 0.5) * 2, r: 13},
      s1: 0,
      s2: 0,
      over: false,
    };
    const hit = (p: {x: number; y: number; r: number}, pvX: number, pvY: number, color: string) => {
      const dx = st.pk.x - p.x;
      const dy = st.pk.y - p.y;
      const d = Math.hypot(dx, dy);
      const minD = p.r + st.pk.r;
      if (d < minD && d > 0) {
        const nx = dx / d;
        const ny = dy / d;
        st.pk.x = p.x + nx * minD;
        st.pk.y = p.y + ny * minD;
        const kick = 5.6;
        st.pk.vx = nx * kick + pvX * 0.4;
        st.pk.vy = ny * kick + pvY * 0.4;
        shake.add(0.2);
        particles.burst(st.pk.x, st.pk.y, [color, '#ffffff'], {count: 6, speed: 120, size: 3, life: 0.28, gravity: 0});
        playSound('pop', mutedRef.current);
      }
    };
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    const loop = (now: number) => {
      const dt = clampDt((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;
      const scale = dt * 60;
      shake.update(dt, elapsed);
      particles.update(dt);

      const k = keys.current;
      const v1x = ((k.p1.right ? 1 : 0) - (k.p1.left ? 1 : 0) + joy1.current.x) * 4.8;
      const v1y = ((k.p1.down ? 1 : 0) - (k.p1.up ? 1 : 0) + joy1.current.y) * 4.8;
      const v2x = ((k.p2.right ? 1 : 0) - (k.p2.left ? 1 : 0) + joy2.current.x) * 4.8;
      const v2y = ((k.p2.down ? 1 : 0) - (k.p2.up ? 1 : 0) + joy2.current.y) * 4.8;
      if (!st.over) {
        st.p1.x = Math.max(26, Math.min(W / 2 - 26, st.p1.x + v1x * scale));
        st.p1.y = Math.max(26, Math.min(H - 26, st.p1.y + v1y * scale));
        st.p2.x = Math.max(W / 2 + 26, Math.min(W - 26, st.p2.x + v2x * scale));
        st.p2.y = Math.max(26, Math.min(H - 26, st.p2.y + v2y * scale));
        hit(st.p1, v1x, v1y, P1_COL);
        hit(st.p2, v2x, v2y, P2_COL);
        st.pk.x += st.pk.vx * scale;
        st.pk.y += st.pk.vy * scale;
        const friction = Math.pow(0.994, scale);
        st.pk.vx *= friction;
        st.pk.vy *= friction;
        trail.push({x: st.pk.x, y: st.pk.y});
        if (trail.length > 8) trail.shift();
        if (st.pk.y < 14 || st.pk.y > H - 14) {
          st.pk.vy *= -1;
          st.pk.y = Math.max(14, Math.min(H - 14, st.pk.y));
          playSound('tick', mutedRef.current, 1.1);
        }
        const inGoal = st.pk.y > goalTop && st.pk.y < goalBot;
        if (!inGoal && (st.pk.x < 14 || st.pk.x > W - 14)) {
          st.pk.vx *= -1;
          st.pk.x = Math.max(14, Math.min(W - 14, st.pk.x));
          playSound('tick', mutedRef.current, 1.1);
        } else if (st.pk.x < -8) {
          st.s2 += 1; setScores([st.s1, st.s2]); shake.add(0.55); playSound('combo', mutedRef.current);
          onScoreRef.current(Math.max(st.s1, st.s2), 'higher');
          st.pk = {x: W / 2, y: H / 2, vx: -1.8, vy: 0, r: 13};
          trail.length = 0;
          if (st.s2 >= 5) { st.over = true; setWinner('P2 (Đỏ) thắng!'); playSound('win', mutedRef.current); }
        } else if (st.pk.x > W + 8) {
          st.s1 += 1; setScores([st.s1, st.s2]); shake.add(0.55); playSound('combo', mutedRef.current);
          onScoreRef.current(Math.max(st.s1, st.s2), 'higher');
          st.pk = {x: W / 2, y: H / 2, vx: 1.8, vy: 0, r: 13};
          trail.length = 0;
          if (st.s1 >= 5) { st.over = true; setWinner('P1 (Xanh) thắng!'); playSound('win', mutedRef.current); }
        }
      }
      ctx.fillStyle = '#e7f2f6'; ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(shake.offsetX, shake.offsetY);
      ctx.strokeStyle = '#9bb6c2'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = P1_COL; ctx.fillRect(0, goalTop, 8, goalBot - goalTop);
      ctx.fillStyle = P2_COL; ctx.fillRect(W - 8, goalTop, 8, goalBot - goalTop);
      for (let i = 0; i < trail.length; i++) {
        const t = (i + 1) / trail.length;
        ctx.fillStyle = `rgba(26,25,23,${(t * 0.18).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(trail[i].x, trail[i].y, st.pk.r * t, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = P1_COL; ctx.beginPath(); ctx.arc(st.p1.x, st.p1.y, st.p1.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1a1917'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = P2_COL; ctx.beginPath(); ctx.arc(st.p2.x, st.p2.y, st.p2.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1a1917'; ctx.beginPath(); ctx.arc(st.pk.x, st.pk.y, st.pk.r, 0, Math.PI * 2); ctx.fill();
      particles.draw(ctx);
      ctx.restore();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [round, keys]);

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-3">
      <ScoreHeader s1={scores[0]} s2={scores[1]} winner={winner} onReset={() => { setScores([0, 0]); setWinner(null); setRound((r) => r + 1); }} />
      <canvas ref={canvasRef} className="w-full aspect-[52/30] rounded-xl border-2 border-ink bg-[#e7f2f6]" />
      <div className="w-full flex items-center justify-between px-2">
        <VirtualJoystick label="P1 (Xanh)" hint="WASD" color={P1_COL} onChange={(v) => { joy1.current = v; }} />
        <span className="text-[11px] font-mono text-ink-muted hidden sm:block">Vào 5 bàn thắng</span>
        <VirtualJoystick label="P2 (Đỏ)" hint="Phím mũi tên" color={P2_COL} onChange={(v) => { joy2.current = v; }} />
      </div>
    </div>
  );
}

// ---------- 3. SNAKE DUEL 2P (m-044, ran-san-moi) ----------
function Snake2P({muted, onPlayStart, onScore}: MiniGameProps) {
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [winner, setWinner] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dir1Ref = useRef<Vec2>({x: 1, y: 0});
  const dir2Ref = useRef<Vec2>({x: -1, y: 0});
  const started = useRef(false);
  const mutedRef = useRef(muted);
  const onPlayStartRef = useRef(onPlayStart);
  const onScoreRef = useRef(onScore);
  mutedRef.current = muted;
  onPlayStartRef.current = onPlayStart;
  onScoreRef.current = onScore;

  const setDir = useCallback((p: 1 | 2, d: Vec2) => {
    const target = p === 1 ? dir1Ref : dir2Ref;
    if (d.x === -target.current.x && d.y === -target.current.y) return;
    target.current = d;
  }, []);

  useDualKeys(undefined, setDir);

  useEffect(() => {
    if (!started.current) { started.current = true; onPlayStartRef.current(); }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const cols = 26;
    const rows = 15;
    const sz = 20;
    dir1Ref.current = {x: 1, y: 0};
    dir2Ref.current = {x: -1, y: 0};
    let s1 = [{x: 4, y: 7}, {x: 3, y: 7}, {x: 2, y: 7}];
    let s2 = [{x: cols - 5, y: 7}, {x: cols - 4, y: 7}, {x: cols - 3, y: 7}];
    let food = {x: 13, y: 7};
    let pts1 = 0;
    let pts2 = 0;
    let over = false;

    const placeFood = () => {
      food = {x: 1 + Math.floor(Math.random() * (cols - 2)), y: 1 + Math.floor(Math.random() * (rows - 2))};
    };

    const draw = () => {
      ctx.fillStyle = '#e7f0ea';
      ctx.fillRect(0, 0, cols * sz, rows * sz);
      ctx.fillStyle = '#d99b26';
      ctx.beginPath(); ctx.arc(food.x * sz + sz / 2, food.y * sz + sz / 2, 7.5, 0, Math.PI * 2); ctx.fill();
      s1.forEach((c, i) => {
        ctx.fillStyle = i === 0 ? '#1c4d75' : P1_COL;
        ctx.fillRect(c.x * sz + 1, c.y * sz + 1, sz - 2, sz - 2);
      });
      s2.forEach((c, i) => {
        ctx.fillStyle = i === 0 ? '#a82c13' : P2_COL;
        ctx.fillRect(c.x * sz + 1, c.y * sz + 1, sz - 2, sz - 2);
      });
    };
    draw();

    const id = window.setInterval(() => {
      if (over) return;
      const n1 = {x: s1[0].x + dir1Ref.current.x, y: s1[0].y + dir1Ref.current.y};
      const n2 = {x: s2[0].x + dir2Ref.current.x, y: s2[0].y + dir2Ref.current.y};
      const hit1 =
        n1.x < 0 || n1.x >= cols || n1.y < 0 || n1.y >= rows ||
        s1.some((c) => c.x === n1.x && c.y === n1.y) || s2.some((c) => c.x === n1.x && c.y === n1.y);
      const hit2 =
        n2.x < 0 || n2.x >= cols || n2.y < 0 || n2.y >= rows ||
        s2.some((c) => c.x === n2.x && c.y === n2.y) || s1.some((c) => c.x === n2.x && c.y === n2.y);

      if (hit1 || hit2) {
        over = true;
        playSound('error', mutedRef.current);
        setWinner(hit1 && hit2 ? 'Hòa nhau!' : hit1 ? 'P2 (Đỏ) thắng!' : 'P1 (Xanh) thắng!');
        return;
      }
      s1.unshift(n1);
      if (n1.x === food.x && n1.y === food.y) { pts1 += 1; setScores([pts1, pts2]); playSound('eat', mutedRef.current); onScoreRef.current(Math.max(pts1, pts2), 'higher'); placeFood(); }
      else s1.pop();
      s2.unshift(n2);
      if (n2.x === food.x && n2.y === food.y) { pts2 += 1; setScores([pts1, pts2]); playSound('eat', mutedRef.current); onScoreRef.current(Math.max(pts1, pts2), 'higher'); placeFood(); }
      else s2.pop();
      draw();
    }, 150);

    return () => window.clearInterval(id);
  }, [round]);

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-3">
      <ScoreHeader s1={scores[0]} s2={scores[1]} winner={winner} onReset={() => { setScores([0, 0]); setWinner(null); setRound((r) => r + 1); }} />
      <canvas ref={canvasRef} width={520} height={300} className="w-full rounded-xl border-2 border-ink" />
      <div className="w-full flex items-center justify-between px-2">
        <MiniDpad label="P1 (Xanh)" hint="WASD" color={P1_COL} onDir={(d) => setDir(1, d)} />
        <MiniDpad label="P2 (Đỏ)" hint="Phím mũi tên" color={P2_COL} onDir={(d) => setDir(2, d)} />
      </div>
    </div>
  );
}

// ---------- 4. SHARED JOYSTICK ARENA (dodge / lines / sumo / blaster) ----------
function Arena2P({mode, muted, onPlayStart, onScore}: MiniGameProps & {mode: 'dodge' | 'lines' | 'sumo' | 'blaster'}) {
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [winner, setWinner] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const joy1 = useRef<Vec2>({x: 0, y: 0});
  const joy2 = useRef<Vec2>({x: 0, y: 0});
  const keys = useDualKeys();
  const started = useRef(false);
  const mutedRef = useRef(muted);
  const onPlayStartRef = useRef(onPlayStart);
  const onScoreRef = useRef(onScore);
  mutedRef.current = muted;
  onPlayStartRef.current = onPlayStart;
  onScoreRef.current = onScore;

  useEffect(() => {
    if (!started.current) { started.current = true; onPlayStartRef.current(); }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = 520;
    const H = 300;
    const ctx = setupHiDpiCanvas(canvas, W, H);
    if (!ctx) return;
    const particles = new ParticlePool(48);
    const shake = new ShakeController(5, 3.8);
    const p1 = {x: 130, y: mode === 'blaster' ? H - 38 : H / 2, vx: 0, vy: 0, alive: true, sc: 0};
    const p2 = {x: W - 130, y: mode === 'blaster' ? H - 38 : H / 2, vx: 0, vy: 0, alive: true, sc: 0};
    const hazards = Array.from({length: 6}, (_, i) => ({
      x: 100 + i * 65,
      y: mode === 'blaster' ? -i * 40 : 40 + (i % 2) * 200,
      vx: (Math.random() - 0.5) * 4,
      vy: mode === 'blaster' ? 1.8 + Math.random() : (i % 2 === 0 ? 2.6 : -2.6),
      r: 12,
    }));
    const bullets: Array<{x: number; y: number; owner: 1 | 2}> = [];
    let bulletTimer = 0;
    let scoreTimer = 0;
    let over = false;
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const loop = (now: number) => {
      const dt = clampDt((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;
      const scale = dt * 60;
      shake.update(dt, elapsed);
      particles.update(dt);

      const k = keys.current;
      const m1x = (k.p1.right ? 1 : 0) - (k.p1.left ? 1 : 0) + joy1.current.x;
      const m1y = (k.p1.down ? 1 : 0) - (k.p1.up ? 1 : 0) + joy1.current.y;
      const m2x = (k.p2.right ? 1 : 0) - (k.p2.left ? 1 : 0) + joy2.current.x;
      const m2y = (k.p2.down ? 1 : 0) - (k.p2.up ? 1 : 0) + joy2.current.y;

      if (!over) {
        if (mode === 'sumo') {
          const dampF = Math.pow(0.94, scale);
          p1.vx = (p1.vx + m1x * 0.45 * scale) * dampF; p1.vy = (p1.vy + m1y * 0.45 * scale) * dampF;
          p2.vx = (p2.vx + m2x * 0.45 * scale) * dampF; p2.vy = (p2.vy + m2y * 0.45 * scale) * dampF;
          p1.x += p1.vx * scale; p1.y += p1.vy * scale; p2.x += p2.vx * scale; p2.y += p2.vy * scale;
          const dx = p2.x - p1.x; const dy = p2.y - p1.y; const d = Math.hypot(dx, dy);
          if (d < 40 && d > 0) {
            const nx = dx / d; const ny = dy / d;
            p1.vx -= nx * 5; p1.vy -= ny * 5; p2.vx += nx * 5; p2.vy += ny * 5;
            p1.x -= nx * (40 - d) * 0.5; p2.x += nx * (40 - d) * 0.5;
            shake.add(0.32);
            particles.burst((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, [P1_COL, P2_COL, '#ffffff'], {count: 8, speed: 130, size: 3.4, life: 0.3, gravity: 0});
            playSound('impact', mutedRef.current, 1.25);
          }
          const r1 = Math.hypot(p1.x - W / 2, p1.y - H / 2);
          const r2 = Math.hypot(p2.x - W / 2, p2.y - H / 2);
          if (r1 > 118 || r2 > 118) {
            over = true;
            shake.add(0.6);
            if (r1 > 118 && r2 > 118) setWinner('Cùng rơi khỏi sàn!');
            else if (r1 > 118) { p2.sc = 1; setScores([0, 1]); setWinner('P2 (Đỏ) thắng!'); }
            else { p1.sc = 1; setScores([1, 0]); setWinner('P1 (Xanh) thắng!'); }
            playSound('win', mutedRef.current);
            onScoreRef.current(1, 'higher');
          }
        } else {
          if (p1.alive) { p1.x = Math.max(20, Math.min(W - 20, p1.x + m1x * 4 * scale)); p1.y = Math.max(20, Math.min(H - 20, p1.y + m1y * 4 * scale)); }
          if (p2.alive) { p2.x = Math.max(20, Math.min(W - 20, p2.x + m2x * 4 * scale)); p2.y = Math.max(20, Math.min(H - 20, p2.y + m2y * 4 * scale)); }
          bulletTimer += dt;
          if (mode === 'blaster' && bulletTimer >= 0.3) {
            bulletTimer = 0;
            if (p1.alive) bullets.push({x: p1.x, y: p1.y - 16, owner: 1});
            if (p2.alive) bullets.push({x: p2.x, y: p2.y - 16, owner: 2});
          }
          for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i]; b.y -= 7 * scale;
            if (b.y < 0) bullets.splice(i, 1);
          }
          hazards.forEach((h) => {
            if (mode === 'lines') {
              h.y += h.vy * 1.1 * scale;
              if (h.y > H || h.y < 0) h.vy *= -1;
              if (p1.alive && Math.abs(p1.y - h.y) < 12 && Math.abs(p1.x - h.x) < 42) p1.alive = false;
              if (p2.alive && Math.abs(p2.y - h.y) < 12 && Math.abs(p2.x - h.x) < 42) p2.alive = false;
            } else {
              h.x += h.vx * scale; h.y += h.vy * scale;
              if (mode === 'dodge') {
                if (h.x < 12 || h.x > W - 12) h.vx *= -1;
                if (h.y < 12 || h.y > H - 12) h.vy *= -1;
              } else if (h.y > H + 15) {
                h.y = -15; h.x = 30 + Math.random() * (W - 60);
              }
              if (mode === 'blaster') {
                for (let bi = bullets.length - 1; bi >= 0; bi--) {
                  const b = bullets[bi];
                  if (Math.hypot(b.x - h.x, b.y - h.y) < h.r + 6) {
                    if (b.owner === 1) p1.sc += 1; else p2.sc += 1;
                    setScores([p1.sc, p2.sc]);
                    particles.burst(h.x, h.y, ['#f59e0b', '#faf8f3'], {count: 6, speed: 120, size: 3.2, life: 0.3, gravity: 0});
                    h.y = -20; h.x = 30 + Math.random() * (W - 60);
                    bullets.splice(bi, 1);
                    playSound('pop', mutedRef.current);
                    onScoreRef.current(Math.max(p1.sc, p2.sc), 'higher');
                  }
                }
              }
              if (p1.alive && Math.hypot(p1.x - h.x, p1.y - h.y) < h.r + 12) p1.alive = false;
              if (p2.alive && Math.hypot(p2.x - h.x, p2.y - h.y) < h.r + 12) p2.alive = false;
            }
          });
          scoreTimer += dt;
          if (mode !== 'blaster' && scoreTimer >= 0.33) {
            scoreTimer = 0;
            if (p1.alive) p1.sc += 1;
            if (p2.alive) p2.sc += 1;
            setScores([p1.sc, p2.sc]);
            onScoreRef.current(Math.max(p1.sc, p2.sc), 'higher');
          }
          if (!p1.alive || !p2.alive) {
            over = true;
            shake.add(0.65);
            playSound('error', mutedRef.current);
            setWinner(!p1.alive && !p2.alive ? 'Hòa nhau!' : !p1.alive ? 'P2 (Đỏ) thắng!' : 'P1 (Xanh) thắng!');
          }
        }
      }

      ctx.fillStyle = mode === 'blaster' ? '#171e2b' : mode === 'sumo' ? '#f3e7e5' : '#ecebe6';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(shake.offsetX, shake.offsetY);
      if (mode === 'sumo') {
        ctx.fillStyle = '#faf8f3'; ctx.beginPath(); ctx.arc(W / 2, H / 2, 122, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#e04626'; ctx.lineWidth = 6; ctx.stroke();
      }
      hazards.forEach((h) => {
        if (mode === 'lines') {
          ctx.fillStyle = '#c94c2c'; ctx.fillRect(h.x - 42, h.y - 5, 84, 10);
        } else {
          ctx.fillStyle = mode === 'blaster' ? '#9e978e' : '#c94c2c';
          ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
        }
      });
      bullets.forEach((b) => {
        ctx.fillStyle = b.owner === 1 ? '#7ec8f2' : '#ff9b85';
        ctx.fillRect(b.x - 2, b.y - 7, 4, 14);
      });
      if (p1.alive) {
        ctx.fillStyle = P1_COL; ctx.beginPath(); ctx.arc(p1.x, p1.y, mode === 'sumo' ? 20 : 13, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1a1917'; ctx.lineWidth = 2.5; ctx.stroke();
      }
      if (p2.alive) {
        ctx.fillStyle = P2_COL; ctx.beginPath(); ctx.arc(p2.x, p2.y, mode === 'sumo' ? 20 : 13, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1a1917'; ctx.lineWidth = 2.5; ctx.stroke();
      }
      particles.draw(ctx);
      ctx.restore();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [mode, round, keys]);

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-3">
      <ScoreHeader s1={scores[0]} s2={scores[1]} winner={winner} onReset={() => { setScores([0, 0]); setWinner(null); setRound((r) => r + 1); }} />
      <canvas ref={canvasRef} className="w-full aspect-[52/30] rounded-xl border-2 border-ink" />
      <div className="w-full flex items-center justify-between px-2">
        <VirtualJoystick label="P1 (Xanh)" hint="WASD" color={P1_COL} onChange={(v) => { joy1.current = v; }} />
        <VirtualJoystick label="P2 (Đỏ)" hint="Phím mũi tên" color={P2_COL} onChange={(v) => { joy2.current = v; }} />
      </div>
    </div>
  );
}

// ---------- 5. TRAFFIC DASH 2P (m-052) ----------
function Traffic2P({muted, onPlayStart, onScore}: MiniGameProps) {
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [winner, setWinner] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const [l1, setL1] = useState(1);
  const [l2, setL2] = useState(1);
  const lane1 = useRef(1);
  const lane2 = useRef(1);
  lane1.current = l1;
  lane2.current = l2;
  const started = useRef(false);
  const mutedRef = useRef(muted);
  const onPlayStartRef = useRef(onPlayStart);
  const onScoreRef = useRef(onScore);
  mutedRef.current = muted;
  onPlayStartRef.current = onPlayStart;
  onScoreRef.current = onScore;

  const shift = useCallback((p: 1 | 2, d: Vec2) => {
    if (d.x === 0) return;
    if (p === 1) setL1((v) => Math.max(0, Math.min(2, v + d.x)));
    else setL2((v) => Math.max(0, Math.min(2, v + d.x)));
  }, []);
  useDualKeys(undefined, shift);

  const [cars, setCars] = useState<Array<{side: 1 | 2; lane: number; y: number}>>([]);
  useEffect(() => {
    if (!started.current) { started.current = true; onPlayStartRef.current(); }
    let s1 = 0; let s2 = 0; let tick = 0; let over = false;
    let list: Array<{side: 1 | 2; lane: number; y: number}> = [];
    const id = window.setInterval(() => {
      if (over) return;
      tick += 1;
      list = list.map((c) => ({...c, y: c.y + 8})).filter((c) => c.y < 110);
      if (tick % 10 === 0) {
        list.push({side: 1, lane: Math.floor(Math.random() * 3), y: 0});
        list.push({side: 2, lane: Math.floor(Math.random() * 3), y: 0});
        s1 += 1; s2 += 1; setScores([s1, s2]); onScoreRef.current(s1, 'higher');
      }
      const crash1 = list.some((c) => c.side === 1 && c.lane === lane1.current && c.y > 72 && c.y < 94);
      const crash2 = list.some((c) => c.side === 2 && c.lane === lane2.current && c.y > 72 && c.y < 94);
      if (crash1 || crash2) {
        over = true; playSound('error', mutedRef.current);
        setWinner(crash1 && crash2 ? 'Cùng va chạm!' : crash1 ? 'P2 (Đỏ) thắng!' : 'P1 (Xanh) thắng!');
      }
      setCars(list);
    }, 85);
    return () => window.clearInterval(id);
  }, [round]);

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-3">
      <ScoreHeader s1={scores[0]} s2={scores[1]} winner={winner} onReset={() => { setScores([0, 0]); setWinner(null); setL1(1); setL2(1); setCars([]); setRound((r) => r + 1); }} />
      <div className="w-full grid grid-cols-2 gap-3">
        {[1, 2].map((side) => {
          const lane = side === 1 ? l1 : l2;
          return (
            <div key={side} className="h-64 rounded-xl border-2 border-ink bg-[#3b3f45] relative overflow-hidden grid grid-cols-3">
              <div className="border-r border-dashed border-white/30" />
              <div className="border-r border-dashed border-white/30" />
              <div />
              {cars.filter((c) => c.side === side).map((c, idx) => (
                <div
                  key={idx}
                  className="absolute w-9 h-12 rounded-md bg-[#d99b26] border-2 border-ink -translate-x-1/2"
                  style={{left: `${c.lane * 33.3 + 16.6}%`, top: `${c.y}%`}}
                />
              ))}
              <div
                className="absolute bottom-3 w-10 h-12 rounded-lg border-2 border-white -translate-x-1/2 transition-all duration-75"
                style={{left: `${lane * 33.3 + 16.6}%`, backgroundColor: side === 1 ? P1_COL : P2_COL}}
              />
            </div>
          );
        })}
      </div>
      <div className="w-full flex items-center justify-between px-4">
        <MiniDpad label="P1 (Xanh)" hint="A / D" color={P1_COL} horizontalOnly onDir={(d) => shift(1, d)} />
        <MiniDpad label="P2 (Đỏ)" hint="← / →" color={P2_COL} horizontalOnly onDir={(d) => shift(2, d)} />
      </div>
    </div>
  );
}

// ---------- 6. QUICK DRAW 2P (m-101, phan-xa) ----------
function QuickDraw2P({muted, onPlayStart, onScore}: MiniGameProps) {
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [state, setState] = useState<'idle' | 'wait' | 'go' | 'done'>('idle');
  const [msg, setMsg] = useState('Nhấn Bắt đầu rồi chờ tín hiệu VÀNG!');
  const timerRef = useRef<number | null>(null);
  const started = useRef(false);

  const startRound = () => {
    if (!started.current) { started.current = true; onPlayStart(); }
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setState('wait');
    setMsg('Khoan đã… chờ màn hình chuyển VÀNG!');
    timerRef.current = window.setTimeout(() => {
      setState('go');
      setMsg('BẮN NGAY!!');
      playSound('tick', muted);
    }, 1500 + Math.random() * 2500);
  };

  const shoot = useCallback((p: 1 | 2) => {
    if (state === 'wait') {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      const other = p === 1 ? 2 : 1;
      const next: [number, number] = [scores[0] + (other === 1 ? 1 : 0), scores[1] + (other === 2 ? 1 : 0)];
      setScores(next);
      onScore(Math.max(next[0], next[1]), 'higher');
      setState('done');
      setMsg(`P${p} bấm sớm! Điểm cho P${other}!`);
      playSound('error', muted);
    } else if (state === 'go') {
      const next: [number, number] = [scores[0] + (p === 1 ? 1 : 0), scores[1] + (p === 2 ? 1 : 0)];
      setScores(next);
      onScore(Math.max(next[0], next[1]), 'higher');
      setState('done');
      setMsg(`P${p} rút súng nhanh hơn!`);
      playSound('win', muted);
    }
  }, [state, scores, muted, onScore]);

  useDualKeys(shoot);
  useEffect(() => () => { if (timerRef.current) window.clearTimeout(timerRef.current); }, []);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-4">
      <ScoreHeader s1={scores[0]} s2={scores[1]} winner={null} onReset={() => { setScores([0, 0]); setState('idle'); setMsg('Nhấn Bắt đầu rồi chờ tín hiệu VÀNG!'); }} />
      <div className={`w-full h-36 rounded-2xl border-2 border-ink flex items-center justify-center font-display text-2xl font-bold transition-colors ${state === 'go' ? 'bg-[#f5cc4c] text-ink' : state === 'wait' ? 'bg-[#2c3a4b] text-white' : 'bg-surface text-ink'}`}>
        {msg}
      </div>
      <div className="w-full grid grid-cols-2 gap-4">
        <button type="button" onPointerDown={() => shoot(1)} className="h-24 rounded-2xl border-2 border-ink text-white font-display font-bold text-xl cursor-pointer active:scale-95" style={{backgroundColor: P1_COL}}>
          P1 Bắn (A)
        </button>
        <button type="button" onPointerDown={() => shoot(2)} className="h-24 rounded-2xl border-2 border-ink text-white font-display font-bold text-xl cursor-pointer active:scale-95" style={{backgroundColor: P2_COL}}>
          P2 Bắn (L)
        </button>
      </div>
      {(state === 'idle' || state === 'done') && (
        <button type="button" onClick={startRound} className="px-6 py-2.5 rounded-lg bg-ink text-surface font-semibold cursor-pointer">
          {state === 'idle' ? 'Bắt đầu hiệp mới' : 'Hiệp tiếp theo'}
        </button>
      )}
    </div>
  );
}

// ---------- 7. FAST FINGERS MASH 2P (m-105) ----------
function Mash2P({muted, onPlayStart, onScore}: MiniGameProps) {
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [timeLeft, setTimeLeft] = useState(10);
  const [running, setRunning] = useState(false);
  const started = useRef(false);

  const tap = useCallback((p: 1 | 2) => {
    if (!running) return;
    setScores((prev) => [prev[0] + (p === 1 ? 1 : 0), prev[1] + (p === 2 ? 1 : 0)]);
    playSound('pop', muted);
  }, [running, muted]);
  useDualKeys(tap);

  useEffect(() => {
    if (scores[0] > 0 || scores[1] > 0) {
      onScore(Math.max(scores[0], scores[1]), 'higher');
    }
  }, [scores, onScore]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { setRunning(false); playSound('win', muted); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, muted]);

  const total = scores[0] + scores[1] || 1;
  const pct1 = scores[0] === 0 && scores[1] === 0 ? 50 : Math.round((scores[0] / total) * 100);
  const winner = !running && timeLeft === 0 ? (scores[0] === scores[1] ? 'Hòa!' : scores[0] > scores[1] ? 'P1 thắng!' : 'P2 thắng!') : null;

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center gap-4">
      <ScoreHeader s1={scores[0]} s2={scores[1]} winner={winner ?? `Còn ${timeLeft}s`} onReset={() => { setScores([0, 0]); setTimeLeft(10); setRunning(false); }} />
      <div className="w-full h-8 rounded-full border-2 border-ink overflow-hidden flex">
        <div className="h-full transition-all duration-75" style={{width: `${pct1}%`, backgroundColor: P1_COL}} />
        <div className="h-full flex-1" style={{backgroundColor: P2_COL}} />
      </div>
      <div className="w-full grid grid-cols-2 gap-4">
        <button type="button" onPointerDown={() => tap(1)} className="h-28 rounded-2xl border-2 border-ink text-white font-display text-xl font-bold cursor-pointer active:scale-95" style={{backgroundColor: P1_COL}}>
          P1 Chạm (A)
        </button>
        <button type="button" onPointerDown={() => tap(2)} className="h-28 rounded-2xl border-2 border-ink text-white font-display text-xl font-bold cursor-pointer active:scale-95" style={{backgroundColor: P2_COL}}>
          P2 Chạm (L)
        </button>
      </div>
      {!running && (
        <button
          type="button"
          onClick={() => { if (!started.current) { started.current = true; onPlayStart(); } setScores([0, 0]); setTimeLeft(10); setRunning(true); }}
          className="px-6 py-2.5 rounded-lg bg-ink text-surface font-semibold cursor-pointer"
        >
          Bắt đầu 10 giây
        </button>
      )}
    </div>
  );
}

// ---------- 8. COLOR TAP / MATH / QUICK TOUCH / WHACK 2P ----------
const COLOR_OPTS = [
  {name: 'ĐỎ', hex: '#e04626'},
  {name: 'XANH LÁ', hex: '#2d6a54'},
  {name: 'VÀNG', hex: '#d99b26'},
  {name: 'XANH DƯƠNG', hex: '#2c6a9c'},
];

function ColorTap2P({muted, onPlayStart, onScore}: MiniGameProps) {
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [target, setTarget] = useState(0);
  const started = useRef(false);
  const hit = (p: 1 | 2, idx: number) => {
    if (!started.current) { started.current = true; onPlayStart(); }
    if (idx === target) {
      const next: [number, number] = [scores[0] + (p === 1 ? 1 : 0), scores[1] + (p === 2 ? 1 : 0)];
      setScores(next);
      onScore(Math.max(next[0], next[1]), 'higher');
      setTarget((t) => (t + 1 + Math.floor(Math.random() * 3)) % 4);
      playSound('combo', muted);
    } else {
      playSound('error', muted);
    }
  };
  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-4">
      <ScoreHeader s1={scores[0]} s2={scores[1]} winner={`Chạm màu: ${COLOR_OPTS[target].name}`} onReset={() => setScores([0, 0])} />
      <div className="w-full grid grid-cols-2 gap-4">
        {[1, 2].map((p) => (
          <div key={p} className="grid grid-cols-2 gap-2 p-2.5 rounded-xl border-2 border-ink bg-surface">
            {COLOR_OPTS.map((c, idx) => (
              <button key={c.name} type="button" onPointerDown={() => hit(p as 1 | 2, idx)} className="h-20 rounded-lg border-2 border-ink cursor-pointer active:scale-95" style={{backgroundColor: c.hex}} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Math2P({muted, onPlayStart, onScore}: MiniGameProps) {
  const makeQ = () => {
    const a = 2 + Math.floor(Math.random() * 14);
    const b = 2 + Math.floor(Math.random() * 12);
    const ans = a + b;
    const opts = [ans, ans + 1 + Math.floor(Math.random() * 3), Math.max(1, ans - 1 - Math.floor(Math.random() * 3))].sort(() => Math.random() - 0.5);
    return {q: `${a} + ${b} = ?`, ans, opts};
  };
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [item, setItem] = useState(makeQ);
  const started = useRef(false);
  const answer = (p: 1 | 2, val: number) => {
    if (!started.current) { started.current = true; onPlayStart(); }
    if (val === item.ans) {
      const next: [number, number] = [scores[0] + (p === 1 ? 1 : 0), scores[1] + (p === 2 ? 1 : 0)];
      setScores(next);
      onScore(Math.max(next[0], next[1]), 'higher');
      setItem(makeQ());
      playSound('win', muted);
    } else {
      playSound('error', muted);
    }
  };
  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-4">
      <ScoreHeader s1={scores[0]} s2={scores[1]} winner={null} onReset={() => { setScores([0, 0]); setItem(makeQ()); }} />
      <div className="px-6 py-4 rounded-xl border-2 border-ink bg-surface font-display text-3xl font-bold text-ink">{item.q}</div>
      <div className="w-full grid grid-cols-2 gap-4">
        {[1, 2].map((p) => (
          <div key={p} className="flex flex-col gap-2">
            {item.opts.map((val) => (
              <button
                key={`${p}-${val}`}
                type="button"
                onPointerDown={() => answer(p as 1 | 2, val)}
                className="py-3 rounded-xl border-2 border-ink text-white font-mono font-bold text-lg cursor-pointer active:scale-95"
                style={{backgroundColor: p === 1 ? P1_COL : P2_COL}}
              >
                {val}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function GridRace2P({mode, muted, onPlayStart, onScore}: MiniGameProps & {mode: 'quicktouch' | 'whack'}) {
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [active, setActive] = useState(0);
  const started = useRef(false);
  useEffect(() => {
    const id = window.setInterval(() => {
      setActive((a) => (a + 1 + Math.floor(Math.random() * 5)) % 6);
    }, mode === 'whack' ? 850 : 720);
    return () => window.clearInterval(id);
  }, [mode]);
  const tap = (p: 1 | 2, idx: number) => {
    if (!started.current) { started.current = true; onPlayStart(); }
    if (idx === active) {
      const next: [number, number] = [scores[0] + (p === 1 ? 1 : 0), scores[1] + (p === 2 ? 1 : 0)];
      setScores(next);
      onScore(Math.max(next[0], next[1]), 'higher');
      setActive((a) => (a + 1 + Math.floor(Math.random() * 5)) % 6);
      playSound('pop', muted);
    }
  };
  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-4">
      <ScoreHeader s1={scores[0]} s2={scores[1]} winner={mode === 'whack' ? 'Đập chuột nhanh hơn!' : 'Chạm chấm sáng nhanh hơn!'} onReset={() => setScores([0, 0])} />
      <div className="w-full grid grid-cols-2 gap-4">
        {[1, 2].map((p) => (
          <div key={p} className="grid grid-cols-3 gap-2 p-2.5 rounded-xl border-2 border-ink bg-surface">
            {Array.from({length: 6}).map((_, i) => (
              <button
                key={i}
                type="button"
                onPointerDown={() => tap(p as 1 | 2, i)}
                className={`h-16 rounded-xl border-2 border-ink flex items-center justify-center text-2xl cursor-pointer active:scale-95 transition-colors ${
                  active === i ? 'bg-[#f5cc4c]' : 'bg-surface-muted'
                }`}
              >
                {active === i ? (mode === 'whack' ? '🐹' : '✦') : ''}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function TwoPlayerArena({
  mode,
  playerLabels,
  onTournamentFinish,
  ...props
}: MiniGameProps & {
  mode: TwoPlayerMode;
  playerLabels?: [string, string];
  onTournamentFinish?: (winnerSlot: 0 | 1 | 'draw') => void;
}) {
  const renderArena = () => {
    switch (mode) {
      case 'pong':
        return <Pong2P {...props} />;
      case 'hockey':
        return <Hockey2P {...props} />;
      case 'snake':
        return <Snake2P {...props} />;
      case 'dodge':
      case 'lines':
      case 'sumo':
      case 'blaster':
        return <Arena2P mode={mode} {...props} />;
      case 'traffic':
        return <Traffic2P {...props} />;
      case 'quickdraw':
        return <QuickDraw2P {...props} />;
      case 'mash':
        return <Mash2P {...props} />;
      case 'colortap':
        return <ColorTap2P {...props} />;
      case 'math':
        return <Math2P {...props} />;
      case 'quicktouch':
      case 'whack':
        return <GridRace2P mode={mode} {...props} />;
    }
  };

  return (
    <Tournament2PContext.Provider value={{playerLabels, onTournamentFinish}}>
      {renderArena()}
    </Tournament2PContext.Provider>
  );
}
