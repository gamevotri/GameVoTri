import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';

interface PackProps extends MiniGameProps {
  num: number;
}

const COLORS = [
  {name: 'Đỏ', hex: '#e04626'},
  {name: 'Xanh lá', hex: '#2d6a54'},
  {name: 'Vàng', hex: '#d99b26'},
  {name: 'Xanh biển', hex: '#2e6fa8'},
  {name: 'Tím', hex: '#7c55a8'},
  {name: 'Cam', hex: '#e67830'},
];

interface Spark {
  id: number;
  x: number;
  y: number;
  life: number; // 0..1
  maxLife: number;
  r: number;
  gold?: boolean;
  vx?: number;
  vy?: number;
}

interface LaserLine {
  id: number;
  horiz: boolean;
  pos: number; // 0..100
  v: number;
  warn: number; // >0 = blinking warning
  gapCenter: number; // 18..82 (%) safe opening center
  gapSize: number; // width/height of safe passage (%)
}

function makeDistinctSet(total: number, count: number): number[] {
  const pool = Array.from({length: total}, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function ReactionPack({num, muted, onScore, onPlayStart}: PackProps) {
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'ready' | 'playing' | 'over'>('ready');
  const [timeLeft, setTimeLeft] = useState(30);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [msg, setMsg] = useState('');

  // Color Tap (1) & Color Rush (16)
  const [colorGrid, setColorGrid] = useState(() => [...COLORS].slice(0, 4));
  const [targetColorIdx, setTargetColorIdx] = useState(0);
  const [roundBar, setRoundBar] = useState(100);

  // Arena motion (2, 4, 7, 9, 10, 11, 12, 14, 15)
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [lasers, setLasers] = useState<LaserLine[]>([]);
  const [blocks, setBlocks] = useState<Array<{id: number; x: number; y: number; size: number}>>([]);
  const [zone, setZone] = useState({start: 38, width: 22});
  const [barPos, setBarPos] = useState(0);
  const [clockAngle, setClockAngle] = useState(0);
  const [clockTarget, setClockTarget] = useState(90);
  const [ringScale, setRingScale] = useState(1.65);
  const [playerPos, setPlayerPos] = useState({x: 50, y: 50});
  const [safePos, setSafePos] = useState({x: 50, y: 50});
  const [ballX, setBallX] = useState(50);
  const [markerX, setMarkerX] = useState(78);

  // Grids (6, 8, 13, 18, 20)
  const [oddIdx, setOddIdx] = useState(0);
  const [oddVariant, setOddVariant] = useState(0);
  const [circleColors, setCircleColors] = useState<number[]>([]);
  const [numGrid, setNumGrid] = useState<number[]>([]);
  const [nextNum, setNextNum] = useState(1);
  const [flashIdx, setFlashIdx] = useState<number | null>(null);
  const [dangerSet, setDangerSet] = useState<number[]>([]);
  const [safeCleared, setSafeCleared] = useState<number[]>([]);

  // Reaction (17)
  const [reactionWait, setReactionWait] = useState<'wait' | 'go'>('wait');

  const startedRef = useRef(false);
  const reactStartRef = useRef(0);
  const runStartRef = useRef(0);
  const waitTimerRef = useRef(0);
  const flashTimerRef = useRef(0);
  const rafRef = useRef(0);
  const scoreRef = useRef(0);
  const dirRef = useRef(1);
  const playerRef = useRef({x: 50, y: 50});
  const safeRef = useRef({x: 50, y: 50});
  const markerRef = useRef(78);
  const sparkIdRef = useRef(1);
  const safeSecRef = useRef(0);
  const spawnAccRef = useRef(0);
  const keysDownRef = useRef<Set<string>>(new Set());
  const statusRef = useRef(status);
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);

  scoreRef.current = score;
  playerRef.current = playerPos;
  safeRef.current = safePos;
  markerRef.current = markerX;
  statusRef.current = status;
  mutedRef.current = muted;
  onScoreRef.current = onScore;

  const isSurvival = [2, 3, 5, 7, 9, 11, 13, 14, 15, 17, 19, 20].includes(num);

  const seedRedAlert = useCallback(() => {
    const arr = Array.from({length: 9}, () => 1 + Math.floor(Math.random() * 4));
    const reds = makeDistinctSet(9, 2 + Math.floor(Math.random() * 3));
    reds.forEach((i) => {
      arr[i] = 0;
    });
    setCircleColors(arr);
  }, []);

  const seedColorRound = useCallback(() => {
    const size = num === 1 ? 9 : 4;
    const pool: typeof COLORS = [];
    for (let i = 0; i < size; i++) {
      pool.push(COLORS[i % COLORS.length]);
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setColorGrid(pool);
    setTargetColorIdx(Math.floor(Math.random() * size));
    setRoundBar(100);
  }, [num]);

  const seedDangerWave = useCallback(() => {
    const count = Math.min(7, 4 + Math.floor(scoreRef.current / 12));
    setDangerSet(makeDistinctSet(16, count));
    setSafeCleared([]);
  }, []);

  const startPlay = useCallback(() => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    window.clearTimeout(waitTimerRef.current);
    window.clearTimeout(flashTimerRef.current);
    setScore(0);
    scoreRef.current = 0;
    setMsg('');
    setElapsedMs(0);
    setTimeLeft(num === 10 ? 25 : 30);
    statusRef.current = 'playing';
    setStatus('playing');
    dirRef.current = 1;
    safeSecRef.current = 0;
    spawnAccRef.current = 0;
    runStartRef.current = performance.now();

    setPlayerPos({x: 50, y: num === 2 ? 84 : 50});
    setSafePos({x: 50, y: 50});
    setBarPos(0);
    setZone({start: 28 + Math.random() * 44, width: 20});
    setRingScale(1.65);
    setClockAngle(0);
    setClockTarget(Math.floor(Math.random() * 12) * 30);
    setBallX(22);
    setMarkerX(76);
    setOddIdx(Math.floor(Math.random() * 16));
    setOddVariant(Math.floor(Math.random() * 4));
    setNumGrid(Array.from({length: 12}, (_, i) => i + 1).sort(() => Math.random() - 0.5));
    setNextNum(1);
    setSparks([]);
    setFlashIdx(null);

    if (num === 1 || num === 16) seedColorRound();
    if (num === 8) seedRedAlert();
    if (num === 20) seedDangerWave();

    if (num === 2) {
      setBlocks(
        Array.from({length: 5}, (_, i) => ({
          id: i + 1,
          x: 10 + i * 19,
          y: -12 - i * 24,
          size: 9 + (i % 2) * 2,
        })),
      );
    } else if (num === 15) {
      setBlocks(
        Array.from({length: 3}, (_, i) => ({
          id: i + 1,
          x: 68 + i * 38,
          y: 26 + ((i * 27) % 48),
          size: 16,
        })),
      );
    }

    if (num === 7) {
      keysDownRef.current.clear();
      setLasers([
        {id: 1, horiz: true, pos: 6, v: 0, warn: 1.5, gapCenter: 34, gapSize: 32},
        {id: 2, horiz: false, pos: 94, v: 0, warn: 2.7, gapCenter: 66, gapSize: 32},
      ]);
    }

    if (num === 14) {
      setSparks([
        {id: 1, x: 30, y: 40, life: 1, maxLife: 2.6, r: 16},
        {id: 2, x: 70, y: 60, life: 1, maxLife: 3.1, r: 16},
      ]);
    }

    if (num === 17) {
      setReactionWait('wait');
      waitTimerRef.current = window.setTimeout(() => {
        setReactionWait('go');
        reactStartRef.current = performance.now();
      }, 1000 + Math.random() * 2000);
    }

    if (num === 18) {
      const triggerFlash = () => {
        if (statusRef.current !== 'playing') return;
        const pick = Math.floor(Math.random() * 16);
        setFlashIdx(pick);
        flashTimerRef.current = window.setTimeout(() => {
          setFlashIdx(null);
          waitTimerRef.current = window.setTimeout(triggerFlash, 380 + Math.random() * 480);
        }, 560);
      };
      waitTimerRef.current = window.setTimeout(triggerFlash, 420);
    }
  }, [num, onPlayStart, seedColorRound, seedDangerWave, seedRedAlert]);

  const addPoint = useCallback((delta = 1, lowerValue?: number) => {
    playSound('pop', mutedRef.current);
    if (lowerValue !== undefined) {
      setScore(lowerValue);
      scoreRef.current = lowerValue;
      onScoreRef.current(lowerValue, 'lower');
    } else {
      setScore((s) => {
        const next = s + delta;
        scoreRef.current = next;
        onScoreRef.current(next, 'higher');
        return next;
      });
    }
  }, []);

  const endGame = useCallback((text?: string) => {
    window.clearTimeout(waitTimerRef.current);
    window.clearTimeout(flashTimerRef.current);
    statusRef.current = 'over';
    setStatus('over');
    if (text) setMsg(text);
    playSound('error', mutedRef.current);
  }, []);

  const addPointRef = useRef(addPoint);
  const endGameRef = useRef(endGame);
  const seedColorRef = useRef(seedColorRound);
  addPointRef.current = addPoint;
  endGameRef.current = endGame;
  seedColorRef.current = seedColorRound;

  // Countdown timer for timed reaction modes
  useEffect(() => {
    if (status !== 'playing' || isSurvival) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          statusRef.current = 'over';
          setStatus('over');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [isSurvival, status]);

  // Keyboard support for Switch Direction (11), Tiny Passage (15), Falling Blocks (2), and Line Dodger (7)
  useEffect(() => {
    if (status !== 'playing') {
      keysDownRef.current.clear();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (num === 11 && e.code === 'Space') {
        e.preventDefault();
        dirRef.current = -dirRef.current;
        playSound('click', muted);
      } else if (num === 2) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') setPlayerPos((p) => ({...p, x: Math.max(6, p.x - 9)}));
        if (e.code === 'ArrowRight' || e.code === 'KeyD') setPlayerPos((p) => ({...p, x: Math.min(94, p.x + 9)}));
      } else if (num === 7) {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code)) {
          e.preventDefault();
          keysDownRef.current.add(e.code);
        }
      } else if (num === 15) {
        if (e.code === 'ArrowUp' || e.code === 'Space') {
          e.preventDefault();
          setPlayerPos((p) => ({...p, y: Math.max(8, p.y - 10)}));
        }
        if (e.code === 'ArrowDown') setPlayerPos((p) => ({...p, y: Math.min(92, p.y + 10)}));
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.code);
    };
    const onBlur = () => {
      keysDownRef.current.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      keysDownRef.current.clear();
    };
  }, [muted, num, status]);

  // Unified real-time rAF loop (uses refs so it never restarts every frame!)
  useEffect(() => {
    if (status !== 'playing') return;
    if (![2, 3, 4, 5, 7, 9, 10, 11, 12, 13, 14, 15, 16, 19].includes(num)) return;

    let last = performance.now();
    const step = (now: number) => {
      const dtSec = Math.min((now - last) / 1000, 0.05);
      const dt = dtSec * 60;
      last = now;

      if (num === 13) {
        setElapsedMs(Math.round(now - runStartRef.current));
      } else if (num === 16) {
        setRoundBar((r) => {
          const next = r - dtSec * (32 + Math.min(scoreRef.current * 1.4, 28));
          if (next <= 0) {
            seedColorRef.current();
            return 100;
          }
          return next;
        });
      } else if (num === 5) {
        setBarPos((p) => {
          const speed = 1.45 + Math.min(scoreRef.current * 0.12, 2.2);
          let next = p + dirRef.current * speed * dt;
          if (next >= 100) {
            next = 100;
            dirRef.current = -1;
          } else if (next <= 0) {
            next = 0;
            dirRef.current = 1;
          }
          return next;
        });
      } else if (num === 19) {
        setClockAngle((a) => (a + (2.7 + Math.min(scoreRef.current * 0.22, 3.8)) * dt) % 360);
      } else if (num === 3) {
        setRingScale((r) => {
          const next = r - (0.015 + Math.min(scoreRef.current * 0.001, 0.018)) * dt;
          return next <= 0.2 ? 1.75 : next;
        });
      } else if (num === 11) {
        setBallX((prev) => {
          const speed = 1.15 + Math.min(scoreRef.current * 0.06, 1.5);
          const nx = prev + dirRef.current * speed * dt;
          if (nx <= 5 || nx >= 95) {
            endGameRef.current('Chạm tường đỏ mất rồi!');
            return nx;
          }
          if (Math.abs(nx - markerRef.current) < 5.2) {
            addPointRef.current(1);
            let nextM = 16 + Math.random() * 68;
            while (Math.abs(nextM - nx) < 24) nextM = 16 + Math.random() * 68;
            setMarkerX(nextM);
          }
          return nx;
        });
      } else if (num === 9) {
        const nx = 50 + Math.sin(now / 1150) * 32;
        const ny = 50 + Math.cos(now / 1450) * 26;
        setSafePos({x: nx, y: ny});
        const dist = Math.hypot(playerRef.current.x - nx, playerRef.current.y - ny);
        if (dist <= 18) {
          safeSecRef.current += dtSec;
          const whole = Math.floor(safeSecRef.current);
          if (whole > scoreRef.current) {
            addPointRef.current(whole - scoreRef.current);
          }
        } else if (now - runStartRef.current > 1200) {
          endGameRef.current('Quả bóng đã trôi ra khỏi vùng an toàn!');
        }
      } else if (num === 2) {
        setBlocks((prev) => {
          let hit = false;
          const next = prev.map((b) => {
            const ny = b.y + (1.2 + Math.min(scoreRef.current * 0.045, 2.1)) * dt;
            if (Math.abs(ny - 84) < b.size * 0.85 && Math.abs(b.x - playerRef.current.x) < b.size * 0.9) {
              hit = true;
            }
            if (ny > 108) {
              addPointRef.current(1);
              return {...b, y: -10 - Math.random() * 14, x: 8 + Math.random() * 84};
            }
            return {...b, y: ny};
          });
          if (hit) endGameRef.current('Bị hình vuông rơi trúng rồi!');
          return next;
        });
      } else if (num === 15) {
        setBlocks((prev) => {
          let hit = false;
          const next = prev.map((b) => {
            const nx = b.x - (0.95 + Math.min(scoreRef.current * 0.06, 1.5)) * dt;
            if (Math.abs(nx - 24) < 5.5 && Math.abs(playerRef.current.y - b.y) > b.size) {
              hit = true;
            }
            if (nx < -6) {
              addPointRef.current(1);
              return {...b, x: 108, y: 24 + Math.random() * 52};
            }
            return {...b, x: nx};
          });
          if (hit) endGameRef.current('Va vào thành khe hở rồi!');
          return next;
        });
      } else if (num === 7) {
        const held = keysDownRef.current;
        if (held.size > 0) {
          let dx = 0;
          let dy = 0;
          if (held.has('ArrowLeft') || held.has('KeyA')) dx -= 1;
          if (held.has('ArrowRight') || held.has('KeyD')) dx += 1;
          if (held.has('ArrowUp') || held.has('KeyW')) dy -= 1;
          if (held.has('ArrowDown') || held.has('KeyS')) dy += 1;
          if (dx !== 0 || dy !== 0) {
            const moveSpeed = 58 * dtSec;
            const nextPos = {
              x: Math.max(6, Math.min(94, playerRef.current.x + dx * moveSpeed)),
              y: Math.max(8, Math.min(92, playerRef.current.y + dy * moveSpeed)),
            };
            playerRef.current = nextPos;
            setPlayerPos(nextPos);
          }
        }

        setLasers((prev) => {
          let hit = false;
          const next = prev.map((l) => {
            if (l.warn > 0) {
              const nw = l.warn - dtSec;
              if (nw <= 0) {
                const baseSpeed = 0.44 + Math.min(scoreRef.current * 0.025, 0.72);
                return {...l, warn: 0, v: (l.pos > 50 ? -1 : 1) * baseSpeed};
              }
              return {...l, warn: nw};
            }
            const np = l.pos + l.v * dt;
            const pAxis = l.horiz ? playerRef.current.y : playerRef.current.x;
            const pCross = l.horiz ? playerRef.current.x : playerRef.current.y;
            const gapHalf = l.gapSize / 2;
            const insideSafeGap = pCross >= l.gapCenter - gapHalf + 1.5 && pCross <= l.gapCenter + gapHalf - 1.5;
            if (!insideSafeGap && Math.abs(np - pAxis) < 3.6) hit = true;
            if (np < -6 || np > 106) {
              addPointRef.current(1);
              const horiz = Math.random() < 0.5;
              const gapSize = Math.max(22, 32 - Math.min(scoreRef.current * 0.35, 9));
              return {
                id: sparkIdRef.current++,
                horiz,
                pos: Math.random() < 0.5 ? 6 : 94,
                v: 0,
                warn: Math.max(0.85, 1.25 - scoreRef.current * 0.012),
                gapCenter: 20 + Math.random() * 60,
                gapSize,
              };
            }
            return {...l, pos: np};
          });
          if (hit) endGameRef.current('Chạm phải tia laser! Hãy chui qua khoảng hở xanh.');
          return next;
        });
      } else if (num === 4 || num === 10 || num === 12 || num === 14) {
        spawnAccRef.current += dtSec;
        const interval = num === 14 ? Math.max(0.7, 1.25 - scoreRef.current * 0.025) : num === 12 ? 0.72 : 0.62;
        setSparks((prev) => {
          let out = prev
            .map((s) => {
              if (num === 12) {
                return {...s, x: s.x + (s.vx || 1.2) * dt, y: s.y + (s.vy || 0) * dt};
              }
              return {...s, life: s.life - dtSec / s.maxLife};
            })
            .filter((s) => {
              if (num === 12) return s.x > -10 && s.x < 110;
              if (s.life <= 0) {
                if (num === 14) endGameRef.current('Có vòng tròn đã thu hẹp hết!');
                return false;
              }
              return true;
            });

          if (spawnAccRef.current >= interval && out.length < (num === 10 ? 5 : 4)) {
            spawnAccRef.current = 0;
            const id = sparkIdRef.current++;
            if (num === 12) {
              const fromLeft = Math.random() < 0.5;
              out.push({
                id,
                x: fromLeft ? -4 : 104,
                y: 16 + Math.random() * 68,
                life: 1,
                maxLife: 10,
                r: 14,
                gold: Math.random() < 0.25,
                vx: (fromLeft ? 1 : -1) * (0.9 + Math.random() * 0.75),
                vy: (Math.random() - 0.5) * 0.12,
              });
            } else {
              out.push({
                id,
                x: 12 + Math.random() * 76,
                y: 16 + Math.random() * 68,
                life: 1,
                maxLife: num === 4 ? 1.45 : num === 10 ? 2.1 : Math.max(1.8, 3.0 - scoreRef.current * 0.04),
                r: num === 4 ? 12 : 16,
                gold: num === 4 && Math.random() < 0.25,
              });
            }
          }
          return out;
        });
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafRef.current);
  }, [num, status]);

  useEffect(() => {
    return () => {
      window.clearTimeout(waitTimerRef.current);
      window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const header = (
    <div className="w-full flex items-center justify-between text-sm text-ink-muted tabular-nums mb-3">
      <div className="flex items-center gap-3">
        <span>
          {num === 13 || num === 17 ? 'Thời gian' : num === 9 ? 'Giữ vững' : 'Điểm'}{' '}
          <strong className="text-ink font-mono">
            {num === 13
              ? `${elapsedMs} ms`
              : num === 17
                ? score > 0
                  ? `${score} ms`
                  : '—'
                : num === 9
                  ? `${score}s`
                  : score}
          </strong>
        </span>
        {!isSurvival && status === 'playing' && (
          <>
            <span aria-hidden="true">·</span>
            <span>{timeLeft}s</span>
          </>
        )}
      </div>
      <button
        type="button"
        onClick={startPlay}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Chơi lại
      </button>
    </div>
  );

  if (status === 'ready') {
    return (
      <div className="w-full h-[300px] rounded-2xl border border-hairline bg-surface flex flex-col items-center justify-center gap-4 text-center p-6">
        <p className="font-display text-xl font-bold text-ink">Sẵn sàng thử phản xạ?</p>
        <button
          type="button"
          onClick={startPlay}
          className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
        >
          Bắt đầu
        </button>
      </div>
    );
  }

  if (status === 'over') {
    return (
      <div className="w-full h-[300px] rounded-2xl border border-hairline bg-surface flex flex-col items-center justify-center gap-3 text-center p-6">
        <p className="font-display text-2xl font-bold text-ink">
          Kết quả:{' '}
          <span className="font-mono text-accent">
            {num === 13 || num === 17 ? `${score} ms` : num === 9 ? `${score}s` : score}
          </span>
        </p>
        {msg && <p className="text-sm text-ink-muted">{msg}</p>}
        <button
          type="button"
          onClick={startPlay}
          className="mt-2 px-6 py-2.5 rounded-lg bg-ink hover:bg-[#2f2d29] text-white font-semibold cursor-pointer"
        >
          Chơi lại
        </button>
      </div>
    );
  }

  const renderBoard = () => {
    // 1: Color Tap (3x3 matching color name)
    if (num === 1) {
      const target = colorGrid[targetColorIdx] || COLORS[0];
      return (
        <div className="flex flex-col items-center gap-4 w-full">
          <div className="flex items-center gap-2 text-sm text-ink-muted">
            <span>Chạm ô màu:</span>
            <strong className="font-display text-2xl text-ink">{target.name}</strong>
          </div>
          <div className="grid grid-cols-3 gap-3 w-full max-w-[300px]">
            {colorGrid.map((c, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (c.name === target.name) {
                    addPoint(1);
                    seedColorRound();
                  } else {
                    playSound('error', muted);
                  }
                }}
                style={{backgroundColor: c.hex}}
                className="h-20 rounded-2xl border-2 border-ink/20 cursor-pointer active:scale-95 transition-transform"
              />
            ))}
          </div>
        </div>
      );
    }

    // 16: Color Rush (fast flash swatch with shrinking per-round timer bar)
    if (num === 16) {
      const target = colorGrid[targetColorIdx] || COLORS[0];
      return (
        <div className="flex flex-col items-center gap-4 w-full max-w-[340px]">
          <div className="w-full h-2.5 rounded-full bg-surface-muted overflow-hidden border border-hairline">
            <div
              className="h-full bg-accent transition-all duration-75"
              style={{width: `${Math.max(0, roundBar)}%`}}
            />
          </div>
          <div
            className="w-full h-24 rounded-2xl border-2 border-ink flex items-center justify-center font-display font-bold text-white text-xl"
            style={{backgroundColor: target.hex}}
          >
            Chọn nhanh cùng màu!
          </div>
          <div className="grid grid-cols-2 gap-3 w-full">
            {colorGrid.map((c, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (idx === targetColorIdx) {
                    addPoint(1);
                    seedColorRound();
                  } else {
                    playSound('error', muted);
                    seedColorRound();
                  }
                }}
                style={{backgroundColor: c.hex}}
                className="h-16 rounded-xl border-2 border-ink/20 cursor-pointer active:scale-95"
              />
            ))}
          </div>
        </div>
      );
    }

    // 2: Falling Blocks
    if (num === 2) {
      return (
        <div
          className="relative w-full h-[290px] rounded-2xl border border-hairline bg-[#eef2f5] overflow-hidden touch-none cursor-ew-resize"
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setPlayerPos((p) => ({
              ...p,
              x: Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100)),
            }));
          }}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setPlayerPos((p) => ({
              ...p,
              x: Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100)),
            }));
          }}
        >
          {blocks.map((b) => (
            <div
              key={b.id}
              style={{
                left: `${b.x}%`,
                top: `${b.y}%`,
                width: `${b.size * 3.6}px`,
                height: `${b.size * 3.6}px`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-lg bg-accent border-2 border-ink"
            />
          ))}
          <div
            style={{left: `${playerPos.x}%`, top: '84%'}}
            className="absolute w-8 h-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sage border-2 border-ink pointer-events-none"
          />
          <span className="absolute bottom-2 inset-x-0 text-center text-[11px] text-ink-muted pointer-events-none">
            Di chuột, chạm kéo hoặc phím ← / → để né
          </span>
        </div>
      );
    }

    // 3: Perfect Timing
    if (num === 3) {
      return (
        <button
          type="button"
          onClick={() => {
            if (Math.abs(ringScale - 1) < 0.26) {
              addPoint(1);
              setRingScale(1.75);
            } else {
              endGame('Lệch nhịp! Hãy chạm đúng lúc vòng đỏ khớp vòng xanh.');
            }
          }}
          className="relative w-full h-[290px] rounded-2xl border border-hairline bg-[#f2ede4] flex items-center justify-center cursor-pointer overflow-hidden"
        >
          <div className="w-28 h-28 rounded-full border-4 border-sage bg-sage/10" />
          <div
            style={{transform: `scale(${ringScale})`}}
            className="absolute w-28 h-28 rounded-full border-4 border-accent pointer-events-none"
          />
          <span className="absolute bottom-3 text-xs text-ink-muted">Chạm đúng khi vòng đỏ chạm vòng xanh</span>
        </button>
      );
    }

    // 4: Light Catcher (night sky fading glowing sparks)
    if (num === 4) {
      return (
        <div className="relative w-full h-[290px] rounded-2xl border-2 border-ink bg-[#192231] overflow-hidden">
          {sparks.map((s) => (
            <button
              key={s.id}
              type="button"
              onPointerDown={() => {
                addPoint(s.gold ? 2 : 1);
                setSparks((prev) => prev.filter((it) => it.id !== s.id));
              }}
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
                opacity: Math.max(0.15, s.life),
                transform: `translate(-50%, -50%) scale(${0.6 + s.life * 0.6})`,
              }}
              className={`absolute w-11 h-11 rounded-full border-2 border-white cursor-pointer ${
                s.gold ? 'bg-[#ffd966]' : 'bg-[#8ee3d4]'
              }`}
            />
          ))}
          <span className="absolute bottom-2 inset-x-0 text-center text-[11px] text-white/60 pointer-events-none">
            Bắt nhanh các đốm sáng trước khi chúng vụt tắt (vàng +2)
          </span>
        </div>
      );
    }

    // 5: Stop the Bar
    if (num === 5) {
      return (
        <div className="w-full h-[260px] flex flex-col items-center justify-center gap-6">
          <div className="relative w-full max-w-[420px] h-12 rounded-xl bg-surface-muted border-2 border-ink overflow-hidden">
            <div
              style={{left: `${zone.start}%`, width: `${zone.width}%`}}
              className="absolute top-0 bottom-0 bg-sage/45 border-x-2 border-sage"
            />
            <div
              style={{left: `${barPos}%`}}
              className="absolute top-0 bottom-0 w-2.5 -translate-x-1/2 bg-accent"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (barPos >= zone.start && barPos <= zone.start + zone.width) {
                addPoint(1);
                setZone({start: 12 + Math.random() * 64, width: Math.max(9, 21 - score)});
              } else {
                endGame('Lệch khỏi vùng xanh rồi!');
              }
            }}
            className="px-8 py-3 rounded-xl bg-ink text-white font-semibold cursor-pointer active:scale-95"
          >
            DỪNG LẠI
          </button>
        </div>
      );
    }

    // 6: Odd One Out (true 4x4 grid with varied difference modes)
    if (num === 6) {
      return (
        <div className="flex flex-col items-center gap-3 w-full">
          <p className="text-xs text-ink-muted">Tìm duy nhất hình khác biệt trong lưới 4×4.</p>
          <div className="grid grid-cols-4 gap-2.5 w-full max-w-[320px]">
            {Array.from({length: 16}, (_, idx) => {
              const isOdd = idx === oddIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (isOdd) {
                      addPoint(1);
                      setOddIdx(Math.floor(Math.random() * 16));
                      setOddVariant((v) => (v + 1) % 4);
                    } else {
                      playSound('error', muted);
                    }
                  }}
                  className="h-16 rounded-xl border border-hairline bg-surface hover:border-accent flex items-center justify-center cursor-pointer"
                >
                  {oddVariant === 0 ? (
                    <span className={`w-7 h-7 bg-sage block ${isOdd ? 'rotate-45' : 'rounded-full'}`} />
                  ) : oddVariant === 1 ? (
                    <span className={`w-7 h-7 block ${isOdd ? 'bg-accent' : 'bg-[#2c3a4b]'} rounded-md`} />
                  ) : oddVariant === 2 ? (
                    <span
                      className={`font-display text-2xl font-bold text-ink inline-block ${
                        isOdd ? 'rotate-180 text-accent' : ''
                      }`}
                    >
                      F
                    </span>
                  ) : (
                    <span className={`block rounded-full bg-amber ${isOdd ? 'w-4 h-4' : 'w-8 h-8'}`} />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 7: Line Dodger (blinking warning laser lines sweeping across)
    if (num === 7) {
      return (
        <div
          className="relative w-full h-[290px] rounded-2xl border border-hairline bg-[#f2ede4] overflow-hidden touch-none cursor-crosshair"
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setPlayerPos({
              x: Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100)),
              y: Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100)),
            });
          }}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setPlayerPos({
              x: Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100)),
              y: Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100)),
            });
          }}
        >
          {lasers.map((l) => {
            const gapStart = Math.max(0, l.gapCenter - l.gapSize / 2);
            const gapEnd = Math.min(100, l.gapCenter + l.gapSize / 2);
            const isWarn = l.warn > 0;
            const thickness = isWarn ? '4px' : '11px';
            const beamClass = isWarn
              ? 'bg-amber-warm/80 border border-dashed border-accent'
              : 'bg-accent shadow-[0_0_10px_rgba(224,70,38,0.65)]';

            return l.horiz ? (
              <div key={l.id} style={{top: `${l.pos}%`, left: 0, right: 0}} className="absolute -translate-y-1/2 pointer-events-none">
                <div
                  style={{left: 0, width: `${gapStart}%`, height: thickness}}
                  className={`absolute top-1/2 -translate-y-1/2 rounded-r-full ${beamClass}`}
                />
                <div
                  style={{left: `${gapStart}%`, width: `${gapEnd - gapStart}%`, height: '14px'}}
                  className="absolute top-1/2 -translate-y-1/2 border-y border-dashed border-sage/60 bg-sage/12"
                />
                <div
                  style={{left: `${gapEnd}%`, right: 0, height: thickness}}
                  className={`absolute top-1/2 -translate-y-1/2 rounded-l-full ${beamClass}`}
                />
              </div>
            ) : (
              <div key={l.id} style={{left: `${l.pos}%`, top: 0, bottom: 0}} className="absolute -translate-x-1/2 pointer-events-none">
                <div
                  style={{top: 0, height: `${gapStart}%`, width: thickness}}
                  className={`absolute left-1/2 -translate-x-1/2 rounded-b-full ${beamClass}`}
                />
                <div
                  style={{top: `${gapStart}%`, height: `${gapEnd - gapStart}%`, width: '14px'}}
                  className="absolute left-1/2 -translate-x-1/2 border-x border-dashed border-sage/60 bg-sage/12"
                />
                <div
                  style={{top: `${gapEnd}%`, bottom: 0, width: thickness}}
                  className={`absolute left-1/2 -translate-x-1/2 rounded-t-full ${beamClass}`}
                />
              </div>
            );
          })}
          <div
            style={{left: `${playerPos.x}%`, top: `${playerPos.y}%`}}
            className="absolute w-7 h-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink border-2 border-paper shadow-sm pointer-events-none"
          />
          <span className="absolute bottom-2 inset-x-0 text-center text-[11px] text-ink-muted pointer-events-none">
            Di chuột, chạm kéo hoặc WASD/mũi tên — chui qua khoảng hở xanh để né laser
          </span>
        </div>
      );
    }

    // 8: Red Alert (tap ALL red circles, ignore all other colors)
    if (num === 8) {
      return (
        <div className="flex flex-col items-center gap-3 w-full">
          <p className="text-xs text-ink-muted">Chạm hết tất cả hình tròn màu đỏ, tránh màu khác!</p>
          <div className="grid grid-cols-3 gap-3 w-full max-w-[300px]">
            {circleColors.map((cIdx, idx) => {
              const isCleared = cIdx === -1;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isCleared}
                  onClick={() => {
                    if (cIdx === 0) {
                      addPoint(1);
                      const next = circleColors.map((v, i) => (i === idx ? -1 : v));
                      if (!next.includes(0)) seedRedAlert();
                      else setCircleColors(next);
                    } else {
                      playSound('error', muted);
                    }
                  }}
                  className="h-22 rounded-2xl border border-hairline bg-surface flex items-center justify-center cursor-pointer active:scale-95"
                >
                  {!isCleared && (
                    <span
                      className="w-12 h-12 rounded-full border-2 border-ink/30 block"
                      style={{backgroundColor: COLORS[cIdx].hex}}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 9: Safe Zone
    if (num === 9) {
      return (
        <div
          className="relative w-full h-[290px] rounded-2xl border border-hairline bg-[#e8f0eb] overflow-hidden touch-none cursor-crosshair"
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setPlayerPos({
              x: Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100)),
              y: Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100)),
            });
          }}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setPlayerPos({
              x: Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100)),
              y: Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100)),
            });
          }}
        >
          <div
            style={{left: `${safePos.x}%`, top: `${safePos.y}%`}}
            className="absolute w-32 h-32 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sage/20 border-2 border-dashed border-sage pointer-events-none"
          />
          <div
            style={{left: `${playerPos.x}%`, top: `${playerPos.y}%`}}
            className="absolute w-7 h-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink border-2 border-cream pointer-events-none"
          />
          <span className="absolute bottom-2 inset-x-0 text-center text-[11px] text-ink-muted pointer-events-none">
            Giữ chấm đen bên trong vùng xanh di động
          </span>
        </div>
      );
    }

    // 10: Quick Touch (bullseye targets spawning & disappearing with shrinking ring)
    if (num === 10) {
      return (
        <div className="relative w-full h-[290px] rounded-2xl border border-hairline bg-[#f2ece1] overflow-hidden">
          {sparks.map((s) => (
            <button
              key={s.id}
              type="button"
              onPointerDown={() => {
                addPoint(1);
                setSparks((prev) => prev.filter((it) => it.id !== s.id));
              }}
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
                transform: `translate(-50%, -50%) scale(${0.5 + s.life * 0.6})`,
              }}
              className="absolute w-12 h-12 rounded-full bg-accent border-4 border-white shadow-sm flex items-center justify-center cursor-pointer"
            >
              <span className="w-4 h-4 rounded-full bg-white block" />
            </button>
          ))}
        </div>
      );
    }

    // 11: Switch Direction (hit green target beacon, avoid red walls)
    if (num === 11) {
      return (
        <button
          type="button"
          onClick={() => {
            dirRef.current = -dirRef.current;
            playSound('click', muted);
          }}
          className="relative w-full h-[220px] rounded-2xl border-4 border-accent bg-[#f2ede4] flex items-center justify-center cursor-pointer overflow-hidden"
        >
          <div className="w-full h-2 bg-hairline" />
          <div
            style={{left: `${markerX}%`}}
            className="absolute w-10 h-16 -translate-x-1/2 rounded-lg bg-sage/30 border-2 border-sage pointer-events-none"
          />
          <div
            style={{left: `${ballX}%`}}
            className="absolute w-9 h-9 -translate-x-1/2 rounded-full bg-ink border-2 border-cream pointer-events-none"
          />
          <span className="absolute bottom-3 text-xs text-ink-muted">
            Chạm (hoặc Space) đổi chiều để ăn mốc xanh, tránh chạm tường đỏ!
          </span>
        </button>
      );
    }

    // 12: Flying Catch (multiple objects flying across screen)
    if (num === 12) {
      return (
        <div className="relative w-full h-[290px] rounded-2xl border border-hairline bg-[#dcecf2] overflow-hidden">
          {sparks.map((s) => (
            <button
              key={s.id}
              type="button"
              onPointerDown={() => {
                addPoint(s.gold ? 2 : 1);
                setSparks((prev) => prev.filter((it) => it.id !== s.id));
              }}
              style={{left: `${s.x}%`, top: `${s.y}%`}}
              className={`absolute w-12 h-12 -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-ink flex items-center justify-center font-bold text-white cursor-pointer ${
                s.gold ? 'bg-amber rotate-45' : 'bg-accent'
              }`}
            >
              {s.gold ? '★' : '●'}
            </button>
          ))}
          <span className="absolute bottom-2 inset-x-0 text-center text-[11px] text-ink-muted pointer-events-none">
            Chạm bắt các vật thể bay ngang (sao vàng +2)
          </span>
        </div>
      );
    }

    // 13: Number Rush (records completion time in ms!)
    if (num === 13) {
      return (
        <div className="flex flex-col items-center gap-3 w-full">
          <p className="text-xs text-ink-muted">
            Chạm số tiếp theo: <strong className="font-mono text-ink text-sm">{nextNum}</strong> / 12
          </p>
          <div className="grid grid-cols-4 gap-2.5 w-full max-w-[340px]">
            {numGrid.map((nVal) => {
              const done = nVal < nextNum;
              return (
                <button
                  key={nVal}
                  type="button"
                  disabled={done}
                  onClick={() => {
                    if (nVal === nextNum) {
                      if (nVal === 12) {
                        const totalMs = Math.round(performance.now() - runStartRef.current);
                        addPoint(0, totalMs);
                        setMsg(`Hoàn thành 1→12 trong ${totalMs} ms!`);
                        setStatus('over');
                      } else {
                        playSound('pop', muted);
                        setNextNum(nVal + 1);
                      }
                    } else {
                      playSound('error', muted);
                    }
                  }}
                  className={`h-16 rounded-xl border-2 font-mono text-lg font-bold transition-all cursor-pointer ${
                    done
                      ? 'bg-surface-muted text-ink-muted/40 border-hairline'
                      : 'bg-surface text-ink border-ink/25 hover:border-accent'
                  }`}
                >
                  {nVal}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 14: Shrinking Circle (multiple circles shrinking across the arena!)
    if (num === 14) {
      return (
        <div className="relative w-full h-[290px] rounded-2xl border border-hairline bg-[#f0e9e8] overflow-hidden">
          {sparks.map((s) => (
            <button
              key={s.id}
              type="button"
              onPointerDown={() => {
                addPoint(1);
                setSparks((prev) => prev.filter((it) => it.id !== s.id));
              }}
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: `${28 + s.life * 54}px`,
                height: `${28 + s.life * 54}px`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-accent bg-accent/15 cursor-pointer"
            />
          ))}
          <span className="absolute bottom-2 inset-x-0 text-center text-[11px] text-ink-muted pointer-events-none">
            Chạm vỡ mọi vòng tròn trước khi chúng thu hẹp hết!
          </span>
        </div>
      );
    }

    // 15: Tiny Passage
    if (num === 15) {
      return (
        <div
          className="relative w-full h-[290px] rounded-2xl border border-hairline bg-[#e4eff2] overflow-hidden touch-none cursor-ns-resize"
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setPlayerPos((p) => ({
              ...p,
              y: Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100)),
            }));
          }}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setPlayerPos((p) => ({
              ...p,
              y: Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100)),
            }));
          }}
        >
          {blocks.map((o) => (
            <div key={o.id} style={{left: `${o.x}%`}} className="absolute top-0 bottom-0 w-7 -translate-x-1/2">
              <div style={{height: `${Math.max(0, o.y - o.size)}%`}} className="w-full bg-sage border-r-2 border-ink" />
              <div
                style={{top: `${Math.min(100, o.y + o.size)}%`}}
                className="absolute bottom-0 left-0 right-0 bg-sage border-r-2 border-ink"
              />
            </div>
          ))}
          <div
            style={{left: '24%', top: `${playerPos.y}%`}}
            className="absolute w-7 h-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent border-2 border-ink pointer-events-none"
          />
          <span className="absolute bottom-2 inset-x-0 text-center text-[11px] text-ink-muted pointer-events-none">
            Di chuột lên/xuống hoặc dùng phím ↑ / ↓ lách qua khe hở
          </span>
        </div>
      );
    }

    // 17: Color Reaction
    if (num === 17) {
      return (
        <button
          type="button"
          onClick={() => {
            if (reactionWait === 'go') {
              const ms = Math.round(performance.now() - reactStartRef.current);
              playSound('win', muted);
              addPoint(0, ms);
              setMsg(`${ms} ms`);
              setReactionWait('wait');
              waitTimerRef.current = window.setTimeout(() => {
                setReactionWait('go');
                reactStartRef.current = performance.now();
              }, 1100 + Math.random() * 1900);
            } else {
              endGame('Nhấn sớm quá khi màn hình chưa đổi xanh!');
            }
          }}
          className={`w-full h-[270px] rounded-2xl border-2 border-ink/15 flex flex-col items-center justify-center gap-2 font-display text-2xl font-bold transition-colors cursor-pointer ${
            reactionWait === 'go' ? 'bg-sage text-white' : 'bg-[#e04626] text-white'
          }`}
        >
          <span>{reactionWait === 'go' ? 'NHẤN NGAY!' : 'Đợi màu xanh...'}</span>
          {msg && <span className="text-sm font-mono opacity-85">Vừa rồi: {msg}</span>}
        </button>
      );
    }

    // 18: Flash Touch (4x4 brief flash tiles)
    if (num === 18) {
      return (
        <div className="flex flex-col items-center gap-3 w-full">
          <p className="text-xs text-ink-muted">Chạm thật nhanh vào ô vừa nhấp nháy sáng!</p>
          <div className="grid grid-cols-4 gap-2.5 w-full max-w-[320px]">
            {Array.from({length: 16}, (_, idx) => {
              const isFlashing = idx === flashIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  onPointerDown={() => {
                    if (isFlashing) {
                      addPoint(1);
                      setFlashIdx(null);
                    } else {
                      playSound('error', muted);
                    }
                  }}
                  className={`h-16 rounded-xl border-2 transition-colors cursor-pointer ${
                    isFlashing ? 'bg-[#ffe066] border-ink scale-105' : 'bg-[#2c3a4b] border-ink/40'
                  }`}
                />
              );
            })}
          </div>
        </div>
      );
    }

    // 19: Stop the Clock
    if (num === 19) {
      return (
        <div className="w-full flex flex-col items-center gap-5">
          <svg width="210" height="210" viewBox="0 0 210 210">
            <circle cx="105" cy="105" r="88" fill="#faf8f3" stroke="#1a1917" strokeWidth="4" />
            <circle
              cx={105 + Math.cos(((clockTarget - 90) * Math.PI) / 180) * 70}
              cy={105 + Math.sin(((clockTarget - 90) * Math.PI) / 180) * 70}
              r="14"
              fill="#2d6a54"
              opacity="0.75"
            />
            <line
              x1="105"
              y1="105"
              x2={105 + Math.cos(((clockAngle - 90) * Math.PI) / 180) * 74}
              y2={105 + Math.sin(((clockAngle - 90) * Math.PI) / 180) * 74}
              stroke="#e04626"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle cx="105" cy="105" r="7" fill="#1a1917" />
          </svg>
          <button
            type="button"
            onClick={() => {
              const diff = Math.min(Math.abs(clockAngle - clockTarget), 360 - Math.abs(clockAngle - clockTarget));
              if (diff < 26) {
                addPoint(1);
                setClockTarget(Math.floor(Math.random() * 12) * 30);
              } else {
                endGame(`Lệch ${Math.round(diff)}°`);
              }
            }}
            className="px-7 py-2.5 rounded-xl bg-accent text-white font-semibold cursor-pointer"
          >
            Dừng kim
          </button>
        </div>
      );
    }

    // 20: Danger Tiles (4x4 distinct glowing danger tiles — tap safe ones to clear wave)
    return (
      <div className="flex flex-col items-center gap-3 w-full">
        <p className="text-xs text-ink-muted">
          Chạm hết các ô an toàn ({16 - dangerSet.length - safeCleared.length} còn lại), tránh ô đỏ phát sáng!
        </p>
        <div className="grid grid-cols-4 gap-2.5 w-full max-w-[320px]">
          {Array.from({length: 16}, (_, idx) => {
            const isDanger = dangerSet.includes(idx);
            const isSafeDone = safeCleared.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                disabled={isSafeDone}
                onClick={() => {
                  if (isDanger) {
                    endGame('Chạm nhầm ô phát sáng nguy hiểm!');
                  } else {
                    addPoint(1);
                    const next = [...safeCleared, idx];
                    if (next.length >= 16 - dangerSet.length) {
                      seedDangerWave();
                    } else {
                      setSafeCleared(next);
                    }
                  }
                }}
                className={`h-16 rounded-xl border-2 transition-all cursor-pointer active:scale-95 ${
                  isDanger
                    ? 'bg-accent border-ink'
                    : isSafeDone
                      ? 'bg-sage/35 border-sage'
                      : 'bg-surface border-hairline hover:border-sage'
                }`}
              />
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col items-center">
      {header}
      {renderBoard()}
    </div>
  );
}
