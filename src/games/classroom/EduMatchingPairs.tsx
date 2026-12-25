import {useMemo, useRef, useState} from 'react';
import {CheckCircle2, Eye, RotateCcw, Shuffle} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';
import {shuffleArray} from './classroomLogic';
import {EDU_STORAGE_KEYS, loadJson, MATCHING_PRESETS, saveJson} from './eduStorage';
import {
  formatMatchingPairs,
  parseMatchingPairs,
  type MatchingPairItem,
} from './eduToolsLogic';

interface StoredMatchingState {
  presetKey: string;
  pairs: MatchingPairItem[];
}

export function EduMatchingPairs({muted, onScore, onPlayStart}: MiniGameProps) {
  const initial = useMemo<StoredMatchingState>(() => {
    const fallback: StoredMatchingState = {
      presetKey: 'vocab',
      pairs: MATCHING_PRESETS.vocab.pairs,
    };
    const loaded = loadJson<StoredMatchingState>(EDU_STORAGE_KEYS.matching, fallback);
    if (!loaded || !Array.isArray(loaded.pairs) || loaded.pairs.length < 2) return fallback;
    return loaded;
  }, []);

  const [presetKey, setPresetKey] = useState(initial.presetKey);
  const [pairs, setPairs] = useState<MatchingPairItem[]>(initial.pairs);
  const [editorText, setEditorText] = useState(() => formatMatchingPairs(initial.pairs));
  const [leftOrder, setLeftOrder] = useState<MatchingPairItem[]>(() => shuffleArray(initial.pairs));
  const [rightOrder, setRightOrder] = useState<MatchingPairItem[]>(() => shuffleArray(initial.pairs));
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [mismatchPair, setMismatchPair] = useState<{left: string; right: string} | null>(null);
  const [revealMode, setRevealMode] = useState(false);
  const startedRef = useRef(false);

  const matchedSet = useMemo(() => new Set(matchedIds), [matchedIds]);

  const startNewRound = (nextPairs: MatchingPairItem[], nextPreset = presetKey) => {
    setPairs(nextPairs);
    setPresetKey(nextPreset);
    setLeftOrder(shuffleArray(nextPairs));
    setRightOrder(shuffleArray(nextPairs));
    setSelectedLeft(null);
    setSelectedRight(null);
    setMatchedIds([]);
    setAttempts(0);
    setMismatchPair(null);
    setRevealMode(false);
    saveJson<StoredMatchingState>(EDU_STORAGE_KEYS.matching, {
      presetKey: nextPreset,
      pairs: nextPairs,
    });
    playSound('click', muted);
  };

  const evaluatePair = (lId: string, rId: string) => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    setAttempts((a) => a + 1);
    if (lId === rId) {
      const nextMatched = [...matchedIds, lId];
      setMatchedIds(nextMatched);
      setSelectedLeft(null);
      setSelectedRight(null);
      onScore(nextMatched.length, 'higher');
      playSound(nextMatched.length === pairs.length ? 'win' : 'coin', muted);
    } else {
      setMismatchPair({left: lId, right: rId});
      playSound('error', muted);
      window.setTimeout(() => {
        setMismatchPair(null);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 520);
    }
  };

  const handleClickLeft = (id: string) => {
    if (matchedSet.has(id) || mismatchPair || revealMode) return;
    setSelectedLeft(id);
    if (selectedRight) {
      evaluatePair(id, selectedRight);
    } else {
      playSound('tick', muted);
    }
  };

  const handleClickRight = (id: string) => {
    if (matchedSet.has(id) || mismatchPair || revealMode) return;
    setSelectedRight(id);
    if (selectedLeft) {
      evaluatePair(selectedLeft, id);
    } else {
      playSound('tick', muted);
    }
  };

  const handleSelectPreset = (key: string) => {
    const preset = MATCHING_PRESETS[key];
    if (!preset) return;
    setEditorText(formatMatchingPairs(preset.pairs));
    startNewRound(preset.pairs, key);
  };

  const handleApplyEditor = () => {
    const parsed = parseMatchingPairs(editorText);
    if (parsed.length < 2) return;
    startNewRound(parsed, 'custom');
  };

  const allDone = pairs.length > 0 && matchedIds.length === pairs.length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
      {/* Board */}
      <div className="lg:col-span-8 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-4 py-2.5">
          <div className="text-xs text-ink-muted tabular-nums">
            Đã ghép:{' '}
            <strong data-testid="matching-progress" className="text-ink">
              {matchedIds.length}/{pairs.length}
            </strong>{' '}
            cặp · Số lần thử: <strong className="text-ink">{attempts}</strong>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRevealMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                revealMode
                  ? 'bg-amber-100 border-amber-400 text-ink'
                  : 'bg-surface border-hairline text-ink-muted hover:text-ink'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{revealMode ? 'Ẩn đáp án' : 'Xem đáp án'}</span>
            </button>
            <button
              type="button"
              onClick={() => startNewRound(pairs)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xáo trộn lại</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border-2 border-ink bg-surface p-4 sm:p-5 shadow-xs space-y-4">
          {revealMode ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Đáp án đối chiếu ({pairs.length} cặp)
              </p>
              {pairs.map((p, idx) => (
                <div
                  key={p.id}
                  className="grid grid-cols-12 items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-ink"
                >
                  <span className="col-span-5">{idx + 1}. {p.left}</span>
                  <span className="col-span-2 text-center text-emerald-700">↔</span>
                  <span className="col-span-5 text-right">{p.right}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5">
              {/* Left Column */}
              <div className="flex flex-col gap-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted text-center">
                  Cột A — Khái niệm
                </span>
                {leftOrder.map((item) => {
                  const isMatched = matchedSet.has(item.id);
                  const isSel = selectedLeft === item.id;
                  const isBad = mismatchPair?.left === item.id;
                  return (
                    <button
                      key={`L-${item.id}`}
                      type="button"
                      disabled={isMatched}
                      onClick={() => handleClickLeft(item.id)}
                      className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border-2 text-left text-sm font-semibold transition-all cursor-pointer ${
                        isMatched
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 opacity-85'
                          : isBad
                            ? 'bg-rose-100 border-rose-500 text-rose-900'
                            : isSel
                              ? 'bg-accent text-white border-ink shadow-xs'
                              : 'bg-paper border-hairline text-ink hover:border-ink'
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span>{item.left}</span>
                        {isMatched && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right Column */}
              <div className="flex flex-col gap-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted text-center">
                  Cột B — Giải nghĩa
                </span>
                {rightOrder.map((item) => {
                  const isMatched = matchedSet.has(item.id);
                  const isSel = selectedRight === item.id;
                  const isBad = mismatchPair?.right === item.id;
                  return (
                    <button
                      key={`R-${item.id}`}
                      type="button"
                      disabled={isMatched}
                      onClick={() => handleClickRight(item.id)}
                      className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border-2 text-left text-sm font-semibold transition-all cursor-pointer ${
                        isMatched
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 opacity-85'
                          : isBad
                            ? 'bg-rose-100 border-rose-500 text-rose-900'
                            : isSel
                              ? 'bg-ink text-white border-ink shadow-xs'
                              : 'bg-paper border-hairline text-ink hover:border-ink'
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span>{item.right}</span>
                        {isMatched && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {allDone && !revealMode && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 animate-pop-in">
              <span className="text-sm font-semibold text-emerald-900">
                Hoàn thành chính xác tất cả {pairs.length} cặp sau {attempts} lần thử!
              </span>
              <button
                type="button"
                onClick={() => startNewRound(pairs)}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Luyện lượt mới
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Setup panel */}
      <div className="lg:col-span-4 rounded-xl border border-hairline bg-surface p-4 space-y-4">
        <h3 className="text-sm font-semibold text-ink border-b border-hairline pb-2">
          Thiết lập cặp kiến thức
        </h3>

        <div>
          <span className="text-xs font-medium text-ink-muted block mb-1.5">Bộ đề mẫu</span>
          <div className="flex flex-col gap-1.5">
            {Object.entries(MATCHING_PRESETS).map(([k, p]) => (
              <button
                key={k}
                type="button"
                onClick={() => handleSelectPreset(k)}
                className={`text-left px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                  presetKey === k
                    ? 'bg-ink text-white'
                    : 'bg-surface-muted text-ink hover:bg-paper border border-transparent hover:border-hairline'
                }`}
              >
                {p.label} ({p.pairs.length} cặp)
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="matching-editor" className="text-xs font-medium text-ink-muted block mb-1.5">
            Tự nhập nội dung (<code className="font-mono text-ink">Vế trái | Vế phải</code>)
          </label>
          <textarea
            id="matching-editor"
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
          <span>Áp dụng & Tạo bảng ghép</span>
        </button>
      </div>
    </div>
  );
}
