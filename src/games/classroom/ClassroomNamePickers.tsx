import {useCallback, useEffect, useRef, useState} from 'react';
import {Anchor, ArrowLeft, ArrowRight, Disc3, Play, RotateCcw, Trophy} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';
import {RosterEditor} from './RosterEditor';
import {loadClassroomRoster, saveClassroomRoster} from './rosterStorage';
import {clampDurationSeconds} from './eduToolsLogic';
import {Fishing3DStage, Plinko3DStage, Wheel3DStage} from './Classroom3DPickers';
import {Claw3DStage} from './Classroom3DExtras';

const WHEEL_COLORS = [
  '#e04626',
  '#f2cf7e',
  '#5d9c89',
  '#faf8f3',
  '#2c3a4b',
  '#f08a6c',
  '#2d6a54',
  '#4f86b5',
];

function getContrastText(hex: string): string {
  return hex === '#2c3a4b' ||
    hex === '#e04626' ||
    hex === '#2d6a54' ||
    hex === '#4f86b5' ||
    hex === '#5d9c89'
    ? '#ffffff'
    : '#1a1917';
}

interface PickCountControlProps {
  id: string;
  value: number;
  max: number;
  disabled?: boolean;
  onChange: (n: number) => void;
}

function PickCountControl({id, value, max, disabled, onChange}: PickCountControlProps) {
  const safeMax = Math.max(1, max);
  const clamped = Math.min(value, safeMax);
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <label htmlFor={id} className="text-ink-muted whitespace-nowrap">
        Số lượng chọn:
      </label>
      {[1, 2, 3, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled || n > safeMax}
          onClick={() => onChange(n)}
          className={`px-2 py-0.5 rounded font-semibold cursor-pointer disabled:opacity-40 ${
            clamped === n ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted hover:text-ink'
          }`}
        >
          {n}
        </button>
      ))}
      <input
        id={id}
        type="number"
        min={1}
        max={safeMax}
        value={clamped}
        disabled={disabled}
        aria-label="Tùy chỉnh số lượng chọn"
        onChange={(e) => {
          const raw = Math.floor(Number(e.target.value) || 1);
          onChange(Math.max(1, Math.min(safeMax, raw)));
        }}
        className="w-12 rounded-md border border-hairline bg-paper px-1.5 py-0.5 font-mono text-center font-semibold text-ink"
      />
    </div>
  );
}

/* 1. VÒNG QUAY TÊN LỚP HỌC (Chi tiết vành đồng, đèn viền, kim gẩy, thời gian quay & số lượng chọn) */
export function ClassroomSpinWheelGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [students, setStudents] = useState<string[]>(() => loadClassroomRoster());
  const [removeWinner, setRemoveWinner] = useState(true);
  const [spinDurationSec, setSpinDurationSec] = useState(4);
  const [pickCount, setPickCount] = useState(1);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [spin3DTrigger, setSpin3DTrigger] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [activeTransitionSec, setActiveTransitionSec] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [pointerKick, setPointerKick] = useState(false);
  const [lightStep, setLightStep] = useState(0);
  const [batchWinners, setBatchWinners] = useState<string[]>([]);
  const [batchTarget, setBatchTarget] = useState(1);
  const [winnerHistory, setWinnerHistory] = useState<string[]>([]);
  const [count, setCount] = useState(0);

  const startedRef = useRef(false);
  const rotationRef = useRef(0);
  const countRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const tickRafRef = useRef<number | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const studentsRef = useRef(students);
  studentsRef.current = students;

  countRef.current = count;
  rotationRef.current = rotation;

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (tickRafRef.current !== null) {
      cancelAnimationFrame(tickRafRef.current);
      tickRafRef.current = null;
    }
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    const ms = spinning ? 180 : 650;
    const id = window.setInterval(() => {
      setLightStep((s) => (s + 1) % 2);
    }, ms);
    return () => window.clearInterval(id);
  }, [spinning]);

  const handleRosterChange = (next: string[]) => {
    clearTimers();
    setSpinning(false);
    setStudents(next);
    saveClassroomRoster(next);
  };

  const runSingleSpin = useCallback(
    (pool: string[], targetTotal: number, pickedSoFar: string[], isFirstInBatch: boolean) => {
      if (pool.length < 1) {
        setSpinning(false);
        return;
      }

      const fullPool = studentsRef.current;
      const candidateIndices = fullPool
        .map((name, idx) => (pool.includes(name) ? idx : -1))
        .filter((idx) => idx >= 0);

      const chosenIdx =
        candidateIndices.length > 0
          ? candidateIndices[Math.floor(Math.random() * candidateIndices.length)]
          : Math.floor(Math.random() * fullPool.length);

      const pickedName = fullPool[chosenIdx];
      const baseDur = clampDurationSeconds(spinDurationSec, 1, 30);
      const effectiveDur = isFirstInBatch ? baseDur : Math.max(1.2, Math.min(baseDur, 3.2));

      const sliceAngle = 360 / Math.max(1, fullPool.length);
      const extraSpins = Math.max(4, Math.round(effectiveDur * 2.1)) + Math.floor(Math.random() * 2);
      const sliceCenter = chosenIdx * sliceAngle + sliceAngle / 2;
      const jitter = (Math.random() - 0.5) * sliceAngle * 0.52;
      const targetMod = (360 - ((sliceCenter + jitter) % 360)) % 360;
      const startRot = rotationRef.current;
      const currentMod = ((startRot % 360) + 360) % 360;
      const delta = extraSpins * 360 + ((targetMod - currentMod + 360) % 360);
      const endRot = startRot + delta;

      setActiveTransitionSec(effectiveDur);
      setRotation(endRot);
      rotationRef.current = endRot;
      setSpinning(true);

      // Animate pointer tick whenever wheel crosses a peg boundary
      const animStart = performance.now();
      let lastSlice = Math.floor(startRot / sliceAngle);
      let lastSoundAt = 0;

      const animatePointer = (now: number) => {
        const t = Math.min(1, (now - animStart) / (effectiveDur * 1000));
        // Ease-out approximation matching cubic-bezier(0.16, 1, 0.3, 1)
        const eased = 1 - Math.pow(1 - t, 3.6);
        const approxRot = startRot + delta * eased;
        const currSlice = Math.floor(approxRot / sliceAngle);
        if (currSlice !== lastSlice) {
          lastSlice = currSlice;
          setPointerKick(true);
          window.setTimeout(() => setPointerKick(false), 65);
          if (now - lastSoundAt > 55) {
            lastSoundAt = now;
            playSound('tick', mutedRef.current, 0.9 + (1 - t) * 0.35);
          }
        }
        if (t < 1) {
          tickRafRef.current = requestAnimationFrame(animatePointer);
        } else {
          tickRafRef.current = null;
        }
      };
      tickRafRef.current = requestAnimationFrame(animatePointer);

      const finishTimer = window.setTimeout(() => {
        const nextPicked = [...pickedSoFar, pickedName];
        setBatchWinners(nextPicked);
        setWinnerHistory((prev) => [pickedName, ...prev].slice(0, 10));

        const nextPool = pool.filter((n) => n !== pickedName);
        if (nextPicked.length < targetTotal && nextPool.length > 0) {
          playSound('coin', mutedRef.current);
          const nextSpinTimer = window.setTimeout(() => {
            runSingleSpin(nextPool, targetTotal, nextPicked, false);
          }, 680);
          timersRef.current.push(nextSpinTimer);
        } else {
          setSpinning(false);
          const nextCount = countRef.current + 1;
          setCount(nextCount);
          onScore(nextCount, 'higher');
          playSound('win', mutedRef.current);
        }
      }, Math.round(effectiveDur * 1000));
      timersRef.current.push(finishTimer);
    },
    [spinDurationSec, onScore],
  );

  const spin = () => {
    if (spinning || students.length < 2) return;
    clearTimers();

    let activePool = students;
    if (removeWinner && batchWinners.length > 0 && students.length > 2) {
      const remaining = students.filter((s) => !batchWinners.includes(s));
      if (remaining.length >= 2) {
        activePool = remaining;
        setStudents(activePool);
        saveClassroomRoster(activePool);
        studentsRef.current = activePool;
      } else {
        activePool = students.filter((s) => s !== batchWinners[0]);
        setStudents(activePool);
        saveClassroomRoster(activePool);
        studentsRef.current = activePool;
      }
    }

    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }

    const safeTarget = Math.max(1, Math.min(pickCount, activePool.length));
    setBatchTarget(safeTarget);
    setBatchWinners([]);
    playSound('click', muted);
    if (viewMode === '3d') {
      setSpinning(true);
      setSpin3DTrigger((n) => n + 1);
    } else {
      runSingleSpin(activePool, safeTarget, [], true);
    }
  };

  const handleWheel3DPick = useCallback(
    (pickedName: string) => {
      setBatchWinners((prev) => {
        const nextPicked = prev.includes(pickedName) ? prev : [...prev, pickedName];
        setWinnerHistory((h) => [pickedName, ...h].slice(0, 10));
        if (nextPicked.length < batchTarget && nextPicked.length < studentsRef.current.length) {
          playSound('coin', mutedRef.current);
          const id = window.setTimeout(() => {
            setSpin3DTrigger((n) => n + 1);
          }, 650);
          timersRef.current.push(id);
        } else {
          setSpinning(false);
          const nextCount = countRef.current + 1;
          setCount(nextCount);
          onScore(nextCount, 'higher');
          playSound('win', mutedRef.current);
        }
        return nextPicked;
      });
    },
    [batchTarget, onScore],
  );

  const cx = 170;
  const cy = 170;
  const radius = 134;
  const sliceAngle = 360 / Math.max(1, students.length);
  const pegCount = Math.max(students.length, 12);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
      <div className="lg:col-span-7 flex flex-col items-center">
        <div className="mb-3 inline-flex rounded-lg border border-hairline bg-surface-muted p-0.5 text-xs">
          {(['3d', '2d'] as const).map((m) => (
            <button
              key={m}
              type="button"
              disabled={spinning}
              onClick={() => setViewMode(m)}
              className={`px-3 py-1 rounded-md font-semibold uppercase cursor-pointer disabled:opacity-50 ${
                viewMode === m ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Chế độ {m}
            </button>
          ))}
        </div>

        {viewMode === '3d' ? (
          <div className="w-full max-w-[460px]">
            <Wheel3DStage
              students={students}
              highlightNames={batchWinners}
              spinTrigger={spin3DTrigger}
              spinDurationSec={spinDurationSec}
              muted={muted}
              onSpinClick={spin}
              onPickResult={handleWheel3DPick}
            />
          </div>
        ) : (
        <div className="relative w-[300px] h-[300px] sm:w-[360px] sm:h-[360px]">
          {/* Brass pointer housing with mechanical kick */}
          <div
            className="pointer-events-none absolute left-1/2 -top-2 -translate-x-1/2 z-20 origin-[50%_18%] transition-transform duration-75"
            style={{
              transform: `translateX(-50%) rotate(${pointerKick ? '-18deg' : '0deg'})`,
            }}
          >
            <svg width="36" height="42" viewBox="0 0 36 42" className="drop-shadow-md">
              <circle cx="18" cy="10" r="8" fill="#d4a24c" stroke="#1a1917" strokeWidth="2.4" />
              <polygon
                points="18,40 7,12 29,12"
                fill="#e04626"
                stroke="#1a1917"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <circle cx="18" cy="10" r="3" fill="#faf8f3" />
            </svg>
          </div>

          <svg
            viewBox="0 0 340 340"
            className="w-full h-full select-none drop-shadow-lg"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition:
                activeTransitionSec > 0 && spinning
                  ? `transform ${activeTransitionSec}s cubic-bezier(0.16, 1, 0.3, 1)`
                  : 'none',
            }}
          >
            <defs>
              <radialGradient id="wheelBrass" cx="35%" cy="30%" r="75%">
                <stop offset="0%" stopColor="#f7e2a8" />
                <stop offset="55%" stopColor="#d4a24c" />
                <stop offset="100%" stopColor="#946821" />
              </radialGradient>
              <radialGradient id="wheelSheen" cx="50%" cy="50%" r="50%">
                <stop offset="68%" stopColor="rgba(255,255,255,0)" />
                <stop offset="93%" stopColor="rgba(26,25,23,0.12)" />
                <stop offset="100%" stopColor="rgba(26,25,23,0.28)" />
              </radialGradient>
            </defs>

            {/* Outer dark shadow lip + brushed brass bezel */}
            <circle cx={cx} cy={cy} r={radius + 26} fill="#1a1917" />
            <circle cx={cx} cy={cy} r={radius + 22} fill="url(#wheelBrass)" stroke="#1a1917" strokeWidth="2.5" />
            <circle cx={cx} cy={cy} r={radius + 6} fill="#1a1917" />

            {/* Studded perimeter lights / pegs */}
            {Array.from({length: pegCount}).map((_, i) => {
              const ang = ((i * (360 / pegCount) - 90) * Math.PI) / 180;
              const px = cx + (radius + 14) * Math.cos(ang);
              const py = cy + (radius + 14) * Math.sin(ang);
              const isLit = (i + lightStep) % 2 === 0;
              return (
                <g key={`peg-${i}`}>
                  <circle
                    cx={px}
                    cy={py}
                    r={isLit && spinning ? 5.6 : 4.2}
                    fill={isLit ? '#fff7d6' : '#6e4e18'}
                    stroke="#1a1917"
                    strokeWidth="1.2"
                  />
                  {isLit && (
                    <circle
                      cx={px}
                      cy={py}
                      r={2}
                      fill={spinning ? '#f5b82e' : '#ffffff'}
                      opacity={0.9}
                    />
                  )}
                </g>
              );
            })}

            {/* Slices */}
            {students.map((label, i) => {
              const startAngle = ((i * sliceAngle - 90) * Math.PI) / 180;
              const endAngle = (((i + 1) * sliceAngle - 90) * Math.PI) / 180;
              const x1 = cx + radius * Math.cos(startAngle);
              const y1 = cy + radius * Math.sin(startAngle);
              const x2 = cx + radius * Math.cos(endAngle);
              const y2 = cy + radius * Math.sin(endAngle);
              const largeArc = sliceAngle > 180 ? 1 : 0;
              const fill = WHEEL_COLORS[i % WHEEL_COLORS.length];
              const textColor = getContrastText(fill);
              const midAngle = ((i * sliceAngle + sliceAngle / 2 - 90) * Math.PI) / 180;
              const tx = cx + radius * 0.64 * Math.cos(midAngle);
              const ty = cy + radius * 0.64 * Math.sin(midAngle);
              const textRotate = i * sliceAngle + sliceAngle / 2;
              const short = label.length > 11 ? `${label.slice(0, 10)}…` : label;

              // Small inner brass pin at each slice divider on the rim
              const pinX = cx + (radius - 2) * Math.cos(startAngle);
              const pinY = cy + (radius - 2) * Math.sin(startAngle);
              const isHighlighted = batchWinners.includes(label);

              return (
                <g key={`${label}-${i}`}>
                  <path
                    d={`M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`}
                    fill={isHighlighted ? '#f5b82e' : fill}
                    stroke="#1a1917"
                    strokeWidth="2"
                  />
                  <text
                    x={tx}
                    y={ty}
                    fill={isHighlighted ? '#1a1917' : textColor}
                    fontSize={students.length > 16 ? '8.5' : students.length > 11 ? '10' : '11.5'}
                    fontWeight="800"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${textRotate > 90 && textRotate < 270 ? textRotate + 180 : textRotate}, ${tx}, ${ty})`}
                  >
                    {short}
                  </text>
                  <circle cx={pinX} cy={pinY} r={2.6} fill="#faf8f3" stroke="#1a1917" strokeWidth="1" />
                </g>
              );
            })}

            {/* Depth shading & decorative inner rings */}
            <circle cx={cx} cy={cy} r={radius} fill="url(#wheelSheen)" pointerEvents="none" />
            <circle
              cx={cx}
              cy={cy}
              r="46"
              fill="none"
              stroke="rgba(255,255,255,0.4)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <circle cx={cx} cy={cy} r="36" fill="url(#wheelBrass)" stroke="#1a1917" strokeWidth="2.5" />
            <circle cx={cx} cy={cy} r="28" fill="#faf8f3" stroke="#1a1917" strokeWidth="2.2" />
          </svg>

          {/* Clickable center spin button */}
          <button
            type="button"
            onClick={spin}
            disabled={spinning || students.length < 2}
            aria-label="Nhấn tâm vòng quay để quay"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[58px] h-[58px] sm:w-16 sm:h-16 rounded-full bg-accent hover:bg-accent-hover disabled:opacity-65 border-2 border-ink text-white text-[11px] font-extrabold tracking-wider shadow-md cursor-pointer transition-transform active:scale-95"
          >
            {spinning ? '•••' : 'QUAY'}
          </button>
        </div>
        )}

        {/* Duration & Pick Count controls */}
        <div className="mt-4 w-full max-w-md rounded-xl border border-hairline bg-surface px-4 py-3 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label htmlFor="wheel-duration-input" className="text-ink-muted whitespace-nowrap">
              Thời gian quay (giây):
            </label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={1}
                max={20}
                value={Math.min(20, spinDurationSec)}
                disabled={spinning}
                aria-label="Thanh kéo thời gian quay"
                onChange={(e) => setSpinDurationSec(Number(e.target.value))}
                className="w-28 accent-accent cursor-pointer"
              />
              <input
                id="wheel-duration-input"
                type="number"
                min={1}
                max={30}
                value={spinDurationSec}
                disabled={spinning}
                onChange={(e) =>
                  setSpinDurationSec(clampDurationSeconds(Number(e.target.value) || 4, 1, 30))
                }
                className="w-14 rounded-md border border-hairline bg-paper px-1.5 py-1 font-mono text-center font-semibold text-ink"
              />
            </div>
          </div>

          <PickCountControl
            id="wheel-pick-count"
            value={pickCount}
            max={Math.max(1, students.length - 1)}
            disabled={spinning}
            onChange={setPickCount}
          />
        </div>

        <button
          type="button"
          onClick={spin}
          disabled={spinning || students.length < 2}
          className="mt-4 inline-flex items-center gap-2 px-8 py-3 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-55 text-white font-semibold cursor-pointer transition-colors"
        >
          <Disc3 className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
          <span>
            {spinning
              ? batchTarget > 1
                ? `Đang quay (${batchWinners.length}/${batchTarget})...`
                : 'Đang quay...'
              : pickCount > 1
                ? `Quay chọn ${Math.min(pickCount, students.length)} bạn`
                : 'Quay chọn tên'}
          </span>
        </button>

        <div className="mt-4 min-h-14 w-full max-w-md text-center">
          {batchWinners.length > 0 ? (
            <div
              data-testid="wheel-winner-banner"
              className="animate-pop-in rounded-xl border border-hairline bg-surface px-5 py-3"
            >
              <span className="text-xs text-ink-muted block mb-1">
                {batchWinners.length === 1 && batchTarget === 1
                  ? 'Học sinh được chọn'
                  : `Kết quả (${batchWinners.length}/${batchTarget} bạn)`}
              </span>
              {batchWinners.length === 1 && batchTarget === 1 ? (
                <span className="font-display text-2xl font-bold text-accent">{batchWinners[0]}</span>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
                  {batchWinners.map((name, i) => (
                    <span
                      key={`${name}-${i}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-paper px-3 py-1 text-sm font-bold text-ink"
                    >
                      <span className="font-mono text-xs text-accent">#{i + 1}</span>
                      <span>{name}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-ink-muted">Nhấn nút hoặc tâm vòng quay để chọn ngẫu nhiên.</p>
          )}
        </div>

        {winnerHistory.length > 0 && (
          <div className="mt-3 w-full max-w-md rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs text-ink-muted text-center">
            <span className="font-semibold text-ink mr-1.5">Lịch sử:</span>
            <span>{winnerHistory.join(' · ')}</span>
          </div>
        )}
      </div>

      <div className="lg:col-span-5">
        <RosterEditor
          students={students}
          onChangeStudents={handleRosterChange}
          disabled={spinning}
          removeWinnerAfterRound={removeWinner}
          onToggleRemoveWinner={setRemoveWinner}
        />
      </div>
    </div>
  );
}

/* 2. THẢ BI PLINKO CHỌN TÊN */
export function ClassroomBallDropGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [students, setStudents] = useState<string[]>(() => loadClassroomRoster());
  const [removeWinner, setRemoveWinner] = useState(false);
  const [pickCount, setPickCount] = useState(1);
  const [speedMode, setSpeedMode] = useState<'slow' | 'normal' | 'fast'>('normal');
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [drop3DTrigger, setDrop3DTrigger] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'dropping' | 'done'>('idle');
  const [batchWinners, setBatchWinners] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [dropX, setDropX] = useState(320);
  const [rounds, setRounds] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ballRef = useRef({x: 320, y: 26, vx: 0, vy: 0, active: false});
  const trailRef = useRef<Array<{x: number; y: number}>>([]);
  const pegGlowRef = useRef<Map<number, number>>(new Map());
  const winBinRef = useRef<number | null>(null);
  const studentsRef = useRef(students);
  studentsRef.current = students;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const roundsRef = useRef(rounds);
  roundsRef.current = rounds;
  const pickCountRef = useRef(pickCount);
  pickCountRef.current = pickCount;
  const speedModeRef = useRef(speedMode);
  speedModeRef.current = speedMode;
  const batchRef = useRef<string[]>([]);
  const batchTargetRef = useRef(1);
  const startedRef = useRef(false);
  const dropTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (dropTimerRef.current !== null) window.clearTimeout(dropTimerRef.current);
    };
  }, []);

  const handleRosterChange = (next: string[]) => {
    setStudents(next);
    saveClassroomRoster(next);
  };

  const launchOneBall = useCallback(
    (originX: number) => {
      const startX = Math.max(90, Math.min(550, originX + (Math.random() - 0.5) * 32));
      ballRef.current = {
        x: startX,
        y: 26,
        vx: (Math.random() - 0.5) * 52,
        vy: 20,
        active: true,
      };
      trailRef.current = [];
      winBinRef.current = null;
      setPhase('dropping');
      playSound('click', mutedRef.current);
    },
    [],
  );

  const dropBall = useCallback(() => {
    if (ballRef.current.active || studentsRef.current.length < 2) return;
    if (dropTimerRef.current !== null) {
      window.clearTimeout(dropTimerRef.current);
      dropTimerRef.current = null;
    }

    let activeList = studentsRef.current;
    if (phase === 'done' && removeWinner && batchRef.current.length > 0 && activeList.length > 2) {
      const remaining = activeList.filter((s) => !batchRef.current.includes(s));
      if (remaining.length >= 2) {
        activeList = remaining;
        setStudents(activeList);
        saveClassroomRoster(activeList);
        studentsRef.current = activeList;
      }
    }

    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    const target = Math.max(1, Math.min(pickCountRef.current, activeList.length));
    batchTargetRef.current = target;
    batchRef.current = [];
    setBatchWinners([]);
    if (viewMode === '3d') {
      setPhase('dropping');
      setDrop3DTrigger((n) => n + 1);
    } else {
      launchOneBall(dropX);
    }
  }, [dropX, launchOneBall, onPlayStart, phase, removeWinner, viewMode]);

  const handlePlinko3DLand = useCallback(
    (chosenRaw: string) => {
      const list = studentsRef.current;
      let chosen = chosenRaw;
      if (batchRef.current.includes(chosen) && batchRef.current.length < list.length) {
        chosen = list.find((s) => !batchRef.current.includes(s)) ?? chosenRaw;
      }
      batchRef.current = [...batchRef.current, chosen];
      setBatchWinners(batchRef.current);
      setHistory((prev) => [chosen, ...prev].slice(0, 10));
      if (batchRef.current.length < batchTargetRef.current && batchRef.current.length < list.length) {
        playSound('coin', mutedRef.current);
        dropTimerRef.current = window.setTimeout(() => {
          setDrop3DTrigger((n) => n + 1);
        }, 620);
      } else {
        setPhase('done');
        const next = roundsRef.current + 1;
        setRounds(next);
        onScore(next, 'higher');
        playSound('win', mutedRef.current);
      }
    },
    [onScore],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const rows = 7;
    const pegs: Array<{x: number; y: number}> = [];
    for (let r = 0; r < rows; r++) {
      const cols = 7 + (r % 2);
      const spacing = 68;
      const startX = W / 2 - ((cols - 1) * spacing) / 2;
      for (let c = 0; c < cols; c++) {
        pegs.push({x: startX + c * spacing, y: 82 + r * 42});
      }
    }

    let rafId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const timeScale =
        speedModeRef.current === 'slow' ? 0.65 : speedModeRef.current === 'fast' ? 1.45 : 1;
      const dt = rawDt * timeScale;

      const list = studentsRef.current;
      const binCount = Math.max(2, list.length);
      const binW = (W - 40) / binCount;
      const binTop = H - 68;

      const b = ballRef.current;
      if (b.active) {
        b.vy += 680 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        trailRef.current.push({x: b.x, y: b.y});
        if (trailRef.current.length > 14) trailRef.current.shift();

        if (b.x < 28) {
          b.x = 28;
          b.vx = Math.abs(b.vx) * 0.78;
        } else if (b.x > W - 28) {
          b.x = W - 28;
          b.vx = -Math.abs(b.vx) * 0.78;
        }

        const ballR = 11;
        const pegR = 5.5;
        pegs.forEach((p, pIdx) => {
          const dx = b.x - p.x;
          const dy = b.y - p.y;
          const dist = Math.hypot(dx, dy);
          const minDist = ballR + pegR;
          if (dist > 0 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            b.x = p.x + nx * minDist;
            b.y = p.y + ny * minDist;
            const dot = b.vx * nx + b.vy * ny;
            b.vx = (b.vx - 2 * dot * nx) * 0.72 + (Math.random() - 0.5) * 34;
            b.vy = (b.vy - 2 * dot * ny) * 0.65;
            pegGlowRef.current.set(pIdx, 1);
            playSound('tick', mutedRef.current, 0.95 + Math.random() * 0.25);
          }
        });

        if (b.y >= binTop + 14) {
          b.active = false;
          let idx = Math.max(0, Math.min(binCount - 1, Math.floor((b.x - 20) / binW)));
          let chosen = list[idx] ?? list[0];

          // Avoid duplicate within the same multi-pick round
          if (batchRef.current.includes(chosen) && batchRef.current.length < list.length) {
            const unpickedIdx = list.findIndex((s) => !batchRef.current.includes(s));
            if (unpickedIdx >= 0) {
              idx = unpickedIdx;
              chosen = list[unpickedIdx];
            }
          }

          winBinRef.current = idx;
          batchRef.current = [...batchRef.current, chosen];
          setBatchWinners(batchRef.current);
          setHistory((prev) => [chosen, ...prev].slice(0, 10));

          if (batchRef.current.length < batchTargetRef.current && batchRef.current.length < list.length) {
            playSound('coin', mutedRef.current);
            dropTimerRef.current = window.setTimeout(() => {
              launchOneBall(120 + Math.random() * 400);
            }, 620);
          } else {
            setPhase('done');
            const next = roundsRef.current + 1;
            setRounds(next);
            onScore(next, 'higher');
            playSound('win', mutedRef.current);
          }
        }
      }

      // Decay peg glow rings
      for (const [k, v] of pegGlowRef.current.entries()) {
        const nextVal = v - rawDt * 2.8;
        if (nextVal <= 0) pegGlowRef.current.delete(k);
        else pegGlowRef.current.set(k, nextVal);
      }

      // Draw warm vivid board gradient
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#fdfbf7');
      bg.addColorStop(1, '#ede7db');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle vertical guide line from drop position when idle
      if (phase === 'idle') {
        ctx.strokeStyle = 'rgba(224,70,38,0.28)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dropX, 38);
        ctx.lineTo(dropX, binTop);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Pegs with flash rings
      pegs.forEach((p, pIdx) => {
        const glow = pegGlowRef.current.get(pIdx) ?? 0;
        if (glow > 0) {
          ctx.strokeStyle = `rgba(224,70,38,${(glow * 0.85).toFixed(2)})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 7 + (1 - glow) * 11, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = glow > 0 ? '#e04626' : '#2c3a4b';
        ctx.beginPath();
        ctx.arc(p.x, p.y, glow > 0 ? 6.5 : 5.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Bottom bins
      for (let i = 0; i < binCount; i++) {
        const bx = 20 + i * binW;
        const nm = list[i] || '';
        const fill = WHEEL_COLORS[i % WHEEL_COLORS.length];
        const isWin = winBinRef.current === i || batchRef.current.includes(nm);
        ctx.fillStyle = isWin ? '#f5b82e' : fill;
        ctx.strokeStyle = isWin ? '#e04626' : '#1a1917';
        ctx.lineWidth = isWin ? 3.5 : 2;
        ctx.beginPath();
        ctx.roundRect(bx + 2, isWin ? binTop - 6 : binTop, binW - 4, isWin ? 60 : 54, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isWin ? '#1a1917' : getContrastText(fill);
        ctx.font = `700 ${binCount > 10 ? 10 : 12}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const clipped = nm.length > 7 ? `${nm.slice(0, 6)}…` : nm;
        ctx.fillText(clipped, bx + binW / 2, binTop + 27);
      }

      // Motion trail
      trailRef.current.forEach((pt, idx) => {
        const frac = (idx + 1) / trailRef.current.length;
        ctx.fillStyle = `rgba(224,70,38,${(frac * 0.35).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4 + frac * 6, 0, Math.PI * 2);
        ctx.fill();
      });

      // Ball
      const drawX = b.active || phase === 'done' ? b.x : dropX;
      const drawY = b.active || phase === 'done' ? b.y : 26;
      ctx.fillStyle = '#e04626';
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(drawX, drawY, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(drawX - 3.5, drawY - 3.5, 3.2, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [dropX, launchOneBall, onScore, phase, viewMode]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
      <div className="lg:col-span-8 flex flex-col gap-3">
        <div className="flex flex-col gap-2.5 rounded-xl border border-hairline bg-surface px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={dropBall}
                disabled={phase === 'dropping' || students.length < 2}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-55 text-white text-sm font-semibold cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {phase === 'dropping'
                    ? batchTargetRef.current > 1
                      ? `Đang thả (${batchWinners.length}/${batchTargetRef.current})...`
                      : 'Bóng đang rơi...'
                    : pickCount > 1
                      ? `Thả bi chọn ${Math.min(pickCount, students.length)} bạn`
                      : 'Thả bi Plinko'}
                </span>
              </button>
              <div className="inline-flex rounded-lg border border-hairline bg-surface-muted p-0.5 text-xs">
                {(['3d', '2d'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={phase === 'dropping'}
                    onClick={() => {
                      setPhase('idle');
                      setViewMode(m);
                    }}
                    className={`px-2.5 py-1 rounded-md font-semibold uppercase cursor-pointer disabled:opacity-50 ${
                      viewMode === m ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
              <div className="flex items-center gap-1">
                <span>Tốc độ:</span>
                {(
                  [
                    {id: 'slow', label: 'Chậm'},
                    {id: 'normal', label: 'Vừa'},
                    {id: 'fast', label: 'Nhanh'},
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={phase === 'dropping'}
                    onClick={() => setSpeedMode(m.id)}
                    className={`px-2 py-0.5 rounded font-medium cursor-pointer ${
                      speedMode === m.id ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <label htmlFor="plinko-drop-x">Vị trí thả:</label>
                <input
                  id="plinko-drop-x"
                  type="range"
                  min={100}
                  max={540}
                  value={dropX}
                  disabled={phase === 'dropping'}
                  onChange={(e) => setDropX(Number(e.target.value))}
                  className="w-24 accent-accent cursor-pointer"
                />
              </div>
            </div>
          </div>

          <PickCountControl
            id="plinko-pick-count"
            value={pickCount}
            max={Math.max(1, students.length - 1)}
            disabled={phase === 'dropping'}
            onChange={setPickCount}
          />
        </div>

        <div className="relative rounded-2xl overflow-hidden border border-hairline bg-surface shadow-xs">
          {viewMode === '3d' ? (
            <Plinko3DStage
              students={students}
              highlightNames={batchWinners}
              dropTrigger={drop3DTrigger}
              dropXRatio={(dropX - 100) / 440}
              speedMode={speedMode}
              muted={muted}
              onLandResult={handlePlinko3DLand}
              onRequestDrop={dropBall}
            />
          ) : (
            <canvas
              ref={canvasRef}
              width={640}
              height={440}
              onClick={(e) => {
                if (phase === 'dropping') return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 640;
                setDropX(Math.round(Math.max(100, Math.min(540, x))));
              }}
              className="w-full h-auto block cursor-crosshair"
            />
          )}
          {batchWinners.length > 0 && phase === 'done' && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[92%] bg-paper border-2 border-ink rounded-xl px-5 py-2.5 shadow-lg text-center animate-pop-in">
              <span className="text-[11px] uppercase tracking-wider text-ink-muted block">
                {batchWinners.length === 1 ? 'Bóng rơi vào ô' : `Đã chọn ${batchWinners.length} bạn`}
              </span>
              <span className="font-display text-lg sm:text-xl font-bold text-accent">
                {batchWinners.join(' · ')}
              </span>
            </div>
          )}
        </div>

        {history.length > 0 && (
          <div className="rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs text-ink-muted">
            <span className="font-semibold text-ink mr-1.5">Lượt trước:</span>
            <span>{history.join(' · ')}</span>
          </div>
        )}
      </div>

      <div className="lg:col-span-4">
        <RosterEditor
          students={students}
          onChangeStudents={handleRosterChange}
          disabled={phase === 'dropping'}
          removeWinnerAfterRound={removeWinner}
          onToggleRemoveWinner={setRemoveWinner}
        />
      </div>
    </div>
  );
}

/* 3. MÁY GẮP THÚ LỚP HỌC */
export function ClassroomClawMachineGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [students, setStudents] = useState<string[]>(() => loadClassroomRoster());
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [grabTrigger3D, setGrabTrigger3D] = useState(0);
  const [removeWinner, setRemoveWinner] = useState(false);
  const [grabDurationSec, setGrabDurationSec] = useState(2);
  const [pickCount, setPickCount] = useState(1);
  const [craneX, setCraneX] = useState(50);
  const [clawState, setClawState] = useState<'idle' | 'down' | 'up' | 'revealed'>('idle');
  const [grabbedName, setGrabbedName] = useState<string | null>(null);
  const [batchWinners, setBatchWinners] = useState<string[]>([]);
  const [batchTarget, setBatchTarget] = useState(1);
  const [rounds, setRounds] = useState(0);

  const startedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const roundsRef = useRef(rounds);
  roundsRef.current = rounds;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const studentsRef = useRef(students);
  studentsRef.current = students;

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const handleRosterChange = (next: string[]) => {
    clearTimers();
    setClawState('idle');
    setStudents(next);
    saveClassroomRoster(next);
  };

  const runGrabStep = useCallback(
    (pool: string[], targetTotal: number, pickedSoFar: string[], randomPos: boolean) => {
      if (pool.length === 0) return;
      if (randomPos) {
        setCraneX(15 + Math.floor(Math.random() * 70));
      }
      const baseMs = Math.round(clampDurationSeconds(grabDurationSec, 1, 15) * 1000);
      const stepMs = pickedSoFar.length === 0 ? baseMs : Math.max(900, Math.min(baseMs, 1800));
      const picked = pool[Math.floor(Math.random() * pool.length)];
      setGrabbedName(picked);
      setGrabTrigger3D((t) => t + 1);
      setClawState('down');
      playSound('whoosh', mutedRef.current);

      const upTimer = window.setTimeout(() => {
        setClawState('up');
        playSound('pop', mutedRef.current);

        const doneTimer = window.setTimeout(() => {
          const nextPicked = [...pickedSoFar, picked];
          setBatchWinners(nextPicked);
          const nextPool = pool.filter((s) => s !== picked);

          if (nextPicked.length < targetTotal && nextPool.length > 0) {
            playSound('coin', mutedRef.current);
            const nextStepTimer = window.setTimeout(() => {
              runGrabStep(nextPool, targetTotal, nextPicked, true);
            }, 520);
            timersRef.current.push(nextStepTimer);
          } else {
            setClawState('revealed');
            const nextRound = roundsRef.current + 1;
            setRounds(nextRound);
            onScore(nextRound, 'higher');
            playSound('win', mutedRef.current);
          }
        }, Math.round(stepMs * 0.5));
        timersRef.current.push(doneTimer);
      }, Math.round(stepMs * 0.5));
      timersRef.current.push(upTimer);
    },
    [grabDurationSec, onScore],
  );

  const triggerGrab = useCallback(
    (randomPos = false) => {
      if (clawState === 'down' || clawState === 'up' || students.length < 2) return;
      clearTimers();

      let activePool = studentsRef.current;
      if (clawState === 'revealed' && removeWinner && batchWinners.length > 0 && activePool.length > 2) {
        const remaining = activePool.filter((s) => !batchWinners.includes(s));
        if (remaining.length >= 2) {
          activePool = remaining;
          setStudents(activePool);
          saveClassroomRoster(activePool);
          studentsRef.current = activePool;
        }
      }

      if (!startedRef.current) {
        startedRef.current = true;
        onPlayStart();
      }

      const target = Math.max(1, Math.min(pickCount, activePool.length));
      setBatchTarget(target);
      setBatchWinners([]);
      runGrabStep(activePool, target, [], randomPos);
    },
    [clawState, students.length, removeWinner, batchWinners, pickCount, onPlayStart, runGrabStep],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (clawState !== 'idle' && clawState !== 'revealed') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        setCraneX((x) => Math.max(12, x - 8));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setCraneX((x) => Math.min(88, x + 8));
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        triggerGrab(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [clawState, triggerGrab]);

  const busy = clawState === 'down' || clawState === 'up';
  const cableH = clawState === 'down' ? 175 : clawState === 'up' ? 55 : 48;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
      <div className="lg:col-span-8 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                viewMode === '3d' ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Chế độ 3D
            </button>
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                viewMode === '2d' ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Chế độ 2D
            </button>
          </div>
          {busy && batchTarget > 1 && (
            <span className="text-xs font-semibold text-accent tabular-nums">
              Đã gắp: {batchWinners.length}/{batchTarget}
            </span>
          )}
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-3 sm:p-4 shadow-xs">
          {viewMode === '3d' ? (
            <div className="relative">
              <Claw3DStage
                students={students}
                clawXRatio={craneX / 100}
                grabTrigger={grabTrigger3D}
                pickedNameHint={grabbedName}
                muted={muted}
                onGrabResult={() => {}}
              />
              {clawState === 'revealed' && batchWinners.length > 0 && (
                <div className="absolute inset-0 bg-[#0f172a]/35 rounded-2xl flex items-center justify-center p-4">
                  <div className="bg-surface border border-hairline rounded-2xl px-7 py-5 max-w-sm w-full text-center shadow-xl animate-pop-in">
                    <Trophy className="w-8 h-8 text-accent mx-auto mb-2" />
                    <p className="text-xs font-medium text-ink-muted">
                      {batchWinners.length === 1
                        ? 'Đã chọn được'
                        : `Đã chọn ${batchWinners.length} bạn`}
                    </p>
                    {batchWinners.length === 1 ? (
                      <p className="font-display text-3xl font-bold text-ink mt-1">{batchWinners[0]}</p>
                    ) : (
                      <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
                        {batchWinners.map((n, i) => (
                          <span
                            key={`${n}-${i}`}
                            className="rounded-lg border border-hairline bg-paper px-3 py-1 text-sm font-bold text-ink"
                          >
                            {n}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border-2 border-ink bg-[#d84a36] p-3">
              {/* Glass cabinet */}
              <div className="relative h-[300px] rounded-xl border-2 border-ink bg-gradient-to-b from-[#e4f2f8] to-[#cde5f0] overflow-hidden">
                <div className="absolute top-3 left-4 right-4 h-2 rounded-full bg-[#2c3a4b]" />
                <div className="pointer-events-none absolute -top-10 left-8 w-20 h-[420px] rotate-[18deg] bg-white/25" />

            {/* Aiming target beam straight below trolley */}
            <div
              className="pointer-events-none absolute top-6 bottom-0 w-0.5 -translate-x-1/2 border-l-2 border-dashed border-accent/45 transition-all duration-300"
              style={{left: `${craneX}%`}}
            />

            {/* Moving trolley & claw */}
            <div
              className="absolute top-2 -translate-x-1/2 flex flex-col items-center transition-all duration-300"
              style={{left: `${craneX}%`}}
            >
              <div className="w-10 h-5 rounded-md bg-amber-300 border-2 border-ink" />
              <div
                className="w-1 bg-ink transition-all duration-500"
                style={{height: `${cableH}px`}}
              />
              <svg width="46" height="30" viewBox="0 0 46 30" className="-mt-1">
                <path
                  d={
                    clawState === 'up'
                      ? 'M23 2 L10 18 L18 26 M23 2 L36 18 L28 26'
                      : 'M23 2 L6 16 L12 27 M23 2 L40 16 L34 27'
                  }
                  fill="none"
                  stroke="#1a1917"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {(clawState === 'up' || clawState === 'revealed') && grabbedName && (
                <div className="-mt-4 px-3 py-1.5 rounded-full bg-amber-300 border-2 border-ink font-display font-bold text-xs text-ink shadow-sm">
                  {grabbedName}
                </div>
              )}
            </div>

            {/* Progress pill while grabbing multiple */}
            {busy && batchTarget > 1 && (
              <div className="absolute top-3 right-3 rounded-lg bg-ink/85 text-white px-3 py-1 text-xs font-semibold">
                Đã gắp: {batchWinners.length}/{batchTarget}
              </div>
            )}

            {/* Capsule pile at bottom */}
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap justify-center gap-1.5">
              {students.slice(0, 18).map((s, idx) => {
                const isPicked = batchWinners.includes(s);
                return (
                  <div
                    key={`${s}-${idx}`}
                    className={`px-2.5 py-1.5 rounded-full border-2 border-ink text-[11px] font-bold shadow-xs transition-transform ${
                      isPicked ? 'scale-105 ring-2 ring-amber-300' : ''
                    }`}
                    style={{
                      backgroundColor: isPicked ? '#f5b82e' : WHEEL_COLORS[idx % WHEEL_COLORS.length],
                      color: isPicked ? '#1a1917' : getContrastText(WHEEL_COLORS[idx % WHEEL_COLORS.length]),
                    }}
                  >
                    {s.length > 9 ? `${s.slice(0, 8)}…` : s}
                  </div>
                );
              })}
            </div>

            {clawState === 'revealed' && batchWinners.length > 0 && (
              <div className="absolute inset-0 bg-ink/45 flex items-center justify-center p-4">
                <div className="bg-paper border-2 border-ink rounded-2xl px-7 py-5 max-w-sm w-full text-center shadow-xl animate-pop-in">
                  <Trophy className="w-8 h-8 text-accent mx-auto mb-2" />
                  <p className="text-xs uppercase tracking-wider text-ink-muted">
                    {batchWinners.length === 1
                      ? 'Gắp trúng viên nang'
                      : `Gắp trúng ${batchWinners.length} bạn`}
                  </p>
                  {batchWinners.length === 1 ? (
                    <p className="font-display text-3xl font-bold text-ink mt-1">{batchWinners[0]}</p>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
                      {batchWinners.map((n, i) => (
                        <span
                          key={`${n}-${i}`}
                          className="rounded-xl border border-hairline bg-surface px-3 py-1 text-sm font-bold text-ink"
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
              </div>
            </div>
          )}

          {/* Arcade control bar */}
          <div className="mt-3 flex flex-col gap-2 bg-paper border border-hairline rounded-xl px-4 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setCraneX((x) => Math.max(12, x - 10))}
                  aria-label="Di chuyển trái"
                  className="p-2 rounded-lg bg-surface border border-ink hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setCraneX((x) => Math.min(88, x + 10))}
                  aria-label="Di chuyển phải"
                  className="p-2 rounded-lg bg-surface border border-ink hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1 text-xs ml-1">
                  <label htmlFor="claw-dur-input" className="text-ink-muted">
                    Giây:
                  </label>
                  <input
                    id="claw-dur-input"
                    type="number"
                    min={1}
                    max={15}
                    value={grabDurationSec}
                    disabled={busy}
                    onChange={(e) =>
                      setGrabDurationSec(clampDurationSeconds(Number(e.target.value) || 2, 1, 15))
                    }
                    className="w-12 rounded border border-hairline bg-paper px-1 py-1 font-mono text-center text-ink"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => triggerGrab(false)}
                  className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {busy
                    ? 'Đang gắp...'
                    : pickCount > 1
                      ? `Gắp ${Math.min(pickCount, students.length)} bạn`
                      : 'Thả càng gắp'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => triggerGrab(true)}
                  className="px-3 py-2 rounded-lg bg-ink text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Gắp ngẫu nhiên
                </button>
              </div>
            </div>

            <PickCountControl
              id="claw-pick-count"
              value={pickCount}
              max={Math.max(1, students.length - 1)}
              disabled={busy}
              onChange={setPickCount}
            />
          </div>
        </div>
      </div>

      <div className="lg:col-span-4">
        <RosterEditor
          students={students}
          onChangeStudents={handleRosterChange}
          disabled={busy}
          removeWinnerAfterRound={removeWinner}
          onToggleRemoveWinner={setRemoveWinner}
        />
      </div>
    </div>
  );
}

/* 4. CÂU CÁ CHỌN TÊN (Có bong bóng nước, ngắm khóa mục tiêu dưới hồ, thời gian câu & số lượng chọn) */
interface FishEntity {
  name: string;
  x: number;
  y: number;
  vx: number;
  color: string;
  phase: number;
  caught: boolean;
}

interface WaterBubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  drift: number;
}

export function ClassroomFishingGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [students, setStudents] = useState<string[]>(() => loadClassroomRoster());
  const [removeWinner, setRemoveWinner] = useState(false);
  const [fishDurationSec, setFishDurationSec] = useState(2.5);
  const [pickCount, setPickCount] = useState(1);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [cast3DTrigger, setCast3DTrigger] = useState(0);
  const [fishingState, setFishingState] = useState<'idle' | 'aiming' | 'reeling' | 'caught'>('idle');
  const [batchWinners, setBatchWinners] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [rounds, setRounds] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fishesRef = useRef<FishEntity[]>([]);
  const bubblesRef = useRef<WaterBubble[]>(
    Array.from({length: 18}, (_, i) => ({
      x: 40 + ((i * 39) % 580),
      y: 110 + ((i * 53) % 300),
      r: 2.5 + (i % 4) * 1.4,
      vy: 18 + (i % 3) * 10,
      drift: Math.random() * Math.PI * 2,
    })),
  );
  const hookXRef = useRef(330);
  const hookYRef = useRef(38);
  const stateRef = useRef<'idle' | 'aiming' | 'reeling' | 'caught'>('idle');
  const aimTimerRef = useRef(0);
  const aimDurationRef = useRef(1.2);
  const targetFishRef = useRef<FishEntity | null>(null);
  const batchRef = useRef<string[]>([]);
  const batchTargetRef = useRef(1);
  const recastTimerRef = useRef<number | null>(null);
  const splashesRef = useRef<Array<{x: number; y: number; vx: number; vy: number; r: number; alpha: number}>>([]);
  const ripplesRef = useRef<Array<{x: number; rx: number; alpha: number}>>([]);
  const biteStageRef = useRef(0);
  const breachDoneRef = useRef(false);

  const fishDurationRef = useRef(fishDurationSec);
  fishDurationRef.current = fishDurationSec;
  const studentsRef = useRef(students);
  studentsRef.current = students;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const roundsRef = useRef(rounds);
  roundsRef.current = rounds;
  const startedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (recastTimerRef.current !== null) window.clearTimeout(recastTimerRef.current);
    };
  }, []);

  const rebuildFishes = useCallback((list: string[]) => {
    fishesRef.current = list.map((name, i) => ({
      name,
      x: 70 + ((i * 117) % 520),
      y: 135 + ((i * 43) % 235),
      vx: (i % 2 === 0 ? 1 : -1) * (38 + (i % 4) * 13),
      color: WHEEL_COLORS[i % WHEEL_COLORS.length],
      phase: Math.random() * Math.PI * 2,
      caught: false,
    }));
  }, []);

  useEffect(() => {
    rebuildFishes(students);
  }, [students, rebuildFishes]);

  const handleRosterChange = (next: string[]) => {
    if (recastTimerRef.current !== null) window.clearTimeout(recastTimerRef.current);
    stateRef.current = 'idle';
    setFishingState('idle');
    setBatchWinners([]);
    batchRef.current = [];
    setStudents(next);
    saveClassroomRoster(next);
  };

  const beginNextCast = useCallback(() => {
    const uncaught = fishesRef.current.filter((f) => !f.caught);
    if (uncaught.length === 0) return;
    const chosen = uncaught[Math.floor(Math.random() * uncaught.length)];
    targetFishRef.current = chosen;
    aimTimerRef.current = 0;
    biteStageRef.current = 0;
    breachDoneRef.current = false;
    const safeDur = clampDurationSeconds(fishDurationRef.current, 1, 15);
    aimDurationRef.current = Math.max(0.55, Math.min(safeDur * 0.6, batchRef.current.length === 0 ? safeDur * 0.6 : 1.1));
    stateRef.current = 'aiming';
    setFishingState('aiming');
    playSound('whoosh', mutedRef.current);
  }, []);

  const castLine = () => {
    if (stateRef.current === 'aiming' || stateRef.current === 'reeling' || students.length < 2) {
      return;
    }
    if (recastTimerRef.current !== null) {
      window.clearTimeout(recastTimerRef.current);
      recastTimerRef.current = null;
    }

    let activeList = students;
    if (stateRef.current === 'caught' && removeWinner && batchRef.current.length > 0 && students.length > 2) {
      const remaining = students.filter((s) => !batchRef.current.includes(s));
      if (remaining.length >= 2) {
        activeList = remaining;
        setStudents(activeList);
        saveClassroomRoster(activeList);
        studentsRef.current = activeList;
        rebuildFishes(activeList);
      }
    } else {
      for (const f of fishesRef.current) f.caught = false;
    }

    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    batchRef.current = [];
    batchTargetRef.current = Math.max(1, Math.min(pickCount, activeList.length));
    setBatchWinners([]);
    if (viewMode === '3d') {
      stateRef.current = 'aiming';
      setFishingState('aiming');
      setCast3DTrigger((n) => n + 1);
    } else {
      beginNextCast();
    }
  };

  const handleFish3DCatch = useCallback(
    (caughtName: string) => {
      batchRef.current = [...batchRef.current, caughtName];
      setBatchWinners(batchRef.current);
      setHistory((prev) => [caughtName, ...prev].slice(0, 10));
      if (batchRef.current.length < batchTargetRef.current && batchRef.current.length < studentsRef.current.length) {
        playSound('coin', mutedRef.current);
        recastTimerRef.current = window.setTimeout(() => {
          setCast3DTrigger((n) => n + 1);
        }, 620);
      } else {
        stateRef.current = 'caught';
        setFishingState('caught');
        const next = roundsRef.current + 1;
        setRounds(next);
        onScore(next, 'higher');
        playSound('win', mutedRef.current);
      }
    },
    [onScore],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let last = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      // Update rising water bubbles
      for (const b of bubblesRef.current) {
        b.y -= b.vy * dt;
        b.drift += dt * 1.8;
        b.x += Math.sin(b.drift) * 8 * dt;
        if (b.y < 92) {
          b.y = H - 8;
          b.x = 36 + Math.random() * (W - 72);
        }
      }

      const fishes = fishesRef.current;
      for (const f of fishes) {
        if (f.caught) continue;
        f.phase += dt * 5;
        f.x += f.vx * dt;
        if (f.x < 52) {
          f.x = 52;
          f.vx = Math.abs(f.vx);
        } else if (f.x > W - 52) {
          f.x = W - 52;
          f.vx = -Math.abs(f.vx);
        }
      }

      const spawn2DSplash = (sx: number, intensity = 1) => {
        const drops = Math.round(14 * intensity);
        for (let i = 0; i < drops; i++) {
          const ang = -Math.PI * (0.12 + Math.random() * 0.76);
          const spd = (80 + Math.random() * 145) * intensity;
          splashesRef.current.push({
            x: sx + (Math.random() - 0.5) * 14,
            y: 86,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 2.2 + Math.random() * 3.2,
            alpha: 0.95,
          });
        }
        ripplesRef.current.push({x: sx, rx: 10, alpha: 0.9});
      };

      // Update splash droplets & surface ripples
      splashesRef.current = splashesRef.current.filter((s) => {
        s.vy += 420 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.alpha -= 1.45 * dt;
        return s.alpha > 0.05 && s.y <= 112;
      });
      ripplesRef.current = ripplesRef.current.filter((r) => {
        r.rx += 72 * dt;
        r.alpha -= 1.1 * dt;
        return r.alpha > 0.05;
      });

      // Aiming phase: sonar reticle moves onto the target fish & triggers bite tug
      let tension = 0;
      if (stateRef.current === 'aiming' && targetFishRef.current) {
        const tf = targetFishRef.current;
        aimTimerRef.current += dt;
        const p = Math.min(1, aimTimerRef.current / aimDurationRef.current);
        const biting = p > 0.5;
        const jerkX = biting ? Math.sin(now * 0.032) * 10 : 0;
        const jerkY = biting ? Math.cos(now * 0.028) * 7 : 0;
        hookXRef.current += (tf.x + jerkX - hookXRef.current) * Math.min(1, dt * 10);
        hookYRef.current += (tf.y + jerkY - hookYRef.current) * Math.min(1, dt * 8);

        if (p > 0.52 && biteStageRef.current === 0) {
          biteStageRef.current = 1;
          spawn2DSplash(hookXRef.current, 0.85);
          playSound('pop', mutedRef.current);
        } else if (p > 0.8 && biteStageRef.current === 1) {
          biteStageRef.current = 2;
          spawn2DSplash(hookXRef.current, 1.0);
        }
        tension = biting ? 0.72 : 0.15;

        if (p >= 1) {
          tf.caught = true;
          stateRef.current = 'reeling';
          setFishingState('reeling');
          spawn2DSplash(hookXRef.current, 1.25);
          playSound('pop', mutedRef.current);
        }
      } else if (stateRef.current === 'reeling' && targetFishRef.current) {
        const tf = targetFishRef.current;
        const safeDur = clampDurationSeconds(fishDurationRef.current, 1, 15);
        const reelSpeed = Math.max(150, 320 / Math.max(0.8, safeDur * 0.45));
        hookYRef.current -= reelSpeed * dt;
        hookXRef.current += (W / 2 - hookXRef.current) * Math.min(1, dt * 4) + Math.sin(now * 0.03) * 1.4;
        tf.x = hookXRef.current;
        tf.y = hookYRef.current + 12;
        tension = 1.0;

        if (!breachDoneRef.current && hookYRef.current <= 94) {
          breachDoneRef.current = true;
          spawn2DSplash(hookXRef.current, 1.45);
        }

        if (hookYRef.current <= 76) {
          hookYRef.current = 76;
          const caughtName = tf.name;
          targetFishRef.current = null;
          batchRef.current = [...batchRef.current, caughtName];
          setBatchWinners(batchRef.current);
          setHistory((prev) => [caughtName, ...prev].slice(0, 10));

          const uncaughtLeft = fishesRef.current.some((f) => !f.caught);
          if (batchRef.current.length < batchTargetRef.current && uncaughtLeft) {
            playSound('coin', mutedRef.current);
            stateRef.current = 'caught';
            setFishingState('caught');
            recastTimerRef.current = window.setTimeout(() => {
              beginNextCast();
            }, 650);
          } else {
            stateRef.current = 'caught';
            setFishingState('caught');
            const next = roundsRef.current + 1;
            setRounds(next);
            onScore(next, 'higher');
            playSound('win', mutedRef.current);
          }
        }
      }

      // Draw sky + water surface wave + underwater gradient
      ctx.fillStyle = '#e7f4fb';
      ctx.fillRect(0, 0, W, 86);
      const waterGrad = ctx.createLinearGradient(0, 86, 0, H);
      waterGrad.addColorStop(0, '#6dc1e3');
      waterGrad.addColorStop(1, '#296e94');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, 86, W, H - 86);

      // Gentle surface ripples
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let sx = 0; sx <= W; sx += 24) {
        const sy = 86 + Math.sin(now * 0.003 + sx * 0.04) * 3;
        if (sx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // Splash ripple rings on surface
      for (const r of ripplesRef.current) {
        ctx.strokeStyle = `rgba(255,255,255,${r.alpha.toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(r.x, 86, r.rx, r.rx * 0.25, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rising bubbles
      for (const b of bubblesRef.current) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Curved fishing rod reacting to bite tension ("cá giật dây")
      const tugShake = tension > 0.3 ? Math.sin(now * 0.036) * 6 * tension : 0;
      const rodTipX = W * 0.52 + tension * 18 + tugShake * 0.5;
      const rodTipY = 18 + tension * 28 + Math.abs(tugShake);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(W * 0.84, 0);
      ctx.quadraticCurveTo(W * 0.68, 6 + tension * 10, rodTipX, rodTipY);
      ctx.stroke();
      ctx.fillStyle = '#d99b26';
      ctx.beginPath();
      ctx.arc(rodTipX, rodTipY, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Vibrating fishing line & hook
      const endHookY = stateRef.current === 'idle' ? 58 : hookYRef.current;
      const midLineX = (rodTipX + hookXRef.current) / 2 + (tension > 0.3 ? Math.sin(now * 0.055) * 6 * tension : 0);
      const midLineY = (rodTipY + endHookY) / 2 + (1 - tension) * 10;
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(rodTipX, rodTipY);
      ctx.quadraticCurveTo(midLineX, midLineY, hookXRef.current, endHookY);
      ctx.stroke();

      // Bobber at water surface (dips & shakes sharply when fish bites)
      const bobberX = stateRef.current === 'idle' ? W * 0.52 : hookXRef.current;
      const bobberY =
        tension > 0.5 && stateRef.current === 'aiming'
          ? 93 + Math.sin(now * 0.035) * 5
          : 86 + Math.sin(now * 0.005) * 2;
      ctx.fillStyle = '#e04626';
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(bobberX, bobberY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Water splash droplets ("nước bắn")
      for (const s of splashesRef.current) {
        ctx.fillStyle = `rgba(224,247,255,${s.alpha.toFixed(2)})`;
        ctx.strokeStyle = `rgba(41,110,148,${(s.alpha * 0.65).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Fishes
      for (const f of fishes) {
        if (f.caught && f !== targetFishRef.current) continue;
        const dir = f.vx >= 0 ? 1 : -1;
        const fy = f.caught ? f.y : f.y + Math.sin(f.phase) * 3;
        ctx.save();
        ctx.translate(f.x, fy);
        if (f.caught) {
          ctx.rotate(Math.sin(now * 0.035) * 0.35);
        }
        ctx.scale(dir, 1);

        ctx.fillStyle = '#f2cf7e';
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-20, 0);
        ctx.lineTo(-34, -10);
        ctx.lineTo(-34, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#1a1917';
        ctx.beginPath();
        ctx.arc(11, -3, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(f.name.slice(0, 12), f.x, fy + 24);
      }

      // Underwater target reticle & sonar ripple while aiming
      if (stateRef.current === 'aiming') {
        const pulse = Math.sin(now * 0.015) * 4;
        const r = 34 + pulse;
        ctx.save();
        ctx.translate(hookXRef.current, hookYRef.current);
        ctx.strokeStyle = '#ffdf6b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-r - 7, 0);
        ctx.lineTo(-8, 0);
        ctx.moveTo(8, 0);
        ctx.lineTo(r + 7, 0);
        ctx.moveTo(0, -r - 7);
        ctx.lineTo(0, -8);
        ctx.moveTo(0, 8);
        ctx.lineTo(0, r + 7);
        ctx.stroke();
        ctx.restore();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [beginNextCast, onScore, viewMode]);

  const busy = fishingState === 'aiming' || fishingState === 'reeling';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
      <div className="lg:col-span-8 flex flex-col gap-3">
        <div className="flex flex-col gap-2.5 rounded-xl border border-hairline bg-surface px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={castLine}
                disabled={busy || students.length < 2}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-55 text-white text-sm font-semibold cursor-pointer"
              >
                <Anchor className="w-4 h-4" />
                <span>
                  {busy
                    ? batchTargetRef.current > 1
                      ? `Đang câu (${batchWinners.length}/${batchTargetRef.current})...`
                      : 'Đang thả câu...'
                    : pickCount > 1
                      ? `Câu ${Math.min(pickCount, students.length)} bạn`
                      : 'Thả cần câu ngay'}
                </span>
              </button>
              <div className="inline-flex rounded-lg border border-hairline bg-surface-muted p-0.5 text-xs">
                {(['3d', '2d'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      stateRef.current = 'idle';
                      setFishingState('idle');
                      setViewMode(m);
                    }}
                    className={`px-2.5 py-1 rounded-md font-semibold uppercase cursor-pointer disabled:opacity-50 ${
                      viewMode === m ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <label htmlFor="fish-dur-input">Thời gian câu (giây):</label>
              <input
                id="fish-dur-input"
                type="number"
                min={1}
                max={15}
                step={0.5}
                value={fishDurationSec}
                disabled={busy}
                onChange={(e) =>
                  setFishDurationSec(clampDurationSeconds(Number(e.target.value) || 2.5, 1, 15))
                }
                className="w-14 rounded-md border border-hairline bg-paper px-1.5 py-1 font-mono text-center font-semibold text-ink"
              />
            </div>
          </div>

          <PickCountControl
            id="fish-pick-count"
            value={pickCount}
            max={Math.max(1, students.length - 1)}
            disabled={busy}
            onChange={setPickCount}
          />
        </div>

        <div className="relative rounded-2xl overflow-hidden border border-hairline bg-surface">
          {viewMode === '3d' ? (
            <Fishing3DStage
              students={students}
              castTrigger={cast3DTrigger}
              fishDurationSec={fishDurationSec}
              excludeNames={batchWinners}
              muted={muted}
              onCatchResult={handleFish3DCatch}
            />
          ) : (
            <canvas ref={canvasRef} width={660} height={420} className="w-full h-auto block" />
          )}
          {batchWinners.length > 0 && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 max-w-[92%] bg-paper border-2 border-ink rounded-xl px-5 py-2.5 text-center shadow-lg animate-pop-in">
              <span className="text-[11px] uppercase tracking-wider text-ink-muted block">
                {batchTargetRef.current > 1
                  ? `Cá cắn câu (${batchWinners.length}/${batchTargetRef.current})`
                  : 'Cá cắn câu!'}
              </span>
              <span className="font-display text-lg sm:text-xl font-bold text-accent">
                {batchWinners.join(' · ')}
              </span>
            </div>
          )}
        </div>

        {history.length > 0 && (
          <div className="rounded-xl border border-hairline bg-surface px-3.5 py-2 text-xs text-ink-muted flex items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-ink mr-1.5">Đã câu:</span>
              <span>{history.join(' · ')}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setHistory([]);
                setBatchWinners([]);
                batchRef.current = [];
                for (const f of fishesRef.current) f.caught = false;
              }}
              className="inline-flex items-center gap-1 text-ink-muted hover:text-ink cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Làm mới</span>
            </button>
          </div>
        )}
      </div>

      <div className="lg:col-span-4">
        <RosterEditor
          students={students}
          onChangeStudents={handleRosterChange}
          disabled={busy}
          removeWinnerAfterRound={removeWinner}
          onToggleRemoveWinner={setRemoveWinner}
        />
      </div>
    </div>
  );
}
