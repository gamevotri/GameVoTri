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
  VIOLET_SOFT,
  renderBackdrop,
} from './bgSystem';

export function renderClassroomCover(gameId: string): ReactNode | null {
  switch (gameId) {
    // =========================================================================
    // 1. Thiết lập bài học & ôn tập (Nội bộ · Giáo dục)
    // =========================================================================
    case 'cls-random-drawer':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', 1130)}
          <rect x="64" y="36" width="232" height="176" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
          <rect x="84" y="56" width="192" height="84" rx="12" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
          <text x="180" y="114" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="42">
            27
          </text>
          {[
            {x: 84, w: 56, c: AMBER_SOFT},
            {x: 152, w: 56, c: SAGE_SOFT},
            {x: 220, w: 56, c: CORAL_SOFT},
          ].map((b, i) => (
            <rect key={i} x={b.x} y="156" width={b.w} height="34" rx="8" fill={b.c} stroke={INK} strokeWidth="2.2" />
          ))}
          <SparkStar x={292} y={54} size={9} fill={AMBER} />
        </>
      );

    case 'cls-flashcards':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 1131)}
          {/* Back stacked card */}
          <g transform="translate(188, 128) rotate(7)">
            <rect x="-86" y="-62" width="172" height="124" rx="14" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.6" />
          </g>
          {/* Front flashcard */}
          <g transform="translate(172, 118) rotate(-4)">
            <rect x="-88" y="-64" width="176" height="128" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <rect x="-66" y="-44" width="54" height="12" rx="4" fill={SAGE} opacity="0.7" />
            <text x="0" y="10" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="24">
              A → Nghĩa
            </text>
            <line x1="-54" y1="30" x2="54" y2="30" stroke={KRAFT_DARK} strokeWidth="2.5" strokeLinecap="round" opacity="0.45" />
          </g>
          <SparkStar x={74} y={58} size={8} fill={SAGE} />
        </>
      );

    case 'cls-word-search':
      return (
        <>
          {renderBackdrop(gameId, 'zenSand', 1132)}
          <rect x="78" y="30" width="204" height="190" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[
            ['B', 'O', 'O', 'K', 'L'],
            ['X', 'C', 'A', 'T', 'P'],
            ['M', 'A', 'T', 'H', 'Q'],
            ['S', 'R', 'U', 'N', 'V'],
          ].map((row, r) =>
            row.map((ch, c) => {
              const hit = (r === 0 && c <= 3) || (r === 2 && c <= 3);
              return (
                <g key={`${r}-${c}`} transform={`translate(${96 + c * 34}, ${48 + r * 38})`}>
                  <rect
                    width="30"
                    height="32"
                    rx="6"
                    fill={r === 0 && c <= 3 ? AMBER_SOFT : hit ? SAGE_SOFT : '#f4efe6'}
                    stroke={INK}
                    strokeWidth="2"
                  />
                  <text x="15" y="21" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="14">
                    {ch}
                  </text>
                </g>
              );
            }),
          )}
        </>
      );

    case 'cls-matching-pairs':
      return (
        <>
          {renderBackdrop(gameId, 'kitchenTile', 1133)}
          {/* Left column cards */}
          {[50, 108, 166].map((y, i) => (
            <rect key={`l-${i}`} x="52" y={y} width="96" height="38" rx="9" fill={i === 1 ? SAGE_SOFT : CREAM} stroke={INK} strokeWidth="2.5" />
          ))}
          {/* Right column cards */}
          {[50, 108, 166].map((y, i) => (
            <rect key={`r-${i}`} x="212" y={y} width="96" height="38" rx="9" fill={i === 0 ? SAGE_SOFT : CREAM} stroke={INK} strokeWidth="2.5" />
          ))}
          {/* Connecting lines */}
          <path d="M148 69 C180 69, 180 185, 212 185" fill="none" stroke={BLUE} strokeWidth="3.2" strokeLinecap="round" strokeDasharray="6 5" />
          <path d="M148 127 C180 127, 180 69, 212 69" fill="none" stroke={SAGE} strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="148" cy="127" r="5" fill={SAGE} stroke={INK} strokeWidth="1.8" />
          <circle cx="212" cy="69" r="5" fill={SAGE} stroke={INK} strokeWidth="1.8" />
        </>
      );

    case 'cls-anagram-scramble':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 1134)}
          {/* Top scrambled tiles */}
          {[
            {x: 68, y: 60, rot: -8, ch: 'C', c: AMBER_SOFT},
            {x: 132, y: 54, rot: 6, ch: 'A', c: BLUE_SOFT},
            {x: 196, y: 62, rot: -5, ch: 'T', c: CORAL_SOFT},
            {x: 256, y: 54, rot: 9, ch: 'S', c: SAGE_SOFT},
          ].map((t, i) => (
            <g key={i} transform={`translate(${t.x}, ${t.y}) rotate(${t.rot})`}>
              <rect x="-22" y="-22" width="44" height="44" rx="10" fill={t.c} stroke={INK} strokeWidth="2.6" />
              <text x="0" y="7" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="20">
                {t.ch}
              </text>
            </g>
          ))}
          {/* Answer slot tray */}
          <rect x="52" y="136" width="256" height="68" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" strokeDasharray="8 6" />
          {[76, 134, 192, 250].map((sx, i) => (
            <rect key={i} x={sx - 18} y="152" width="38" height="36" rx="8" fill={i < 2 ? SAGE_SOFT : '#efe9dc'} stroke={INK} strokeWidth="2" />
          ))}
          <SparkStar x={294} y={118} size={8} fill={AMBER} />
        </>
      );

    case 'cls-classroom-timer':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 1135)}
          {/* Clock face */}
          <rect x="54" y="54" width="154" height="132" rx="18" fill={CREAM} stroke={INK} strokeWidth="3" />
          <text x="131" y="128" textAnchor="middle" fill={CORAL} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="34">
            03:00
          </text>
          <rect x="74" y="150" width="114" height="14" rx="7" fill={SAGE_SOFT} stroke={INK} strokeWidth="2" />
          <rect x="74" y="150" width="76" height="14" rx="7" fill={SAGE} />
          {/* Mini scoreboard */}
          <rect x="224" y="54" width="84" height="132" rx="14" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
          {[78, 114, 150].map((ry, i) => (
            <g key={i}>
              <rect x="234" y={ry} width="64" height="24" rx="6" fill={CREAM} stroke={INK} strokeWidth="1.8" />
              <text x="266" y={ry + 16} textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="12">
                {i === 0 ? '+15' : i === 1 ? '+10' : '+8'}
              </text>
            </g>
          ))}
        </>
      );

    // =========================================================================
    // 2. Remaining external links (Nub Games)
    // =========================================================================

    case 'ext-cls-spin-the-wheel-nub':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 1107)}
          <polygon points="154,208 206,208 192,164 168,164" fill={SLATE} stroke={INK} strokeWidth="2.6" />
          <rect x="136" y="204" width="88" height="14" rx="6" fill={INK} />
          <g transform="translate(180, 118)">
            <circle cx="0" cy="0" r="76" fill={CREAM} stroke={INK} strokeWidth="3.2" />
            {[
              {a1: 0, a2: 90, c: BLUE},
              {a1: 90, a2: 180, c: AMBER},
              {a1: 180, a2: 270, c: TEAL},
              {a1: 270, a2: 360, c: CORAL},
            ].map((s, i) => {
              const r = 72;
              const rad1 = (s.a1 * Math.PI) / 180;
              const rad2 = (s.a2 * Math.PI) / 180;
              return (
                <path
                  key={i}
                  d={`M0 0 L${Math.cos(rad1) * r} ${Math.sin(rad1) * r} A${r} ${r} 0 0 1 ${Math.cos(rad2) * r} ${Math.sin(rad2) * r} Z`}
                  fill={s.c}
                  stroke={INK}
                  strokeWidth="2.4"
                />
              );
            })}
            <circle cx="0" cy="0" r="15" fill={CREAM} stroke={INK} strokeWidth="2.8" />
          </g>
          <polygon points="244,118 274,106 274,130" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <SparkStar x={82} y={56} size={9} fill={CORAL} />
        </>
      );

    case 'ext-cls-dice-roller':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 1114)}
          <g transform="translate(128, 128) rotate(-12)">
            <rect x="-40" y="-40" width="80" height="80" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
            {[
              [-18, -18],
              [18, -18],
              [0, 0],
              [-18, 18],
              [18, 18],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="6.5" fill={CORAL} />
            ))}
          </g>
          <g transform="translate(230, 118) rotate(14)">
            <rect x="-38" y="-38" width="76" height="76" rx="16" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
            {[
              [-16, -18],
              [16, -18],
              [-16, 0],
              [16, 0],
              [-16, 18],
              [16, 18],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="6" fill={INK} />
            ))}
          </g>
          <SparkStar x={178} y={54} size={9} fill={AMBER} />
        </>
      );

    // =========================================================================
    // 3. Native classroom games (Redesigned replacements + interactive suite)
    // =========================================================================
    case 'cls-bingo-generator':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 1115)}
          <rect x="84" y="28" width="192" height="194" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          <rect x="84" y="28" width="192" height="40" rx="14" fill={CORAL} stroke={INK} strokeWidth="3" />
          <text x="180" y="55" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="20">
            BINGO
          </text>
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const marked = r === c;
              return (
                <g key={`${r}-${c}`} transform={`translate(${104 + c * 54}, ${82 + r * 44})`}>
                  <rect width="46" height="38" rx="7" fill={marked ? AMBER_SOFT : '#f4efe6'} stroke={INK} strokeWidth="2.2" />
                  {marked && <circle cx="23" cy="19" r="11" fill={CORAL} opacity="0.85" />}
                </g>
              );
            }),
          )}
          <SparkStar x={294} y={54} size={9} fill={AMBER} />
        </>
      );

    case 'cls-spacebar-clicker':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', 1116)}
          <rect x="44" y="96" width="272" height="92" rx="18" fill={SLATE} stroke={INK} strokeWidth="3" />
          <rect x="64" y="110" width="232" height="58" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.8" />
          <line x1="120" y1="142" x2="240" y2="142" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <rect x="132" y="34" width="96" height="36" rx="10" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
          <text x="180" y="58" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="16">
            SPACE!
          </text>
          <TapHand x={218} y={168} rotate={-14} />
          <SparkStar x={86} y={56} size={9} fill={CORAL} />
        </>
      );

    case 'cls-duck-race':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', 1117)}
          <rect x="24" y="64" width="312" height="156" rx="16" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
          <line x1="292" y1="64" x2="292" y2="220" stroke={CORAL} strokeWidth="5" strokeDasharray="8 6" />
          {[
            {x: 208, y: 108, c: AMBER_SOFT, lbl: 'AN'},
            {x: 132, y: 170, c: CORAL_SOFT, lbl: 'MINH'},
          ].map((d, i) => (
            <g key={i} transform={`translate(${d.x}, ${d.y})`}>
              <ellipse cx="0" cy="6" rx="28" ry="16" fill={d.c} stroke={INK} strokeWidth="2.6" />
              <circle cx="16" cy="-10" r="12" fill={d.c} stroke={INK} strokeWidth="2.5" />
              <polygon points="27,-11 38,-7 27,-3" fill={CORAL} stroke={INK} strokeWidth="2" />
              <circle cx="20" cy="-13" r="2.2" fill={INK} />
              <text x="-4" y="10" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="10">
                {d.lbl}
              </text>
            </g>
          ))}
          <SparkStar x={74} y={42} size={9} fill={AMBER} />
        </>
      );

    case 'cls-turtle-race':
      return (
        <>
          {renderBackdrop(gameId, 'zenSand', 1118)}
          <rect x="24" y="54" width="312" height="34" rx="10" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
          <line x1="296" y1="88" x2="296" y2="222" stroke={CORAL} strokeWidth="4" strokeDasharray="6 5" />
          {[
            {x: 210, y: 132, shell: SAGE, spot: AMBER_SOFT},
            {x: 124, y: 186, shell: TEAL, spot: CORAL_SOFT},
          ].map((t, i) => (
            <g key={i} transform={`translate(${t.x}, ${t.y})`}>
              <circle cx="-18" cy="12" r="7" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" />
              <circle cx="16" cy="12" r="7" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" />
              <circle cx="30" cy="0" r="11" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
              <circle cx="34" cy="-3" r="2.2" fill={INK} />
              <path d="M-28 8 C-28 -20, 22 -20, 22 8 Z" fill={t.shell} stroke={INK} strokeWidth="2.8" />
              <circle cx="-3" cy="-4" r="7" fill={t.spot} stroke={INK} strokeWidth="1.8" />
            </g>
          ))}
        </>
      );

    case 'cls-balloon-pop':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 1119)}
          {[
            {x: 102, y: 102, c: AMBER_SOFT},
            {x: 176, y: 136, c: SAGE_SOFT},
            {x: 248, y: 108, c: BLUE_SOFT},
          ].map((b, i) => (
            <g key={i} transform={`translate(${b.x}, ${b.y})`}>
              <path d="M0 32 Q-6 50 4 64" fill="none" stroke={INK} strokeWidth="2" />
              <ellipse cx="0" cy="0" rx="24" ry="30" fill={b.c} stroke={INK} strokeWidth="2.6" />
              <ellipse cx="-8" cy="-10" rx="5" ry="9" fill={CREAM} opacity="0.6" />
            </g>
          ))}
          {/* Crosshair target reticle */}
          <g transform="translate(248, 108)">
            <circle cx="0" cy="0" r="34" fill="none" stroke={CORAL} strokeWidth="3.2" />
            <line x1="-42" y1="0" x2="-14" y2="0" stroke={CORAL} strokeWidth="3" />
            <line x1="14" y1="0" x2="42" y2="0" stroke={CORAL} strokeWidth="3" />
            <line x1="0" y1="-42" x2="0" y2="-14" stroke={CORAL} strokeWidth="3" />
            <line x1="0" y1="14" x2="0" y2="42" stroke={CORAL} strokeWidth="3" />
          </g>
        </>
      );

    case 'cls-spaceship-race':
      return (
        <>
          {renderBackdrop(gameId, 'nightStars', 1120)}
          <line x1="138" y1="100" x2="236" y2="122" stroke={AMBER_SOFT} strokeWidth="3" strokeDasharray="6 5" />
          <g transform="translate(114, 100) rotate(102)">
            <path d="M0 -34 C14 -14, 14 14, 10 26 H-10 C-14 14, -14 -14, 0 -34 Z" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <path d="M0 -34 C8 -22, 10 -12, 11 -6 H-11 C-10 -12, -8 -22, 0 -34 Z" fill={AMBER} stroke={INK} strokeWidth="2.2" />
            <circle cx="0" cy="4" r="6" fill={BLUE_SOFT} stroke={INK} strokeWidth="2" />
            <polygon points="-8,26 0,42 8,26" fill={CORAL} stroke={INK} strokeWidth="2" />
          </g>
          {/* Lock-on target ship */}
          <g transform="translate(244, 126)">
            <rect x="-32" y="-32" width="64" height="64" fill="none" stroke={CORAL} strokeWidth="3" strokeDasharray="16 20" />
            <circle cx="0" cy="0" r="18" fill={TEAL} stroke={CREAM} strokeWidth="2.4" />
          </g>
          <SparkStar x={274} y={64} size={9} fill={AMBER_SOFT} />
        </>
      );

    case 'cls-spin-wheel':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 1121)}
          <g transform="translate(180, 126)">
            <circle cx="0" cy="0" r="82" fill={CREAM} stroke={INK} strokeWidth="3.2" />
            {[
              {a1: -90, a2: -18, c: CORAL},
              {a1: -18, a2: 54, c: AMBER_SOFT},
              {a1: 54, a2: 126, c: SAGE_SOFT},
              {a1: 126, a2: 198, c: BLUE_SOFT},
              {a1: 198, a2: 270, c: VIOLET_SOFT},
            ].map((s, i) => {
              const r = 78;
              const rad1 = (s.a1 * Math.PI) / 180;
              const rad2 = (s.a2 * Math.PI) / 180;
              return <path key={i} d={`M0 0 L${Math.cos(rad1) * r} ${Math.sin(rad1) * r} A${r} ${r} 0 0 1 ${Math.cos(rad2) * r} ${Math.sin(rad2) * r} Z`} fill={s.c} stroke={INK} strokeWidth="2.4" />;
            })}
            <circle cx="0" cy="0" r="18" fill={CREAM} stroke={INK} strokeWidth="2.8" />
          </g>
          <polygon points="180,54 168,26 192,26" fill={CORAL} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        </>
      );

    case 'cls-student-picker':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 1122)}
          {[
            {x: 118, y: 128, rot: -12, c: VIOLET_SOFT, label: 'HÀ'},
            {x: 242, y: 128, rot: 12, c: CORAL_SOFT, label: 'HUY'},
            {x: 180, y: 112, rot: 0, c: SAGE_SOFT, label: 'LINH'},
          ].map((card, i) => (
            <g key={i} transform={`translate(${card.x}, ${card.y}) rotate(${card.rot})`}>
              <rect x="-42" y="-56" width="84" height="112" rx="12" fill={card.c} stroke={INK} strokeWidth="2.8" />
              <circle cx="0" cy="-16" r="18" fill={CREAM} stroke={INK} strokeWidth="2.4" />
              <rect x="-24" y="16" width="48" height="22" rx="6" fill={CREAM} stroke={INK} strokeWidth="2" />
              <text x="0" y="31" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="13">
                {card.label}
              </text>
            </g>
          ))}
        </>
      );

    case 'cls-ball-drop':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', 1123)}
          <rect x="78" y="30" width="204" height="190" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[0, 1, 2, 3].map((row) =>
            Array.from({length: row + 3}).map((_, col) => (
              <circle key={`${row}-${col}`} cx={180 - (row + 2) * 18 + col * 36} cy={58 + row * 28} r="4.5" fill={SLATE} />
            )),
          )}
          <circle cx="180" cy="84" r="11" fill={CORAL} stroke={INK} strokeWidth="2.4" />
          {[
            {x: 90, c: AMBER_SOFT},
            {x: 136, c: BLUE_SOFT},
            {x: 182, c: SAGE_SOFT},
            {x: 228, c: VIOLET_SOFT},
          ].map((b, i) => (
            <rect key={i} x={b.x} y="176" width="42" height="34" rx="6" fill={b.c} stroke={INK} strokeWidth="2.2" />
          ))}
        </>
      );

    case 'cls-claw-machine':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 1124)}
          <rect x="86" y="28" width="188" height="194" rx="16" fill={KRAFT} stroke={INK} strokeWidth="3" />
          <rect x="102" y="44" width="156" height="124" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.6" />
          <line x1="180" y1="44" x2="180" y2="86" stroke={INK} strokeWidth="3" />
          <path d="M180 86 L154 114 L164 128 M180 86 L206 114 L196 128" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="180" cy="122" r="18" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.6" />
          {[126, 158, 198, 232].map((cx, i) => (
            <circle key={i} cx={cx} cy="154" r="14" fill={[AMBER_SOFT, BLUE_SOFT, SAGE_SOFT, VIOLET_SOFT][i]} stroke={INK} strokeWidth="2.2" />
          ))}
          <circle cx="180" cy="194" r="11" fill={CORAL} stroke={INK} strokeWidth="2.4" />
        </>
      );

    case 'cls-fishing-game':
      return (
        <>
          {renderBackdrop(gameId, 'waterDepth', 1125)}
          <path d="M180 18 V112 C180 124, 194 124, 194 112" fill="none" stroke={CREAM} strokeWidth="3" strokeLinecap="round" />
          <g transform="translate(216, 114)">
            <polygon points="22,0 40,-14 40,14" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <ellipse cx="0" cy="0" rx="26" ry="16" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
            <circle cx="-12" cy="-4" r="3" fill={INK} />
          </g>
          <g transform="translate(116, 174)">
            <polygon points="-20,0 -36,-12 -36,12" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <ellipse cx="0" cy="0" rx="24" ry="14" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
            <circle cx="10" cy="-3" r="2.8" fill={INK} />
          </g>
        </>
      );

    case 'cls-team-generator':
      return (
        <>
          {renderBackdrop(gameId, 'kitchenTile', 1126)}
          {[
            {x: 52, title: 'ĐỘI 1', c: SAGE_SOFT, badge: SAGE},
            {x: 196, title: 'ĐỘI 2', c: AMBER_SOFT, badge: AMBER},
          ].map((team, idx) => (
            <g key={idx} transform={`translate(${team.x}, 46)`}>
              <rect width="112" height="158" rx="14" fill={CREAM} stroke={INK} strokeWidth="2.8" />
              <rect x="12" y="14" width="88" height="28" rx="7" fill={team.badge} stroke={INK} strokeWidth="2.2" />
              <text x="56" y="33" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="13">
                {team.title}
              </text>
              {[60, 92, 124].map((ry, r) => (
                <rect key={r} x="14" y={ry} width="84" height="20" rx="6" fill={team.c} stroke={INK} strokeWidth="1.8" />
              ))}
            </g>
          ))}
        </>
      );

    case 'cls-multiple-choice':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 1127)}
          <rect x="54" y="32" width="252" height="184" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
          <rect x="74" y="48" width="212" height="32" rx="8" fill={KRAFT_DARK} opacity="0.35" stroke={INK} strokeWidth="2.2" />
          {[
            {x: 74, y: 94, lbl: 'A', bg: SAGE_SOFT, win: true},
            {x: 186, y: 94, lbl: 'B', bg: BLUE_SOFT},
            {x: 74, y: 152, lbl: 'C', bg: CORAL_SOFT},
            {x: 186, y: 152, lbl: 'D', bg: AMBER_SOFT},
          ].map((opt, i) => (
            <g key={i} transform={`translate(${opt.x}, ${opt.y})`}>
              <rect width="100" height="44" rx="10" fill={opt.bg} stroke={INK} strokeWidth={opt.win ? '3' : '2.2'} />
              <text x="22" y="29" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="18">
                {opt.lbl}
              </text>
              {opt.win && <path d="M62 22 L70 30 L84 14" fill="none" stroke={SAGE} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
            </g>
          ))}
        </>
      );

    case 'cls-dice-roller':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 1128)}
          <g transform="translate(128, 128) rotate(-10)">
            <rect x="-40" y="-40" width="80" height="80" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
            {[[-18, -18], [18, 18], [0, 0]].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="7" fill={CORAL} />
            ))}
          </g>
          <g transform="translate(230, 118) rotate(12)">
            <rect x="-38" y="-38" width="76" height="76" rx="16" fill={SAGE_SOFT} stroke={INK} strokeWidth="3" />
            {[[-16, -16], [16, -16], [-16, 16], [16, 16]].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="6.5" fill={INK} />
            ))}
          </g>
        </>
      );

    default:
      return null;
  }
}
