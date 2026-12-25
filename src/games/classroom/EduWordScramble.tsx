import {useMemo, useRef, useState} from 'react';
import {Check, Eye, RotateCcw, Shuffle} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';
import {
  EDU_STORAGE_KEYS,
  loadJson,
  saveJson,
  SCRAMBLE_LETTER_PRESETS,
  SCRAMBLE_SENTENCE_PRESETS,
} from './eduStorage';
import {
  checkScrambleAnswer,
  formatScrambleLines,
  parseScrambleLines,
  scrambleTokens,
  type ScrambleItem,
  type ScrambleMode,
} from './eduToolsLogic';

interface StoredScrambleState {
  mode: ScrambleMode;
  presetKey: string;
  items: ScrambleItem[];
}

export function EduWordScramble({muted, onScore, onPlayStart}: MiniGameProps) {
  const initial = useMemo<StoredScrambleState>(() => {
    const fallback: StoredScrambleState = {
      mode: 'letters',
      presetKey: 'english',
      items: SCRAMBLE_LETTER_PRESETS.english.items,
    };
    const loaded = loadJson<StoredScrambleState>(EDU_STORAGE_KEYS.scramble, fallback);
    if (!loaded || !Array.isArray(loaded.items) || loaded.items.length === 0) return fallback;
    return loaded;
  }, []);

  const [mode, setMode] = useState<ScrambleMode>(initial.mode);
  const [presetKey, setPresetKey] = useState(initial.presetKey);
  const [items, setItems] = useState<ScrambleItem[]>(initial.items);
  const [editorText, setEditorText] = useState(() => formatScrambleLines(initial.items));
  const [currentIdx, setCurrentIdx] = useState(0);
  const [scrambled, setScrambled] = useState<string[]>(() =>
    scrambleTokens(initial.items[0]?.answer ?? '', initial.mode),
  );
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong' | 'revealed'>('none');
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const startedRef = useRef(false);

  const currentItem = items[currentIdx] ?? items[0];
  const presets = mode === 'letters' ? SCRAMBLE_LETTER_PRESETS : SCRAMBLE_SENTENCE_PRESETS;

  const loadItem = (list: ScrambleItem[], idx: number, nextMode: ScrambleMode) => {
    const safeIdx = ((idx % list.length) + list.length) % list.length;
    setCurrentIdx(safeIdx);
    setScrambled(scrambleTokens(list[safeIdx]?.answer ?? '', nextMode));
    setPickedIndices([]);
    setFeedback('none');
    setShowHint(false);
  };

  const persistAndLoad = (nextMode: ScrambleMode, nextKey: string, nextItems: ScrambleItem[]) => {
    setMode(nextMode);
    setPresetKey(nextKey);
    setItems(nextItems);
    setEditorText(formatScrambleLines(nextItems));
    loadItem(nextItems, 0, nextMode);
    saveJson<StoredScrambleState>(EDU_STORAGE_KEYS.scramble, {
      mode: nextMode,
      presetKey: nextKey,
      items: nextItems,
    });
  };

  const handlePickToken = (tokenIdx: number) => {
    if (pickedIndices.includes(tokenIdx) || feedback === 'correct' || feedback === 'revealed') return;
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    setPickedIndices((prev) => [...prev, tokenIdx]);
    setFeedback('none');
    playSound('tick', muted);
  };

  const handleUndoToken = (pos: number) => {
    if (feedback === 'correct' || feedback === 'revealed') return;
    setPickedIndices((prev) => prev.filter((_, i) => i !== pos));
    setFeedback('none');
    playSound('click', muted);
  };

  const handleCheck = () => {
    if (!currentItem) return;
    const guessTokens = pickedIndices.map((i) => scrambled[i]);
    const ok = checkScrambleAnswer(guessTokens, currentItem.answer, mode);
    if (ok) {
      setFeedback('correct');
      const next = correctCount + 1;
      setCorrectCount(next);
      onScore(next, 'higher');
      playSound('win', muted);
    } else {
      setFeedback('wrong');
      playSound('error', muted);
    }
  };

  const handleSwitchMode = (nextMode: ScrambleMode) => {
    const nextPresets = nextMode === 'letters' ? SCRAMBLE_LETTER_PRESETS : SCRAMBLE_SENTENCE_PRESETS;
    const firstKey = Object.keys(nextPresets)[0];
    persistAndLoad(nextMode, firstKey, nextPresets[firstKey].items);
    playSound('click', muted);
  };

  const handleApplyEditor = () => {
    const parsed = parseScrambleLines(editorText);
    if (parsed.length === 0) return;
    persistAndLoad(mode, 'custom', parsed);
    playSound('pop', muted);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
      {/* Main board */}
      <div className="lg:col-span-8 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-4 py-2.5">
          <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
            <button
              type="button"
              onClick={() => handleSwitchMode('letters')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                mode === 'letters' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Xếp chữ cái
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('sentence')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                mode === 'sentence' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Xếp từ thành câu
            </button>
          </div>
          <span className="text-xs text-ink-muted tabular-nums">
            Câu {currentIdx + 1}/{items.length} · Đúng: <strong className="text-ink">{correctCount}</strong>
          </span>
        </div>

        <div className="rounded-2xl border-2 border-ink bg-surface p-5 sm:p-6 shadow-xs space-y-5">
          {currentItem?.hint && (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{showHint ? 'Ẩn gợi ý' : 'Hiện gợi ý cho lớp'}</span>
              </button>
              {showHint && (
                <span className="text-xs sm:text-sm text-ink font-medium bg-amber-50 border border-amber-200 rounded-lg px-3 py-1">
                  {currentItem.hint}
                </span>
              )}
            </div>
          )}

          {/* Answer tray */}
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted block mb-2">
              Đáp án đã xếp (nhấn vào thẻ để bỏ chọn)
            </span>
            <div
              data-testid="scramble-answer-tray"
              className={`min-h-[68px] rounded-xl border-2 border-dashed p-3 flex flex-wrap items-center gap-2 ${
                feedback === 'correct'
                  ? 'border-emerald-500 bg-emerald-50'
                  : feedback === 'wrong'
                    ? 'border-rose-400 bg-rose-50'
                    : 'border-hairline bg-paper'
              }`}
            >
              {pickedIndices.length === 0 ? (
                <span className="text-xs text-ink-muted">
                  Chọn lần lượt các mảnh {mode === 'letters' ? 'chữ cái' : 'từ'} bên dưới để ghép đúng...
                </span>
              ) : (
                pickedIndices.map((tIdx, pos) => (
                  <button
                    key={`ans-${pos}-${tIdx}`}
                    type="button"
                    onClick={() => handleUndoToken(pos)}
                    className={`rounded-lg border-2 border-ink bg-surface font-bold text-ink shadow-xs cursor-pointer hover:bg-rose-50 ${
                      mode === 'letters' ? 'w-11 h-11 font-mono text-lg' : 'px-3.5 py-2 text-sm'
                    }`}
                  >
                    {scrambled[tIdx]}
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Scrambled pool */}
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted block mb-2">
              Mảnh ghép đã xáo trộn
            </span>
            <div className="flex flex-wrap gap-2">
              {scrambled.map((tok, idx) => {
                const used = pickedIndices.includes(idx);
                return (
                  <button
                    key={`pool-${idx}-${tok}`}
                    type="button"
                    disabled={used}
                    onClick={() => handlePickToken(idx)}
                    className={`rounded-xl border-2 font-bold transition-all cursor-pointer ${
                      used
                        ? 'opacity-25 border-hairline bg-surface-muted text-ink-muted cursor-default'
                        : 'border-ink bg-amber-100 hover:bg-amber-200 text-ink shadow-[0_2px_0_#1a1917]'
                    } ${mode === 'letters' ? 'w-12 h-12 font-mono text-lg' : 'px-4 py-2.5 text-sm'}`}
                  >
                    {tok}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions & Feedback */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCheck}
                disabled={pickedIndices.length === 0 || feedback === 'correct'}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Kiểm tra</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPickedIndices([]);
                  setFeedback('none');
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-hairline text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Xếp lại</span>
              </button>
              <button
                type="button"
                onClick={() => setFeedback('revealed')}
                className="px-3 py-2 rounded-lg border border-hairline text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
              >
                Hiện đáp án
              </button>
            </div>

            <button
              type="button"
              onClick={() => loadItem(items, currentIdx + 1, mode)}
              className="px-4 py-2 rounded-lg bg-ink hover:bg-[#2f2d29] text-white text-xs font-semibold cursor-pointer"
            >
              Câu tiếp theo →
            </button>
          </div>

          {feedback === 'correct' && (
            <div className="text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2.5">
              Chính xác! Đáp án: <strong>{currentItem.answer}</strong>
            </div>
          )}
          {feedback === 'wrong' && (
            <div className="text-sm font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5">
              Chưa đúng thứ tự rồi — thử nhấn vào mảnh ghép để chỉnh lại nhé.
            </div>
          )}
          {feedback === 'revealed' && (
            <div className="text-sm font-medium text-ink bg-amber-50 border border-amber-300 rounded-lg px-4 py-2.5">
              Đáp án chuẩn: <strong>{currentItem.answer}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Setup panel */}
      <div className="lg:col-span-4 rounded-xl border border-hairline bg-surface p-4 space-y-4">
        <h3 className="text-sm font-semibold text-ink border-b border-hairline pb-2">
          Thiết lập bộ từ / câu
        </h3>

        <div className="flex flex-col gap-1.5">
          {Object.entries(presets).map(([k, p]) => (
            <button
              key={k}
              type="button"
              onClick={() => persistAndLoad(mode, k, p.items)}
              className={`text-left px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                presetKey === k
                  ? 'bg-ink text-white'
                  : 'bg-surface-muted text-ink hover:bg-paper border border-transparent hover:border-hairline'
              }`}
            >
              {p.label} ({p.items.length} câu)
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="scramble-editor" className="text-xs font-medium text-ink-muted block mb-1.5">
            Tự nhập (<code className="font-mono text-ink">Đáp án | Gợi ý</code>)
          </label>
          <textarea
            id="scramble-editor"
            rows={7}
            value={editorText}
            onChange={(e) => setEditorText(e.target.value)}
            className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-xs font-mono text-ink leading-relaxed focus:outline-none focus:ring-2 focus:ring-accent/35 resize-y"
          />
        </div>

        <button
          type="button"
          onClick={handleApplyEditor}
          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
        >
          <Shuffle className="w-4 h-4" />
          <span>Lưu & Bắt đầu bộ mới</span>
        </button>
      </div>
    </div>
  );
}
