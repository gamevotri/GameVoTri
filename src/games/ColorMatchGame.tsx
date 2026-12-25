import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../lib/sound';
import type {GameState, MiniGameProps} from '../types';

interface ColorOption {
  id: string;
  label: string;
  hex: string;
}

const COLORS: ColorOption[] = [
  {id: 'red', label: 'ĐỎ', hex: '#d9381e'},
  {id: 'blue', label: 'XANH DƯƠNG', hex: '#2563eb'},
  {id: 'green', label: 'XANH LÁ', hex: '#227a4d'},
  {id: 'yellow', label: 'VÀNG', hex: '#c88b09'},
];

interface Prompt {
  word: ColorOption;
  ink: ColorOption;
}

function nextPrompt(): Prompt {
  const word = COLORS[Math.floor(Math.random() * COLORS.length)];
  const pool = Math.random() < 0.8 ? COLORS.filter((c) => c.id !== word.id) : COLORS;
  const ink = pool[Math.floor(Math.random() * pool.length)];
  return {word, ink};
}

export function ColorMatchGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [prompt, setPrompt] = useState<Prompt>(() => nextPrompt());
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);
  const scoreRef = useRef(0);
  scoreRef.current = score;

  const startGame = useCallback(() => {
    setPrompt(nextPrompt());
    setScore(0);
    setStreak(0);
    setTimeLeft(30);
    setFlash(null);
    setGameState('PLAYING');
    onPlayStart();
    playSound('click', muted);
  }, [muted, onPlayStart]);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setGameState('GAME_OVER');
          onScore(scoreRef.current, 'higher');
          playSound('win', muted);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameState, muted, onScore]);

  const handlePick = (colorId: string) => {
    if (gameState !== 'PLAYING') return;
    if (colorId === prompt.ink.id) {
      const nextStreak = streak + 1;
      const bonus = nextStreak >= 5 ? 2 : 1;
      setScore((s) => s + bonus);
      setStreak(nextStreak);
      setFlash('ok');
      playSound(bonus > 1 ? 'combo' : 'pop', muted);
    } else {
      setScore((s) => Math.max(0, s - 1));
      setStreak(0);
      setFlash('bad');
      playSound('error', muted);
    }
    setPrompt(nextPrompt());
    window.setTimeout(() => setFlash(null), 160);
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
        <div className="px-6 py-4 rounded-xl bg-surface border border-hairline mb-5">
          <span className="font-display text-4xl font-bold" style={{color: '#2563eb'}}>
            ĐỎ
          </span>
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2">
          Chọn Màu Đừng Đọc
        </h3>
        <p className="text-ink-muted max-w-md mb-8 leading-relaxed">
          Chỉ nhìn <strong>màu chữ hiển thị</strong> và nhấn nút tương ứng, tuyệt đối đừng đọc nghĩa của chữ. Ví dụ trên phải chọn XANH DƯƠNG.
        </p>
        <button
          onClick={startGame}
          className="px-7 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer whitespace-nowrap"
        >
          Bắt đầu chơi
        </button>
        {highScore !== undefined && highScore > 0 && (
          <p className="mt-6 text-sm text-ink-muted tabular-nums">
            Kỷ lục hiện tại: <strong className="text-ink font-mono">{highScore} điểm</strong>
          </p>
        )}
      </div>
    );
  }

  if (gameState === 'GAME_OVER') {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center animate-pop-in">
        <p className="text-sm text-ink-muted mb-2">Hết 30 giây</p>
        <p className="font-mono text-5xl font-semibold text-ink tabular-nums mb-2">
          {score} điểm
        </p>
        <p className="text-ink-muted mb-6">
          {score >= 28
            ? 'Não bộ và tay phối hợp quá chuẩn xác!'
            : score >= 16
              ? 'Bị lừa vài lần nhưng vẫn tỉnh táo lắm.'
              : 'Mắt đọc nhanh hơn não rồi, thử lại nhé!'}
        </p>
        <button
          onClick={startGame}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          Chơi lại
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center w-full py-3 select-none">
      <div className="w-full max-w-md flex items-center justify-between border-b border-hairline pb-4 mb-6 text-sm">
        <div>
          <span className="text-ink-muted block text-xs">Điểm số</span>
          <span className="font-mono text-3xl font-semibold text-ink tabular-nums">{score}</span>
        </div>
        <div className="text-center">
          <span className="text-ink-muted block text-xs">Chuỗi đúng</span>
          <span className="font-mono text-lg font-medium text-ink tabular-nums">
            {streak}{streak >= 5 ? ' (×2)' : ''}
          </span>
        </div>
        <div className="text-right">
          <span className="text-ink-muted block text-xs">Còn lại</span>
          <span className={`font-mono text-2xl font-semibold tabular-nums ${timeLeft <= 5 ? 'text-accent' : 'text-ink'}`}>
            {timeLeft}s
          </span>
        </div>
      </div>

      <div
        className={`w-full max-w-md h-44 rounded-xl border-2 flex flex-col items-center justify-center mb-6 transition-colors duration-100 ${
          flash === 'ok'
            ? 'bg-[#e8efe9] border-sage'
            : flash === 'bad'
              ? 'bg-[#fdece8] border-accent'
              : 'bg-surface border-hairline'
        }`}
      >
        <span className="text-xs text-ink-muted mb-2">Chọn màu chữ này</span>
        <span
          className="font-display text-5xl sm:text-6xl font-bold tracking-tight"
          style={{color: prompt.ink.hex}}
        >
          {prompt.word.label}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 w-full max-w-md">
        {COLORS.map((color) => (
          <button
            key={color.id}
            type="button"
            onClick={() => handlePick(color.id)}
            className="h-14 rounded-lg border-2 border-ink text-white font-semibold text-sm sm:text-base tracking-wide cursor-pointer hover:opacity-95 active:scale-95 transition-transform"
            style={{backgroundColor: color.hex}}
          >
            {color.label}
          </button>
        ))}
      </div>
    </div>
  );
}
