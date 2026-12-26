import type {FC, ReactNode} from 'react';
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
  ROSE,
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

export const HeroArcadeIllustration: FC<{className?: string}> = ({className = ''}) => (
  <svg
    viewBox="0 0 640 420"
    preserveAspectRatio="xMidYMid slice"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Minh họa các trò chơi 2D trong Game Vô Tri"
  >
    <defs>
      <linearGradient id="hero-bg-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f5f0e4" />
        <stop offset="100%" stopColor="#e5decb" />
      </linearGradient>
    </defs>
    <rect width="640" height="420" fill="url(#hero-bg-grad)" />
    <g stroke="#d9d1bf" strokeWidth="1.2">
      {[80, 160, 240, 320, 400, 480, 560].map((x) => (
        <line key={x} x1={x} y1="0" x2={x} y2="335" />
      ))}
      {[70, 140, 210, 280].map((y) => (
        <line key={y} x1="0" y1={y} x2="640" y2={y} />
      ))}
    </g>
    <rect x="0" y="335" width="640" height="85" fill="#dfd7c4" />
    <line x1="0" y1="335" x2="640" y2="335" stroke={INK} strokeWidth="2.5" opacity="0.2" />

    {/* Floating 2048 & Rubik top left */}
    <g transform="translate(52, 46) rotate(-7)">
      <rect width="64" height="64" rx="12" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
      <text x="32" y="42" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="22">
        2048
      </text>
    </g>
    <g transform="translate(132, 62) rotate(8)">
      <rect width="58" height="58" rx="10" fill={CREAM} stroke={INK} strokeWidth="3" />
      <rect x="6" y="6" width="21" height="21" rx="3" fill={CORAL} stroke={INK} strokeWidth="1.8" />
      <rect x="31" y="6" width="21" height="21" rx="3" fill={BLUE} stroke={INK} strokeWidth="1.8" />
      <rect x="6" y="31" width="21" height="21" rx="3" fill={AMBER_SOFT} stroke={INK} strokeWidth="1.8" />
      <rect x="31" y="31" width="21" height="21" rx="3" fill={SAGE} stroke={INK} strokeWidth="1.8" />
    </g>

    {/* Flappy bird & gold coin upper center */}
    <g transform="translate(274, 58) rotate(-8)">
      <circle cx="0" cy="0" r="22" fill="#f5c644" stroke={INK} strokeWidth="3" />
      <ellipse cx="-8" cy="4" rx="10" ry="7" fill={CREAM} stroke={INK} strokeWidth="2.2" />
      <circle cx="8" cy="-5" r="6" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="10" cy="-5" r="2.6" fill={INK} />
      <polygon points="16,-1 30,4 16,10" fill={CORAL} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
    </g>
    <circle cx="330" cy="54" r="11" fill={AMBER} stroke={INK} strokeWidth="2.5" />

    {/* Lucky Wheel top right */}
    <g transform="translate(508, 124)">
      <circle r="76" fill={CREAM} stroke={INK} strokeWidth="3.2" />
      <path d="M0 0 L0 -70 A70 70 0 0 1 60.6 -35 Z" fill={CORAL} stroke={INK} strokeWidth="2.4" />
      <path d="M0 0 L60.6 -35 A70 70 0 0 1 60.6 35 Z" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
      <path d="M0 0 L60.6 35 A70 70 0 0 1 0 70 Z" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
      <path d="M0 0 L0 70 A70 70 0 0 1 -60.6 35 Z" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
      <path d="M0 0 L-60.6 35 A70 70 0 0 1 -60.6 -35 Z" fill={SLATE} stroke={INK} strokeWidth="2.4" />
      <path d="M0 0 L-60.6 -35 A70 70 0 0 1 0 -70 Z" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.4" />
      <circle r="13" fill={CREAM} stroke={INK} strokeWidth="2.8" />
      <polygon points="0,-64 -10,-90 10,-90" fill={CORAL} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
    </g>

    {/* Ground shadows */}
    <ellipse cx="152" cy="348" rx="84" ry="13" fill="#c7bea8" />
    <ellipse cx="348" cy="346" rx="94" ry="14" fill="#c7bea8" />
    <ellipse cx="524" cy="350" rx="70" ry="11" fill="#c7bea8" />

    {/* Center Cardboard Box Cat */}
    <g transform="translate(262, 146)">
      <polygon points="10,76 34,36 142,36 166,76" fill={KRAFT_DARK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <g transform="translate(45, 6)">
        <polygon points="12,30 18,2 40,22" fill={AMBER} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <polygon points="78,30 72,2 50,22" fill={AMBER} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="45" cy="48" rx="38" ry="32" fill={AMBER} stroke={INK} strokeWidth="3" />
        <path d="M45 18 V29 M34 22 L38 29 M56 22 L52 29" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="32" cy="46" r="4.5" fill={INK} />
        <circle cx="58" cy="46" r="4.5" fill={INK} />
        <polygon points="41,53 49,53 45,58" fill={CORAL} />
        <path d="M36 62 Q41 66 45 60 Q49 66 54 62" stroke={INK} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </g>
      <rect x="10" y="76" width="156" height="114" fill={KRAFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="66" cy="78" rx="14" ry="9" fill={CREAM} stroke={INK} strokeWidth="2.8" />
      <ellipse cx="114" cy="78" rx="14" ry="9" fill={CREAM} stroke={INK} strokeWidth="2.8" />
      <rect x="76" y="76" width="24" height="32" fill="#e6cfa8" stroke={INK} strokeWidth="2.2" />
    </g>

    {/* Red Push Button Left */}
    <g transform="translate(66, 224)">
      <polygon points="0,78 82,48 164,78 82,112" fill={CREAM} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <polygon points="0,78 82,112 82,128 0,94" fill="#dfd8ca" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <polygon points="82,112 164,78 164,94 82,128" fill="#c7bfb0" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="82" cy="76" rx="52" ry="22" fill={SLATE} stroke={INK} strokeWidth="3" />
      <path d="M40 72 V50 A42 18 0 0 1 124 50 V72 A42 18 0 0 1 40 72 Z" fill={CORAL} stroke={INK} strokeWidth="3" />
      <ellipse cx="82" cy="50" rx="42" ry="18" fill="#ef5e40" stroke={INK} strokeWidth="3" />
      <path d="M58 46 Q82 37 104 45" stroke="#ffa590" strokeWidth="4" strokeLinecap="round" fill="none" />
    </g>

    {/* Dino + Snake right */}
    <g transform="translate(454, 240)">
      <path d="M98 98 C72 98, 66 72, 34 72 C10 72, 10 42, 38 38 C64 34, 68 46, 84 28" stroke={INK} strokeWidth="24" strokeLinecap="round" fill="none" />
      <path d="M98 98 C72 98, 66 72, 34 72 C10 72, 10 42, 38 38 C64 34, 68 46, 84 28" stroke={SAGE} strokeWidth="18" strokeLinecap="round" fill="none" />
      <circle cx="86" cy="28" r="12" fill={SAGE} stroke={INK} strokeWidth="3" />
      <circle cx="90" cy="24" r="2.5" fill={CREAM} />
      <path d="M97 29 L110 27" stroke={CORAL} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="114" cy="58" r="13" fill={CORAL} stroke={INK} strokeWidth="2.8" />
    </g>
    <SparkStar x={210} y={134} size={9} fill={AMBER} />
    <SparkStar x={410} y={88} size={8} fill={CORAL} />
  </svg>
);

export function renderStandaloneCover(gameId: string): ReactNode | null {
  switch (gameId) {
    case 'bam-nut-vo-tri':
      return (
        <>
          {renderBackdrop(gameId, 'radialStudio', 1)}
          <ellipse cx="180" cy="202" rx="112" ry="18" fill="#1a1917" opacity="0.12" />
          {/* Pedestal */}
          <polygon points="82,162 180,124 278,162 180,200" fill={CREAM} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <polygon points="82,162 180,200 180,218 82,180" fill="#e1dacb" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <polygon points="180,200 278,162 278,180 180,218" fill="#c9c1b0" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <ellipse cx="180" cy="158" rx="64" ry="26" fill={SLATE} stroke={INK} strokeWidth="3" />
          <path d="M128 154 V126 A52 22 0 0 1 232 126 V154 A52 22 0 0 1 128 154 Z" fill={CORAL} stroke={INK} strokeWidth="3" />
          <ellipse cx="180" cy="126" rx="52" ry="22" fill="#f25e40" stroke={INK} strokeWidth="3" />
          <path d="M148 121 Q180 110 212 121" stroke="#ffb3a1" strokeWidth="4" strokeLinecap="round" fill="none" />
          {/* Speech bubble + combo counter */}
          <g transform="translate(36, 26)">
            <rect width="118" height="36" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.5" />
            <text x="59" y="23" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="13">
              BẤM NỮA ĐI!
            </text>
          </g>
          <g transform="translate(242, 32)">
            <rect width="84" height="32" rx="8" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.5" />
            <text x="42" y="21" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="13">
              ×999
            </text>
          </g>
          {/* Dodge arrow + hand */}
          <path d="M236 112 Q278 96 292 126" stroke={INK} strokeWidth="2.5" strokeDasharray="5 4" fill="none" />
          <TapHand x={184} y={66} rotate={-10} />
        </>
      );

    case 'bat-meo':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 2)}
          {/* 3 boxes row */}
          {/* Box 1: Normal Orange Cat */}
          <g transform="translate(28, 92)">
            <polygon points="8,44 22,22 86,22 100,44" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <polygon points="24,36 28,12 42,26" fill={AMBER} stroke={INK} strokeWidth="2.4" />
            <polygon points="84,36 80,12 66,26" fill={AMBER} stroke={INK} strokeWidth="2.4" />
            <ellipse cx="54" cy="40" rx="28" ry="22" fill={AMBER} stroke={INK} strokeWidth="2.6" />
            <circle cx="44" cy="38" r="3" fill={INK} />
            <circle cx="64" cy="38" r="3" fill={INK} />
            <polygon points="51,43 57,43 54,47" fill={CORAL} />
            <rect x="8" y="44" width="92" height="72" rx="6" fill={KRAFT} stroke={INK} strokeWidth="2.8" />
            <ellipse cx="40" cy="46" rx="9" ry="6" fill={CREAM} stroke={INK} strokeWidth="2" />
            <ellipse cx="68" cy="46" rx="9" ry="6" fill={CREAM} stroke={INK} strokeWidth="2" />
          </g>
          {/* Box 2: Golden ×2 Cat */}
          <g transform="translate(132, 62)">
            <polygon points="8,44 22,22 86,22 100,44" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <polygon points="24,36 28,12 42,26" fill="#f7c844" stroke={INK} strokeWidth="2.4" />
            <polygon points="84,36 80,12 66,26" fill="#f7c844" stroke={INK} strokeWidth="2.4" />
            <ellipse cx="54" cy="40" rx="28" ry="22" fill="#f7c844" stroke={INK} strokeWidth="2.6" />
            <circle cx="44" cy="38" r="3" fill={INK} />
            <circle cx="64" cy="38" r="3" fill={INK} />
            <path d="M46 46 Q54 52 62 46" stroke={INK} strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <rect x="8" y="44" width="92" height="72" rx="6" fill={KRAFT} stroke={INK} strokeWidth="2.8" />
            <text x="54" y="88" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">×2</text>
            <SparkStar x={14} y={14} size={7} fill={AMBER} />
            <SparkStar x={96} y={10} size={6} fill={CORAL} />
          </g>
          {/* Box 3: Grumpy Puppy (avoid!) */}
          <g transform="translate(234, 96)">
            <rect x="8" y="44" width="92" height="72" rx="6" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.8" />
            <ellipse cx="54" cy="40" rx="26" ry="21" fill="#8b6b52" stroke={INK} strokeWidth="2.6" />
            <ellipse cx="29" cy="42" rx="8" ry="14" fill="#6b4e38" stroke={INK} strokeWidth="2.2" />
            <ellipse cx="79" cy="42" rx="8" ry="14" fill="#6b4e38" stroke={INK} strokeWidth="2.2" />
            <path d="M40 35 L49 38 M68 35 L59 38" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="54" cy="45" r="4" fill={INK} />
            <text x="88" y="16" fill={CORAL} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="16">! -1</text>
          </g>
        </>
      );

    case 'ran-san-moi':
      return (
        <>
          {renderBackdrop(gameId, 'arcadeCourt', 3)}
          <g transform="translate(54, 28)">
            <rect width="252" height="194" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <g stroke="#dce4dd" strokeWidth="1.2">
              {[42, 84, 126, 168, 210].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="194" />
              ))}
              {[38, 76, 114, 152].map((y) => (
                <line key={y} x1="0" y1={y} x2="252" y2={y} />
              ))}
            </g>
            {/* Segmented emerald snake */}
            <path d="M36 154 H158 V96 H82 V56 H148" stroke={INK} strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M36 154 H158 V96 H82 V56 H148" stroke={SAGE} strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="152" cy="56" r="13" fill={SAGE} stroke={INK} strokeWidth="2.8" />
            <circle cx="156" cy="51" r="2.8" fill={CREAM} />
            <circle cx="156" cy="61" r="2.8" fill={CREAM} />
            <path d="M165 56 H178 L183 51 M178 56 L183 61" stroke={CORAL} strokeWidth="2.5" strokeLinecap="round" />
            {/* Red apple +1 */}
            <circle cx="206" cy="56" r="13" fill={CORAL} stroke={INK} strokeWidth="2.5" />
            <ellipse cx="212" cy="40" rx="5" ry="3" fill={SAGE_SOFT} stroke={INK} strokeWidth="1.6" />
            {/* Golden apple +3 */}
            <circle cx="206" cy="144" r="14" fill="#f7c844" stroke={INK} strokeWidth="2.5" />
            <text x="206" y="149" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="11">+3</text>
          </g>
        </>
      );

    case 'hop-nhat-2048':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 4)}
          <g transform="translate(80, 26)">
            <rect width="200" height="198" rx="16" fill="#cfc7b8" stroke={INK} strokeWidth="3" />
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <rect key={`${r}-${c}`} x={12 + c * 46} y={12 + r * 46} width="38" height="38" rx="7" fill="#e6dfd2" />
              )),
            )}
            <rect x="12" y="12" width="38" height="38" rx="7" fill={CREAM} stroke={INK} strokeWidth="2" />
            <text x="31" y="37" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="16">4</text>
            <rect x="58" y="12" width="38" height="38" rx="7" fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
            <text x="77" y="37" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="16">64</text>
            <rect x="104" y="12" width="38" height="38" rx="7" fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
            <text x="123" y="37" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="16">64</text>
            <path d="M97 31 H103" stroke={CORAL} strokeWidth="3" strokeLinecap="round" />
            <rect x="58" y="58" width="84" height="38" rx="7" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <text x="100" y="83" textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="17">128</text>
            <rect x="12" y="104" width="130" height="44" rx="8" fill="#f2bd33" stroke={INK} strokeWidth="2.6" />
            <text x="77" y="133" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="22">2048</text>
            <rect x="150" y="150" width="38" height="38" rx="7" fill={SLATE} stroke={INK} strokeWidth="2" />
            <text x="169" y="175" textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="15">32</text>
          </g>
        </>
      );

    case 'phan-xa':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', 5)}
          {/* Split state screen: Red Wait -> Green Go */}
          <g transform="translate(46, 36)">
            <rect width="124" height="178" rx="14" fill={CORAL} stroke={INK} strokeWidth="3" />
            <text x="62" y="92" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="17">Đợi...</text>
            <circle cx="62" cy="126" r="14" fill={CREAM} opacity="0.3" />
          </g>
          <g transform="translate(186, 36)">
            <rect width="128" height="178" rx="14" fill={SAGE} stroke={INK} strokeWidth="3" />
            <polygon points="68,38 48,74 62,74 56,104 80,64 65,64" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <text x="64" y="134" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="16">BẤM NGAY!</text>
            <rect x="20" y="146" width="88" height="22" rx="6" fill={CREAM} />
            <text x="64" y="162" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="13">184 ms</text>
          </g>
          <path d="M158 124 H196" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
        </>
      );

    case 'lat-hinh':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 6)}
          {/* 3x2 memory card board */}
          <g transform="translate(52, 34)">
            {[0, 1, 2].map((c) =>
              [0, 1].map((r) => {
                const matchA = r === 0 && c === 0;
                const matchB = r === 1 && c === 2;
                return (
                  <g key={`${r}-${c}`} transform={`translate(${c * 88}, ${r * 96})`}>
                    <rect
                      width="78"
                      height="84"
                      rx="11"
                      fill={matchA || matchB ? CREAM : SLATE}
                      stroke={matchA || matchB ? CORAL : INK}
                      strokeWidth="2.8"
                    />
                    {matchA || matchB ? (
                      <g transform="translate(39, 42)">
                        <ellipse rx="20" ry="12" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.2" />
                        <polygon points="-18,0 -28,-8 -28,8" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
                        <circle cx="9" cy="-2" r="2.5" fill={INK} />
                      </g>
                    ) : (
                      <text x="39" y="52" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="28">?</text>
                    )}
                  </g>
                );
              }),
            )}
          </g>
          <SparkStar x={144} y={40} size={8} fill={AMBER} />
          <SparkStar x={312} y={210} size={8} fill={CORAL} />
        </>
      );

    case 'vong-quay':
      return (
        <>
          {renderBackdrop(gameId, 'radialStudio', 7)}
          <g transform="translate(154, 130)">
            <circle r="86" fill={CREAM} stroke={INK} strokeWidth="3.2" />
            <path d="M0 0 L0 -80 A80 80 0 0 1 69 -40 Z" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <path d="M0 0 L69 -40 A80 80 0 0 1 69 40 Z" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <path d="M0 0 L69 40 A80 80 0 0 1 0 80 Z" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
            <path d="M0 0 L0 80 A80 80 0 0 1 -69 40 Z" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
            <path d="M0 0 L-69 40 A80 80 0 0 1 -69 -40 Z" fill={VIOLET_SOFT} stroke={INK} strokeWidth="2.4" />
            <path d="M0 0 L-69 -40 A80 80 0 0 1 0 -80 Z" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <circle r="17" fill={INK} />
            <polygon points="0,-72 -12,-100 12,-100" fill={CORAL} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          </g>
          {/* Preset prompt slip */}
          <g transform="translate(232, 74) rotate(5)">
            <rect width="102" height="96" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <text x="51" y="30" textAnchor="middle" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="13">Trà sữa</text>
            <line x1="14" y1="42" x2="88" y2="42" stroke="#dcd5c6" strokeWidth="2" />
            <text x="51" y="60" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="600" fontSize="12">Pizza</text>
            <line x1="14" y1="70" x2="88" y2="70" stroke="#dcd5c6" strokeWidth="2" />
            <text x="51" y="86" textAnchor="middle" fill={SAGE} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="600" fontSize="12">Ngủ tiếp</text>
          </g>
        </>
      );

    case 'doan-mau':
      return (
        <>
          {renderBackdrop(gameId, 'notebook', 8)}
          <g transform="translate(48, 34)">
            <rect width="264" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <text x="132" y="40" textAnchor="middle" fill="#6f6a60" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="600" fontSize="12">
              CHỌN MÀU CHỮ (ĐỪNG ĐỌC)
            </text>
            <text x="132" y="96" textAnchor="middle" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="48">
              XANH
            </text>
            <rect x="20" y="122" width="52" height="34" rx="8" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <rect x="80" y="122" width="52" height="34" rx="8" fill={BLUE} stroke={INK} strokeWidth="2.4" />
            <rect x="140" y="122" width="52" height="34" rx="8" fill={SAGE} stroke={INK} strokeWidth="2.4" />
            <rect x="200" y="122" width="44" height="34" rx="8" fill={AMBER} stroke={INK} strokeWidth="2.4" />
          </g>
          <TapHand x={92} y={182} rotate={-10} />
        </>
      );

    case 'dap-ruoi':
      return (
        <>
          {renderBackdrop(gameId, 'kitchenTile', 9)}
          {/* Normal fly + golden x3 fly + splat */}
          <path d="M46 184 C92 184 110 120 144 102" stroke={INK} strokeWidth="2.2" strokeDasharray="5 5" opacity="0.5" />
          <g transform="translate(150, 102) rotate(14)">
            <ellipse cx="-20" cy="-14" rx="22" ry="11" transform="rotate(-24 -20 -14)" fill="#fff" stroke={INK} strokeWidth="2.6" />
            <ellipse cx="20" cy="-14" rx="22" ry="11" transform="rotate(24 20 -14)" fill="#fff" stroke={INK} strokeWidth="2.6" />
            <ellipse cx="0" cy="4" rx="14" ry="20" fill={INK} />
            <circle cx="-7" cy="-12" r="6" fill={CORAL} stroke={INK} strokeWidth="2" />
            <circle cx="7" cy="-12" r="6" fill={CORAL} stroke={INK} strokeWidth="2" />
          </g>
          {/* Golden fly */}
          <g transform="translate(96, 62) rotate(-20)">
            <ellipse cx="-12" cy="-8" rx="14" ry="7" fill="#fff8d6" stroke={INK} strokeWidth="2" />
            <ellipse cx="12" cy="-8" rx="14" ry="7" fill="#fff8d6" stroke={INK} strokeWidth="2" />
            <ellipse cx="0" cy="4" rx="9" ry="13" fill="#f7c844" stroke={INK} strokeWidth="2.2" />
            <text x="26" y="4" fill={AMBER} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="14">×3</text>
          </g>
          {/* Swatter */}
          <g transform="translate(248, 126) rotate(-28)">
            <rect width="62" height="58" rx="8" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.8" />
            {[15, 31, 47].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="58" stroke={INK} strokeWidth="1.8" opacity="0.45" />
            ))}
            {[19, 39].map((y) => (
              <line key={y} x1="0" y1={y} x2="62" y2={y} stroke={INK} strokeWidth="1.8" opacity="0.45" />
            ))}
            <rect x="25" y="58" width="12" height="56" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          </g>
        </>
      );

    case 'dem-tien':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 10)}
          <g transform="translate(74, 102)">
            <rect x="14" y="24" width="198" height="92" rx="10" fill="#c7e6d0" stroke={INK} strokeWidth="2.8" />
            <rect x="7" y="12" width="198" height="92" rx="10" fill="#f4c7a1" stroke={INK} strokeWidth="2.8" />
            <rect width="198" height="92" rx="10" fill="#9fd2de" stroke={INK} strokeWidth="3" />
            <circle cx="144" cy="46" r="24" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <text x="18" y="42" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="24">500K</text>
            <text x="18" y="66" fill={SLATE} fontFamily="Be Vietnam Pro, sans-serif" fontWeight="600" fontSize="11">NGÂN HÀNG VÔ TRI</text>
          </g>
          {/* Flying 200K bill */}
          <g transform="translate(114, 34) rotate(-11)">
            <rect width="154" height="64" rx="10" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.6" />
            <text x="16" y="34" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">200K</text>
          </g>
          <path d="M52 84 L46 58 M66 72 L64 46" stroke={SAGE} strokeWidth="3" strokeLinecap="round" />
        </>
      );

    case 'co-caro':
      return (
        <>
          {renderBackdrop(gameId, 'notebook', 11)}
          <g transform="translate(76, 30)">
            <rect width="208" height="190" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
            {[42, 84, 126, 168].map((x) => (
              <line key={x} x1={x} y1="10" x2={x} y2="180" stroke="#c8d3e0" strokeWidth="2" />
            ))}
            {[38, 76, 114, 152].map((y) => (
              <line key={y} x1="10" y1={y} x2="198" y2={y} stroke="#c8d3e0" strokeWidth="2" />
            ))}
            {/* Winning diagonal of X */}
            {[0, 1, 2, 3].map((i) => {
              const cx = 25 + i * 42;
              const cy = 22 + i * 38;
              return <path key={i} d={`M${cx - 8} ${cy - 8} L${cx + 8} ${cy + 8} M${cx + 8} ${cy - 8} L${cx - 8} ${cy + 8}`} stroke={CORAL} strokeWidth="4.2" strokeLinecap="round" />;
            })}
            <line x1="18" y1="15" x2="162" y2="148" stroke={CORAL} strokeWidth="3.5" strokeDasharray="7 5" />
            {/* O opponent marks */}
            <circle cx="147" cy="57" r="10" stroke={BLUE} strokeWidth="4" />
            <circle cx="63" cy="133" r="10" stroke={BLUE} strokeWidth="4" />
            <circle cx="105" cy="133" r="10" stroke={BLUE} strokeWidth="4" />
          </g>
        </>
      );

    case 'noi-4':
      return (
        <>
          {renderBackdrop(gameId, 'checkerDesk', 12)}
          <g transform="translate(52, 44)">
            <rect x="6" y="162" width="244" height="14" rx="6" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.8" />
            <rect width="256" height="162" rx="14" fill={BLUE} stroke={INK} strokeWidth="3" />
            {[0, 1, 2, 3, 4, 5].map((c) =>
              [0, 1, 2, 3].map((r) => {
                let fill = CREAM;
                if ((r === 3 && c === 1) || (r === 2 && c === 2) || (r === 1 && c === 3) || (r === 0 && c === 4)) fill = CORAL;
                else if ((r === 3 && (c === 2 || c === 3 || c === 4)) || (r === 2 && c === 3) || (r === 3 && c === 0)) fill = '#f5c644';
                return <circle key={`${r}-${c}`} cx={28 + c * 40} cy={26 + r * 37} r="13.5" fill={fill} stroke={INK} strokeWidth="2.2" />;
              }),
            )}
          </g>
          {/* Dropping piece above col 4 */}
          <circle cx="240" cy="24" r="13.5" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          <path d="M240 10 V2" stroke={CORAL} strokeWidth="2.5" strokeLinecap="round" />
        </>
      );

    case 'co-vua':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 13)}
          <g transform="translate(86, 30)">
            <rect width="188" height="188" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3].map((c) =>
                (r + c) % 2 === 1 ? <rect key={`${r}-${c}`} x={c * 47} y={r * 47} width="47" height="47" fill={KRAFT_DARK} /> : null,
              ),
            )}
            <rect width="188" height="188" rx="12" stroke={INK} strokeWidth="3" fill="none" />
            {/* Legal move dots */}
            <circle cx="70" cy="24" r="7" fill={SAGE} opacity="0.75" />
            <circle cx="117" cy="24" r="7" fill={SAGE} opacity="0.75" />
            <text x="117" y="132" textAnchor="middle" fill={INK} fontSize="50">♞</text>
            <text x="70" y="84" textAnchor="middle" fill="#fff" stroke={INK} strokeWidth="1.5" fontSize="50">♔</text>
          </g>
        </>
      );

    case 'xoay-rubik':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', 14)}
          {/* Timer pill in corner (inside illustration artwork) */}
          <g transform="translate(22, 20)">
            <rect width="78" height="28" rx="7" fill={CREAM} stroke={INK} strokeWidth="2.2" />
            <text x="39" y="19" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="13">00:24.8</text>
          </g>
          {/* Isometric Rubik cube */}
          <g transform="translate(180, 126)">
            <polygon points="0,-78 68,-39 0,0 -68,-39" fill={CREAM} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="0,-78 23,-65 -45,-26 -68,-39" fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
            {/* Highlighted hovered tile */}
            <polygon points="0,-52 23,-39 0,-26 -23,-39" fill="#ffe97d" stroke={CORAL} strokeWidth="3" />
            <polygon points="-68,-39 0,0 0,78 -68,39" fill={SAGE} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="-45,-26 -22,-13 -22,65 -45,52" fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
            <polygon points="0,0 68,-39 68,39 0,78" fill={BLUE} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="22,-13 45,-26 45,52 22,65" fill={CORAL} stroke={INK} strokeWidth="2" />
            {/* Slice rotation arrows */}
            <path d="M-84 -10 Q-94 18 -72 38" stroke={CORAL} strokeWidth="3" strokeLinecap="round" fill="none" />
            <polygon points="-72,38 -82,36 -74,27" fill={CORAL} />
            <path d="M46 -64 Q76 -58 84 -32" stroke={SAGE} strokeWidth="3" strokeLinecap="round" fill="none" />
          </g>
          {/* Camera joystick hint */}
          <g transform="translate(306, 196)">
            <circle r="22" fill={CREAM} stroke={INK} strokeWidth="2.2" />
            <circle cx="5" cy="-4" r="9" fill={SLATE} stroke={INK} strokeWidth="2" />
          </g>
        </>
      );

    case 'quat-3d':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 15)}
          <ellipse cx="180" cy="216" rx="74" ry="11" fill="#1a1917" opacity="0.12" />
          {/* Base with 4 speed buttons */}
          <ellipse cx="180" cy="204" rx="58" ry="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={150 + i * 16} y="198" width="11" height="8" rx="2" fill={i === 2 ? CORAL : SAGE_SOFT} stroke={INK} strokeWidth="1.6" />
          ))}
          <rect x="171" y="146" width="18" height="54" fill="#d3d9df" stroke={INK} strokeWidth="2.8" />
          {/* Cage & spinning blades */}
          <circle cx="180" cy="96" r="64" fill={CREAM} stroke={INK} strokeWidth="3" />
          <g transform="translate(180, 96)">
            <ellipse cy="-32" rx="15" ry="26" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
            <ellipse cy="32" rx="15" ry="26" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
            <ellipse cx="-32" rx="26" ry="15" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
            <ellipse cx="32" rx="26" ry="15" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
            <circle r="13" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          </g>
          {/* Wind ribbons blowing */}
          <path d="M258 72 Q288 64 316 74 M260 98 Q294 90 326 102 M254 124 Q284 118 310 128" stroke={SAGE} strokeWidth="3.2" strokeLinecap="round" />
        </>
      );

    case 'dieu-hoa-3d':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', 16)}
          <g transform="translate(48, 44)">
            <rect width="264" height="92" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
            <line x1="10" y1="64" x2="254" y2="64" stroke="#d0d8e0" strokeWidth="2.5" />
            <rect x="20" y="72" width="224" height="12" rx="4" fill={SLATE} />
            <rect x="192" y="18" width="54" height="30" rx="6" fill="#17202a" />
            <text x="219" y="39" textAnchor="middle" fill="#63e0ff" fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="16">16°C</text>
          </g>
          {/* Frost curls */}
          <path d="M98 156 Q86 184 102 210 M148 156 Q136 186 152 212 M198 156 Q186 184 202 210 M248 156 Q236 186 252 212" stroke={BLUE} strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          <g transform="translate(232, 176)">
            <rect width="98" height="34" rx="8" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <text x="49" y="22" textAnchor="middle" fill={CORAL} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="13">42.000đ</text>
          </g>
        </>
      );

    case 'lau-cua-so-3d':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', 17)}
          <g transform="translate(74, 34)">
            <rect width="212" height="182" rx="8" fill="#7ec6ea" />
            <circle cx="158" cy="48" r="20" fill="#ffe175" />
            {/* Dusty left smudge */}
            <path d="M0 0 H126 L78 182 H0 Z" fill="#8b7a62" opacity="0.72" />
            <rect width="212" height="182" rx="8" stroke="#7d5837" strokeWidth="14" fill="none" />
            <line x1="106" y1="0" x2="106" y2="182" stroke="#7d5837" strokeWidth="8" />
            <line x1="0" y1="91" x2="212" y2="91" stroke="#7d5837" strokeWidth="8" />
          </g>
          {/* Yellow sponge + squeegee */}
          <g transform="translate(132, 114) rotate(-18)">
            <rect width="58" height="34" rx="8" fill="#f5c644" stroke={INK} strokeWidth="2.8" />
            <rect width="58" height="10" rx="4" fill={SAGE} stroke={INK} strokeWidth="2.4" />
          </g>
          <circle cx="206" cy="96" r="8" fill="#fff" stroke={BLUE} strokeWidth="2" />
          <circle cx="224" cy="118" r="6" fill="#fff" stroke={BLUE} strokeWidth="2" />
        </>
      );

    case 'pop-up-3d':
      return (
        <>
          {renderBackdrop(gameId, 'checkerDesk', 18)}
          <g transform="translate(128, 30) rotate(5)">
            <rect width="184" height="114" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <rect width="184" height="28" rx="8" fill={SLATE} stroke={INK} strokeWidth="2.5" />
            <rect x="150" y="5" width="24" height="18" rx="4" fill={CORAL} />
            <text x="162" y="19" textAnchor="middle" fill="#fff" fontWeight="700" fontSize="14">×</text>
            <text x="92" y="74" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="15">TRÚNG 1 TỶ!</text>
          </g>
          <g transform="translate(46, 94) rotate(-4)">
            <rect width="194" height="120" rx="10" fill={CREAM} stroke={INK} strokeWidth="3" />
            <rect width="194" height="30" rx="8" fill={BLUE} stroke={INK} strokeWidth="2.5" />
            <rect x="158" y="5" width="26" height="20" rx="4" fill={CORAL} />
            <text x="171" y="20" textAnchor="middle" fill="#fff" fontWeight="700" fontSize="15">×</text>
            <text x="97" y="72" textAnchor="middle" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="15">MÁY CHẬM QUÁ!</text>
            <rect x="44" y="88" width="106" height="16" rx="5" fill={AMBER_SOFT} stroke={INK} strokeWidth="1.8" />
          </g>
          <TapHand x={218} y={108} rotate={-14} />
        </>
      );

    case 'bop-bong-bong':
      return (
        <>
          {renderBackdrop(gameId, 'waterDepth', 19)}
          <rect x="58" y="34" width="244" height="182" rx="18" fill="#d9eaf5" stroke={INK} strokeWidth="3" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const cx = 100 + c * 52;
              const cy = 74 + r * 50;
              const popped = (r === 1 && c === 1) || (r === 2 && c === 2);
              const gold = r === 0 && c === 3;
              return (
                <g key={`${r}-${c}`}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={popped ? 17 : 20}
                    fill={popped ? '#b8cedb' : gold ? '#f7c844' : '#ffffff'}
                    stroke={popped ? '#6b8596' : INK}
                    strokeWidth={popped ? 2 : 2.6}
                    strokeDasharray={popped ? '4 3' : undefined}
                  />
                  {!popped && <ellipse cx={cx - 6} cy={cy - 6} rx="6" ry="3.5" transform={`rotate(-28 ${cx - 6} ${cy - 6})`} fill="#fff" />}
                </g>
              );
            }),
          )}
          <SparkStar x={256} y={48} size={8} fill={AMBER} />
        </>
      );

    case 'phim-co-asmr':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 20)}
          <rect x="42" y="66" width="276" height="128" rx="16" fill="#d4cdbf" stroke={INK} strokeWidth="3" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={`r1-${i}`} x={56 + i * 42} y="80" width="35" height="30" rx="6" fill={i === 5 ? CORAL : CREAM} stroke={INK} strokeWidth="2.4" />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={`r2-${i}`} x={64 + i * 42} y="117" width={i === 4 ? 58 : 35} height="30" rx="6" fill={i === 2 ? AMBER_SOFT : i === 4 ? SLATE : CREAM} stroke={INK} strokeWidth="2.4" />
          ))}
          <rect x="56" y="154" width="46" height="28" rx="6" fill={SAGE} stroke={INK} strokeWidth="2.4" />
          <rect x="110" y="154" width="140" height="28" rx="6" fill={CREAM} stroke={INK} strokeWidth="2.4" />
          <rect x="258" y="154" width="46" height="28" rx="6" fill={SAGE} stroke={INK} strokeWidth="2.4" />
          <path d="M164 46 Q180 30 196 46 M146 36 Q180 12 214 36" stroke={CORAL} strokeWidth="3" strokeLinecap="round" />
        </>
      );

    case 'cat-xa-phong':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 21)}
          <rect x="54" y="118" width="252" height="94" rx="14" fill={KRAFT} stroke={INK} strokeWidth="3" />
          {[0, 1, 2, 3].map((c) =>
            [0, 1].map((r) =>
              c === 3 && r === 0 ? null : (
                <g key={`${r}-${c}`} transform={`translate(${82 + c * 46}, ${86 + r * 40})`}>
                  <rect y="8" width="42" height="34" rx="5" fill="#9a82c4" stroke={INK} strokeWidth="2.2" />
                  <rect width="42" height="34" rx="5" fill="#d4c3f0" stroke={INK} strokeWidth="2.4" />
                </g>
              ),
            ),
          )}
          <g transform="translate(238, 128) rotate(22)">
            <rect y="6" width="38" height="30" rx="5" fill="#9a82c4" stroke={INK} strokeWidth="2.2" />
            <rect width="38" height="30" rx="5" fill="#d4c3f0" stroke={INK} strokeWidth="2.4" />
          </g>
          <g transform="translate(212, 34) rotate(28)">
            <polygon points="0,12 68,0 68,20 8,20" fill="#eef3f7" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <rect x="66" y="-2" width="44" height="22" rx="6" fill="#7a5130" stroke={INK} strokeWidth="2.6" />
          </g>
        </>
      );

    case 'mua-cua-so-asmr':
      return (
        <>
          {renderBackdrop(gameId, 'nightStars', 22)}
          {/* Cozy rainy window + 4 audio faders */}
          <g transform="translate(46, 30)">
            <rect width="174" height="190" rx="12" fill="#1b2b3d" stroke={INK} strokeWidth="3.2" />
            <circle cx="52" cy="126" r="24" fill="#f5b867" opacity="0.34" />
            <circle cx="128" cy="104" r="28" fill="#ffd98e" opacity="0.28" />
            <path d="M36 28 L26 56 M86 20 L76 48 M138 36 L128 64 M56 90 L46 118" stroke="#cde4f7" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
            <circle cx="94" cy="144" r="5" fill="#e8f4ff" />
            <circle cx="136" cy="72" r="4.5" fill="#e8f4ff" />
            <line x1="87" y1="0" x2="87" y2="190" stroke={INK} strokeWidth="5.5" />
          </g>
          {/* Sound mixer card on right */}
          <g transform="translate(238, 42)">
            <rect width="84" height="166" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            {[22, 42, 62].map((x, i) => (
              <g key={x}>
                <line x1={x} y1="26" x2={x} y2="140" stroke="#cfc8b8" strokeWidth="4" strokeLinecap="round" />
                <circle cx={x} cy={52 + i * 28} r="7" fill={i === 0 ? BLUE : i === 1 ? CORAL : SAGE} stroke={INK} strokeWidth="2" />
              </g>
            ))}
          </g>
        </>
      );

    case 'chuong-gio-asmr':
      return (
        <>
          {renderBackdrop(gameId, 'zenSand', 23)}
          <circle cx="132" cy="134" r="68" stroke={AMBER} strokeWidth="2" strokeDasharray="5 5" opacity="0.6" />
          {/* Wooden fish (Mõ gỗ) */}
          <g transform="translate(56, 86)">
            <path d="M10 64 C10 24, 42 10, 78 10 C118 10, 134 32, 134 62 C134 86, 108 94, 72 94 C32 94, 10 84, 10 64 Z" fill="#a8703f" stroke={INK} strokeWidth="3.2" />
            <path d="M12 62 Q58 68 96 62" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <circle cx="100" cy="61" r="7" fill={INK} />
          </g>
          {/* Brass singing bowl */}
          <g transform="translate(222, 128)">
            <path d="M0 0 H88 C86 38 66 56 44 56 C22 56 2 38 0 0 Z" fill="#e5b94c" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="44" cy="0" rx="44" ry="10" fill="#f7da7c" stroke={INK} strokeWidth="2.8" />
            <g transform="translate(60, -32) rotate(26)">
              <rect width="10" height="44" rx="4" fill="#7d4f2b" stroke={INK} strokeWidth="2.4" />
            </g>
          </g>
        </>
      );

    case 'pop-it-asmr':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 24)}
          <rect x="64" y="34" width="232" height="182" rx="28" fill={CREAM} stroke={INK} strokeWidth="3.2" />
          {[CORAL_SOFT, AMBER_SOFT, SAGE_SOFT].map((col, r) =>
            [0, 1, 2, 3].map((c) => {
              const cx = 111 + c * 46;
              const cy = 78 + r * 47;
              const lit = r === 1 && c === 2;
              const pressed = r === 0 && c === 1;
              return (
                <circle
                  key={`${r}-${c}`}
                  cx={cx}
                  cy={cy}
                  r={pressed ? 15 : 18}
                  fill={lit ? '#ffea6b' : col}
                  opacity={pressed ? 0.52 : 1}
                  stroke={lit ? CORAL : INK}
                  strokeWidth={lit ? 3.5 : 2.5}
                />
              );
            }),
          )}
          <SparkStar x={203} y={96} size={7} fill={CORAL} />
        </>
      );

    case 'squishy-asmr':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 25)}
          <ellipse cx="180" cy="198" rx="94" ry="14" fill="#1a1917" opacity="0.12" />
          {/* Squished cat bun */}
          <polygon points="114,104 124,58 162,86" fill="#f7c873" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <polygon points="246,104 236,58 198,86" fill="#f7c873" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M90 150 C90 88, 134 74, 180 74 C226 74, 270 88, 270 150 C270 192, 230 198, 180 198 C130 198, 90 192, 90 150 Z" fill="#f7c873" stroke={INK} strokeWidth="3.2" />
          <path d="M138 134 L152 140 L138 146 M222 134 L208 140 L222 146" stroke={INK} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="128" cy="156" rx="12" ry="7" fill="#f29b9b" opacity="0.8" />
          <ellipse cx="232" cy="156" rx="12" ry="7" fill="#f29b9b" opacity="0.8" />
          <path d="M168 152 Q174 160 180 152 Q186 160 192 152" stroke={INK} strokeWidth="2.8" fill="none" strokeLinecap="round" />
          {/* Finger squishing top */}
          <path d="M170 28 V76" stroke={CORAL} strokeWidth="3" strokeDasharray="4 4" />
        </>
      );

    case 'butter-slice-asmr':
      return (
        <>
          {renderBackdrop(gameId, 'kitchenTile', 26)}
          <ellipse cx="180" cy="184" rx="134" ry="32" fill={CREAM} stroke="#cfc7b4" strokeWidth="3" />
          <rect x="74" y="102" width="168" height="66" rx="10" fill="#fae48c" stroke="#c79e2d" strokeWidth="3" />
          <rect x="74" y="102" width="168" height="22" rx="8" fill="#fff5c7" />
          {/* Dashed red slice guide */}
          <line x1="196" y1="98" x2="196" y2="172" stroke={CORAL} strokeWidth="2.5" strokeDasharray="5 4" />
          {/* Sliced falling pat */}
          <g transform="translate(258, 122) rotate(18)">
            <rect width="26" height="58" rx="6" fill="#fae48c" stroke="#c79e2d" strokeWidth="2.6" />
          </g>
          <g transform="translate(222, 34) rotate(22)">
            <rect x="0" y="28" width="12" height="64" rx="5" fill="#e8edf2" stroke={INK} strokeWidth="2.6" />
            <rect x="-2" y="-10" width="16" height="42" rx="5" fill="#9c6c42" stroke={INK} strokeWidth="2.6" />
          </g>
        </>
      );

    case 'blind-box-asmr':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 27)}
          {/* Rare Secret silhouette & foil card */}
          <g transform="translate(74, 48) rotate(-10)">
            <rect width="118" height="148" rx="14" fill="#c7d5f0" stroke={INK} strokeWidth="3" />
            <rect width="118" height="28" rx="10" fill={SLATE} stroke={INK} strokeWidth="2.6" />
            <circle cx="59" cy="92" r="24" fill="#eef4ff" stroke={INK} strokeWidth="2.4" />
            <text x="59" y="101" textAnchor="middle" fill={SLATE} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="24">SSR</text>
          </g>
          <g transform="translate(154, 62) rotate(7)">
            <rect width="126" height="136" rx="14" fill={AMBER_SOFT} stroke={INK} strokeWidth="3.2" />
            <rect width="126" height="30" rx="10" fill={CORAL} stroke={INK} strokeWidth="2.8" />
            <line x1="6" y1="30" x2="120" y2="30" stroke={CREAM} strokeWidth="2.8" strokeDasharray="6 4" />
            <circle cx="63" cy="84" r="25" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <text x="63" y="94" textAnchor="middle" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="30">?</text>
          </g>
          <rect x="242" y="196" width="84" height="28" rx="8" fill={CREAM} stroke={INK} strokeWidth="2.2" />
          <text x="284" y="215" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="13">150 MÓN</text>
          <SparkStar x={66} y={56} size={9} fill={AMBER} />
          <SparkStar x={294} y={48} size={8} fill={CORAL} />
        </>
      );

    case 'chim-nhay-ong':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', 28)}
          {/* Flanged emerald pipes */}
          <rect x="224" y="-4" width="54" height="82" fill={SAGE} stroke={INK} strokeWidth="3" />
          <rect x="218" y="60" width="66" height="20" rx="3" fill="#3b8469" stroke={INK} strokeWidth="3" />
          <rect x="224" y="156" width="54" height="72" fill={SAGE} stroke={INK} strokeWidth="3" />
          <rect x="218" y="156" width="66" height="20" rx="3" fill="#3b8469" stroke={INK} strokeWidth="3" />
          {/* Ground & posts */}
          <rect x="0" y="220" width="360" height="32" fill={KRAFT} stroke={INK} strokeWidth="2.8" />
          {/* Collectible gold coin between pipes */}
          <circle cx="251" cy="118" r="14" fill="#f7c844" stroke={INK} strokeWidth="2.5" />
          <text x="251" y="123" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="12">+2</text>
          {/* Flapping bird */}
          <g transform="translate(114, 118) rotate(-12)">
            <circle r="24" fill="#f2c14e" stroke={INK} strokeWidth="3" />
            <ellipse cx="-10" cy="4" rx="13" ry="8" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <circle cx="9" cy="-6" r="8" fill="#fff" stroke={INK} strokeWidth="2.4" />
            <circle cx="12" cy="-6" r="3.4" fill={INK} />
            <polygon points="18,0 34,5 18,12" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          </g>
        </>
      );

    case 'khung-long-chrome':
      return (
        <>
          {renderBackdrop(gameId, 'zenSand', 29)}
          {/* Desert mesas & sun */}
          <circle cx="292" cy="48" r="22" fill={AMBER_SOFT} opacity="0.8" />
          <line x1="0" y1="196" x2="360" y2="196" stroke={INK} strokeWidth="3" />
          {/* T-Rex jumping */}
          <g transform="translate(64, 92)" fill={SAGE} stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
            <rect x="20" y="0" width="44" height="32" rx="4" />
            <circle cx="46" cy="12" r="3.5" fill={CREAM} stroke="none" />
            <rect x="10" y="32" width="40" height="38" rx="4" />
            <rect x="-4" y="42" width="16" height="16" rx="3" />
            <rect x="14" y="70" width="12" height="22" rx="2" />
            <rect x="34" y="70" width="12" height="14" rx="2" />
          </g>
          {/* Saguaro cactus */}
          <g transform="translate(216, 130)" fill={SAGE} stroke={INK} strokeWidth="2.4">
            <rect x="14" y="0" width="16" height="66" rx="4" />
            <rect x="0" y="20" width="14" height="10" rx="3" />
            <rect x="0" y="8" width="10" height="16" rx="3" />
            <rect x="30" y="28" width="14" height="10" rx="3" />
            <rect x="34" y="14" width="10" height="18" rx="3" />
          </g>
          {/* Pterodactyl + Amber gem */}
          <g transform="translate(274, 62)">
            <polygon points="0,12 18,4 28,12 14,18" fill={VIOLET} stroke={INK} strokeWidth="2" />
            <polygon points="10,8 2,-6 18,4" fill={VIOLET_SOFT} stroke={INK} strokeWidth="2" />
          </g>
          <polygon points="172,72 184,84 172,96 160,84" fill={AMBER} stroke={INK} strokeWidth="2.4" />
        </>
      );

    case 'ban-phao-thun':
      return (
        <>
          {renderBackdrop(gameId, 'arcadeCourt', 40)}
          <g transform="translate(100, 150)">
            <path d="M-10 70 L0 0 L10 70" stroke="#5c4033" strokeWidth="6" strokeLinecap="round" fill="none" />
            <line x1="-24" y1="20" x2="0" y2="10" stroke={INK} strokeWidth="3" />
            <line x1="24" y1="20" x2="0" y2="10" stroke={INK} strokeWidth="3" />
            <circle cx="0" cy="14" r="10" fill={CORAL} stroke={INK} strokeWidth="2.5" />
          </g>
          <g transform="translate(260, 110)">
            <rect width="36" height="72" rx="6" fill="#c76b5c" stroke={INK} strokeWidth="2.6" />
            <rect x="40" y="-12" width="36" height="84" rx="6" fill="#52796f" stroke={INK} strokeWidth="2.6" />
          </g>
          <SparkStar x={230} y={64} size={8} fill={AMBER} />
        </>
      );

    case 'dap-chu-chuot':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 41)}
          <g transform="translate(70, 70)">
            {[0, 1, 2].map((i) => (
              <g key={i} transform={`translate(${i * 80}, 60)`}>
                <ellipse rx="30" ry="14" fill="#3a2718" stroke={INK} strokeWidth="2.6" />
                {i === 1 && (
                  <circle cx="0" cy="-16" r="16" fill="#f7c844" stroke={INK} strokeWidth="2.4" />
                )}
              </g>
            ))}
          </g>
        </>
      );

    case 'piano-tiles':
      return (
        <>
          {renderBackdrop(gameId, 'notebook', 42)}
          <g transform="translate(110, 30)">
            <rect width="140" height="190" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
            {[0, 1, 2, 3].map((col) => (
              <line key={col} x1={35 + col * 35} y1="0" x2={35 + col * 35} y2="190" stroke="#e1dacb" strokeWidth="2" />
            ))}
            <rect x="70" y="40" width="35" height="50" rx="6" fill={INK} />
            <rect x="35" y="110" width="35" height="50" rx="6" fill={INK} />
          </g>
        </>
      );

    case 'lat-hinh-sieu-toc':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 43)}
          <g transform="translate(100, 50)">
            <rect width="64" height="64" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <text x="32" y="42" textAnchor="middle" fontSize="30">🐱</text>
            <rect x="96" y="50" width="64" height="64" rx="10" fill={SLATE} stroke={INK} strokeWidth="2.6" />
            <text x="128" y="92" textAnchor="middle" fill="#fff" fontFamily="Bricolage Grotesque" fontSize="28">?</text>
          </g>
        </>
      );

    case 'may-quay-slot':
      return (
        <>
          {renderBackdrop(gameId, 'radialStudio', 44)}
          <g transform="translate(80, 70)">
            <rect width="200" height="110" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <rect x="20" y="25" width="50" height="60" rx="6" fill="#fff" stroke={INK} strokeWidth="2.2" />
            <text x="45" y="65" textAnchor="middle" fontSize="32">💎</text>
            <rect x="75" y="25" width="50" height="60" rx="6" fill="#fff" stroke={INK} strokeWidth="2.2" />
            <text x="100" y="65" textAnchor="middle" fontSize="32">💎</text>
            <rect x="130" y="25" width="50" height="60" rx="6" fill="#fff" stroke={INK} strokeWidth="2.2" />
            <text x="155" y="65" textAnchor="middle" fontSize="32">💎</text>
          </g>
        </>
      );

    case 'doi-mau-xoay':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', 45)}
          <g transform="translate(180, 125)">
            <circle r="60" fill="none" stroke={CORAL} strokeWidth="10" />
            <circle r="60" fill="none" stroke={BLUE} strokeWidth="10" strokeDasharray="94 188" />
            <circle cx="0" cy="-60" r="12" fill={CORAL} stroke={INK} strokeWidth="2.4" />
          </g>
        </>
      );

    case 'phi-thuyen-giay':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', 46)}
          <g transform="translate(160, 110) rotate(-15)">
            <polygon points="0,-40 30,20 -10,10 -30,20" fill={CREAM} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          </g>
          <SparkStar x={280} y={70} size={9} fill={AMBER} />
        </>
      );

    case 'vuon-cat-zen':
      return (
        <>
          {renderBackdrop(gameId, 'zenSand', 47)}
          <g fill="none" stroke="#7a5c3b" strokeWidth="3" opacity="0.5">
            <path d="M40 80 Q180 30 320 80" />
            <path d="M40 120 Q180 70 320 120" />
            <path d="M40 160 Q180 110 320 160" />
          </g>
          <circle cx="200" cy="120" r="22" fill="#8b877f" stroke={INK} strokeWidth="2.6" />
        </>
      );

    case 'ban-bong-nuoc':
      return (
        <>
          {renderBackdrop(gameId, 'waterDepth', 48)}
          <g transform="translate(90, 60)">
            {[CORAL, BLUE, AMBER].map((col, i) => (
              <circle key={i} cx={i * 60} cy={30 + (i % 2) * 40} r="24" fill={col} stroke={INK} strokeWidth="2.6" />
            ))}
          </g>
        </>
      );

    case 'xep-tang-nha':
      return (
        <>
          {renderBackdrop(gameId, 'checkerDesk', 49)}
          <g transform="translate(110, 60)">
            <rect x="0" y="100" width="140" height="30" rx="6" fill="#2c3a4b" stroke={INK} strokeWidth="2.6" />
            <rect x="20" y="70" width="100" height="30" rx="6" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <rect x="40" y="40" width="80" height="30" rx="6" fill={BLUE} stroke={INK} strokeWidth="2.6" />
            <rect x="10" y="10" width="90" height="30" rx="6" fill={AMBER} stroke={INK} strokeWidth="2.6" />
          </g>
        </>
      );

    default:
      return null;
  }
}
