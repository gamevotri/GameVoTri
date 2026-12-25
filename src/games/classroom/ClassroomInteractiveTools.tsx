import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Check, Copy, Dices, Plus, RotateCcw, Shuffle, Sparkles, Trophy, Volume2} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';
import {
  checkBingoLines,
  computeClickRate,
  createBingoGrid,
  parseRosterText,
  shuffleArray,
  splitIntoTeams,
  type BingoCell,
  type BingoGridSize,
} from './classroomLogic';
import {RosterEditor} from './RosterEditor';
import {loadClassroomRoster, saveClassroomRoster} from './rosterStorage';
import {DiceCoin3DStage} from './Classroom3DExtras';

/* ==========================================================================
   1. BINGO LỚP HỌC (Thay thế link ngoài bị chặn)
   ========================================================================== */
const BINGO_PRESETS: Record<string, {label: string; terms: string[]}> = {
  numbers30: {
    label: 'Số 1–30',
    terms: Array.from({length: 30}, (_, i) => String(i + 1)),
  },
  numbers75: {
    label: 'Số 1–75',
    terms: Array.from({length: 75}, (_, i) => String(i + 1)),
  },
  english: {
    label: 'Từ vựng Tiếng Anh',
    terms: [
      'Apple', 'Book', 'Cat', 'Dog', 'Earth', 'Flower', 'Guitar', 'Happy', 'Island',
      'Jacket', 'Kite', 'Lemon', 'Mountain', 'Notebook', 'Ocean', 'Pencil', 'Queen',
      'Rainbow', 'Star', 'Tiger', 'Umbrella', 'Violin', 'Water', 'Yellow', 'Zebra',
    ],
  },
  math: {
    label: 'Phép tính nhanh',
    terms: [
      '2×3=6', '4×5=20', '7×8=56', '9×9=81', '6×7=42', '8×8=64', '3×9=27', '5×6=30',
      '12+18', '45-17', '36÷4', '48÷6', '72÷8', '90÷9', '11×5', '15×2', '25×4',
      '100-35', '14+29', '8×4', '9×6', '7×7', '63÷7', '54÷9', '81÷9',
    ],
  },
};

export function ClassroomBingoGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [presetKey, setPresetKey] = useState<string>('numbers30');
  const [termsText, setTermsText] = useState<string>(() => BINGO_PRESETS.numbers30.terms.join('\n'));
  const [gridSize, setGridSize] = useState<BingoGridSize>(5);
  const [freeCenter, setFreeCenter] = useState(true);
  const [cells, setCells] = useState<BingoCell[]>(() =>
    createBingoGrid(BINGO_PRESETS.numbers30.terms, 5, true),
  );
  const [marked, setMarked] = useState<boolean[]>(() => {
    const init = Array(25).fill(false);
    init[12] = true;
    return init;
  });
  const [calledItems, setCalledItems] = useState<string[]>([]);
  const [bingoWins, setBingoWins] = useState(0);
  const startedRef = useRef(false);
  const celebratedCountRef = useRef(0);

  const parsedTerms = useMemo(() => parseRosterText(termsText), [termsText]);

  const regenerateCard = useCallback(
    (nextTerms = parsedTerms, nextSize = gridSize, nextFree = freeCenter) => {
      const card = createBingoGrid(nextTerms, nextSize, nextFree);
      setCells(card);
      setMarked(card.map((c) => c.isFree));
      setCalledItems([]);
      celebratedCountRef.current = 0;
      playSound('click', muted);
    },
    [parsedTerms, gridSize, freeCenter, muted],
  );

  const lines = useMemo(() => checkBingoLines(marked, gridSize), [marked, gridSize]);
  const winningCellSet = useMemo(() => new Set(lines.flat()), [lines]);

  const handleSelectPreset = (key: string) => {
    setPresetKey(key);
    const terms = BINGO_PRESETS[key].terms;
    setTermsText(terms.join('\n'));
    regenerateCard(terms, gridSize, freeCenter);
  };

  const toggleCell = (index: number) => {
    if (cells[index]?.isFree) return;
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    setMarked((prev) => {
      const next = [...prev];
      next[index] = !next[index];
      const nextLines = checkBingoLines(next, gridSize);
      if (nextLines.length > celebratedCountRef.current) {
        celebratedCountRef.current = nextLines.length;
        setBingoWins((w) => {
          const updated = w + 1;
          onScore(updated, 'higher');
          return updated;
        });
        playSound('win', muted);
      } else {
        playSound('pop', muted);
      }
      return next;
    });
  };

  const callNextItem = () => {
    const pool = parsedTerms.filter((t) => !calledItems.includes(t));
    if (pool.length === 0) return;
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setCalledItems((prev) => [picked, ...prev]);
    // Also auto-highlight on card if it exists
    const matchIdx = cells.findIndex((c) => !c.isFree && c.label.toLowerCase() === picked.toLowerCase());
    if (matchIdx >= 0 && !marked[matchIdx]) {
      toggleCell(matchIdx);
    } else {
      playSound('coin', muted);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
      <div className="lg:col-span-7 flex flex-col gap-3">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-4 py-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => regenerateCard()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
              <span>Tạo thẻ Bingo mới</span>
            </button>
            <button
              type="button"
              onClick={callNextItem}
              disabled={calledItems.length >= parsedTerms.length}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink hover:bg-[#2f2d29] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Gọi ô tiếp theo</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            {([3, 4, 5] as BingoGridSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setGridSize(sz);
                  regenerateCard(parsedTerms, sz, freeCenter);
                }}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  gridSize === sz ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted hover:text-ink'
                }`}
              >
                {sz}×{sz}
              </button>
            ))}
          </div>
        </div>

        {/* Caller banner */}
        {calledItems.length > 0 && (
          <div className="rounded-xl border border-hairline bg-amber-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-ink-muted">Vừa gọi:</span>
              <span className="font-display text-xl font-bold text-accent">{calledItems[0]}</span>
            </div>
            <span className="text-xs text-ink-muted truncate max-w-xs">
              Đã gọi ({calledItems.length}): {calledItems.slice(0, 6).join(', ')}
              {calledItems.length > 6 ? '...' : ''}
            </span>
          </div>
        )}

        {/* Bingo Card */}
        <div className="rounded-2xl border-2 border-ink bg-surface p-4 shadow-xs w-full max-w-[620px] mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="font-display text-2xl font-extrabold tracking-widest text-accent">
              BINGO
            </div>
            {lines.length > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold animate-pop-in">
                <Trophy className="w-3.5 h-3.5" />
                <span>BINGO! ({lines.length} hàng thắng)</span>
              </div>
            )}
          </div>

          <div
            className="grid gap-2"
            style={{gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`}}
          >
            {cells.map((cell) => {
              const isMarked = Boolean(marked[cell.index]);
              const isWin = winningCellSet.has(cell.index);
              return (
                <button
                  key={cell.index}
                  type="button"
                  onClick={() => toggleCell(cell.index)}
                  className={`aspect-square rounded-xl border-2 px-1 flex items-center justify-center text-center font-bold transition-all cursor-pointer select-none ${
                    isWin
                      ? 'bg-emerald-500 text-white border-ink scale-[1.02] animate-stamp-3d'
                      : isMarked
                        ? 'bg-accent text-white border-ink animate-stamp-3d'
                        : 'bg-paper text-ink border-hairline hover:border-ink hover:-translate-y-0.5'
                  } ${gridSize === 5 ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'}`}
                >
                  <span className="line-clamp-2 leading-tight">{cell.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right config */}
      <div className="lg:col-span-5 flex flex-col gap-3 rounded-xl border border-hairline bg-surface p-4">
        <div>
          <span className="text-xs font-semibold text-ink block mb-2">Bộ chủ đề có sẵn</span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(BINGO_PRESETS).map(([k, p]) => (
              <button
                key={k}
                type="button"
                onClick={() => handleSelectPreset(k)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  presetKey === k ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted hover:text-ink'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="bingo-terms-input" className="text-xs font-semibold text-ink block mb-1.5">
            Từ khóa / Con số ({parsedTerms.length} mục)
          </label>
          <textarea
            id="bingo-terms-input"
            rows={7}
            value={termsText}
            onChange={(e) => setTermsText(e.target.value)}
            placeholder="Nhập danh sách số hoặc từ vựng (mỗi dòng một mục)..."
            className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/35 resize-y"
          />
        </div>

        {gridSize % 2 === 1 && (
          <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={freeCenter}
              onChange={(e) => {
                setFreeCenter(e.target.checked);
                regenerateCard(parsedTerms, gridSize, e.target.checked);
              }}
              className="accent-accent w-4 h-4 rounded cursor-pointer"
            />
            <span>Ô giữa miễn phí (FREE)</span>
          </label>
        )}

        <div className="text-xs text-ink-muted pt-1 border-t border-hairline">
          Số ván đạt BINGO phiên này: <strong className="text-ink">{bingoWins}</strong>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   2. SPACEBAR CLICKER (Thay thế link ngoài bị chặn)
   ========================================================================== */
const CLICKER_DURATIONS = [5, 10, 15, 30, 60];

export function ClassroomSpacebarClickerGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [durationSec, setDurationSec] = useState(10);
  const [status, setStatus] = useState<'ready' | 'running' | 'finished'>('ready');
  const [clicks, setClicks] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [pressedVisual, setPressedVisual] = useState(false);

  const statusRef = useRef(status);
  statusRef.current = status;
  const clicksRef = useRef(clicks);
  clicksRef.current = clicks;
  const durationRef = useRef(durationSec);
  durationRef.current = durationSec;
  const startedBeforeRef = useRef(false);
  const endAtRef = useRef(0);

  const resetChallenge = useCallback(
    (nextDuration = durationRef.current) => {
      setStatus('ready');
      statusRef.current = 'ready';
      setClicks(0);
      clicksRef.current = 0;
      setTimeLeft(nextDuration);
    },
    [],
  );

  const registerHit = useCallback(() => {
    if (statusRef.current === 'finished') return;

    if (statusRef.current === 'ready') {
      if (!startedBeforeRef.current) {
        startedBeforeRef.current = true;
        onPlayStart();
      }
      endAtRef.current = performance.now() + durationRef.current * 1000;
      statusRef.current = 'running';
      setStatus('running');
    }

    const next = clicksRef.current + 1;
    clicksRef.current = next;
    setClicks(next);
    setPressedVisual(true);
    playSound('tick', muted, 1 + Math.min(0.4, next * 0.005));
    window.setTimeout(() => setPressedVisual(false), 75);
  }, [muted, onPlayStart]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) {
          registerHit();
        }
      } else if ((e.key === 'r' || e.key === 'R') && statusRef.current === 'finished') {
        resetChallenge();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [registerHit, resetChallenge]);

  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, (endAtRef.current - performance.now()) / 1000);
      setTimeLeft(rem);
      if (rem <= 0) {
        window.clearInterval(id);
        statusRef.current = 'finished';
        setStatus('finished');
        onScore(clicksRef.current, 'higher');
        playSound('win', muted);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [status, muted, onScore]);

  const elapsed = status === 'ready' ? 0 : Math.max(0.1, durationSec - timeLeft);
  const liveCps = status === 'ready' ? 0 : computeClickRate(clicks, status === 'finished' ? durationSec : elapsed);

  const getRankLabel = (cps: number) => {
    if (cps >= 11) return 'Siêu nhân bàn phím!';
    if (cps >= 8) return 'Tốc độ ánh sáng';
    if (cps >= 5.5) return 'Phản xạ cực nhanh';
    return 'Khởi động ấm tay';
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-5 py-2">
      {/* Duration selector */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs text-ink-muted mr-1">Thời gian thi:</span>
        {CLICKER_DURATIONS.map((sec) => (
          <button
            key={sec}
            type="button"
            disabled={status === 'running'}
            onClick={() => {
              setDurationSec(sec);
              resetChallenge(sec);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50 ${
              durationSec === sec
                ? 'bg-ink text-white'
                : 'bg-surface border border-hairline text-ink-muted hover:text-ink'
            }`}
          >
            {sec} giây
          </button>
        ))}
      </div>

      {/* Live metrics */}
      <div className="grid grid-cols-3 gap-3 w-full">
        <div className="rounded-xl border border-hairline bg-surface p-4 text-center">
          <span className="text-xs text-ink-muted block mb-1">Số lần bấm</span>
          <span
            data-testid="spacebar-click-count"
            className="font-mono text-3xl sm:text-4xl font-bold text-ink tabular-nums"
          >
            {clicks}
          </span>
        </div>
        <div className="rounded-xl border border-hairline bg-surface p-4 text-center">
          <span className="text-xs text-ink-muted block mb-1">Còn lại</span>
          <span className="font-mono text-3xl sm:text-4xl font-bold text-accent tabular-nums">
            {timeLeft.toFixed(1)}s
          </span>
        </div>
        <div className="rounded-xl border border-hairline bg-surface p-4 text-center">
          <span className="text-xs text-ink-muted block mb-1">Tốc độ</span>
          <span className="font-mono text-3xl sm:text-4xl font-bold text-ink tabular-nums">
            {liveCps.toFixed(1)}
          </span>
          <span className="text-[11px] text-ink-muted block">lần/giây</span>
        </div>
      </div>

      {/* Big tactile 3D mechanical Spacebar keycap */}
      <div className="scene-3d w-full rounded-2xl border border-hairline bg-[#1e293b] p-6 sm:p-8 shadow-md flex flex-col items-center">
        <button
          type="button"
          onClick={registerHit}
          disabled={status === 'finished'}
          data-pressed={pressedVisual ? 'true' : 'false'}
          className="keycap-3d w-full max-w-lg h-32 rounded-2xl border-2 border-slate-700 bg-gradient-to-b from-white to-slate-100 flex flex-col items-center justify-center gap-1 select-none cursor-pointer disabled:opacity-65"
        >
          <span className="font-mono text-xl sm:text-2xl font-extrabold tracking-widest text-ink">
            [ SPACEBAR ]
          </span>
          <span className="text-xs text-ink-muted">
            {status === 'ready'
              ? 'Nhấn phím Space hoặc chạm vào đây để bắt đầu!'
              : status === 'running'
                ? 'Gõ nhanh hết cỡ!'
                : 'Hết giờ!'}
          </span>
        </button>
      </div>

      {status === 'finished' && (
        <div className="w-full rounded-2xl border border-hairline bg-amber-50 p-5 text-center animate-pop-in">
          <p className="text-xs uppercase tracking-wider font-semibold text-ink-muted">Kết quả</p>
          <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink mt-1">
            {clicks} lần · {liveCps.toFixed(2)} CPS
          </h3>
          <p className="text-sm font-medium text-accent mt-1">{getRankLabel(liveCps)}</p>
          {highScore && highScore > 0 && (
            <p className="text-xs text-ink-muted mt-1">Kỷ lục tốt nhất: {highScore} lần</p>
          )}
          <button
            type="button"
            onClick={() => resetChallenge()}
            className="mt-4 inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Thử lại</span>
          </button>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   3. CHIA NHÓM NGẪU NHIÊN
   ========================================================================== */
const TEAM_COLORS = [
  'bg-sky-50 border-sky-300',
  'bg-rose-50 border-rose-300',
  'bg-emerald-50 border-emerald-300',
  'bg-amber-50 border-amber-300',
  'bg-violet-50 border-violet-300',
  'bg-teal-50 border-teal-300',
  'bg-orange-50 border-orange-300',
  'bg-indigo-50 border-indigo-300',
];

export function ClassroomTeamGeneratorGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [students, setStudents] = useState<string[]>(() => loadClassroomRoster());
  const [teamCount, setTeamCount] = useState(3);
  const [teams, setTeams] = useState<string[][]>(() => splitIntoTeams(loadClassroomRoster(), 3));
  const [copied, setCopied] = useState(false);
  const [rounds, setRounds] = useState(0);
  const startedRef = useRef(false);

  const handleRosterChange = (next: string[]) => {
    setStudents(next);
    saveClassroomRoster(next);
  };

  const generateTeams = () => {
    if (students.length < 2) return;
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    const res = splitIntoTeams(students, teamCount);
    setTeams(res);
    setCopied(false);
    const next = rounds + 1;
    setRounds(next);
    onScore(next, 'higher');
    playSound('win', muted);
  };

  const copyTeams = () => {
    const text = teams.map((t, i) => `Đội ${i + 1}: ${t.join(', ')}`).join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    playSound('click', muted);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
      <div className="lg:col-span-8 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-surface px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-ink-muted">Số nhóm:</span>
            {[2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setTeamCount(n)}
                className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                  teamCount === n ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted hover:text-ink'
                }`}
              >
                {n} đội
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={generateTeams}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
              <span>Chia nhóm ngay</span>
            </button>
            <button
              type="button"
              onClick={copyTeams}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-hairline text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {teams.map((members, idx) => (
            <div
              key={idx}
              className={`rounded-xl border p-4 ${TEAM_COLORS[idx % TEAM_COLORS.length]}`}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-display font-bold text-base text-ink">Đội {idx + 1}</h4>
                <span className="text-xs font-medium text-ink-muted">{members.length} bạn</span>
              </div>
              <ul className="space-y-1 text-sm text-ink">
                {members.map((m, mi) => (
                  <li key={`${m}-${mi}`} className="font-medium">
                    • {m}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-4">
        <RosterEditor students={students} onChangeStudents={handleRosterChange} />
      </div>
    </div>
  );
}

/* ==========================================================================
   4. TRẮC NGHIỆM LỚP HỌC
   ========================================================================== */
interface QuizQuestion {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
}

const DEFAULT_QUIZ: QuizQuestion[] = [
  {
    prompt: 'Thủ đô của Việt Nam là thành phố nào?',
    options: ['TP. Hồ Chí Minh', 'Đà Nẵng', 'Hà Nội', 'Huế'],
    correctIndex: 2,
  },
  {
    prompt: 'Kết quả của phép tính 12 × 8 bằng bao nhiêu?',
    options: ['84', '96', '104', '88'],
    correctIndex: 1,
  },
  {
    prompt: 'Hành tinh nào gần Mặt Trời nhất trong Hệ Mặt Trời?',
    options: ['Sao Thủy', 'Sao Kim', 'Trái Đất', 'Sao Hỏa'],
    correctIndex: 0,
  },
  {
    prompt: 'Từ tiếng Anh "Butterfly" có nghĩa là con vật nào?',
    options: ['Con ong', 'Con chuồn chuồn', 'Con bướm', 'Con kiến'],
    correctIndex: 2,
  },
  {
    prompt: 'Một năm nhuận có tất cả bao nhiêu ngày?',
    options: ['364 ngày', '365 ngày', '366 ngày', '360 ngày'],
    correctIndex: 2,
  },
];

export function ClassroomMultipleChoiceGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(DEFAULT_QUIZ);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [showAddForm, setShowAddForm] = useState(false);

  const [newPrompt, setNewPrompt] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIdx, setCorrectIdx] = useState(0);
  const startedRef = useRef(false);

  const q = questions[currentIdx] ?? questions[0];

  const handleSelect = (idx: number) => {
    if (selectedIdx !== null) return;
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    setSelectedIdx(idx);
    if (idx === q.correctIndex) {
      const nextScore = score + 10;
      setScore(nextScore);
      onScore(nextScore, 'higher');
      playSound('combo', muted);
    } else {
      playSound('error', muted);
    }
  };

  const nextQuestion = () => {
    setSelectedIdx(null);
    setCurrentIdx((i) => (i + 1) % questions.length);
    playSound('click', muted);
  };

  const addQuestion = () => {
    if (!newPrompt.trim() || !optA.trim() || !optB.trim()) return;
    const item: QuizQuestion = {
      prompt: newPrompt.trim(),
      options: [
        optA.trim(),
        optB.trim(),
        optC.trim() || 'Đáp án C',
        optD.trim() || 'Đáp án D',
      ],
      correctIndex: correctIdx,
    };
    setQuestions((prev) => [...prev, item]);
    setNewPrompt('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setShowAddForm(false);
    setCurrentIdx(questions.length);
    setSelectedIdx(null);
    playSound('pop', muted);
  };

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-ink-muted">
            Câu {currentIdx + 1}/{questions.length} · Điểm lớp: <strong className="text-ink">{score}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCurrentIdx(0);
                setSelectedIdx(null);
                setScore(0);
                playSound('click', muted);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Chơi lại</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted font-medium text-ink cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddForm ? 'Đóng form' : 'Thêm câu hỏi mới'}</span>
            </button>
          </div>
        </div>
        <div className="w-full h-2 rounded-full bg-surface-muted overflow-hidden border border-hairline">
          <div
            className="h-full bg-accent transition-all duration-300"
            style={{width: `${Math.round(((currentIdx + 1) / Math.max(1, questions.length)) * 100)}%`}}
          />
        </div>
      </div>

      {showAddForm && (
        <div
          data-presentation-hide="true"
          className="rounded-xl border border-hairline bg-surface p-4 space-y-3"
        >
          <input
            type="text"
            value={newPrompt}
            onChange={(e) => setNewPrompt(e.target.value)}
            placeholder="Nhập câu hỏi..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-hairline bg-paper"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              {lbl: 'A', val: optA, set: setOptA, idx: 0},
              {lbl: 'B', val: optB, set: setOptB, idx: 1},
              {lbl: 'C', val: optC, set: setOptC, idx: 2},
              {lbl: 'D', val: optD, set: setOptD, idx: 3},
            ].map((o) => (
              <div key={o.lbl} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="correct-opt"
                  checked={correctIdx === o.idx}
                  onChange={() => setCorrectIdx(o.idx)}
                  aria-label={`Chọn ${o.lbl} làm đáp án đúng`}
                  className="accent-accent cursor-pointer"
                />
                <input
                  type="text"
                  value={o.val}
                  onChange={(e) => o.set(e.target.value)}
                  placeholder={`Đáp án ${o.lbl}`}
                  className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-hairline bg-paper"
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addQuestion}
            className="px-4 py-2 rounded-lg bg-accent text-white text-xs font-semibold cursor-pointer"
          >
            Lưu câu hỏi vào bộ đề
          </button>
        </div>
      )}

      <div className="rounded-2xl border-2 border-ink bg-surface p-6 shadow-xs space-y-5">
        <h3 className="font-display text-xl sm:text-2xl font-bold text-ink leading-snug">
          {q.prompt}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {q.options.map((opt, idx) => {
            const labels = ['A', 'B', 'C', 'D'];
            const revealed = selectedIdx !== null;
            const isCorrect = idx === q.correctIndex;
            const isChosen = idx === selectedIdx;

            let tone = 'bg-paper border-hairline hover:border-ink text-ink';
            if (revealed) {
              if (isCorrect) {
                tone = 'bg-emerald-500 text-white border-ink';
              } else if (isChosen) {
                tone = 'bg-rose-500 text-white border-ink';
              } else {
                tone = 'bg-surface-muted text-ink-muted border-hairline opacity-70';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelect(idx)}
                className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left font-semibold transition-all cursor-pointer ${tone}`}
              >
                <span className="w-8 h-8 rounded-lg bg-ink/10 flex items-center justify-center font-mono text-sm font-bold shrink-0">
                  {labels[idx]}
                </span>
                <span className="text-sm sm:text-base">{opt}</span>
              </button>
            );
          })}
        </div>

        {selectedIdx !== null && (
          <div className="flex items-center justify-between pt-2 border-t border-hairline">
            <span className="text-sm font-semibold text-ink">
              {selectedIdx === q.correctIndex ? 'Chính xác! +10 điểm' : `Chưa đúng — Đáp án đúng là ${['A', 'B', 'C', 'D'][q.correctIndex]}`}
            </span>
            <button
              type="button"
              onClick={nextQuestion}
              className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
            >
              Câu tiếp theo →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ==========================================================================
   5. GIEO XÚC XẮC & TUNG XU
   ========================================================================== */
const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
};

export function ClassroomDiceRollerGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [mode, setMode] = useState<'dice' | 'coin'>('dice');
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [diceCount, setDiceCount] = useState(2);
  const [diceValues, setDiceValues] = useState<number[]>([5, 6]);
  const [coinSide, setCoinSide] = useState<'Ngửa' | 'Sấp'>('Ngửa');
  const [rolling, setRolling] = useState(false);
  const [rollTrigger, setRollTrigger] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [rolls, setRolls] = useState(0);
  const startedRef = useRef(false);

  const rollNow = () => {
    if (rolling) return;
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    setRolling(true);
    playSound('whoosh', muted);

    if (viewMode === '3d') {
      const nextRolls = rolls + 1;
      if (mode === 'dice') {
        const finalVals = Array.from({length: diceCount}, () => 1 + Math.floor(Math.random() * 6));
        setDiceValues(finalVals);
        setRollTrigger((t) => t + 1);
        window.setTimeout(() => {
          setRolling(false);
          setRolls(nextRolls);
          onScore(nextRolls, 'higher');
          const sum = finalVals.reduce((a, b) => a + b, 0);
          setHistory((prev) => [`[${finalVals.join(' + ')}] = ${sum}`, ...prev].slice(0, 8));
          playSound('coin', muted);
        }, 940);
      } else {
        const res: 'Ngửa' | 'Sấp' = Math.random() > 0.5 ? 'Ngửa' : 'Sấp';
        setCoinSide(res);
        setRollTrigger((t) => t + 1);
        window.setTimeout(() => {
          setRolling(false);
          setRolls(nextRolls);
          onScore(nextRolls, 'higher');
          setHistory((prev) => [`Đồng xu: ${res}`, ...prev].slice(0, 8));
          playSound('coin', muted);
        }, 940);
      }
      return;
    }

    let step = 0;
    const id = window.setInterval(() => {
      step += 1;
      if (mode === 'dice') {
        setDiceValues(Array.from({length: diceCount}, () => 1 + Math.floor(Math.random() * 6)));
      } else {
        setCoinSide(Math.random() > 0.5 ? 'Ngửa' : 'Sấp');
      }
      playSound('tick', muted);

      if (step >= 9) {
        window.clearInterval(id);
        setRolling(false);
        const nextRolls = rolls + 1;
        setRolls(nextRolls);
        onScore(nextRolls, 'higher');
        playSound('coin', muted);

        if (mode === 'dice') {
          const finalVals = Array.from({length: diceCount}, () => 1 + Math.floor(Math.random() * 6));
          setDiceValues(finalVals);
          const sum = finalVals.reduce((a, b) => a + b, 0);
          setHistory((prev) => [`[${finalVals.join(' + ')}] = ${sum}`, ...prev].slice(0, 8));
        } else {
          const res = Math.random() > 0.5 ? 'Ngửa' : 'Sấp';
          setCoinSide(res);
          setHistory((prev) => [`Đồng xu: ${res}`, ...prev].slice(0, 8));
        }
      }
    }, 70);
  };

  const totalSum = diceValues.reduce((a, b) => a + b, 0);

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-5 py-2">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
          <button
            type="button"
            onClick={() => setMode('dice')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'dice' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Xúc xắc D6
          </button>
          <button
            type="button"
            onClick={() => setMode('coin')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'coin' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Tung đồng xu
          </button>
        </div>

        <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
          <button
            type="button"
            onClick={() => setViewMode('3d')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              viewMode === '3d' ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
            }`}
          >
            3D
          </button>
          <button
            type="button"
            onClick={() => setViewMode('2d')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              viewMode === '2d' ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
            }`}
          >
            2D
          </button>
        </div>

        {mode === 'dice' && (
          <div className="flex items-center gap-1 text-xs">
            {[1, 2, 3, 4, 6].map((n) => (
              <button
                key={n}
                type="button"
                disabled={rolling}
                onClick={() => {
                  setDiceCount(n);
                  setDiceValues(Array.from({length: n}, () => 1 + Math.floor(Math.random() * 6)));
                }}
                className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                  diceCount === n ? 'bg-ink text-white' : 'bg-surface border border-hairline text-ink-muted'
                }`}
              >
                {n} viên
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Arena */}
      {viewMode === '3d' ? (
        <div className="w-full flex flex-col gap-3">
          <DiceCoin3DStage
            mode={mode}
            diceCount={diceCount}
            diceValues={diceValues}
            coinSide={coinSide}
            rollTrigger={rollTrigger}
            muted={muted}
          />
          <p className="text-center font-display text-2xl font-bold text-ink tabular-nums">
            {mode === 'dice' ? (
              <>
                Tổng điểm: <span className="text-accent">{rolling ? '...' : totalSum}</span>
              </>
            ) : (
              <>
                Kết quả: <span className="text-accent">{rolling ? 'Đang tung...' : coinSide}</span>
              </>
            )}
          </p>
        </div>
      ) : (
        <div className="w-full rounded-2xl border border-hairline bg-[#efe7d8] p-8 flex flex-col items-center justify-center gap-5 min-h-[260px]">
          {mode === 'dice' ? (
            <>
              <div className="flex flex-wrap items-center justify-center gap-4">
                {diceValues.map((val, idx) => (
                  <svg
                    key={idx}
                    width="86"
                    height="86"
                    viewBox="0 0 100 100"
                    className={`drop-shadow-sm transition-transform ${rolling ? 'scale-95 rotate-6' : ''}`}
                  >
                    <rect x="4" y="4" width="92" height="92" rx="18" fill="#faf8f3" stroke="#1a1917" strokeWidth="4" />
                    {(PIP_POSITIONS[val] || PIP_POSITIONS[1]).map(([px, py], pi) => (
                      <circle key={pi} cx={px} cy={py} r="9" fill={val === 1 || val === 4 ? '#e04626' : '#1a1917'} />
                    ))}
                  </svg>
                ))}
              </div>
              <p className="font-display text-2xl font-bold text-ink tabular-nums">
                Tổng điểm: <span className="text-accent">{totalSum}</span>
              </p>
            </>
          ) : (
            <div
              className={`w-36 h-36 rounded-full border-4 border-ink bg-amber-300 flex flex-col items-center justify-center shadow-md transition-transform ${
                rolling ? 'scale-90 rotate-12' : 'animate-pop-in'
              }`}
            >
              <Sparkles className="w-6 h-6 text-ink mb-1" />
              <span className="font-display text-2xl font-extrabold text-ink">{coinSide}</span>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={rollNow}
        disabled={rolling}
        className="inline-flex items-center gap-2 px-8 py-3 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-55 text-white font-semibold cursor-pointer"
      >
        <Dices className="w-5 h-5" />
        <span>{rolling ? 'Đang gieo...' : mode === 'dice' ? 'Gieo xúc xắc' : 'Tung đồng xu'}</span>
      </button>

      {history.length > 0 && (
        <div className="w-full rounded-xl border border-hairline bg-surface p-3 text-xs text-ink-muted">
          <span className="font-semibold text-ink mr-2">Lịch sử gần đây:</span>
          <span>{history.join(' · ')}</span>
        </div>
      )}
    </div>
  );
}
