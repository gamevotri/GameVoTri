import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../../lib/sound';
import {
  generateCompactMaze,
  generateSudoku4x4,
  getSudokuConflicts,
  isValidSudoku4x4,
  makeUniqueCells,
} from '../../lib/puzzleGen';
import type {MiniGameProps} from '../../types';

interface PackProps extends MiniGameProps {
  num: number;
}

const RIDDLES = [
  {q: 'Cái gì càng rửa càng bẩn?', a: 'Nước', opts: ['Nước', 'Khăn', 'Bát', 'Xà phòng']},
  {q: 'Con gì có cổ mà không có miệng?', a: 'Cái áo', opts: ['Cái áo', 'Con rùa', 'Con cò', 'Cái bình']},
  {q: 'Càng kéo càng ngắn là gì?', a: 'Điếu thuốc', opts: ['Sợi dây', 'Điếu thuốc', 'Cây thước', 'Cái bút']},
  {q: 'Sáng 4 chân, trưa 2 chân, tối 3 chân?', a: 'Con người', opts: ['Con người', 'Con mèo', 'Cái ghế', 'Con voi']},
];

const HUES = ['#e04626', '#2d6a54', '#d99b26', '#2e6fa8', '#7c55a8'];

const SHADOW_SHAPES = [
  {name: 'Sao', path: 'M50 8 L61 36 L91 36 L67 54 L76 82 L50 65 L24 82 L33 54 L9 36 L39 36 Z', color: '#d99b26'},
  {name: 'Tim', path: 'M50 84 C20 62 10 42 18 26 C26 12 42 14 50 28 C58 14 74 12 82 26 C90 42 80 62 50 84 Z', color: '#e04626'},
  {name: 'Lục giác', path: 'M50 10 L86 30 L86 70 L50 90 L14 70 L14 30 Z', color: '#2d6a54'},
  {name: 'Mũi tên', path: 'M50 10 L88 48 L66 48 L66 86 L34 86 L34 48 L12 48 Z', color: '#2e6fa8'},
  {name: 'Trăng', path: 'M62 12 A36 36 0 1 0 62 88 A28 28 0 1 1 62 12 Z', color: '#7c55a8'},
];

const HIDDEN_PAIRS: Array<[string, string]> = [
  ['B', '8'],
  ['O', '0'],
  ['S', '5'],
  ['Z', '2'],
  ['G', '6'],
];

const SEQ_SHAPES = ['●', '■', '▲', '◆'];

function makeNumberPairRound() {
  const cards = [1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
  const a = Math.floor(Math.random() * 8);
  let b = Math.floor(Math.random() * 8);
  while (b === a) b = Math.floor(Math.random() * 8);
  return {cards, target: cards[a] + cards[b]};
}

export function LogicPack({num, muted, onScore, onPlayStart}: PackProps) {
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);

  // 141: Spot the Shadow
  const [shadowTarget, setShadowTarget] = useState(0);

  // 142: Hidden Number (5x5 deceptive pair)
  const [hiddenIdx, setHiddenIdx] = useState(() => Math.floor(Math.random() * 25));
  const [hiddenPairIdx, setHiddenPairIdx] = useState(0);

  // 143: Color Sequence | 144: Shape Sequence
  const [memSeq, setMemSeq] = useState<number[]>([0, 2]);
  const [memUser, setMemUser] = useState<number[]>([]);
  const [memLit, setMemLit] = useState<number | null>(null);

  // 145: Find the Center feedback
  const [centerFeedback, setCenterFeedback] = useState<{x: number; y: number; dist: number} | null>(null);

  // 147: Which Is Different (rotation/color 3x3)
  const [oddIdx, setOddIdx] = useState(() => Math.floor(Math.random() * 9));

  // 148: Broken Pattern (4x4 checkerboard with 1 broken tile)
  const [brokenIdx, setBrokenIdx] = useState(() => Math.floor(Math.random() * 16));

  // 149: Tiny Sudoku 4x4 (procedural unique-solution generator!)
  const [sudData, setSudData] = useState<{puzzle: number[]; solution: number[]}>(() => generateSudoku4x4(7));
  const [sudokuVals, setSudokuVals] = useState<number[]>(() => sudData.puzzle.slice());
  // 153: random diff slot when different
  const [sameDiffIdx, setSameDiffIdx] = useState(() => Math.floor(Math.random() * 4));
  // 159: dedicated Pattern Memory state (always unique target cells!)
  const [patternTargets, setPatternTargets] = useState<number[]>(() => makeUniqueCells(9, 3));
  const [patternPicked, setPatternPicked] = useState<number[]>([]);
  const [patternShowing, setPatternShowing] = useState(true);
  // 160: procedural BFS-verified exit maze
  const [exitMaze, setExitMaze] = useState<number[][]>(() => generateCompactMaze(5));
  const [exitPos, setExitPos] = useState<{r: number; c: number}>({r: 0, c: 0});

  // 150: Number Pair (guaranteed solvable!)
  const [pairRound, setPairRound] = useState(() => makeNumberPairRound());
  const [pickedNums, setPickedNums] = useState<number[]>([]);

  // 151–160 existing state preserved
  const [riddleIdx, setRiddleIdx] = useState(0);
  const [dotCount, setDotCount] = useState(() => 4 + Math.floor(Math.random() * 8));
  const [samePair, setSamePair] = useState(() => Math.random() < 0.5);
  const [orderSizes, setOrderSizes] = useState([28, 42, 56, 70].sort(() => Math.random() - 0.5));
  const [nextOrder, setNextOrder] = useState(0);

  const [memBusy, setMemBusy] = useState(false);
  const [patternErr, setPatternErr] = useState(false);
  const timersRef = useRef<number[]>([]);

  const defer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const bump = useCallback(
    (d = 1) => {
      if (!started) {
        setStarted(true);
        onPlayStart();
      }
      playSound('win', muted);
      setScore((s) => {
        const n = s + d;
        onScore(n, 'higher');
        return n;
      });
    },
    [muted, onPlayStart, onScore, started],
  );

  const playMemSeq = useCallback(
    (seq: number[]) => {
      clearTimers();
      setMemBusy(true);
      setMemLit(null);
      seq.forEach((v, i) => {
        defer(() => setMemLit(v), i * 520 + 180);
        defer(() => setMemLit(null), i * 520 + 420);
      });
      defer(() => setMemBusy(false), seq.length * 520 + 120);
    },
    [clearTimers, defer],
  );

  useEffect(() => {
    if (num === 143 || num === 144) {
      playMemSeq(memSeq);
    }
  }, [num, memSeq, playMemSeq]);

  const header = (
    <div className="w-full flex items-center justify-between text-sm text-ink-muted tabular-nums mb-4">
      <span>
        {num === 143 || num === 144 ? 'Cấp' : 'Hoàn thành'} <strong className="text-ink font-mono">{score}</strong>
      </span>
      <button
        type="button"
        onClick={() => {
          setOddIdx(Math.floor(Math.random() * 9));
          setBrokenIdx(Math.floor(Math.random() * 16));
          setHiddenIdx(Math.floor(Math.random() * 25));
          setHiddenPairIdx((i) => (i + 1) % HIDDEN_PAIRS.length);
          setDotCount(4 + Math.floor(Math.random() * 8));
          const nextSud = generateSudoku4x4(Math.min(9, 7 + Math.floor(score / 2)));
          setSudData(nextSud);
          setSudokuVals(nextSud.puzzle.slice());
          setSameDiffIdx(Math.floor(Math.random() * 4));
          setPatternTargets(makeUniqueCells(9, Math.min(5, 3 + Math.floor(score / 3))));
          setPatternPicked([]);
          setPatternShowing(true);
          setExitMaze(generateCompactMaze(score >= 3 ? 6 : 5));
          setExitPos({r: 0, c: 0});
          setPickedNums([]);
          setPairRound(makeNumberPairRound());
          setOrderSizes([28, 42, 56, 70].sort(() => Math.random() - 0.5));
          setNextOrder(0);
          setCenterFeedback(null);
          if (num === 143 || num === 144) {
            const fresh = [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)];
            setMemSeq(fresh);
            setMemUser([]);
          }
        }}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Câu mới
      </button>
    </div>
  );

  // 141: Spot the Shadow
  if (num === 141) {
    const target = SHADOW_SHAPES[shadowTarget];
    const opts = [0, 1, 2, 3]
      .map((k) => SHADOW_SHAPES[(shadowTarget + k) % SHADOW_SHAPES.length])
      .sort((a, b) => a.name.localeCompare(b.name));
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="w-32 h-32 rounded-2xl border-2 border-hairline bg-surface flex items-center justify-center p-3">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <path d={target.path} fill="#1a1917" />
          </svg>
        </div>
        <p className="text-xs text-ink-muted">Chọn hình màu khớp chính xác với chiếc bóng đen phía trên.</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-[360px]">
          {opts.map((s) => (
            <button
              key={s.name}
              type="button"
              onClick={() => {
                if (s.name === target.name) {
                  bump(1);
                  setShadowTarget((shadowTarget + 1 + Math.floor(Math.random() * (SHADOW_SHAPES.length - 1))) % SHADOW_SHAPES.length);
                } else {
                  playSound('error', muted);
                }
              }}
              className="h-20 rounded-xl border-2 border-hairline bg-surface hover:border-accent p-2.5 flex items-center justify-center cursor-pointer"
            >
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <path d={s.path} fill={s.color} />
              </svg>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 142: Hidden Number (5x5 deceptive character grid)
  if (num === 142) {
    const [decoy, targetChar] = HIDDEN_PAIRS[hiddenPairIdx];
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">
          Tìm duy nhất con số <strong className="text-accent font-mono">{targetChar}</strong> ẩn giữa đám chữ <strong>{decoy}</strong>:
        </p>
        <div className="grid grid-cols-5 gap-1.5 w-full max-w-[280px]">
          {Array.from({length: 25}, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (i === hiddenIdx) {
                  bump(1);
                  setHiddenIdx(Math.floor(Math.random() * 25));
                  setHiddenPairIdx((p) => (p + 1) % HIDDEN_PAIRS.length);
                } else {
                  playSound('error', muted);
                }
              }}
              className="h-12 rounded-lg border border-hairline bg-surface hover:border-accent font-mono text-lg font-bold text-ink cursor-pointer"
            >
              {i === hiddenIdx ? targetChar : decoy}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 143: Color Sequence | 144: Shape Sequence
  if (num === 143 || num === 144) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-xs text-ink-muted">
          {memBusy
            ? 'Hãy quan sát thứ tự phát sáng...'
            : `Ghi nhớ chuỗi ${memSeq.length} ${num === 143 ? 'màu' : 'hình'} và bấm lại đúng thứ tự.`}
        </p>
        <div className="grid grid-cols-2 gap-3 w-full max-w-[280px]">
          {[0, 1, 2, 3].map((idx) => (
            <button
              key={idx}
              type="button"
              disabled={memBusy}
              style={{backgroundColor: num === 143 ? HUES[idx] : undefined}}
              onClick={() => {
                if (memBusy) return;
                const expected = memSeq[memUser.length];
                if (idx === expected) {
                  playSound('pop', muted);
                  const next = [...memUser, idx];
                  if (next.length === memSeq.length) {
                    bump(1);
                    setMemUser([]);
                    setMemSeq((s) => [...s, Math.floor(Math.random() * 4)]);
                  } else {
                    setMemUser(next);
                  }
                } else {
                  playSound('error', muted);
                  setMemUser([]);
                  playMemSeq(memSeq);
                }
              }}
              className={`h-24 rounded-2xl border-3 flex items-center justify-center font-display text-4xl font-bold cursor-pointer transition-all disabled:cursor-default ${
                memLit === idx
                  ? 'border-ink scale-105 brightness-125 bg-[#ffd25a]'
                  : num === 143
                    ? 'border-ink/25 opacity-80'
                    : 'border-hairline bg-surface text-ink'
              }`}
            >
              {num === 144 ? SEQ_SHAPES[idx] : ''}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => playMemSeq(memSeq)} className="text-xs text-ink-muted underline cursor-pointer">
          Phát lại chuỗi
        </button>
      </div>
    );
  }

  // 145: Find the Center (with error distance feedback dot!)
  if (num === 145) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = e.clientX - rect.left;
            const relY = e.clientY - rect.top;
            const dist = Math.round(Math.hypot(relX - rect.width / 2, relY - rect.height / 2));
            setCenterFeedback({x: (relX / rect.width) * 100, y: (relY / rect.height) * 100, dist});
            if (dist < 18) bump(1);
            else playSound('error', muted);
          }}
          className="relative w-52 h-52 rounded-full border-4 border-ink bg-surface cursor-crosshair"
        >
          {centerFeedback && (
            <>
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-sage block" />
              <span
                style={{left: `${centerFeedback.x}%`, top: `${centerFeedback.y}%`}}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-accent block"
              />
            </>
          )}
        </div>
        <p className="text-xs text-ink-muted">
          {centerFeedback ? `Lệch ${centerFeedback.dist}px (cần < 18px để ghi điểm).` : 'Chạm thật gần chính giữa vòng tròn.'}
        </p>
      </div>
    );
  }

  // 146: Count the Dots | 155: Line Count
  if (num === 146 || num === 155) {
    const opts = [dotCount - 1, dotCount, dotCount + 1, dotCount + 2].filter((v) => v > 0);
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="w-full max-w-[360px] h-40 rounded-2xl border border-hairline bg-surface flex flex-wrap items-center justify-center gap-3 p-4">
          {Array.from({length: dotCount}, (_, i) =>
            num === 155 ? (
              <span key={i} className="w-1.5 h-16 rounded-full bg-ink rotate-12 block" />
            ) : (
              <span key={i} style={{backgroundColor: HUES[i % HUES.length]}} className="w-7 h-7 rounded-full border border-ink block" />
            ),
          )}
        </div>
        <div className="flex items-center gap-2">
          {opts.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                if (opt === dotCount) {
                  bump(1);
                  setDotCount(4 + Math.floor(Math.random() * 8));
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
      </div>
    );
  }

  // 147: Which Is Different (rotation angle difference!)
  if (num === 147) {
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">Tìm duy nhất hình khác góc xoay trong lưới.</p>
        <div className="grid grid-cols-3 gap-3 w-full max-w-[290px]">
          {Array.from({length: 9}, (_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (idx === oddIdx) {
                  bump(1);
                  setOddIdx(Math.floor(Math.random() * 9));
                } else {
                  playSound('error', muted);
                }
              }}
              className="h-22 rounded-xl border-2 border-hairline bg-surface hover:border-accent flex items-center justify-center cursor-pointer"
            >
              <span
                style={{transform: idx === oddIdx ? 'rotate(45deg)' : 'rotate(0deg)'}}
                className="w-9 h-9 bg-sage rounded-md border-2 border-ink block"
              />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 148: Broken Pattern (4x4 alternating pattern with 1 broken tile!)
  if (num === 148) {
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">Chỉ ra ô duy nhất làm hỏng quy luật caro.</p>
        <div className="grid grid-cols-4 gap-2 w-full max-w-[280px]">
          {Array.from({length: 16}, (_, idx) => {
            const r = Math.floor(idx / 4);
            const c = idx % 4;
            const expectedDark = (r + c) % 2 === 0;
            const actualDark = idx === brokenIdx ? !expectedDark : expectedDark;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (idx === brokenIdx) {
                    bump(1);
                    setBrokenIdx(Math.floor(Math.random() * 16));
                  } else {
                    playSound('error', muted);
                  }
                }}
                className={`h-14 rounded-xl border-2 border-ink/15 cursor-pointer ${
                  actualDark ? 'bg-[#2c3a4b]' : 'bg-[#f2cf7e]'
                }`}
              />
            );
          })}
        </div>
      </div>
    );
  }

  // 149: Tiny Sudoku 4x4 (unique-solution procedural generator + conflict highlights!)
  if (num === 149) {
    const conflicts = getSudokuConflicts(sudokuVals);
    const nextSud = (blanks: number) => {
      const g = generateSudoku4x4(blanks);
      setSudData(g);
      setSudokuVals(g.puzzle.slice());
    };
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">Chạm ô trống để điền 1–4 sao cho không trùng hàng, cột và ô vuông 2×2.</p>
        <div className="grid grid-cols-4 gap-1.5 w-full max-w-[270px] p-2 rounded-2xl bg-ink/10 border-2 border-ink">
          {sudokuVals.map((v, idx) => {
            const fixed = sudData.puzzle[idx] !== 0;
            const r = Math.floor(idx / 4);
            const c = idx % 4;
            const isBad = !fixed && conflicts.has(idx);
            const boxRight = c === 1 ? 'mr-1' : '';
            const boxBot = r === 1 ? 'mb-1' : '';
            return (
              <button
                key={idx}
                type="button"
                disabled={fixed}
                onClick={() => {
                  const next = sudokuVals.slice();
                  next[idx] = (next[idx] % 4) + 1;
                  setSudokuVals(next);
                  playSound('click', muted);
                  if (isValidSudoku4x4(next)) {
                    bump(1);
                    const blanks = Math.min(9, 7 + Math.floor((score + 1) / 2));
                    defer(() => nextSud(blanks), 500);
                  }
                }}
                className={`aspect-square rounded-lg border-2 font-mono text-xl font-bold transition-colors ${boxRight} ${boxBot} ${
                  fixed
                    ? 'bg-surface-muted border-hairline text-ink'
                    : isBad
                      ? 'bg-[#fde1db] border-accent text-accent cursor-pointer'
                      : 'bg-surface border-sage/60 text-[#2e6fa8] cursor-pointer'
                }`}
              >
                {v || ''}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => nextSud(Math.min(9, 7 + Math.floor(score / 2)))}
          className="px-4 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
        >
          Tạo bảng Sudoku mới
        </button>
      </div>
    );
  }

  // 150: Number Pair (guaranteed solvable!)
  if (num === 150) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-sm text-ink-muted">
          Tìm 2 số có tổng bằng <strong className="text-accent font-mono text-xl">{pairRound.target}</strong>
        </p>
        <div className="grid grid-cols-4 gap-2.5 w-full max-w-[320px]">
          {pairRound.cards.map((v, idx) => {
            const active = pickedNums.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (active) {
                    setPickedNums(pickedNums.filter((i) => i !== idx));
                    return;
                  }
                  const next = [...pickedNums, idx];
                  if (next.length === 2) {
                    if (pairRound.cards[next[0]] + pairRound.cards[next[1]] === pairRound.target) {
                      bump(1);
                      setPairRound(makeNumberPairRound());
                    } else {
                      playSound('error', muted);
                    }
                    setPickedNums([]);
                  } else {
                    setPickedNums(next);
                    playSound('click', muted);
                  }
                }}
                className={`h-16 rounded-xl border-2 font-mono text-xl font-bold cursor-pointer ${
                  active ? 'bg-accent text-white border-ink' : 'bg-surface border-hairline text-ink'
                }`}
              >
                {v}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 151: Hidden Object (5x5 hide a star among geometric shapes!)
  if (num === 151) {
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <p className="text-xs text-ink-muted">Quét mắt tìm duy nhất ngôi sao <strong>★</strong> giấu giữa đám hình.</p>
        <div className="grid grid-cols-5 gap-1.5 w-full max-w-[290px]">
          {Array.from({length: 25}, (_, i) => {
            const isStar = i === hiddenIdx;
            const decoys = ['●', '■', '◆', '▲'];
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  if (isStar) {
                    bump(1);
                    setHiddenIdx(Math.floor(Math.random() * 25));
                  } else {
                    playSound('error', muted);
                  }
                }}
                className="h-12 rounded-lg border border-hairline bg-surface hover:border-accent flex items-center justify-center text-lg cursor-pointer text-ink-muted"
              >
                <span className={isStar ? 'text-ink font-bold' : 'opacity-65'}>
                  {isStar ? '★' : decoys[i % decoys.length]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 152: Shape Rotation (pick exact 90° clockwise rotation!)
  if (num === 152) {
    const baseDeg = (score * 90) % 360;
    const correctDeg = (baseDeg + 90) % 360;
    const opts = [0, 90, 180, 270].map((d) => ({deg: d, ok: d === correctDeg}));
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-xs text-ink-muted">Chọn hình đúng sau khi xoay <strong>90° cùng chiều kim đồng hồ</strong>:</p>
        <div className="w-24 h-24 rounded-2xl border-2 border-ink bg-surface flex items-center justify-center">
          <svg width="56" height="56" viewBox="0 0 60 60" style={{transform: `rotate(${baseDeg}deg)`}}>
            <path d="M16 10 L42 10 L42 22 L28 22 L28 32 L38 32 L38 42 L28 42 L28 52 L16 52 Z" fill="#e04626" stroke="#1a1917" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-[360px]">
          {opts.map((o) => (
            <button
              key={o.deg}
              type="button"
              onClick={() => {
                if (o.ok) bump(1);
                else playSound('error', muted);
              }}
              className="h-20 rounded-xl border-2 border-hairline bg-surface hover:border-accent flex items-center justify-center cursor-pointer"
            >
              <svg width="46" height="46" viewBox="0 0 60 60" style={{transform: `rotate(${o.deg}deg)`}}>
                <path d="M16 10 L42 10 L42 22 L28 22 L28 32 L38 32 L38 42 L28 42 L28 52 L16 52 Z" fill="#2e6fa8" stroke="#1a1917" strokeWidth="3" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 153: Same or Not (compare two 2x2 color grids with random diff slot!)
  if (num === 153) {
    const baseColors = [0, 1, 2, 3].map((i) => HUES[(i + score) % HUES.length]);
    const rightColors = samePair
      ? baseColors
      : baseColors.map((c, i) => (i === sameDiffIdx ? HUES[(score + sameDiffIdx + 1) % HUES.length] : c));
    const answerSame = (pickedSame: boolean) => {
      if (pickedSame === samePair) bump(1);
      else playSound('error', muted);
      setSamePair(Math.random() < 0.5);
      setSameDiffIdx(Math.floor(Math.random() * 4));
    };
    return (
      <div className="w-full flex flex-col items-center gap-5">
        {header}
        <div className="flex items-center gap-6">
          <div className="grid grid-cols-2 gap-1.5 p-2 rounded-2xl border-2 border-ink bg-surface">
            {baseColors.map((c, i) => (
              <span key={i} style={{backgroundColor: c}} className="w-11 h-11 rounded-lg block" />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5 p-2 rounded-2xl border-2 border-ink bg-surface">
            {rightColors.map((c, i) => (
              <span key={i} style={{backgroundColor: c}} className="w-11 h-11 rounded-lg block" />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => answerSame(true)}
            className="px-6 py-2.5 rounded-xl bg-sage text-white font-semibold cursor-pointer"
          >
            Giống
          </button>
          <button
            type="button"
            onClick={() => answerSame(false)}
            className="px-6 py-2.5 rounded-xl bg-ink text-white font-semibold cursor-pointer"
          >
            Khác
          </button>
        </div>
      </div>
    );
  }

  // 154: Missing Color (5-slot rainbow gradient!)
  if (num === 154) {
    const startH = (score * 43) % 360;
    const strip = [0, 1, 2, 3, 4].map((i) => `hsl(${(startH + i * 32) % 360}, 70%, 54%)`);
    const missIdx = (score + 2) % 5;
    const missingColor = strip[missIdx];
    const wrongColors = [1, 2, 3].map((k) => `hsl(${(startH + missIdx * 32 + k * 75) % 360}, 70%, 54%)`);
    const opts = [{c: missingColor, ok: true}, ...wrongColors.map((c) => ({c, ok: false}))].sort((a, b) => a.c.localeCompare(b.c));
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-xs text-ink-muted">Chọn màu còn thiếu để hoàn thiện dải cầu vồng 5 ô:</p>
        <div className="grid grid-cols-5 gap-2 w-full max-w-[360px]">
          {strip.map((c, i) => (
            <div
              key={i}
              style={{backgroundColor: i === missIdx ? '#faf8f3' : c}}
              className="h-16 rounded-xl border-2 border-ink/25 flex items-center justify-center font-bold text-ink-muted"
            >
              {i === missIdx ? '?' : ''}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-3 w-full max-w-[320px]">
          {opts.map((o) => (
            <button
              key={o.c}
              type="button"
              onClick={() => {
                if (o.ok) bump(1);
                else playSound('error', muted);
              }}
              style={{backgroundColor: o.c}}
              className="h-14 rounded-xl border-2 border-ink cursor-pointer hover:scale-105 transition-transform"
            />
          ))}
        </div>
      </div>
    );
  }

  // 156: Which Is Closer (distance to red dot!)
  if (num === 156) {
    const red = {x: 150, y: 100};
    const a = {x: 40 + ((score * 37) % 100), y: 40 + ((score * 53) % 120)};
    const b = {x: 170 + ((score * 29) % 100), y: 35 + ((score * 41) % 125)};
    const dA = Math.hypot(a.x - red.x, a.y - red.y);
    const dB = Math.hypot(b.x - red.x, b.y - red.y);
    const answer = dA <= dB ? 'A' : 'B';
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className="text-xs text-ink-muted">Chấm nào nằm gần điểm <strong>đỏ</strong> hơn?</p>
        <svg width="300" height="200" viewBox="0 0 300 200" className="rounded-2xl border border-hairline bg-surface">
          <circle cx={red.x} cy={red.y} r="10" fill="#e04626" />
          <circle cx={a.x} cy={a.y} r="16" fill="#2e6fa8" stroke="#1a1917" strokeWidth="2" />
          <text x={a.x} y={a.y + 5} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="bold">A</text>
          <circle cx={b.x} cy={b.y} r="16" fill="#2d6a54" stroke="#1a1917" strokeWidth="2" />
          <text x={b.x} y={b.y + 5} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="bold">B</text>
        </svg>
        <div className="flex items-center gap-3">
          {(['A', 'B'] as const).map((pick) => (
            <button
              key={pick}
              type="button"
              onClick={() => {
                if (pick === answer) bump(1);
                else playSound('error', muted);
              }}
              className={`px-7 py-2.5 rounded-xl text-white font-semibold cursor-pointer ${pick === 'A' ? 'bg-[#2e6fa8]' : 'bg-sage'}`}
            >
              Chấm {pick}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 157: Tiny Riddle (expanded Vietnamese pool!)
  if (num === 157) {
    const moreRiddles = [
      ...RIDDLES,
      {q: 'Cái gì đi nằm, đứng nằm, nằm lại đứng?', a: 'Bàn chân', opts: ['Bàn chân', 'Cái chổi', 'Quyển sách', 'Cái gối']},
      {q: 'Cái gì có răng mà không bao giờ ăn?', a: 'Cái lược', opts: ['Cái lược', 'Con cá sấu', 'Cái kéo', 'Bánh răng']},
      {q: 'Cái gì đập thì sống, không đập thì chết?', a: 'Trái tim', opts: ['Trái tim', 'Cái trống', 'Quả bóng', 'Cánh cửa']},
      {q: 'Mùa gì nóng nhất trong năm nhưng ai cũng chờ?', a: 'Mùa hè', opts: ['Mùa hè', 'Mùa thu', 'Mùa đông', 'Mùa xuân']},
    ];
    const r = moreRiddles[riddleIdx % moreRiddles.length];
    return (
      <div className="w-full flex flex-col items-center gap-5">
        {header}
        <p className="font-display text-xl font-bold text-ink text-center max-w-md">{r.q}</p>
        <div className="grid grid-cols-2 gap-3 w-full max-w-[340px]">
          {r.opts.map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => {
                if (o === r.a) {
                  bump(1);
                  setRiddleIdx((i) => i + 1);
                } else {
                  playSound('error', muted);
                }
              }}
              className="py-3.5 rounded-xl border-2 border-hairline bg-surface hover:border-accent font-medium text-ink cursor-pointer"
            >
              {o}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 158: Order Matters
  if (num === 158) {
    const sorted = [...orderSizes].sort((a, b) => a - b);
    return (
      <div className="w-full flex flex-col items-center gap-5">
        {header}
        <p className="text-xs text-ink-muted">Chạm các vòng tròn từ nhỏ nhất đến lớn nhất ({nextOrder}/4).</p>
        <div className="flex items-center justify-center gap-4 min-h-[120px]">
          {orderSizes.map((sz, i) => {
            const done = sz < sorted[nextOrder];
            return (
              <button
                key={i}
                type="button"
                disabled={done}
                onClick={() => {
                  if (sz === sorted[nextOrder]) {
                    playSound('pop', muted);
                    if (nextOrder === sorted.length - 1) {
                      bump(1);
                      setNextOrder(0);
                      setOrderSizes([28, 42, 56, 70].sort(() => Math.random() - 0.5));
                    } else {
                      setNextOrder(nextOrder + 1);
                    }
                  } else {
                    playSound('error', muted);
                  }
                }}
                style={{width: sz, height: sz}}
                className={`rounded-full border-2 border-ink cursor-pointer ${done ? 'bg-surface-muted opacity-40' : 'bg-sage'}`}
              />
            );
          })}
        </div>
      </div>
    );
  }

  // 159: Pattern Memory (guaranteed unique target cells, scaling count!)
  if (num === 159) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <p className={`text-xs ${patternErr ? 'text-accent font-semibold' : 'text-ink-muted'}`}>
          {patternErr
            ? 'Sai mẫu rồi — hãy xem lại các ô vàng!'
            : patternShowing
              ? 'Ghi nhớ các ô màu vàng rồi nhấn Bắt đầu tô!'
              : `Tô lại đúng ${patternTargets.length} ô vừa ghi nhớ!`}
        </p>
        <div className="grid grid-cols-3 gap-2 w-full max-w-[260px]">
          {Array.from({length: 9}, (_, i) => {
            const lit = patternShowing ? patternTargets.includes(i) : patternPicked.includes(i);
            return (
              <button
                key={i}
                type="button"
                disabled={patternShowing || patternErr}
                onClick={() => {
                  const next = patternPicked.includes(i)
                    ? patternPicked.filter((v) => v !== i)
                    : [...patternPicked, i];
                  setPatternPicked(next);
                  playSound('click', muted);
                  if (next.length === patternTargets.length) {
                    if (patternTargets.every((t) => next.includes(t))) {
                      bump(1);
                      const nextCount = Math.min(5, 3 + Math.floor((score + 1) / 3));
                      defer(() => {
                        setPatternTargets(makeUniqueCells(9, nextCount));
                        setPatternPicked([]);
                        setPatternShowing(true);
                      }, 320);
                    } else {
                      playSound('error', muted);
                      setPatternErr(true);
                      defer(() => {
                        setPatternErr(false);
                        setPatternPicked([]);
                        setPatternShowing(true);
                      }, 600);
                    }
                  }
                }}
                className={`h-20 rounded-xl border-2 cursor-pointer transition-colors ${
                  lit ? 'bg-[#ffd25a] border-ink' : 'bg-surface border-hairline'
                }`}
              />
            );
          })}
        </div>
        {patternShowing && (
          <button
            type="button"
            onClick={() => {
              setPatternErr(false);
              setPatternPicked([]);
              setPatternShowing(false);
            }}
            className="px-6 py-2 rounded-xl bg-accent text-white text-sm font-semibold cursor-pointer"
          >
            Bắt đầu tô
          </button>
        )}
      </div>
    );
  }

  // 160: Find the Exit (procedural BFS-verified solvable maze, scales 5x5 -> 6x6!)
  const exitSize = exitMaze.length;
  return (
    <div className="w-full flex flex-col items-center gap-3">
      {header}
      <p className="text-xs text-ink-muted">Chạm các ô vàng kề cạnh để đi từ góc trên trái ra cửa xanh.</p>
      <div
        className="grid gap-1.5 p-2 rounded-2xl border border-hairline bg-surface w-full max-w-[300px]"
        style={{gridTemplateColumns: `repeat(${exitSize}, minmax(0, 1fr))`}}
      >
        {exitMaze.flatMap((row, r) =>
          row.map((cell, c) => {
            const isHere = r === exitPos.r && c === exitPos.c;
            const isGoal = r === exitSize - 1 && c === exitSize - 1;
            const isAdj = Math.abs(r - exitPos.r) + Math.abs(c - exitPos.c) === 1 && cell === 0;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={!isAdj}
                onClick={() => {
                  setExitPos({r, c});
                  playSound('click', muted);
                  if (isGoal) {
                    bump(1);
                    const nextSize = score + 1 >= 3 ? 6 : 5;
                    defer(() => {
                      setExitMaze(generateCompactMaze(nextSize));
                      setExitPos({r: 0, c: 0});
                    }, 300);
                  }
                }}
                className={`aspect-square rounded-lg flex items-center justify-center ${
                  cell === 1
                    ? 'bg-[#2c3a4b]'
                    : isGoal
                      ? 'bg-sage/35 border-2 border-sage cursor-pointer'
                      : isAdj
                        ? 'bg-[#fff7df] border border-accent cursor-pointer'
                        : 'bg-[#f2ede4]'
                }`}
              >
                {isHere && <span className="w-6 h-6 rounded-full bg-accent border-2 border-ink block" />}
                {isGoal && !isHere && <span className="text-[11px] font-bold text-sage">RA</span>}
              </button>
            );
          }),
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          setExitMaze(generateCompactMaze(score >= 3 ? 6 : 5));
          setExitPos({r: 0, c: 0});
        }}
        className="px-4 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
      >
        Đổi mê cung mới
      </button>
    </div>
  );
}
