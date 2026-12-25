import type {FC} from 'react';
import type {Mini100Meta} from '../data/mini100';

const INK = '#1a1917';
const PALETTE = ['#e04626', '#2d6a54', '#d99b26', '#2c3a4b', '#7b61a8', '#4f8cb5'];

function pick(seed: number, offset = 0): string {
  return PALETTE[(seed * 7 + offset * 3) % PALETTE.length];
}

export const MiniGameCover: FC<{
  meta: Pick<Mini100Meta, 'num' | 'motif' | 'bgTone'>;
  className?: string;
}> = ({
  meta,
  className = '',
}) => {
  const n = meta.num;
  const c1 = pick(n, 0);
  const c2 = pick(n, 1);
  const c3 = pick(n, 2);

  const renderMotif = () => {
    switch (meta.motif) {
      case 'grid':
        return (
          <g transform="translate(106, 52)">
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => {
                const odd = r === (n % 3) && c === ((n * 2) % 3);
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={c * 52}
                    y={r * 52}
                    width="44"
                    height="44"
                    rx="10"
                    fill={odd ? c1 : c2}
                    opacity={odd ? 1 : 0.65}
                    stroke={INK}
                    strokeWidth="2.6"
                  />
                );
              }),
            )}
          </g>
        );

      case 'target':
        return (
          <g transform="translate(180, 125)">
            <circle r="68" fill="#faf8f3" stroke={INK} strokeWidth="3.2" />
            <circle r="46" fill={c1} stroke={INK} strokeWidth="2.8" />
            <circle r="24" fill="#faf8f3" stroke={INK} strokeWidth="2.5" />
            <circle r="10" fill={c2} />
          </g>
        );

      case 'rings':
        return (
          <g transform="translate(180, 125)">
            <circle r="72" fill="none" stroke={c1} strokeWidth="8" opacity="0.45" />
            <circle r="50" fill="none" stroke={c2} strokeWidth="8" opacity="0.72" />
            <circle r="28" fill={c3} stroke={INK} strokeWidth="3" />
          </g>
        );

      case 'bars':
        return (
          <g transform="translate(76, 62)">
            {[0, 1, 2, 3].map((i) => (
              <rect
                key={i}
                x={((n + i * 2) % 3) * 20}
                y={i * 34}
                width={110 + ((n + i) % 3) * 28}
                height="22"
                rx="11"
                fill={pick(n, i)}
                stroke={INK}
                strokeWidth="2.6"
              />
            ))}
          </g>
        );

      case 'clock':
        return (
          <g transform="translate(180, 125)">
            <circle r="64" fill="#faf8f3" stroke={INK} strokeWidth="3.5" />
            <path d="M0 -64 A64 64 0 0 1 55 -32 L0 0 Z" fill={c1} opacity="0.4" />
            <line x1="0" y1="0" x2="0" y2="-44" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <line x1="0" y1="0" x2="32" y2="18" stroke={c2} strokeWidth="4" strokeLinecap="round" />
            <circle r="7" fill={INK} />
          </g>
        );

      case 'blocks':
        return (
          <g transform="translate(96, 54)">
            <rect x="0" y="96" width="44" height="44" rx="8" fill={c1} stroke={INK} strokeWidth="2.8" />
            <rect x="48" y="96" width="44" height="44" rx="8" fill={c2} stroke={INK} strokeWidth="2.8" />
            <rect x="48" y="48" width="44" height="44" rx="8" fill={c2} stroke={INK} strokeWidth="2.8" />
            <rect x="114" y="16" width="44" height="44" rx="8" fill={c3} stroke={INK} strokeWidth="2.8" transform="rotate(14 136 38)" />
          </g>
        );

      case 'dots':
        return (
          <g>
            {[
              [104, 84, 18, c1],
              [172, 68, 12, c2],
              [248, 92, 22, c3],
              [136, 158, 24, c2],
              [224, 162, 16, c1],
              [188, 120, 14, '#faf8f3'],
            ].map(([cx, cy, r, fill], i) => (
              <circle
                key={i}
                cx={cx as number}
                cy={cy as number}
                r={r as number}
                fill={fill as string}
                stroke={INK}
                strokeWidth="2.6"
              />
            ))}
          </g>
        );

      case 'maze':
        return (
          <g transform="translate(96, 44)">
            <rect width="168" height="162" rx="14" fill="#faf8f3" stroke={INK} strokeWidth="3.2" />
            <path d="M0 54 H108 M168 108 H60 M54 0 V54 M114 108 V162" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <circle cx="28" cy="28" r="10" fill={c1} />
            <rect x="128" y="122" width="22" height="22" rx="5" fill="#2d6a54" />
          </g>
        );

      case 'pipe':
        return (
          <g transform="translate(64, 58)">
            <path d="M0 44 H96 V100 H232" stroke={c1} strokeWidth="28" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M0 44 H96 V100 H232" stroke={INK} strokeWidth="3" strokeDasharray="16 14" strokeLinecap="round" fill="none" opacity="0.45" />
            <circle cx="220" cy="100" r="16" fill={c2} stroke={INK} strokeWidth="3" />
          </g>
        );

      case 'math':
        return (
          <g transform="translate(76, 60)">
            <rect width="208" height="130" rx="16" fill="#faf8f3" stroke={INK} strokeWidth="3.2" />
            <text x="104" y="80" textAnchor="middle" fill={c1} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="42">
              {n % 2 === 0 ? '1·2·3' : '4+7='}
            </text>
          </g>
        );

      case 'shadow':
        return (
          <g transform="translate(180, 128)">
            <circle r="54" fill={c1} opacity="0.22" />
            <path d="M-38 28 C-38 -20, -14 -42, 0 -42 C14 -42, 38 -20, 38 28 Z" fill={INK} />
            <circle cx="-18" cy="-34" r="14" fill={INK} />
            <circle cx="18" cy="-34" r="14" fill={INK} />
          </g>
        );

      case 'pong':
        return (
          <g transform="translate(56, 48)">
            <rect width="248" height="154" rx="14" fill="#faf8f3" stroke={INK} strokeWidth="3" />
            <line x1="124" y1="12" x2="124" y2="142" stroke="#c8c2b6" strokeWidth="3" strokeDasharray="6 6" />
            <rect x="18" y="48" width="12" height="58" rx="6" fill={c1} stroke={INK} strokeWidth="2" />
            <rect x="218" y="64" width="12" height="58" rx="6" fill={c2} stroke={INK} strokeWidth="2" />
            <circle cx="148" cy="68" r="12" fill={c3} stroke={INK} strokeWidth="2.5" />
          </g>
        );

      case 'bird':
        return (
          <g transform="translate(64, 52)">
            <rect x="150" y="0" width="38" height="62" rx="6" fill="#2d6a54" stroke={INK} strokeWidth="2.8" />
            <rect x="150" y="106" width="38" height="54" rx="6" fill="#2d6a54" stroke={INK} strokeWidth="2.8" />
            <circle cx="72" cy="84" r="22" fill={c1} stroke={INK} strokeWidth="3" />
            <circle cx="80" cy="79" r="4" fill="#fff" />
          </g>
        );

      case 'bricks':
        return (
          <g transform="translate(68, 46)">
            {[0, 1].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <rect
                  key={`${r}-${c}`}
                  x={c * 58}
                  y={r * 30}
                  width="50"
                  height="22"
                  rx="5"
                  fill={pick(n, r + c)}
                  stroke={INK}
                  strokeWidth="2.2"
                />
              )),
            )}
            <circle cx="136" cy="112" r="11" fill={c1} stroke={INK} strokeWidth="2.6" />
            <rect x="76" y="146" width="84" height="14" rx="7" fill={INK} />
          </g>
        );

      case 'snake':
        return (
          <g>
            <path d="M88 168 H192 V108 H128 V70 H212" stroke={INK} strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M88 168 H192 V108 H128 V70 H212" stroke={c2} strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="256" cy="70" r="14" fill="#e04626" stroke={INK} strokeWidth="2.6" />
          </g>
        );

      case 'golf':
        return (
          <g transform="translate(76, 48)">
            <ellipse cx="104" cy="126" rx="100" ry="34" fill="#9cc4a5" stroke={INK} strokeWidth="2.8" />
            <line x1="154" y1="24" x2="154" y2="122" stroke={INK} strokeWidth="4" />
            <polygon points="154,24 198,40 154,58" fill="#e04626" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="62" cy="126" r="11" fill="#fff" stroke={INK} strokeWidth="2.5" />
          </g>
        );

      case 'hoop':
        return (
          <g transform="translate(106, 44)">
            <rect x="26" y="0" width="96" height="68" rx="8" fill="#faf8f3" stroke={INK} strokeWidth="3" />
            <rect x="44" y="64" width="60" height="12" rx="6" fill="#e04626" stroke={INK} strokeWidth="2.5" />
            <path d="M50 76 L58 112 H90 L98 76" stroke={INK} strokeWidth="2.5" fill="none" strokeDasharray="5 4" />
            <circle cx="74" cy="138" r="24" fill="#e88238" stroke={INK} strokeWidth="3" />
          </g>
        );

      case 'car':
        return (
          <g transform="translate(104, 48)">
            <rect x="0" y="0" width="152" height="154" rx="12" fill="#2c3a4b" />
            <line x1="76" y1="12" x2="76" y2="142" stroke="#faf8f3" strokeWidth="4" strokeDasharray="16 14" />
            <rect x="26" y="80" width="38" height="58" rx="8" fill={c1} stroke={INK} strokeWidth="2.6" />
            <rect x="92" y="24" width="38" height="58" rx="8" fill={c2} stroke={INK} strokeWidth="2.6" />
          </g>
        );

      case 'rocket':
        return (
          <g transform="translate(180, 130) rotate(-18)">
            <polygon points="0,-60 28,28 -28,28" fill={c1} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <circle cx="0" cy="-12" r="10" fill="#faf8f3" stroke={INK} strokeWidth="2.5" />
            <polygon points="-14,32 0,58 14,32" fill="#f2cf7e" stroke={INK} strokeWidth="2.2" />
          </g>
        );

      case 'stairs':
        return (
          <g transform="translate(64, 56)">
            {[0, 1, 2, 3].map((i) => (
              <rect
                key={i}
                x={i * 52}
                y={120 - i * 32}
                width="64"
                height="24"
                rx="6"
                fill={pick(n, i)}
                stroke={INK}
                strokeWidth="2.6"
              />
            ))}
            <circle cx="132" cy="40" r="14" fill="#e04626" stroke={INK} strokeWidth="2.6" />
          </g>
        );

      case 'waves':
        return (
          <g fill="none" strokeLinecap="round">
            <path d="M40 94 Q110 56 180 94 T320 94" stroke={c1} strokeWidth="8" />
            <path d="M40 132 Q110 94 180 132 T320 132" stroke={c2} strokeWidth="8" />
            <path d="M40 170 Q110 132 180 170 T320 170" stroke={c3} strokeWidth="8" />
          </g>
        );

      case 'firework':
        return (
          <g transform="translate(180, 122)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => (
              <line
                key={deg}
                x1="0"
                y1="0"
                x2={Math.cos((deg * Math.PI) / 180) * (54 + (i % 2) * 18)}
                y2={Math.sin((deg * Math.PI) / 180) * (54 + (i % 2) * 18)}
                stroke={pick(n, i)}
                strokeWidth="6"
                strokeLinecap="round"
              />
            ))}
            <circle r="10" fill="#faf8f3" stroke={INK} strokeWidth="2.8" />
          </g>
        );

      case 'domino':
        return (
          <g transform="translate(68, 72)">
            {[0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                x={i * 42}
                y="12"
                width="26"
                height="98"
                rx="6"
                fill={pick(n, i)}
                stroke={INK}
                strokeWidth="2.6"
                transform={`rotate(${i === 0 ? 22 : i === 1 ? 10 : 0} ${i * 42 + 13} 110)`}
              />
            ))}
          </g>
        );

      case 'kaleido':
        return (
          <g transform="translate(180, 125)">
            {[0, 60, 120, 180, 240, 300].map((deg, i) => (
              <ellipse
                key={deg}
                rx="18"
                ry="54"
                fill={pick(n, i)}
                opacity="0.72"
                stroke={INK}
                strokeWidth="2"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle r="12" fill="#faf8f3" stroke={INK} strokeWidth="2.6" />
          </g>
        );

      case 'neon':
        return (
          <g>
            <rect x="52" y="42" width="256" height="166" rx="16" fill="#1a2230" stroke={INK} strokeWidth="3" />
            <path d="M86 154 C126 62, 224 188, 272 86" stroke="#ff7ab6" strokeWidth="9" strokeLinecap="round" fill="none" />
            <path d="M86 154 C126 62, 224 188, 272 86" stroke="#78e8ff" strokeWidth="3" strokeLinecap="round" fill="none" />
          </g>
        );

      case 'coin':
        return (
          <g transform="translate(180, 125)">
            <circle r="64" fill="#f2c14e" stroke={INK} strokeWidth="3.5" />
            <circle r="46" fill="#e5ab2c" stroke={INK} strokeWidth="2" />
            <text y="12" textAnchor="middle" fill="#faf8f3" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="32">
              XU
            </text>
          </g>
        );

      case 'dice':
        return (
          <g transform="translate(114, 58)">
            <rect width="132" height="132" rx="22" fill="#faf8f3" stroke={INK} strokeWidth="3.5" />
            {[
              [38, 38],
              [94, 38],
              [66, 66],
              [38, 94],
              [94, 94],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="11" fill={c1} />
            ))}
          </g>
        );

      case 'wheel':
        return (
          <g transform="translate(180, 128)">
            <circle r="68" fill="#faf8f3" stroke={INK} strokeWidth="3.2" />
            {[0, 90, 180, 270].map((deg, i) => (
              <path
                key={deg}
                d="M0 0 L0 -64 A64 64 0 0 1 64 0 Z"
                fill={pick(n, i)}
                stroke={INK}
                strokeWidth="2.2"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle r="12" fill="#faf8f3" stroke={INK} strokeWidth="3" />
          </g>
        );

      case 'cards':
        return (
          <g>
            <rect x="78" y="64" width="76" height="114" rx="12" fill={c1} stroke={INK} strokeWidth="3" transform="rotate(-12 116 121)" />
            <rect x="142" y="56" width="76" height="114" rx="12" fill="#faf8f3" stroke={INK} strokeWidth="3" />
            <rect x="206" y="64" width="76" height="114" rx="12" fill={c2} stroke={INK} strokeWidth="3" transform="rotate(12 244 121)" />
          </g>
        );

      case 'face':
        return (
          <g transform="translate(180, 125)">
            <circle r="64" fill="#f7cf79" stroke={INK} strokeWidth="3.4" />
            <circle cx="-22" cy="-12" r="7" fill={INK} />
            <circle cx="22" cy="-12" r="7" fill={INK} />
            <path d="M-24 20 Q0 42 24 20" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
          </g>
        );

      case 'palette':
        return (
          <g transform="translate(60, 68)">
            {[0, 1, 2, 3].map((i) => (
              <rect
                key={i}
                x={i * 60}
                y="0"
                width="54"
                height="114"
                rx="12"
                fill={pick(n, i)}
                stroke={INK}
                strokeWidth="2.6"
              />
            ))}
          </g>
        );

      case 'sound':
        return (
          <g transform="translate(180, 125)">
            <circle r="48" fill={c1} stroke={INK} strokeWidth="3.2" />
            <path d="M62 -24 Q82 0 62 24 M-62 -24 Q-82 0 -62 24" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
          </g>
        );

      case 'arrows':
        return (
          <g transform="translate(180, 125)">
            <path d="M-56 0 H46 M18 -34 L54 0 L18 34" stroke={c1} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
        );

      case 'pattern':
        return (
          <g transform="translate(64, 48)">
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <circle
                  key={`${r}-${c}`}
                  cx={32 + c * 56}
                  cy={32 + r * 48}
                  r={(r + c) % 2 === 0 ? 16 : 9}
                  fill={pick(n, r + c)}
                  stroke={INK}
                  strokeWidth="2.2"
                />
              )),
            )}
          </g>
        );

      case 'button':
        return (
          <g transform="translate(180, 134)">
            <ellipse rx="74" ry="26" fill="#2c3a4b" stroke={INK} strokeWidth="3" />
            <path d="M-56 0 V-26 A56 20 0 0 1 56 -26 V0 A56 20 0 0 1 -56 0 Z" fill={c1} stroke={INK} strokeWidth="3" />
            <ellipse cy="-26" rx="56" ry="20" fill={c1} stroke={INK} strokeWidth="3" />
          </g>
        );

      case 'circles':
      case 'poly':
      default:
        return (
          <g transform="translate(180, 125)">
            <polygon points="0,-64 56,-20 34,54 -34,54 -56,-20" fill={c1} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <circle r="24" fill="#faf8f3" stroke={INK} strokeWidth="2.8" />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 360 250" fill="none" className={className} aria-hidden="true">
      <rect width="360" height="250" fill={meta.bgTone} />
      {renderMotif()}
    </svg>
  );
};
