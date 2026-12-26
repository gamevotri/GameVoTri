import {useMemo} from 'react';
import type {HolidayTheme} from '../utils/uiSettings';

interface FestiveEffectsOverlayProps {
  holidayTheme: HolidayTheme;
  reduceMotion: boolean;
}

interface ParticleSpec {
  id: number;
  leftPct: number;
  sizePx: number;
  delaySec: number;
  durationSec: number;
  driftPx: number;
  opacity: number;
  rotateDeg: number;
  color: string;
  alt: boolean;
}

interface BurstSpec {
  id: number;
  leftPct: number;
  topPct: number;
  sizePx: number;
  delaySec: number;
  durationSec: number;
  color: string;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

const RIBBON_CLASS: Record<Exclude<HolidayTheme, 'none'>, string> = {
  christmas: 'festive-ribbon-christmas',
  new_year: 'festive-ribbon-new-year',
  valentine: 'festive-ribbon-valentine',
  vietnam: 'festive-ribbon-vietnam',
  mid_autumn: 'festive-ribbon-mid-autumn',
  halloween: 'festive-ribbon-halloween',
  teachers_day: 'festive-ribbon-teachers-day',
};

const PARTICLE_COLORS: Record<Exclude<HolidayTheme, 'none'>, string[]> = {
  christmas: ['#93b5c6', '#c9dfe8'],
  new_year: ['#f4b400', '#e85d75', '#d62828', '#ffd166'],
  valentine: ['#e64980', '#ff8fab', '#f06595', '#fcc2d7'],
  vietnam: ['#eab308', '#c81e1e', '#f5c542'],
  mid_autumn: ['#f5a623', '#ffd166', '#e07a5f'],
  halloween: ['#e85d04', '#7b2cbf', '#f48c06'],
  teachers_day: ['#d49a2a', '#2d6a54', '#f3c969'],
};

/**
 * Pure compositor-only festive ambient overlay (zero JS animation loops, zero emoji clutter).
 * Combines cleanly with whichever UI style or color theme the user has selected.
 */
export function FestiveEffectsOverlay({
  holidayTheme,
  reduceMotion,
}: FestiveEffectsOverlayProps) {
  const particles = useMemo<ParticleSpec[]>(() => {
    if (holidayTheme === 'none') return [];
    const palette = PARTICLE_COLORS[holidayTheme];
    const count = holidayTheme === 'christmas' ? 26 : holidayTheme === 'new_year' || holidayTheme === 'mid_autumn' ? 20 : 16;
    return Array.from({length: count}, (_, i) => {
      const r1 = seededRand(i + 11);
      const r2 = seededRand(i + 47);
      const r3 = seededRand(i + 89);
      const r4 = seededRand(i + 131);
      const r5 = seededRand(i + 179);
      return {
        id: i,
        leftPct: r1 * 100,
        sizePx: holidayTheme === 'christmas'
          ? (i % 4 === 0 ? 9 + r2 * 6 : 3.5 + r2 * 4.5)
          : 6 + r2 * 6,
        delaySec: -(r3 * 16),
        durationSec: 9 + r4 * 10,
        driftPx: (r5 - 0.5) * 54,
        opacity: 0.35 + r2 * 0.42,
        rotateDeg: Math.round(r4 * 360),
        color: palette[i % palette.length],
        alt: i % 4 === 0,
      };
    });
  }, [holidayTheme]);

  // Keep bursts near viewport margins so hero headlines stay completely unobstructed.
  const fireworkBursts = useMemo<BurstSpec[]>(() => {
    if (holidayTheme === 'new_year') {
      return [
        {id: 1, leftPct: 1.5, topPct: 18, sizePx: 58, delaySec: 0, durationSec: 4.8, color: '#d99316'},
        {id: 2, leftPct: 93, topPct: 19, sizePx: 68, delaySec: 1.8, durationSec: 5.2, color: '#c4281e'},
        {id: 3, leftPct: 91, topPct: 68, sizePx: 56, delaySec: 3.1, durationSec: 5.6, color: '#eab308'},
        {id: 4, leftPct: 2.2, topPct: 74, sizePx: 56, delaySec: 2.3, durationSec: 4.9, color: '#c4281e'},
      ];
    }
    if (holidayTheme === 'vietnam') {
      return [
        {id: 1, leftPct: 1.5, topPct: 19, sizePx: 54, delaySec: 0.2, durationSec: 5.8, color: '#eab308'},
        {id: 2, leftPct: 93, topPct: 20, sizePx: 58, delaySec: 2.7, durationSec: 5.8, color: '#c81e1e'},
      ];
    }
    return [];
  }, [holidayTheme]);

  if (holidayTheme === 'none') return null;

  const ribbonClass = RIBBON_CLASS[holidayTheme];

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-40 overflow-hidden"
    >
      {/* Top seasonal accent ribbon */}
      <div className={`fixed top-0 inset-x-0 h-[3px] ${ribbonClass}`} />

      {/* Tasteful corner SVG ornaments */}
      {holidayTheme === 'christmas' && (
        <>
          <svg width="160" height="92" viewBox="0 0 160 92" fill="none" className="hidden md:block fixed top-[3px] left-0 opacity-85">
            <path d="M0 0 H155 C112 18 68 38 0 88 Z" fill="#1d5a3d" fillOpacity="0.14" />
            <path d="M0 10 Q48 20 112 4" stroke="#1d5a3d" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.55" />
            <circle cx="32" cy="18" r="4" fill="#be2327" />
            <circle cx="42" cy="21" r="3.2" fill="#be2327" />
            <circle cx="38" cy="12" r="3" fill="#d9383c" />
            <circle cx="88" cy="12" r="3.5" fill="#b5892a" />
          </svg>
          <svg width="160" height="92" viewBox="0 0 160 92" fill="none" className="hidden md:block fixed top-[3px] right-0 opacity-85 -scale-x-100">
            <path d="M0 0 H155 C112 18 68 38 0 88 Z" fill="#1d5a3d" fillOpacity="0.14" />
            <path d="M0 10 Q48 20 112 4" stroke="#1d5a3d" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.55" />
            <circle cx="32" cy="18" r="4" fill="#be2327" />
            <circle cx="42" cy="21" r="3.2" fill="#be2327" />
            <circle cx="38" cy="12" r="3" fill="#d9383c" />
            <circle cx="88" cy="12" r="3.5" fill="#b5892a" />
          </svg>
        </>
      )}

      {holidayTheme === 'new_year' && (
        <>
          <svg width="128" height="128" viewBox="0 0 128 128" fill="none" className="hidden md:block fixed top-[3px] left-0 opacity-65">
            <path d="M0 0 H112 L102 10 H10 V102 L0 112 Z" fill="var(--holiday-secondary, #eab308)" fillOpacity="0.18" />
            <path d="M16 16 H72 V28 H28 V72 H16 Z" stroke="var(--holiday-secondary, #eab308)" strokeWidth="1.6" />
            <circle cx="48" cy="48" r="4.5" stroke="var(--holiday-accent, #c4281e)" strokeWidth="1.6" />
          </svg>
          <svg width="128" height="128" viewBox="0 0 128 128" fill="none" className="hidden md:block fixed top-[3px] right-0 opacity-65 -scale-x-100">
            <path d="M0 0 H112 L102 10 H10 V102 L0 112 Z" fill="var(--holiday-secondary, #eab308)" fillOpacity="0.18" />
            <path d="M16 16 H72 V28 H28 V72 H16 Z" stroke="var(--holiday-secondary, #eab308)" strokeWidth="1.6" />
            <circle cx="48" cy="48" r="4.5" stroke="var(--holiday-accent, #c4281e)" strokeWidth="1.6" />
          </svg>
        </>
      )}

      {holidayTheme === 'vietnam' && (
        <>
          <svg width="140" height="72" viewBox="0 0 140 72" fill="none" className="hidden md:block fixed top-[3px] left-0 opacity-65">
            <path d="M0 0 H134 C96 14 54 30 0 64 Z" fill="#b91c1c" fillOpacity="0.13" />
            <polygon points="34,12 37,21 46,21 39,26 41,35 34,29 27,35 29,26 22,21 31,21" fill="#eab308" fillOpacity="0.85" />
          </svg>
          <svg width="120" height="72" viewBox="0 0 120 72" fill="none" className="hidden md:block fixed top-[3px] right-0 opacity-55 -scale-x-100">
            <path d="M0 0 H114 C82 14 48 28 0 60 Z" fill="#b91c1c" fillOpacity="0.12" />
            <circle cx="30" cy="18" r="4" stroke="#eab308" strokeWidth="1.5" />
          </svg>
        </>
      )}

      {holidayTheme === 'mid_autumn' && (
        <svg width="120" height="120" viewBox="0 0 120 120" fill="none" className="hidden md:block fixed top-16 right-6 opacity-55">
          <circle cx="64" cy="48" r="24" fill="#f5a623" fillOpacity="0.28" stroke="#f5a623" strokeWidth="1.8" />
          <path d="M22 64 C32 52 50 52 58 62 C64 56 76 58 80 68 H22 Z" fill="currentColor" fillOpacity="0.09" />
        </svg>
      )}

      {holidayTheme === 'halloween' && (
        <>
          <svg width="110" height="110" viewBox="0 0 110 110" fill="none" className="hidden md:block fixed top-[3px] right-0 opacity-45">
            <path d="M110 0 L62 110 M110 0 L28 74 M110 0 L0 36" stroke="#7b2cbf" strokeWidth="1.1" />
            <path d="M88 0 A22 22 0 0 0 110 22 M64 0 A46 46 0 0 0 110 46 M38 0 A72 72 0 0 0 110 72" stroke="#e85d04" strokeWidth="1" strokeOpacity="0.65" />
          </svg>
          <svg width="110" height="110" viewBox="0 0 110 110" fill="none" className="hidden md:block fixed top-[3px] left-0 opacity-45 -scale-x-100">
            <path d="M110 0 L62 110 M110 0 L28 74 M110 0 L0 36" stroke="#7b2cbf" strokeWidth="1.1" />
            <path d="M88 0 A22 22 0 0 0 110 22 M64 0 A46 46 0 0 0 110 46 M38 0 A72 72 0 0 0 110 72" stroke="#e85d04" strokeWidth="1" strokeOpacity="0.65" />
          </svg>
        </>
      )}

      {/* Ambient compositor particles */}
      {!reduceMotion &&
        particles.map((p) => {
          const isSnow = holidayTheme === 'christmas';
          const isPetal = holidayTheme === 'new_year' || holidayTheme === 'valentine' || holidayTheme === 'teachers_day';
          const isStar = holidayTheme === 'vietnam';
          const isLantern = holidayTheme === 'mid_autumn' || holidayTheme === 'halloween';
          return (
            <span
              key={p.id}
              className={isSnow ? 'festive-snow-item' : 'festive-confetti-item'}
              style={{
                left: `${p.leftPct}%`,
                width: `${isPetal ? p.sizePx * 1.15 : p.sizePx}px`,
                height: `${isPetal ? p.sizePx * 0.72 : p.sizePx}px`,
                opacity: p.opacity,
                animationDelay: `${p.delaySec}s`,
                animationDuration: `${p.durationSec}s`,
                ['--festive-drift' as string]: `${p.driftPx}px`,
                ['--confetti-rot' as string]: `${p.rotateDeg}deg`,
              }}
            >
              {isSnow && p.alt ? (
                <svg viewBox="0 0 24 24" className="w-full h-full" fill="none" stroke="var(--holiday-snow-color, #93b5c6)" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
                </svg>
              ) : isStar && p.alt ? (
                <svg viewBox="0 0 24 24" className="w-full h-full" fill={p.color}>
                  <polygon points="12,2 15,9 22,9 16.5,13.5 18.5,21 12,16.8 5.5,21 7.5,13.5 2,9 9,9" />
                </svg>
              ) : isPetal ? (
                <span
                  className="block w-full h-full"
                  style={{
                    backgroundColor: p.color,
                    borderRadius: '70% 10% 70% 10%',
                  }}
                />
              ) : (
                <span
                  className="block w-full h-full"
                  style={{
                    backgroundColor: isSnow ? 'var(--holiday-snow-color, #93b5c6)' : p.color,
                    borderRadius: isSnow || isLantern ? '999px' : '1px',
                    boxShadow: isSnow
                      ? '0 0 6px var(--holiday-snow-glow, rgba(147, 181, 198, 0.35))'
                      : isLantern
                        ? `0 0 8px ${p.color}`
                        : undefined,
                  }}
                />
              )}
            </span>
          );
        })}

      {/* Subtle geometric firework bursts kept at viewport margins */}
      {!reduceMotion &&
        fireworkBursts.map((b) => (
          <svg
            key={b.id}
            viewBox="0 0 100 100"
            className="festive-firework-burst"
            style={{
              left: `${b.leftPct}%`,
              top: `${b.topPct}%`,
              width: `${b.sizePx}px`,
              height: `${b.sizePx}px`,
              animationDelay: `${b.delaySec}s`,
              animationDuration: `${b.durationSec}s`,
            }}
          >
            {Array.from({length: 12}, (_, k) => {
              const angle = (k * Math.PI * 2) / 12;
              const x1 = 50 + Math.cos(angle) * 14;
              const y1 = 50 + Math.sin(angle) * 14;
              const x2 = 50 + Math.cos(angle) * (k % 2 === 0 ? 44 : 30);
              const y2 = 50 + Math.sin(angle) * (k % 2 === 0 ? 44 : 30);
              return (
                <line
                  key={k}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={b.color}
                  strokeWidth={k % 2 === 0 ? '2.8' : '2'}
                  strokeLinecap="round"
                />
              );
            })}
            <circle cx="50" cy="50" r="3.5" fill={b.color} />
          </svg>
        ))}
    </div>
  );
}
