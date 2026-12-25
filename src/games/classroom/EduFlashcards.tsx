import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Shuffle,
  Trash2,
} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';
import {shuffleArray} from './classroomLogic';
import {EDU_STORAGE_KEYS, FLASHCARD_PRESETS, loadJson, saveJson} from './eduStorage';
import {
  formatFlashcardLines,
  parseFlashcardLines,
  type FlashcardItem,
} from './eduToolsLogic';

interface StoredFlashcardState {
  presetKey: string;
  cards: FlashcardItem[];
  masteredIds: string[];
}

export function EduFlashcards({muted, onScore, onPlayStart}: MiniGameProps) {
  const initial = useMemo(() => {
    const fallback: StoredFlashcardState = {
      presetKey: 'english',
      cards: FLASHCARD_PRESETS.english.cards,
      masteredIds: [],
    };
    const loaded = loadJson<StoredFlashcardState>(EDU_STORAGE_KEYS.flashcards, fallback);
    if (!loaded || !Array.isArray(loaded.cards) || loaded.cards.length === 0) return fallback;
    return loaded;
  }, []);

  const [mode, setMode] = useState<'study' | 'setup'>('study');
  const [presetKey, setPresetKey] = useState<string>(initial.presetKey);
  const [cards, setCards] = useState<FlashcardItem[]>(initial.cards);
  const [masteredIds, setMasteredIds] = useState<string[]>(initial.masteredIds);
  const [filterMode, setFilterMode] = useState<'all' | 'review'>('all');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [swapSides, setSwapSides] = useState(false);

  // Setup editor fields
  const [bulkText, setBulkText] = useState(() => formatFlashcardLines(initial.cards));
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newHint, setNewHint] = useState('');
  const startedRef = useRef(false);

  useEffect(() => {
    saveJson<StoredFlashcardState>(EDU_STORAGE_KEYS.flashcards, {
      presetKey,
      cards,
      masteredIds,
    });
  }, [presetKey, cards, masteredIds]);

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);
  const visibleCards = useMemo(() => {
    if (filterMode === 'review') {
      const review = cards.filter((c) => !masteredSet.has(c.id));
      return review.length > 0 ? review : [];
    }
    return cards;
  }, [cards, filterMode, masteredSet]);

  const safeIdx = visibleCards.length > 0 ? Math.min(currentIdx, visibleCards.length - 1) : 0;
  const currentCard = visibleCards[safeIdx];

  const markStarted = useCallback(() => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
  }, [onPlayStart]);

  const handleFlip = useCallback(() => {
    if (!currentCard) return;
    markStarted();
    setIsFlipped((v) => !v);
    playSound('click', muted);
  }, [currentCard, markStarted, muted]);

  const handleStep = useCallback(
    (delta: number) => {
      if (visibleCards.length === 0) return;
      setIsFlipped(false);
      setShowHint(false);
      setCurrentIdx((idx) => (idx + delta + visibleCards.length) % visibleCards.length);
      playSound('tick', muted);
    },
    [visibleCards.length, muted],
  );

  const toggleMastered = useCallback(() => {
    if (!currentCard) return;
    markStarted();
    setMasteredIds((prev) => {
      const has = prev.includes(currentCard.id);
      const next = has ? prev.filter((id) => id !== currentCard.id) : [...prev, currentCard.id];
      onScore(next.length, 'higher');
      playSound(has ? 'click' : 'coin', muted);
      return next;
    });
  }, [currentCard, markStarted, muted, onScore]);

  useEffect(() => {
    if (mode !== 'study') return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleFlip();
      } else if (e.key === 'ArrowRight') {
        handleStep(1);
      } else if (e.key === 'ArrowLeft') {
        handleStep(-1);
      } else if (e.key === 'g' || e.key === 'G') {
        toggleMastered();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, handleFlip, handleStep, toggleMastered]);

  const applyPreset = (key: string) => {
    const preset = FLASHCARD_PRESETS[key];
    if (!preset) return;
    setPresetKey(key);
    setCards(preset.cards);
    setMasteredIds([]);
    setBulkText(formatFlashcardLines(preset.cards));
    setCurrentIdx(0);
    setIsFlipped(false);
    setShowHint(false);
    playSound('click', muted);
  };

  const handleShuffle = () => {
    setCards((prev) => shuffleArray(prev));
    setCurrentIdx(0);
    setIsFlipped(false);
    setShowHint(false);
    playSound('whoosh', muted);
  };

  const handleAddSingleCard = () => {
    const f = newFront.trim();
    const b = newBack.trim();
    if (!f || !b) return;
    const item: FlashcardItem = {
      id: `custom-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      front: f,
      back: b,
      ...(newHint.trim() ? {hint: newHint.trim()} : {}),
    };
    const next = [...cards, item];
    setCards(next);
    setBulkText(formatFlashcardLines(next));
    setNewFront('');
    setNewBack('');
    setNewHint('');
    playSound('pop', muted);
  };

  const handleDeleteCard = (id: string) => {
    if (cards.length <= 1) return;
    const next = cards.filter((c) => c.id !== id);
    setCards(next);
    setMasteredIds((prev) => prev.filter((mid) => mid !== id));
    setBulkText(formatFlashcardLines(next));
    setCurrentIdx(0);
    playSound('click', muted);
  };

  const handleApplyBulk = () => {
    const parsed = parseFlashcardLines(bulkText);
    if (parsed.length === 0) return;
    setPresetKey('custom');
    setCards(parsed);
    setMasteredIds([]);
    setCurrentIdx(0);
    setIsFlipped(false);
    setShowHint(false);
    setMode('study');
    playSound('win', muted);
  };

  const masteredCount = cards.filter((c) => masteredSet.has(c.id)).length;
  const progressPct = cards.length > 0 ? Math.round((masteredCount / cards.length) * 100) : 0;

  const frontText = currentCard ? (swapSides ? currentCard.back : currentCard.front) : '';
  const backText = currentCard ? (swapSides ? currentCard.front : currentCard.back) : '';

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-surface px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode('study')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              mode === 'study' ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted hover:text-ink'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Trình chiếu & Học</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setBulkText(formatFlashcardLines(cards));
              setMode('setup');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              mode === 'setup' ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted hover:text-ink'
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Soạn bộ thẻ ({cards.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <span className="tabular-nums whitespace-nowrap">
              Đã thuộc: <strong className="text-ink">{masteredCount}/{cards.length}</strong>
            </span>
            <div className="w-24 h-2 rounded-full bg-surface-muted overflow-hidden border border-hairline">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{width: `${progressPct}%`}}
              />
            </div>
          </div>
        </div>
      </div>

      {mode === 'study' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Card presenter area */}
          <div className="lg:col-span-8 flex flex-col gap-3">
            {visibleCards.length === 0 ? (
              <div className="rounded-2xl border border-hairline bg-surface p-10 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h3 className="font-display text-xl font-bold text-ink">
                  Cả lớp đã thuộc hết bộ thẻ!
                </h3>
                <p className="text-sm text-ink-muted">
                  Chuyển về xem tất cả hoặc đặt lại tiến độ để ôn tập lượt mới.
                </p>
                <div className="flex justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setFilterMode('all')}
                    className="px-4 py-2 rounded-lg bg-ink text-white text-xs font-semibold cursor-pointer"
                  >
                    Xem tất cả thẻ
                  </button>
                  <button
                    type="button"
                    onClick={() => setMasteredIds([])}
                    className="px-4 py-2 rounded-lg border border-hairline text-xs font-medium text-ink cursor-pointer"
                  >
                    Đặt lại tiến độ
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleFlip}
                  data-testid="flashcard-surface"
                  aria-label={isFlipped ? 'Lật về mặt trước' : 'Lật xem mặt sau'}
                  className="scene-3d w-full min-h-[300px] lg:min-h-[390px] cursor-pointer focus:outline-none group"
                >
                  <div
                    className={`preserve-3d relative w-full h-full min-h-[300px] lg:min-h-[390px] transition-transform duration-500 ${
                      isFlipped ? 'rotate-y-180' : 'group-hover:-translate-y-0.5'
                    }`}
                  >
                    {/* Front face */}
                    <div className="backface-hidden absolute inset-0 rounded-2xl border-2 border-hairline group-hover:border-accent bg-surface p-8 sm:p-10 flex flex-col items-center justify-between text-center shadow-sm transition-colors">
                      <div className="w-full flex items-center justify-between text-xs font-medium text-ink-muted">
                        <span>{swapSides ? 'Đáp án / Giải nghĩa' : 'Câu hỏi / Thuật ngữ'}</span>
                        <span className="font-mono tabular-nums">
                          {safeIdx + 1} / {visibleCards.length}
                        </span>
                      </div>
                      <div className="my-6 space-y-3">
                        <p
                          data-testid={!isFlipped ? 'flashcard-active-text' : undefined}
                          className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-snug"
                        >
                          {frontText}
                        </p>
                        {showHint && currentCard?.hint && (
                          <p className="text-sm sm:text-base text-accent font-medium">
                            Gợi ý: {currentCard.hint}
                          </p>
                        )}
                      </div>
                      <span className="text-xs text-ink-muted">
                        Nhấn vào thẻ hoặc phím Space để lật xem đáp án
                      </span>
                    </div>

                    {/* Back face */}
                    <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-2xl border-2 border-accent bg-[#ecfdf5] p-8 sm:p-10 flex flex-col items-center justify-between text-center shadow-sm">
                      <div className="w-full flex items-center justify-between text-xs font-semibold text-accent">
                        <span>{swapSides ? 'Mặt trước (Gốc)' : 'Đáp án / Giải nghĩa'}</span>
                        <span className="font-mono tabular-nums text-ink-muted">
                          {safeIdx + 1} / {visibleCards.length}
                        </span>
                      </div>
                      <div className="my-6 space-y-3">
                        <p
                          data-testid={isFlipped ? 'flashcard-active-text' : undefined}
                          className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-snug"
                        >
                          {backText}
                        </p>
                      </div>
                      <span className="text-xs text-ink-muted">
                        Nhấn lại để quay về mặt trước
                      </span>
                    </div>
                  </div>
                </button>

                {/* Navigation & mastery controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStep(-1)}
                      aria-label="Thẻ trước"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-hairline hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Trước</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStep(1)}
                      aria-label="Thẻ tiếp theo"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-hairline hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
                    >
                      <span>Tiếp</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    {currentCard?.hint && !isFlipped && (
                      <button
                        type="button"
                        onClick={() => setShowHint((v) => !v)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-surface-muted text-xs font-medium text-ink cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{showHint ? 'Ẩn gợi ý' : 'Gợi ý'}</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={toggleMastered}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      currentCard && masteredSet.has(currentCard.id)
                        ? 'bg-emerald-600 text-white'
                        : 'bg-accent hover:bg-accent-hover text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {currentCard && masteredSet.has(currentCard.id)
                        ? 'Đã thuộc (Bỏ đánh dấu)'
                        : 'Đánh dấu đã thuộc'}
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Right educational controls */}
          <div className="lg:col-span-4 rounded-xl border border-hairline bg-surface p-4 space-y-4">
            <h3 className="text-sm font-semibold text-ink border-b border-hairline pb-2">
              Thiết lập trình chiếu
            </h3>

            <div>
              <span className="text-xs font-medium text-ink-muted block mb-1.5">Bộ thẻ mẫu</span>
              <div className="flex flex-col gap-1.5">
                {Object.entries(FLASHCARD_PRESETS).map(([key, p]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPreset(key)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      presetKey === key
                        ? 'bg-ink text-white'
                        : 'bg-surface-muted text-ink hover:bg-paper border border-transparent hover:border-hairline'
                    }`}
                  >
                    {p.label} ({p.cards.length} thẻ)
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-hairline">
              <span className="text-xs font-medium text-ink-muted block">Hiển thị</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setFilterMode('all');
                    setCurrentIdx(0);
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    filterMode === 'all' ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted'
                  }`}
                >
                  Tất cả ({cards.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilterMode('review');
                    setCurrentIdx(0);
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    filterMode === 'review' ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted'
                  }`}
                >
                  Cần ôn ({cards.length - masteredCount})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-hairline bg-paper hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Xáo trộn</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwapSides((v) => !v);
                  setIsFlipped(false);
                }}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                  swapSides
                    ? 'bg-amber-50 border-amber-400 text-ink'
                    : 'border-hairline bg-paper hover:bg-surface-muted text-ink'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Đảo 2 mặt</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMasteredIds([])}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-hairline text-xs text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại trạng thái đã thuộc</span>
            </button>
          </div>
        </div>
      ) : (
        /* Setup / Editor mode */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 rounded-xl border border-hairline bg-surface p-4 space-y-4">
            <h3 className="text-sm font-semibold text-ink border-b border-hairline pb-2">
              Thêm thẻ lẻ
            </h3>
            <div className="space-y-2.5">
              <div>
                <label htmlFor="fc-front-input" className="text-xs font-medium text-ink-muted block mb-1">
                  Mặt trước (Thuật ngữ / Câu hỏi)
                </label>
                <input
                  id="fc-front-input"
                  type="text"
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  placeholder="Ví dụ: Photosynthesis"
                  className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="fc-back-input" className="text-xs font-medium text-ink-muted block mb-1">
                  Mặt sau (Giải nghĩa / Đáp án)
                </label>
                <input
                  id="fc-back-input"
                  type="text"
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  placeholder="Ví dụ: Quá trình quang hợp"
                  className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="fc-hint-input" className="text-xs font-medium text-ink-muted block mb-1">
                  Gợi ý ngắn (Không bắt buộc)
                </label>
                <input
                  id="fc-hint-input"
                  type="text"
                  value={newHint}
                  onChange={(e) => setNewHint(e.target.value)}
                  placeholder="Ví dụ: Xảy ra ở lá cây dưới ánh sáng"
                  className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm text-ink"
                />
              </div>
              <button
                type="button"
                onClick={handleAddSingleCard}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm vào bộ thẻ</span>
              </button>
            </div>

            <div className="pt-2 border-t border-hairline max-h-60 overflow-y-auto space-y-1.5">
              {cards.map((c, idx) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-paper px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-ink-muted mr-2">{idx + 1}.</span>
                    <strong className="text-ink">{c.front}</strong>
                    <span className="text-ink-muted mx-1.5">→</span>
                    <span className="text-ink">{c.back}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCard(c.id)}
                    aria-label={`Xóa thẻ ${c.front}`}
                    className="p-1 text-ink-muted hover:text-rose-600 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-hairline bg-surface p-4 space-y-3">
            <h3 className="text-sm font-semibold text-ink border-b border-hairline pb-2">
              Nhập nhanh hàng loạt (Tự lưu trên trình duyệt)
            </h3>
            <label htmlFor="fc-bulk-textarea" className="text-xs text-ink-muted block">
              Mỗi dòng một thẻ theo mẫu: <code className="font-mono text-ink">Mặt trước | Mặt sau | Gợi ý (tùy chọn)</code>
            </label>
            <textarea
              id="fc-bulk-textarea"
              rows={11}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              className="w-full rounded-lg border border-hairline bg-paper px-3 py-2 text-sm font-mono text-ink leading-relaxed focus:outline-none focus:ring-2 focus:ring-accent/35 resize-y"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-ink-muted">
                Nhận diện được {parseFlashcardLines(bulkText).length} thẻ hợp lệ
              </span>
              <button
                type="button"
                onClick={handleApplyBulk}
                className="px-4 py-2 rounded-lg bg-ink hover:bg-[#2f2d29] text-white text-xs font-semibold cursor-pointer"
              >
                Lưu & Trình chiếu ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
