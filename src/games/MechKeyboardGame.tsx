import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playKeySwitch} from '../lib/asmrAudio';
import type {SwitchProfile} from '../lib/asmrAudio';
import type {MiniGameProps} from '../types';

const SWITCH_OPTIONS: Array<{key: SwitchProfile; label: string; desc: string}> = [
  {key: 'thock', label: 'Thock', desc: 'Trầm ấm'},
  {key: 'creamy', label: 'Creamy', desc: 'Đá sỏi'},
  {key: 'brown', label: 'Brown', desc: 'Êm đầm'},
  {key: 'blue', label: 'Blue', desc: 'Click giòn'},
];

const ZEN_QUOTES = [
  'hom nay troi nhe nhu may, uong ngum tra nong roi go phim cho vui.',
  'khong can voi vang, tung nhip phim thock nghe cung du de chiu lam roi.',
  'mot buoi chieu yen binh ben ban phim co va tieng go deu tay.',
  'goi gon au lo trong tung phim bam, tho sau mot hoi va mim cuoi.',
];

const ROWS: Array<Array<{label: string; code: string; width?: string; tone?: 'coral' | 'sage' | 'slate'}>> = [
  [
    {label: 'Q', code: 'KeyQ'},
    {label: 'W', code: 'KeyW'},
    {label: 'E', code: 'KeyE'},
    {label: 'R', code: 'KeyR'},
    {label: 'T', code: 'KeyT'},
    {label: 'Y', code: 'KeyY'},
    {label: 'U', code: 'KeyU'},
    {label: 'I', code: 'KeyI'},
    {label: 'O', code: 'KeyO'},
    {label: 'P', code: 'KeyP'},
    {label: '⌫', code: 'Backspace', width: 'w-12 sm:w-14', tone: 'slate'},
  ],
  [
    {label: 'A', code: 'KeyA'},
    {label: 'S', code: 'KeyS'},
    {label: 'D', code: 'KeyD'},
    {label: 'F', code: 'KeyF'},
    {label: 'G', code: 'KeyG'},
    {label: 'H', code: 'KeyH'},
    {label: 'J', code: 'KeyJ'},
    {label: 'K', code: 'KeyK'},
    {label: 'L', code: 'KeyL'},
    {label: '↵', code: 'Enter', width: 'w-14 sm:w-16', tone: 'coral'},
  ],
  [
    {label: 'Z', code: 'KeyZ'},
    {label: 'X', code: 'KeyX'},
    {label: 'C', code: 'KeyC'},
    {label: 'V', code: 'KeyV'},
    {label: 'B', code: 'KeyB'},
    {label: 'N', code: 'KeyN'},
    {label: 'M', code: 'KeyM'},
    {label: ',', code: 'Comma'},
    {label: '.', code: 'Period'},
  ],
  [
    {label: 'Esc', code: 'Escape', width: 'w-14 sm:w-16', tone: 'sage'},
    {label: 'Space', code: 'Space', width: 'flex-1 max-w-[260px]'},
    {label: 'Shift', code: 'ShiftLeft', width: 'w-14 sm:w-16', tone: 'sage'},
  ],
];

export function MechKeyboardGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [profile, setProfile] = useState<SwitchProfile>('thock');
  const [mode, setMode] = useState<'free' | 'quote'>('free');
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [pressedCodes, setPressedCodes] = useState<Record<string, boolean>>({});
  const [keyCount, setKeyCount] = useState(0);
  const startTimeRef = useRef<number | null>(null);
  const startedPlayRef = useRef(false);

  const currentQuote = ZEN_QUOTES[quoteIdx];

  const triggerKey = useCallback(
    (code: string, label?: string) => {
      if (!startedPlayRef.current) {
        startedPlayRef.current = true;
        onPlayStart();
      }
      if (!startTimeRef.current) {
        startTimeRef.current = Date.now();
      }

      playKeySwitch(muted, profile, code === 'Space');

      setPressedCodes((prev) => ({...prev, [code]: true}));
      window.setTimeout(() => {
        setPressedCodes((prev) => {
          const next = {...prev};
          delete next[code];
          return next;
        });
      }, 110);

      setKeyCount((c) => {
        const next = c + 1;
        onScore(next, 'higher');
        return next;
      });

      if (code === 'Backspace') {
        setTyped((t) => t.slice(0, -1));
      } else if (code === 'Space') {
        setTyped((t) => (t + ' ').slice(-120));
      } else if (code === 'Enter') {
        if (mode === 'quote') {
          setQuoteIdx((i) => (i + 1) % ZEN_QUOTES.length);
          setTyped('');
        } else {
          setTyped((t) => (t + ' · ').slice(-120));
        }
      } else if (label && label.length === 1) {
        setTyped((t) => {
          const ch = label.toLowerCase();
          const next = (t + ch).slice(-120);
          if (mode === 'quote' && next.length >= currentQuote.length) {
            window.setTimeout(() => {
              setQuoteIdx((i) => (i + 1) % ZEN_QUOTES.length);
              setTyped('');
            }, 350);
          }
          return next;
        });
      }
    },
    [currentQuote.length, mode, muted, onPlayStart, onScore, profile],
  );

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.key === 'Escape') return; // let GameStage handle Escape close
      if (e.key === ' ' || e.key === 'Backspace' || e.key === 'Enter' || e.key.length === 1) {
        if (e.key === ' ') e.preventDefault();
        const normalizedCode = e.code === 'ShiftRight' ? 'ShiftLeft' : e.code;
        triggerKey(normalizedCode, e.key.length === 1 ? e.key : undefined);
      }
    };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  }, [triggerKey]);

  const elapsedMin = startTimeRef.current
    ? Math.max((Date.now() - startTimeRef.current) / 60000, 0.05)
    : 0;
  const wpm = elapsedMin > 0 && keyCount > 0 ? Math.round(keyCount / 5 / elapsedMin) : 0;

  return (
    <div className="w-full flex flex-col items-center gap-5 select-none">
      {/* Controls */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3 text-ink-muted tabular-nums">
          <span>
            Lượt gõ <strong className="text-ink font-mono">{keyCount}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Tốc độ <strong className="text-ink font-mono">{wpm}</strong> WPM
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
            <button
              type="button"
              onClick={() => {
                setMode('free');
                setTyped('');
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                mode === 'free' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Gõ tự do
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('quote');
                setTyped('');
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                mode === 'quote' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Gõ thư giãn
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setTyped('');
              startTimeRef.current = null;
              if (mode === 'quote') setQuoteIdx((i) => (i + 1) % ZEN_QUOTES.length);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Xóa
          </button>
        </div>
      </div>

      {/* Switch selector */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {SWITCH_OPTIONS.map((sw) => {
          const active = profile === sw.key;
          return (
            <button
              key={sw.key}
              type="button"
              onClick={() => {
                setProfile(sw.key);
                playKeySwitch(muted, sw.key);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                active
                  ? 'bg-ink text-cream border-ink font-semibold'
                  : 'bg-surface border-hairline text-ink hover:bg-surface-muted'
              }`}
            >
              {sw.label}{' '}
              <span className={active ? 'text-cream/75' : 'text-ink-muted'}>· {sw.desc}</span>
            </button>
          );
        })}
      </div>

      {/* Typed output display */}
      <div className="w-full rounded-xl border border-hairline bg-surface px-4 py-3.5 min-h-[76px] font-mono text-sm sm:text-base leading-relaxed overflow-hidden">
        {mode === 'quote' ? (
          <p className="break-words">
            {currentQuote.split('').map((ch, idx) => {
              const userCh = typed[idx];
              let cls = 'text-ink-muted/60';
              if (userCh !== undefined) {
                cls = userCh === ch ? 'text-sage font-semibold' : 'text-accent bg-[#fdece8] rounded-xs';
              } else if (idx === typed.length) {
                cls = 'text-ink bg-surface-muted underline decoration-accent decoration-2';
              }
              return (
                <span key={idx} className={cls}>
                  {ch}
                </span>
              );
            })}
          </p>
        ) : (
          <p className="text-ink break-words">
            {typed || <span className="text-ink-muted/70">Gõ phím thật hoặc nhấn phím bên dưới...</span>}
            <span className="inline-block w-2 h-4 bg-accent align-middle ml-0.5 animate-pulse" />
          </p>
        )}
      </div>

      {/* Ceramic mechanical keyboard chassis */}
      <div className="w-full rounded-2xl border-2 border-[#b9b2a4] bg-[#dcd6ca] p-3 sm:p-4 shadow-[0_6px_0_#aea697]">
        <div className="flex flex-col gap-1.5 sm:gap-2">
          {ROWS.map((row, rIdx) => (
            <div key={rIdx} className="flex items-center justify-center gap-1.5 sm:gap-2">
              {row.map((k) => {
                const pressed = Boolean(pressedCodes[k.code]);
                let colors =
                  'bg-[#faf8f3] text-[#1a1917] border-[#c2bbb0] shadow-[0_4px_0_#b8b0a3]';
                if (k.tone === 'coral') {
                  colors = 'bg-[#e04626] text-white border-[#b53318] shadow-[0_4px_0_#9e2d15]';
                } else if (k.tone === 'sage') {
                  colors = 'bg-[#2d6a54] text-white border-[#215240] shadow-[0_4px_0_#1a4233]';
                } else if (k.tone === 'slate') {
                  colors = 'bg-[#2c3a4b] text-white border-[#1e2936] shadow-[0_4px_0_#17202b]';
                }

                return (
                  <button
                    key={k.code}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      triggerKey(k.code, k.label.length === 1 ? k.label : undefined);
                    }}
                    className={`${k.width ?? 'w-7 sm:w-11'} h-10 sm:h-12 rounded-lg border font-mono text-xs sm:text-sm font-semibold flex items-center justify-center transition-transform duration-75 cursor-pointer ${colors} ${
                      pressed ? 'translate-y-[3px] shadow-none' : ''
                    }`}
                  >
                    {k.label}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-ink-muted text-center">
        Hỗ trợ gõ trực tiếp bằng bàn phím máy tính lẫn chạm trực tiếp từng phím trên màn hình.
      </p>
    </div>
  );
}
