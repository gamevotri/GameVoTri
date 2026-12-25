import {useCallback, useEffect, useRef, useState} from 'react';
import {playSound} from '../lib/sound';
import {playReveal, playWoodblock} from '../lib/asmrAudio';
import type {MiniGameProps} from '../types';

const SYMBOLS = ['💎', '⭐', '🔔', '🍒', '🍋', '🍉', '7️⃣'];
const BET = 20;

export function SlotMachineGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [reels, setReels] = useState(['🍒', '🍋', '🍉']);
  const [spinning, setSpinning] = useState(false);
  const [coins, setCoins] = useState(500);
  const [msg, setMsg] = useState('Nhấn Quay để thử vận may!');
  const [winFlash, setWinFlash] = useState(false);

  const startedRef = useRef(false);
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;

  const intervalRef = useRef<number | null>(null);
  const clearSpin = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => () => clearSpin(), [clearSpin]);

  const randSym = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];

  const spin = () => {
    if (spinning || coins < BET) return;
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }
    const afterBet = coins - BET;
    setCoins(afterBet);
    setSpinning(true);
    setWinFlash(false);
    setMsg('Đang quay...');
    playSound('click', mutedRef.current);

    const final = [randSym(), randSym(), randSym()];
    let tick = 0;

    clearSpin();
    intervalRef.current = window.setInterval(() => {
      tick += 1;
      setReels([
        tick >= 10 ? final[0] : randSym(),
        tick >= 15 ? final[1] : randSym(),
        tick >= 20 ? final[2] : randSym(),
      ]);

      if (tick === 10 || tick === 15) {
        playWoodblock(mutedRef.current, 1.0 + tick * 0.02);
      }

      if (tick >= 20) {
        clearSpin();
        setSpinning(false);
        const [r1, r2, r3] = final;
        let prize = 0;
        let note = 'Chưa trúng lần này, quay tiếp nào!';
        if (r1 === r2 && r2 === r3) {
          prize = r1 === '7️⃣' || r1 === '💎' ? 300 : 150;
          note = `NỔ HŨ ${r1}! +${prize} xu!`;
          playReveal(mutedRef.current, prize >= 300 ? 'legendary' : 'epic');
          setWinFlash(true);
        } else if (r1 === r2 || r2 === r3 || r1 === r3) {
          prize = 40;
          note = `Trùng 2 hình! +${prize} xu`;
          playSound('pop', mutedRef.current);
          setWinFlash(true);
        } else {
          playWoodblock(mutedRef.current, 0.72);
        }
        const total = afterBet + prize;
        setCoins(total);
        setMsg(total < BET ? 'Hết xu rồi! Nhấn Nạp lại 500 xu để chơi tiếp.' : note);
        onScoreRef.current(total, 'higher');
      }
    }, 65);
  };

  const refill = () => {
    clearSpin();
    setSpinning(false);
    setCoins(500);
    setWinFlash(false);
    setMsg('Đã nạp lại 500 xu miễn phí!');
    playSound('click', mutedRef.current);
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-5 py-2">
      <div className="w-full flex items-center justify-between px-3 font-mono text-xs text-ink-muted tabular-nums">
        <span>
          Số xu: <strong className="text-ink font-bold">{coins}</strong>
        </span>
        {highScore !== undefined && <span>Cao nhất: {highScore} xu</span>}
      </div>

      <div
        className={`w-full max-w-[330px] p-5 rounded-3xl border-2 border-ink shadow-md flex flex-col items-center gap-4 transition-colors ${
          winFlash ? 'bg-[#fce9b5]' : 'bg-[#f4e8ce]'
        }`}
      >
        <div className="grid grid-cols-3 gap-3 w-full">
          {reels.map((sym, i) => (
            <div
              key={i}
              className="aspect-square rounded-2xl border-2 border-ink bg-surface flex items-center justify-center text-4xl sm:text-5xl shadow-inner select-none"
            >
              {sym}
            </div>
          ))}
        </div>

        <p className="text-xs font-medium text-ink text-center min-h-[2rem] flex items-center">{msg}</p>

        <div className="flex items-center gap-3 w-full justify-center">
          {coins >= BET ? (
            <button
              type="button"
              onClick={spin}
              disabled={spinning}
              className="px-7 py-2.5 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-white font-semibold cursor-pointer active:scale-95 transition-transform"
            >
              {spinning ? 'Đang quay...' : `Quay (-${BET} xu)`}
            </button>
          ) : (
            <button
              type="button"
              onClick={refill}
              className="px-7 py-2.5 rounded-xl bg-sage hover:opacity-90 text-white font-semibold cursor-pointer active:scale-95 transition-transform"
            >
              Nạp lại 500 xu
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-ink-muted">Trùng 2 hình: +40 · Trùng 3 hình: +150 · 3 số 7/kim cương: +300</p>
    </div>
  );
}
