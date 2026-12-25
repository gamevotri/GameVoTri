import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';

interface PackProps extends MiniGameProps {
  num: number;
}

const COLORS = [
  {label: 'Đỏ', hex: '#e04626'},
  {label: 'Xanh lá', hex: '#2d6a54'},
  {label: 'Vàng', hex: '#d99b26'},
  {label: 'Xanh dương', hex: '#2e6fa8'},
];

const ARROWS = ['↑', '↓', '←', '→'];
const SHAPES: Array<'circle' | 'square' | 'triangle' | 'diamond'> = ['circle', 'square', 'triangle', 'diamond'];

function makeBlueSet() {
  const count = 1 + Math.floor(Math.random() * 3);
  const s = new Set<number>();
  while (s.size < count) s.add(Math.floor(Math.random() * 9));
  return [...s];
}

function makeUniqueSet(count: number, max = 16) {
  const s = new Set<number>();
  while (s.size < count) s.add(Math.floor(Math.random() * max));
  return [...s];
}

function makeInstantMatchRound() {
  const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  const color = COLORS[Math.floor(Math.random() * COLORS.length)].hex;
  const opts = [{shape, color, ok: true}];
  while (opts.length < 4) {
    const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    const c = COLORS[Math.floor(Math.random() * COLORS.length)].hex;
    if (!opts.some((o) => o.shape === s && o.color === c)) {
      opts.push({shape: s, color: c, ok: false});
    }
  }
  return {target: {shape, color}, opts: opts.sort(() => Math.random() - 0.5)};
}

function ShapeSvg({shape, color, size = 44}: {shape: 'circle' | 'square' | 'triangle' | 'diamond'; color: string; size?: number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 60 60">
      {shape === 'circle' && <circle cx="30" cy="30" r="22" fill={color} stroke="#1a1917" strokeWidth="3" />}
      {shape === 'square' && <rect x="10" y="10" width="40" height="40" rx="6" fill={color} stroke="#1a1917" strokeWidth="3" />}
      {shape === 'triangle' && <polygon points="30,8 54,50 6,50" fill={color} stroke="#1a1917" strokeWidth="3" strokeLinejoin="round" />}
      {shape === 'diamond' && <polygon points="30,6 54,30 30,54 6,30" fill={color} stroke="#1a1917" strokeWidth="3" strokeLinejoin="round" />}
    </svg>
  );
}

export function Reflex2Pack({num, muted, onScore, onPlayStart}: PackProps) {
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'ready' | 'playing' | 'over'>('ready');
  const [timeLeft, setTimeLeft] = useState(25);
  const [msg, setMsg] = useState('');

  // Shared signal state (101, 120)
  const [signal, setSignal] = useState<'wait' | 'go'>('wait');

  // 102: Tap the Beat shrinking ring
  const [beatRing, setBeatRing] = useState({x: 50, y: 50, r: 90});

  // 103: Color Signal
  const [sigTarget, setSigTarget] = useState(0);
  const [sigNow, setSigNow] = useState(1);

  // 104: Blink Blink (simultaneous 4x4 grid flash)
  const [blinkTargets, setBlinkTargets] = useState<number[]>([]);
  const [blinkPicked, setBlinkPicked] = useState<number[]>([]);
  const [blinkShowing, setBlinkShowing] = useState(false);

  // 106: Don't Touch Blue
  const [blueSet, setBlueSet] = useState<number[]>(() => makeBlueSet());

  // 107 / 115: Red Light / Stop & Go
  const [redLight, setRedLight] = useState(false);
  const [holding, setHolding] = useState(false);
  const [distance, setDistance] = useState(0);

  // 108: Tiny Reflex | 117: Tiny Target
  const [tinyPos, setTinyPos] = useState({x: 50, y: 50});
  const [tinyR, setTinyR] = useState(44);

  // 109: Follow Me (sequential Simon)
  const [flashSeq, setFlashSeq] = useState<number[]>([]);
  const [userSeq, setUserSeq] = useState<number[]>([]);
  const [litIdx, setLitIdx] = useState<number | null>(null);

  // 110: Instant Match
  const [matchRound, setMatchRound] = useState(() => makeInstantMatchRound());

  // 111: Flash Count
  const [flashCountAns, setFlashCountAns] = useState(3);
  const [flashingBusy, setFlashingBusy] = useState(false);

  // 112: Tap or Skip
  const [cardKind, setCardKind] = useState<'tap' | 'skip'>('tap');

  // 113: Fast Switch | 119: Quick Sequence
  const [singleArrow, setSingleArrow] = useState('↑');
  const [arrowSeq, setArrowSeq] = useState<string[]>(['↑', '→', '↓', '←']);

  // 114: Catch the Dot (smooth continuous gliding!)
  const dotPosRef = useRef({x: 240, y: 120, vx: 2.8, vy: 2.2});
  const [dotRender, setDotRender] = useState({x: 50, y: 50});

  // 116: Which One First
  const [pairWinner, setPairWinner] = useState<'left' | 'right'>('left');
  const [pairLit, setPairLit] = useState<'none' | 'left' | 'right'>('none');

  // 118: Double Tap
  const [dtPos, setDtPos] = useState({x: 50, y: 50});
  const [dtStage, setDtStage] = useState(0);
  const lastTapRef = useRef(0);

  const waitRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const tStartRef = useRef(0);
  const startedRef = useRef(false);
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const [memBusy, setMemBusy] = useState(false);

  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;

  const defer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    window.clearTimeout(waitRef.current);
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const markStart = useCallback(() => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }
  }, []);

  const bump = useCallback((d = 1, lower = false) => {
    playSound('pop', mutedRef.current);
    setScore((s) => {
      const next = lower ? d : s + d;
      onScoreRef.current(next, lower ? 'lower' : 'higher');
      return next;
    });
  }, []);

  const fail = useCallback(
    (text: string) => {
      setStatus('over');
      setHolding(false);
      setMemBusy(false);
      setMsg(text);
      clearTimers();
      playSound('error', mutedRef.current);
    },
    [clearTimers],
  );

  const scheduleGo = useCallback(() => {
    setSignal('wait');
    window.clearTimeout(waitRef.current);
    waitRef.current = window.setTimeout(() => {
      setSignal('go');
      tStartRef.current = performance.now();
    }, 1000 + Math.random() * 1800);
  }, []);

  const playMemoryFlash = useCallback(
    (seq: number[]) => {
      clearTimers();
      setMemBusy(true);
      setLitIdx(null);
      seq.forEach((cell, i) => {
        defer(() => setLitIdx(cell), i * 520 + 120);
        defer(() => setLitIdx(null), i * 520 + 440);
      });
      defer(() => setMemBusy(false), seq.length * 520 + 180);
    },
    [clearTimers, defer],
  );

  const runFlashCount = useCallback(
    (count: number) => {
      clearTimers();
      setFlashingBusy(true);
      setLitIdx(null);
      for (let i = 0; i < count; i++) {
        defer(() => setLitIdx(0), i * 440 + 120);
        defer(() => setLitIdx(null), i * 440 + 300);
      }
      defer(() => setFlashingBusy(false), count * 440 + 180);
    },
    [clearTimers, defer],
  );

  const startBlinkRound = useCallback((count: number) => {
    const targs = makeUniqueSet(Math.min(7, count), 16);
    setBlinkTargets(targs);
    setBlinkPicked([]);
    setBlinkShowing(true);
    window.clearTimeout(waitRef.current);
    waitRef.current = window.setTimeout(() => setBlinkShowing(false), 1050);
  }, []);

  const startPairRound = useCallback(
    (gapMs = 240) => {
      const first = Math.random() < 0.5 ? 'left' : 'right';
      setPairWinner(first);
      setPairLit(first);
      defer(() => setPairLit(first === 'left' ? 'right' : 'left'), gapMs);
      defer(() => setPairLit('none'), gapMs + 320);
    },
    [defer],
  );

  const start = useCallback(() => {
    clearTimers();
    markStart();
    setScore(0);
    setMsg('');
    setStatus('playing');
    setHolding(false);
    setMemBusy(false);
    setDistance(0);
    setTimeLeft(num === 105 ? 10 : num === 108 || num === 118 ? 25 : 30);
    setBlueSet(makeBlueSet());
    setCardKind(Math.random() < 0.5 ? 'tap' : 'skip');
    setSingleArrow(ARROWS[Math.floor(Math.random() * 4)]);
    setArrowSeq(Array.from({length: 4}, () => ARROWS[Math.floor(Math.random() * 4)]));
    setMatchRound(makeInstantMatchRound());
    setTinyPos({x: 16 + Math.random() * 68, y: 16 + Math.random() * 68});
    setTinyR(46);
    setBeatRing({x: 22 + Math.random() * 56, y: 24 + Math.random() * 52, r: 92});
    setDtPos({x: 20 + Math.random() * 60, y: 22 + Math.random() * 56});
    setDtStage(0);

    if (num === 101 || num === 120) {
      scheduleGo();
    } else if (num === 104) {
      startBlinkRound(2);
    } else if (num === 109) {
      const seq = [Math.floor(Math.random() * 9), Math.floor(Math.random() * 9)];
      setFlashSeq(seq);
      setUserSeq([]);
      playMemoryFlash(seq);
    } else if (num === 111) {
      const count = 2 + Math.floor(Math.random() * 5);
      setFlashCountAns(count);
      runFlashCount(count);
    } else if (num === 116) {
      startPairRound(240);
    }
  }, [clearTimers, markStart, num, playMemoryFlash, runFlashCount, scheduleGo, startBlinkRound, startPairRound]);

  // Countdown for timed modes
  useEffect(() => {
    if (status !== 'playing') return;
    if ([101, 104, 107, 109, 111, 115, 116, 117, 120].includes(num)) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setStatus('over');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [num, status]);

  // 102 shrinking beat ring loop
  useEffect(() => {
    if (status !== 'playing' || num !== 102) return;
    const t = window.setInterval(() => {
      setBeatRing((prev) => {
        if (prev.r <= 14) {
          return {x: 18 + Math.random() * 64, y: 20 + Math.random() * 60, r: 92};
        }
        return {...prev, r: prev.r - 2.6};
      });
    }, 30);
    return () => window.clearInterval(t);
  }, [num, status]);

  // 103 color signal cycler
  useEffect(() => {
    if (status !== 'playing' || num !== 103) return;
    const t = window.setInterval(() => {
      setSigNow(Math.random() < 0.36 ? sigTarget : Math.floor(Math.random() * 4));
    }, 680);
    return () => window.clearInterval(t);
  }, [num, sigTarget, status]);

  // 107 / 115 Red light / green light timer
  useEffect(() => {
    if (status !== 'playing' || (num !== 107 && num !== 115)) return;
    const t = window.setInterval(() => {
      setRedLight((r) => !r);
    }, 1500 + Math.floor(Math.random() * 400));
    return () => window.clearInterval(t);
  }, [num, status]);

  // 115 Stop & Go continuous run while holding!
  useEffect(() => {
    if (status !== 'playing' || num !== 115) return;
    if (!holding) return;
    if (redLight) {
      fail('Vượt đèn đỏ mất rồi!');
      return;
    }
    const t = window.setInterval(() => {
      setDistance((d) => {
        const next = d + 1;
        setScore(next);
        onScoreRef.current(next, 'higher');
        return next;
      });
    }, 120);
    return () => window.clearInterval(t);
  }, [fail, holding, num, redLight, status]);

  // 114 Catch the Dot smooth gliding motion
  useEffect(() => {
    if (status !== 'playing' || num !== 114) return;
    let raf = 0;
    const loop = () => {
      const p = dotPosRef.current;
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 28 || p.x > 452) p.vx *= -1;
      if (p.y < 28 || p.y > 232) p.vy *= -1;
      setDotRender({x: (p.x / 480) * 100, y: (p.y / 260) * 100});
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [num, status]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const header = (
    <div className="w-full flex items-center justify-between text-sm text-ink-muted tabular-nums mb-4">
      <div className="flex items-center gap-3">
        <span>
          {num === 115 ? 'Quãng đường' : num === 104 || num === 109 ? 'Cấp' : 'Điểm'}{' '}
          <strong className="text-ink font-mono">
            {score}
            {num === 115 ? 'm' : ''}
          </strong>
        </span>
        {![101, 104, 107, 109, 111, 115, 116, 117, 120].includes(num) && status === 'playing' && (
          <>
            <span aria-hidden="true">·</span>
            <span>{timeLeft}s</span>
          </>
        )}
      </div>
      <button
        type="button"
        onClick={start}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Chơi lại
      </button>
    </div>
  );

  if (status !== 'playing') {
    return (
      <div className="w-full h-[290px] rounded-2xl border border-hairline bg-surface flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="font-display text-2xl font-bold text-ink">
          {status === 'over'
            ? num === 101 || num === 120
              ? `${score} ms`
              : num === 105
                ? `${score} lần (${(score / 10).toFixed(1)}/giây)`
                : num === 115
                  ? `Đi được ${distance}m`
                  : `Kết quả: ${score}`
            : 'Sẵn sàng thử phản xạ?'}
        </p>
        {msg && <p className="text-sm text-ink-muted">{msg}</p>}
        <button
          type="button"
          onClick={start}
          className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
        >
          {status === 'over' ? 'Chơi lại' : 'Bắt đầu'}
        </button>
      </div>
    );
  }

  // 101: Quick Draw (YELLOW signal!) | 120: Wait for It (GREEN signal!)
  if (num === 101 || num === 120) {
    const isYellowMode = num === 101;
    const goBg = isYellowMode ? 'bg-[#ffd25a] text-ink' : 'bg-sage text-white';
    const waitBg = isYellowMode ? 'bg-[#2c3a4b] text-white' : 'bg-accent text-white';
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <button
          type="button"
          onClick={() => {
            if (signal === 'go') {
              const ms = Math.round(performance.now() - tStartRef.current);
              bump(ms, true);
              setMsg(`${ms} ms`);
              scheduleGo();
            } else {
              fail('Nhấn sớm quá!');
            }
          }}
          className={`w-full h-[260px] rounded-2xl border-2 border-ink/20 font-display text-2xl font-bold cursor-pointer transition-colors ${
            signal === 'go' ? goBg : waitBg
          }`}
        >
          {signal === 'go' ? 'CHẠM NGAY!' : isYellowMode ? 'Chờ tín hiệu vàng...' : 'Chờ đèn xanh...'}
          {msg && <span className="block text-sm font-mono mt-2 opacity-85">Trước đó: {msg}</span>}
        </button>
      </div>
    );
  }

  // 102: Tap the Beat (shrinking rhythm circle!)
  if (num === 102) {
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <div className="relative w-full h-[260px] rounded-2xl border border-hairline bg-[#221d2b] overflow-hidden">
          <button
            type="button"
            onPointerDown={() => {
              const diff = Math.abs(beatRing.r - 44);
              if (diff < 12) bump(2);
              else if (diff < 26) bump(1);
              else playSound('error', muted);
              setBeatRing({x: 18 + Math.random() * 64, y: 20 + Math.random() * 60, r: 92});
            }}
            style={{left: `${beatRing.x}%`, top: `${beatRing.y}%`, width: beatRing.r, height: beatRing.r}}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[#ffd25a] bg-[#ffd25a]/20 cursor-pointer flex items-center justify-center"
          >
            <span className="w-11 h-11 rounded-full border-2 border-white/80 block shrink-0" />
          </button>
        </div>
        <p className="text-xs text-ink-muted mt-2">Chạm đúng lúc vòng vàng co khít vòng tròn trắng giữa tâm.</p>
      </div>
    );
  }

  // 103: Color Signal
  if (num === 103) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="flex items-center gap-2 text-xs text-ink-muted">
          Chỉ chạm khi đèn hiện màu:
          <strong style={{color: COLORS[sigTarget].hex}}>{COLORS[sigTarget].label}</strong>
        </div>
        <button
          type="button"
          onClick={() => {
            if (sigNow === sigTarget) {
              bump(1);
              setSigTarget((sigTarget + 1 + Math.floor(Math.random() * 3)) % 4);
            } else {
              playSound('error', muted);
            }
          }}
          style={{backgroundColor: COLORS[sigNow].hex}}
          className="w-40 h-40 rounded-full border-4 border-ink cursor-pointer active:scale-95 transition-colors"
        />
      </div>
    );
  }

  // 104: Blink Blink (simultaneous 4x4 flash memory!)
  if (num === 104) {
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">
          {blinkShowing ? 'Ghi nhớ các ô đang sáng...' : `Chạm lại đủ ${blinkTargets.length} ô vừa nhấp nháy!`}
        </p>
        <div className="grid grid-cols-4 gap-2 w-full max-w-[290px]">
          {Array.from({length: 16}, (_, idx) => {
            const lit = blinkShowing && blinkTargets.includes(idx);
            const picked = blinkPicked.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                disabled={blinkShowing || picked || memBusy}
                onClick={() => {
                  if (memBusy || blinkShowing) return;
                  if (blinkTargets.includes(idx)) {
                    const next = [...blinkPicked, idx];
                    setBlinkPicked(next);
                    playSound('pop', muted);
                    if (next.length === blinkTargets.length) {
                      setMemBusy(true);
                      bump(1);
                      defer(() => {
                        setMemBusy(false);
                        startBlinkRound(2 + Math.floor((score + 1) / 2));
                      }, 420);
                    }
                  } else {
                    fail('Nhầm ô mất rồi!');
                  }
                }}
                className={`h-14 rounded-xl border-2 cursor-pointer transition-colors ${
                  lit
                    ? 'bg-[#ffd25a] border-ink'
                    : picked
                      ? 'bg-sage border-ink'
                      : 'bg-surface border-hairline'
                }`}
              />
            );
          })}
        </div>
      </div>
    );
  }

  // 105: Fast Fingers
  if (num === 105) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <button
          type="button"
          onPointerDown={() => bump(1)}
          className="w-48 h-48 rounded-full bg-accent border-4 border-ink text-white font-display text-2xl font-bold cursor-pointer active:scale-92 transition-transform"
        >
          BẤM LIÊN TỤC!
        </button>
      </div>
    );
  }

  // 106: Don't Touch Blue
  if (num === 106) {
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <div className="grid grid-cols-3 gap-2.5 w-full max-w-[290px]">
          {Array.from({length: 9}, (_, idx) => {
            const isBlue = blueSet.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (isBlue) {
                    fail('Đụng trúng ô xanh dương!');
                  } else {
                    bump(1);
                    setBlueSet(makeBlueSet());
                  }
                }}
                style={{backgroundColor: isBlue ? '#2e6fa8' : COLORS[idx % 3].hex}}
                className="h-22 rounded-2xl border-2 border-ink/20 cursor-pointer active:scale-95"
              />
            );
          })}
        </div>
        <p className="text-xs text-ink-muted">Chạm mọi ô khác — tuyệt đối tránh màu xanh dương.</p>
      </div>
    );
  }

  // 107: Red Light (tap rapidly on green, freeze on red!)
  if (num === 107) {
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <button
          type="button"
          onPointerDown={() => {
            if (redLight) fail('Chạm lúc đèn đỏ mất rồi!');
            else bump(1);
          }}
          className={`w-full h-[250px] rounded-2xl border-2 border-ink font-display text-2xl font-bold text-white cursor-pointer transition-colors ${
            redLight ? 'bg-accent' : 'bg-sage'
          }`}
        >
          {redLight ? 'ĐÈN ĐỎ — DỪNG NGAY!' : 'XANH LÁ — CHẠM NHANH!'}
        </button>
      </div>
    );
  }

  // 115: Stop & Go (HOLD button to run forward on green, RELEASE on red!)
  if (num === 115) {
    const pct = (distance % 100);
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className={`w-full py-4 rounded-xl border-2 border-ink text-center font-display font-bold text-white ${redLight ? 'bg-accent' : 'bg-sage'}`}>
          {redLight ? 'ĐÈN ĐỎ — NHẢ TAY NGAY!' : 'ĐÈN XANH — GIỮ ĐỂ CHẠY'}
        </div>
        <div className="relative w-full h-10 rounded-full bg-surface-muted border border-hairline overflow-hidden">
          <div style={{width: `${pct}%`}} className="h-full bg-sage transition-all duration-100" />
        </div>
        <button
          type="button"
          onPointerDown={() => setHolding(true)}
          onPointerUp={() => setHolding(false)}
          onPointerLeave={() => setHolding(false)}
          onPointerCancel={() => setHolding(false)}
          className={`w-full max-w-[260px] py-4 rounded-2xl border-3 border-ink font-display text-lg font-bold cursor-pointer select-none ${
            holding ? 'bg-ink text-white scale-95' : 'bg-[#ffd25a] text-ink'
          }`}
        >
          {holding ? 'Đang chạy...' : 'Nhấn giữ để chạy'}
        </button>
      </div>
    );
  }

  // 108: Tiny Reflex | 117: Tiny Target (shrinking target!)
  if (num === 108 || num === 117) {
    const size = num === 108 ? 28 : tinyR;
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <div
          className="relative w-full h-[260px] rounded-2xl border border-hairline bg-[#f2ede4] overflow-hidden"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget && num === 117) {
              fail(`Bắn trượt ở kích thước ${tinyR}px!`);
            }
          }}
        >
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              bump(1);
              setTinyPos({x: 12 + Math.random() * 76, y: 14 + Math.random() * 72});
              if (num === 117) setTinyR((r) => Math.max(16, r - 2));
            }}
            style={{left: `${tinyPos.x}%`, top: `${tinyPos.y}%`, width: size, height: size}}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent border-2 border-white shadow cursor-pointer flex items-center justify-center"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-white block" />
          </button>
        </div>
        <p className="text-xs text-ink-muted mt-2">
          {num === 117 ? `Bia thu nhỏ dần (${tinyR}px) — trượt là kết thúc!` : 'Chạm nhanh vào chấm mục tiêu bé xíu xuất hiện bất ngờ.'}
        </p>
      </div>
    );
  }

  // 109: Follow Me (Simon sequential!)
  if (num === 109) {
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <p className="text-xs text-ink-muted mb-3">
          {memBusy ? 'Hãy quan sát thứ tự ô sáng...' : `Bấm lại chuỗi ${flashSeq.length} bước (${userSeq.length}/${flashSeq.length}).`}
        </p>
        <div className="grid grid-cols-3 gap-2.5 w-full max-w-[290px]">
          {Array.from({length: 9}, (_, idx) => (
            <button
              key={idx}
              type="button"
              disabled={memBusy}
              onClick={() => {
                if (memBusy) return;
                const expected = flashSeq[userSeq.length];
                if (idx === expected) {
                  playSound('pop', muted);
                  const nextUser = [...userSeq, idx];
                  if (nextUser.length === flashSeq.length) {
                    setMemBusy(true);
                    bump(1);
                    const nextSeq = [...flashSeq, Math.floor(Math.random() * 9)];
                    setFlashSeq(nextSeq);
                    setUserSeq([]);
                    defer(() => playMemoryFlash(nextSeq), 420);
                  } else {
                    setUserSeq(nextUser);
                  }
                } else {
                  fail('Sai thứ tự rồi!');
                }
              }}
              className={`h-22 rounded-xl border-2 cursor-pointer transition-colors disabled:cursor-default ${
                litIdx === idx ? 'bg-accent border-ink' : 'bg-surface border-hairline'
              }`}
            />
          ))}
        </div>
      </div>
    );
  }

  // 110: Instant Match
  if (num === 110) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="p-4 rounded-2xl border-2 border-ink bg-surface flex flex-col items-center gap-1">
          <span className="text-[11px] text-ink-muted">MẪU</span>
          <ShapeSvg shape={matchRound.target.shape} color={matchRound.target.color} size={56} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-[360px]">
          {matchRound.opts.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (opt.ok) {
                  bump(1);
                  setMatchRound(makeInstantMatchRound());
                } else {
                  playSound('error', muted);
                }
              }}
              className="h-20 rounded-xl border-2 border-hairline bg-surface hover:border-accent flex items-center justify-center cursor-pointer"
            >
              <ShapeSvg shape={opt.shape} color={opt.color} size={44} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 111: Flash Count
  if (num === 111) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className={`w-32 h-32 rounded-2xl border-3 border-ink transition-colors ${litIdx === 0 ? 'bg-accent' : 'bg-surface'}`} />
        <div className="flex items-center gap-2">
          {[2, 3, 4, 5, 6].map((v) => (
            <button
              key={v}
              type="button"
              disabled={flashingBusy}
              onClick={() => {
                if (v === flashCountAns) bump(1);
                else playSound('error', muted);
                const c = 2 + Math.floor(Math.random() * 5);
                setFlashCountAns(c);
                runFlashCount(c);
              }}
              className="w-12 h-12 rounded-xl border-2 border-hairline bg-surface hover:border-accent disabled:opacity-50 font-mono font-bold cursor-pointer"
            >
              {v}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={flashingBusy}
          onClick={() => runFlashCount(flashCountAns)}
          className="text-xs text-ink-muted underline cursor-pointer disabled:opacity-40"
        >
          Nháy lại
        </button>
      </div>
    );
  }

  // 112: Tap or Skip
  if (num === 112) {
    const nextCard = () => setCardKind(Math.random() < 0.5 ? 'tap' : 'skip');
    return (
      <div className="w-full flex flex-col items-center gap-5">
        {header}
        <div className={`w-32 h-32 border-3 border-ink flex items-center justify-center ${cardKind === 'tap' ? 'rounded-full bg-sage' : 'rounded-xl bg-accent'}`} />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (cardKind === 'tap') bump(1);
              else playSound('error', muted);
              nextCard();
            }}
            className="px-6 py-2.5 rounded-xl bg-sage text-white font-semibold cursor-pointer"
          >
            Chạm
          </button>
          <button
            type="button"
            onClick={() => {
              if (cardKind === 'skip') bump(1);
              else playSound('error', muted);
              nextCard();
            }}
            className="px-6 py-2.5 rounded-xl bg-ink text-white font-semibold cursor-pointer"
          >
            Bỏ qua
          </button>
        </div>
      </div>
    );
  }

  // 113: Fast Switch (single crisp arrow signal!)
  if (num === 113) {
    return (
      <div className="w-full flex flex-col items-center gap-5">
        {header}
        <div className="w-28 h-28 rounded-2xl border-3 border-ink bg-[#ffd25a] flex items-center justify-center text-5xl font-bold text-ink">
          {singleArrow}
        </div>
        <div className="flex items-center gap-2">
          {ARROWS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => {
                if (a === singleArrow) {
                  bump(1);
                  setSingleArrow(ARROWS[Math.floor(Math.random() * 4)]);
                } else {
                  playSound('error', muted);
                }
              }}
              className="w-14 h-14 rounded-xl border-2 border-hairline bg-surface hover:border-accent text-2xl font-bold cursor-pointer"
            >
              {a}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 114: Catch the Dot (smooth gliding dot!)
  if (num === 114) {
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <div className="relative w-full h-[260px] rounded-2xl border border-hairline bg-[#f2ede4] overflow-hidden">
          <button
            type="button"
            onPointerDown={() => {
              bump(1);
              const p = dotPosRef.current;
              const spd = Math.min(6.2, Math.hypot(p.vx, p.vy) + 0.25);
              const ang = Math.random() * Math.PI * 2;
              p.vx = Math.cos(ang) * spd;
              p.vy = Math.sin(ang) * spd;
            }}
            style={{left: `${dotRender.x}%`, top: `${dotRender.y}%`}}
            className="absolute w-12 h-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent border-2 border-ink cursor-pointer"
          />
        </div>
      </div>
    );
  }

  // 116: Which One First
  if (num === 116) {
    const pick = (side: 'left' | 'right') => {
      if (side === pairWinner) {
        bump(1);
        startPairRound(Math.max(70, 240 - score * 12));
      } else {
        playSound('error', muted);
        startPairRound(220);
      }
    };
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-xs text-ink-muted">Bên nào sáng lên trước?</p>
        <div className="grid grid-cols-2 gap-4 w-full max-w-[340px]">
          <button type="button" onClick={() => pick('left')} className={`h-32 rounded-2xl border-3 border-ink cursor-pointer ${pairLit === 'left' ? 'bg-accent' : 'bg-surface'}`} />
          <button type="button" onClick={() => pick('right')} className={`h-32 rounded-2xl border-3 border-ink cursor-pointer ${pairLit === 'right' ? 'bg-sage' : 'bg-surface'}`} />
        </div>
      </div>
    );
  }

  // 118: Double Tap (double-tap popping badge quickly!)
  if (num === 118) {
    return (
      <div className="w-full flex flex-col items-center">
        {header}
        <div className="relative w-full h-[260px] rounded-2xl border border-hairline bg-[#f1ebe2] overflow-hidden">
          <button
            type="button"
            onPointerDown={() => {
              const now = performance.now();
              if (dtStage === 1 && now - lastTapRef.current < 550) {
                bump(1);
                setDtStage(0);
                setDtPos({x: 18 + Math.random() * 64, y: 20 + Math.random() * 60});
              } else {
                setDtStage(1);
                lastTapRef.current = now;
                playSound('click', muted);
                defer(() => {
                  if (performance.now() - lastTapRef.current >= 520) {
                    setDtStage(0);
                  }
                }, 560);
              }
            }}
            style={{left: `${dtPos.x}%`, top: `${dtPos.y}%`}}
            className={`absolute w-20 h-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-3 border-ink font-display text-sm font-bold cursor-pointer transition-transform active:scale-90 ${
              dtStage === 1 ? 'bg-[#ffd25a] text-ink' : 'bg-accent text-white'
            }`}
          >
            {dtStage === 1 ? 'TAP 2!' : '×2'}
          </button>
        </div>
      </div>
    );
  }

  // 119: Quick Sequence (4-arrow combo!)
  return (
    <div className="w-full flex flex-col items-center gap-5">
      {header}
      <div className="flex items-center gap-2.5">
        {arrowSeq.map((a, i) => (
          <span
            key={i}
            className={`w-14 h-14 rounded-xl border-2 flex items-center justify-center text-2xl font-bold ${
              i === 0 ? 'bg-[#ffd966] border-ink text-ink' : 'bg-surface border-hairline text-ink-muted'
            }`}
          >
            {a}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2">
        {ARROWS.map((a) => (
          <button
            key={a}
            type="button"
            onClick={() => {
              if (a === arrowSeq[0]) {
                bump(1);
                setArrowSeq([...arrowSeq.slice(1), ARROWS[Math.floor(Math.random() * 4)]]);
              } else {
                playSound('error', muted);
              }
            }}
            className="w-14 h-14 rounded-xl border-2 border-hairline bg-surface hover:border-accent text-2xl font-bold cursor-pointer"
          >
            {a}
          </button>
        ))}
      </div>
    </div>
  );
}
