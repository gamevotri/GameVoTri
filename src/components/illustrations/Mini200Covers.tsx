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
  type BackdropTheme,
} from './bgSystem';

const THEMES: BackdropTheme[] = [
  'blueprint',
  'warmPaper',
  'pastelPop',
  'arcadeCourt',
  'checkerDesk',
  'notebook',
  'woodTable',
  'radialStudio',
  'skyHorizon',
  'waterDepth',
  'nightStars',
  'darkNeon',
  'zenSand',
  'kitchenTile',
];

export function renderMini200Cover(num: number): ReactNode {
  const id = `m-${String(num).padStart(3, '0')}`;
  const seed = 200 + num;
  const theme =
    num === 164 || num === 165 || num === 193
      ? 'nightStars'
      : num === 133 || num === 130 || num === 174
        ? 'waterDepth'
        : num === 149 || num === 157 || num === 170
          ? 'notebook'
          : num === 124 || num === 125 || num === 138 || num === 139
            ? 'woodTable'
            : num === 126 || num === 186
              ? 'skyHorizon'
              : THEMES[(num * 3) % THEMES.length];

  const renderScene = (): ReactNode => {
    switch (num) {
      case 101: // Quick Draw
        return (
          <>
            <rect x="64" y="34" width="232" height="182" rx="16" fill="#f7cf48" stroke={INK} strokeWidth="3" />
            <polygon points="188,60 156,118 180,118 170,168 206,108 182,108" fill={CORAL} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <text x="180" y="196" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="15">CHẠM NGAY!</text>
          </>
        );

      case 102: // Tap the Beat
        return (
          <>
            <circle cx="180" cy="125" r="76" fill="none" stroke={VIOLET_SOFT} strokeWidth="6" />
            <circle cx="180" cy="125" r="52" fill={CREAM} stroke={INK} strokeWidth="3" />
            <circle cx="180" cy="125" r="32" fill={VIOLET} stroke={INK} strokeWidth="2.4" />
            <text x="180" y="131" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="14">NHỊP</text>
          </>
        );

      case 103: // Color Signal
        return (
          <>
            <rect x="112" y="26" width="136" height="44" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <circle cx="144" cy="48" r="12" fill={CORAL} stroke={INK} strokeWidth="2" />
            <text x="196" y="54" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="16">CAM</text>
            <circle cx="180" cy="144" r="52" fill="#e67830" stroke={INK} strokeWidth="3" />
            <TapHand x={190} y={160} rotate={-12} />
          </>
        );

      case 104: // Blink Blink
        return (
          <>
            <g transform="translate(90, 36)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => {
                  const lit = (r === 0 && c === 1) || (r === 1 && c === 3) || (r === 2 && c === 0) || (r === 3 && c === 2);
                  return <rect key={`${r}-${c}`} x={c * 46} y={r * 46} width="40" height="40" rx="8" fill={lit ? '#ffdf4d' : SLATE} stroke={INK} strokeWidth="2.2" />;
                }),
              )}
            </g>
          </>
        );

      case 105: // Fast Fingers
        return (
          <>
            <circle cx="180" cy="134" r="64" fill={CORAL} stroke={INK} strokeWidth="3.4" />
            <text x="180" y="144" textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="34">68</text>
            <rect x="136" y="26" width="88" height="28" rx="8" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <text x="180" y="45" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="13">10.0s</text>
          </>
        );

      case 106: // Don't Touch Blue
        return (
          <>
            <g transform="translate(96, 40)">
              {[CORAL, BLUE, SAGE, AMBER, CORAL, BLUE, SAGE, AMBER, CORAL].map((col, i) => {
                const isBlue = col === BLUE;
                const x = (i % 3) * 58;
                const y = Math.floor(i / 3) * 58;
                return (
                  <g key={i} transform={`translate(${x}, ${y})`}>
                    <rect width="50" height="50" rx="9" fill={col} stroke={INK} strokeWidth="2.4" />
                    {isBlue && <path d="M16 16 L34 34 M34 16 L16 34" stroke={CREAM} strokeWidth="4" strokeLinecap="round" />}
                  </g>
                );
              })}
            </g>
          </>
        );

      case 107: // Red Light
        return (
          <>
            <rect x="140" y="26" width="80" height="148" rx="16" fill={SLATE} stroke={INK} strokeWidth="3" />
            <circle cx="180" cy="68" r="24" fill={CORAL} stroke={INK} strokeWidth="2.5" />
            <circle cx="180" cy="132" r="24" fill={SAGE} stroke={INK} strokeWidth="2.5" opacity="0.45" />
            <text x="180" y="210" textAnchor="middle" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="16">ĐỨNG IM!</text>
          </>
        );

      case 108: // Tiny Reflex
        return (
          <>
            <rect x="52" y="34" width="256" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <circle cx="242" cy="84" r="30" fill="none" stroke={CORAL} strokeWidth="2" strokeDasharray="5 4" />
            <circle cx="242" cy="84" r="10" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <line x1="242" y1="46" x2="242" y2="68" stroke={INK} strokeWidth="2" />
            <line x1="242" y1="100" x2="242" y2="122" stroke={INK} strokeWidth="2" />
            <line x1="204" y1="84" x2="226" y2="84" stroke={INK} strokeWidth="2" />
            <line x1="258" y1="84" x2="280" y2="84" stroke={INK} strokeWidth="2" />
          </>
        );

      case 109: // Follow Me
        return (
          <>
            <g transform="translate(106, 52)">
              <rect x="0" y="0" width="68" height="68" rx="12" fill={CORAL} stroke={INK} strokeWidth="2.8" />
              <rect x="80" y="0" width="68" height="68" rx="12" fill="#ffe169" stroke={CORAL} strokeWidth="3.5" />
              <rect x="0" y="80" width="68" height="68" rx="12" fill={SAGE} stroke={INK} strokeWidth="2.8" />
              <rect x="80" y="80" width="68" height="68" rx="12" fill={BLUE} stroke={INK} strokeWidth="2.8" />
              <SparkStar x={114} y={34} size={9} fill="#fff" />
            </g>
          </>
        );

      case 110: // Instant Match
        return (
          <>
            <g transform="translate(144, 28)">
              <rect width="72" height="72" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.8" />
              <polygon points="36,14 58,28 58,48 36,60 14,48 14,28" fill={BLUE} stroke={INK} strokeWidth="2.2" />
            </g>
            {[0, 1, 2].map((i) => (
              <g key={i} transform={`translate(${66 + i * 82}, 134)`}>
                <rect width="64" height="64" rx="10" fill={CREAM} stroke={i === 1 ? SAGE : INK} strokeWidth={i === 1 ? 3.2 : 2.4} />
                {i === 0 && <circle cx="32" cy="32" r="16" fill={CORAL} />}
                {i === 1 && <polygon points="32,14 50,24 50,42 32,52 14,42 14,24" fill={BLUE} stroke={INK} strokeWidth="2" />}
                {i === 2 && <rect x="16" y="16" width="32" height="32" fill={AMBER} />}
              </g>
            ))}
          </>
        );

      case 111: // Flash Count
        return (
          <>
            <rect x="122" y="34" width="116" height="108" rx="16" fill="#ffdf59" stroke={INK} strokeWidth="3" />
            <SparkStar x={180} y={88} size={18} fill={CREAM} />
            <path d="M98 62 L82 48 M262 62 L278 48 M98 114 L82 128 M262 114 L278 128" stroke={AMBER} strokeWidth="3.5" strokeLinecap="round" />
            {['4', '5', '6'].map((n, i) => (
              <g key={n} transform={`translate(${88 + i * 64}, 164)`}>
                <rect width="54" height="42" rx="9" fill={i === 1 ? SAGE_SOFT : CREAM} stroke={INK} strokeWidth="2.4" />
                <text x="27" y="27" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">{n}</text>
              </g>
            ))}
          </>
        );

      case 112: // Tap or Skip
        return (
          <>
            <g transform="translate(54, 52)">
              <rect width="116" height="146" rx="14" fill={CREAM} stroke={SAGE} strokeWidth="3" />
              <circle cx="58" cy="60" r="28" fill={SAGE} stroke={INK} strokeWidth="2.4" />
              <text x="58" y="124" textAnchor="middle" fill={SAGE} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="16">CHẠM!</text>
            </g>
            <g transform="translate(190, 52)">
              <rect width="116" height="146" rx="14" fill={CREAM} stroke={CORAL} strokeWidth="3" />
              <rect x="30" y="32" width="56" height="56" rx="8" fill={CORAL} stroke={INK} strokeWidth="2.4" />
              <text x="58" y="124" textAnchor="middle" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="16">BỎ QUA</text>
            </g>
          </>
        );

      case 113: // Fast Switch
        return (
          <>
            <circle cx="180" cy="96" r="54" fill={CREAM} stroke={INK} strokeWidth="3" />
            <path d="M150 96 H208 M186 74 L208 96 L186 118" stroke={CORAL} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            {['←', '↑', '↓', '→'].map((a, i) => (
              <g key={a} transform={`translate(${66 + i * 60}, 170)`}>
                <rect width="48" height="44" rx="9" fill={i === 3 ? CORAL_SOFT : CREAM} stroke={INK} strokeWidth="2.4" />
                <text x="24" y="30" textAnchor="middle" fill={INK} fontWeight="700" fontSize="22">{a}</text>
              </g>
            ))}
          </>
        );

      case 114: // Catch the Dot
        return (
          <>
            <rect x="50" y="34" width="260" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <path d="M84 168 C132 72, 206 168, 254 84" stroke={ROSE} strokeWidth="4" strokeDasharray="6 5" fill="none" />
            <circle cx="254" cy="84" r="18" fill={ROSE} stroke={INK} strokeWidth="2.8" />
            <TapHand x={260} y={96} rotate={-14} />
          </>
        );

      case 115: // Stop & Go
        return (
          <>
            <rect x="44" y="76" width="272" height="44" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
            <rect x="52" y="84" width="164" height="28" rx="8" fill={SAGE} />
            <circle cx="216" cy="98" r="18" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            <rect x="114" y="148" width="132" height="44" rx="12" fill={SAGE} stroke={INK} strokeWidth="2.8" />
            <text x="180" y="176" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="15">GIỮ ĐỂ CHẠY</text>
          </>
        );

      case 116: // Which One First
        return (
          <>
            <g transform="translate(56, 62)">
              <rect width="110" height="126" rx="14" fill={CREAM} stroke={SAGE} strokeWidth="3" />
              <circle cx="55" cy="54" r="24" fill="#ffe159" stroke={INK} strokeWidth="2.6" />
              <text x="55" y="106" textAnchor="middle" fill={SAGE} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="15">1st</text>
            </g>
            <g transform="translate(194, 62)">
              <rect width="110" height="126" rx="14" fill={CREAM} stroke={INK} strokeWidth="2.6" />
              <circle cx="55" cy="54" r="24" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" opacity="0.6" />
              <text x="55" y="106" textAnchor="middle" fill={SLATE} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="15">2nd</text>
            </g>
          </>
        );

      case 117: // Tiny Target
        return (
          <>
            <circle cx="180" cy="125" r="74" fill={CREAM} stroke={INK} strokeWidth="2.8" opacity="0.45" />
            <circle cx="180" cy="125" r="44" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <circle cx="180" cy="125" r="26" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <circle cx="180" cy="125" r="9" fill={CREAM} />
            <path d="M238 66 L192 112" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
            <polygon points="238,66 254,54 246,74" fill={AMBER} stroke={INK} strokeWidth="2" />
          </>
        );

      case 118: // Double Tap
        return (
          <>
            <circle cx="180" cy="125" r="66" fill="none" stroke={CORAL} strokeWidth="3" strokeDasharray="6 5" />
            <circle cx="180" cy="125" r="46" fill={CORAL} stroke={INK} strokeWidth="3" />
            <text x="180" y="133" textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="22">×2 TAP</text>
            <TapHand x={198} y={144} rotate={-14} />
          </>
        );

      case 119: // Quick Sequence
        return (
          <>
            <rect x="40" y="80" width="280" height="88" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            {['←', '↑', '→', '↓'].map((a, i) => (
              <g key={a} transform={`translate(${54 + i * 66}, 96)`}>
                <rect width="54" height="56" rx="10" fill={i < 2 ? SAGE_SOFT : i === 2 ? AMBER_SOFT : '#eae4d7'} stroke={INK} strokeWidth="2.4" />
                <text x="27" y="37" textAnchor="middle" fill={INK} fontWeight="700" fontSize="24">{a}</text>
              </g>
            ))}
          </>
        );

      case 120: // Wait for It
        return (
          <>
            <circle cx="180" cy="125" r="68" fill={CREAM} stroke={INK} strokeWidth="3.2" />
            <path d="M180 57 A68 68 0 0 1 248 125 L180 125 Z" fill={SAGE_SOFT} opacity="0.6" />
            <line x1="180" y1="125" x2="180" y2="76" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <line x1="180" y1="125" x2="218" y2="125" stroke={SAGE} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="180" cy="125" r="7" fill={INK} />
          </>
        );

      case 121: // Ball Balance
        return (
          <>
            <polygon points="164,196 180,158 196,196" fill={SLATE} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <g transform="rotate(-11 180 154)">
              <rect x="64" y="142" width="232" height="18" rx="6" fill={KRAFT} stroke={INK} strokeWidth="2.8" />
              <circle cx="152" cy="124" r="18" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            </g>
          </>
        );

      case 122: // Gravity Flip
        return (
          <>
            <rect x="44" y="34" width="272" height="22" rx="6" fill={SLATE} />
            <rect x="44" y="194" width="272" height="22" rx="6" fill={SLATE} />
            <rect x="164" y="56" width="26" height="62" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.2" />
            <rect x="234" y="132" width="26" height="62" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.2" />
            <path d="M84 176 L138 76 L204 176" stroke={BLUE} strokeWidth="3.5" strokeDasharray="6 5" fill="none" />
            <circle cx="138" cy="76" r="14" fill={BLUE} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 123: // Pendulum
        return (
          <>
            <line x1="180" y1="24" x2="128" y2="122" stroke={INK} strokeWidth="3" />
            <circle cx="180" cy="24" r="7" fill={INK} />
            <path d="M104 106 Q180 162 256 106" stroke={INK} strokeWidth="2" strokeDasharray="5 4" fill="none" />
            <circle cx="128" cy="122" r="18" fill={AMBER} stroke={INK} strokeWidth="2.6" />
            <ellipse cx="180" cy="202" rx="54" ry="12" fill={SAGE_SOFT} stroke={SAGE} strokeWidth="2.8" />
          </>
        );

      case 124: // Stack It
        return (
          <>
            <rect x="92" y="182" width="176" height="26" rx="5" fill={BLUE} stroke={INK} strokeWidth="2.5" />
            <rect x="102" y="152" width="154" height="26" rx="5" fill={SAGE} stroke={INK} strokeWidth="2.5" />
            <rect x="114" y="122" width="132" height="26" rx="5" fill={AMBER} stroke={INK} strokeWidth="2.5" />
            <rect x="128" y="92" width="108" height="26" rx="5" fill={CORAL} stroke={INK} strokeWidth="2.5" />
            <rect x="148" y="48" width="104" height="24" rx="5" fill={VIOLET_SOFT} stroke={INK} strokeWidth="2.5" />
            <path d="M118 60 H142" stroke={INK} strokeWidth="2.5" strokeDasharray="4 4" />
          </>
        );

      case 125: // Domino Drop
        return (
          <>
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x={68 + i * 44} y="74" width="24" height="94" rx="5" fill={CREAM} stroke={INK} strokeWidth="2.6" transform={`rotate(${i === 0 ? 30 : i === 1 ? 15 : 0} ${80 + i * 44} 168)`} />
            ))}
          </>
        );

      case 126: // Balloon Float
        return (
          <>
            <rect x="208" y="46" width="94" height="20" rx="6" fill={SLATE} />
            <rect x="64" y="176" width="104" height="20" rx="6" fill={SLATE} />
            <ellipse cx="148" cy="112" rx="28" ry="34" fill={CORAL} stroke={INK} strokeWidth="2.8" />
            <path d="M148 146 Q140 166 152 184" stroke={INK} strokeWidth="2.2" fill="none" />
          </>
        );

      case 127: // Magnet Mania
        return (
          <>
            <circle cx="236" cy="136" r="44" fill="#dcebe1" stroke={SAGE} strokeWidth="3" strokeDasharray="6 4" />
            <path d="M84 82 H122 A34 34 0 0 1 122 150 H84" fill="none" stroke={CORAL} strokeWidth="22" strokeLinecap="butt" />
            <rect x="74" y="71" width="18" height="22" fill="#d9dfe6" stroke={INK} strokeWidth="2" />
            <rect x="74" y="139" width="18" height="22" fill="#d9dfe6" stroke={INK} strokeWidth="2" />
            {[
              [224, 122],
              [250, 134],
              [232, 152],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="9" fill={SLATE} stroke={INK} strokeWidth="2" />
            ))}
          </>
        );

      case 128: // Tiny Cannon
        return (
          <>
            <rect x="172" y="124" width="22" height="74" rx="4" fill="#8b949e" stroke={INK} strokeWidth="2.6" />
            <path d="M88 156 Q178 46 274 146" stroke={CORAL} strokeWidth="3" strokeDasharray="6 5" fill="none" />
            <circle cx="282" cy="154" r="24" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <circle cx="282" cy="154" r="12" fill={CORAL} />
            <g transform="translate(68, 166) rotate(-32)">
              <rect x="-12" y="-12" width="52" height="24" rx="6" fill={SLATE} stroke={INK} strokeWidth="2.6" />
            </g>
            <circle cx="72" cy="186" r="14" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 129: // Swing Shot
        return (
          <>
            <rect x="234" y="42" width="64" height="58" rx="6" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <rect x="220" y="96" width="54" height="10" rx="5" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <line x1="126" y1="24" x2="96" y2="118" stroke={INK} strokeWidth="3" />
            <circle cx="96" cy="118" r="18" fill="#e87a2e" stroke={INK} strokeWidth="2.6" />
            <path d="M114 108 Q176 46 242 86" stroke={AMBER} strokeWidth="3" strokeDasharray="5 4" fill="none" />
          </>
        );

      case 130: // Water Drop
        return (
          <>
            <path d="M142 54 C142 54 128 74 128 84 A14 14 0 0 0 156 84 C156 74 142 54 142 54 Z" fill={BLUE} stroke={INK} strokeWidth="2.4" />
            <path d="M212 88 C212 88 198 108 198 118 A14 14 0 0 0 226 118 C226 108 212 88 212 88 Z" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
            <polygon points="142,150 218,150 206,206 154,206" fill="#d9f0fc" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <rect x="155" y="182" width="50" height="20" fill={BLUE} opacity="0.7" />
          </>
        );

      case 131: // Rolling Ring
        return (
          <>
            <path d="M24 166 Q104 114 180 158 T336 146" stroke={SAGE} strokeWidth="10" strokeLinecap="round" fill="none" />
            <circle cx="136" cy="108" r="26" fill="none" stroke={AMBER} strokeWidth="10" />
            <circle cx="136" cy="108" r="26" fill="none" stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 132: // Box Balance
        return (
          <>
            <polygon points="164,204 180,174 196,204" fill={SLATE} stroke={INK} strokeWidth="2.5" />
            <g transform="rotate(-6 180 170)">
              <rect x="76" y="158" width="208" height="16" rx="5" fill={KRAFT} stroke={INK} strokeWidth="2.8" />
              <rect x="116" y="116" width="40" height="40" rx="5" fill={CORAL} stroke={INK} strokeWidth="2.4" />
              <rect x="166" y="116" width="40" height="40" rx="5" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
              <rect x="142" y="74" width="40" height="40" rx="5" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
            </g>
          </>
        );

      case 133: // Bubble Physics
        return (
          <>
            {[
              [116, 102, 34],
              [216, 86, 26],
              [184, 152, 42],
              [266, 158, 22],
            ].map(([x, y, r], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r={r} fill="#ffffff" opacity="0.72" stroke={BLUE} strokeWidth="2.6" />
                <ellipse cx={x - r * 0.35} cy={y - r * 0.35} rx={r * 0.28} ry={r * 0.14} transform={`rotate(-30 ${x - r * 0.35} ${y - r * 0.35})`} fill="#fff" />
              </g>
            ))}
          </>
        );

      case 134: // Spring Bounce
        return (
          <>
            <circle cx="180" cy="56" r="24" fill="none" stroke={AMBER} strokeWidth="6" />
            <circle cx="180" cy="116" r="16" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <polyline points="154,154 206,164 154,174 206,184 154,194 206,204" stroke={SLATE} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );

      case 135: // Gravity Maze
        return (
          <>
            <rect x="94" y="34" width="172" height="172" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" transform="rotate(8 180 120)" />
            <path d="M114 94 H210 M152 150 H246" stroke={INK} strokeWidth="8" strokeLinecap="round" transform="rotate(8 180 120)" />
            <circle cx="216" cy="126" r="12" fill={BLUE} stroke={INK} strokeWidth="2.4" />
            <rect x="208" y="162" width="22" height="22" rx="4" fill={SAGE} stroke={INK} strokeWidth="2" />
          </>
        );

      case 136: // Pendulum Swing
        return (
          <>
            <line x1="180" y1="26" x2="246" y2="144" stroke={INK} strokeWidth="3" />
            <path d="M98 144 A126 126 0 0 0 262 144" stroke={BLUE} strokeWidth="3" strokeDasharray="6 5" fill="none" />
            <circle cx="246" cy="144" r="22" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
          </>
        );

      case 137: // Magnetic Balls
        return (
          <>
            <circle cx="180" cy="125" r="22" fill="none" stroke={CORAL} strokeWidth="3" strokeDasharray="5 4" />
            <circle cx="180" cy="125" r="8" fill={CORAL} />
            {[0, 60, 120, 180, 240, 300].map((deg, i) => (
              <circle
                key={deg}
                cx={180 + Math.cos((deg * Math.PI) / 180) * 58}
                cy={125 + Math.sin((deg * Math.PI) / 180) * 58}
                r="13"
                fill={[BLUE, SAGE, AMBER, VIOLET, ROSE, TEAL][i]}
                stroke={INK}
                strokeWidth="2.4"
              />
            ))}
          </>
        );

      case 138: // Rolling Dice
        return (
          <>
            <rect x="52" y="34" width="256" height="182" rx="16" fill={SAGE} stroke={INK} strokeWidth="3" />
            {[
              [88, 92, -12, '6'],
              [154, 72, 6, '4'],
              [216, 108, 16, '5'],
            ].map(([x, y, rot, n], i) => (
              <g key={i} transform={`translate(${x}, ${y}) rotate(${rot})`}>
                <rect width="58" height="58" rx="11" fill={CREAM} stroke={INK} strokeWidth="2.6" />
                <text x="29" y="38" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="24">{n}</text>
              </g>
            ))}
          </>
        );

      case 139: // Tiny Seesaw
        return (
          <>
            <polygon points="164,196 180,158 196,196" fill={SLATE} stroke={INK} strokeWidth="2.6" />
            <rect x="64" y="144" width="232" height="16" rx="6" fill={KRAFT} stroke={INK} strokeWidth="2.8" />
            <rect x="86" y="106" width="38" height="38" rx="6" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <rect x="236" y="106" width="38" height="38" rx="6" fill={BLUE} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 140: // Chain Reaction
        return (
          <>
            <circle cx="148" cy="126" r="54" fill={AMBER_SOFT} opacity="0.45" stroke={CORAL} strokeWidth="3" />
            <circle cx="212" cy="106" r="40" fill={CORAL_SOFT} opacity="0.55" stroke={CORAL} strokeWidth="3" />
            <circle cx="192" cy="164" r="32" fill={BLUE_SOFT} opacity="0.55" stroke={BLUE} strokeWidth="2.6" />
            <SparkStar x={148} y={126} size={9} fill={CORAL} />
          </>
        );

      case 141: // Spot the Shadow
        return (
          <>
            <path d="M144 92 L152 46 L170 66 L180 40 L190 66 L208 46 L216 92 Z" fill={INK} />
            {[0, 1, 2].map((i) => (
              <rect key={i} x={68 + i * 78} y="132" width="66" height="66" rx="10" fill={i === 1 ? AMBER_SOFT : CREAM} stroke={INK} strokeWidth="2.6" />
            ))}
            <path d="M158 178 L164 150 L174 162 L180 144 L186 162 L196 150 L202 178 Z" fill={CORAL} stroke={INK} strokeWidth="2" />
          </>
        );

      case 142: // Hidden Number
        return (
          <>
            <rect x="74" y="34" width="212" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => {
                const odd = r === 1 && c === 2;
                return (
                  <g key={`${r}-${c}`}>
                    {odd && <circle cx={106 + c * 48} cy={74 + r * 52} r="19" fill={AMBER_SOFT} stroke={CORAL} strokeWidth="2.6" />}
                    <text x={106 + c * 48} y={82 + r * 52} textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="22">
                      {odd ? '3' : '8'}
                    </text>
                  </g>
                );
              }),
            )}
          </>
        );

      case 143: // Color Sequence
        return (
          <>
            {[CORAL, BLUE, AMBER, SAGE].map((c, i) => (
              <g key={c} transform={`translate(${44 + i * 72}, 86)`}>
                <circle cx="28" cy="28" r="26" fill={c} stroke={INK} strokeWidth={i < 2 ? 3.4 : 2.2} />
                <text x="28" y="80" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="14">{i + 1}</text>
              </g>
            ))}
          </>
        );

      case 144: // Shape Sequence
        return (
          <>
            <rect x="46" y="74" width="268" height="102" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <polygon points="94,98 118,144 70,144" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <circle cx="180" cy="122" r="24" fill={BLUE} stroke={INK} strokeWidth="2.4" />
            <rect x="242" y="98" width="44" height="44" rx="6" fill={AMBER} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 145: // Find the Center
        return (
          <>
            <circle cx="180" cy="125" r="76" fill={CREAM} stroke={INK} strokeWidth="3" />
            <line x1="180" y1="36" x2="180" y2="214" stroke={BLUE} strokeWidth="2" strokeDasharray="5 5" />
            <line x1="90" y1="125" x2="270" y2="125" stroke={BLUE} strokeWidth="2" strokeDasharray="5 5" />
            <circle cx="180" cy="125" r="8" fill={CORAL} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 146: // Count the Dots
        return (
          <>
            <rect x="64" y="34" width="232" height="122" rx="14" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            {[
              [98, 66],
              [142, 82],
              [198, 62],
              [248, 86],
              [122, 122],
              [176, 126],
              [232, 124],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="11" fill={SAGE} stroke={INK} strokeWidth="2.2" />
            ))}
            <text x="180" y="196" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="20">6 · 7 · 8</text>
          </>
        );

      case 147: // Which Is Different
        return (
          <>
            <g transform="translate(96, 40)">
              {[0, 1, 2].map((r) =>
                [0, 1, 2].map((c) => {
                  const odd = r === 2 && c === 0;
                  return (
                    <g key={`${r}-${c}`} transform={`translate(${c * 58 + 26}, ${r * 58 + 26}) rotate(${odd ? 135 : 45})`}>
                      <rect x="-20" y="-20" width="40" height="40" rx="6" fill={odd ? CORAL : BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
                    </g>
                  );
                }),
              )}
            </g>
          </>
        );

      case 148: // Broken Pattern
        return (
          <>
            <g transform="translate(88, 34)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => {
                  const broken = r === 1 && c === 2;
                  const fill = broken ? CORAL : (r + c) % 2 === 0 ? CREAM : SLATE;
                  return <rect key={`${r}-${c}`} x={c * 46} y={r * 46} width="40" height="40" rx="6" fill={fill} stroke={INK} strokeWidth="2.2" />;
                }),
              )}
            </g>
          </>
        );

      case 149: // Tiny Sudoku
        return (
          <>
            <g transform="translate(88, 34)">
              <rect width="184" height="184" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
              <line x1="92" y1="0" x2="92" y2="184" stroke={INK} strokeWidth="3" />
              <line x1="0" y1="92" x2="184" y2="92" stroke={INK} strokeWidth="3" />
              {[
                ['1', 23, 30],
                ['2', 69, 30],
                ['3', 115, 30],
                ['4', 161, 30],
                ['3', 23, 76],
                ['4', 69, 76],
                ['2', 115, 122],
                ['1', 161, 168],
              ].map(([t, x, y], i) => (
                <text key={i} x={x as number} y={y as number} textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="22">{t}</text>
              ))}
            </g>
          </>
        );

      case 150: // Number Pair
        return (
          <>
            <rect x="116" y="26" width="128" height="36" rx="9" fill={SAGE} stroke={INK} strokeWidth="2.4" />
            <text x="180" y="50" textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="16">TỔNG = 10</text>
            {[
              ['3', true],
              ['5', false],
              ['7', true],
              ['4', false],
            ].map(([n, hi], i) => (
              <g key={i} transform={`translate(${44 + i * 72}, 102)`}>
                <rect width="58" height="72" rx="10" fill={hi ? AMBER_SOFT : CREAM} stroke={INK} strokeWidth="2.8" />
                <text x="29" y="46" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="26">{n}</text>
              </g>
            ))}
          </>
        );

      case 151: // Hidden Object
        return (
          <>
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => {
                const cx = 86 + c * 62;
                const cy = 62 + r * 62;
                return r === 1 && c === 2 ? (
                  <SparkStar key={`${r}-${c}`} x={cx} y={cy} size={18} fill={AMBER} />
                ) : (
                  <circle key={`${r}-${c}`} cx={cx} cy={cy} r="16" fill={BLUE_SOFT} stroke={INK} strokeWidth="2" opacity="0.65" />
                );
              }),
            )}
          </>
        );

      case 152: // Shape Rotation
        return (
          <>
            <path d="M90 84 H116 V136 H148 V162 H90 Z" fill={BLUE} stroke={INK} strokeWidth="2.6" />
            <path d="M168 88 Q198 70 218 96" stroke={CORAL} strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <text x="192" y="70" textAnchor="middle" fill={CORAL} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="14">90°↻</text>
            <path d="M220 104 H284 V130 H246 V162 H220 Z" fill={SAGE} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 153: // Same or Not
        return (
          <>
            <g transform="translate(54, 68)">
              <rect width="98" height="98" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.6" />
              <rect x="10" y="10" width="36" height="36" rx="5" fill={CORAL} />
              <rect x="52" y="10" width="36" height="36" rx="5" fill={AMBER} />
              <rect x="10" y="52" width="36" height="36" rx="5" fill={SAGE} />
              <rect x="52" y="52" width="36" height="36" rx="5" fill={BLUE} />
            </g>
            <text x="180" y="128" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="28">≠</text>
            <g transform="translate(208, 68)">
              <rect width="98" height="98" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.6" />
              <rect x="10" y="10" width="36" height="36" rx="5" fill={CORAL} />
              <rect x="52" y="10" width="36" height="36" rx="5" fill={BLUE} />
              <rect x="10" y="52" width="36" height="36" rx="5" fill={SAGE} />
              <rect x="52" y="52" width="36" height="36" rx="5" fill={AMBER} />
            </g>
          </>
        );

      case 154: // Missing Color
        return (
          <>
            <g transform="translate(46, 86)">
              {[CORAL, AMBER, null, SAGE, BLUE].map((c, i) => (
                <g key={i} transform={`translate(${i * 56}, 0)`}>
                  <rect width="46" height="78" rx="8" fill={c ?? CREAM} stroke={INK} strokeWidth="2.5" strokeDasharray={c ? undefined : '5 4'} />
                  {!c && <text x="23" y="48" textAnchor="middle" fill={CORAL} fontWeight="700" fontSize="24">?</text>}
                </g>
              ))}
            </g>
          </>
        );

      case 155: // Line Count
        return (
          <>
            <rect x="64" y="34" width="232" height="146" rx="14" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <line x1="88" y1="60" x2="264" y2="152" stroke={CORAL} strokeWidth="5" strokeLinecap="round" />
            <line x1="94" y1="154" x2="254" y2="58" stroke={BLUE} strokeWidth="5" strokeLinecap="round" />
            <line x1="180" y1="48" x2="180" y2="164" stroke={SAGE} strokeWidth="5" strokeLinecap="round" />
            <line x1="84" y1="108" x2="274" y2="108" stroke={AMBER} strokeWidth="5" strokeLinecap="round" />
            <text x="180" y="210" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="15">4 ĐOẠN</text>
          </>
        );

      case 156: // Which Is Closer
        return (
          <>
            <circle cx="180" cy="125" r="14" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <line x1="180" y1="125" x2="122" y2="96" stroke={SAGE} strokeWidth="3" strokeDasharray="5 4" />
            <line x1="180" y1="125" x2="278" y2="164" stroke={INK} strokeWidth="2.5" strokeDasharray="5 4" opacity="0.5" />
            <circle cx="122" cy="96" r="15" fill={SAGE} stroke={INK} strokeWidth="2.6" />
            <circle cx="278" cy="164" r="15" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 157: // Tiny Riddle
        return (
          <>
            <rect x="46" y="42" width="268" height="166" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <text x="180" y="84" textAnchor="middle" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="18">ĐỐ MẸO NHANH?</text>
            <rect x="68" y="108" width="224" height="28" rx="7" fill={SAGE_SOFT} stroke={INK} strokeWidth="2" />
            <rect x="68" y="146" width="224" height="28" rx="7" fill="#eae4d7" stroke={INK} strokeWidth="2" />
          </>
        );

      case 158: // Order Matters
        return (
          <>
            {[
              [82, 146, 14, '1'],
              [140, 134, 21, '2'],
              [208, 122, 28, '3'],
              [282, 108, 35, '4'],
            ].map(([x, y, r, t], i) => (
              <g key={i}>
                <circle cx={x as number} cy={y as number} r={r as number} fill={[BLUE_SOFT, SAGE_SOFT, AMBER_SOFT, CORAL_SOFT][i]} stroke={INK} strokeWidth="2.5" />
                <text x={x as number} y={(y as number) + 6} textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="16">{t}</text>
              </g>
            ))}
          </>
        );

      case 159: // Pattern Memory
        return (
          <>
            <g transform="translate(96, 40)">
              {[0, 1, 2].map((r) =>
                [0, 1, 2].map((c) => {
                  const on = (r === 0 && c === 1) || (r === 1 && c === 0) || (r === 1 && c === 2) || (r === 2 && c === 1);
                  return <rect key={`${r}-${c}`} x={c * 58} y={r * 58} width="50" height="50" rx="9" fill={on ? VIOLET : CREAM} stroke={INK} strokeWidth="2.4" />;
                }),
              )}
            </g>
          </>
        );

      case 160: // Find the Exit
        return (
          <>
            <g transform="translate(90, 36)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => {
                  const path = (r === 0 && c === 0) || (r === 1 && c === 0) || (r === 1 && c === 1) || (r === 2 && c === 1) || (r === 2 && c === 2) || (r === 3 && c === 2) || (r === 3 && c === 3);
                  return <rect key={`${r}-${c}`} x={c * 46} y={r * 46} width="40" height="40" rx="7" fill={r === 3 && c === 3 ? CORAL : path ? SAGE_SOFT : CREAM} stroke={INK} strokeWidth="2.2" />;
                }),
              )}
            </g>
          </>
        );

      case 161: // One Line
        return (
          <>
            <rect x="74" y="34" width="212" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <polyline points="116,176 116,104 180,58 244,104 244,176 116,176 244,104" stroke={BLUE} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {[
              [116, 176],
              [116, 104],
              [180, 58],
              [244, 104],
              [244, 176],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="9" fill={CORAL} stroke={INK} strokeWidth="2.2" />
            ))}
          </>
        );

      case 162: // Draw a Circle
        return (
          <>
            <circle cx="180" cy="125" r="74" stroke="#bdb6a6" strokeWidth="2.4" strokeDasharray="7 5" />
            <path d="M180 51 C224 52, 255 86, 254 128 C252 170, 218 200, 176 198 C136 196, 106 164, 107 124 C108 86, 140 50, 176 52" stroke={SAGE} strokeWidth="7" strokeLinecap="round" fill="none" />
            <text x="180" y="132" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="22">96%</text>
          </>
        );

      case 163: // Pixel Painter
        return (
          <>
            <g transform="translate(96, 36)">
              {[
                [0, 1], [0, 3], [1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [2, 1], [2, 2], [2, 3], [3, 2],
              ].map(([r, c], i) => (
                <rect key={i} x={c * 34} y={r * 34} width="32" height="32" rx="4" fill={CORAL} stroke={INK} strokeWidth="2" />
              ))}
            </g>
          </>
        );

      case 164: // Neon Trace
        return (
          <>
            <rect x="48" y="34" width="264" height="182" rx="14" fill="#121a28" stroke={CREAM} strokeWidth="2.8" />
            <path d="M84 166 C116 66, 244 184, 276 74" stroke="#75f2ff" strokeWidth="10" strokeLinecap="round" opacity="0.45" fill="none" />
            <path d="M84 166 C116 66, 244 184, 276 74" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          </>
        );

      case 165: // Connect the Stars
        return (
          <>
            <polyline points="82,164 134,82 204,116 266,54" stroke={AMBER_SOFT} strokeWidth="3" strokeDasharray="6 4" fill="none" />
            {[
              [82, 164, '1'],
              [134, 82, '2'],
              [204, 116, '3'],
              [266, 54, '4'],
            ].map(([x, y, n], i) => (
              <g key={i}>
                <SparkStar x={x as number} y={y as number} size={13} fill={AMBER_SOFT} />
                <text x={(x as number) + 16} y={(y as number) + 6} fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="13">{n}</text>
              </g>
            ))}
          </>
        );

      case 166: // Dot Art
        return (
          <>
            <rect x="54" y="34" width="252" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            {[
              [110, 84, CORAL], [134, 74, CORAL], [156, 86, AMBER], [184, 108, SAGE], [214, 134, BLUE],
              [132, 146, ROSE], [164, 164, VIOLET], [244, 92, AMBER],
            ].map(([x, y, c], i) => (
              <circle key={i} cx={x as number} cy={y as number} r={9 + (i % 3) * 3} fill={c as string} stroke={INK} strokeWidth="1.8" />
            ))}
          </>
        );

      case 167: // Shape Scribble
        return (
          <>
            <polygon points="86,156 122,82 158,156" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <circle cx="188" cy="112" r="34" fill={BLUE_SOFT} opacity="0.88" stroke={INK} strokeWidth="2.6" />
            <rect x="218" y="114" width="58" height="58" rx="8" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" transform="rotate(14 247 143)" />
          </>
        );

      case 168: // Mirror Drawing
        return (
          <>
            <rect x="50" y="34" width="260" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <line x1="180" y1="42" x2="180" y2="208" stroke={CORAL} strokeWidth="2.6" strokeDasharray="6 4" />
            <path d="M174 72 C110 46, 94 128, 174 166" stroke={VIOLET} strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M186 72 C250 46, 266 128, 186 166" stroke={VIOLET} strokeWidth="7" strokeLinecap="round" fill="none" />
          </>
        );

      case 169: // Color Splash
        return (
          <>
            <circle cx="144" cy="122" r="46" fill={ROSE} opacity="0.72" />
            <circle cx="204" cy="112" r="38" fill={BLUE_SOFT} opacity="0.72" />
            <circle cx="176" cy="156" r="34" fill={AMBER_SOFT} opacity="0.78" />
            <circle cx="92" cy="84" r="10" fill={ROSE} />
            <circle cx="258" cy="158" r="12" fill={TEAL} />
          </>
        );

      case 170: // Line Art
        return (
          <>
            <rect x="54" y="34" width="252" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <line x1="76" y1="184" x2="274" y2="68" stroke={INK} strokeWidth="4" strokeLinecap="round" />
            <line x1="94" y1="62" x2="254" y2="186" stroke={CORAL} strokeWidth="4" strokeLinecap="round" />
            <line x1="180" y1="48" x2="180" y2="196" stroke={BLUE} strokeWidth="4" strokeLinecap="round" />
          </>
        );

      case 171: // Erase the Picture
        return (
          <>
            <rect x="56" y="36" width="248" height="178" rx="14" fill="#9ea6b2" stroke={INK} strokeWidth="3" />
            <path d="M84 168 L224 68 L268 128 L138 192 Z" fill={AMBER_SOFT} />
            <circle cx="188" cy="118" r="24" fill={CORAL} />
          </>
        );

      case 172: // Tiny Mosaic
        return (
          <>
            <g transform="translate(96, 42)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => (
                  <rect key={`${r}-${c}`} x={c * 42} y={r * 42} width="36" height="36" rx="8" fill={r < 2 ? [AMBER_SOFT, CORAL_SOFT, AMBER, CORAL][c] : [BLUE_SOFT, TEAL, SAGE_SOFT, BLUE][c]} stroke={INK} strokeWidth="2.2" />
                )),
              )}
            </g>
          </>
        );

      case 173: // Finger Paint
        return (
          <>
            <rect x="46" y="34" width="268" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <path d="M82 146 Q134 62 184 128 T278 96" stroke={CORAL} strokeWidth="14" strokeLinecap="round" fill="none" />
            <path d="M96 172 Q156 102 264 156" stroke={SAGE} strokeWidth="12" strokeLinecap="round" fill="none" opacity="0.85" />
          </>
        );

      case 174: // Wave Maker
        return (
          <>
            <path d="M32 88 Q106 46 180 88 T328 88" stroke={BLUE} strokeWidth="10" strokeLinecap="round" fill="none" />
            <path d="M32 126 Q106 84 180 126 T328 126" stroke={TEAL} strokeWidth="10" strokeLinecap="round" fill="none" />
            <path d="M32 164 Q106 122 180 164 T328 164" stroke={CORAL} strokeWidth="10" strokeLinecap="round" fill="none" />
          </>
        );

      case 175: // Circle Painter
        return (
          <>
            <circle cx="144" cy="112" r="46" fill={CORAL_SOFT} opacity="0.78" stroke={INK} strokeWidth="2.4" />
            <circle cx="204" cy="136" r="52" fill={BLUE_SOFT} opacity="0.75" stroke={INK} strokeWidth="2.4" />
            <circle cx="176" cy="96" r="28" fill={AMBER_SOFT} opacity="0.85" stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 176: // Pixel Flip
        return (
          <>
            <g transform="translate(106, 48)">
              {[
                [0, 0], [0, 2], [1, 1], [2, 0], [2, 2],
              ].map(([r, c], i) => (
                <rect key={i} x={c * 52} y={r * 52} width="46" height="46" rx="6" fill={INK} />
              ))}
              <rect width="150" height="150" rx="8" stroke={INK} strokeWidth="3" fill="none" />
            </g>
          </>
        );

      case 177: // Cut the Shape
        return (
          <>
            <polygon points="108,82 198,64 132,168" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="222,74 252,172 152,184" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <line x1="94" y1="190" x2="262" y2="54" stroke={INK} strokeWidth="3.5" strokeDasharray="7 5" />
          </>
        );

      case 178: // Line Connect
        return (
          <>
            <rect x="64" y="34" width="232" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <polygon points="180,58 242,158 118,158" fill="none" stroke={SAGE} strokeWidth="4" strokeLinejoin="round" />
            {[
              [180, 58, '1'],
              [242, 158, '2'],
              [118, 158, '3'],
            ].map(([x, y, n], i) => (
              <g key={i}>
                <circle cx={x as number} cy={y as number} r="13" fill={CREAM} stroke={INK} strokeWidth="2.4" />
                <text x={x as number} y={(y as number) + 5} textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="13">{n}</text>
              </g>
            ))}
          </>
        );

      case 179: // Random Doodle
        return (
          <>
            <rect x="64" y="34" width="232" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <path d="M98 156 C86 84, 156 58, 174 128 C192 192, 266 154, 246 84 C234 52, 194 74, 214 114" stroke={CORAL} strokeWidth="6" strokeLinecap="round" fill="none" />
          </>
        );

      case 180: // Color Fill
        return (
          <>
            <g transform="translate(88, 36)">
              {[0, 1, 2].map((r) =>
                [0, 1, 2].map((c) => (
                  <rect key={`${r}-${c}`} x={c * 62} y={r * 60} width="56" height="54" rx="8" fill={r <= 1 && c <= 1 ? SAGE : CREAM} stroke={INK} strokeWidth="2.6" />
                )),
              )}
            </g>
            <g transform="translate(232, 54) rotate(-25)">
              <rect width="34" height="40" rx="6" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.5" />
            </g>
          </>
        );

      case 181: // Button Masher
        return (
          <>
            <circle cx="180" cy="134" r="62" fill={CORAL} stroke={INK} strokeWidth="3.4" />
            <text x="180" y="144" textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="28">×250</text>
            <SparkStar x={102} y={66} size={9} fill={AMBER} />
            <SparkStar x={260} y={68} size={8} fill={CORAL} />
          </>
        );

      case 182: // Satisfying Click
        return (
          <>
            <g transform="translate(96, 52)">
              {[
                ['CLICK', CORAL],
                ['THOCK', SAGE],
                ['POP', AMBER],
                ['CLACK', BLUE],
              ].map(([t, col], i) => (
                <g key={t} transform={`translate(${(i % 2) * 88}, ${Math.floor(i / 2) * 78})`}>
                  <rect width="78" height="66" rx="12" fill={col} stroke={INK} strokeWidth="2.8" />
                  <text x="39" y="38" textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="13">{t}</text>
                </g>
              ))}
            </g>
          </>
        );

      case 183: // Pop Pop Pop
        return (
          <>
            <circle cx="118" cy="96" r="28" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.6" />
            <circle cx="240" cy="152" r="32" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" />
            <g transform="translate(206, 78)">
              <path d="M-18 -18 L-10 -10 M18 -18 L10 -10 M-18 18 L-10 10 M18 18 L10 10" stroke={AMBER} strokeWidth="4" strokeLinecap="round" />
              <text x="0" y="6" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="14">POP!</text>
            </g>
          </>
        );

      case 184: // Tiny Whack
        return (
          <>
            <ellipse cx="180" cy="176" rx="68" ry="18" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.8" />
            <path d="M138 176 V118 A42 36 0 0 1 222 118 V176 Z" fill="#a87042" stroke={INK} strokeWidth="2.8" />
            <circle cx="164" cy="116" r="4.5" fill={INK} />
            <circle cx="196" cy="116" r="4.5" fill={INK} />
            <ellipse cx="180" cy="130" rx="11" ry="7" fill={CORAL_SOFT} stroke={INK} strokeWidth="2" />
            <g transform="translate(230, 44) rotate(24)">
              <rect x="0" y="0" width="44" height="28" rx="7" fill={CORAL} stroke={INK} strokeWidth="2.6" />
              <rect x="18" y="28" width="10" height="44" rx="4" fill={KRAFT} stroke={INK} strokeWidth="2.4" />
            </g>
          </>
        );

      case 185: // Wobble Box
        return (
          <>
            <g transform="translate(106, 56) rotate(-7 74 68)">
              <rect width="148" height="136" rx="14" fill={CREAM} stroke={INK} strokeWidth="3.2" />
              <circle cx="46" cy="96" r="14" fill={CORAL} stroke={INK} strokeWidth="2.4" />
              <circle cx="84" cy="106" r="16" fill={AMBER} stroke={INK} strokeWidth="2.4" />
              <circle cx="106" cy="68" r="13" fill={BLUE} stroke={INK} strokeWidth="2.4" />
            </g>
          </>
        );

      case 186: // Shape Rain
        return (
          <>
            <polygon points="96,46 116,84 76,84" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <rect x="166" y="76" width="32" height="32" rx="6" fill={BLUE} stroke={INK} strokeWidth="2.4" />
            <circle cx="254" cy="58" r="18" fill={AMBER} stroke={INK} strokeWidth="2.4" />
            <SparkStar x={144} y={156} size={16} fill={VIOLET} />
            <circle cx="236" cy="154" r="18" fill={SAGE} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 187: // Face Mixer
        return (
          <>
            <circle cx="180" cy="126" r="58" fill="#f7cf79" stroke={INK} strokeWidth="3" />
            <circle cx="158" cy="110" r="8" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <circle cx="158" cy="110" r="3" fill={INK} />
            <rect x="192" y="102" width="22" height="14" rx="4" fill={INK} />
            <path d="M154 148 Q180 164 206 148" stroke={CORAL} strokeWidth="5" fill="none" strokeLinecap="round" />
          </>
        );

      case 188: // Rubber Bounce
        return (
          <>
            <rect x="64" y="34" width="232" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <path d="M116 172 Q180 56 244 166" stroke={SAGE} strokeWidth="3" strokeDasharray="6 5" fill="none" />
            <circle cx="180" cy="96" r="24" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          </>
        );

      case 189: // Splat!
        return (
          <>
            <path d="M180 62 C202 64 208 88 228 84 C248 80 250 104 234 118 C256 132 246 164 218 156 C206 184 166 188 154 158 C126 166 112 138 134 122 C116 104 134 78 158 88 C164 68 172 62 180 62 Z" fill={CORAL} stroke={INK} strokeWidth="2.8" />
            <circle cx="96" cy="84" r="10" fill={CORAL} stroke={INK} strokeWidth="2" />
            <circle cx="268" cy="170" r="12" fill={BLUE} stroke={INK} strokeWidth="2" />
          </>
        );

      case 190: // Tiny Explosion
        return (
          <>
            <polygon points="180,38 202,86 254,66 226,112 278,132 224,148 242,198 192,168 164,212 156,162 102,174 134,132 84,104 138,94 128,44 168,78" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <text x="180" y="134" textAnchor="middle" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="24">BÙM!</text>
          </>
        );

      case 191: // Jelly Jump
        return (
          <>
            <ellipse cx="180" cy="196" rx="84" ry="12" fill="#d8cfc0" />
            <path d="M126 154 C122 104, 134 86, 180 86 C226 86, 238 104, 234 154 C232 174, 214 180, 180 180 C146 180, 128 174, 126 154 Z" fill={ROSE} opacity="0.88" stroke={INK} strokeWidth="3" />
            <ellipse cx="154" cy="112" rx="14" ry="6" transform="rotate(-18 154 112)" fill="#fff" opacity="0.7" />
          </>
        );

      case 192: // Wiggle Worm
        return (
          <>
            {[0, 1, 2, 3, 4].map((i) => (
              <circle
                key={i}
                cx={92 + i * 42}
                cy={126 + Math.sin(i * 1.4) * 30}
                r={i === 4 ? 22 : 18}
                fill={[CORAL, AMBER, SAGE, BLUE, VIOLET][i]}
                stroke={INK}
                strokeWidth="2.6"
              />
            ))}
            <circle cx="266" cy="96" r="3.5" fill={CREAM} />
          </>
        );

      case 193: // Star Catcher
        return (
          <>
            <SparkStar x={126} y={64} size={14} fill={AMBER_SOFT} />
            <SparkStar x={228} y={84} size={16} fill={AMBER_SOFT} />
            <SparkStar x={176} y={118} size={14} fill="#ffe169" />
            <path d="M126 164 H234 L218 206 H142 Z" fill={KRAFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          </>
        );

      case 194: // Mini Bubble Wrap
        return (
          <>
            <rect x="96" y="42" width="168" height="166" rx="16" fill="#d9eaf5" stroke={INK} strokeWidth="3" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <circle key={`${r}-${c}`} cx={132 + c * 48} cy={78 + r * 48} r="17" fill={r === 1 && c === 1 ? '#b2cad9' : '#fff'} stroke={INK} strokeWidth="2.4" />
              )),
            )}
          </>
        );

      case 195: // Spinny Thing
        return (
          <>
            <rect x="175" y="130" width="10" height="84" rx="4" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.4" />
            <g transform="translate(180, 114)">
              {[0, 90, 180, 270].map((deg, i) => (
                <path key={deg} d="M0 0 L-16 -54 L22 -34 Z" fill={[CORAL, AMBER, SAGE, BLUE][i]} stroke={INK} strokeWidth="2.5" transform={`rotate(${deg})`} strokeLinejoin="round" />
              ))}
              <circle r="10" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            </g>
          </>
        );

      case 196: // Silly Switch
        return (
          <>
            <g transform="translate(76, 62)">
              {[true, false, true].map((on, i) => (
                <g key={i} transform={`translate(0, ${i * 48})`}>
                  <rect width="208" height="34" rx="17" fill={on ? SAGE : '#cfc8b8'} stroke={INK} strokeWidth="2.6" />
                  <circle cx={on ? 190 : 18} cy="17" r="13" fill={CREAM} stroke={INK} strokeWidth="2.4" />
                </g>
              ))}
            </g>
          </>
        );

      case 197: // Squish It
        return (
          <>
            <ellipse cx="180" cy="144" rx="82" ry="38" fill={ROSE} stroke={INK} strokeWidth="3.2" />
            <path d="M180 48 V92 M168 80 L180 94 L192 80" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );

      case 198: // Tiny Tornado
        return (
          <>
            <ellipse cx="180" cy="70" rx="68" ry="16" fill="none" stroke={BLUE} strokeWidth="5" />
            <ellipse cx="180" cy="108" rx="48" ry="12" fill="none" stroke={TEAL} strokeWidth="5" />
            <ellipse cx="180" cy="144" rx="30" ry="9" fill="none" stroke={SAGE} strokeWidth="5" />
            <ellipse cx="180" cy="178" rx="14" ry="5" fill="none" stroke={INK} strokeWidth="4" />
          </>
        );

      case 199: // Confetti Pop
        return (
          <>
            <polygon points="94,188 158,124 128,94" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <rect x="178" y="64" width="16" height="16" rx="3" fill={CORAL} stroke={INK} strokeWidth="2" transform="rotate(24 186 72)" />
            <circle cx="234" cy="96" r="10" fill={BLUE} stroke={INK} strokeWidth="2" />
            <polygon points="214,148 238,136 226,162" fill={SAGE} stroke={INK} strokeWidth="2" />
            <SparkStar x={188} y={114} size={9} fill={AMBER} />
          </>
        );

      case 200: // What Happens?
      default:
        return (
          <>
            <circle cx="180" cy="125" r="64" fill={VIOLET} stroke={INK} strokeWidth="3.2" />
            <text x="180" y="136" textAnchor="middle" fill={AMBER_SOFT} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="34">200!</text>
            <SparkStar x={92} y={64} size={9} fill={CORAL} />
            <SparkStar x={268} y={68} size={9} fill={AMBER} />
          </>
        );
    }
  };

  return (
    <>
      {renderBackdrop(id, theme, seed)}
      {renderScene()}
    </>
  );
}
