import type {ReactNode} from 'react';
import {
  AMBER,
  AMBER_SOFT,
  BLUE,
  BLUE_SOFT,
  CORAL,
  CORAL_SOFT,
  CREAM,
  INK,
  KRAFT,
  KRAFT_DARK,
  SAGE,
  SAGE_SOFT,
  SLATE,
  SparkStar,
  TapHand,
  TEAL,
  VIOLET,
  VIOLET_SOFT,
  renderBackdrop,
} from './bgSystem';

export function renderPlaypagerCover(gameId: string): ReactNode | null {
  switch (gameId) {
    case 'ext-pp-chess':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 901)}
          {/* Chessboard base */}
          <rect x="66" y="34" width="228" height="184" rx="14" fill={KRAFT_DARK} stroke={INK} strokeWidth="3" />
          <rect x="78" y="46" width="204" height="160" rx="6" fill={CREAM} stroke={INK} strokeWidth="2.2" />
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3, 4].map((col) => {
              const dark = (row + col) % 2 === 1;
              return (
                <rect
                  key={`${row}-${col}`}
                  x={80 + col * 40}
                  y={48 + row * 39}
                  width="40"
                  height="39"
                  fill={dark ? '#9c7853' : CREAM}
                />
              );
            }),
          )}
          {/* White King left-center */}
          <g transform="translate(140, 128)">
            <path d="M-16 32 H16 L12 18 H-12 Z" fill={CREAM} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M-12 18 L-16 -10 L0 -22 L16 -10 L12 18 Z" fill={CREAM} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M0 -36 V-22 M-7 -30 H7" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <circle cx="0" cy="-6" r="5" fill={AMBER_SOFT} stroke={INK} strokeWidth="1.8" />
          </g>
          {/* Dark Knight right */}
          <g transform="translate(220, 128)">
            <path d="M-16 32 H16 L12 18 H-12 Z" fill={SLATE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <path
              d="M-11 18 C-12 0, -4 -8, 4 -12 L-10 -14 C-16 -14, -18 -24, -6 -30 L8 -34 L14 -20 C18 -6, 15 10, 12 18 Z"
              fill={SLATE}
              stroke={INK}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="-4" cy="-22" r="2.2" fill={AMBER_SOFT} />
          </g>
          <SparkStar x={180} y={76} size={9} fill={AMBER} />
        </>
      );

    case 'ext-pp-sudoku':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', 902)}
          {/* Notebook Sudoku grid */}
          <rect x="88" y="28" width="184" height="192" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
          {/* Highlighted 3x3 top-left and center cells */}
          <rect x="100" y="40" width="53" height="54" fill={BLUE_SOFT} opacity="0.45" />
          <rect x="153" y="94" width="54" height="54" fill={AMBER_SOFT} opacity="0.65" />
          {/* Fine 9x9 grid lines (drawn as 6x6 clean readable cells representing 3x3 blocks) */}
          {[1, 2, 4, 5].map((n) => (
            <g key={n}>
              <line x1={100 + n * 26.6} y1="40" x2={100 + n * 26.6} y2="202" stroke="#b9c3cc" strokeWidth="1.5" />
              <line x1="100" y1={40 + n * 27} x2="260" y2={40 + n * 27} stroke="#b9c3cc" strokeWidth="1.5" />
            </g>
          ))}
          {/* Thick 3x3 block dividers */}
          <rect x="100" y="40" width="160" height="162" fill="none" stroke={INK} strokeWidth="2.8" />
          <line x1="153.3" y1="40" x2="153.3" y2="202" stroke={INK} strokeWidth="2.6" />
          <line x1="206.6" y1="40" x2="206.6" y2="202" stroke={INK} strokeWidth="2.6" />
          <line x1="100" y1="94" x2="260" y2="94" stroke={INK} strokeWidth="2.6" />
          <line x1="100" y1="148" x2="260" y2="148" stroke={INK} strokeWidth="2.6" />
          {/* Crisp numbers */}
          {[
            {x: 113, y: 61, v: '5', c: INK},
            {x: 140, y: 88, v: '3', c: INK},
            {x: 193, y: 61, v: '7', c: INK},
            {x: 247, y: 88, v: '9', c: INK},
            {x: 167, y: 115, v: '8', c: CORAL},
            {x: 193, y: 142, v: '2', c: BLUE},
            {x: 113, y: 169, v: '4', c: INK},
            {x: 220, y: 194, v: '6', c: INK},
          ].map((d, i) => (
            <text
              key={i}
              x={d.x}
              y={d.y}
              textAnchor="middle"
              fill={d.c}
              fontFamily="JetBrains Mono, monospace"
              fontWeight="800"
              fontSize="18"
            >
              {d.v}
            </text>
          ))}
          <TapHand x={246} y={182} rotate={-15} />
        </>
      );

    case 'ext-pp-solitaire':
      return (
        <>
          {renderBackdrop(gameId, 'zenSand', 903)}
          {/* Green felt table mat */}
          <rect x="44" y="28" width="272" height="194" rx="18" fill={SAGE} stroke={INK} strokeWidth="3" />
          <rect x="54" y="38" width="252" height="174" rx="12" fill="none" stroke={SAGE_SOFT} strokeWidth="2" strokeDasharray="6 4" />
          {/* Top foundation card slots */}
          {[0, 1, 2].map((i) => (
            <rect
              key={i}
              x={74 + i * 44}
              y={50}
              width="34"
              height="48"
              rx="6"
              fill="#4d7a5e"
              stroke={SAGE_SOFT}
              strokeWidth="1.8"
            />
          ))}
          {/* Cascading fanned Solitaire cards */}
          <g transform="translate(116, 134) rotate(-8)">
            <rect x="-28" y="-42" width="56" height="84" rx="8" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <text x="-16" y="-20" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="16">
              A
            </text>
            {/* Spade */}
            <path d="M0 -10 C-14 4, -14 16, 0 12 C14 16, 14 4, 0 -10 Z" fill={INK} />
            <path d="M-4 10 L4 10 L6 20 H-6 Z" fill={INK} />
          </g>
          <g transform="translate(182, 130) rotate(2)">
            <rect x="-28" y="-42" width="56" height="84" rx="8" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <text x="-16" y="-20" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="16">
              Q
            </text>
            {/* Heart */}
            <path
              d="M0 16 C-16 4, -16 -10, -7 -10 C-2 -10, 0 -5, 0 -5 C0 -5, 2 -10, 7 -10 C16 -10, 16 4, 0 16 Z"
              fill={CORAL}
            />
          </g>
          <g transform="translate(248, 138) rotate(12)">
            <rect x="-28" y="-42" width="56" height="84" rx="8" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <text x="-16" y="-20" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="16">
              K
            </text>
            {/* Diamond */}
            <polygon points="0,-10 12,4 0,18 -12,4" fill={CORAL} />
          </g>
          <SparkStar x={274} y={64} size={9} fill={AMBER_SOFT} />
        </>
      );

    case 'ext-pp-cubes':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 904)}
          {/* Puzzle tray shadow */}
          <ellipse cx="180" cy="206" rx="108" ry="16" fill="#d7cfe0" />
          {/* Cluster of colorful isometric cubes */}
          {[
            {x: 180, y: 158, top: BLUE_SOFT, left: BLUE, right: '#3d698f'},
            {x: 144, y: 140, top: CORAL_SOFT, left: CORAL, right: '#b84734'},
            {x: 216, y: 140, top: AMBER_SOFT, left: AMBER, right: '#c48324'},
            {x: 180, y: 122, top: SAGE_SOFT, left: SAGE, right: '#497358'},
            {x: 144, y: 104, top: VIOLET_SOFT, left: VIOLET, right: '#614891'},
            {x: 216, y: 104, top: '#9ee0da', left: TEAL, right: '#298079'},
            {x: 180, y: 74, top: AMBER_SOFT, left: CORAL, right: BLUE},
          ].map((c, i) => (
            <g key={i} transform={`translate(${c.x}, ${c.y})`}>
              <polygon points="0,-20 34,-3 0,14 -34,-3" fill={c.top} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
              <polygon points="-34,-3 0,14 0,48 -34,31" fill={c.left} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
              <polygon points="34,-3 0,14 0,48 34,31" fill={c.right} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            </g>
          ))}
          <SparkStar x={86} y={66} size={9} fill={AMBER} />
          <SparkStar x={282} y={76} size={8} fill={CORAL} />
        </>
      );

    case 'ext-pp-wordpuzzle':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 905)}
          {/* Crossword board panel */}
          <rect x="66" y="34" width="228" height="176" rx="14" fill={KRAFT} stroke={INK} strokeWidth="3" />
          {/* Vertical word: P L A Y */}
          {[
            {r: 0, ch: 'P', c: CREAM},
            {r: 1, ch: 'L', c: CREAM},
            {r: 2, ch: 'A', c: AMBER_SOFT},
            {r: 3, ch: 'Y', c: CREAM},
          ].map((t) => (
            <g key={`v-${t.r}`} transform={`translate(162, ${46 + t.r * 38})`}>
              <rect width="36" height="36" rx="6" fill={t.c} stroke={INK} strokeWidth="2.5" />
              <text x="18" y="25" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="20">
                {t.ch}
              </text>
            </g>
          ))}
          {/* Horizontal word intersecting at A: G A M E */}
          {[
            {c: -1, ch: 'G', bg: BLUE_SOFT},
            {c: 1, ch: 'M', bg: CREAM},
            {c: 2, ch: 'E', bg: CORAL_SOFT},
          ].map((t) => (
            <g key={`h-${t.c}`} transform={`translate(${162 + t.c * 38}, 122)`}>
              <rect width="36" height="36" rx="6" fill={t.bg} stroke={INK} strokeWidth="2.5" />
              <text x="18" y="25" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="20">
                {t.ch}
              </text>
            </g>
          ))}
          {/* Bonus tile top-left */}
          <g transform="translate(86, 46)">
            <rect width="36" height="36" rx="6" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.5" />
            <text x="18" y="25" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="20">
              W
            </text>
          </g>
          <SparkStar x={262} y={70} size={9} fill={AMBER} />
          <TapHand x={244} y={190} rotate={-14} />
        </>
      );

    case 'ext-pp-checkers':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 906)}
          {/* Wooden 4x4 cutaway checkerboard */}
          <rect x="74" y="34" width="212" height="184" rx="14" fill={KRAFT_DARK} stroke={INK} strokeWidth="3" />
          <rect x="86" y="46" width="188" height="160" rx="6" fill={CREAM} stroke={INK} strokeWidth="2.2" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const dark = (r + c) % 2 === 1;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={88 + c * 46}
                  y={48 + r * 39}
                  width="46"
                  height="39"
                  fill={dark ? SLATE : '#ede3cf'}
                />
              );
            }),
          )}
          {/* Jump arc */}
          <path d="M111 146 Q156 84 202 68" fill="none" stroke={AMBER_SOFT} strokeWidth="3.5" strokeDasharray="5 5" strokeLinecap="round" />
          {/* Dark draughts pieces */}
          {[
            {x: 157, y: 106},
            {x: 249, y: 106},
          ].map((p, i) => (
            <g key={`b-${i}`} transform={`translate(${p.x}, ${p.y})`}>
              <ellipse cx="0" cy="4" rx="16" ry="12" fill="#181c22" stroke={INK} strokeWidth="2.2" />
              <ellipse cx="0" cy="0" rx="16" ry="12" fill="#3a4554" stroke={INK} strokeWidth="2.2" />
              <ellipse cx="0" cy="0" rx="10" ry="7" fill="none" stroke="#6d7c8f" strokeWidth="1.6" />
            </g>
          ))}
          {/* Coral King piece + regular piece */}
          <g transform="translate(111, 146)">
            <ellipse cx="0" cy="5" rx="16" ry="12" fill="#a83d2c" stroke={INK} strokeWidth="2.2" />
            <ellipse cx="0" cy="0" rx="16" ry="12" fill={CORAL} stroke={INK} strokeWidth="2.2" />
            <ellipse cx="0" cy="-6" rx="15" ry="11" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.2" />
            <SparkStar x={0} y={-6} size={7} fill={AMBER_SOFT} />
          </g>
          <g transform="translate(203, 184)">
            <ellipse cx="0" cy="4" rx="16" ry="12" fill="#a83d2c" stroke={INK} strokeWidth="2.2" />
            <ellipse cx="0" cy="0" rx="16" ry="12" fill={CORAL} stroke={INK} strokeWidth="2.2" />
          </g>
          <SparkStar x={202} y={66} size={8} fill={AMBER} />
        </>
      );

    case 'ext-pp-reversi':
      return (
        <>
          {renderBackdrop(gameId, 'kitchenTile', 907)}
          {/* Emerald Reversi / Othello board */}
          <rect x="76" y="32" width="208" height="186" rx="14" fill={SAGE} stroke={INK} strokeWidth="3" />
          {[1, 2, 3].map((n) => (
            <g key={n}>
              <line x1={88 + n * 46} y1="42" x2={88 + n * 46} y2="208" stroke={INK} strokeWidth="2" opacity="0.55" />
              <line x1="88" y1={42 + n * 41.5} x2="272" y2={42 + n * 41.5} stroke={INK} strokeWidth="2" opacity="0.55" />
            </g>
          ))}
          <rect x="88" y="42" width="184" height="166" rx="4" fill="none" stroke={INK} strokeWidth="2.4" />
          {/* Reversi discs */}
          {[
            {x: 111, y: 63, f: SLATE},
            {x: 157, y: 63, f: SLATE},
            {x: 157, y: 104, f: CREAM},
            {x: 203, y: 104, f: SLATE},
            {x: 111, y: 145, f: CREAM},
            {x: 157, y: 145, f: SLATE},
            {x: 203, y: 145, f: CREAM},
            {x: 249, y: 145, f: CREAM},
            {x: 203, y: 186, f: CREAM},
          ].map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r="15" fill={d.f} stroke={INK} strokeWidth="2.4" />
          ))}
          {/* Mid-flip disc highlight */}
          <g transform="translate(203, 63)">
            <ellipse cx="0" cy="0" rx="15" ry="9" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <path d="M-14 0 A14 9 0 0 0 14 0 Z" fill={SLATE} stroke={INK} strokeWidth="2" />
          </g>
          {/* Legal placement hint */}
          <circle cx="249" cy="104" r="6" fill={AMBER_SOFT} stroke={INK} strokeWidth="1.8" />
          <SparkStar x={292} y={58} size={8} fill={AMBER} />
        </>
      );

    default:
      return null;
  }
}
