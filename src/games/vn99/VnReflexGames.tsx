import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';
import {
  BobaSnake3DStage,
  CatchDodge3DStage,
  DuckHighway3DStage,
  Flappy3DStage,
  Frogger3DStage,
  SideRunner3DStage,
  TapField3DStage,
} from './Vn3DStageWidgets';
import {Clicker3DStage, GroupPhoto3DStage} from './Vn3DMiniStages';

interface VnReflexProps extends MiniGameProps {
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

// -------------------- 40. Vẽ Vòng Tròn Thần Sầu --------------------
const DrawCircleGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const ptsRef = useRef<{x: number; y: number}[]>([]);
  const drawingRef = useRef(false);
  const [pct, setPct] = useState<number | null>(null);
  const [best, setBest] = useState(0);

  const clear = useCallback(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#141414';
    ctx.beginPath(); ctx.arc(cv.width / 2, cv.height / 2, 6, 0, Math.PI * 2); ctx.fill();
  }, []);

  useEffect(() => { clear(); }, [clear]);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {x: ((e.clientX - r.left) / r.width) * 480, y: ((e.clientY - r.top) / r.height) * 340};
  };

  const finish = () => {
    drawingRef.current = false;
    const pts = ptsRef.current;
    if (pts.length < 18) return;
    const cx = 240; const cy = 170;
    const radii = pts.map((p) => Math.hypot(p.x - cx, p.y - cy));
    const avg = radii.reduce((a, b) => a + b, 0) / radii.length;
    if (avg < 25) return;
    const err = radii.reduce((a, r) => a + Math.abs(r - avg) / avg, 0) / radii.length;
    const gap = Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) / avg;
    const score = Math.max(0, Math.min(100, Math.round((1 - err * 1.9 - Math.min(0.35, gap * 0.25)) * 100)));
    setPct(score);
    if (score > best) { setBest(score); onScore(score, 'higher'); }
    playSound(score >= 88 ? 'win' : 'click', muted);
  };

  return (
    <Shell headerLeft={<span>Độ tròn: <strong className="text-[#2563EB]">{pct !== null ? `${pct}%` : '—'}</strong></span>} headerRight={<span>Kỷ lục: <strong>{best}%</strong></span>}>
      <canvas
        ref={cvRef}
        width={480}
        height={340}
        onPointerDown={(e) => {
          onPlayStart(); clear(); drawingRef.current = true;
          const p = pos(e); ptsRef.current = [p];
        }}
        onPointerMove={(e) => {
          if (!drawingRef.current || !cvRef.current) return;
          const ctx = cvRef.current.getContext('2d'); if (!ctx) return;
          const p = pos(e);
          const last = ptsRef.current[ptsRef.current.length - 1];
          ptsRef.current.push(p);
          ctx.strokeStyle = '#2563EB'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
        }}
        onPointerUp={finish}
        onPointerLeave={() => { if (drawingRef.current) finish(); }}
        className="w-full max-w-[480px] mx-auto block rounded-2xl border border-[#CBD5E1] cursor-crosshair touch-none"
      />
      <p className="text-center text-xs text-[#5C5852] mt-3">Giữ chuột và vẽ 1 vòng tròn khép kín quanh chấm đen ở giữa.</p>
    </Shell>
  );
};

// -------------------- 41 & 62. Reaction ms / Traffic Light --------------------
const ReactionGame: React.FC<MiniGameProps & {traffic?: boolean}> = ({muted, onScore, onPlayStart, traffic}) => {
  const [phase, setPhase] = useState<'idle' | 'wait' | 'go' | 'early' | 'done'>('idle');
  const [ms, setMs] = useState<number | null>(null);
  const startRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const begin = () => {
    onPlayStart();
    if (timerRef.current) clearTimeout(timerRef.current);
    setPhase('wait'); setMs(null);
    timerRef.current = window.setTimeout(() => {
      startRef.current = performance.now();
      setPhase('go');
      playSound('coin', muted);
    }, 1200 + Math.random() * 2400);
  };

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const tap = () => {
    if (phase === 'idle' || phase === 'early' || phase === 'done') { begin(); return; }
    if (phase === 'wait') {
      if (timerRef.current) clearTimeout(timerRef.current);
      setPhase('early'); playSound('bonk', muted); return;
    }
    const elapsed = Math.round(performance.now() - startRef.current);
    setMs(elapsed); setPhase('done');
    onScore(elapsed, 'lower'); playSound('win', muted);
  };

  const bg = phase === 'go' ? 'bg-[#16A34A]' : phase === 'wait' ? 'bg-[#DC2626]' : phase === 'early' ? 'bg-[#EA580C]' : 'bg-[#1E293B]';

  return (
    <Shell headerLeft={<span>Phản xạ: <strong>{ms !== null ? `${ms} ms` : '—'}</strong></span>}>
      <button onClick={tap} className={`w-full h-[280px] rounded-2xl ${bg} text-white flex flex-col items-center justify-center gap-3 transition cursor-pointer`}>
        {traffic && (
          <div className="flex gap-3 mb-2 bg-black/40 px-4 py-2 rounded-full">
            <span className={`w-7 h-7 rounded-full ${phase === 'wait' || phase === 'early' ? 'bg-[#EF4444] shadow-[0_0_16px_#EF4444]' : 'bg-[#451A1A]'}`} />
            <span className={`w-7 h-7 rounded-full ${phase === 'idle' ? 'bg-[#FACC15]' : 'bg-[#42360A]'}`} />
            <span className={`w-7 h-7 rounded-full ${phase === 'go' ? 'bg-[#4ADE80] shadow-[0_0_16px_#4ADE80]' : 'bg-[#123320]'}`} />
          </div>
        )}
        <div className="text-2xl font-bold px-4 text-center">
          {phase === 'idle' && (traffic ? 'Nhấn để bật đèn giao thông' : 'Nhấn để bắt đầu đo')}
          {phase === 'wait' && (traffic ? 'Đèn đỏ! Khoan chạy...' : 'Chờ chuyển XANH LÁ...')}
          {phase === 'go' && (traffic ? 'ĐÈN XANH! PHÓNG!' : 'NHẤN NGAY!')}
          {phase === 'early' && 'Bấm sớm rồi! Nhấn để thử lại'}
          {phase === 'done' && `${ms} ms! Nhấn để đo lại`}
        </div>
      </button>
    </Shell>
  );
};

// -------------------- 42. Thử Thách 10 Giây --------------------
const BlindTenSecGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const t0 = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsed((performance.now() - t0.current) / 1000), 40);
    return () => clearInterval(id);
  }, [running]);

  const toggle = () => {
    if (!running) {
      onPlayStart(); t0.current = performance.now(); setElapsed(0); setResult(null); setRunning(true);
    } else {
      const sec = (performance.now() - t0.current) / 1000;
      const errMs = Math.round(Math.abs(sec - 10) * 1000);
      setElapsed(sec); setResult(errMs); setRunning(false);
      onScore(errMs, 'lower');
      playSound(errMs < 250 ? 'win' : 'click', muted);
    }
  };

  return (
    <Shell headerLeft={<span>Mục tiêu: <strong>10.00 giây</strong></span>} headerRight={<span>Sai số: <strong>{result !== null ? `${result} ms` : '—'}</strong></span>}>
      <div className="py-8 text-center">
        <div className="text-6xl font-mono font-bold mb-4 text-[#EA580C]">
          {running && elapsed > 3 ? '??.??' : elapsed.toFixed(2)}s
        </div>
        <p className="text-sm text-[#5C5852] mb-5">
          {running && elapsed > 3 ? 'Số đã ẩn! Tự cảm nhận nhịp 10.00s!' : result !== null ? `Bạn dừng ở ${elapsed.toFixed(2)}s (lệch ${result}ms).` : 'Đồng hồ sẽ ẩn sau 3 giây đầu.'}
        </p>
        <Btn variant={running ? 'danger' : 'primary'} onClick={toggle} className="px-8 py-3 text-base">
          {running ? 'DỪNG TẠI 10.00s' : 'BẮT ĐẦU'}
        </Btn>
      </div>
    </Shell>
  );
};

// -------------------- 43. Châm Kim Thử Thách --------------------
const PinWheelGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const sRef = useRef({angle: 0, pins: [] as number[], dir: 1, dead: false});

  const reset = () => {
    onPlayStart();
    sRef.current = {angle: 0, pins: [], dir: 1, dead: false};
    setScore(0); setOver(false);
  };

  useEffect(() => {
    const cv = cvRef.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    let raf = 0;
    const loop = () => {
      const s = sRef.current;
      if (!s.dead) s.angle += 0.032 * s.dir;
      ctx.fillStyle = '#FAF7F2'; ctx.fillRect(0, 0, cv.width, cv.height);
      const cx = cv.width / 2; const cy = 145;
      s.pins.forEach((a) => {
        const ang = a + s.angle;
        const x1 = cx + Math.cos(ang) * 44; const y1 = cy + Math.sin(ang) * 44;
        const x2 = cx + Math.cos(ang) * 102; const y2 = cy + Math.sin(ang) * 102;
        ctx.strokeStyle = '#141414'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.fillStyle = '#DC2626'; ctx.beginPath(); ctx.arc(x2, y2, 6, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`${s.pins.length}`, cx, cy + 7);
      // Incoming needle
      ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, 285); ctx.lineTo(cx, 325); ctx.stroke();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const shoot = useCallback(() => {
    const s = sRef.current;
    if (s.dead) { reset(); return; }
    const targetAng = Math.PI / 2 - s.angle;
    const hit = s.pins.some((p) => {
      const diff = Math.abs(Math.atan2(Math.sin(p - targetAng), Math.cos(p - targetAng)));
      return diff < 0.22;
    });
    if (hit) {
      s.dead = true; setOver(true); playSound('error', muted);
      onScore(s.pins.length, 'higher');
    } else {
      s.pins.push(targetAng);
      if (s.pins.length % 5 === 0) s.dir *= -1;
      setScore(s.pins.length); onScore(s.pins.length, 'higher');
      playSound('coin', muted);
    }
  }, [muted, onScore]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); shoot(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shoot]);

  return (
    <Shell headerLeft={<span>Đã ghim: <strong>{score}</strong> kim</span>} headerRight={<Btn variant="secondary" className="px-3 py-1 text-xs" onClick={reset}>Chơi lại</Btn>}>
      <canvas ref={cvRef} width={440} height={340} onPointerDown={shoot} className="w-full max-w-[440px] mx-auto block rounded-xl border border-[#E5E0D5] cursor-pointer" />
      <p className="text-center text-xs text-[#5C5852] mt-2">{over ? 'Trúng kim rồi! Nhấn để thử lại.' : 'Chạm màn hình hoặc nhấn Space để phóng kim.'}</p>
    </Shell>
  );
};

// -------------------- 44. CPS 5s & 58. Vắt Sữa Siêu Tốc --------------------
const CpsGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(5);
  const [clicks, setClicks] = useState(0);
  const cps = running ? clicks / Math.max(0.5, 5 - timeLeft) : clicks / 5;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setTimeLeft((p) => {
        if (p <= 0.1) { setRunning(false); playSound('win', muted); return 0; }
        return Math.max(0, Number((p - 0.1).toFixed(1)));
      });
    }, 100);
    return () => clearInterval(id);
  }, [running, muted]);

  useEffect(() => {
    if (!running && timeLeft === 0 && clicks > 0) onScore(Number((clicks / 5).toFixed(1)), 'higher');
  }, [running, timeLeft, clicks, onScore]);

  const hit = () => {
    if (!running) { onPlayStart(); setClicks(1); setTimeLeft(5); setRunning(true); return; }
    playSound('click', muted); setClicks((c) => c + 1);
  };

  return (
    <Shell headerLeft={<span>CPS: <strong className="text-[#EA580C]">{cps.toFixed(1)}</strong> · Nhấn: {clicks}</span>} headerRight={<span>{timeLeft.toFixed(1)}s</span>}>
      <div className="flex justify-center py-6">
        <button onClick={hit} className="w-full h-52 rounded-2xl bg-[#EA580C] text-white text-2xl font-bold shadow active:scale-95 transition cursor-pointer">
          {running ? 'BẤM LIÊN TỤC!' : timeLeft === 0 ? `Đạt ${(clicks / 5).toFixed(1)} CPS! Nhấn thử lại` : 'NHẤN ĐỂ ĐO CPS (5 GIÂY)'}
        </button>
      </div>
    </Shell>
  );
};

// -------------------- 45. Nhổ Râu (SVG Vector Art) --------------------
const PestSwatGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const dur = 25;
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(dur);
  const [score, setScore] = useState(0);
  const [targets, setTargets] = useState<{id: number; x: number; y: number; bad?: boolean}[]>([]);

  useEffect(() => {
    if (!running) return;
    const sp = setInterval(() => {
      setTargets((prev) => [
        ...prev.slice(-9),
        {id: Math.random(), x: 10 + Math.random() * 80, y: 12 + Math.random() * 76, bad: Math.random() < 0.25},
      ]);
    }, 560);
    const tm = setInterval(() => {
      setTimeLeft((p) => { if (p <= 1) { setRunning(false); playSound('win', muted); return 0; } return p - 1; });
    }, 1000);
    return () => { clearInterval(sp); clearInterval(tm); };
  }, [running, muted]);

  useEffect(() => {
    if (!running && timeLeft === 0 && score > 0) onScore(score, 'higher');
  }, [running, timeLeft, score, onScore]);

  const hit = (t: {id: number; bad?: boolean}) => {
    setTargets((prev) => prev.filter((x) => x.id !== t.id));
    if (t.bad) { playSound('error', muted); setScore((s) => Math.max(0, s - 2)); }
    else { playSound('coin', muted); setScore((s) => s + 1); }
  };

  return (
    <Shell headerLeft={<span>Điểm: <strong>{score}</strong></span>} headerRight={<span>Còn: <strong>{timeLeft}s</strong></span>}>
      <div className="relative h-[320px] rounded-2xl border border-[#D8D2C5] overflow-hidden bg-[#FDE6D2]">
        <svg viewBox="0 0 200 100" className="absolute inset-x-0 bottom-0 w-full h-24 opacity-25 pointer-events-none">
          <ellipse cx="100" cy="110" rx="92" ry="62" fill="#F59E0B" />
        </svg>
        {!running ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#FAF7F2]/80">
            <div className="text-lg font-bold">{timeLeft === 0 ? `Kết quả: ${score} sợi` : 'Nhổ sợi râu xoăn, tránh nốt ruồi đỏ!'}</div>
            <Btn onClick={() => { onPlayStart(); setScore(0); setTargets([]); setTimeLeft(dur); setRunning(true); }}>Bắt đầu</Btn>
          </div>
        ) : (
          targets.map((t) => (
            <button
              key={t.id}
              onClick={() => hit(t)}
              style={{left: `${t.x}%`, top: `${t.y}%`}}
              aria-label={t.bad ? 'Nốt ruồi đỏ' : 'Sợi râu'}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center active:scale-75 transition-transform cursor-pointer"
            >
              {t.bad ? (
                <svg viewBox="0 0 36 36" className="w-8 h-8">
                  <circle cx="18" cy="18" r="11" fill="#DC2626" stroke="#7F1D1D" strokeWidth="2.5" />
                  <circle cx="14" cy="14" r="3" fill="#FCA5A5" />
                </svg>
              ) : (
                <svg viewBox="0 0 36 36" className="w-9 h-9">
                  <path
                    d="M12 31 C11 22, 24 20, 14 13 C9 9, 17 4, 24 6"
                    fill="none"
                    stroke="#1C1917"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </button>
          ))
        )}
      </div>
    </Shell>
  );
};

// -------------------- 46. Tìm Biểu Tượng Khác Biệt (SVG Vector Icons) --------------------
type OddPairId = 'smile' | 'dog' | 'apple' | 'cat' | 'fruit' | 'star';
const ODD_SETS: OddPairId[] = ['smile', 'dog', 'apple', 'cat', 'fruit', 'star'];

const OddVectorIcon: React.FC<{kind: OddPairId; odd: boolean}> = ({kind, odd}) => {
  switch (kind) {
    case 'smile':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8 mx-auto">
          <circle cx="20" cy="20" r="15" fill="#FACC15" stroke="#854D0E" strokeWidth="2" />
          <circle cx="14.5" cy="16.5" r="2.2" fill="#141414" />
          {odd ? (
            <path d="M23 16.5 Q25.5 14 28 16.5" fill="none" stroke="#141414" strokeWidth="2.2" strokeLinecap="round" />
          ) : (
            <circle cx="25.5" cy="16.5" r="2.2" fill="#141414" />
          )}
          <path d="M13 24 Q20 30 27 24" fill="none" stroke="#141414" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'dog':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8 mx-auto">
          <polygon points="8,16 12,5 17,13" fill={odd ? '#64748B' : '#D97706'} stroke="#141414" strokeWidth="1.6" />
          <polygon points="32,16 28,5 23,13" fill={odd ? '#64748B' : '#D97706'} stroke="#141414" strokeWidth="1.6" />
          <circle cx="20" cy="22" r="12" fill={odd ? '#94A3B8' : '#F59E0B'} stroke="#141414" strokeWidth="1.8" />
          <circle cx="15.5" cy="20" r="2" fill="#141414" />
          <circle cx="24.5" cy="20" r="2" fill="#141414" />
          <ellipse cx="20" cy="25" rx="3" ry="2" fill="#141414" />
        </svg>
      );
    case 'apple':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8 mx-auto">
          <path d="M20 11 L20 6" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
          {!odd && <ellipse cx="25" cy="8.5" rx="4.5" ry="2.2" fill="#22C55E" transform="rotate(-20 25 8.5)" />}
          {odd && (
            <>
              <path d="M15 10 L20 12 L25 10" fill="none" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M17 8 L20 12 L23 8" fill="none" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" />
            </>
          )}
          <circle cx="20" cy="23" r="12" fill={odd ? '#EA580C' : '#DC2626'} stroke="#7F1D1D" strokeWidth="1.8" />
          <circle cx="15.5" cy="18.5" r="2.2" fill="#FCA5A5" opacity="0.7" />
        </svg>
      );
    case 'cat':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8 mx-auto">
          <polygon points="8,18 10,6 18,14" fill="#FB923C" stroke="#141414" strokeWidth="1.6" />
          <polygon points="32,18 30,6 22,14" fill="#FB923C" stroke="#141414" strokeWidth="1.6" />
          <circle cx="20" cy="23" r="12" fill="#FDBA74" stroke="#141414" strokeWidth="1.8" />
          {odd && (
            <>
              <path d="M16 13 L20 16 L24 13" fill="none" stroke="#141414" strokeWidth="2" />
              <line x1="10" y1="22" x2="14" y2="22" stroke="#141414" strokeWidth="1.8" />
              <line x1="26" y1="22" x2="30" y2="22" stroke="#141414" strokeWidth="1.8" />
            </>
          )}
          <circle cx="15.5" cy="21" r="1.9" fill="#141414" />
          <circle cx="24.5" cy="21" r="1.9" fill="#141414" />
          <polygon points="18,24 22,24 20,26.5" fill="#EA580C" />
        </svg>
      );
    case 'fruit':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8 mx-auto">
          {odd ? (
            <path d="M20 7 C25 7, 26 14, 28 19 C31 25, 28 34, 20 34 C12 34, 9 25, 12 19 C14 14, 15 7, 20 7 Z" fill="#84CC16" stroke="#365314" strokeWidth="1.8" />
          ) : (
            <ellipse cx="20" cy="21" rx="13" ry="10" fill="#FACC15" stroke="#854D0E" strokeWidth="1.8" />
          )}
          <ellipse cx="16" cy="17" rx="3" ry="1.5" fill="#FEF9C3" opacity="0.7" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 40 40" className="w-8 h-8 mx-auto">
          {odd ? (
            <polygon
              points="20,4 24,14 35,14 26,21 30,32 20,26 10,32 14,21 5,14 16,14"
              fill="#F59E0B"
              stroke="#B45309"
              strokeWidth="1.8"
            />
          ) : (
            <polygon
              points="20,5 23.5,15 34,15 25.5,21.5 29,32 20,25.5 11,32 14.5,21.5 6,15 16.5,15"
              fill="#FDE047"
              stroke="#CA8A04"
              strokeWidth="1.8"
            />
          )}
          {odd && <circle cx="20" cy="20" r="4.5" fill="#FEF08A" />}
        </svg>
      );
  }
};

const OddOneOutGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const [level, setLevel] = useState(1);
  const [timeLeft, setTimeLeft] = useState(45);
  const [running, setRunning] = useState(false);
  const size = Math.min(6, 3 + Math.floor((level - 1) / 2));
  const [kind, setKind] = useState<OddPairId>('smile');
  const [oddIdx, setOddIdx] = useState(0);

  const nextRound = (lvl: number) => {
    const s = Math.min(6, 3 + Math.floor((lvl - 1) / 2));
    setKind(ODD_SETS[Math.floor(Math.random() * ODD_SETS.length)]);
    setOddIdx(Math.floor(Math.random() * s * s));
  };

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setTimeLeft((p) => { if (p <= 1) { setRunning(false); playSound('win', muted); return 0; } return p - 1; });
    }, 1000);
    return () => clearInterval(t);
  }, [running, muted]);

  useEffect(() => {
    if (!running && timeLeft === 0 && level > 1) onScore(level - 1, 'higher');
  }, [running, timeLeft, level, onScore]);

  const pick = (i: number) => {
    if (!running) return;
    if (i === oddIdx) {
      playSound('coin', muted);
      const nl = level + 1; setLevel(nl); nextRound(nl);
    } else {
      playSound('bonk', muted); setTimeLeft((t) => Math.max(0, t - 2));
    }
  };

  return (
    <Shell headerLeft={<span>Màn: <strong>{level}</strong></span>} headerRight={<span>Còn: <strong>{timeLeft}s</strong></span>}>
      {!running ? (
        <div className="py-12 text-center space-y-3">
          <div className="text-lg font-bold">{timeLeft === 0 ? `Vượt được ${level - 1} màn!` : 'Tìm 1 biểu tượng khác biệt'}</div>
          <Btn onClick={() => { onPlayStart(); setLevel(1); setTimeLeft(45); nextRound(1); setRunning(true); }}>Bắt đầu 45s</Btn>
        </div>
      ) : (
        <div className="grid gap-2 max-w-[360px] mx-auto" style={{gridTemplateColumns: `repeat(${size}, 1fr)`}}>
          {Array.from({length: size * size}, (_, i) => (
            <button key={i} onClick={() => pick(i)} className="aspect-square rounded-xl bg-white border border-[#E5E0D5] flex items-center justify-center hover:bg-[#F3EFE6] cursor-pointer">
              <OddVectorIcon kind={kind} odd={i === oddIdx} />
            </button>
          ))}
        </div>
      )}
    </Shell>
  );
};

// -------------------- 47. Bảng Số 1–25 (Schulte) --------------------
const SchulteGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const shuffle = () => Array.from({length: 25}, (_, i) => i + 1).sort(() => Math.random() - 0.5);
  const [nums, setNums] = useState(shuffle);
  const [nextNum, setNextNum] = useState(1);
  const [sec, setSec] = useState(0);
  const [running, setRunning] = useState(false);
  const t0 = useRef(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSec((performance.now() - t0.current) / 1000), 60);
    return () => clearInterval(id);
  }, [running]);

  const reset = () => {
    setNums(shuffle()); setNextNum(1); setSec(0); setRunning(false);
  };

  const tap = (n: number) => {
    if (n !== nextNum) { playSound('bonk', muted); return; }
    if (n === 1) { onPlayStart(); t0.current = performance.now(); setRunning(true); }
    playSound('coin', muted);
    if (n === 25) {
      const fin = Number(((performance.now() - t0.current) / 1000).toFixed(2));
      setSec(fin); setRunning(false); onScore(fin, 'lower'); playSound('win', muted);
    }
    setNextNum(n + 1);
  };

  return (
    <Shell headerLeft={<span>Tìm số: <strong className="text-[#0284C7]">{nextNum <= 25 ? nextNum : 'Xong!'}</strong></span>} headerRight={<><span>{sec.toFixed(1)}s</span><Btn variant="secondary" className="px-2 py-1 text-xs" onClick={reset}><RotateCcw className="w-3.5 h-3.5" /></Btn></>}>
      <div className="grid grid-cols-5 gap-2 max-w-[360px] mx-auto">
        {nums.map((n) => (
          <button
            key={n}
            onClick={() => tap(n)}
            className={`aspect-square rounded-xl border text-lg font-bold transition cursor-pointer ${
              n < nextNum ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]' : 'bg-white border-[#D8D2C5] hover:bg-[#F3EFE6]'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </Shell>
  );
};

// -------------------- 49. Săn Muỗi Đêm Khuya (Canvas Vector Mosquito) --------------------
const FlashlightMosquitoGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [running, setRunning] = useState(false);
  const st = useRef({mx: 260, my: 160, bugs: [{x: 120, y: 110, vx: 1.4, vy: 1.1}, {x: 380, y: 200, vx: -1.5, vy: 1.2}]});

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setTimeLeft((p) => { if (p <= 1) { setRunning(false); playSound('win', muted); return 0; } return p - 1; });
    }, 1000);
    return () => clearInterval(t);
  }, [running, muted]);

  useEffect(() => {
    if (!running && timeLeft === 0 && score > 0) onScore(score, 'higher');
  }, [running, timeLeft, score, onScore]);

  useEffect(() => {
    const cv = cvRef.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    let raf = 0;
    const loop = (now: number) => {
      const s = st.current;
      s.bugs.forEach((b) => {
        b.x += b.vx; b.y += b.vy;
        if (b.x < 20 || b.x > 500) b.vx *= -1;
        if (b.y < 20 || b.y > 290) b.vy *= -1;
      });
      ctx.fillStyle = '#09090B'; ctx.fillRect(0, 0, cv.width, cv.height);
      const grad = ctx.createRadialGradient(s.mx, s.my, 10, s.mx, s.my, 95);
      grad.addColorStop(0, 'rgba(254,249,195,0.95)');
      grad.addColorStop(1, 'rgba(9,9,11,0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(s.mx, s.my, 95, 0, Math.PI * 2); ctx.fill();
      s.bugs.forEach((b, idx) => {
        if (Math.hypot(b.x - s.mx, b.y - s.my) < 88) {
          const flutter = Math.sin(now * 0.04 + idx * 2) * 0.35;
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.scale(b.vx >= 0 ? 1 : -1, 1);
          // Translucent wings
          ctx.fillStyle = 'rgba(255,255,255,0.78)';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 1.2;
          ctx.save();
          ctx.rotate(-0.45 + flutter);
          ctx.beginPath(); ctx.ellipse(-2, -7, 7, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
          ctx.save();
          ctx.rotate(-0.2 - flutter);
          ctx.beginPath(); ctx.ellipse(2, -7, 6.5, 2.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
          // Legs
          ctx.strokeStyle = '#18181B'; ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-4, 2); ctx.lineTo(-9, 9);
          ctx.moveTo(0, 2); ctx.lineTo(-1, 10);
          ctx.moveTo(4, 2); ctx.lineTo(8, 9);
          ctx.stroke();
          // Body + proboscis
          ctx.fillStyle = '#27272A';
          ctx.beginPath(); ctx.ellipse(0, 0, 8, 3.2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(8, -1, 3, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(10, -1); ctx.lineTo(17, 1); ctx.stroke();
          ctx.restore();
        }
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <Shell headerLeft={<span>Đã đập: <strong>{score}</strong> muỗi</span>} headerRight={<span>{timeLeft}s</span>}>
      <div className="relative">
        <canvas
          ref={cvRef} width={520} height={310}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            st.current.mx = ((e.clientX - r.left) / r.width) * 520;
            st.current.my = ((e.clientY - r.top) / r.height) * 310;
          }}
          onPointerDown={(e) => {
            if (!running) { onPlayStart(); setScore(0); setTimeLeft(30); setRunning(true); return; }
            const r = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - r.left) / r.width) * 520;
            const y = ((e.clientY - r.top) / r.height) * 310;
            st.current.mx = x; st.current.my = y;
            st.current.bugs.forEach((b) => {
              if (Math.hypot(b.x - x, b.y - y) < 34) {
                setScore((sc) => sc + 1); playSound('coin', muted);
                b.x = 30 + Math.random() * 460; b.y = 30 + Math.random() * 250;
              }
            });
          }}
          className="w-full rounded-xl cursor-crosshair touch-none"
        />
        {!running && <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-white font-bold text-lg">{timeLeft === 0 ? `Hết giờ! Đập được ${score} muỗi` : 'Chạm để bật đèn pin săn muỗi'}</div>}
      </div>
    </Shell>
  );
};

// -------------------- 53. Pong --------------------
const PongGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [pts, setPts] = useState(0);
  const st = useRef({py: 120, ay: 120, bx: 260, by: 140, vx: 3.4, vy: 2.6, sc: 0, started: false});

  useEffect(() => {
    const cv = cvRef.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    let raf = 0;
    const loop = () => {
      const s = st.current;
      s.bx += s.vx; s.by += s.vy;
      if (s.by < 10 || s.by > 270) s.vy *= -1;
      s.ay += (s.by - 32 - s.ay) * 0.08;
      if (s.bx < 28 && s.by > s.py && s.by < s.py + 64) { s.vx = Math.abs(s.vx) * 1.04; playSound('click', muted); }
      if (s.bx > 492 && s.by > s.ay && s.by < s.ay + 64) { s.vx = -Math.abs(s.vx); playSound('click', muted); }
      if (s.bx > 520) {
        s.sc += 1; setPts(s.sc); onScore(s.sc, 'higher'); playSound('coin', muted);
        s.bx = 260; s.by = 140; s.vx = -3.4;
      }
      if (s.bx < 0) {
        playSound('error', muted); s.bx = 260; s.by = 140; s.vx = 3.4;
      }
      ctx.fillStyle = '#0F172A'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(260, 0); ctx.lineTo(260, 280); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(14, s.py, 10, 64);
      ctx.fillRect(496, s.ay, 10, 64);
      ctx.beginPath(); ctx.arc(s.bx, s.by, 8, 0, Math.PI * 2); ctx.fill();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [muted, onScore]);

  return (
    <Shell headerLeft={<span>Điểm thắng AI: <strong>{pts}</strong></span>} headerRight={<span>Di chuột lên/xuống đỡ bóng</span>}>
      <canvas
        ref={cvRef} width={520} height={280}
        onPointerMove={(e) => {
          if (!st.current.started) { st.current.started = true; onPlayStart(); }
          const r = e.currentTarget.getBoundingClientRect();
          st.current.py = Math.max(0, Math.min(216, ((e.clientY - r.top) / r.height) * 280 - 32));
        }}
        className="w-full rounded-xl cursor-none touch-none"
      />
    </Shell>
  );
};



// -------------------- 68. Chọn Số Lớn Hơn --------------------
const HigherNumberGame: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const gen = () => {
    const a = 1 + Math.floor(Math.random() * 99);
    let b = 1 + Math.floor(Math.random() * 99);
    if (b === a) b += 1;
    return {a, b};
  };
  const [pair, setPair] = useState(gen);
  const [streak, setStreak] = useState(0);

  const pick = (left: boolean) => {
    onPlayStart();
    const ok = left ? pair.a > pair.b : pair.b > pair.a;
    if (ok) {
      const ns = streak + 1; setStreak(ns); onScore(ns, 'higher'); playSound('coin', muted);
    } else {
      setStreak(0); playSound('bonk', muted);
    }
    setPair(gen());
  };

  return (
    <Shell headerLeft={<span>Chuỗi đúng: <strong className="text-[#0F766E]">{streak}</strong></span>}>
      <div className="flex justify-center gap-4 py-8">
        <button onClick={() => pick(true)} className="w-36 h-36 rounded-2xl bg-white border-2 border-[#141414] text-4xl font-bold hover:bg-[#CCFBF1] active:scale-95 transition cursor-pointer">{pair.a}</button>
        <button onClick={() => pick(false)} className="w-36 h-36 rounded-2xl bg-white border-2 border-[#141414] text-4xl font-bold hover:bg-[#CCFBF1] active:scale-95 transition cursor-pointer">{pair.b}</button>
      </div>
      <p className="text-center text-sm text-[#5C5852]">Chọn nhanh bên có số lớn hơn!</p>
    </Shell>
  );
};

// -------------------- Router --------------------
export const VnReflexGames: React.FC<VnReflexProps> = ({gameId, ...props}) => {
  switch (gameId) {
    case 'vn-40-ve-vong-tron-than-sau': return <DrawCircleGame {...props} />;
    case 'vn-41-phan-xa-1-not-nhac': return <ReactionGame {...props} />;
    case 'vn-42-thu-thach-10-giay': return <BlindTenSecGame {...props} />;
    case 'vn-43-cham-kim-thu-thach': return <PinWheelGame {...props} />;
    case 'vn-44-thu-thach-toc-do-bam': return <CpsGame {...props} />;
    case 'vn-45-thu-thach-nho-rau': return <PestSwatGame {...props} />;
    case 'vn-46-tim-bieu-tuong-khac-biet': return <OddOneOutGame {...props} />;
    case 'vn-47-bang-so-1-25': return <SchulteGame {...props} />;
    case 'vn-48-vit-bay-vuot-chuong-ngai': return <Flappy3DStage {...props} />;
    case 'vn-49-san-muoi-dem-khuya': return <FlashlightMosquitoGame {...props} />;
    case 'vn-50-ga-het-vuot-chuong-ngai': return <Flappy3DStage {...props} micMode />;
    case 'vn-51-vit-dua-toc-do': return <DuckHighway3DStage {...props} />;
    case 'vn-52-ghe-xoay-vuot-chuong-ngai':
      return <SideRunner3DStage {...props} heroKind="chair" obstacleKind="pothole" bgHex={0xeef2ff} groundHex={0x6366f1} doubleJump unit="điểm" />;
    case 'vn-53-pong-dau-bong-ban': return <PongGame {...props} />;
    case 'vn-54-dai-chien-gian-bay':
      return <TapField3DStage {...props} variant="roach" durationSec={30} unit="con" />;
    case 'vn-55-ran-san-tra-sua': return <BobaSnake3DStage {...props} />;
    case 'vn-56-ech-qua-duong-pho': return <Frogger3DStage {...props} />;
    case 'vn-57-khung-long-mat-wifi':
      return <SideRunner3DStage {...props} heroKind="dino" obstacleKind="cactus" bgHex={0xf8fafc} groundHex={0x64748b} unit="điểm" />;
    case 'vn-58-vat-sua-sieu-toc':
      return <Clicker3DStage {...props} variant="milk" durationSec={20} unit="ml" btnLabel="VẮT TRÁI (A)" altLabel="VẮT PHẢI (D)" />;
    case 'vn-59-chup-anh-dung-khoanh-khac': return <GroupPhoto3DStage {...props} />;
    case 'vn-60-ne-mua-sai-gon': return <CatchDodge3DStage {...props} variant="rain" unit="giây" />;
    case 'vn-61-hung-li-xi-don-tet': return <CatchDodge3DStage {...props} variant="lixi" unit="điểm" />;
    case 'vn-62-phan-xa-den-giao-thong': return <ReactionGame {...props} traffic />;
    case 'vn-63-lang-lach-qua-hem':
      return <SideRunner3DStage {...props} heroKind="scooter" obstacleKind="barrier" bgHex={0xfff7ed} groundHex={0x78716c} unit="m" />;
    case 'vn-64-meo-trom-ca-tau-thoat':
      return <SideRunner3DStage {...props} heroKind="cat" obstacleKind="broom" bgHex={0xfefce8} groundHex={0xca8a04} unit="m" />;
    case 'vn-65-cho-vang-vuot-rao':
      return <SideRunner3DStage {...props} heroKind="dog" obstacleKind="fence" bgHex={0xecfdf5} groundHex={0x15803d} unit="rào" />;
    case 'vn-66-dap-xe-kip-gio-hoc':
      return <SideRunner3DStage {...props} heroKind="bike" obstacleKind="puddle" bgHex={0xeff6ff} groundHex={0x475569} unit="m" />;
    case 'vn-67-san-ruoi-quan-bun':
      return <TapField3DStage {...props} variant="fly" durationSec={25} unit="con" />;
    case 'vn-68-chon-so-lon-hon': return <HigherNumberGame {...props} />;
    default: return <ReactionGame {...props} />;
  }
};
