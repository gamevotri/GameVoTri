import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Layers, RotateCcw, Shuffle, Sparkles, Trophy, Wand2} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';
import {shuffleArray} from './classroomLogic';
import {clampDurationSeconds, computeCardTableLayout} from './eduToolsLogic';
import {RosterEditor} from './RosterEditor';
import {loadClassroomRoster, saveClassroomRoster} from './rosterStorage';

type DeckPhase = 'preview' | 'gathering' | 'shuffling' | 'dealing' | 'spread' | 'done';

interface CardSlot {
  id: string;
  name: string;
  color: string;
  seat: number;
  flipped: boolean;
  pickedOrder: number | null;
}

const CARD_PALETTE = [
  '#0f766e',
  '#1e3a5f',
  '#b45309',
  '#3f6212',
  '#7c2d12',
  '#4c1d95',
  '#9f1239',
  '#0369a1',
];

export function ClassroomCardDraw3D({muted, onScore, onPlayStart}: MiniGameProps) {
  const [students, setStudents] = useState<string[]>(() => loadClassroomRoster());
  const [pickCount, setPickCount] = useState(1);
  const [shuffleDurationSec, setShuffleDurationSec] = useState(2.5);
  const [noRepeat, setNoRepeat] = useState(true);
  const [pickedHistory, setPickedHistory] = useState<string[]>([]);
  const [phase, setPhase] = useState<DeckPhase>('preview');
  const [autoPicking, setAutoPicking] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState<number | null>(null);
  const [shuffleTick, setShuffleTick] = useState(0);
  const [dealtCount, setDealtCount] = useState<number>(999);
  const [enteringIds, setEnteringIds] = useState<Set<string>>(() => new Set());
  const [rounds, setRounds] = useState(0);
  const [stageWidth, setStageWidth] = useState(760);
  const [availHeight, setAvailHeight] = useState(480);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const startedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setStageWidth(el.clientWidth);
      const rect = el.getBoundingClientRect();
      // Leave room below for winner/history strips while fitting ALL cards comfortably inside viewport
      const vh = window.innerHeight || 820;
      const room = Math.max(300, Math.min(600, Math.floor(vh - Math.max(120, rect.top) - 46)));
      setAvailHeight(room);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const buildCards = useCallback(
    (list: string[], hideSet: Set<string> = new Set()): CardSlot[] => {
      const pool =
        noRepeat && list.filter((n) => !hideSet.has(n)).length > 0
          ? list.filter((n) => !hideSet.has(n))
          : list;
      return pool.map((name, idx) => ({
        id: `card-${idx}-${name}`,
        name,
        color: CARD_PALETTE[idx % CARD_PALETTE.length],
        seat: idx + 1,
        flipped: true,
        pickedOrder: null,
      }));
    },
    [noRepeat],
  );

  const [cards, setCards] = useState<CardSlot[]>(() => buildCards(loadClassroomRoster()));

  const layout = useMemo(
    () => computeCardTableLayout(cards.length, stageWidth, availHeight),
    [cards.length, stageWidth, availHeight],
  );

  const handleRosterChange = (next: string[]) => {
    clearTimers();
    const prevNames = new Set(cards.map((c) => c.name));
    setStudents(next);
    saveClassroomRoster(next);
    setPickedHistory([]);
    setPhase('preview');
    setAutoPicking(false);
    setHighlightIdx(null);
    const built = buildCards(next, new Set());
    const newlyCreated = new Set(built.filter((c) => !prevNames.has(c.name)).map((c) => c.id));
    setCards(built);
    setDealtCount(built.length);
    if (newlyCreated.size > 0) {
      setEnteringIds(newlyCreated);
      const tEnter = window.setTimeout(() => setEnteringIds(new Set()), 60);
      timersRef.current.push(tEnter);
      playSound('pop', mutedRef.current, 1.15);
    } else {
      setEnteringIds(new Set());
    }
  };

  const effectivePickLimit = Math.max(1, Math.min(pickCount, Math.max(1, cards.length)));
  const currentWinners = useMemo(
    () =>
      cards
        .filter((c) => c.pickedOrder !== null)
        .sort((a, b) => (a.pickedOrder ?? 0) - (b.pickedOrder ?? 0)),
    [cards],
  );

  const runDealWave = useCallback((totalCards: number, onComplete: () => void) => {
    setPhase('dealing');
    setDealtCount(0);
    const dealStepMs = Math.max(48, Math.min(110, Math.round(920 / Math.max(1, totalCards))));

    for (let i = 0; i < totalCards; i++) {
      const tDeal = window.setTimeout(() => {
        setDealtCount(i + 1);
        playSound('tick', mutedRef.current, 1.05 + (i % 5) * 0.08);
      }, 90 + i * dealStepMs);
      timersRef.current.push(tDeal);
    }

    const doneTimer = window.setTimeout(() => {
      playSound('pop', mutedRef.current);
      onComplete();
    }, 90 + totalCards * dealStepMs + 340);
    timersRef.current.push(doneTimer);
  }, []);

  const startShuffleSequence = (dealOnly = false) => {
    if (
      students.length < 2 ||
      phase === 'gathering' ||
      phase === 'shuffling' ||
      phase === 'dealing' ||
      autoPicking
    ) {
      return;
    }
    clearTimers();
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }

    const usedSet = new Set(noRepeat ? pickedHistory : []);
    let availableList = students.filter((s) => !usedSet.has(s));
    if (availableList.length < 2) {
      availableList = [...students];
      setPickedHistory([]);
    }

    // Keep card ids stable when gathering existing cards so CSS transforms fly smoothly!
    const existingNames = cards.map((c) => c.name).sort().join('|');
    const nextNames = [...availableList].sort().join('|');
    const deck =
      existingNames === nextNames
        ? cards.map((c) => ({...c, flipped: false, pickedOrder: null}))
        : availableList.map((name, idx) => ({
            id: `card-${idx}-${name}`,
            name,
            color: CARD_PALETTE[idx % CARD_PALETTE.length],
            seat: idx + 1,
            flipped: false,
            pickedOrder: null,
          }));

    setCards(deck);
    setHighlightIdx(null);
    setDealtCount(deck.length);
    setPhase('gathering');
    playSound('whoosh', mutedRef.current);

    const gatherMs = Math.min(820, 360 + deck.length * 26);

    if (dealOnly) {
      const tDeal = window.setTimeout(() => {
        setCards((prev) => shuffleArray(prev));
        runDealWave(deck.length, () => setPhase('spread'));
      }, gatherMs);
      timersRef.current.push(tDeal);
      return;
    }

    const safeDurMs = Math.round(clampDurationSeconds(shuffleDurationSec, 1, 20) * 1000);
    const shuffleMs = Math.max(600, safeDurMs);

    const t1 = window.setTimeout(() => {
      setPhase('shuffling');
      const steps = Math.max(3, Math.min(10, Math.round(shuffleMs / 250)));
      const stepDelay = Math.floor(shuffleMs / steps);

      for (let s = 1; s <= steps; s++) {
        const ts = window.setTimeout(() => {
          setShuffleTick(s);
          setCards((prev) => shuffleArray(prev));
          playSound('tick', mutedRef.current, 0.9 + (s % 3) * 0.14);
        }, s * stepDelay - stepDelay * 0.6);
        timersRef.current.push(ts);
      }

      const tDealStart = window.setTimeout(() => {
        setCards((prev) => shuffleArray(prev).map((c) => ({...c, flipped: false, pickedOrder: null})));
        runDealWave(deck.length, () => setPhase('spread'));
      }, shuffleMs + 80);
      timersRef.current.push(tDealStart);
    }, gatherMs);
    timersRef.current.push(t1);
  };

  const revealCardByIndex = useCallback(
    (cardIdx: number) => {
      if (phase !== 'spread') return;
      setCards((prev) => {
        const target = prev[cardIdx];
        if (!target || target.flipped) return prev;
        const alreadyPicked = prev.filter((c) => c.pickedOrder !== null).length;
        const limit = Math.max(1, Math.min(pickCount, prev.length));
        if (alreadyPicked >= limit) return prev;

        const nextOrder = alreadyPicked + 1;
        const updated = prev.map((c, i) =>
          i === cardIdx ? {...c, flipped: true, pickedOrder: nextOrder} : c,
        );
        playSound(nextOrder >= limit ? 'win' : 'coin', mutedRef.current);

        if (nextOrder >= limit) {
          const winners = updated
            .filter((c) => c.pickedOrder !== null)
            .sort((a, b) => (a.pickedOrder ?? 0) - (b.pickedOrder ?? 0))
            .map((c) => c.name);
          setPhase('done');
          setPickedHistory((h) => [...winners, ...h.filter((x) => !winners.includes(x))]);
          setRounds((r) => {
            const nextRound = r + 1;
            onScore(nextRound, 'higher');
            return nextRound;
          });
        }
        return updated;
      });
    },
    [phase, pickCount, onScore],
  );

  const handleAutoPick = () => {
    if (phase !== 'spread' || autoPicking) return;
    const unflipped = cards.map((c, i) => (c.flipped ? -1 : i)).filter((i) => i >= 0);
    const needed = Math.max(1, effectivePickLimit - currentWinners.length);
    if (unflipped.length === 0) return;

    setAutoPicking(true);
    const targets = shuffleArray(unflipped).slice(0, Math.min(needed, unflipped.length));
    let stepOffset = 0;

    targets.forEach((targetIdx, tPos) => {
      const scanCount = 5;
      for (let s = 0; s < scanCount; s++) {
        const id = window.setTimeout(() => {
          const pool = unflipped.filter((i) => !targets.slice(0, tPos).includes(i));
          const randIdx = pool[Math.floor(Math.random() * pool.length)] ?? targetIdx;
          setHighlightIdx(randIdx);
          playSound('tick', mutedRef.current, 1 + s * 0.06);
        }, stepOffset);
        timersRef.current.push(id);
        stepOffset += 110;
      }

      const flipTimer = window.setTimeout(() => {
        setHighlightIdx(targetIdx);
        revealCardByIndex(targetIdx);
        if (tPos === targets.length - 1) {
          setAutoPicking(false);
          window.setTimeout(() => setHighlightIdx(null), 500);
        }
      }, stepOffset + 90);
      timersRef.current.push(flipTimer);
      stepOffset += 460;
    });
  };

  const resetToPreview = () => {
    clearTimers();
    setAutoPicking(false);
    setHighlightIdx(null);
    setPhase('preview');
    const built = buildCards(students, new Set(noRepeat ? pickedHistory : []));
    setCards(built);
    setDealtCount(built.length);
    playSound('click', mutedRef.current);
  };

  const isBusy =
    phase === 'gathering' || phase === 'shuffling' || phase === 'dealing' || autoPicking;
  const remainingCount = noRepeat
    ? Math.max(0, students.filter((s) => !pickedHistory.includes(s)).length)
    : students.length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
      <div className="lg:col-span-9 flex flex-col gap-3">
        {/* Controls Bar */}
        <div className="rounded-xl border border-hairline bg-surface px-4 py-3 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => startShuffleSequence(false)}
                disabled={isBusy || students.length < 2}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <Shuffle className={`w-4 h-4 ${phase === 'shuffling' ? 'animate-spin' : ''}`} />
                <span>
                  {phase === 'gathering'
                    ? 'Đang thu thẻ...'
                    : phase === 'shuffling'
                      ? 'Đang xáo bài 3D...'
                      : phase === 'dealing'
                        ? 'Đang phát thẻ...'
                        : phase === 'spread' || phase === 'done'
                          ? 'Thu, xáo & phát lượt mới'
                          : 'Thu, xáo & phát thẻ 3D'}
                </span>
              </button>

              {(phase === 'preview' || phase === 'spread' || phase === 'done') && (
                <button
                  type="button"
                  onClick={() => startShuffleSequence(true)}
                  disabled={isBusy || students.length < 2}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted disabled:opacity-50 text-ink text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5 text-accent" />
                  <span>Thu & phát nhanh</span>
                </button>
              )}

              {phase === 'spread' && (
                <button
                  type="button"
                  onClick={handleAutoPick}
                  disabled={autoPicking}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ink hover:opacity-90 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>{autoPicking ? 'Máy đang chọn...' : 'Máy tự chọn thẻ'}</span>
                </button>
              )}

              {(phase === 'spread' || phase === 'done') && (
                <button
                  type="button"
                  onClick={resetToPreview}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-hairline text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Xem mặt tên</span>
                </button>
              )}
            </div>

            <span className="text-xs text-ink-muted tabular-nums whitespace-nowrap">
              {phase === 'spread'
                ? `Đã chọn ${currentWinners.length}/${effectivePickLimit} thẻ`
                : `Còn ${remainingCount}/${students.length} học sinh`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs pt-2 border-t border-hairline">
            <div className="flex items-center gap-1.5">
              <span className="text-ink-muted">Số lượng chọn:</span>
              {[1, 2, 3, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={isBusy}
                  onClick={() => setPickCount(n)}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    pickCount === n
                      ? 'bg-ink text-white'
                      : 'bg-surface-muted text-ink-muted hover:text-ink'
                  }`}
                >
                  {n}
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={Math.max(1, students.length)}
                value={pickCount}
                disabled={isBusy}
                aria-label="Tùy chỉnh số lượng thẻ cần chọn"
                onChange={(e) => setPickCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                className="w-12 rounded border border-hairline bg-paper px-1 py-0.5 font-mono text-center text-ink"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <label htmlFor="card-shuffle-dur" className="text-ink-muted">
                Thời gian xáo (giây):
              </label>
              <input
                id="card-shuffle-dur"
                type="number"
                min={1}
                max={20}
                step={0.5}
                value={shuffleDurationSec}
                disabled={isBusy}
                onChange={(e) =>
                  setShuffleDurationSec(clampDurationSeconds(Number(e.target.value) || 2.5, 1, 20))
                }
                className="w-14 rounded border border-hairline bg-paper px-1.5 py-0.5 font-mono text-center text-ink"
              />
            </div>
          </div>
        </div>

        {/* 3D Felt Card Table with Continuous Gather -> Shuffle -> Deal Motion */}
        <div
          ref={stageRef}
          data-testid="card-draw-3d-stage"
          data-phase={phase}
          className="relative rounded-2xl border border-[#143d36] bg-gradient-to-br from-[#1d4e46] via-[#173f39] to-[#102d29] overflow-hidden shadow-inner"
          style={{
            height: `${layout.stageH}px`,
            perspective: '1200px',
          }}
        >
          {/* Subtle table ellipse ring */}
          <div className="pointer-events-none absolute inset-4 rounded-[999px] border border-white/10" />

          {/* Status prompt */}
          <div className="absolute top-3 left-0 right-0 z-30 flex justify-center px-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-black/30 text-teal-100 text-xs font-medium backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              {phase === 'preview' && 'Nhấn "Thu, xáo & phát thẻ 3D" để thu bài vào giữa bàn'}
              {phase === 'gathering' && 'Đang thu từng thẻ về cọc bài giữa bàn...'}
              {phase === 'shuffling' && 'Đang xáo trộn bộ thẻ 3D...'}
              {phase === 'dealing' && 'Đang phát thẻ ra bàn...'}
              {phase === 'spread' &&
                `Chọn ${effectivePickLimit - currentWinners.length} thẻ úp hoặc nhấn "Máy tự chọn thẻ"`}
              {phase === 'done' && `Đã mở xong ${currentWinners.length} thẻ được chọn!`}
            </span>
          </div>

          {/* Persistent deck base ring shown while gathering / shuffling / dealing */}
          {(phase === 'gathering' || phase === 'shuffling' || phase === 'dealing') && (
            <div
              className="pointer-events-none absolute rounded-xl border-2 border-dashed border-amber-200/35 transition-opacity duration-200"
              style={{
                width: `${layout.cardW}px`,
                height: `${layout.cardH}px`,
                transform: `translate3d(${layout.deckX}px, ${layout.deckY}px, 0)`,
              }}
            />
          )}

          {/* Persistent Card Elements — smoothly animate across ALL phases, always inside viewport */}
          {cards.map((card, idx) => {
            const col = idx % layout.cols;
            const row = Math.floor(idx / layout.cols);
            const itemsInRow = Math.min(layout.cols, cards.length - row * layout.cols);
            const rowWidth = itemsInRow * layout.cardW + (itemsInRow - 1) * layout.gapX;
            const rowStartX = Math.max(layout.padX, (stageWidth - rowWidth) / 2);
            const gridX = rowStartX + col * (layout.cardW + layout.gapX);
            const gridY = layout.padTop + row * (layout.cardH + layout.gapY);

            const isOdd = idx % 2 === 0;
            const isEntering = enteringIds.has(card.id) && phase === 'preview';
            const isHighlighted = highlightIdx === idx && !card.flipped && phase === 'spread';
            const isSelectedWinner = card.pickedOrder !== null;
            const canClick = phase === 'spread' && !card.flipped && !autoPicking;

            const maxStackRise = Math.max(6, Math.min(18, layout.deckY - layout.padTop - 2));
            const stackStepY = maxStackRise / Math.max(1, Math.min(cards.length, 16));

            let tx = gridX;
            let ty = gridY;
            let tz = 0;
            let rotZ = 0;
            let rotX = 0;
            let scale = 1;
            let delayMs = 0;
            let durationMs = 420;
            let zIndex = idx + 1;

            if (isEntering) {
              tx = layout.deckX;
              ty = layout.deckY;
              tz = 40;
              rotZ = (isOdd ? -1 : 1) * 12;
              scale = 0.25;
              durationMs = 0;
              zIndex = 90;
            } else if (phase === 'gathering') {
              tx = layout.deckX + ((idx % 3) - 1) * Math.min(1.5, layout.maxShuffleSpreadX * 0.1);
              ty = layout.deckY - Math.min(idx, 16) * stackStepY;
              tz = Math.min(idx, 12) * 2.2;
              rotZ = (idx % 2 === 0 ? -1 : 1) * Math.min(4, idx * 0.35);
              rotX = 6;
              delayMs = Math.min(360, idx * Math.max(8, Math.round(280 / Math.max(1, cards.length))));
              durationMs = 420;
              zIndex = 20 + idx;
            } else if (phase === 'shuffling') {
              const rawSpread = Math.max(
                14,
                Math.min(
                  layout.maxShuffleSpreadX,
                  layout.maxShuffleSpreadX * (0.58 + (((idx * 17 + shuffleTick * 23) % 42) / 100)),
                ),
              );
              const splitSpread = (isOdd ? -1 : 1) * rawSpread;
              const lift = idx % 3 === shuffleTick % 3 ? -layout.maxShuffleLiftY : 0;
              tx = Math.max(
                layout.padX,
                Math.min(stageWidth - layout.cardW - layout.padX, layout.deckX + splitSpread),
              );
              ty = Math.max(
                layout.padTop,
                layout.deckY + lift - Math.min(idx, 12) * (stackStepY * 0.65),
              );
              tz = Math.min(idx, 12) * 2.5 + (lift < 0 ? 28 : 0);
              rotZ = (isOdd ? -1 : 1) * (6 + ((idx * 5 + shuffleTick * 9) % 12));
              rotX = 10;
              durationMs = 260;
              zIndex = isOdd ? 40 + idx : 20 + idx;
            } else if (phase === 'dealing') {
              const isDealt = idx < dealtCount;
              if (isDealt) {
                tx = gridX;
                ty = gridY;
                tz = 0;
                rotZ = 0;
                rotX = 0;
                durationMs = 360;
                zIndex = 60 + idx;
              } else {
                tx = layout.deckX;
                ty = layout.deckY - Math.min(cards.length - idx, 16) * stackStepY;
                tz = Math.min(cards.length - idx, 12) * 1.8;
                rotZ = (idx % 2 === 0 ? -1 : 1) * 1.5;
                rotX = 4;
                durationMs = 120;
                zIndex = 10 + (cards.length - idx);
              }
            } else if (isHighlighted) {
              ty = Math.max(layout.padTop, gridY - Math.min(8, layout.cardH * 0.08));
              scale = 1.07;
              zIndex = 80;
            } else if (isSelectedWinner) {
              zIndex = 70;
            }

            const nameFontPx = Math.max(9, Math.min(16, Math.round(layout.cardW * 0.145)));
            const backNumPx = Math.max(11, Math.min(20, Math.round(layout.cardW * 0.22)));
            const stripH = Math.max(4, Math.min(12, Math.round(layout.cardH * 0.085)));
            const showSeatLabel = layout.cardW >= 66;

            return (
              <button
                key={card.id}
                type="button"
                disabled={!canClick && !isSelectedWinner}
                onClick={() => canClick && revealCardByIndex(idx)}
                aria-label={card.flipped ? `Thẻ ${card.name}` : `Chọn thẻ úp số ${idx + 1}`}
                className="absolute top-0 left-0 cursor-pointer focus:outline-none disabled:cursor-default"
                style={{
                  width: `${layout.cardW}px`,
                  height: `${layout.cardH}px`,
                  zIndex,
                  transform: `translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rotX}deg) rotateZ(${rotZ}deg) scale(${scale})`,
                  transitionProperty: 'transform',
                  transitionDuration: `${durationMs}ms`,
                  transitionDelay: `${delayMs}ms`,
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                  transformStyle: 'preserve-3d',
                }}
              >
                <div
                  className={`relative w-full h-full transition-transform duration-500 ${
                    canClick ? 'hover:-translate-y-1.5' : ''
                  }`}
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: card.flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  }}
                >
                  {/* Card Back (Face Down) */}
                  <div
                    className={`absolute inset-0 rounded-xl border-2 flex flex-col items-center justify-center shadow-[0_6px_12px_rgba(0,0,0,0.34)] ${
                      isHighlighted
                        ? 'border-amber-300 ring-4 ring-amber-300/60'
                        : 'border-amber-100/80'
                    }`}
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      background:
                        'repeating-linear-gradient(135deg, #1e293b, #1e293b 7px, #2b3c54 7px, #2b3c54 14px)',
                    }}
                  >
                    <div
                      className="rounded-lg border border-amber-200/70 bg-black/20 flex items-center justify-center text-amber-200 font-display font-extrabold tabular-nums"
                      style={{
                        width: `${Math.max(22, Math.round(layout.cardW * 0.44))}px`,
                        height: `${Math.max(26, Math.round(layout.cardH * 0.44))}px`,
                        fontSize: `${backNumPx}px`,
                      }}
                    >
                      {idx + 1}
                    </div>
                  </div>

                  {/* Card Front (Student Name Revealed) */}
                  <div
                    className={`absolute inset-0 rounded-xl border-2 bg-white flex flex-col overflow-hidden shadow-[0_6px_14px_rgba(0,0,0,0.26)] ${
                      isSelectedWinner
                        ? 'border-amber-400 ring-4 ring-amber-300/75'
                        : 'border-slate-800/85'
                    }`}
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                  >
                    <div
                      className="w-full shrink-0"
                      style={{height: `${stripH}px`, backgroundColor: card.color}}
                    />
                    <div className="flex-1 flex flex-col items-center justify-center px-1 py-1 text-center gap-0.5 min-h-0">
                      {isSelectedWinner && (
                        <span
                          className="px-1 py-[1px] rounded bg-amber-300 text-slate-900 font-mono font-extrabold leading-none"
                          style={{fontSize: `${Math.max(8, Math.round(nameFontPx * 0.72))}px`}}
                        >
                          #{card.pickedOrder}
                        </span>
                      )}
                      <span
                        className="font-display font-bold text-slate-900 leading-tight break-words max-w-full overflow-hidden"
                        style={{fontSize: `${nameFontPx}px`}}
                      >
                        {card.name}
                      </span>
                      {showSeatLabel && (
                        <span className="text-[9.5px] font-mono text-slate-500 tabular-nums leading-none">
                          Thẻ {card.seat}
                        </span>
                      )}
                    </div>
                    <div
                      className="w-full shrink-0 opacity-75"
                      style={{height: `${Math.max(3, Math.round(stripH * 0.5))}px`, backgroundColor: card.color}}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Winner callout bar */}
        {currentWinners.length > 0 && phase === 'done' && (
          <div className="rounded-xl border border-hairline bg-surface px-4 py-3 flex flex-wrap items-center justify-between gap-3 animate-pop-in">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-accent shrink-0" />
              <span className="text-xs font-medium text-ink-muted">Được chọn:</span>
              <span
                data-testid="card-draw-winners"
                className="font-display text-lg font-bold text-accent"
              >
                {currentWinners.map((w) => w.name).join(' · ')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => startShuffleSequence(false)}
              className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
            >
              Thu & phát lượt mới
            </button>
          </div>
        )}

        {pickedHistory.length > 0 && (
          <div className="rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="text-ink-muted">
              <strong className="text-ink">
                Đã gọi ({pickedHistory.length}/{students.length}):
              </strong>{' '}
              {pickedHistory.join(', ')}
            </span>
            <button
              type="button"
              onClick={() => {
                setPickedHistory([]);
                setPhase('preview');
                const built = buildCards(students, new Set());
                setCards(built);
                setDealtCount(built.length);
              }}
              className="text-accent hover:underline font-medium cursor-pointer"
            >
              Xóa lịch sử
            </button>
          </div>
        )}
      </div>

      <div className="lg:col-span-3">
        <RosterEditor
          students={students}
          onChangeStudents={handleRosterChange}
          disabled={isBusy}
          removeWinnerAfterRound={noRepeat}
          onToggleRemoveWinner={setNoRepeat}
        />
      </div>
    </div>
  );
}
