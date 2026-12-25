import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';

interface PackProps extends MiniGameProps {
  num: number;
}

const YES_NO_ANSWERS = [
  'CÓ — Làm ngay đi!',
  'KHÔNG — Nghỉ ngơi chút nhé.',
  'CHẮC CHẮN 100%',
  'Đợi thêm chút nữa rồi tính.',
  'Có vẻ ổn áp lắm đấy!',
  'Hôm nay chưa hợp đâu.',
];

const PALETTE_POOL = [
  '#e04626',
  '#2d6a54',
  '#d99b26',
  '#2c3a4b',
  '#7c55a8',
  '#f28b73',
  '#8cb5a4',
  '#f2cf7e',
  '#4f8cb5',
  '#9e6d4b',
];

const ARROWS = ['↑', '↓', '←', '→'];

const WHEEL_SLICES = [
  {label: 'Trúng lớn', color: '#e04626'},
  {label: 'Thử lại', color: '#2d6a54'},
  {label: 'May mắn', color: '#d99b26'},
  {label: 'Chill thôi', color: '#2c3a4b'},
  {label: 'Tự thưởng', color: '#7c55a8'},
  {label: 'Đổi gió', color: '#4f8cb5'},
];

const MOODS = [
  {name: 'Vui hết nấc', mouth: 'M40 72 Q60 96 80 72', eye: 'happy', color: '#f2cf7e'},
  {name: 'Lờ đờ', mouth: 'M44 80 L76 80', eye: 'sleepy', color: '#8cb5a4'},
  {name: 'Ngạc nhiên', mouth: 'M52 76 A8 9 0 1 0 68 76 A8 9 0 1 0 52 76', eye: 'wide', color: '#f28b73'},
  {name: 'Cà khịa', mouth: 'M42 78 Q62 84 78 70', eye: 'smirk', color: '#e04626'},
  {name: 'Ngại quá', mouth: 'M46 78 Q60 88 74 78', eye: 'shy', color: '#e67e8b'},
  {name: 'Đang mơ', mouth: 'M48 76 Q60 66 72 76', eye: 'wide', color: '#4f8cb5'},
];

const SILHOUETTES: Array<{name: string; path: string}> = [
  {name: 'Con mèo', path: 'M25 80 L25 32 L38 48 L62 48 L75 32 L75 80 Q50 92 25 80 Z'},
  {name: 'Cái ô', path: 'M12 52 Q50 8 88 52 Z M47 52 L53 52 L53 84 Q53 92 43 90 L43 85 Q47 86 47 82 Z'},
  {name: 'Vương miện', path: 'M16 78 L16 34 L36 52 L50 22 L64 52 L84 34 L84 78 Z'},
  {name: 'Tên lửa', path: 'M50 10 Q72 34 68 68 L82 82 L64 78 L50 92 L36 78 L18 82 L32 68 Q28 34 50 10 Z'},
  {name: 'Chìa khóa', path: 'M32 32 A18 18 0 1 0 32 68 A18 18 0 1 0 32 32 Z M49 46 L88 46 L88 54 L80 54 L80 64 L72 64 L72 54 L66 54 L66 62 L58 62 L58 54 L49 54 Z'},
  {name: 'Con cá voi', path: 'M10 56 Q22 28 60 36 Q78 40 82 54 L94 40 L90 58 L94 70 L78 60 Q60 76 28 70 Q12 68 10 56 Z'},
  {name: 'Cánh bướm', path: 'M48 22 L52 22 L52 82 L48 82 Z M48 48 Q16 14 14 44 Q12 64 46 58 Z M48 60 Q22 66 24 82 Q38 86 48 68 Z M52 48 Q84 14 86 44 Q88 64 54 58 Z M52 60 Q78 66 76 82 Q62 86 52 68 Z'},
  {name: 'Chiếc cốc', path: 'M20 26 L70 26 L66 80 L24 80 Z M69 36 L84 36 Q88 52 80 64 L68 64 L68 58 L76 58 Q80 50 78 42 L69 42 Z'},
];

const PIP_LAYOUT: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

function makeDistinctDots() {
  const a = 2 + Math.floor(Math.random() * 10);
  let b = 2 + Math.floor(Math.random() * 10);
  while (b === a) b = 2 + Math.floor(Math.random() * 10);
  return {left: a, right: b};
}

function makeUniqueBiggest() {
  const base = [26, 36, 46, 56];
  const biggest = 70 + Math.floor(Math.random() * 14);
  return [...base.map((v) => v + Math.floor(Math.random() * 6)), biggest].sort(() => Math.random() - 0.5);
}

function makeBlobNodes(seed: number, spiky = false): Array<[number, number]> {
  const count = 10;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    const base = spiky ? (i % 2 === 0 ? 96 : 44) : 56 + ((Math.sin(seed * 3.1 + i * 2.3) + 1) * 0.5) * 44;
    const jitter = spiky ? ((Math.sin(seed * 2.7 + i * 1.9) + 1) * 0.5) * 18 : 0;
    const rad = base + jitter;
    pts.push([
      Math.round((140 + Math.cos(a) * rad) * 10) / 10,
      Math.round((140 + Math.sin(a) * rad) * 10) / 10,
    ]);
  }
  return pts;
}

function makeRoundNodes(): Array<[number, number]> {
  const count = 10;
  return Array.from({length: count}, (_, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    return [
      Math.round((140 + Math.cos(a) * 76) * 10) / 10,
      Math.round((140 + Math.sin(a) * 76) * 10) / 10,
    ];
  });
}

function makeSmoothClosedPath(pts: Array<[number, number]>) {
  const n = pts.length;
  if (n < 3) return '';
  const startX = (pts[n - 1][0] + pts[0][0]) / 2;
  const startY = (pts[n - 1][1] + pts[0][1]) / 2;
  let d = `M ${startX.toFixed(1)} ${startY.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const mx = (p1[0] + p2[0]) / 2;
    const my = (p1[1] + p2[1]) / 2;
    d += ` Q ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  return `${d} Z`;
}

function makeArtShapes(seed: number) {
  return [
    {
      id: 'rect',
      kind: 'rect' as const,
      x: 52 + ((seed * 19) % 70),
      y: 44 + ((seed * 13) % 60),
      size: 76 + (seed % 3) * 14,
      rot: ((seed * 15) % 40) - 20,
      color: PALETTE_POOL[seed % PALETTE_POOL.length],
    },
    {
      id: 'circle',
      kind: 'circle' as const,
      x: 110 + ((seed * 37) % 85),
      y: 95 + ((seed * 29) % 75),
      size: 38 + (seed % 4) * 7,
      rot: 0,
      color: PALETTE_POOL[(seed + 3) % PALETTE_POOL.length],
    },
    {
      id: 'tri',
      kind: 'tri' as const,
      x: 145 + ((seed * 23) % 55),
      y: 165 + ((seed * 17) % 45),
      size: 46 + (seed % 3) * 8,
      rot: (seed * 25) % 360,
      color: PALETTE_POOL[(seed + 6) % PALETTE_POOL.length],
    },
    {
      id: 'dot',
      kind: 'dot' as const,
      x: 185 - ((seed * 29) % 110),
      y: 195 - ((seed * 21) % 110),
      size: 16,
      rot: 0,
      color: '#1a1917',
    },
  ];
}

export function RandomPack({num, muted, onScore, onPlayStart}: PackProps) {
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);

  // 81: Heads or Tails
  const [coin, setCoin] = useState<'Ngửa' | 'Sấp'>('Ngửa');
  const [coinTally, setCoinTally] = useState({heads: 0, tails: 0});
  const [flipping, setFlipping] = useState(false);

  // 82: Dice Roll (1-3 dice + saved history)
  const [diceCount, setDiceCount] = useState(2);
  const [dice, setDice] = useState<number[]>([3, 5]);
  const [diceHist, setDiceHist] = useState<number[]>([]);

  // 83: Lucky Wheel
  const [wheelDeg, setWheelDeg] = useState(0);
  const [wheelWinner, setWheelWinner] = useState<string>('');

  // 84: Pick One
  const [pickedCard, setPickedCard] = useState<number | null>(null);
  const [luckyCard, setLuckyCard] = useState(() => Math.floor(Math.random() * 4));

  // 85: Shape Generator (interactive Bauhaus shapes)
  const [artSeed, setArtSeed] = useState(1);
  const [artShapes, setArtShapes] = useState(() => makeArtShapes(1));
  const artDragRef = useRef<{idx: number; startX: number; startY: number; origX: number; origY: number; moved: boolean} | null>(null);

  // 86: Mood Face (finger-draggable eyebrows & mouth curve)
  const [moodIdx, setMoodIdx] = useState(0);
  const [moodFace, setMoodFace] = useState({mx: 60, my: 92, brow: 0});
  const moodDragRef = useRef<'mouth' | 'brow' | null>(null);

  // 87: Random Palette
  const [palette, setPalette] = useState(() => PALETTE_POOL.slice(0, 5));
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  // 89: More or Less
  const [dotsPair, setDotsPair] = useState(() => makeDistinctDots());

  // 90: Biggest Wins
  const [sizes, setSizes] = useState(() => makeUniqueBiggest());

  // 91: Arrow Guess (true streak!)
  const [arrowResult, setArrowResult] = useState('→');
  const [arrowMsg, setArrowMsg] = useState('');

  // 92: Mystery Button
  const [mysteryFx, setMysteryFx] = useState<{label: string; bg: string; anim: string}>({
    label: 'Bấm thử xem!',
    bg: '#f2ede4',
    anim: '',
  });

  // 93: Weird Shapes (interactive finger-sculpting studio)
  const [blobSeed, setBlobSeed] = useState(1);
  const [blobNodes, setBlobNodes] = useState<Array<[number, number]>>(() => makeBlobNodes(1));
  const [blobMirror, setBlobMirror] = useState(false);
  const [blobShowHandles, setBlobShowHandles] = useState(true);
  const [blobColorIdx, setBlobColorIdx] = useState(0);
  const [sculptCursor, setSculptCursor] = useState<{x: number; y: number} | null>(null);
  const blobDragRef = useRef<{
    nodeIdx: number | null;
    lastX: number;
    lastY: number;
    totalMove: number;
  } | null>(null);

  // 94: Count It (flash & hide!)
  const [countTarget, setCountTarget] = useState(() => 4 + Math.floor(Math.random() * 6));
  const [countHidden, setCountHidden] = useState(false);

  // 95: Motion Spot
  const [motionOdd, setMotionOdd] = useState(() => Math.floor(Math.random() * 6));
  const [motionMode, setMotionMode] = useState(0);

  // 96: Yes or No
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('Chạm nút để hỏi');

  // 97: Silhouette
  const [silIdx, setSilIdx] = useState(() => Math.floor(Math.random() * SILHOUETTES.length));
  const [silRevealed, setSilRevealed] = useState(false);

  // 98: Face Factory (draggable eyes, mouth, glasses, hat)
  const [faceCfg, setFaceCfg] = useState({color: 0, eyes: 0, mouth: 0, glasses: 0, hat: 0});
  const [faceOffsets, setFaceOffsets] = useState({
    eyes: {x: 0, y: 0},
    mouth: {x: 0, y: 0},
    glasses: {x: 0, y: 0},
    hat: {x: 0, y: 0},
  });
  const faceDragRef = useRef<{part: 'eyes' | 'mouth' | 'glasses' | 'hat'; startX: number; startY: number; origX: number; origY: number} | null>(null);

  // 99: Pattern Pop (draggable pan & density scale)
  const [patternSeed, setPatternSeed] = useState(0);
  const [patternPan, setPatternPan] = useState({x: 0, y: 0});
  const patternDragRef = useRef<{startX: number; startY: number; origX: number; origY: number; moved: boolean} | null>(null);

  // 100: Surprise Me (finger-reactive cosmic burst)
  const [surpriseMode, setSurpriseMode] = useState(0);
  const [surpriseFocus, setSurpriseFocus] = useState<{x: number; y: number} | null>(null);

  const timersRef = useRef<number[]>([]);
  const defer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const bump = useCallback(
    (d = 1) => {
      if (!started) {
        setStarted(true);
        onPlayStart();
      }
      setScore((s) => {
        const next = s + d;
        onScore(next, 'higher');
        return next;
      });
    },
    [onPlayStart, started, onScore],
  );

  // 94 Count It auto-hide after brief flash
  useEffect(() => {
    if (num !== 94) return;
    setCountHidden(false);
    const t = window.setTimeout(() => setCountHidden(true), 1800);
    return () => window.clearTimeout(t);
  }, [num, countTarget]);

  const header = (
    <div className="w-full flex items-center justify-between text-sm text-ink-muted tabular-nums mb-4">
      <span>
        {num === 91 ? 'Chuỗi' : 'Lượt / Điểm'} <strong className="text-ink font-mono">{score}</strong>
      </span>
      <button
        type="button"
        onClick={() => {
          setPickedCard(null);
          setLuckyCard(Math.floor(Math.random() * 4));
          setArtSeed((s) => {
            const next = s + 1;
            setArtShapes(makeArtShapes(next));
            return next;
          });
          setBlobSeed((s) => {
            const next = s + 1;
            setBlobNodes(makeBlobNodes(next));
            return next;
          });
          setPatternSeed((s) => s + 1);
          setPatternPan({x: 0, y: 0});
          setFaceOffsets({eyes: {x: 0, y: 0}, mouth: {x: 0, y: 0}, glasses: {x: 0, y: 0}, hat: {x: 0, y: 0}});
          setSilRevealed(false);
          setPalette([...PALETTE_POOL].sort(() => Math.random() - 0.5).slice(0, 5));
        }}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Đổi mới
      </button>
    </div>
  );

  // 81: Heads or Tails
  if (num === 81) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <button
          type="button"
          onClick={() => {
            if (flipping) return;
            setFlipping(true);
            playSound('click', muted);
            defer(() => {
              const res: 'Ngửa' | 'Sấp' = Math.random() < 0.5 ? 'Ngửa' : 'Sấp';
              setCoin(res);
              setCoinTally((t) => ({
                heads: t.heads + (res === 'Ngửa' ? 1 : 0),
                tails: t.tails + (res === 'Sấp' ? 1 : 0),
              }));
              setFlipping(false);
              playSound('win', muted);
              bump(1);
            }, 340);
          }}
          className={`w-40 h-40 rounded-full border-4 border-ink bg-[#f2c14e] font-display text-3xl font-bold text-ink shadow-md cursor-pointer transition-transform duration-300 ${
            flipping ? 'scale-x-0' : 'scale-x-100 hover:scale-105'
          }`}
        >
          {coin}
        </button>
        <p className="text-xs text-ink-muted tabular-nums">
          Ngửa: <strong className="text-ink">{coinTally.heads}</strong> · Sấp: <strong className="text-ink">{coinTally.tails}</strong>
        </p>
      </div>
    );
  }

  // 82: Dice Roll (1 to 3 pip dice + saved sum history)
  if (num === 82) {
    const sum = dice.reduce((a, b) => a + b, 0);
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => {
                setDiceCount(cnt);
                setDice(Array.from({length: cnt}, () => 1 + Math.floor(Math.random() * 6)));
              }}
              className={`px-3 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                diceCount === cnt ? 'bg-ink text-white border-ink' : 'bg-surface border-hairline text-ink'
              }`}
            >
              {cnt} viên
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {dice.map((d, i) => (
            <svg key={i} width="82" height="82" viewBox="0 0 100 100" className="drop-shadow-sm">
              <rect x="4" y="4" width="92" height="92" rx="18" fill="#faf8f3" stroke="#1a1917" strokeWidth="5" />
              {PIP_LAYOUT[d].map(([cx, cy], p) => (
                <circle key={p} cx={cx} cy={cy} r="9" fill={d === 1 ? '#e04626' : '#1a1917'} />
              ))}
            </svg>
          ))}
        </div>
        <div className="text-sm text-ink-muted tabular-nums">
          Tổng: <strong className="text-ink font-mono">{sum}</strong>
          {diceHist.length > 0 && <span className="ml-3 text-xs">Lịch sử: {diceHist.join(' · ')}</span>}
        </div>
        <button
          type="button"
          onClick={() => {
            const rolled = Array.from({length: diceCount}, () => 1 + Math.floor(Math.random() * 6));
            const total = rolled.reduce((a, b) => a + b, 0);
            setDice(rolled);
            setDiceHist((h) => [total, ...h.slice(0, 5)]);
            playSound('pop', muted);
            bump(1);
          }}
          className="px-6 py-2.5 rounded-xl bg-accent text-white font-semibold cursor-pointer"
        >
          Tung xúc xắc
        </button>
      </div>
    );
  }

  // 83: Lucky Wheel (pointer arrow + winning label!)
  if (num === 83) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="relative flex flex-col items-center">
          <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[16px] border-t-accent -mb-2 z-10" />
          <svg
            width="196"
            height="196"
            viewBox="0 0 200 200"
            style={{transform: `rotate(${wheelDeg}deg)`, transition: 'transform 1.1s cubic-bezier(0.2,0.8,0.2,1)'}}
          >
            {WHEEL_SLICES.map((sl, i) => (
              <path
                key={sl.label}
                d="M100 100 L100 12 A88 88 0 0 1 176 56 Z"
                fill={sl.color}
                stroke="#1a1917"
                strokeWidth="3"
                transform={`rotate(${i * 60} 100 100)`}
              />
            ))}
            <circle cx="100" cy="100" r="14" fill="#faf8f3" stroke="#1a1917" strokeWidth="3" />
          </svg>
        </div>
        {wheelWinner && <p className="font-display font-bold text-ink">{wheelWinner}</p>}
        <button
          type="button"
          onClick={() => {
            const extra = 720 + Math.floor(Math.random() * 360);
            const nextDeg = wheelDeg + extra;
            setWheelDeg(nextDeg);
            playSound('combo', muted);
            bump(1);
            defer(() => {
              const norm = (360 - (nextDeg % 360)) % 360;
              const winIdx = Math.floor(norm / 60) % WHEEL_SLICES.length;
              setWheelWinner(`Kết quả: ${WHEEL_SLICES[winIdx].label}`);
              playSound('win', muted);
            }, 1120);
          }}
          className="px-6 py-2.5 rounded-xl bg-ink text-white font-semibold cursor-pointer"
        >
          Quay ngay
        </button>
      </div>
    );
  }

  // 84: Pick One
  if (num === 84) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-[420px]">
          {[0, 1, 2, 3].map((idx) => {
            const revealed = pickedCard !== null;
            const win = idx === luckyCard;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (pickedCard !== null) return;
                  setPickedCard(idx);
                  playSound(win ? 'win' : 'error', muted);
                  if (win) bump(1);
                }}
                className={`h-32 rounded-2xl border-2 font-display text-lg font-bold cursor-pointer transition-colors ${
                  revealed
                    ? win
                      ? 'bg-sage text-white border-ink'
                      : idx === pickedCard
                        ? 'bg-accent/20 text-accent border-accent'
                        : 'bg-surface-muted text-ink-muted border-hairline'
                    : 'bg-surface border-ink/25 hover:border-accent text-ink'
                }`}
              >
                {revealed ? (win ? 'TRÚNG!' : 'Trượt') : '?'}
              </button>
            );
          })}
        </div>
        {pickedCard !== null && (
          <button
            type="button"
            onClick={() => {
              setPickedCard(null);
              setLuckyCard(Math.floor(Math.random() * 4));
            }}
            className="px-5 py-2 rounded-xl bg-accent text-white text-sm font-semibold cursor-pointer"
          >
            Xáo lại 4 thẻ
          </button>
        )}
      </div>
    );
  }

  // 85: Shape Generator (Interactive draggable/rotatable Bauhaus poster canvas!)
  if (num === 85) {
    const toSvgPt = (clientX: number, clientY: number, el: SVGSVGElement) => {
      const r = el.getBoundingClientRect();
      return {x: ((clientX - r.left) / r.width) * 240, y: ((clientY - r.top) / r.height) * 240};
    };
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <svg
          viewBox="0 0 240 240"
          className="w-64 h-64 rounded-2xl border-2 border-ink bg-[#faf7f2] touch-none select-none cursor-grab active:cursor-grabbing"
          onPointerMove={(e) => {
            const drag = artDragRef.current;
            if (!drag) return;
            const pt = toSvgPt(e.clientX, e.clientY, e.currentTarget);
            const dx = pt.x - drag.startX;
            const dy = pt.y - drag.startY;
            if (Math.hypot(dx, dy) > 4) drag.moved = true;
            setArtShapes((prev) =>
              prev.map((sh, i) =>
                i === drag.idx
                  ? {
                      ...sh,
                      x: Math.max(16, Math.min(224, drag.origX + dx)),
                      y: Math.max(16, Math.min(224, drag.origY + dy)),
                    }
                  : sh,
              ),
            );
          }}
          onPointerUp={() => {
            const drag = artDragRef.current;
            artDragRef.current = null;
            if (!drag) return;
            if (!drag.moved) {
              setArtShapes((prev) =>
                prev.map((sh, i) => (i === drag.idx ? {...sh, rot: (sh.rot + 30) % 360} : sh)),
              );
              playSound('click', muted);
            } else {
              playSound('pop', muted);
            }
            bump(1);
          }}
          onPointerCancel={() => {
            artDragRef.current = null;
          }}
        >
          {artShapes.map((sh, idx) => {
            const startDrag = (e: React.PointerEvent<SVGElement>) => {
              e.stopPropagation();
              const svg = e.currentTarget.ownerSVGElement;
              if (!svg) return;
              svg.setPointerCapture(e.pointerId);
              const pt = toSvgPt(e.clientX, e.clientY, svg);
              artDragRef.current = {
                idx,
                startX: pt.x,
                startY: pt.y,
                origX: sh.x,
                origY: sh.y,
                moved: false,
              };
            };
            if (sh.kind === 'rect') {
              return (
                <rect
                  key={sh.id}
                  x={-sh.size * 0.45}
                  y={-sh.size * 0.55}
                  width={sh.size * 0.9}
                  height={sh.size * 1.1}
                  rx="12"
                  fill={sh.color}
                  opacity="0.9"
                  transform={`translate(${sh.x} ${sh.y}) rotate(${sh.rot})`}
                  onPointerDown={startDrag}
                  className="cursor-grab"
                />
              );
            }
            if (sh.kind === 'circle' || sh.kind === 'dot') {
              return (
                <circle
                  key={sh.id}
                  cx={sh.x}
                  cy={sh.y}
                  r={sh.size}
                  fill={sh.color}
                  opacity="0.92"
                  onPointerDown={startDrag}
                  className="cursor-grab"
                />
              );
            }
            return (
              <polygon
                key={sh.id}
                points={`0,${-sh.size} ${sh.size * 0.9},${sh.size * 0.75} ${-sh.size * 0.9},${sh.size * 0.75}`}
                fill={sh.color}
                opacity="0.88"
                transform={`translate(${sh.x} ${sh.y}) rotate(${sh.rot})`}
                onPointerDown={startDrag}
                className="cursor-grab"
              />
            );
          })}
        </svg>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = artSeed + 1;
              setArtSeed(next);
              setArtShapes(makeArtShapes(next));
              playSound('pop', muted);
              bump(1);
            }}
            className="px-4 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold cursor-pointer"
          >
            Bố cục mới
          </button>
        </div>
        <p className="text-xs text-ink-muted">Kéo từng hình để sắp xếp poster, hoặc chạm nhẹ vào hình để xoay.</p>
      </div>
    );
  }

  // 86: Mood Face (finger-sculptable eyebrows & smile!)
  if (num === 86) {
    const mood = MOODS[moodIdx];
    const moodLabel =
      moodFace.my > 86
        ? Math.abs(moodFace.mx - 60) > 12
          ? 'Cà khịa nhẹ'
          : 'Vui hết nấc'
        : moodFace.my < 68
          ? moodFace.brow < -3
            ? 'Hơi quạu nha'
            : 'Buồn thiu'
          : Math.abs(moodFace.brow) > 5
            ? 'Nghi ngờ quá'
            : 'Bình thản chill';
    const updateMoodDrag = (clientX: number, clientY: number, svg: SVGSVGElement) => {
      const r = svg.getBoundingClientRect();
      const x = Math.max(24, Math.min(96, ((clientX - r.left) / r.width) * 120));
      const y = Math.max(20, Math.min(104, ((clientY - r.top) / r.height) * 120));
      if (moodDragRef.current === 'brow') {
        setMoodFace((f) => ({...f, brow: Math.max(-10, Math.min(10, (y - 38) * 0.7))}));
      } else if (moodDragRef.current === 'mouth') {
        setMoodFace((f) => ({...f, mx: x, my: Math.max(58, Math.min(106, y))}));
      }
    };
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <div className="w-60 h-60 rounded-3xl border-3 border-ink bg-surface flex flex-col items-center justify-center gap-1 p-2">
          <svg
            viewBox="0 0 120 120"
            className="w-44 h-44 touch-none select-none cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const y = ((e.clientY - r.top) / r.height) * 120;
              moodDragRef.current = y < 58 ? 'brow' : 'mouth';
              e.currentTarget.setPointerCapture(e.pointerId);
              updateMoodDrag(e.clientX, e.clientY, e.currentTarget);
            }}
            onPointerMove={(e) => {
              if (!moodDragRef.current) return;
              updateMoodDrag(e.clientX, e.clientY, e.currentTarget);
            }}
            onPointerUp={() => {
              if (moodDragRef.current) {
                moodDragRef.current = null;
                playSound('pop', muted);
                bump(1);
              }
            }}
            onPointerCancel={() => {
              moodDragRef.current = null;
            }}
          >
            <circle cx="60" cy="60" r="48" fill={mood.color} stroke="#1a1917" strokeWidth="4" />
            <line x1="34" y1={36 - moodFace.brow} x2="51" y2={36 + moodFace.brow * 0.6} stroke="#1a1917" strokeWidth="4" strokeLinecap="round" />
            <line x1="69" y1={36 + moodFace.brow * 0.6} x2="86" y2={36 - moodFace.brow} stroke="#1a1917" strokeWidth="4" strokeLinecap="round" />
            <circle cx="44" cy="50" r="5.5" fill="#1a1917" />
            <circle cx="76" cy="50" r="5.5" fill="#1a1917" />
            <path d={`M 36 77 Q ${moodFace.mx.toFixed(1)} ${moodFace.my.toFixed(1)} 84 77`} stroke="#1a1917" strokeWidth="5" fill="none" strokeLinecap="round" />
            <circle cx={moodFace.mx} cy={moodFace.my} r="5" fill="#faf8f3" stroke="#1a1917" strokeWidth="2" opacity="0.7" />
          </svg>
          <span className="font-display font-bold text-ink">{moodLabel}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setMoodIdx((i) => (i + 1) % MOODS.length);
            setMoodFace({
              mx: 44 + Math.random() * 32,
              my: 60 + Math.random() * 44,
              brow: -8 + Math.random() * 16,
            });
            playSound('pop', muted);
            bump(1);
          }}
          className="px-4 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold cursor-pointer"
        >
          Biểu cảm ngẫu nhiên
        </button>
        <p className="text-xs text-ink-muted">Kéo miệng hoặc lông mày trực tiếp trên mặt để nặn biểu cảm!</p>
      </div>
    );
  }

  // 87: Random Palette (with copied feedback!)
  if (num === 87) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="grid grid-cols-5 gap-2 w-full max-w-[460px]">
          {palette.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(hex).catch(() => {});
                setCopiedHex(hex);
                playSound('click', muted);
                defer(() => setCopiedHex(null), 1100);
              }}
              className="flex flex-col items-center gap-1 cursor-pointer"
            >
              <span style={{backgroundColor: hex}} className="w-full h-24 rounded-xl border border-ink/20 block" />
              <span className="text-[10px] font-mono text-ink-muted">
                {copiedHex === hex ? 'Đã chép!' : hex}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setPalette([...PALETTE_POOL].sort(() => Math.random() - 0.5).slice(0, 5));
            playSound('pop', muted);
            bump(1);
          }}
          className="px-6 py-2.5 rounded-xl bg-accent text-white font-semibold cursor-pointer"
        >
          Tạo bảng màu mới
        </button>
      </div>
    );
  }

  // 88: Sound Button
  if (num === 88) {
    const pads: Array<{label: string; fx: 'click' | 'pop' | 'combo' | 'error' | 'win' | 'tick' | 'merge' | 'eat'}> = [
      {label: 'Bíp', fx: 'click'},
      {label: 'Pop', fx: 'pop'},
      {label: 'Combo', fx: 'combo'},
      {label: 'Ơ kìa', fx: 'error'},
      {label: 'Chiến thắng', fx: 'win'},
      {label: 'Tách', fx: 'tick'},
      {label: 'Ghép', fx: 'merge'},
      {label: 'Măm', fx: 'eat'},
    ];
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-[440px]">
          {pads.map((p, idx) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                playSound(p.fx, muted);
                bump(1);
              }}
              style={{backgroundColor: PALETTE_POOL[idx % PALETTE_POOL.length]}}
              className="h-20 rounded-2xl border-2 border-ink/20 text-white font-display font-bold cursor-pointer active:scale-95 transition-transform"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 89: More or Less (guaranteed no ties!)
  if (num === 89) {
    const guess = (pick: 'left' | 'right') => {
      const ok = (pick === 'left' && dotsPair.left > dotsPair.right) || (pick === 'right' && dotsPair.right > dotsPair.left);
      playSound(ok ? 'pop' : 'error', muted);
      if (ok) bump(1);
      setDotsPair(makeDistinctDots());
    };
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-xs text-ink-muted">Bên nào nhiều chấm hơn?</p>
        <div className="grid grid-cols-2 gap-4 w-full max-w-[420px]">
          {[
            {side: 'left' as const, count: dotsPair.left, color: '#e04626'},
            {side: 'right' as const, count: dotsPair.right, color: '#2d6a54'},
          ].map((box) => (
            <button
              key={box.side}
              type="button"
              onClick={() => guess(box.side)}
              className="h-44 rounded-2xl border-2 border-hairline bg-surface hover:border-ink p-4 flex flex-wrap items-center justify-center gap-2 cursor-pointer"
            >
              {Array.from({length: box.count}, (_, i) => (
                <span key={i} style={{backgroundColor: box.color}} className="w-5 h-5 rounded-full block" />
              ))}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 90: Biggest Wins (guaranteed unique largest!)
  if (num === 90) {
    const maxVal = Math.max(...sizes);
    return (
      <div className="w-full flex flex-col items-center gap-5">
        {header}
        <p className="text-xs text-ink-muted">Chạm vào hình lớn nhất.</p>
        <div className="flex flex-wrap items-center justify-center gap-4 min-h-[140px]">
          {sizes.map((sz, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (sz === maxVal) {
                  playSound('pop', muted);
                  bump(1);
                } else {
                  playSound('error', muted);
                }
                setSizes(makeUniqueBiggest());
              }}
              style={{width: sz, height: sz, backgroundColor: PALETTE_POOL[i]}}
              className="rounded-full border-2 border-ink cursor-pointer"
            />
          ))}
        </div>
      </div>
    );
  }

  // 91: Arrow Guess (true streak counter!)
  if (num === 91) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="w-28 h-28 rounded-2xl border-3 border-ink bg-surface flex items-center justify-center font-display text-5xl font-bold text-ink">
          {arrowResult}
        </div>
        {arrowMsg && <p className="text-xs text-ink-muted">{arrowMsg}</p>}
        <div className="flex items-center gap-2">
          {ARROWS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => {
                const actual = ARROWS[Math.floor(Math.random() * 4)];
                setArrowResult(actual);
                if (a === actual) {
                  playSound('win', muted);
                  setArrowMsg('Đoán trúng! Giữ vững chuỗi nhé.');
                  bump(1);
                } else {
                  playSound('error', muted);
                  setScore(0);
                  setArrowMsg(`Ra ${actual} — chuỗi đặt lại về 0.`);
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

  // 92: Mystery Button (distinct silly visual effects!)
  if (num === 92) {
    const effects = [
      {label: 'BÙM PHÁO GIẤY!', bg: '#fce8e3', anim: 'scale-110 -rotate-3'},
      {label: 'XOAY CHÓNG MẶT!', bg: '#e6eff7', anim: 'rotate-180'},
      {label: 'Ủa alo?', bg: '#f5eedb', anim: '-translate-y-3'},
      {label: 'TỎA SÁNG!', bg: '#e4f2ea', anim: 'scale-125'},
      {label: 'ĐỨNG HÌNH 5 GIÂY', bg: '#efe7f5', anim: 'rotate-6'},
      {label: 'HẾT NƯỚC CHẤM!', bg: '#fae5ef', anim: 'scale-90'},
    ];
    return (
      <div
        style={{backgroundColor: mysteryFx.bg}}
        className="w-full rounded-2xl p-6 flex flex-col items-center gap-5 transition-colors duration-300"
      >
        {header}
        <button
          type="button"
          onClick={() => {
            const pick = effects[Math.floor(Math.random() * effects.length)];
            setMysteryFx(pick);
            playSound('combo', muted);
            bump(1);
            defer(() => setMysteryFx((f) => ({...f, anim: ''})), 320);
          }}
          className={`w-44 h-44 rounded-full bg-accent border-4 border-ink text-white font-display text-xl font-bold shadow-lg cursor-pointer transition-transform duration-300 ${mysteryFx.anim}`}
        >
          ?
        </button>
        <p className="font-display font-bold text-ink text-lg">{mysteryFx.label}</p>
      </div>
    );
  }

  // 93: Weird Shapes (Interactive finger-sculptable organic blob studio!)
  if (num === 93) {
    const toBlobPt = (clientX: number, clientY: number, svg: SVGSVGElement) => {
      const r = svg.getBoundingClientRect();
      return {
        x: Math.max(18, Math.min(262, ((clientX - r.left) / r.width) * 280)),
        y: Math.max(18, Math.min(262, ((clientY - r.top) / r.height) * 280)),
      };
    };

    const fillHex = PALETTE_POOL[blobColorIdx % PALETTE_POOL.length];

    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <div className="w-full max-w-[300px] aspect-square rounded-3xl border-2 border-ink bg-[#faf7f2] p-2 relative">
          <svg
            viewBox="0 0 280 280"
            className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => {
              const svg = e.currentTarget;
              svg.setPointerCapture(e.pointerId);
              const pt = toBlobPt(e.clientX, e.clientY, svg);
              setSculptCursor(pt);
              let bestIdx = -1;
              let bestDist = 30;
              blobNodes.forEach(([nx, ny], idx) => {
                const d = Math.hypot(nx - pt.x, ny - pt.y);
                if (d < bestDist) {
                  bestDist = d;
                  bestIdx = idx;
                }
              });
              blobDragRef.current = {
                nodeIdx: bestIdx >= 0 ? bestIdx : null,
                lastX: pt.x,
                lastY: pt.y,
                totalMove: 0,
              };
            }}
            onPointerMove={(e) => {
              const drag = blobDragRef.current;
              if (!drag) return;
              const pt = toBlobPt(e.clientX, e.clientY, e.currentTarget);
              setSculptCursor(pt);
              const dx = pt.x - drag.lastX;
              const dy = pt.y - drag.lastY;
              drag.lastX = pt.x;
              drag.lastY = pt.y;
              drag.totalMove += Math.hypot(dx, dy);

              setBlobNodes((prev) => {
                const next = prev.map(([px, py]) => [px, py] as [number, number]);
                if (drag.nodeIdx !== null) {
                  next[drag.nodeIdx] = [pt.x, pt.y];
                  if (blobMirror) {
                    const mirIdx = (next.length - drag.nodeIdx) % next.length;
                    if (mirIdx !== drag.nodeIdx) {
                      next[mirIdx] = [Math.round((280 - pt.x) * 10) / 10, pt.y];
                    }
                  }
                } else {
                  for (let i = 0; i < next.length; i++) {
                    const [nx, ny] = next[i];
                    const d = Math.hypot(nx - pt.x, ny - pt.y);
                    if (d < 105) {
                      const w = (1 - d / 105) ** 1.4;
                      next[i] = [
                        Math.max(18, Math.min(262, nx + dx * w)),
                        Math.max(18, Math.min(262, ny + dy * w)),
                      ];
                    }
                    if (blobMirror) {
                      const mx = 280 - pt.x;
                      const dm = Math.hypot(nx - mx, ny - pt.y);
                      if (dm < 105) {
                        const wm = (1 - dm / 105) ** 1.4;
                        next[i] = [
                          Math.max(18, Math.min(262, next[i][0] - dx * wm)),
                          Math.max(18, Math.min(262, next[i][1] + dy * wm)),
                        ];
                      }
                    }
                  }
                }
                return next;
              });
            }}
            onPointerUp={() => {
              const drag = blobDragRef.current;
              blobDragRef.current = null;
              setSculptCursor(null);
              if (drag && drag.totalMove > 5) {
                playSound('pop', muted);
                bump(1);
              }
            }}
            onPointerCancel={() => {
              blobDragRef.current = null;
              setSculptCursor(null);
            }}
          >
            {/* Subtle sculpting grid */}
            <circle cx="140" cy="140" r="76" fill="none" stroke="#1a1917" strokeOpacity="0.08" strokeDasharray="4 4" />
            {blobMirror && <line x1="140" y1="16" x2="140" y2="264" stroke="#e04626" strokeOpacity="0.3" strokeDasharray="5 5" />}
            <path d={makeSmoothClosedPath(blobNodes)} fill={fillHex} stroke="#1a1917" strokeWidth="4" strokeLinejoin="round" />
            {(() => {
              const count = Math.max(1, blobNodes.length);
              let sumX = 0;
              let sumY = 0;
              let minX = Infinity;
              let maxX = -Infinity;
              for (const [bx, by] of blobNodes) {
                sumX += bx;
                sumY += by;
                if (bx < minX) minX = bx;
                if (bx > maxX) maxX = bx;
              }
              const cx = sumX / count;
              const cy = sumY / count - 6;
              const eyeSpan = Math.max(18, Math.min(28, (maxX - minX) * 0.19));
              const eyeR = Math.max(8, Math.min(11.5, (maxX - minX) * 0.08));
              const lookTargetX = sculptCursor ? sculptCursor.x : cx;
              const lookTargetY = sculptCursor ? sculptCursor.y : cy;

              return [-1, 1].map((side) => {
                const ex = cx + side * eyeSpan;
                const ey = cy;
                const dx = lookTargetX - ex;
                const dy = lookTargetY - ey;
                const dist = Math.hypot(dx, dy);
                const maxOffset = eyeR * 0.36;
                const px = dist > 1 ? ex + (dx / dist) * Math.min(maxOffset, dist * 0.08) : ex;
                const py = dist > 1 ? ey + (dy / dist) * Math.min(maxOffset, dist * 0.08) : ey;
                return (
                  <g key={side} pointerEvents="none">
                    <circle cx={ex} cy={ey} r={eyeR} fill="#ffffff" stroke="#1a1917" strokeWidth="2.6" />
                    <circle cx={px} cy={py} r={eyeR * 0.48} fill="#1a1917" />
                    <circle cx={px - eyeR * 0.16} cy={py - eyeR * 0.18} r={eyeR * 0.18} fill="#ffffff" />
                  </g>
                );
              });
            })()}
            {blobShowHandles &&
              blobNodes.map(([nx, ny], idx) => (
                <circle
                  key={idx}
                  cx={nx}
                  cy={ny}
                  r="5.5"
                  fill="#faf8f3"
                  stroke="#1a1917"
                  strokeWidth="2"
                  opacity="0.85"
                />
              ))}
            {sculptCursor && (
              <circle
                cx={sculptCursor.x}
                cy={sculptCursor.y}
                r="20"
                fill="none"
                stroke="#1a1917"
                strokeOpacity="0.35"
                strokeWidth="2"
                strokeDasharray="3 3"
              />
            )}
          </svg>
        </div>
        <div className="flex items-center gap-1.5">
          {PALETTE_POOL.slice(0, 6).map((hex, i) => (
            <button
              key={hex}
              type="button"
              onClick={() => setBlobColorIdx(i)}
              style={{backgroundColor: hex}}
              className={`w-6 h-6 rounded-full border-2 cursor-pointer ${blobColorIdx % 6 === i ? 'border-ink scale-115' : 'border-black/20'}`}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setBlobMirror((m) => !m)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${blobMirror ? 'bg-ink text-white border-ink' : 'bg-surface border-hairline text-ink'}`}
          >
            {blobMirror ? 'Đối xứng: BẬT' : 'Tự do'}
          </button>
          <button
            type="button"
            onClick={() => {
              const s = blobSeed + 1;
              setBlobSeed(s);
              setBlobNodes(makeBlobNodes(s, true));
              playSound('pop', muted);
              bump(1);
            }}
            className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-medium text-ink cursor-pointer"
          >
            Nặn gai nhọn
          </button>
          <button
            type="button"
            onClick={() => {
              setBlobNodes(makeRoundNodes());
              playSound('click', muted);
            }}
            className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-medium text-ink cursor-pointer"
          >
            Làm tròn
          </button>
          <button
            type="button"
            onClick={() => setBlobShowHandles((h) => !h)}
            className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-medium text-ink cursor-pointer"
          >
            {blobShowHandles ? 'Ẩn điểm kéo' : 'Hiện điểm kéo'}
          </button>
          <button
            type="button"
            onClick={() => {
              const s = blobSeed + 1;
              setBlobSeed(s);
              setBlobNodes(makeBlobNodes(s, false));
              setBlobColorIdx((c) => (c + 1) % 6);
              playSound('pop', muted);
              bump(1);
            }}
            className="px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold cursor-pointer"
          >
            Ngẫu nhiên
          </button>
        </div>
        <p className="text-xs text-ink-muted">Kéo trực tiếp các điểm hoặc vuốt nặn bất kỳ chỗ nào để tạo hình theo ý bạn!</p>
      </div>
    );
  }

  // 94: Count It (flash then hide!)
  if (num === 94) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="w-full max-w-[360px] h-40 rounded-2xl border border-hairline bg-surface flex flex-wrap items-center justify-center gap-3 p-4">
          {countHidden ? (
            <span className="font-display text-3xl font-bold text-ink-muted">Có bao nhiêu chấm?</span>
          ) : (
            Array.from({length: countTarget}, (_, i) => (
              <span key={i} style={{backgroundColor: PALETTE_POOL[i % PALETTE_POOL.length]}} className="w-7 h-7 rounded-full border border-ink block" />
            ))
          )}
        </div>
        <div className="flex items-center gap-2">
          {[countTarget - 1, countTarget, countTarget + 1, countTarget + 2]
            .filter((v) => v > 0)
            .sort((a, b) => a - b)
            .map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  if (opt === countTarget) {
                    playSound('win', muted);
                    bump(1);
                    setCountTarget(4 + Math.floor(Math.random() * 8));
                  } else {
                    playSound('error', muted);
                  }
                }}
                className="px-5 py-2.5 rounded-xl border-2 border-hairline bg-surface hover:border-accent font-mono font-bold cursor-pointer"
              >
                {opt}
              </button>
            ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setCountHidden(false);
            defer(() => setCountHidden(true), 1200);
          }}
          className="text-xs text-ink-muted underline cursor-pointer"
        >
          Chớp xem lại
        </button>
      </div>
    );
  }

  // 95: Motion Spot (same color, ONLY motion differs!)
  if (num === 95) {
    const oddAnims = ['animate-bounce', 'animate-spin', 'animate-ping'];
    const baseAnim = 'animate-pulse';
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-xs text-ink-muted">Tìm duy nhất hình đang chuyển động khác nhịp cả nhóm.</p>
        <div className="grid grid-cols-3 gap-4">
          {Array.from({length: 6}, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (i === motionOdd) {
                  playSound('win', muted);
                  bump(1);
                  setMotionOdd(Math.floor(Math.random() * 6));
                  setMotionMode((m) => (m + 1) % oddAnims.length);
                } else {
                  playSound('error', muted);
                }
              }}
              className="w-20 h-20 rounded-2xl border border-hairline bg-surface flex items-center justify-center cursor-pointer"
            >
              <span
                className={`w-10 h-10 rounded-lg bg-sage block ${
                  i === motionOdd ? oddAnims[motionMode] : baseAnim
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 96: Yes or No (optional question input!)
  if (num === 96) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Nhập điều bạn đang phân vân..."
          className="w-full max-w-[360px] px-3.5 py-2 rounded-xl border border-hairline bg-surface text-sm text-ink outline-none focus:border-accent"
        />
        <div className="w-full max-w-[360px] h-36 rounded-2xl border-2 border-ink bg-surface flex items-center justify-center p-6 text-center font-display text-2xl font-bold text-ink">
          {answer}
        </div>
        <button
          type="button"
          onClick={() => {
            setAnswer(YES_NO_ANSWERS[Math.floor(Math.random() * YES_NO_ANSWERS.length)]);
            playSound('combo', muted);
            bump(1);
          }}
          className="px-6 py-2.5 rounded-xl bg-accent text-white font-semibold cursor-pointer"
        >
          Hỏi Yes / No
        </button>
      </div>
    );
  }

  // 97: Silhouette (guess animal/object behind black shadow!)
  if (num === 97) {
    const current = SILHOUETTES[silIdx];
    const total = SILHOUETTES.length;
    const wrong = [
      SILHOUETTES[(silIdx + 1) % total],
      SILHOUETTES[(silIdx + 3) % total],
      SILHOUETTES[(silIdx + 5) % total],
    ];
    const options = [current, ...wrong].sort((a, b) => a.name.localeCompare(b.name));
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="w-44 h-44 rounded-2xl border border-hairline bg-surface flex items-center justify-center p-4">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <path d={current.path} fill={silRevealed ? '#e04626' : '#1a1917'} className="transition-colors duration-300" />
          </svg>
        </div>
        <div className="grid grid-cols-2 gap-2.5 w-full max-w-[360px]">
          {options.map((opt) => (
            <button
              key={opt.name}
              type="button"
              onClick={() => {
                if (silRevealed) return;
                if (opt.name === current.name) {
                  setSilRevealed(true);
                  playSound('win', muted);
                  bump(1);
                  defer(() => {
                    setSilRevealed(false);
                    setSilIdx((i) => (i + 1 + Math.floor(Math.random() * (SILHOUETTES.length - 1))) % SILHOUETTES.length);
                  }, 650);
                } else {
                  playSound('error', muted);
                }
              }}
              className="py-2.5 px-3 rounded-xl border border-hairline bg-surface hover:border-accent text-sm font-medium text-ink cursor-pointer"
            >
              {opt.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 98: Face Factory (customizable AND directly draggable facial features!)
  if (num === 98) {
    const colors = ['#f2cf7e', '#f28b73', '#8cb5a4', '#4f8cb5', '#e67e8b'];
    const mouthPaths = ['M42 74 Q60 92 78 74', 'M44 78 L76 78', 'M44 82 Q60 66 76 82', 'M52 74 A8 8 0 1 0 68 74 A8 8 0 1 0 52 74'];
    const toSvg = (clientX: number, clientY: number, svg: SVGSVGElement) => {
      const r = svg.getBoundingClientRect();
      return {x: ((clientX - r.left) / r.width) * 120, y: ((clientY - r.top) / r.height) * 120};
    };
    const startPart = (part: 'eyes' | 'mouth' | 'glasses' | 'hat') => (e: React.PointerEvent<SVGGElement>) => {
      e.stopPropagation();
      const svg = e.currentTarget.ownerSVGElement;
      if (!svg) return;
      svg.setPointerCapture(e.pointerId);
      const pt = toSvg(e.clientX, e.clientY, svg);
      faceDragRef.current = {part, startX: pt.x, startY: pt.y, origX: faceOffsets[part].x, origY: faceOffsets[part].y};
    };
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <svg
          width="196"
          height="196"
          viewBox="0 0 120 120"
          className="rounded-3xl border-2 border-hairline bg-surface p-2 touch-none select-none"
          onPointerMove={(e) => {
            const drag = faceDragRef.current;
            if (!drag) return;
            const pt = toSvg(e.clientX, e.clientY, e.currentTarget);
            const nx = Math.max(-36, Math.min(36, drag.origX + pt.x - drag.startX));
            const ny = Math.max(-36, Math.min(36, drag.origY + pt.y - drag.startY));
            setFaceOffsets((prev) => ({...prev, [drag.part]: {x: nx, y: ny}}));
          }}
          onPointerUp={() => {
            if (faceDragRef.current) {
              faceDragRef.current = null;
              playSound('click', muted);
              bump(1);
            }
          }}
          onPointerCancel={() => {
            faceDragRef.current = null;
          }}
        >
          <circle cx="60" cy="64" r="44" fill={colors[faceCfg.color]} stroke="#1a1917" strokeWidth="4" />
          {/* Hats */}
          <g transform={`translate(${faceOffsets.hat.x} ${faceOffsets.hat.y})`} onPointerDown={startPart('hat')} className="cursor-grab">
            {faceCfg.hat === 1 && <path d="M26 30 L94 30 L84 12 L36 12 Z" fill="#2c3a4b" stroke="#1a1917" strokeWidth="3" />}
            {faceCfg.hat === 2 && <path d="M26 30 L42 12 L60 24 L78 12 L94 30 Z" fill="#e04626" stroke="#1a1917" strokeWidth="3" />}
          </g>
          {/* Eyes */}
          <g transform={`translate(${faceOffsets.eyes.x} ${faceOffsets.eyes.y})`} onPointerDown={startPart('eyes')} className="cursor-grab">
            {faceCfg.eyes === 0 && (
              <>
                <circle cx="44" cy="54" r="6" fill="#1a1917" />
                <circle cx="76" cy="54" r="6" fill="#1a1917" />
              </>
            )}
            {faceCfg.eyes === 1 && (
              <>
                <circle cx="44" cy="54" r="7" fill="#ffffff" stroke="#1a1917" strokeWidth="3" />
                <circle cx="44" cy="54" r="3" fill="#1a1917" />
                <circle cx="76" cy="54" r="7" fill="#ffffff" stroke="#1a1917" strokeWidth="3" />
                <circle cx="76" cy="54" r="3" fill="#1a1917" />
              </>
            )}
            {faceCfg.eyes === 2 && (
              <>
                <line x1="36" y1="54" x2="52" y2="54" stroke="#1a1917" strokeWidth="5" strokeLinecap="round" />
                <line x1="68" y1="54" x2="84" y2="54" stroke="#1a1917" strokeWidth="5" strokeLinecap="round" />
              </>
            )}
          </g>
          {/* Glasses */}
          <g transform={`translate(${faceOffsets.glasses.x} ${faceOffsets.glasses.y})`} onPointerDown={startPart('glasses')} className="cursor-grab">
            {faceCfg.glasses === 1 && (
              <>
                <rect x="31" y="46" width="26" height="16" rx="4" fill="rgba(255,255,255,0.2)" stroke="#1a1917" strokeWidth="3" />
                <rect x="63" y="46" width="26" height="16" rx="4" fill="rgba(255,255,255,0.2)" stroke="#1a1917" strokeWidth="3" />
                <line x1="57" y1="54" x2="63" y2="54" stroke="#1a1917" strokeWidth="3" />
              </>
            )}
            {faceCfg.glasses === 2 && (
              <>
                <rect x="30" y="46" width="27" height="14" rx="2" fill="#1a1917" />
                <rect x="63" y="46" width="27" height="14" rx="2" fill="#1a1917" />
                <line x1="57" y1="52" x2="63" y2="52" stroke="#1a1917" strokeWidth="3" />
              </>
            )}
          </g>
          <g transform={`translate(${faceOffsets.mouth.x} ${faceOffsets.mouth.y})`} onPointerDown={startPart('mouth')} className="cursor-grab">
            <rect x="38" y="64" width="44" height="28" fill="transparent" />
            <path d={mouthPaths[faceCfg.mouth]} stroke="#1a1917" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          </g>
        </svg>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setFaceCfg((c) => ({...c, color: (c.color + 1) % 5}))} className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs cursor-pointer">Màu da</button>
          <button type="button" onClick={() => setFaceCfg((c) => ({...c, eyes: (c.eyes + 1) % 3}))} className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs cursor-pointer">Mắt</button>
          <button type="button" onClick={() => setFaceCfg((c) => ({...c, mouth: (c.mouth + 1) % 4}))} className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs cursor-pointer">Miệng</button>
          <button type="button" onClick={() => setFaceCfg((c) => ({...c, glasses: (c.glasses + 1) % 3}))} className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs cursor-pointer">Kính</button>
          <button type="button" onClick={() => setFaceCfg((c) => ({...c, hat: (c.hat + 1) % 3}))} className="px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs cursor-pointer">Mũ</button>
          <button
            type="button"
            onClick={() => {
              setFaceCfg({
                color: Math.floor(Math.random() * 5),
                eyes: Math.floor(Math.random() * 3),
                mouth: Math.floor(Math.random() * 4),
                glasses: Math.floor(Math.random() * 3),
                hat: Math.floor(Math.random() * 3),
              });
              setFaceOffsets({eyes: {x: 0, y: 0}, mouth: {x: 0, y: 0}, glasses: {x: 0, y: 0}, hat: {x: 0, y: 0}});
              playSound('pop', muted);
              bump(1);
            }}
            className="px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold cursor-pointer"
          >
            Random
          </button>
        </div>
        <p className="text-xs text-ink-muted">Chạm nút đổi kiểu hoặc kéo trực tiếp mắt, miệng, kính, mũ trên khuôn mặt!</p>
      </div>
    );
  }

  // 99: Pattern Pop (drag to pan pattern smoothly, tap to switch pattern!)
  if (num === 99) {
    const pIdx = patternSeed % 4;
    const fg = PALETTE_POOL[patternSeed % PALETTE_POOL.length];
    const bg = '#faf7f2';
    const names = ['Chấm bi', 'Sọc chéo', 'Caro', 'Hình thoi'];
    const ox = ((patternPan.x % 32) + 32) % 32;
    const oy = ((patternPan.y % 32) + 32) % 32;
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="w-64 h-48 rounded-2xl border-2 border-ink overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing">
          <svg
            width="256"
            height="192"
            viewBox="0 0 240 176"
            className="w-full h-full"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              patternDragRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                origX: patternPan.x,
                origY: patternPan.y,
                moved: false,
              };
            }}
            onPointerMove={(e) => {
              const d = patternDragRef.current;
              if (!d) return;
              const dx = e.clientX - d.startX;
              const dy = e.clientY - d.startY;
              if (Math.hypot(dx, dy) > 4) d.moved = true;
              setPatternPan({x: d.origX + dx * 0.8, y: d.origY + dy * 0.8});
            }}
            onPointerUp={() => {
              const d = patternDragRef.current;
              patternDragRef.current = null;
              if (!d) return;
              if (!d.moved) {
                setPatternSeed((s) => s + 1);
                playSound('pop', muted);
              } else {
                playSound('click', muted);
              }
              bump(1);
            }}
            onPointerCancel={() => {
              patternDragRef.current = null;
            }}
          >
            <rect width="240" height="176" fill={bg} />
            <g transform={`translate(${ox - 16} ${oy - 16})`}>
              {pIdx === 0 &&
                Array.from({length: 63}, (_, i) => (
                  <circle key={i} cx={(i % 9) * 32 + 16} cy={Math.floor(i / 9) * 32 + 16} r="8" fill={fg} opacity="0.85" />
                ))}
              {pIdx === 1 &&
                Array.from({length: 22}, (_, i) => (
                  <line key={i} x1={i * 22 - 140} y1="-32" x2={i * 22 + 80} y2="210" stroke={fg} strokeWidth="9" opacity="0.8" />
                ))}
              {pIdx === 2 &&
                Array.from({length: 63}, (_, i) =>
                  (Math.floor(i / 9) + (i % 9)) % 2 === 0 ? (
                    <rect key={i} x={(i % 9) * 32} y={Math.floor(i / 9) * 32} width="32" height="32" fill={fg} opacity="0.85" />
                  ) : null,
                )}
              {pIdx === 3 &&
                Array.from({length: 49}, (_, i) => {
                  const x = (i % 7) * 42 + 21;
                  const y = Math.floor(i / 7) * 32 + 16;
                  return <polygon key={i} points={`${x},${y - 11} ${x + 11},${y} ${x},${y + 11} ${x - 11},${y}`} fill={fg} opacity="0.85" />;
                })}
            </g>
          </svg>
        </div>
        <p className="text-xs text-ink-muted">{names[pIdx]} · Kéo trượt để dịch chuyển họa tiết, chạm để đổi mẫu mới.</p>
      </div>
    );
  }

  // 100: Surprise Me (finger-reactive cosmic burst stage!)
  const modes = [
    {label: 'Tinh tú quay tròn', bg: '#161b26'},
    {label: 'Vòng sóng cầu vồng', bg: '#221d2b'},
    {label: 'Sao băng rực rỡ', bg: '#1a2634'},
    {label: 'Hoa lửa đối xứng', bg: '#2b1e1d'},
  ];
  const m = modes[surpriseMode % modes.length];
  const fx = surpriseFocus?.x ?? 0;
  const fy = surpriseFocus?.y ?? 0;
  return (
    <div className="w-full flex flex-col items-center gap-4">
      {header}
      <div
        style={{backgroundColor: m.bg}}
        className="w-64 h-64 rounded-3xl border-3 border-ink flex items-center justify-center overflow-hidden touch-none select-none cursor-pointer"
      >
        <svg
          viewBox="-100 -100 200 200"
          className="w-full h-full"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setSurpriseFocus({
              x: ((e.clientX - r.left) / r.width) * 200 - 100,
              y: ((e.clientY - r.top) / r.height) * 200 - 100,
            });
          }}
          onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setSurpriseFocus({
              x: ((e.clientX - r.left) / r.width) * 200 - 100,
              y: ((e.clientY - r.top) / r.height) * 200 - 100,
            });
            setSurpriseMode((s) => s + 1);
            playSound('win', muted);
            bump(1);
          }}
          onPointerLeave={() => setSurpriseFocus(null)}
        >
          {Array.from({length: 14}, (_, i) => {
            const ang = (i / 14) * Math.PI * 2 + surpriseMode * 0.4 + fx * 0.01;
            const r = 42 + (i % 2) * 30;
            const cx = fx * 0.45 + Math.cos(ang) * r;
            const cy = fy * 0.45 + Math.sin(ang) * r;
            return (
              <g key={i}>
                <line x1={fx * 0.65} y1={fy * 0.65} x2={cx} y2={cy} stroke={PALETTE_POOL[(i + surpriseMode) % PALETTE_POOL.length]} strokeOpacity="0.35" strokeWidth="1.5" />
                <circle
                  cx={cx}
                  cy={cy}
                  r={surpriseMode % 2 === 0 ? 9 : 6.5}
                  fill={PALETTE_POOL[(i + surpriseMode) % PALETTE_POOL.length]}
                />
              </g>
            );
          })}
          <circle cx={fx * 0.65} cy={fy * 0.65} r="16" fill="#ffd966" />
        </svg>
      </div>
      <p className="text-xs text-ink-muted">{m.label} · Kéo ngón tay dẫn chùm sáng và chạm để bung pháo!</p>
    </div>
  );
}
