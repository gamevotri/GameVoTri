import {useCallback, useEffect, useRef, useState} from 'react';
import {playSound} from '../lib/sound';
import {playReveal, playWoodblock} from '../lib/asmrAudio';
import type {MiniGameProps} from '../types';

const ICONS = ['🐱', '🐶', '🦊', '🐼', '🐨', '🦁', '🐯', '🐰'];

interface Card {
  id: number;
  icon: string;
  flipped: boolean;
  matched: boolean;
}

function makeShuffledDeck(): Card[] {
  const arr = [...ICONS, ...ICONS];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.map((icon, id) => ({id, icon, flipped: false, matched: false}));
}

export function AdvancedMemoryGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [cards, setCards] = useState<Card[]>(makeShuffledDeck);
  const [firstId, setFirstId] = useState<number | null>(null);
  const [disabled, setDisabled] = useState(false);
  const [moves, setMoves] = useState(0);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);

  const flipTimerRef = useRef<number | null>(null);
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;

  const clearFlipTimer = useCallback(() => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearFlipTimer(), [clearFlipTimer]);

  const won = matchedPairs === ICONS.length;

  useEffect(() => {
    if (!started || won) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, won]);

  const initGame = useCallback(() => {
    clearFlipTimer();
    setCards(makeShuffledDeck());
    setFirstId(null);
    setDisabled(false);
    setMoves(0);
    setMatchedPairs(0);
    setSeconds(0);
    setStarted(false);
  }, [clearFlipTimer]);

  const handleChoice = (card: Card) => {
    if (disabled || card.flipped || card.matched || won) return;
    if (!started) {
      setStarted(true);
      onPlayStartRef.current();
    }

    setCards((prev) => prev.map((c) => (c.id === card.id ? {...c, flipped: true} : c)));
    playSound('click', mutedRef.current);

    if (firstId === null) {
      setFirstId(card.id);
      return;
    }

    const firstCard = cards.find((c) => c.id === firstId);
    if (!firstCard || firstCard.id === card.id) return;

    setDisabled(true);
    const nextMoves = moves + 1;
    setMoves(nextMoves);

    if (firstCard.icon === card.icon) {
      const nextPairs = matchedPairs + 1;
      setCards((prev) =>
        prev.map((c) => (c.id === firstCard.id || c.id === card.id ? {...c, flipped: true, matched: true} : c)),
      );
      setMatchedPairs(nextPairs);
      setFirstId(null);
      setDisabled(false);
      playReveal(mutedRef.current, 'rare');
      if (nextPairs === ICONS.length) {
        onScoreRef.current(nextMoves, 'lower');
        playSound('win', mutedRef.current);
      }
    } else {
      playWoodblock(mutedRef.current, 0.72);
      clearFlipTimer();
      flipTimerRef.current = window.setTimeout(() => {
        flipTimerRef.current = null;
        setCards((prev) =>
          prev.map((c) => (c.id === firstCard.id || c.id === card.id ? {...c, flipped: false} : c)),
        );
        setFirstId(null);
        setDisabled(false);
      }, 650);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-4 py-2">
      <div className="w-full flex items-center justify-between px-3 font-mono text-xs text-ink-muted tabular-nums">
        <span>
          Lượt: <strong className="text-ink font-bold">{moves}</strong> · {seconds}s
        </span>
        <span>
          Cặp: {matchedPairs}/{ICONS.length}
        </span>
        {highScore !== undefined && <span>Tốt nhất: {highScore} lượt</span>}
      </div>

      <div className="w-full max-w-[340px] grid grid-cols-4 gap-2.5 p-3 rounded-2xl border-2 border-ink bg-[#e8efe9]">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => handleChoice(card)}
            className={`aspect-square rounded-xl border-2 border-ink flex items-center justify-center text-3xl cursor-pointer transition-all duration-150 select-none ${
              card.matched
                ? 'bg-[#d4eadb] opacity-85 scale-95'
                : card.flipped
                  ? 'bg-surface scale-100 shadow-sm'
                  : 'bg-[#2c3a4b] hover:bg-[#3a4b60] text-[#faf8f3] font-display text-xl'
            }`}
          >
            {card.flipped || card.matched ? card.icon : '?'}
          </button>
        ))}
      </div>

      {won && (
        <p className="text-sm font-semibold text-sage">
          Hoàn thành sau {moves} lượt ({seconds}s)!
        </p>
      )}

      <button
        type="button"
        onClick={initGame}
        className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer active:scale-95 transition-transform"
      >
        {won ? 'Chơi ván mới' : 'Xáo lại bài'}
      </button>
    </div>
  );
}
