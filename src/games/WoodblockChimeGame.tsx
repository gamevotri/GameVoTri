import {useCallback, useEffect, useRef, useState} from 'react';
import {playSingingBowl, playStoneTap, playWoodblock} from '../lib/asmrAudio';
import type {MiniGameProps} from '../types';

type Instrument = 'woodblock' | 'bowl' | 'stones';

interface Ripple {
  id: number;
  label: string;
}

const INSTRUMENTS: Array<{key: Instrument; label: string; word: string; desc: string}> = [
  {key: 'woodblock', label: 'Mõ gỗ', word: 'Bình yên +1', desc: 'Tiếng mõ trầm đều tay'},
  {key: 'bowl', label: 'Chuông xoay', word: 'Thư thái', desc: 'Âm ngân dài lan tỏa'},
  {key: 'stones', label: 'Đá sỏi', word: 'Tách', desc: 'Tiếng sỏi suối giòn nhẹ'},
];

const AUTO_TEMPOS = [
  {ms: 0, label: 'Tự gõ: Tắt'},
  {ms: 1400, label: 'Chậm'},
  {ms: 850, label: 'Vừa'},
  {ms: 480, label: 'Nhanh'},
];

export function WoodblockChimeGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [instrument, setInstrument] = useState<Instrument>('woodblock');
  const [count, setCount] = useState(0);
  const [bouncing, setBouncing] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [autoMs, setAutoMs] = useState(0);
  const [selectedStone, setSelectedStone] = useState(0);

  const rippleIdRef = useRef(1);
  const startedRef = useRef(false);

  const strike = useCallback(
    (stoneIdx?: number) => {
      if (!startedRef.current) {
        startedRef.current = true;
        onPlayStart();
      }

      const info = INSTRUMENTS.find((i) => i.key === instrument)!;
      if (instrument === 'woodblock') {
        playWoodblock(muted, 0.96 + (count % 3) * 0.03);
      } else if (instrument === 'bowl') {
        playSingingBowl(muted, 240 + (count % 4) * 28);
      } else {
        const s = stoneIdx ?? selectedStone;
        setSelectedStone(s);
        playStoneTap(muted, 0.8 + s * 0.18);
      }

      setCount((c) => {
        const next = c + 1;
        onScore(next, 'higher');
        return next;
      });

      setBouncing(true);
      window.setTimeout(() => setBouncing(false), 120);

      const id = rippleIdRef.current++;
      setRipples((prev) => [...prev.slice(-5), {id, label: info.word}]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 900);
    },
    [count, instrument, muted, onPlayStart, onScore, selectedStone],
  );

  // Space bar trigger
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        strike();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [strike]);

  // Auto-rhythm loop
  useEffect(() => {
    if (autoMs <= 0) return;
    const t = window.setInterval(() => strike(), autoMs);
    return () => window.clearInterval(t);
  }, [autoMs, strike]);

  return (
    <div className="w-full flex flex-col items-center gap-5 select-none">
      {/* Instrument selector */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
          {INSTRUMENTS.map((ins) => (
            <button
              key={ins.key}
              type="button"
              onClick={() => {
                setInstrument(ins.key);
                setRipples([]);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                instrument === ins.key
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {ins.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-ink-muted tabular-nums">
          <span>
            Nhịp gõ <strong className="text-ink font-mono">{count}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <div className="flex items-center gap-1">
            {AUTO_TEMPOS.map((t) => (
              <button
                key={t.ms}
                type="button"
                onClick={() => setAutoMs(t.ms)}
                className={`px-2 py-1 rounded-md text-xs transition-colors cursor-pointer ${
                  autoMs === t.ms
                    ? 'bg-ink text-cream font-medium'
                    : 'bg-surface border border-hairline text-ink-muted hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main tactile zen surface */}
      <div className="relative w-full h-[310px] rounded-2xl border border-hairline bg-[#efe9df] flex flex-col items-center justify-center overflow-hidden">
        {/* Expanding concentric ripples */}
        {ripples.map((r) => (
          <span
            key={r.id}
            className="absolute w-40 h-40 rounded-full border-2 border-[#a87e48]/45 pointer-events-none animate-ping"
            style={{animationDuration: '0.9s'}}
          />
        ))}

        {/* Floating peaceful counter */}
        <div className="absolute top-6 inset-x-0 flex justify-center pointer-events-none min-h-[28px]">
          {ripples.slice(-1).map((r) => (
            <span
              key={r.id}
              className="font-display text-lg font-semibold text-[#6e522e] animate-pop-in"
            >
              {r.label}
            </span>
          ))}
        </div>

        {instrument === 'woodblock' && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              strike();
            }}
            aria-label="Gõ mõ gỗ"
            className={`cursor-pointer transition-transform duration-100 focus-visible:outline-none ${
              bouncing ? 'scale-92' : 'scale-100 hover:scale-[1.03]'
            }`}
          >
            <svg width="210" height="160" viewBox="0 0 210 160" fill="none">
              <ellipse cx="105" cy="138" rx="76" ry="12" fill="#d6cbb9" />
              {/* Wooden body */}
              <path
                d="M32 96 C32 48, 72 28, 114 28 C162 28, 184 56, 184 94 C184 124, 152 134, 108 134 C60 134, 32 122, 32 96 Z"
                fill="#9e6d3f"
                stroke="#2c1d11"
                strokeWidth="4"
              />
              {/* Warm highlight */}
              <path
                d="M54 64 C74 44, 116 38, 146 48"
                stroke="#c89660"
                strokeWidth="8"
                strokeLinecap="round"
                opacity="0.7"
              />
              {/* Slit mouth */}
              <path
                d="M34 94 Q88 104 140 94"
                stroke="#2c1d11"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <circle cx="144" cy="93" r="10" fill="#2c1d11" />
              {/* Carved eye curl */}
              <circle cx="88" cy="70" r="8" stroke="#5b3b1e" strokeWidth="3.5" fill="none" />
              {/* Mallet on impact */}
              <g transform={bouncing ? 'translate(132, 8) rotate(32)' : 'translate(148, -4) rotate(12)'}>
                <rect x="0" y="28" width="12" height="68" rx="5" fill="#d6b48c" stroke="#2c1d11" strokeWidth="3" />
                <circle cx="6" cy="24" r="16" fill="#e04626" stroke="#2c1d11" strokeWidth="3" />
              </g>
            </svg>
          </button>
        )}

        {instrument === 'bowl' && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              strike();
            }}
            aria-label="Đánh chuông xoay"
            className={`cursor-pointer transition-transform duration-100 focus-visible:outline-none ${
              bouncing ? 'scale-95' : 'scale-100 hover:scale-[1.03]'
            }`}
          >
            <svg width="220" height="160" viewBox="0 0 220 160" fill="none">
              <ellipse cx="110" cy="138" rx="68" ry="11" fill="#d6cbb9" />
              {/* Red cushion */}
              <ellipse cx="110" cy="128" rx="54" ry="12" fill="#8f2d22" stroke="#2c1d11" strokeWidth="3" />
              {/* Bronze singing bowl */}
              <path
                d="M36 56 C36 112, 68 128, 110 128 C152 128, 184 112, 184 56 Z"
                fill="#d9a845"
                stroke="#2c1d11"
                strokeWidth="4"
              />
              <ellipse cx="110" cy="56" rx="74" ry="20" fill="#f0cb72" stroke="#2c1d11" strokeWidth="4" />
              <ellipse cx="110" cy="56" rx="58" ry="13" fill="#b88628" />
              {/* Wooden striker */}
              <g transform={bouncing ? 'translate(154, 18) rotate(28)' : 'translate(168, 4) rotate(12)'}>
                <rect x="0" y="0" width="16" height="84" rx="8" fill="#704a2b" stroke="#2c1d11" strokeWidth="3" />
              </g>
            </svg>
          </button>
        )}

        {instrument === 'stones' && (
          <div className="flex flex-col items-center gap-1 cursor-pointer">
            {[
              {w: 76, h: 30, color: '#a8b0b4', idx: 0},
              {w: 112, h: 36, color: '#8a949c', idx: 1},
              {w: 148, h: 42, color: '#6b757d', idx: 2},
              {w: 186, h: 48, color: '#4d555e', idx: 3},
            ].map((stone) => (
              <button
                key={stone.idx}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  strike(stone.idx);
                }}
                aria-label={`Chạm hòn đá ${stone.idx + 1}`}
                style={{width: stone.w, height: stone.h, backgroundColor: stone.color}}
                className={`rounded-full border-2 border-[#232629] shadow-sm transition-transform duration-100 cursor-pointer hover:brightness-105 active:scale-95 ${
                  bouncing && selectedStone === stone.idx ? 'scale-95' : ''
                }`}
              />
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-ink-muted text-center">
        Chạm vào nhạc cụ hoặc nhấn phím Space. Bật chế độ tự gõ để nghe nhịp điệu thư giãn khi làm việc hay học bài.
      </p>
    </div>
  );
}
