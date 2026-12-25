import {useCallback, useEffect, useState} from 'react';
import {
  Anchor,
  Apple,
  Cat,
  Coffee,
  Cookie,
  Fish,
  Flame,
  Ghost,
  Moon,
  Music,
  RotateCcw,
  Sun,
  Umbrella,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {playSound} from '../lib/sound';
import type {GameState, MiniGameProps} from '../types';

interface CardItem {
  uid: number;
  pairId: string;
  label: string;
  Icon: LucideIcon;
  tint: string;
  flipped: boolean;
  matched: boolean;
}

const ICON_POOL: Array<{pairId: string; label: string; Icon: LucideIcon; tint: string}> = [
  {pairId: 'cat', label: 'Mèo', Icon: Cat, tint: '#d99b26'},
  {pairId: 'fish', label: 'Cá', Icon: Fish, tint: '#2d6a54'},
  {pairId: 'coffee', label: 'Cà phê', Icon: Coffee, tint: '#6d5846'},
  {pairId: 'apple', label: 'Táo', Icon: Apple, tint: '#e04626'},
  {pairId: 'moon', label: 'Trăng', Icon: Moon, tint: '#2c3a4b'},
  {pairId: 'sun', label: 'Nắng', Icon: Sun, tint: '#d99b26'},
  {pairId: 'ghost', label: 'Ma', Icon: Ghost, tint: '#465b75'},
  {pairId: 'music', label: 'Nhạc', Icon: Music, tint: '#e04626'},
  {pairId: 'cookie', label: 'Bánh', Icon: Cookie, tint: '#b57b3b'},
  {pairId: 'umbrella', label: 'Ô dù', Icon: Umbrella, tint: '#2d6a54'},
  {pairId: 'flame', label: 'Lửa', Icon: Flame, tint: '#e04626'},
  {pairId: 'anchor', label: 'Neo', Icon: Anchor, tint: '#2c3a4b'},
];

function buildDeck(pairCount: number): CardItem[] {
  const chosen = ICON_POOL.slice(0, pairCount);
  const doubled = [...chosen, ...chosen].map((item, idx) => ({
    uid: idx,
    pairId: item.pairId,
    label: item.label,
    Icon: item.Icon,
    tint: item.tint,
    flipped: false,
    matched: false,
  }));
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

export function MemoryGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [pairs, setPairs] = useState<8 | 10>(8);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [cards, setCards] = useState<CardItem[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [locked, setLocked] = useState(false);

  const startGame = useCallback(
    (pairCount: 8 | 10) => {
      setPairs(pairCount);
      setCards(buildDeck(pairCount));
      setSelected([]);
      setMoves(0);
      setElapsed(0);
      setLocked(false);
      setGameState('PLAYING');
      onPlayStart();
      playSound('click', muted);
    },
    [muted, onPlayStart],
  );

  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const timer = window.setInterval(() => setElapsed((t) => t + 1), 1000);
    return () => window.clearInterval(timer);
  }, [gameState]);

  const handleFlip = (index: number) => {
    if (gameState !== 'PLAYING' || locked) return;
    const target = cards[index];
    if (target.flipped || target.matched) return;

    playSound('click', muted);
    const updated = cards.map((c, idx) => (idx === index ? {...c, flipped: true} : c));
    const nextSel = [...selected, index];
    setCards(updated);
    setSelected(nextSel);

    if (nextSel.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [firstIdx, secondIdx] = nextSel;
      if (updated[firstIdx].pairId === updated[secondIdx].pairId) {
        const matchedDeck = updated.map((c, idx) =>
          idx === firstIdx || idx === secondIdx ? {...c, matched: true} : c,
        );
        setCards(matchedDeck);
        setSelected([]);
        playSound('combo', muted);

        if (matchedDeck.every((c) => c.matched)) {
          onScore(nextMoves, 'lower');
          setGameState('GAME_OVER');
          playSound('win', muted);
        }
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c, idx) =>
              idx === firstIdx || idx === secondIdx ? {...c, flipped: false} : c,
            ),
          );
          setSelected([]);
          setLocked(false);
        }, 650);
      }
    }
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
        <div className="flex gap-2 mb-5">
          <div className="w-12 h-14 rounded-lg bg-slate-ink text-white flex items-center justify-center font-display font-bold text-xl">
            ?
          </div>
          <div className="w-12 h-14 rounded-lg bg-surface border-2 border-ink flex items-center justify-center">
            <Fish className="w-6 h-6 text-sage" />
          </div>
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2">
          Lật Hình Cá Mặn
        </h3>
        <p className="text-ink-muted max-w-md mb-8 leading-relaxed">
          Mỗi lượt lật hai thẻ để tìm các cặp biểu tượng giống nhau. Hoàn thành với càng ít lượt lật càng đỉnh.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => startGame(8)}
            className="px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer whitespace-nowrap"
          >
            Bảng 4×4 (8 cặp)
          </button>
          <button
            onClick={() => startGame(10)}
            className="px-6 py-3 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-ink font-semibold cursor-pointer whitespace-nowrap"
          >
            Bảng 4×5 (10 cặp)
          </button>
        </div>
        {highScore !== undefined && highScore > 0 && (
          <p className="mt-6 text-sm text-ink-muted tabular-nums">
            Kỷ lục tốt nhất: <strong className="text-ink font-mono">{highScore} lượt</strong>
          </p>
        )}
      </div>
    );
  }

  if (gameState === 'GAME_OVER') {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center animate-pop-in">
        <p className="text-sm text-ink-muted mb-2">Tìm đủ {pairs} cặp rồi!</p>
        <p className="font-mono text-5xl font-semibold text-ink tabular-nums mb-2">
          {moves} lượt
        </p>
        <p className="text-sm text-ink-muted mb-6 tabular-nums">
          Thời gian hoàn thành: <strong className="text-ink font-mono">{elapsed} giây</strong>
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => startGame(pairs)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Chơi lại
          </button>
          <button
            onClick={() => setGameState('TITLE_MENU')}
            className="px-5 py-3 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-ink font-medium cursor-pointer whitespace-nowrap"
          >
            Đổi cỡ bảng
          </button>
        </div>
      </div>
    );
  }

  const matchedPairs = cards.filter((c) => c.matched).length / 2;

  return (
    <div className="flex flex-col items-center w-full py-2 select-none">
      <div className="w-full max-w-md flex items-center justify-between text-sm border-b border-hairline pb-3 mb-4">
        <span className="text-ink-muted tabular-nums">
          Lượt lật: <strong className="font-mono text-ink text-base">{moves}</strong>
        </span>
        <span className="text-ink-muted tabular-nums">
          Đã ghép: <strong className="font-mono text-ink text-base">{matchedPairs}/{pairs}</strong>
        </span>
        <span className="text-ink-muted tabular-nums">
          <strong className="font-mono text-ink text-base">{elapsed}s</strong>
        </span>
      </div>

      <div
        className={`scene-3d grid gap-2.5 w-full max-w-md ${
          pairs === 8 ? 'grid-cols-4' : 'grid-cols-4 sm:grid-cols-5'
        }`}
      >
        {cards.map((card, idx) => {
          const isOpen = card.flipped || card.matched;
          const IconComp = card.Icon;
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(idx)}
              aria-label={isOpen ? card.label : 'Thẻ úp'}
              className="aspect-square cursor-pointer focus:outline-none group"
              style={{perspective: '800px'}}
            >
              <div
                className={`preserve-3d relative w-full h-full transition-transform duration-400 ${
                  isOpen ? 'rotate-y-180' : 'group-hover:-translate-y-0.5'
                }`}
              >
                {/* Face down */}
                <div className="backface-hidden absolute inset-0 rounded-xl flex items-center justify-center border-2 border-ink bg-slate-ink text-white shadow-sm group-hover:bg-[#3a4b5f] transition-colors">
                  <span className="font-display font-bold text-xl opacity-85">?</span>
                </div>
                {/* Face up */}
                <div
                  className={`backface-hidden rotate-y-180 absolute inset-0 rounded-xl flex flex-col items-center justify-center border-2 shadow-sm ${
                    card.matched
                      ? 'bg-[#e8efe9] border-sage opacity-85'
                      : 'bg-surface border-ink'
                  }`}
                >
                  <IconComp className="w-7 h-7 sm:w-8 sm:h-8" style={{color: card.tint}} />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <button
        onClick={() => startGame(pairs)}
        className="mt-5 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Xáo bài chơi lại
      </button>
    </div>
  );
}
