import {useMemo, useRef, useState} from 'react';
import {Check, Copy, Eye, EyeOff, RotateCcw, Shuffle} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';
import {EDU_STORAGE_KEYS, loadJson, saveJson, WORD_SEARCH_PRESETS} from './eduStorage';
import {
  generateWordSearch,
  getSelectionLineCells,
  matchSelectedWord,
  parseWordSearchTerms,
  type WordSearchCellCoord,
  type WordSearchDifficulty,
} from './eduToolsLogic';

interface StoredWordSearchConfig {
  presetKey: string;
  size: number;
  difficulty: WordSearchDifficulty;
  wordsText: string;
}

const FOUND_CELL_STYLES = [
  'bg-emerald-200 border-emerald-500 text-emerald-950',
  'bg-sky-200 border-sky-500 text-sky-950',
  'bg-amber-200 border-amber-500 text-amber-950',
  'bg-rose-200 border-rose-500 text-rose-950',
  'bg-violet-200 border-violet-500 text-violet-950',
  'bg-teal-200 border-teal-500 text-teal-950',
];

function coordKey(r: number, c: number): string {
  return `${r}:${c}`;
}

export function EduWordSearch({muted, onScore, onPlayStart}: MiniGameProps) {
  const initialConfig = useMemo<StoredWordSearchConfig>(() => {
    const fallback: StoredWordSearchConfig = {
      presetKey: 'school',
      size: 10,
      difficulty: 'medium',
      wordsText: WORD_SEARCH_PRESETS.school.words.join('\n'),
    };
    const loaded = loadJson<StoredWordSearchConfig>(EDU_STORAGE_KEYS.wordSearch, fallback);
    if (!loaded || !loaded.wordsText?.trim()) return fallback;
    return loaded;
  }, []);

  const [presetKey, setPresetKey] = useState(initialConfig.presetKey);
  const [size, setSize] = useState(initialConfig.size);
  const [difficulty, setDifficulty] = useState<WordSearchDifficulty>(initialConfig.difficulty);
  const [wordsText, setWordsText] = useState(initialConfig.wordsText);
  const [puzzle, setPuzzle] = useState(() =>
    generateWordSearch(
      parseWordSearchTerms(initialConfig.wordsText),
      initialConfig.size,
      initialConfig.difficulty,
    ),
  );
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [showAnswers, setShowAnswers] = useState(false);
  const [selectionStart, setSelectionStart] = useState<WordSearchCellCoord | null>(null);
  const [hoverEnd, setHoverEnd] = useState<WordSearchCellCoord | null>(null);
  const [copied, setCopied] = useState(false);
  const startedRef = useRef(false);

  const parsedTerms = useMemo(() => parseWordSearchTerms(wordsText), [wordsText]);
  const foundSet = useMemo(() => new Set(foundWords), [foundWords]);

  const foundCellColorMap = useMemo(() => {
    const map = new Map<string, number>();
    foundWords.forEach((word, wIdx) => {
      const placed = puzzle.placedWords.find((p) => p.word === word);
      placed?.cells.forEach((cell) => {
        map.set(coordKey(cell.row, cell.col), wIdx % FOUND_CELL_STYLES.length);
      });
    });
    return map;
  }, [foundWords, puzzle.placedWords]);

  const answerCellSet = useMemo(() => {
    const set = new Set<string>();
    if (!showAnswers) return set;
    for (const pw of puzzle.placedWords) {
      for (const cell of pw.cells) {
        set.add(coordKey(cell.row, cell.col));
      }
    }
    return set;
  }, [showAnswers, puzzle.placedWords]);

  const previewCellSet = useMemo(() => {
    const set = new Set<string>();
    if (!selectionStart) return set;
    if (!hoverEnd) {
      set.add(coordKey(selectionStart.row, selectionStart.col));
      return set;
    }
    const line = getSelectionLineCells(selectionStart, hoverEnd);
    if (!line) {
      set.add(coordKey(selectionStart.row, selectionStart.col));
      return set;
    }
    for (const c of line) set.add(coordKey(c.row, c.col));
    return set;
  }, [selectionStart, hoverEnd]);

  const rebuildPuzzle = (
    nextText = wordsText,
    nextSize = size,
    nextDiff = difficulty,
    nextPreset = presetKey,
  ) => {
    const terms = parseWordSearchTerms(nextText);
    const nextPuzzle = generateWordSearch(terms, nextSize, nextDiff);
    setPuzzle(nextPuzzle);
    setFoundWords([]);
    setSelectionStart(null);
    setHoverEnd(null);
    setShowAnswers(false);
    saveJson<StoredWordSearchConfig>(EDU_STORAGE_KEYS.wordSearch, {
      presetKey: nextPreset,
      size: nextSize,
      difficulty: nextDiff,
      wordsText: nextText,
    });
    playSound('click', muted);
  };

  const handleSelectPreset = (key: string) => {
    const preset = WORD_SEARCH_PRESETS[key];
    if (!preset) return;
    const text = preset.words.join('\n');
    setPresetKey(key);
    setWordsText(text);
    rebuildPuzzle(text, size, difficulty, key);
  };

  const handleCellClick = (row: number, col: number) => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }

    if (!selectionStart) {
      setSelectionStart({row, col});
      setHoverEnd({row, col});
      playSound('tick', muted);
      return;
    }

    if (selectionStart.row === row && selectionStart.col === col) {
      setSelectionStart(null);
      setHoverEnd(null);
      return;
    }

    const line = getSelectionLineCells(selectionStart, {row, col});
    if (!line) {
      // Shift start smoothly to clicked cell if not aligned straight/diagonal
      setSelectionStart({row, col});
      setHoverEnd({row, col});
      return;
    }

    const matched = matchSelectedWord(puzzle, line, foundSet);
    if (matched) {
      const nextFound = [...foundWords, matched.word];
      setFoundWords(nextFound);
      onScore(nextFound.length, 'higher');
      playSound(nextFound.length === puzzle.placedWords.length ? 'win' : 'coin', muted);
    } else {
      playSound('error', muted);
    }
    setSelectionStart(null);
    setHoverEnd(null);
  };

  const handleCopyGrid = () => {
    const gridLines = puzzle.grid.map((row) => row.join(' ')).join('\n');
    const bank = puzzle.placedWords.map((w) => w.displayWord).join(', ');
    navigator.clipboard?.writeText(`${gridLines}\n\nTừ cần tìm: ${bank}`).catch(() => {});
    setCopied(true);
    playSound('click', muted);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const allSolved = puzzle.placedWords.length > 0 && foundWords.length === puzzle.placedWords.length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
      {/* Main Word Search Grid */}
      <div className="lg:col-span-7 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-4 py-2.5">
          <div className="text-xs font-medium text-ink-muted tabular-nums">
            Đã tìm thấy:{' '}
            <strong data-testid="wordsearch-progress" className="text-ink">
              {foundWords.length}/{puzzle.placedWords.length}
            </strong>{' '}
            từ
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowAnswers((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                showAnswers
                  ? 'bg-amber-100 border-amber-400 text-ink'
                  : 'bg-surface border-hairline text-ink-muted hover:text-ink'
              }`}
            >
              {showAnswers ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showAnswers ? 'Ẩn đáp án' : 'Đáp án giáo viên'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyGrid}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Đã chép' : 'Chép bảng'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border-2 border-ink bg-surface p-3 sm:p-4 shadow-xs">
          <div
            data-testid="wordsearch-grid"
            className="grid gap-1 select-none"
            style={{gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`}}
            onMouseLeave={() => {
              if (selectionStart) setHoverEnd(selectionStart);
            }}
          >
            {puzzle.grid.map((rowArr, r) =>
              rowArr.map((letter, c) => {
                const key = coordKey(r, c);
                const foundToneIdx = foundCellColorMap.get(key);
                const isPreview = previewCellSet.has(key);
                const isAnswer = answerCellSet.has(key);

                let cls = 'bg-paper border-hairline text-ink hover:border-ink';
                if (foundToneIdx !== undefined) {
                  cls = FOUND_CELL_STYLES[foundToneIdx];
                } else if (isPreview) {
                  cls = 'bg-accent text-white border-ink';
                } else if (isAnswer) {
                  cls = 'bg-amber-100 border-amber-500 text-ink font-extrabold';
                }

                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={`Ô hàng ${r + 1} cột ${c + 1} chữ ${letter}`}
                    onClick={() => handleCellClick(r, c)}
                    onMouseEnter={() => {
                      if (selectionStart) setHoverEnd({row: r, col: c});
                    }}
                    className={`aspect-square rounded-md border flex items-center justify-center font-mono font-bold transition-colors cursor-pointer ${cls} ${
                      puzzle.size >= 12 ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
                    }`}
                  >
                    {letter}
                  </button>
                );
              }),
            )}
          </div>

          <p className="text-xs text-ink-muted mt-3 text-center">
            {selectionStart
              ? 'Bấm vào chữ cái cuối cùng của từ (theo hàng ngang, dọc hoặc chéo).'
              : 'Cách chọn: Bấm chữ cái đầu tiên, sau đó bấm chữ cái cuối cùng của từ.'}
          </p>
        </div>

        {/* Word Bank */}
        <div className="rounded-xl border border-hairline bg-surface p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Danh sách từ cần tìm ({puzzle.placedWords.length})
            </h4>
            {allSolved && (
              <span className="text-xs font-bold text-emerald-700">
                Hoàn thành tất cả!
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {puzzle.placedWords.map((pw) => {
              const isFound = foundSet.has(pw.word);
              return (
                <span
                  key={pw.word}
                  className={`px-2.5 py-1 rounded-md border text-xs font-semibold ${
                    isFound
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 line-through'
                      : 'bg-paper border-hairline text-ink'
                  }`}
                >
                  {pw.displayWord}
                </span>
              );
            })}
          </div>
          {puzzle.unplacedWords.length > 0 && (
            <p className="text-[11px] text-amber-700 mt-2">
              Không đủ chỗ xếp: {puzzle.unplacedWords.join(', ')} (hãy tăng kích thước bảng).
            </p>
          )}
        </div>
      </div>

      {/* Setup Panel */}
      <div className="lg:col-span-5 rounded-xl border border-hairline bg-surface p-4 space-y-4">
        <h3 className="text-sm font-semibold text-ink border-b border-hairline pb-2">
          Thiết lập bài tìm từ
        </h3>

        <div>
          <span className="text-xs font-medium text-ink-muted block mb-1.5">Chủ đề mẫu</span>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(WORD_SEARCH_PRESETS).map(([k, p]) => (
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

        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="text-xs font-medium text-ink-muted block mb-1.5">Kích thước</span>
            <div className="flex gap-1">
              {[8, 10, 12].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => {
                    setSize(sz);
                    rebuildPuzzle(wordsText, sz, difficulty, presetKey);
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    size === sz ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted'
                  }`}
                >
                  {sz}×{sz}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ws-diff-select" className="text-xs font-medium text-ink-muted block mb-1.5">
              Hướng xếp chữ
            </label>
            <select
              id="ws-diff-select"
              value={difficulty}
              onChange={(e) => {
                const next = e.target.value as WordSearchDifficulty;
                setDifficulty(next);
                rebuildPuzzle(wordsText, size, next, presetKey);
              }}
              className="w-full rounded-md border border-hairline bg-paper px-2.5 py-1.5 text-xs font-medium text-ink"
            >
              <option value="easy">Dễ (Ngang & Dọc)</option>
              <option value="medium">Vừa (Thêm chéo)</option>
              <option value="hard">Khó (Đủ 8 hướng)</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="ws-words-textarea" className="text-xs font-medium text-ink-muted block mb-1.5">
            Từ vựng ({parsedTerms.length} từ, tự bỏ dấu tiếng Việt khi xếp ô)
          </label>
          <textarea
            id="ws-words-textarea"
            rows={7}
            value={wordsText}
            onChange={(e) => setWordsText(e.target.value)}
            placeholder="Nhập danh sách từ khóa, mỗi dòng 1 từ..."
            className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm font-mono text-ink leading-relaxed focus:outline-none focus:ring-2 focus:ring-accent/35 resize-y"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => rebuildPuzzle(wordsText, size, difficulty, 'custom')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            <span>Tạo bảng mới</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFoundWords([]);
              setSelectionStart(null);
              setHoverEnd(null);
              playSound('click', muted);
            }}
            className="inline-flex items-center gap-1 px-3 py-2.5 rounded-lg border border-hairline text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Làm lại</span>
          </button>
        </div>
      </div>
    </div>
  );
}
