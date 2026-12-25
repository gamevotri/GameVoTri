import {useCallback, useEffect, useRef, useState} from 'react';
import {playComboNote, playSound} from '../lib/sound';
import {playBubblePop, playWoodblock} from '../lib/asmrAudio';
import {computeMedal} from '../lib/gameFx';
import type {MiniGameProps} from '../types';

interface Mole {
  active: boolean;
  type: 'normal' | 'gold' | 'bomb';
  spawnKey: number;
}

const KEY_LABELS = ['Q', 'W', 'E', 'A', 'S', 'D', 'Z', 'X', 'C'];
const KEY_MAP: Record<string, number> = {
  q: 0, w: 1, e: 2,
  a: 3, s: 4, d: 5,
  z: 6, x: 7, c: 8,
};

function emptyHoles(): Mole[] {
  return Array.from({length: 9}, () => ({active: false, type: 'normal', spawnKey: 0}));
}

function MoleSvg({type}: {type: 'normal' | 'gold' | 'bomb'}) {
  if (type === 'bomb') {
    return (
      <svg viewBox="0 0 64 64" className="w-15 h-15 drop-shadow-sm">
        <ellipse cx="18" cy="24" rx="7" ry="12" fill="#8f2c1b" stroke="#1a1917" strokeWidth="2.6" transform="rotate(-24 18 24)" />
        <ellipse cx="46" cy="24" rx="7" ry="12" fill="#8f2c1b" stroke="#1a1917" strokeWidth="2.6" transform="rotate(24 46 24)" />
        <circle cx="32" cy="36" r="20" fill="#d94e34" stroke="#1a1917" strokeWidth="2.8" />
        <ellipse cx="26" cy="26" rx="7" ry="4" fill="rgba(255,255,255,0.22)" />
        <circle cx="24" cy="33" r="3.4" fill="#fff" />
        <circle cx="40" cy="33" r="3.4" fill="#fff" />
        <circle cx="24" cy="33" r="1.7" fill="#1a1917" />
        <circle cx="40" cy="33" r="1.7" fill="#1a1917" />
        <path d="M19 28 L29 31 M45 28 L35 31" stroke="#1a1917" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="32" cy="42" rx="6" ry="4" fill="#1a1917" />
        <path d="M26 49 Q32 45 38 49" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  const fur = type === 'gold' ? '#f4c542' : '#b88252';
  const belly = type === 'gold' ? '#fff0a6' : '#e0ba94';
  const ear = type === 'gold' ? '#d99b26' : '#8c5d36';
  return (
    <svg viewBox="0 0 64 64" className="w-15 h-15 drop-shadow-sm">
      <path d="M15 26 L18 10 L30 22 Z" fill={ear} stroke="#1a1917" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M49 26 L46 10 L34 22 Z" fill={ear} stroke="#1a1917" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="32" cy="36" r="20" fill={fur} stroke="#1a1917" strokeWidth="2.8" />
      <ellipse cx="32" cy="44" rx="11" ry="7" fill={belly} />
      <circle cx="24.5" cy="33.5" r="2.9" fill="#1a1917" />
      <circle cx="39.5" cy="33.5" r="2.9" fill="#1a1917" />
      <circle cx="25.5" cy="32.4" r="1.1" fill="#fff" />
      <circle cx="40.5" cy="32.4" r="1.1" fill="#fff" />
      <circle cx="19" cy="39" r="3" fill="#e04626" opacity="0.28" />
      <circle cx="45" cy="39" r="3" fill="#e04626" opacity="0.28" />
      <path d="M29 40 H35 L32 43.2 Z" fill="#e04626" />
      <path d="M27.5 45.5 Q32 48.5 36.5 45.5" stroke="#1a1917" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M12 39 H21 M12 43 H21 M43 39 H52 M43 43 H52" stroke="#1a1917" strokeWidth="1.6" strokeLinecap="round" />
      {type === 'gold' && (
        <path d="M32 5 L34.2 10.2 L39.8 10.5 L35.5 14 L36.8 19.5 L32 16.5 L27.2 19.5 L28.5 14 L24.2 10.5 L29.8 10.2 Z" fill="#fff4b8" stroke="#b45309" strokeWidth="1.5" />
      )}
    </svg>
  );
}

export function WhackAMoleGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [isPlaying, setIsPlaying] = useState(false);
  const [moles, setMoles] = useState<Mole[]>(emptyHoles);
  const [effects, setEffects] = useState<Array<{id: number; idx: number; text: string; ok: boolean; gold?: boolean}>>([]);
  const [shaking, setShaking] = useState(false);

  const startedRef = useRef(false);
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const comboRef = useRef(0);
  const timeLeftRef = useRef(30);
  const seqRef = useRef(1);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;
  comboRef.current = combo;
  timeLeftRef.current = timeLeft;

  const timerRef = useRef<number | null>(null);
  const spawnRef = useRef<number | null>(null);
  const timeoutsRef = useRef<Set<number>>(new Set());
  const molesRef = useRef<Mole[]>(emptyHoles());

  const clearAllTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (spawnRef.current !== null) {
      window.clearTimeout(spawnRef.current);
      spawnRef.current = null;
    }
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current.clear();
  }, []);

  const endGame = useCallback(() => {
    clearAllTimers();
    setIsPlaying(false);
    const reset = emptyHoles();
    molesRef.current = reset;
    setMoles(reset);
    setCombo(0);
    comboRef.current = 0;
    playSound('win', mutedRef.current);
  }, [clearAllTimers]);

  useEffect(() => () => clearAllTimers(), [clearAllTimers]);

  const startGame = useCallback(() => {
    clearAllTimers();
    const reset = emptyHoles();
    molesRef.current = reset;
    setMoles(reset);
    setScore(0);
    setCombo(0);
    comboRef.current = 0;
    setTimeLeft(30);
    timeLeftRef.current = 30;
    setEffects([]);
    setIsPlaying(true);
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }
    playSound('click', mutedRef.current);
  }, [clearAllTimers]);

  useEffect(() => {
    if (!isPlaying) return;

    timerRef.current = window.setInterval(() => {
      setTimeLeft((t) => {
        const next = t - 1;
        timeLeftRef.current = Math.max(0, next);
        if (next === 10) playSound('levelup', mutedRef.current, 1.15);
        if (next <= 0) {
          endGame();
          return 0;
        }
        return next;
      });
    }, 1000);

    const scheduleSpawn = () => {
      const fever = timeLeftRef.current <= 10;
      const delay = fever ? 340 + Math.random() * 140 : 490 + Math.random() * 180;
      spawnRef.current = window.setTimeout(() => {
        const inactive = molesRef.current
          .map((m, i) => (m.active ? -1 : i))
          .filter((i) => i >= 0);
        if (inactive.length > 0) {
          const idx = inactive[Math.floor(Math.random() * inactive.length)];
          const r = Math.random();
          const type: 'normal' | 'gold' | 'bomb' = r < 0.62 ? 'normal' : r < 0.84 ? 'gold' : 'bomb';
          const spawnKey = seqRef.current++;

          const next = molesRef.current.map((m, i) => (i === idx ? {active: true, type, spawnKey} : m));
          molesRef.current = next;
          setMoles(next);

          const stayMs = fever ? 740 : 940;
          const hideId = window.setTimeout(() => {
            timeoutsRef.current.delete(hideId);
            if (molesRef.current[idx]?.spawnKey !== spawnKey) return;
            const hidden = molesRef.current.map((m, i) =>
              i === idx ? {active: false, type: 'normal' as const, spawnKey: 0} : m,
            );
            molesRef.current = hidden;
            setMoles(hidden);
          }, stayMs);
          timeoutsRef.current.add(hideId);
        }
        scheduleSpawn();
      }, delay);
    };

    scheduleSpawn();
    return clearAllTimers;
  }, [isPlaying, endGame, clearAllTimers]);

  const whack = useCallback((i: number) => {
    if (!isPlaying) return;
    const mole = molesRef.current[i];
    if (!mole.active) return;

    const next = molesRef.current.map((m, idx) =>
      idx === i ? {active: false, type: 'normal' as const, spawnKey: 0} : m,
    );
    molesRef.current = next;
    setMoles(next);

    const effId = seqRef.current++;
    if (mole.type === 'bomb') {
      comboRef.current = 0;
      setCombo(0);
      setShaking(true);
      const shId = window.setTimeout(() => {
        timeoutsRef.current.delete(shId);
        setShaking(false);
      }, 280);
      timeoutsRef.current.add(shId);

      setEffects((prev) => [...prev, {id: effId, idx: i, text: '-3', ok: false}]);
      setScore((s) => {
        const val = Math.max(0, s - 3);
        onScoreRef.current(val, 'higher');
        return val;
      });
      playSound('bonk', mutedRef.current, 0.72);
      playWoodblock(mutedRef.current, 0.72);
    } else {
      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      setCombo(nextCombo);
      const bonus = nextCombo >= 5 ? 1 : 0;
      const pts = (mole.type === 'gold' ? 3 : 1) + bonus;
      setEffects((prev) => [
        ...prev,
        {id: effId, idx: i, text: `+${pts}`, ok: true, gold: mole.type === 'gold'},
      ]);
      setScore((s) => {
        const val = s + pts;
        onScoreRef.current(val, 'higher');
        return val;
      });
      if (mole.type === 'gold') {
        playSound('coin', mutedRef.current);
      } else {
        playBubblePop(mutedRef.current, false);
        playComboNote(Math.min(8, Math.floor(nextCombo / 2)), mutedRef.current);
      }
    }

    const ptId = window.setTimeout(() => {
      timeoutsRef.current.delete(ptId);
      setEffects((prev) => prev.filter((ef) => ef.id !== effId));
    }, 480);
    timeoutsRef.current.add(ptId);
  }, [isPlaying]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (k in KEY_MAP && isPlaying) {
        e.preventDefault();
        whack(KEY_MAP[k]);
      } else if (e.code === 'Space' && !isPlaying) {
        e.preventDefault();
        startGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPlaying, whack, startGame]);

  const isFever = isPlaying && timeLeft <= 10;
  const pct = (timeLeft / 30) * 100;
  const medal = computeMedal(score, [15, 30, 48, 70]);

  return (
    <div
      className="w-full max-w-md mx-auto flex flex-col items-center gap-3.5 py-2"
      data-game-state={isPlaying ? 'playing' : timeLeft === 0 ? 'gameover' : 'ready'}
    >
      <div className="w-full flex items-center justify-between px-3 font-mono text-xs text-ink-muted tabular-nums">
        <span className={isFever ? 'text-accent font-bold' : ''}>
          Thời gian: <strong className={isFever ? 'text-accent font-bold' : 'text-ink font-bold'}>{timeLeft}s</strong>
          {isFever && ' · TĂNG TỐC!'}
        </span>
        <span>
          Điểm: <strong className="text-ink font-bold">{score}</strong>
          {combo >= 3 && <span className="text-accent ml-1.5 font-bold">×{combo}</span>}
        </span>
        {highScore !== undefined && <span>Kỷ lục: {highScore}</span>}
      </div>

      {/* Smooth time progress bar */}
      <div className="w-full max-w-[344px] h-2 rounded-full bg-surface-muted overflow-hidden border border-hairline">
        <div
          className={`h-full transition-all duration-300 ${isFever ? 'bg-accent' : 'bg-sage'}`}
          style={{width: `${pct}%`}}
        />
      </div>

      <div
        className={`w-full max-w-[344px] mx-auto grid grid-cols-3 gap-3 p-3.5 rounded-2xl border-2 border-ink shadow-sm transition-colors ${
          isFever ? 'bg-[#f6e3dc]' : 'bg-[#dde8da]'
        } ${shaking ? 'animate-game-shake' : ''}`}
      >
        {moles.map((m, i) => {
          const hitEff = effects.find((ef) => ef.idx === i);
          return (
            <button
              key={i}
              type="button"
              onPointerDown={() => whack(i)}
              aria-label={`Ô ${i + 1}`}
              className="aspect-square w-full rounded-2xl border-2 border-ink bg-[#f5efe4] relative overflow-hidden flex items-center justify-center cursor-pointer active:scale-95 transition-transform shadow-sm touch-none select-none"
            >
              {/* Burrow rim & soil hole */}
              <div className="absolute inset-x-2.5 bottom-2 h-4.5 rounded-full bg-[#7a5a3a] border-2 border-[#4d3722]" />
              <div className="absolute inset-x-4 bottom-2.5 h-3 rounded-full bg-[#362618]" />

              {/* Rising mole */}
              {m.active && (
                <div
                  key={m.spawnKey}
                  className="relative z-10 flex items-center justify-center -translate-y-1 animate-mole-rise"
                >
                  <MoleSvg type={m.type} />
                </div>
              )}

              {/* Hit flash & floating delta */}
              {hitEff && (
                <>
                  <div
                    className={`absolute inset-0 pointer-events-none ${
                      hitEff.ok ? (hitEff.gold ? 'bg-amber-300/45' : 'bg-sage/25') : 'bg-accent/35'
                    }`}
                  />
                  <span
                    className={`absolute top-1.5 right-2 font-mono text-sm font-extrabold z-20 drop-shadow-[0_1px_0_rgba(255,255,255,0.9)] ${
                      hitEff.ok ? (hitEff.gold ? 'text-amber-700' : 'text-sage') : 'text-accent'
                    }`}
                  >
                    {hitEff.text}
                  </span>
                </>
              )}

              {/* Keyboard shortcut hint */}
              <span className="hidden sm:block absolute top-1 left-1.5 text-[10px] font-mono text-ink-muted/65 pointer-events-none">
                {KEY_LABELS[i]}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-ink-muted text-center">
        Đập mèo nâu (+1), mèo vàng (+3), tránh cún đỏ (-3) · Phím Q–C.
      </p>

      {!isPlaying && timeLeft === 0 && (
        <div className="text-xs font-mono text-ink font-semibold bg-surface border border-hairline px-3.5 py-1.5 rounded-lg">
          Hạng {medal.label} · {score} điểm
        </div>
      )}

      {!isPlaying && (
        <button
          type="button"
          data-start="true"
          onClick={startGame}
          className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer active:scale-95 transition-transform"
        >
          {timeLeft === 0 ? 'Chơi lại' : 'Bắt đầu đập chuột'}
        </button>
      )}
    </div>
  );
}
