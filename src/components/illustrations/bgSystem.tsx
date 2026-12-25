import type {ReactNode} from 'react';

export const INK = '#1a1917';
export const CREAM = '#faf8f3';
export const CORAL = '#e04626';
export const CORAL_SOFT = '#f28b73';
export const SAGE = '#2d6a54';
export const SAGE_SOFT = '#8cb5a4';
export const AMBER = '#d99b26';
export const AMBER_SOFT = '#f2cf7e';
export const SLATE = '#2c3a4b';
export const BLUE = '#2e6fa8';
export const BLUE_SOFT = '#88b9e6';
export const VIOLET = '#7c55a8';
export const VIOLET_SOFT = '#c7b2e3';
export const TEAL = '#268a84';
export const ROSE = '#de5b7d';
export const KRAFT = '#d2b48c';
export const KRAFT_DARK = '#b59469';

export type BackdropTheme =
  | 'warmPaper'
  | 'skyHorizon'
  | 'nightStars'
  | 'darkNeon'
  | 'zenSand'
  | 'woodTable'
  | 'kitchenTile'
  | 'waterDepth'
  | 'notebook'
  | 'blueprint'
  | 'radialStudio'
  | 'pastelPop'
  | 'arcadeCourt'
  | 'checkerDesk';

export function uniqueHex(seed: number, baseHue: number, hueSpan: number, sat: number, light: number): string {
  const h = Math.round((baseHue + ((seed * 137.508) % hueSpan) + 360) % 360);
  const s = Math.max(8, Math.min(82, Math.round(sat + ((seed * 7) % 9) - 4)));
  const l = Math.max(12, Math.min(95, Math.round(light + ((seed * 5) % 5) - 2)));
  return `hsl(${h}, ${s}%, ${l}%)`;
}

export function makeUniqueBgTone(index: number): string {
  const h = ((index * 137.508) % 360).toFixed(1);
  const s = 18 + (index % 19);
  const l = 89 + (index % 6);
  return `hsl(${h}, ${s}%, ${l}%)`;
}

export function renderBackdrop(id: string, theme: BackdropTheme, seed: number): ReactNode {
  const gradId = `bg-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const shift = (seed * 29) % 44;
  const shift2 = (seed * 17) % 36;
  const cornerFlip = seed % 2 === 0;

  let cTop = '#f4efe6';
  let cBot = '#e6dfd0';
  let strokeCol = '#d2c9b8';

  switch (theme) {
    case 'warmPaper':
      cTop = uniqueHex(seed, 34, 24, 34, 94);
      cBot = uniqueHex(seed + 3, 28, 28, 28, 87);
      strokeCol = uniqueHex(seed + 5, 30, 20, 22, 77);
      break;
    case 'skyHorizon':
      cTop = uniqueHex(seed, 195, 24, 62, 86);
      cBot = uniqueHex(seed + 2, 180, 32, 48, 93);
      strokeCol = uniqueHex(seed + 4, 200, 20, 42, 75);
      break;
    case 'nightStars':
      cTop = uniqueHex(seed, 222, 34, 42, 16);
      cBot = uniqueHex(seed + 2, 244, 36, 38, 24);
      strokeCol = uniqueHex(seed + 7, 46, 30, 74, 72);
      break;
    case 'darkNeon':
      cTop = uniqueHex(seed, 214, 28, 36, 13);
      cBot = uniqueHex(seed + 3, 260, 40, 34, 19);
      strokeCol = uniqueHex(seed + 5, 188, 90, 62, 46);
      break;
    case 'zenSand':
      cTop = uniqueHex(seed, 38, 16, 34, 91);
      cBot = uniqueHex(seed + 1, 32, 18, 30, 84);
      strokeCol = uniqueHex(seed + 4, 32, 14, 24, 72);
      break;
    case 'woodTable':
      cTop = uniqueHex(seed, 28, 14, 42, 82);
      cBot = uniqueHex(seed + 2, 24, 16, 38, 74);
      strokeCol = uniqueHex(seed + 6, 24, 12, 34, 60);
      break;
    case 'kitchenTile':
      cTop = uniqueHex(seed, 48, 22, 28, 94);
      cBot = uniqueHex(seed + 2, 42, 24, 22, 88);
      strokeCol = uniqueHex(seed + 3, 40, 18, 18, 79);
      break;
    case 'waterDepth':
      cTop = uniqueHex(seed, 192, 26, 56, 88);
      cBot = uniqueHex(seed + 2, 204, 24, 52, 79);
      strokeCol = uniqueHex(seed + 4, 196, 20, 46, 67);
      break;
    case 'notebook':
      cTop = uniqueHex(seed, 44, 16, 36, 96);
      cBot = uniqueHex(seed + 2, 40, 16, 26, 91);
      strokeCol = uniqueHex(seed + 5, 205, 25, 42, 80);
      break;
    case 'blueprint':
      cTop = uniqueHex(seed, 208, 20, 46, 90);
      cBot = uniqueHex(seed + 3, 214, 20, 40, 84);
      strokeCol = uniqueHex(seed + 4, 210, 20, 38, 72);
      break;
    case 'radialStudio':
      cTop = uniqueHex(seed, (seed * 43) % 360, 40, 42, 92);
      cBot = uniqueHex(seed + 7, ((seed * 43) + 25) % 360, 35, 34, 85);
      strokeCol = uniqueHex(seed + 9, (seed * 43) % 360, 30, 36, 75);
      break;
    case 'pastelPop':
      cTop = uniqueHex(seed, (seed * 67) % 360, 50, 44, 92);
      cBot = uniqueHex(seed + 5, ((seed * 67) + 32) % 360, 40, 38, 86);
      strokeCol = uniqueHex(seed + 8, (seed * 67) % 360, 45, 48, 72);
      break;
    case 'arcadeCourt':
      cTop = uniqueHex(seed, 148, 45, 28, 89);
      cBot = uniqueHex(seed + 3, 158, 45, 24, 82);
      strokeCol = uniqueHex(seed + 6, 150, 40, 26, 68);
      break;
    case 'checkerDesk':
      cTop = uniqueHex(seed, 26, 60, 26, 93);
      cBot = uniqueHex(seed + 3, 30, 60, 22, 86);
      strokeCol = uniqueHex(seed + 5, 28, 40, 24, 75);
      break;
  }

  return (
    <g>
      <defs>
        <linearGradient id={gradId} x1={cornerFlip ? '0' : '1'} y1="0" x2={cornerFlip ? '1' : '0'} y2="1">
          <stop offset="0%" stopColor={cTop} />
          <stop offset="100%" stopColor={cBot} />
        </linearGradient>
      </defs>
      <rect width="360" height="250" fill={`url(#${gradId})`} />

      {theme === 'warmPaper' && (
        <g opacity="0.55">
          <circle cx={42 + shift} cy={46 + shift2} r={22 + (seed % 14)} fill="none" stroke={strokeCol} strokeWidth="2" strokeDasharray="5 5" />
          <circle cx={314 - shift2} cy={204 - (seed % 28)} r={16 + (seed % 12)} fill="none" stroke={strokeCol} strokeWidth="2" />
          <path d={`M18 ${20 + (seed % 16)} H48 M312 ${226 - (seed % 16)} H342`} stroke={strokeCol} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {theme === 'skyHorizon' && (
        <g>
          <circle cx={292 - shift} cy={44 + (seed % 24)} r="18" fill="#fff7d6" opacity="0.85" />
          <path
            d={`M${34 + shift} 54 Q${52 + shift} 36 ${74 + shift} 48 Q${90 + shift} 36 ${108 + shift} 54 Z`}
            fill="#ffffff"
            opacity="0.72"
          />
          <path
            d={`M${206 - shift2} 70 Q${222 - shift2} 54 ${242 - shift2} 66 Q${258 - shift2} 56 ${272 - shift2} 70 Z`}
            fill="#ffffff"
            opacity="0.6"
          />
          <path d={`M0 ${212 + (seed % 12)} Q110 ${192 - (seed % 10)} 210 ${210} T360 ${202} V250 H0 Z`} fill={strokeCol} opacity="0.35" />
        </g>
      )}

      {theme === 'nightStars' && (
        <g>
          <circle cx={58 + shift} cy={46 + (seed % 18)} r="16" fill="#fae596" opacity="0.2" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const sx = 24 + ((seed * 37 + i * 47) % 316);
            const sy = 18 + ((seed * 23 + i * 31) % 180);
            return (
              <circle
                key={i}
                cx={sx}
                cy={sy}
                r={i % 3 === 0 ? 2.4 : 1.4}
                fill={i % 2 === 0 ? '#fff6d6' : strokeCol}
                opacity={0.55 + (i % 3) * 0.15}
              />
            );
          })}
          <path d="M0 218 Q120 198 240 214 T360 206 V250 H0 Z" fill="#0d1321" opacity="0.4" />
        </g>
      )}

      {theme === 'darkNeon' && (
        <g stroke={strokeCol} strokeWidth="1" opacity="0.28">
          {[40, 90, 140, 190, 240, 290, 340].map((x, i) => (
            <line key={x} x1={x + ((seed % 12) - 6)} y1="0" x2={x + ((seed % 12) - 6)} y2="250" opacity={i % 2 === 0 ? 0.5 : 0.25} />
          ))}
          {[40, 90, 140, 190, 240].map((y) => (
            <line key={y} x1="0" y1={y} x2="360" y2={y} />
          ))}
          <rect x={14 + (seed % 8)} y={14 + (seed % 8)} width={332 - (seed % 8) * 2} height={222 - (seed % 8) * 2} rx="12" fill="none" strokeWidth="1.6" opacity="0.4" />
        </g>
      )}

      {theme === 'zenSand' && (
        <g stroke={strokeCol} strokeWidth="2.2" fill="none" opacity="0.65">
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M0 ${42 + i * 44 + (seed % 12)} Q180 ${22 + i * 44 + ((seed * 3) % 18)} 360 ${44 + i * 44}`} />
          ))}
          <circle cx={68 + shift} cy={196 - shift2} r="32" strokeDasharray="4 4" />
        </g>
      )}

      {theme === 'woodTable' && (
        <g stroke={strokeCol} strokeWidth="1.6" fill="none" opacity="0.45">
          <line x1="0" y1={62 + (seed % 12)} x2="360" y2={62 + (seed % 12)} />
          <line x1="0" y1={134 + (seed % 10)} x2="360" y2={134 + (seed % 10)} />
          <line x1="0" y1={202 + (seed % 8)} x2="360" y2={202 + (seed % 8)} />
          <path d={`M${30 + shift} 36 Q${120 + shift} 28 ${220 + shift} 38`} />
          <path d={`M${80 + shift2} 172 Q${180 + shift2} 164 ${290 + shift2} 176`} />
        </g>
      )}

      {theme === 'kitchenTile' && (
        <g stroke={strokeCol} strokeWidth="1.4" opacity="0.55">
          {[45, 90, 135, 180, 225, 270, 315].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="250" />
          ))}
          {[50, 100, 150, 200].map((y) => (
            <line key={y} x1="0" y1={y} x2="360" y2={y} />
          ))}
          <rect x={45 * ((seed % 6) + 1)} y={50 * (seed % 3)} width="45" height="50" fill={strokeCol} opacity="0.22" />
        </g>
      )}

      {theme === 'waterDepth' && (
        <g fill="none" stroke={strokeCol} strokeWidth="2" opacity="0.48">
          <path d={`M-10 ${60 + shift2} Q90 ${42 + shift2} 180 ${60 + shift2} T370 ${60 + shift2}`} />
          <path d={`M-10 ${186 - shift2} Q90 ${168 - shift2} 180 ${186 - shift2} T370 ${186 - shift2}`} />
          <circle cx={62 + shift} cy={52 + (seed % 18)} r="10" />
          <circle cx={302 - shift2} cy={196 - (seed % 20)} r="14" />
        </g>
      )}

      {theme === 'notebook' && (
        <g opacity="0.65">
          {[40, 70, 100, 130, 160, 190, 220].map((y) => (
            <line key={y} x1="0" y1={y} x2="360" y2={y} stroke={strokeCol} strokeWidth="1.2" />
          ))}
          <line x1={48 + (seed % 14)} y1="0" x2={48 + (seed % 14)} y2="250" stroke="#e48e82" strokeWidth="1.8" />
        </g>
      )}

      {theme === 'blueprint' && (
        <g stroke={strokeCol} strokeWidth="1.1" opacity="0.48">
          {[36, 72, 108, 144, 180, 216, 252, 288, 324].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="250" />
          ))}
          {[36, 72, 108, 144, 180, 216].map((y) => (
            <line key={y} x1="0" y1={y} x2="360" y2={y} />
          ))}
          <rect x="16" y="16" width="328" height="218" fill="none" strokeDasharray="8 6" strokeWidth="1.6" />
        </g>
      )}

      {theme === 'radialStudio' && (
        <g opacity="0.45">
          <circle cx="180" cy="125" r={108 + (seed % 22)} fill="none" stroke={strokeCol} strokeWidth="2" strokeDasharray="10 8" />
          <circle cx="180" cy="125" r={74 + (seed % 14)} fill="none" stroke={strokeCol} strokeWidth="1.5" />
          <path d={`M180 125 L${40 + shift} 0 M180 125 L${320 - shift2} 250`} stroke={strokeCol} strokeWidth="1.5" />
        </g>
      )}

      {theme === 'pastelPop' && (
        <g opacity="0.52">
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const px = 28 + ((seed * 53 + i * 59) % 304);
            const py = 26 + ((seed * 31 + i * 41) % 196);
            return i % 2 === 0 ? (
              <circle key={i} cx={px} cy={py} r={6 + (i % 3) * 3} fill="none" stroke={strokeCol} strokeWidth="2" />
            ) : (
              <rect
                key={i}
                x={px}
                y={py}
                width="12"
                height="12"
                rx="3"
                transform={`rotate(${(seed * 19 + i * 27) % 60} ${px + 6} ${py + 6})`}
                fill="none"
                stroke={strokeCol}
                strokeWidth="2"
              />
            );
          })}
        </g>
      )}

      {theme === 'arcadeCourt' && (
        <g stroke={strokeCol} strokeWidth="2" fill="none" opacity="0.52">
          <rect x="18" y="18" width="324" height="214" rx="14" />
          <line x1="180" y1="18" x2="180" y2="232" strokeDasharray="6 6" />
          <circle cx="180" cy="125" r={36 + (seed % 12)} />
        </g>
      )}

      {theme === 'checkerDesk' && (
        <g fill={strokeCol} opacity="0.28">
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={18 + i * 22} y={18 + (i % 2) * 22} width="20" height="20" rx="4" />
          ))}
          {[0, 1, 2, 3].map((i) => (
            <rect key={`b-${i}`} x={266 + i * 22} y={188 + (i % 2) * 22} width="20" height="20" rx="4" />
          ))}
        </g>
      )}
    </g>
  );
}

export function SparkStar({x, y, size = 8, fill = AMBER}: {x: number; y: number; size?: number; fill?: string}) {
  const s = size;
  const i = s * 0.3;
  return (
    <path
      d={`M${x} ${y - s} L${x + i} ${y - i} L${x + s} ${y} L${x + i} ${y + i} L${x} ${y + s} L${x - i} ${y + i} L${x - s} ${y} L${x - i} ${y - i} Z`}
      fill={fill}
    />
  );
}

export function TapHand({x, y, rotate = -14}: {x: number; y: number; rotate?: number}) {
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate})`}>
      <ellipse cx="0" cy="-2" rx="14" ry="14" fill={CORAL} opacity="0.22" />
      <path
        d="M-6 20 L-6 -4 C-6 -8 -1 -8 -1 -4 V6 C-1 3 4 3 4 6 V8 C4 5 9 5 9 8 V11 C9 8 14 8 14 11 V22 C14 28 8 32 1 32 C-4 32 -8 27 -12 20 L-16 14 C-18 11 -14 7 -11 10 L-6 15 Z"
        fill={CREAM}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </g>
  );
}
