import {useEffect, useRef, useState} from 'react';
import {Flag, Gift, MailWarning, Plus, RotateCcw, Trash2} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';
import {CatchDodge3DStage, TapField3DStage} from './Vn3DStageWidgets';
import {
  BalancePlate3DStage,
  Clicker3DStage,
  GaugeHero3DStage,
  PaperToss3DStage,
  SandalThrow3DStage,
  StickBridge3DStage,
} from './Vn3DMiniStages';

interface VnPOProps extends MiniGameProps {
  gameId: string;
}

const Shell: React.FC<{
  children: React.ReactNode;
  headerLeft?: React.ReactNode;
  headerRight?: React.ReactNode;
}> = ({children, headerLeft, headerRight}) => (
  <div className="w-full max-w-[780px] mx-auto bg-[#FAF7F2] border border-[#E5E0D5] rounded-2xl p-4 sm:p-6 shadow-sm select-none">
    {(headerLeft || headerRight) && (
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-[#E5E0D5]">
        <div className="flex items-center gap-3 text-sm font-medium text-[#141414]">{headerLeft}</div>
        <div className="flex items-center gap-2 text-sm text-[#5C5852]">{headerRight}</div>
      </div>
    )}
    {children}
  </div>
);

const Btn: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {variant?: 'primary' | 'secondary' | 'danger'}
> = ({variant = 'primary', className = '', ...props}) => {
  const styles =
    variant === 'primary'
      ? 'bg-[#141414] text-[#FAF7F2] hover:bg-[#2a2825]'
      : variant === 'danger'
        ? 'bg-[#E04626] text-white hover:bg-[#c53a1e]'
        : 'bg-white text-[#141414] border border-[#D8D2C5] hover:bg-[#F3EFE6]';
  return (
    <button
      {...props}
      className={`px-4 py-2 rounded-xl text-sm font-medium transition active:scale-95 disabled:opacity-45 cursor-pointer ${styles} ${className}`}
    />
  );
};

// ==================== III. VẬT LÝ (69–86) ====================

// 71. Thả Dưa Hấu – Suika (Canvas 2D Vector Fruit Physics)
const FRUITS = [
  {r: 14, c: '#EF4444', name: 'Anh đào'},
  {r: 19, c: '#F97316', name: 'Cam'},
  {r: 25, c: '#EAB308', name: 'Chanh'},
  {r: 32, c: '#22C55E', name: 'Táo xanh'},
  {r: 40, c: '#FB7185', name: 'Đào'},
  {r: 50, c: '#15803D', name: 'Dưa hấu'},
];

function drawVectorFruit(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, lv: number) {
  ctx.save();
  ctx.translate(x, y);
  const f = FRUITS[lv];
  ctx.fillStyle = f.c;
  ctx.strokeStyle = 'rgba(20,20,20,0.22)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (lv === 0) {
    // Cherry stem & leaf
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -r + 2);
    ctx.quadraticCurveTo(3, -r - 5, 7, -r - 6);
    ctx.stroke();
  } else if (lv === 1) {
    // Orange radial segments
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3));
      ctx.stroke();
    }
  } else if (lv === 2) {
    // Lemon dimple tips
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.28, r * 0.28, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (lv === 3) {
    // Green apple leaf + shine
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.ellipse(4, -r + 2, 6, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (lv === 4) {
    // Peach crease & blush
    ctx.fillStyle = '#FDE047';
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.2, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#BE123C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.65, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.stroke();
  } else {
    // Watermelon dark green stripes
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 4;
    for (const dx of [-r * 0.48, 0, r * 0.48]) {
      ctx.beginPath();
      ctx.moveTo(dx, -r * 0.72);
      ctx.quadraticCurveTo(dx * 0.5, 0, dx, r * 0.72);
      ctx.stroke();
    }
  }
  // Specular highlight
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.34, r * 0.24, r * 0.13, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const SuikaGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [nextLv, setNextLv] = useState(0);
  const st = useRef({
    dropX: 200,
    balls: [] as {x: number; y: number; vx: number; vy: number; lv: number}[],
    sc: 0,
    nextLv: 0,
  });

  useEffect(() => {
    const cv = cvRef.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    let raf = 0;
    const loop = () => {
      const s = st.current;
      for (const b of s.balls) {
        b.vy += 0.35; b.x += b.vx; b.y += b.vy; b.vx *= 0.99;
        const r = FRUITS[b.lv].r;
        if (b.x < r) { b.x = r; b.vx *= -0.5; }
        if (b.x > cv.width - r) { b.x = cv.width - r; b.vx *= -0.5; }
        if (b.y > cv.height - r) { b.y = cv.height - r; b.vy *= -0.35; b.vx *= 0.92; }
      }
      // Collide & merge
      for (let i = 0; i < s.balls.length; i++) {
        for (let j = i + 1; j < s.balls.length; j++) {
          const a = s.balls[i]; const b = s.balls[j];
          if (!a || !b) continue;
          const dx = b.x - a.x; const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          const minD = FRUITS[a.lv].r + FRUITS[b.lv].r;
          if (d < minD && d > 0.01) {
            if (a.lv === b.lv && a.lv < FRUITS.length - 1) {
              a.lv += 1; a.x = (a.x + b.x) / 2; a.y = (a.y + b.y) / 2; a.vy = -2;
              s.balls.splice(j, 1);
              s.sc += (a.lv + 1) * 10; setScore(s.sc); onScore(s.sc, 'higher'); playSound('coin', muted);
              j--;
              continue;
            }
            const nx = dx / d; const ny = dy / d;
            const ov = (minD - d) * 0.5;
            a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
          }
        }
      }
      ctx.fillStyle = '#FEF9C3'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.globalAlpha = 0.65;
      drawVectorFruit(ctx, s.dropX, 30, FRUITS[s.nextLv].r, s.nextLv);
      ctx.globalAlpha = 1;
      for (const b of s.balls) {
        drawVectorFruit(ctx, b.x, b.y, FRUITS[b.lv].r, b.lv);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [muted, onScore]);

  return (
    <Shell
      headerLeft={
        <span className="inline-flex items-center gap-2">
          <span>Điểm: <strong className="text-[#16A34A]">{score}</strong></span>
          <span className="text-[#6E6A63]">· Kế tiếp:</span>
          <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white border border-[#E5E0D5] text-xs font-semibold"
          >
            <span className="w-3 h-3 rounded-full inline-block" style={{backgroundColor: FRUITS[nextLv].c}} />
            <span>{FRUITS[nextLv].name}</span>
          </span>
        </span>
      }
      headerRight={<Btn variant="secondary" className="px-3 py-1 text-xs" onClick={() => { st.current.balls = []; st.current.sc = 0; setScore(0); }}>Dọn khay</Btn>}
    >
      <canvas
        ref={cvRef} width={400} height={360}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          st.current.dropX = Math.max(24, Math.min(376, ((e.clientX - r.left) / r.width) * 400));
        }}
        onPointerDown={(e) => {
          onPlayStart();
          const r = e.currentTarget.getBoundingClientRect();
          const x = Math.max(24, Math.min(376, ((e.clientX - r.left) / r.width) * 400));
          st.current.dropX = x;
          st.current.balls.push({x, y: 34, vx: (Math.random() - 0.5) * 0.4, vy: 1, lv: st.current.nextLv});
          const nl = Math.floor(Math.random() * 3); st.current.nextLv = nl; setNextLv(nl);
          playSound('click', muted);
        }}
        className="w-full max-w-[400px] mx-auto block rounded-2xl border-2 border-[#CA8A04] cursor-pointer touch-none"
      />
    </Shell>
  );
};

// 72. Lật Bánh Tráng Nghệ Thuật
const FlipPancakeGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [y, setY] = useState(0);
  const [rot, setRot] = useState(0);
  const [flips, setFlips] = useState(0);
  const busy = useRef(false);

  const flip = () => {
    if (busy.current) return;
    onPlayStart(); busy.current = true; playSound('click', muted);
    setY(-110); setRot((r) => r + 360);
    setTimeout(() => {
      setY(0); busy.current = false;
      const nf = flips + 1; setFlips(nf); onScore(nf, 'higher'); playSound('coin', muted);
    }, 450);
  };

  return (
    <Shell headerLeft={<span>Đã lật: <strong className="text-[#EA580C]">{flips}</strong> vòng</span>}>
      <div className="h-[260px] flex flex-col items-center justify-end pb-8 bg-[#FFF7ED] rounded-2xl border border-[#FED7AA]">
        <div style={{transform: `translateY(${y}px) rotate(${rot}deg)`}} className="w-32 h-6 rounded-full bg-[#F59E0B] border-2 border-[#B45309] transition-all duration-300 mb-2" />
        <div className="w-40 h-5 rounded-b-xl bg-[#1E293B]" />
        <Btn onClick={flip} className="mt-5">HẤT LẬT BÁNH TRÁNG!</Btn>
      </div>
    </Shell>
  );
};



// 76. Bơm Bóng Thử Thách
const BalloonRiskGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [size, setSize] = useState(10);
  const [limit, setLimit] = useState(() => 55 + Math.random() * 40);
  const [banked, setBanked] = useState(0);
  const [msg, setMsg] = useState('Bơm càng to càng nhiều điểm — dừng lại trước khi NỔ!');

  const pump = () => {
    onPlayStart();
    const ns = size + 7;
    if (ns >= limit) {
      playSound('error', muted); setMsg('BÙM! Bóng nổ mất trắng lượt này!');
      setSize(10); setLimit(55 + Math.random() * 40);
    } else {
      playSound('click', muted); setSize(ns);
    }
  };

  const cashOut = () => {
    if (size <= 10) return;
    const pts = Math.round(size);
    const total = banked + pts;
    setBanked(total); onScore(total, 'higher'); playSound('win', muted);
    setMsg(`Chốt an toàn +${pts} điểm!`);
    setSize(10); setLimit(55 + Math.random() * 40);
  };

  return (
    <Shell headerLeft={<span>Tổng điểm đã chốt: <strong>{banked}</strong></span>}>
      <div className="h-[230px] flex items-center justify-center">
        <div
          style={{width: `${48 + size * 1.4}px`, height: `${56 + size * 1.5}px`}}
          className="rounded-full bg-[#EC4899] border-2 border-[#BE185D] transition-all flex items-center justify-center text-white font-bold shadow-lg"
        >
          {size}
        </div>
      </div>
      <p className="text-center text-sm text-[#5C5852] mb-3">{msg}</p>
      <div className="flex justify-center gap-3">
        <Btn onClick={pump}>BƠM THÊM (+7)</Btn>
        <Btn variant="secondary" onClick={cashOut}>CHỐT ĐIỂM</Btn>
      </div>
    </Shell>
  );
};

// 77. Brick Breaker – Phá Gạch
const BrickBreakerGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const st = useRef({
    px: 200, bx: 240, by: 220, vx: 3.1, vy: -3.2, sc: 0, started: false,
    bricks: Array.from({length: 24}, (_, i) => ({x: 24 + (i % 8) * 55, y: 26 + Math.floor(i / 8) * 26, alive: true})),
  });

  const reset = () => {
    st.current = {
      px: 200, bx: 240, by: 220, vx: 3.1, vy: -3.2, sc: 0, started: true,
      bricks: Array.from({length: 24}, (_, i) => ({x: 24 + (i % 8) * 55, y: 26 + Math.floor(i / 8) * 26, alive: true})),
    };
    setScore(0); onPlayStart();
  };

  useEffect(() => {
    const cv = cvRef.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    let raf = 0;
    const loop = () => {
      const s = st.current;
      if (s.started) {
        s.bx += s.vx; s.by += s.vy;
        if (s.bx < 8 || s.bx > 472) s.vx *= -1;
        if (s.by < 8) s.vy *= -1;
        if (s.by > 266 && s.by < 282 && s.bx > s.px - 10 && s.bx < s.px + 92) {
          s.vy = -Math.abs(s.vy); playSound('click', muted);
        }
        if (s.by > 300) { s.bx = 240; s.by = 200; s.vy = -3.2; playSound('error', muted); }
        s.bricks.forEach((b) => {
          if (b.alive && s.bx > b.x && s.bx < b.x + 48 && s.by > b.y && s.by < b.y + 18) {
            b.alive = false; s.vy *= -1; s.sc += 10; setScore(s.sc); onScore(s.sc, 'higher'); playSound('coin', muted);
          }
        });
      }
      ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 0, cv.width, cv.height);
      s.bricks.forEach((b, i) => {
        if (!b.alive) return;
        ctx.fillStyle = ['#6366F1', '#EC4899', '#F59E0B'][Math.floor(i / 8)];
        ctx.fillRect(b.x, b.y, 48, 18);
      });
      ctx.fillStyle = '#38BDF8'; ctx.fillRect(s.px, 274, 84, 10);
      ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(s.bx, s.by, 7, 0, Math.PI * 2); ctx.fill();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [muted, onScore]);

  return (
    <Shell headerLeft={<span>Điểm phá gạch: <strong>{score}</strong></span>} headerRight={<Btn variant="secondary" className="px-3 py-1 text-xs" onClick={reset}>Chơi lại</Btn>}>
      <canvas
        ref={cvRef} width={480} height={300}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          st.current.px = Math.max(0, Math.min(396, ((e.clientX - r.left) / r.width) * 480 - 42));
        }}
        onPointerDown={() => { if (!st.current.started) { st.current.started = true; onPlayStart(); } }}
        className="w-full max-w-[480px] mx-auto block rounded-xl cursor-pointer touch-none"
      />
    </Shell>
  );
};

// 78. Búng Bi Đầu Hẻm
const MarbleFlickGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [targets, setTargets] = useState([{id: 1, x: 240, y: 120}, {id: 2, x: 280, y: 150}, {id: 3, x: 200, y: 145}, {id: 4, x: 240, y: 170}]);
  const [out, setOut] = useState(0);
  const [angle, setAngle] = useState(0);

  const flick = () => {
    onPlayStart();
    if (!targets.length) {
      setTargets([{id: 1, x: 240, y: 120}, {id: 2, x: 280, y: 150}, {id: 3, x: 200, y: 145}, {id: 4, x: 240, y: 170}]);
      return;
    }
    const rad = ((angle - 90) * Math.PI) / 180;
    const hitIdx = targets.findIndex((t) => {
      const ang = Math.atan2(t.y - 240, t.x - 240);
      return Math.abs(ang - rad) < 0.35;
    });
    if (hitIdx >= 0) {
      setTargets((prev) => prev.filter((_, i) => i !== hitIdx));
      const no = out + 1; setOut(no); onScore(no, 'higher'); playSound('win', muted);
    } else {
      playSound('click', muted);
    }
  };

  return (
    <Shell headerLeft={<span>Bi đánh bật: <strong>{out}</strong> viên</span>}>
      <div className="relative h-[260px] max-w-[480px] mx-auto rounded-2xl bg-[#E7E5E4] border border-[#A8A29E] overflow-hidden mb-3">
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-44 h-44 rounded-full border-2 border-dashed border-white" />
        {targets.map((t) => (
          <div key={t.id} style={{left: `${(t.x / 480) * 100}%`, top: `${(t.y / 260) * 100}%`}} className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#0284C7] border-2 border-white shadow" />
        ))}
        <div className="absolute left-1/2 bottom-4 -translate-x-1/2 w-7 h-7 rounded-full bg-[#E04626] border-2 border-white shadow" />
      </div>
      <div className="flex items-center justify-center gap-4">
        <input type="range" min={-55} max={55} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-40" />
        <Btn onClick={flick}>{targets.length ? 'BÚNG BI!' : 'XẾP BI MỚI'}</Btn>
      </div>
    </Shell>
  );
};

// 79. Bubble Shooter – Bắn Bóng
const BubbleShooterGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const colors = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B'];
  const gen = () => Array.from({length: 24}, () => colors[Math.floor(Math.random() * 4)]);
  const [grid, setGrid] = useState(gen);
  const [cur, setCur] = useState(() => colors[0]);
  const [score, setScore] = useState(0);

  const shoot = (idx: number) => {
    onPlayStart();
    if (grid[idx] === cur) {
      const next = [...grid];
      const match = [idx];
      if (idx % 8 > 0 && grid[idx - 1] === cur) match.push(idx - 1);
      if (idx % 8 < 7 && grid[idx + 1] === cur) match.push(idx + 1);
      match.forEach((m) => { next[m] = ''; });
      setGrid(next);
      const ns = score + match.length * 10; setScore(ns); onScore(ns, 'higher'); playSound('coin', muted);
    } else {
      playSound('bonk', muted);
    }
    setCur(colors[Math.floor(Math.random() * 4)]);
  };

  return (
    <Shell headerLeft={<span>Điểm: <strong>{score}</strong> · Bóng bắn: <span className="inline-block w-4 h-4 rounded-full align-middle border" style={{backgroundColor: cur}} /></span>} headerRight={<Btn variant="secondary" className="px-3 py-1 text-xs" onClick={() => {setGrid(gen()); setScore(0);}}>Nạp bóng</Btn>}>
      <div className="grid grid-cols-8 gap-2 max-w-[380px] mx-auto bg-[#F1F5F9] p-4 rounded-2xl">
        {grid.map((c, i) => (
          <button
            key={i}
            disabled={!c}
            onClick={() => shoot(i)}
            style={{backgroundColor: c || 'transparent'}}
            className={`aspect-square rounded-full transition cursor-pointer ${c ? 'shadow border border-black/10 hover:scale-110' : ''}`}
          />
        ))}
      </div>
    </Shell>
  );
};



// 82. Xây Tháp Trân Châu (Stacker)
const BobaStackGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [levels, setLevels] = useState<{x: number; w: number}[]>([{x: 35, w: 30}]);
  const [curX, setCurX] = useState(0);
  const [dir, setDir] = useState(1);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setCurX((x) => {
        const nx = x + dir * 2.5;
        if (nx >= 72) { setDir(-1); return 72; }
        if (nx <= 0) { setDir(1); return 0; }
        return nx;
      });
    }, 30);
    return () => clearInterval(t);
  }, [running, dir]);

  const drop = () => {
    if (!running) { onPlayStart(); setLevels([{x: 35, w: 30}]); setCurX(0); setRunning(true); return; }
    const top = levels[levels.length - 1];
    const start = Math.max(top.x, curX);
    const end = Math.min(top.x + top.w, curX + top.w);
    const w = end - start;
    if (w <= 2) {
      setRunning(false); playSound('error', muted); onScore(levels.length - 1, 'higher');
    } else {
      const next = [...levels, {x: start, w}];
      setLevels(next); onScore(next.length - 1, 'higher'); playSound('coin', muted);
    }
  };

  return (
    <Shell headerLeft={<span>Số tầng: <strong className="text-[#7C2D12]">{levels.length - 1}</strong></span>}>
      <div className="relative h-[260px] bg-[#FEF3C7] rounded-2xl overflow-hidden flex flex-col-reverse pb-2 mb-3">
        {levels.slice(-10).map((lv, i) => (
          <div key={i} className="h-5 relative">
            <div style={{left: `${lv.x}%`, width: `${lv.w}%`}} className="absolute h-4 bg-[#78350F] rounded" />
          </div>
        ))}
        {running && (
          <div className="h-5 relative">
            <div style={{left: `${curX}%`, width: `${levels[levels.length - 1].w}%`}} className="absolute h-4 bg-[#B45309] rounded" />
          </div>
        )}
      </div>
      <div className="flex justify-center"><Btn onClick={drop}>{running ? 'THẢ TẦNG!' : 'BẮT ĐẦU XÂY THÁP'}</Btn></div>
    </Shell>
  );
};



// ==================== IV. CÔNG SỞ (87–99) ====================

// 88. Trưa Nay Ăn Gì? (localStorage persisted)
const DEFAULT_LUNCH = ['Cơm tấm', 'Phở bò', 'Bún đậu', 'Bánh mì', 'Bún chả', 'Mì xào giòn'];
const LunchWheelGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [items, setItems] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('gv_vn88_lunch') ?? 'null');
      return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_LUNCH;
    } catch { return DEFAULT_LUNCH; }
  });
  const [input, setInput] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [spins, setSpins] = useState(0);

  useEffect(() => {
    try { localStorage.setItem('gv_vn88_lunch', JSON.stringify(items)); } catch { /* ignore */ }
  }, [items]);

  const spin = () => {
    if (!items.length) return;
    onPlayStart(); playSound('win', muted);
    setPicked(items[Math.floor(Math.random() * items.length)]);
    const ns = spins + 1; setSpins(ns); onScore(ns, 'higher');
  };

  return (
    <Shell headerLeft={<span>Đã quay: <strong>{spins}</strong> lượt</span>}>
      <div className="text-center mb-4 p-5 rounded-2xl bg-[#FFF7ED] border border-[#FED7AA]">
        <div className="text-xs uppercase tracking-wider text-[#C2410C]">Hôm nay ăn:</div>
        <div className="text-3xl font-bold text-[#141414] mt-1">{picked ?? 'Bấm quay nhé!'}</div>
        <Btn variant="danger" onClick={spin} className="mt-4 px-8">QUAY CHỌN MÓN TRƯA</Btn>
      </div>
      <div className="flex gap-2 mb-3">
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && input.trim()) { setItems((p) => [...p, input.trim()]); setInput(''); } }} placeholder="Thêm món mới..." className="flex-1 px-3 py-2 rounded-xl border border-[#D8D2C5] bg-white text-sm" />
        <Btn variant="secondary" onClick={() => { if (input.trim()) { setItems((p) => [...p, input.trim()]); setInput(''); } }}><Plus className="w-4 h-4" /></Btn>
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map((it, i) => (
          <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E5E0D5] text-sm">
            {it}
            <button onClick={() => setItems((p) => p.filter((_, idx) => idx !== i))} className="text-[#9A958C] hover:text-[#DC2626] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
          </span>
        ))}
      </div>
    </Shell>
  );
};



// 90. Caro: Đấu Trí Cùng AI
const CaroAIGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [wins, setWins] = useState(0);
  const [msg, setMsg] = useState('Sếp thách bạn thắng ván Caro 3×3 này đấy!');

  const winner = (b: (string | null)[]) => {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for (const [a, c, d] of lines) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    return b.every(Boolean) ? 'DRAW' : null;
  };

  const play = (idx: number) => {
    if (board[idx] || winner(board)) return;
    onPlayStart();
    const nb = [...board]; nb[idx] = 'X';
    let w = winner(nb);
    if (!w) {
      const empties = nb.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
      if (empties.length) nb[empties[Math.floor(Math.random() * empties.length)]] = 'O';
      w = winner(nb);
    }
    setBoard(nb);
    if (w === 'X') { const nw = wins + 1; setWins(nw); onScore(nw, 'higher'); playSound('win', muted); setMsg('Thắng rồi! Đúng là nhân viên xuất sắc!'); }
    else if (w === 'O') { playSound('error', muted); setMsg('AI thắng rồi! Ở lại tăng ca nhé!'); }
    else if (w === 'DRAW') { playSound('tick', muted); setMsg('Hòa! Chơi lại ván nữa nhé.'); }
    else playSound('click', muted);
  };

  return (
    <Shell headerLeft={<span>Thắng AI: <strong>{wins}</strong></span>} headerRight={<Btn variant="secondary" className="px-3 py-1 text-xs" onClick={() => {setBoard(Array(9).fill(null)); setMsg('Ván mới!');}}>Ván mới</Btn>}>
      <div className="grid grid-cols-3 gap-2 max-w-[260px] mx-auto mb-3">
        {board.map((v, i) => (
          <button key={i} onClick={() => play(i)} className="aspect-square rounded-xl bg-white border-2 border-[#D8D2C5] text-3xl font-bold hover:bg-[#F3EFE6] cursor-pointer">
            <span className={v === 'X' ? 'text-[#2563EB]' : 'text-[#DC2626]'}>{v}</span>
          </button>
        ))}
      </div>
      <p className="text-center text-sm text-[#5C5852]">{msg}</p>
    </Shell>
  );
};

// 92. Mìn Ẩn Văn Phòng (8x8, 10 Email Sếp)
const OfficeMinesweeper: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const genBombs = () => {
    const s = new Set<number>();
    while (s.size < 10) s.add(Math.floor(Math.random() * 64));
    return s;
  };
  const [bombs, setBombs] = useState<Set<number>>(genBombs);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [flags, setFlags] = useState<Set<number>>(new Set());
  const [flagMode, setFlagMode] = useState(false);
  const [lost, setLost] = useState(false);

  const countAdj = (idx: number) => {
    const r = Math.floor(idx / 8); const c = idx % 8; let n = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const nr = r + dr; const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && bombs.has(nr * 8 + nc)) n++;
    }
    return n;
  };

  const reset = () => { setBombs(genBombs()); setOpen(new Set()); setFlags(new Set()); setLost(false); };

  const click = (idx: number) => {
    if (lost || open.has(idx)) return;
    onPlayStart();
    if (flagMode) {
      const nf = new Set(flags); nf.has(idx) ? nf.delete(idx) : nf.add(idx); setFlags(nf); playSound('click', muted); return;
    }
    if (flags.has(idx)) return;
    if (bombs.has(idx)) { setLost(true); playSound('error', muted); return; }
    const no = new Set(open); no.add(idx);
    setOpen(no); onScore(no.size, 'higher'); playSound('coin', muted);
  };

  return (
    <Shell
      headerLeft={
        <span className="inline-flex items-center gap-2">
          <span>Mở: <strong>{open.size}/54</strong></span>
          <span className="inline-flex items-center gap-1 text-[#DC2626] font-semibold">
            <MailWarning className="w-4 h-4" />
            <span>10 Email Sếp</span>
          </span>
        </span>
      }
      headerRight={
        <div className="flex gap-2">
          <Btn variant={flagMode ? 'danger' : 'secondary'} className="px-3 py-1 text-xs flex items-center gap-1" onClick={() => setFlagMode((v) => !v)}>
            <Flag className="w-3.5 h-3.5" /> {flagMode ? 'Đang cắm cờ' : 'Cắm cờ'}
          </Btn>
          <Btn variant="secondary" className="px-2 py-1 text-xs" onClick={reset}><RotateCcw className="w-3.5 h-3.5" /></Btn>
        </div>
      }
    >
      <div className="grid grid-cols-8 gap-1 max-w-[340px] mx-auto">
        {Array.from({length: 64}, (_, i) => {
          const isOpen = open.has(i); const isBomb = bombs.has(i); const isFlag = flags.has(i);
          const n = countAdj(i);
          return (
            <button
              key={i}
              onClick={() => click(i)}
              className={`aspect-square rounded-md border text-xs font-bold flex items-center justify-center cursor-pointer ${
                lost && isBomb ? 'bg-[#FEE2E2] border-[#DC2626] text-[#DC2626]' : isOpen ? 'bg-white border-[#E5E0D5]' : 'bg-[#D6D3D1] border-[#A8A29E] hover:bg-[#E7E5E4]'
              }`}
            >
              {lost && isBomb ? <MailWarning className="w-3.5 h-3.5" /> : isOpen ? (n || '') : isFlag ? <Flag className="w-3.5 h-3.5 text-[#DC2626]" /> : ''}
            </button>
          );
        })}
      </div>
      {lost && <p className="text-center text-sm font-bold text-[#DC2626] mt-3">Bị sếp gửi Email tăng ca rồi! Chơi lại nhé.</p>}
    </Shell>
  );
};

// 93. Đập Tan Deadline (Whack-a-Deadline)
const WhackDeadlineGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [score, setScore] = useState(0);
  const [active, setActive] = useState<{idx: number; label: string; bonus?: boolean} | null>(null);

  useEffect(() => {
    if (!running) return;
    const sp = setInterval(() => {
      const isBonus = Math.random() < 0.22;
      setActive({
        idx: Math.floor(Math.random() * 9),
        label: isBonus ? 'Thưởng Tết' : ['Họp gấp', 'Tăng ca', 'Fix nhẹ'][Math.floor(Math.random() * 3)],
        bonus: isBonus,
      });
    }, 680);
    const tm = setInterval(() => {
      setTimeLeft((p) => { if (p <= 1) { setRunning(false); playSound('win', muted); return 0; } return p - 1; });
    }, 1000);
    return () => { clearInterval(sp); clearInterval(tm); };
  }, [running, muted]);

  useEffect(() => { if (!running && timeLeft === 0 && score > 0) onScore(score, 'higher'); }, [running, timeLeft, score, onScore]);

  return (
    <Shell headerLeft={<span>Điểm: <strong>{score}</strong></span>} headerRight={<span>{timeLeft}s</span>}>
      <div className="grid grid-cols-3 gap-3 max-w-[360px] mx-auto mb-3">
        {Array.from({length: 9}, (_, i) => {
          const hit = active?.idx === i;
          return (
            <button
              key={i}
              onClick={() => {
                if (!running || !hit) return;
                if (active.bonus) { setScore((s) => Math.max(0, s - 10)); playSound('error', muted); }
                else { setScore((s) => s + 10); playSound('coin', muted); }
                setActive(null);
              }}
              className={`h-20 rounded-2xl border-2 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                hit ? (active.bonus ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#B45309]' : 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B]') : 'bg-[#EFEAE0] border-[#D8D2C5]'
              }`}
            >
              {hit ? (
                <>
                  {active.bonus && <Gift className="w-4 h-4 shrink-0" />}
                  <span>{active.label}</span>
                </>
              ) : (
                '—'
              )}
            </button>
          );
        })}
      </div>
      {!running && <div className="text-center"><Btn onClick={() => { onPlayStart(); setScore(0); setTimeLeft(30); setRunning(true); }}>Bắt đầu đập Deadline (30s)</Btn></div>}
    </Shell>
  );
};

// 95. Thử Thách Gõ Phím (Vietnamese meme WPM)
const TYPING_LINES = [
  'hom nay uong tra sua it duong it da thoi',
  'deadline den roi ma van chua nghi ra gi',
  'sep bao fix nhe nhung sua lai ca he thong',
  'chao buoi sang chuc ban mot ngay khong bi goi hop',
];

const TypingMemeGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [idx, setIdx] = useState(0);
  const [val, setVal] = useState('');
  const [wpm, setWpm] = useState(0);
  const t0 = useRef<number | null>(null);
  const target = TYPING_LINES[idx % TYPING_LINES.length];

  const onChange = (s: string) => {
    if (!t0.current) { t0.current = performance.now(); onPlayStart(); }
    setVal(s);
    if (s === target) {
      const mins = Math.max(0.05, (performance.now() - t0.current) / 60000);
      const res = Math.round(target.split(' ').length / mins);
      setWpm(res); onScore(res, 'higher'); playSound('win', muted);
      t0.current = null; setVal(''); setIdx((i) => i + 1);
    }
  };

  return (
    <Shell headerLeft={<span>Tốc độ: <strong className="text-[#2563EB]">{wpm} WPM</strong></span>}>
      <div className="p-4 rounded-xl bg-white border border-[#E5E0D5] font-mono text-base mb-3 text-center">{target}</div>
      <input value={val} onChange={(e) => onChange(e.target.value)} placeholder="Gõ lại chính xác câu trên..." className="w-full px-4 py-3 rounded-xl border-2 border-[#141414] bg-white font-mono text-sm" />
    </Shell>
  );
};

// 96. Tiệm Trà Sữa Nhỏ
const TEA_OPTS = ['Hồng trà', 'Ô long', 'Matcha'];
const TOP_OPTS = ['Trân châu', 'Pudding', 'Thạch'];

const BobaShopGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const mkOrder = () => ({tea: TEA_OPTS[Math.floor(Math.random() * 3)], top: TOP_OPTS[Math.floor(Math.random() * 3)]});
  const [order, setOrder] = useState(mkOrder);
  const [tea, setTea] = useState(TEA_OPTS[0]);
  const [top, setTop] = useState(TOP_OPTS[0]);
  const [served, setServed] = useState(0);

  const serve = () => {
    onPlayStart();
    if (tea === order.tea && top === order.top) {
      const ns = served + 1; setServed(ns); onScore(ns, 'higher'); playSound('coin', muted);
      setOrder(mkOrder());
    } else playSound('bonk', muted);
  };

  return (
    <Shell headerLeft={<span>Đã giao: <strong>{served}</strong> ly</span>}>
      <div className="text-center p-4 rounded-xl bg-[#FEF3C7] border border-[#FCD34D] mb-4">
        <div className="text-xs text-[#92400E]">Khách gọi:</div>
        <div className="text-lg font-bold">{order.tea} + {order.top}</div>
      </div>
      <div className="flex flex-wrap justify-center gap-2 mb-3">
        {TEA_OPTS.map((t) => <Btn key={t} variant={tea === t ? 'primary' : 'secondary'} onClick={() => setTea(t)}>{t}</Btn>)}
      </div>
      <div className="flex flex-wrap justify-center gap-2 mb-4">
        {TOP_OPTS.map((t) => <Btn key={t} variant={top === t ? 'primary' : 'secondary'} onClick={() => setTop(t)}>{t}</Btn>)}
      </div>
      <div className="text-center"><Btn variant="danger" onClick={serve}>GIAO ĐƠN</Btn></div>
    </Shell>
  );
};

// -------------------- Router --------------------
export const VnPhysicsAndOfficeGames: React.FC<VnPOProps> = ({gameId, ...props}) => {
  switch (gameId) {
    case 'vn-69-khi-vuot-cau-tre': return <StickBridge3DStage {...props} />;
    case 'vn-70-lac-chai-bay-xa':
      return <GaugeHero3DStage {...props} variant="soda" targetStart={72} targetEnd={90} label="PHÓNG CHAI!" unit="m" />;
    case 'vn-71-tha-dua-hau-suika': return <SuikaGame {...props} />;
    case 'vn-72-lat-banh-trang-nghe-thuat': return <FlipPancakeGame {...props} />;
    case 'vn-73-nem-dep-to-ong': return <SandalThrow3DStage {...props} />;
    case 'vn-74-hung-do-roi-tu-ban-cong':
      return <CatchDodge3DStage {...props} variant="balcony" unit="điểm" />;
    case 'vn-75-ban-cung-trung-tao':
      return <GaugeHero3DStage {...props} variant="apple" targetStart={42} targetEnd={58} label="BẮN TÊN!" unit="điểm" />;
    case 'vn-76-bom-bong-thu-thach': return <BalloonRiskGame {...props} />;
    case 'vn-77-brick-breaker-pha-gach': return <BrickBreakerGame {...props} />;
    case 'vn-78-bung-bi-dau-hem': return <MarbleFlickGame {...props} />;
    case 'vn-79-bubble-shooter-ban-bong': return <BubbleShooterGame {...props} />;
    case 'vn-80-hung-banh-mi-nong':
      return <CatchDodge3DStage {...props} variant="banhmi" unit="ổ" />;
    case 'vn-81-thap-dia-com-tam': return <BalancePlate3DStage {...props} />;
    case 'vn-82-xay-thap-tran-chau': return <BobaStackGame {...props} />;
    case 'vn-83-vot-ca-ao-que':
      return <TapField3DStage {...props} variant="fish" durationSec={35} unit="con" />;
    case 'vn-84-hung-dua-mien-tay':
      return <CatchDodge3DStage {...props} variant="coconut" unit="trái" />;
    case 'vn-85-bom-lop-kip-gio':
      return <Clicker3DStage {...props} variant="pump" durationSec={15} unit="%" btnLabel="BƠM LỐP (+8%)" targetGoal={100} />;
    case 'vn-86-banh-chung-phieu-luu':
      return <CatchDodge3DStage {...props} variant="banhchung" unit="bếp" />;

    // Office (87–99)
    case 'vn-87-thoat-kiep-deadline':
      return <CatchDodge3DStage {...props} variant="deadline" unit="giây" />;
    case 'vn-88-trua-nay-an-gi': return <LunchWheelGame {...props} />;
    case 'vn-89-deadline-duoi-tan-cung':
      return <Clicker3DStage {...props} variant="deadline" durationSec={15} unit="m" btnLabel="CHẠY NGAY!" />;
    case 'vn-90-caro-dau-tri-cung-ai': return <CaroAIGame {...props} />;
    case 'vn-91-thang-may-gio-cao-diem':
      return <Clicker3DStage {...props} variant="elevator" durationSec={15} unit="người" btnLabel="NHÉT THÊM!" />;
    case 'vn-92-min-an-van-phong': return <OfficeMinesweeper {...props} />;
    case 'vn-93-dap-tan-deadline': return <WhackDeadlineGame {...props} />;
    case 'vn-94-cu-nem-chuan-xac': return <PaperToss3DStage {...props} />;
    case 'vn-95-thu-thach-go-phim': return <TypingMemeGame {...props} />;
    case 'vn-96-tiem-tra-sua-nho': return <BobaShopGame {...props} />;
    case 'vn-97-san-deal-0-dong':
      return <Clicker3DStage {...props} variant="flashsale" durationSec={20} unit="đơn" btnLabel="CHỐT ĐƠN 0Đ!" />;
    case 'vn-98-vay-xe-kip-gio':
      return <GaugeHero3DStage {...props} variant="bus" targetStart={58} targetEnd={78} label="VẪY XE!" unit="lượt" />;
    case 'vn-99-con-dau-quyen-luc':
      return <GaugeHero3DStage {...props} variant="stamp" targetStart={40} targetEnd={60} label="ĐÓNG DẤU DUYỆT!" unit="bản" />;
    default: return <LunchWheelGame {...props} />;
  }
};
