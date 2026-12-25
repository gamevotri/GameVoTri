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

const LUCK_THEMES: BackdropTheme[] = [
  'radialStudio',
  'pastelPop',
  'warmPaper',
  'checkerDesk',
  'woodTable',
  'arcadeCourt',
  'blueprint',
];

function pickTheme(num: number): BackdropTheme {
  if (num === 214 || num === 220 || num === 229 || num === 233 || num === 242 || num === 246 || num === 296) {
    return 'nightStars';
  }
  if (num === 232 || num === 241 || num === 248) {
    return 'darkNeon';
  }
  if (num === 217 || num === 244 || num === 247 || num === 259) {
    return 'skyHorizon';
  }
  if (num === 237 || num === 243 || (num >= 271 && num <= 280) || num === 295) {
    return 'waterDepth';
  }
  if (num === 281 || num === 282 || num === 288 || num === 292 || num === 297) {
    return 'zenSand';
  }
  if (num === 203 || num === 205 || num === 228 || num === 263 || num === 283 || num === 289 || num === 293 || num === 299) {
    return 'woodTable';
  }
  if (num >= 251 && num <= 270) {
    return num % 2 === 0 ? 'kitchenTile' : 'pastelPop';
  }
  if (num === 284 || num === 286 || num === 291 || num === 298) {
    return 'notebook';
  }
  if (num === 290 || num === 300) {
    return 'blueprint';
  }
  return LUCK_THEMES[(num * 5) % LUCK_THEMES.length];
}

export function renderMini300Cover(num: number): ReactNode {
  const id = `m-${String(num).padStart(3, '0')}`;
  const seed = 400 + num;
  const theme = pickTheme(num);

  const renderScene = (): ReactNode => {
    switch (num) {
      case 201: // Lucky Box (3 boxes, center opens with star)
        return (
          <>
            <g transform="translate(52, 114)">
              <rect x="0" y="14" width="66" height="62" rx="8" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.8" />
              <rect x="-4" y="4" width="74" height="16" rx="5" fill={SAGE} stroke={INK} strokeWidth="2.6" />
              <rect x="27" y="4" width="12" height="72" fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
            </g>
            <g transform="translate(142, 86)">
              <rect x="0" y="28" width="76" height="74" rx="10" fill={CORAL} stroke={INK} strokeWidth="3" />
              <rect x="-6" y="6" width="82" height="18" rx="6" transform="rotate(-14 35 15)" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.8" />
              <SparkStar x={38} y={-18} size={18} fill={AMBER} />
              <SparkStar x={14} y={-6} size={9} fill={AMBER_SOFT} />
              <SparkStar x={64} y={-8} size={9} fill={CREAM} />
            </g>
            <g transform="translate(242, 114)">
              <rect x="0" y="14" width="66" height="62" rx="8" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
              <rect x="-4" y="4" width="74" height="16" rx="5" fill={BLUE} stroke={INK} strokeWidth="2.6" />
              <rect x="27" y="4" width="12" height="72" fill={CREAM} stroke={INK} strokeWidth="2" />
            </g>
          </>
        );

      case 202: // Color Roulette
        return (
          <>
            <g transform="translate(180, 132)">
              <circle cx="0" cy="0" r="82" fill={CREAM} stroke={INK} strokeWidth="3.4" />
              <path d="M0 0 L0 -76 A76 76 0 0 1 66 -38 Z" fill={CORAL} stroke={INK} strokeWidth="2.2" />
              <path d="M0 0 L66 -38 A76 76 0 0 1 66 38 Z" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.2" />
              <path d="M0 0 L66 38 A76 76 0 0 1 0 76 Z" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" />
              <path d="M0 0 L0 76 A76 76 0 0 1 -66 38 Z" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.2" />
              <path d="M0 0 L-66 38 A76 76 0 0 1 -66 -38 Z" fill={VIOLET_SOFT} stroke={INK} strokeWidth="2.2" />
              <path d="M0 0 L-66 -38 A76 76 0 0 1 0 -76 Z" fill={ROSE} stroke={INK} strokeWidth="2.2" />
              <circle cx="0" cy="0" r="16" fill={CREAM} stroke={INK} strokeWidth="3" />
              <polygon points="0,-68 -12,-96 12,-96" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            </g>
          </>
        );

      case 203: // Dice Party (3 dice in felt wooden tray)
        return (
          <>
            <rect x="44" y="54" width="272" height="148" rx="22" fill={KRAFT_DARK} stroke={INK} strokeWidth="3.2" />
            <rect x="60" y="70" width="240" height="116" rx="14" fill={SAGE} stroke={INK} strokeWidth="2.6" />
            <g transform="translate(86, 94) rotate(-10)">
              <rect width="54" height="54" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.8" />
              <circle cx="16" cy="16" r="4.5" fill={INK} />
              <circle cx="38" cy="38" r="4.5" fill={INK} />
            </g>
            <g transform="translate(154, 102) rotate(8)">
              <rect width="56" height="56" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.8" />
              <circle cx="16" cy="16" r="4.5" fill={CORAL} />
              <circle cx="40" cy="16" r="4.5" fill={CORAL} />
              <circle cx="28" cy="28" r="4.5" fill={CORAL} />
              <circle cx="16" cy="40" r="4.5" fill={CORAL} />
              <circle cx="40" cy="40" r="4.5" fill={CORAL} />
            </g>
            <g transform="translate(228, 88) rotate(14)">
              <rect width="48" height="48" rx="9" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
              <circle cx="14" cy="14" r="3.6" fill={INK} />
              <circle cx="14" cy="24" r="3.6" fill={INK} />
              <circle cx="14" cy="34" r="3.6" fill={INK} />
              <circle cx="34" cy="14" r="3.6" fill={INK} />
              <circle cx="34" cy="24" r="3.6" fill={INK} />
              <circle cx="34" cy="34" r="3.6" fill={INK} />
            </g>
          </>
        );

      case 204: // Coin Flip
        return (
          <>
            <ellipse cx="180" cy="204" rx="64" ry="12" fill={KRAFT_DARK} opacity="0.45" />
            <g transform="translate(114, 58) rotate(-10)">
              <circle cx="48" cy="60" r="48" fill={AMBER_SOFT} stroke={INK} strokeWidth="3.2" />
              <circle cx="48" cy="60" r="36" fill="none" stroke={AMBER} strokeWidth="2.5" strokeDasharray="6 4" />
              <text x="48" y="66" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="16">NGỬA</text>
            </g>
            <g transform="translate(186, 86) rotate(12)">
              <circle cx="44" cy="54" r="44" fill="#d9dfe6" stroke={INK} strokeWidth="3.2" />
              <circle cx="44" cy="54" r="32" fill="none" stroke={SLATE} strokeWidth="2.2" strokeDasharray="5 4" />
              <text x="44" y="60" textAnchor="middle" fill={SLATE} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="16">SẤP</text>
            </g>
            <path d="M168 38 C184 22 208 26 218 42" stroke={CORAL} strokeWidth="3" strokeLinecap="round" fill="none" />
            <SparkStar x={252} y={54} size={11} fill={AMBER} />
          </>
        );

      case 205: // Mystery Door (3 arched wooden doors, center slightly ajar with light beam)
        return (
          <>
            {[0, 1, 2].map((i) => {
              const x = 56 + i * 90;
              const open = i === 1;
              return (
                <g key={i} transform={`translate(${x}, 48)`}>
                  <path d="M0 156 V44 A34 34 0 0 1 68 44 V156 Z" fill={open ? '#fff3be' : KRAFT} stroke={INK} strokeWidth="3" />
                  {open ? (
                    <>
                      <polygon points="8,44 46,20 46,156 8,156" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.6" />
                      <SparkStar x={46} y={76} size={13} fill={AMBER} />
                    </>
                  ) : (
                    <>
                      <path d="M10 146 V48 A24 24 0 0 1 58 48 V146 Z" fill="none" stroke={KRAFT_DARK} strokeWidth="2.2" />
                      <circle cx="52" cy="96" r="4.5" fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
                    </>
                  )}
                </g>
              );
            })}
          </>
        );

      case 206: // Lucky Number
        return (
          <>
            <rect x="64" y="48" width="232" height="148" rx="18" fill={SLATE} stroke={INK} strokeWidth="3.2" />
            <rect x="82" y="68" width="196" height="82" rx="12" fill="#17212b" stroke="#47596d" strokeWidth="2" />
            <text x="180" y="128" textAnchor="middle" fill="#63e29b" fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="54">77</text>
            <rect x="128" y="160" width="104" height="24" rx="12" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <text x="180" y="176" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="12">QUAY SỐ</text>
          </>
        );

      case 207: // Random Button
        return (
          <>
            <ellipse cx="180" cy="184" rx="86" ry="18" fill={SLATE} stroke={INK} strokeWidth="3" />
            <path d="M110 176 V136 A70 28 0 0 1 250 136 V176 A70 28 0 0 1 110 176 Z" fill={CORAL} stroke={INK} strokeWidth="3" />
            <ellipse cx="180" cy="136" rx="70" ry="26" fill={CORAL_SOFT} stroke={INK} strokeWidth="3" />
            <text x="180" y="143" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="22">RANDOM!</text>
            <SparkStar x={92} y={76} size={11} fill={AMBER} />
            <SparkStar x={274} y={84} size={12} fill={VIOLET} />
            <path d="M180 60 V36 M136 74 L118 54 M224 74 L242 54" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          </>
        );

      case 208: // Card Draw
        return (
          <>
            <g transform="translate(80, 56) rotate(-14)">
              <rect width="84" height="122" rx="10" fill={SLATE} stroke={INK} strokeWidth="3" />
              <rect x="8" y="8" width="68" height="106" rx="6" fill="none" stroke={CREAM} strokeWidth="1.8" strokeDasharray="4 4" opacity="0.6" />
            </g>
            <g transform="translate(132, 46) rotate(-2)">
              <rect width="88" height="128" rx="10" fill={CREAM} stroke={INK} strokeWidth="3" />
              <text x="16" y="30" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">K</text>
              <polygon points="44,54 58,74 44,94 30,74" fill={INK} />
            </g>
            <g transform="translate(186, 56) rotate(12)">
              <rect width="90" height="130" rx="10" fill={CREAM} stroke={INK} strokeWidth="3.2" />
              <text x="16" y="30" fill={CORAL} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">A</text>
              <path d="M45 86 C26 70 26 52 38 52 C44 52 45 58 45 58 C45 58 46 52 52 52 C64 52 64 70 45 86 Z" fill={CORAL} />
            </g>
          </>
        );

      case 209: // Mystery Color
        return (
          <>
            <rect x="92" y="34" width="176" height="182" rx="16" fill={CREAM} stroke={INK} strokeWidth="3.2" />
            <rect x="108" y="50" width="144" height="114" rx="10" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <text x="180" y="114" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="34">?</text>
            <text x="180" y="196" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="17">#E04626</text>
          </>
        );

      case 210: // Wheel of Fate
        return (
          <>
            <g transform="translate(180, 128)">
              <circle cx="0" cy="0" r="84" fill={CREAM} stroke={INK} strokeWidth="3.4" />
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                const a1 = ((i * 45 - 90) * Math.PI) / 180;
                const a2 = (((i + 1) * 45 - 90) * Math.PI) / 180;
                const x1 = Math.cos(a1) * 76;
                const y1 = Math.sin(a1) * 76;
                const x2 = Math.cos(a2) * 76;
                const y2 = Math.sin(a2) * 76;
                const fills = [AMBER_SOFT, SLATE, CORAL, CREAM, SAGE_SOFT, VIOLET_SOFT, BLUE_SOFT, AMBER];
                return <path key={i} d={`M0 0 L${x1} ${y1} A76 76 0 0 1 ${x2} ${y2} Z`} fill={fills[i]} stroke={INK} strokeWidth="2" />;
              })}
              <circle cx="0" cy="0" r="18" fill={AMBER} stroke={INK} strokeWidth="2.8" />
              <polygon points="0,-66 -10,-94 10,-94" fill={CORAL} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            </g>
          </>
        );

      case 211: // Pick a Cup (3 shell cups, middle lifted showing gem)
        return (
          <>
            <line x1="38" y1="194" x2="322" y2="194" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <path d="M56 194 L72 118 H118 L134 194 Z" fill={BLUE_SOFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <g transform="translate(142, 62)">
              <path d="M0 76 L14 0 H62 L76 76 Z" fill={CORAL} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
              <polygon points="38,94 56,112 38,128 20,112" fill="#d92b4b" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            </g>
            <path d="M226 194 L242 118 H288 L304 194 Z" fill={SAGE_SOFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          </>
        );

      case 212: // Surprise Egg
        return (
          <>
            <ellipse cx="180" cy="202" rx="54" ry="11" fill={KRAFT_DARK} opacity="0.4" />
            <path d="M126 138 C126 178 148 198 180 198 C212 198 234 178 234 138 L214 128 L194 142 L176 126 L154 142 Z" fill={AMBER_SOFT} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <g transform="translate(0, -18) rotate(-14 180 100)">
              <path d="M128 118 C134 68 156 44 180 44 C204 44 226 68 232 118 L212 108 L192 122 L174 106 L152 122 Z" fill={CORAL_SOFT} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
              <circle cx="164" cy="76" r="8" fill={CREAM} opacity="0.7" />
              <circle cx="200" cy="86" r="6" fill={CREAM} opacity="0.7" />
            </g>
            <circle cx="180" cy="112" r="18" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <circle cx="174" cy="109" r="3" fill={INK} />
            <circle cx="186" cy="109" r="3" fill={INK} />
            <path d="M174 117 Q180 122 186 117" stroke={INK} strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <SparkStar x={108} y={64} size={11} fill={AMBER} />
            <SparkStar x={256} y={70} size={10} fill={CORAL} />
          </>
        );

      case 213: // Random Animal (Cute capybara/cat card)
        return (
          <>
            <rect x="86" y="34" width="188" height="182" rx="22" fill={CREAM} stroke={INK} strokeWidth="3.2" />
            <g transform="translate(180, 114)">
              <polygon points="-44,-26 -50,-56 -20,-42" fill={AMBER} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <polygon points="44,-26 50,-56 20,-42" fill={AMBER} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <ellipse cx="0" cy="0" rx="54" ry="42" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
              <circle cx="-18" cy="-4" r="4.5" fill={INK} />
              <circle cx="18" cy="-4" r="4.5" fill={INK} />
              <ellipse cx="0" cy="10" rx="14" ry="9" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.2" />
              <path d="M-8 22 Q0 28 8 22" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </g>
            <text x="180" y="196" textAnchor="middle" fill={SAGE} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="14">CAPYBARA</text>
          </>
        );

      case 214: // Lucky Star
        return (
          <>
            <SparkStar x={180} y={110} size={46} fill={AMBER_SOFT} />
            <SparkStar x={180} y={110} size={28} fill="#fff7d6" />
            <rect x="88" y="168" width="184" height="40" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <text x="180" y="193" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="14">Hôm nay bạn gặp may!</text>
          </>
        );

      case 215: // Mystery Gift
        return (
          <>
            <g transform="translate(116, 86)">
              <rect width="128" height="114" rx="12" fill={CORAL} stroke={INK} strokeWidth="3.2" />
              <rect x="52" y="0" width="24" height="114" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
              <rect x="-8" y="-22" width="144" height="28" rx="8" fill={CORAL_SOFT} stroke={INK} strokeWidth="3" />
              <path d="M64 -22 C36 -56 20 -30 48 -22 M64 -22 C92 -56 108 -30 80 -22" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            </g>
            <SparkStar x={86} y={64} size={11} fill={AMBER} />
            <SparkStar x={274} y={68} size={12} fill={VIOLET} />
          </>
        );

      case 216: // Number Roulette
        return (
          <>
            <g transform="translate(180, 130)">
              <circle cx="0" cy="0" r="86" fill={SLATE} stroke={INK} strokeWidth="3.4" />
              <circle cx="0" cy="0" r="66" fill={CREAM} stroke={INK} strokeWidth="2.6" />
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n, i) => {
                const a = ((i * 45 - 90) * Math.PI) / 180;
                const tx = Math.cos(a) * 48;
                const ty = Math.sin(a) * 48 + 5;
                return (
                  <text key={n} x={tx} y={ty} textAnchor="middle" fill={i % 2 === 0 ? CORAL : INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="16">
                    {n}
                  </text>
                );
              })}
              <circle cx="0" cy="-68" r="6" fill={AMBER} stroke={INK} strokeWidth="2" />
              <circle cx="0" cy="0" r="18" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
              <polygon points="0,-70 -10,-96 10,-96" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            </g>
          </>
        );

      case 217: // Random Weather (4 quadrants: sun, rain, fog, snow)
        return (
          <>
            <g transform="translate(68, 36)">
              <rect width="224" height="178" rx="18" fill={CREAM} stroke={INK} strokeWidth="3.2" />
              <rect x="10" y="10" width="98" height="74" rx="10" fill="#fef0c7" stroke={INK} strokeWidth="2" />
              <circle cx="59" cy="47" r="18" fill={AMBER} stroke={INK} strokeWidth="2.4" />
              <rect x="116" y="10" width="98" height="74" rx="10" fill="#dbeaf7" stroke={INK} strokeWidth="2" />
              <path d="M142 52 Q154 32 172 42 Q186 34 194 52 Z" fill="#89aed4" stroke={INK} strokeWidth="2.2" />
              <line x1="152" y1="60" x2="148" y2="72" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
              <line x1="172" y1="60" x2="168" y2="72" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
              <rect x="10" y="94" width="98" height="74" rx="10" fill="#e6ebef" stroke={INK} strokeWidth="2" />
              <line x1="28" y1="120" x2="88" y2="120" stroke={SLATE} strokeWidth="4" strokeLinecap="round" />
              <line x1="36" y1="138" x2="92" y2="138" stroke={SLATE} strokeWidth="4" strokeLinecap="round" opacity="0.6" />
              <rect x="116" y="94" width="98" height="74" rx="10" fill="#edf4fc" stroke={INK} strokeWidth="2" />
              <circle cx="150" cy="120" r="5" fill={BLUE_SOFT} />
              <circle cx="176" cy="134" r="6" fill={BLUE_SOFT} />
              <circle cx="156" cy="148" r="4" fill={BLUE_SOFT} />
            </g>
          </>
        );

      case 218: // Magic Hat
        return (
          <>
            <g transform="translate(180, 140)">
              <path d="M-54 -44 L-44 42 C-44 54 44 54 44 42 L54 -44 Z" fill={SLATE} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
              <ellipse cx="0" cy="-44" rx="82" ry="20" fill={SLATE} stroke={INK} strokeWidth="3.2" />
              <ellipse cx="0" cy="-44" rx="54" ry="12" fill="#171e27" stroke={INK} strokeWidth="2.2" />
              <path d="M-49 -6 Q0 8 49 -6 L47 8 Q0 22 -47 8 Z" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            </g>
            <path d="M156 84 C146 42 164 32 172 78 M194 78 C202 32 220 42 208 84" fill={CREAM} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <SparkStar x={116} y={62} size={12} fill={AMBER} />
            <SparkStar x={246} y={54} size={13} fill={VIOLET} />
          </>
        );

      case 219: // Which Box? (3 identical kraft boxes with ?)
        return (
          <>
            {[0, 1, 2].map((i) => (
              <g key={i} transform={`translate(${44 + i * 96}, 80)`}>
                <polygon points="0,18 38,0 76,18 38,36" fill={KRAFT} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
                <polygon points="0,18 38,36 38,94 0,76" fill={KRAFT} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
                <polygon points="38,36 76,18 76,76 38,94" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
                <text x="19" y="69" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="22">?</text>
              </g>
            ))}
          </>
        );

      case 220: // Random Planet
        return (
          <>
            <g transform="translate(180, 125) rotate(-14)">
              <path d="M-112 0 A112 30 0 0 1 112 0" fill="none" stroke={AMBER_SOFT} strokeWidth="14" opacity="0.7" />
              <circle cx="0" cy="0" r="56" fill={CORAL_SOFT} stroke={INK} strokeWidth="3.2" />
              <circle cx="-18" cy="-14" r="10" fill={CORAL} opacity="0.7" />
              <circle cx="20" cy="18" r="14" fill={AMBER} opacity="0.6" />
              <path d="M-112 0 A112 30 0 0 0 112 0" fill="none" stroke={AMBER_SOFT} strokeWidth="14" strokeDasharray="10 6" />
            </g>
          </>
        );

      case 221: // Yes or No?
        return (
          <>
            <g transform="translate(56, 62) rotate(-7)">
              <rect width="112" height="126" rx="16" fill={SAGE} stroke={INK} strokeWidth="3.2" />
              <path d="M36 62 L50 76 L78 44" stroke={CREAM} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
              <text x="56" y="106" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="20">YES</text>
            </g>
            <g transform="translate(192, 62) rotate(7)">
              <rect width="112" height="126" rx="16" fill={CORAL} stroke={INK} strokeWidth="3.2" />
              <path d="M40 46 L72 78 M72 46 L40 78" stroke={CREAM} strokeWidth="7" strokeLinecap="round" />
              <text x="56" y="106" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="20">NO</text>
            </g>
          </>
        );

      case 222: // Lucky Arrow (Brass compass needle spinning)
        return (
          <>
            <circle cx="180" cy="125" r="82" fill={CREAM} stroke={INK} strokeWidth="3.4" />
            <circle cx="180" cy="125" r="66" fill="none" stroke={KRAFT_DARK} strokeWidth="2" strokeDasharray="6 4" />
            <text x="180" y="76" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="14">N</text>
            <text x="234" y="130" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="14">E</text>
            <text x="180" y="182" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="14">S</text>
            <text x="126" y="130" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="14">W</text>
            <g transform="translate(180, 125) rotate(36)">
              <polygon points="0,-54 12,0 0,54 -12,0" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <polygon points="0,-54 12,0 0,0 -12,0" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <circle cx="0" cy="0" r="8" fill={INK} />
            </g>
          </>
        );

      case 223: // Mystery Dice (Symbol dice: Star, Heart, Bolt)
        return (
          <>
            <g transform="translate(80, 74) rotate(-10)">
              <rect width="74" height="74" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
              <SparkStar x={37} y={37} size={18} fill={AMBER} />
            </g>
            <g transform="translate(148, 86) rotate(4)">
              <rect width="84" height="84" rx="16" fill={VIOLET_SOFT} stroke={INK} strokeWidth="3.2" />
              <path d="M42 62 C20 46 20 26 34 26 C40 26 42 32 42 32 C42 32 44 26 50 26 C64 26 64 46 42 62 Z" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            </g>
            <g transform="translate(226, 72) rotate(16)">
              <rect width="66" height="66" rx="12" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
              <polygon points="36,14 20,36 32,36 28,54 46,30 34,30" fill={INK} />
            </g>
          </>
        );

      case 224: // Random Face (Goofy doodle face)
        return (
          <>
            <circle cx="180" cy="126" r="76" fill={AMBER_SOFT} stroke={INK} strokeWidth="3.4" />
            <circle cx="150" cy="108" r="14" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <circle cx="153" cy="110" r="6" fill={INK} />
            <circle cx="212" cy="104" r="19" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <circle cx="208" cy="108" r="7" fill={INK} />
            <ellipse cx="132" cy="134" rx="10" ry="6" fill={CORAL_SOFT} />
            <ellipse cx="228" cy="134" rx="10" ry="6" fill={CORAL_SOFT} />
            <path d="M148 150 Q180 176 214 146" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
          </>
        );

      case 225: // Color Picker (Eyedropper + swatch)
        return (
          <>
            <rect x="64" y="44" width="160" height="162" rx="18" fill={TEAL} stroke={INK} strokeWidth="3.2" />
            <rect x="82" y="152" width="124" height="36" rx="8" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <text x="144" y="176" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="15">#268A84</text>
            <g transform="translate(212, 46) rotate(32)">
              <rect x="8" y="0" width="22" height="30" rx="10" fill={CORAL} stroke={INK} strokeWidth="2.8" />
              <rect x="4" y="28" width="30" height="10" rx="4" fill={INK} />
              <polygon points="10,38 28,38 24,90 14,90" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            </g>
          </>
        );

      case 226: // Lucky Slot (3-reel mini slot machine)
        return (
          <>
            <rect x="62" y="54" width="218" height="146" rx="18" fill={SLATE} stroke={INK} strokeWidth="3.2" />
            {[0, 1, 2].map((i) => (
              <rect key={i} x={78 + i * 64} y="74" width="56" height="82" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            ))}
            <circle cx="106" cy="116" r="14" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <text x="170" y="128" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="34">7</text>
            <SparkStar x={234} y={115} size={15} fill={AMBER} />
            <line x1="280" y1="138" x2="306" y2="78" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <circle cx="308" cy="74" r="12" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          </>
        );

      case 227: // Random Shape (Geometric heptagram/polygon)
        return (
          <>
            <polygon points="180,36 254,84 240,174 180,214 120,174 106,84" fill={VIOLET_SOFT} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <polygon points="180,62 232,102 214,166 146,166 128,102" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <circle cx="180" cy="122" r="22" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 228: // Mystery Bottle
        return (
          <>
            <circle cx="180" cy="125" r="82" fill="none" stroke={KRAFT_DARK} strokeWidth="2.5" strokeDasharray="8 6" />
            <g transform="translate(180, 125) rotate(-42)">
              <rect x="-22" y="-10" width="44" height="68" rx="14" fill={SAGE} stroke={INK} strokeWidth="3.2" />
              <rect x="-10" y="-56" width="20" height="48" rx="6" fill={SAGE_SOFT} stroke={INK} strokeWidth="3" />
              <rect x="-12" y="-64" width="24" height="10" rx="3" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            </g>
            <polygon points="244,58 256,82 232,76" fill={CORAL} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          </>
        );

      case 229: // Pick a Star
        return (
          <>
            <SparkStar x={82} y={134} size={24} fill={SLATE} />
            <SparkStar x={180} y={114} size={38} fill={AMBER_SOFT} />
            <SparkStar x={278} y={134} size={24} fill={SLATE} />
            <TapHand x={196} y={150} rotate={-10} />
          </>
        );

      case 230: // Random Sound
        return (
          <>
            <rect x="78" y="54" width="128" height="142" rx="18" fill={SLATE} stroke={INK} strokeWidth="3.2" />
            <circle cx="142" cy="144" r="36" fill="#171e27" stroke={CREAM} strokeWidth="2.6" />
            <circle cx="142" cy="144" r="14" fill={CORAL} stroke={INK} strokeWidth="2.2" />
            <circle cx="142" cy="84" r="16" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <path d="M226 102 Q246 125 226 148 M248 84 Q278 125 248 166 M270 68 Q308 125 270 182" stroke={TEAL} strokeWidth="4" fill="none" strokeLinecap="round" />
          </>
        );

      case 231: // Tiny Lottery
        return (
          <>
            {[7, 14, 23, 31, 38, 42].map((n, i) => {
              const cx = 86 + (i % 3) * 94;
              const cy = i < 3 ? 84 : 162;
              const fills = [CORAL_SOFT, AMBER_SOFT, SAGE_SOFT, BLUE_SOFT, VIOLET_SOFT, CREAM];
              return (
                <g key={n}>
                  <circle cx={cx} cy={cy} r="32" fill={fills[i]} stroke={INK} strokeWidth="3" />
                  <circle cx={cx} cy={cy} r="18" fill={CREAM} stroke={INK} strokeWidth="2" />
                  <text x={cx} y={cy + 6} textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="15">{String(n).padStart(2, '0')}</text>
                </g>
              );
            })}
          </>
        );

      case 232: // Mystery Orb
        return (
          <>
            <path d="M126 196 H234 L218 172 H142 Z" fill={KRAFT_DARK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <circle cx="180" cy="116" r="64" fill={VIOLET} stroke={INK} strokeWidth="3.2" />
            <ellipse cx="160" cy="96" rx="22" ry="14" transform="rotate(-24 160 96)" fill={VIOLET_SOFT} opacity="0.7" />
            <SparkStar x={198} y={128} size={13} fill={AMBER_SOFT} />
            <SparkStar x={156} y={132} size={8} fill={CREAM} />
          </>
        );

      case 233: // Random Planet Name
        return (
          <>
            <circle cx="180" cy="100" r="48" fill={BLUE} stroke={INK} strokeWidth="3" />
            <ellipse cx="180" cy="100" rx="84" ry="18" transform="rotate(-16 180 100)" fill="none" stroke={AMBER_SOFT} strokeWidth="8" />
            <rect x="78" y="166" width="204" height="42" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <text x="180" y="193" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="16">KEPLER-9X</text>
          </>
        );

      case 234: // Lucky Tile
        return (
          <>
            <g transform="translate(96, 42)">
              {[0, 1, 2].map((r) =>
                [0, 1, 2].map((c) => {
                  const win = r === 1 && c === 1;
                  return (
                    <g key={`${r}-${c}`}>
                      <rect x={c * 58} y={r * 58} width="50" height="50" rx="10" fill={win ? AMBER_SOFT : SLATE} stroke={INK} strokeWidth="2.8" />
                      {win ? <SparkStar x={c * 58 + 25} y={r * 58 + 25} size={14} fill={CORAL} /> : <text x={c * 58 + 25} y={r * 58 + 32} textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="18">?</text>}
                    </g>
                  );
                }),
              )}
            </g>
          </>
        );

      case 235: // Random Symbol (Medallion emblem)
        return (
          <>
            <circle cx="180" cy="125" r="76" fill={AMBER_SOFT} stroke={INK} strokeWidth="3.4" />
            <circle cx="180" cy="125" r="56" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <polygon points="180,82 218,148 142,148" fill="none" stroke={CORAL} strokeWidth="4" strokeLinejoin="round" />
            <circle cx="180" cy="126" r="14" fill={SAGE} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 236: // Magic Wheel
        return (
          <>
            <g transform="translate(180, 128)">
              <circle cx="0" cy="0" r="82" fill={VIOLET} stroke={INK} strokeWidth="3.4" />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <line key={i} x1="0" y1="0" x2={Math.cos((i * Math.PI) / 3) * 78} y2={Math.sin((i * Math.PI) / 3) * 78} stroke={AMBER_SOFT} strokeWidth="3" />
              ))}
              <circle cx="0" cy="0" r="24" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
              <SparkStar x={0} y={0} size={13} fill={CORAL} />
              <polygon points="0,-68 -10,-94 10,-94" fill={AMBER} stroke={INK} strokeWidth="2.4" />
            </g>
          </>
        );

      case 237: // Mystery Potion
        return (
          <>
            <rect x="164" y="48" width="32" height="36" rx="4" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <circle cx="180" cy="144" r="58" fill={CREAM} stroke={INK} strokeWidth="3.2" />
            <path d="M128 144 A52 52 0 0 0 232 144 Z" fill={VIOLET_SOFT} />
            <circle cx="164" cy="156" r="7" fill={ROSE} />
            <circle cx="192" cy="164" r="9" fill={TEAL} />
            <circle cx="178" cy="126" r="5" fill={AMBER_SOFT} />
          </>
        );

      case 238: // Random Pattern
        return (
          <>
            <rect x="68" y="38" width="224" height="174" rx="16" fill={CREAM} stroke={INK} strokeWidth="3.2" />
            {[0, 1, 2, 3].map((c) =>
              [0, 1, 2].map((r) => {
                const x = 96 + c * 52;
                const y = 66 + r * 52;
                return (r + c) % 2 === 0 ? (
                  <circle key={`${r}-${c}`} cx={x} cy={y} r="16" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.2" />
                ) : (
                  <polygon key={`${r}-${c}`} points={`${x},${y - 16} ${x + 16},${y + 14} ${x - 16},${y + 14}`} fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
                );
              }),
            )}
          </>
        );

      case 239: // Which One? (Decision balance A vs B)
        return (
          <>
            <rect x="46" y="70" width="112" height="104" rx="16" fill={SAGE_SOFT} stroke={INK} strokeWidth="3" />
            <text x="102" y="130" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="28">A</text>
            <rect x="202" y="70" width="112" height="104" rx="16" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
            <text x="258" y="130" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="28">B</text>
            <polygon points="102,40 118,62 86,62" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          </>
        );

      case 240: // Lucky Drop (Plinko peg board)
        return (
          <>
            <rect x="78" y="28" width="204" height="196" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
            {[0, 1, 2, 3].map((row) =>
              Array.from({length: row + 3}).map((_, idx) => (
                <circle key={`${row}-${idx}`} cx={180 - (row + 2) * 14 + idx * 28} cy={58 + row * 32} r="4.5" fill={SLATE} />
              )),
            )}
            <circle cx="192" cy="108" r="10" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <rect x="92" y="182" width="54" height="28" rx="6" fill={BLUE_SOFT} stroke={INK} strokeWidth="2" />
            <rect x="153" y="182" width="54" height="28" rx="6" fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
            <rect x="214" y="182" width="54" height="28" rx="6" fill={SAGE_SOFT} stroke={INK} strokeWidth="2" />
            <text x="180" y="201" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="13">×5</text>
          </>
        );

      case 241: // Mystery Tunnel
        return (
          <>
            {[96, 76, 56, 36, 18].map((r, i) => {
              const fills = [SLATE, BLUE, TEAL, VIOLET, AMBER_SOFT];
              return <circle key={r} cx="180" cy="125" r={r} fill={fills[i]} stroke={INK} strokeWidth="2.6" />;
            })}
          </>
        );

      case 242: // Random Firework
        return (
          <>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const a = (i * Math.PI) / 4;
              return <line key={i} x1={122 + Math.cos(a) * 16} y1={96 + Math.sin(a) * 16} x2={122 + Math.cos(a) * 50} y2={96 + Math.sin(a) * 50} stroke={i % 2 === 0 ? CORAL_SOFT : AMBER_SOFT} strokeWidth="4" strokeLinecap="round" />;
            })}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const a = (i * Math.PI) / 4;
              return <line key={i} x1={242 + Math.cos(a) * 12} y1={134 + Math.sin(a) * 12} x2={242 + Math.cos(a) * 40} y2={134 + Math.sin(a) * 40} stroke={i % 2 === 0 ? TEAL : ROSE} strokeWidth="3.5" strokeLinecap="round" />;
            })}
          </>
        );

      case 243: // Lucky Fish
        return (
          <>
            <path d="M180 28 V92" stroke={INK} strokeWidth="2.6" strokeDasharray="5 4" />
            <g transform="translate(180, 134)">
              <polygon points="44,0 74,-22 74,22" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <ellipse cx="0" cy="0" rx="52" ry="30" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
              <circle cx="-24" cy="-6" r="5" fill={INK} />
              <path d="M-4 -14 Q6 0 -4 14" stroke={INK} strokeWidth="2.2" fill="none" />
            </g>
          </>
        );

      case 244: // Random Flag
        return (
          <>
            <line x1="108" y1="38" x2="108" y2="216" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <g transform="translate(110, 44)">
              <rect width="146" height="96" rx="8" fill={CREAM} stroke={INK} strokeWidth="3" />
              <rect x="0" y="0" width="48" height="96" rx="6" fill={BLUE} />
              <rect x="98" y="0" width="48" height="96" rx="6" fill={CORAL} />
              <rect width="146" height="96" rx="8" fill="none" stroke={INK} strokeWidth="3" />
            </g>
          </>
        );

      case 245: // Mystery Machine (Gachapon / capsule dispenser)
        return (
          <>
            <rect x="114" y="96" width="132" height="114" rx="16" fill={CORAL} stroke={INK} strokeWidth="3.2" />
            <circle cx="180" cy="76" r="56" fill={CREAM} stroke={INK} strokeWidth="3.2" />
            <circle cx="162" cy="74" r="14" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <circle cx="196" cy="82" r="14" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
            <circle cx="178" cy="54" r="12" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
            <rect x="150" y="156" width="60" height="36" rx="8" fill={SLATE} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 246: // Random Galaxy
        return (
          <>
            <ellipse cx="180" cy="125" rx="108" ry="42" transform="rotate(-22 180 125)" fill="none" stroke={VIOLET_SOFT} strokeWidth="14" opacity="0.55" />
            <ellipse cx="180" cy="125" rx="70" ry="26" transform="rotate(-22 180 125)" fill="none" stroke={BLUE_SOFT} strokeWidth="10" opacity="0.7" />
            <circle cx="180" cy="125" r="22" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
            <SparkStar x={108} y={84} size={9} fill={CREAM} />
            <SparkStar x={256} y={162} size={10} fill={AMBER} />
          </>
        );

      case 247: // Lucky Balloon
        return (
          <>
            <ellipse cx="116" cy="108" rx="30" ry="38" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.8" />
            <ellipse cx="180" cy="86" rx="34" ry="42" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
            <ellipse cx="244" cy="112" rx="30" ry="38" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
            <path d="M116 146 L112 206 M180 128 L180 206 M244 150 L248 206" stroke={INK} strokeWidth="2" />
            <SparkStar x={180} y={84} size={13} fill={CORAL} />
          </>
        );

      case 248: // Random Portal
        return (
          <>
            <ellipse cx="180" cy="125" rx="72" ry="90" fill={VIOLET} stroke={INK} strokeWidth="3.4" />
            <ellipse cx="180" cy="125" rx="52" ry="68" fill={TEAL} stroke={CREAM} strokeWidth="3" strokeDasharray="8 6" />
            <ellipse cx="180" cy="125" rx="30" ry="42" fill={AMBER_SOFT} />
          </>
        );

      case 249: // Mystery Cube (Isometric cube with carved icons)
        return (
          <>
            <g transform="translate(180, 125)">
              <polygon points="0,-72 64,-36 0,0 -64,-36" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
              <polygon points="-64,-36 0,0 0,74 -64,38" fill={KRAFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
              <polygon points="0,0 64,-36 64,38 0,74" fill={KRAFT_DARK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
              <SparkStar x={0} y={-36} size={11} fill={CORAL} />
              <text x="-32" y="28" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="22">?</text>
            </g>
          </>
        );

      case 250: // Surprise Generator
        return (
          <>
            <rect x="64" y="42" width="232" height="166" rx="22" fill={CREAM} stroke={INK} strokeWidth="3.2" />
            <circle cx="118" cy="108" r="24" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <polygon points="180,82 204,128 156,128" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <rect x="220" y="84" width="44" height="44" rx="10" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.6" />
            <rect x="114" y="150" width="132" height="34" rx="17" fill={SLATE} stroke={INK} strokeWidth="2.6" />
            <text x="180" y="173" textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="14">TẠO BẤT NGỜ</text>
          </>
        );

      // ASMR & Satisfying (251–300)
      case 251: // Squish Pop
        return (
          <>
            <ellipse cx="180" cy="192" rx="84" ry="14" fill={ROSE} opacity="0.22" />
            <path d="M104 176 C98 118 114 82 180 82 C246 82 262 118 256 176 C244 190 116 190 104 176 Z" fill={ROSE} stroke={INK} strokeWidth="3.2" />
            <ellipse cx="152" cy="106" rx="26" ry="10" transform="rotate(-14 152 106)" fill="#ffdbe5" opacity="0.7" />
            <TapHand x={198} y={66} rotate={-18} />
          </>
        );

      case 252: // Jelly Press
        return (
          <>
            <path d="M98 188 L112 100 H248 L262 188 Z" fill={AMBER_SOFT} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <ellipse cx="180" cy="100" rx="68" ry="16" fill={CORAL_SOFT} stroke={INK} strokeWidth="3" />
            <ellipse cx="164" cy="96" rx="22" ry="6" fill={CREAM} opacity="0.65" />
            <TapHand x={190} y={78} rotate={-10} />
          </>
        );

      case 253: // Slime Stretch
        return (
          <>
            <path d="M56 130 C92 78 134 158 180 120 C226 82 268 158 304 114 C314 148 278 192 222 162 C180 140 132 192 56 130 Z" fill="#5fd0a6" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <circle cx="122" cy="128" r="7" fill={CREAM} opacity="0.75" />
            <circle cx="218" cy="134" r="9" fill={CREAM} opacity="0.75" />
            <circle cx="268" cy="126" r="5" fill={CREAM} opacity="0.75" />
          </>
        );

      case 254: // Bubble Wrap
        return (
          <>
            <rect x="64" y="36" width="232" height="178" rx="16" fill="#d9eef7" stroke={INK} strokeWidth="3" />
            {[0, 1, 2, 3].map((c) =>
              [0, 1, 2].map((r) => {
                const popped = (r === 1 && c === 1) || (r === 2 && c === 2);
                const cx = 100 + c * 54;
                const cy = 72 + r * 52;
                return popped ? (
                  <path key={`${r}-${c}`} d={`M${cx - 12} ${cy - 6} L${cx + 12} ${cy + 6} M${cx - 10} ${cy + 8} L${cx + 10} ${cy - 8}`} stroke={BLUE} strokeWidth="2.8" strokeLinecap="round" />
                ) : (
                  <g key={`${r}-${c}`}>
                    <circle cx={cx} cy={cy} r="20" fill="#ffffff" stroke={BLUE} strokeWidth="2.2" />
                    <ellipse cx={cx - 6} cy={cy - 7} rx="6" ry="3.5" transform={`rotate(-25 ${cx - 6} ${cy - 7})`} fill={BLUE_SOFT} opacity="0.6" />
                  </g>
                );
              }),
            )}
          </>
        );

      case 255: // Soft Crush
        return (
          <>
            <rect x="114" y="102" width="132" height="82" rx="12" fill={VIOLET_SOFT} stroke={INK} strokeWidth="3" />
            <rect x="122" y="114" width="24" height="24" rx="4" fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
            <rect x="214" y="124" width="20" height="20" rx="4" fill={CORAL_SOFT} stroke={INK} strokeWidth="2" />
            <g transform="translate(180, 74) rotate(-8)">
              <rect x="-78" y="-18" width="156" height="36" rx="18" fill={KRAFT} stroke={INK} strokeWidth="3" />
            </g>
          </>
        );

      case 256: // Foam Squeeze
        return (
          <>
            <path d="M96 64 Q180 94 264 64 L264 184 Q180 154 96 184 Z" fill={AMBER_SOFT} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <circle cx="138" cy="112" r="7" fill={AMBER} />
            <circle cx="182" cy="126" r="9" fill={AMBER} />
            <circle cx="224" cy="108" r="6" fill={AMBER} />
            <circle cx="158" cy="146" r="5" fill={CREAM} />
            <circle cx="206" cy="142" r="6" fill={CREAM} />
          </>
        );

      case 257: // Marshmallow Tap
        return (
          <>
            <g transform="translate(86, 102)">
              <rect width="78" height="74" rx="22" fill={CREAM} stroke={INK} strokeWidth="3" />
              <ellipse cx="39" cy="18" rx="34" ry="12" fill="#ffffff" stroke={INK} strokeWidth="2.4" />
            </g>
            <g transform="translate(192, 92)">
              <rect width="84" height="84" rx="24" fill="#fff1f4" stroke={INK} strokeWidth="3" />
              <ellipse cx="42" cy="20" rx="36" ry="12" fill="#ffffff" stroke={INK} strokeWidth="2.4" />
            </g>
            <TapHand x={232} y={76} rotate={-14} />
          </>
        );

      case 258: // Rubber Bounce
        return (
          <>
            <ellipse cx="180" cy="188" rx="96" ry="18" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <path d="M96 168 Q128 84 180 120" stroke={CORAL} strokeWidth="2.8" strokeDasharray="6 6" fill="none" />
            <circle cx="180" cy="116" r="42" fill={CORAL} stroke={INK} strokeWidth="3.2" />
            <ellipse cx="166" cy="100" rx="14" ry="8" transform="rotate(-24 166 100)" fill={CORAL_SOFT} />
          </>
        );

      case 259: // Puffy Clouds
        return (
          <>
            <path d="M94 166 C66 166 56 132 82 118 C82 82 126 68 152 88 C176 62 228 74 236 108 C272 108 284 156 248 166 Z" fill={CREAM} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <circle cx="144" cy="128" r="4" fill={INK} />
            <circle cx="204" cy="128" r="4" fill={INK} />
            <path d="M166 136 Q174 142 182 136" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <TapHand x={212} y={84} rotate={-16} />
          </>
        );

      case 260: // Jelly Drip
        return (
          <>
            <ellipse cx="180" cy="196" rx="96" ry="16" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <path d="M112 188 L126 98 Q180 76 234 98 L248 188 Z" fill={VIOLET_SOFT} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M126 98 Q180 76 234 98 Q226 126 208 118 Q192 136 180 112 Q162 132 148 116 Q134 128 126 98 Z" fill={ROSE} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 261: // Perfect Slice
        return (
          <>
            <rect x="64" y="138" width="232" height="58" rx="10" fill={KRAFT} stroke={INK} strokeWidth="3" />
            <rect x="86" y="90" width="124" height="56" rx="8" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.8" />
            <g transform="translate(226, 98) rotate(12)">
              <rect width="22" height="52" rx="5" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
            </g>
            <g transform="translate(200, 36) rotate(14)">
              <rect x="0" y="28" width="12" height="62" rx="4" fill="#e5ebf2" stroke={INK} strokeWidth="2.6" />
              <rect x="-2" y="0" width="16" height="32" rx="5" fill={SLATE} stroke={INK} strokeWidth="2.4" />
            </g>
          </>
        );

      case 262: // Soap Cutting
        return (
          <>
            <rect x="92" y="96" width="142" height="78" rx="12" fill={VIOLET_SOFT} stroke={INK} strokeWidth="3" />
            <line x1="94" y1="122" x2="232" y2="122" stroke={CREAM} strokeWidth="2.2" />
            <line x1="94" y1="146" x2="232" y2="146" stroke={SAGE_SOFT} strokeWidth="2.2" />
            <path d="M242 98 C264 106 266 138 242 152 C264 160 264 184 238 190" fill={VIOLET_SOFT} stroke={INK} strokeWidth="2.8" />
            <rect x="218" y="42" width="12" height="64" rx="4" transform="rotate(14 218 42)" fill="#e8eef4" stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 263: // Kinetic Sand
        return (
          <>
            <rect x="58" y="164" width="244" height="32" rx="8" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.8" />
            <polygon points="88,164 134,82 226,82 246,164" fill="#e3a968" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <polygon points="244,104 268,164 238,164" fill="#d9934c" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <rect x="228" y="44" width="12" height="68" rx="4" transform="rotate(16 228 44)" fill="#e8edf2" stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 264: // Clean Cut
        return (
          <>
            <rect x="86" y="88" width="124" height="86" rx="10" fill={SAGE_SOFT} stroke={INK} strokeWidth="3" />
            <rect x="224" y="102" width="38" height="86" rx="8" transform="rotate(12 224 102)" fill={TEAL} stroke={INK} strokeWidth="2.8" />
            <line x1="214" y1="46" x2="214" y2="196" stroke={CORAL} strokeWidth="3" strokeDasharray="7 5" />
          </>
        );

      case 265: // Fruit Slice (Watermelon + Kiwi)
        return (
          <>
            <g transform="translate(122, 134) rotate(-18)">
              <path d="M-56 0 A56 56 0 0 0 56 0 Z" fill={SAGE} stroke={INK} strokeWidth="3" />
              <path d="M-46 0 A46 46 0 0 0 46 0 Z" fill={CORAL} />
              <circle cx="-16" cy="18" r="3" fill={INK} />
              <circle cx="0" cy="24" r="3" fill={INK} />
              <circle cx="16" cy="18" r="3" fill={INK} />
            </g>
            <g transform="translate(238, 122) rotate(14)">
              <circle cx="0" cy="0" r="42" fill="#8bb958" stroke={INK} strokeWidth="3" />
              <circle cx="0" cy="0" r="14" fill="#e9f5c9" />
              <circle cx="18" cy="8" r="2.5" fill={INK} />
              <circle cx="-18" cy="-8" r="2.5" fill={INK} />
            </g>
          </>
        );

      case 266: // Foam Cube
        return (
          <>
            <g transform="translate(88, 66)">
              {[0, 1, 2].map((i) => (
                <rect key={i} x={i * 58} y="16" width="52" height="92" rx="8" fill={[ROSE, AMBER_SOFT, TEAL][i]} stroke={INK} strokeWidth="2.8" />
              ))}
            </g>
            <line x1="143" y1="44" x2="143" y2="196" stroke={INK} strokeWidth="2.4" strokeDasharray="6 4" />
          </>
        );

      case 267: // Chalk Cut
        return (
          <>
            <g transform="translate(76, 86) rotate(-12)">
              <rect width="128" height="44" rx="8" fill="#f7c8dc" stroke={INK} strokeWidth="2.8" />
            </g>
            <g transform="translate(178, 134) rotate(14)">
              <rect width="84" height="40" rx="8" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
            </g>
            <circle cx="212" cy="96" r="6" fill={CREAM} />
            <circle cx="228" cy="112" r="4" fill={CREAM} />
          </>
        );

      case 268: // Paper Shred
        return (
          <>
            <rect x="86" y="34" width="188" height="94" rx="8" fill={CREAM} stroke={INK} strokeWidth="3" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect key={i} x={94 + i * 29} y="128" width="22" height={64 + (i % 2) * 14} rx="4" fill={i % 2 === 0 ? CREAM : KRAFT} stroke={INK} strokeWidth="2.4" />
            ))}
          </>
        );

      case 269: // Soap Carve
        return (
          <>
            <rect x="88" y="88" width="184" height="92" rx="16" fill={SAGE_SOFT} stroke={INK} strokeWidth="3.2" />
            <path d="M114 90 Q142 54 176 90 Q206 54 234 90" fill="none" stroke={SAGE} strokeWidth="6" strokeLinecap="round" />
            <path d="M134 148 Q162 114 198 148" fill="none" stroke={CREAM} strokeWidth="4" strokeLinecap="round" />
          </>
        );

      case 270: // Slice the Grid
        return (
          <>
            <g transform="translate(96, 42)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => (
                  <rect key={`${r}-${c}`} x={c * 42} y={r * 42} width="38" height="38" rx="6" fill={(r + c) % 2 === 0 ? AMBER_SOFT : CORAL_SOFT} stroke={INK} strokeWidth="2.2" />
                )),
              )}
            </g>
            <line x1="80" y1="125" x2="280" y2="125" stroke={CORAL} strokeWidth="3" strokeDasharray="7 5" />
          </>
        );

      // Water & Liquid (271–280)
      case 271: // Water Drop
        return (
          <>
            <ellipse cx="180" cy="176" rx="94" ry="20" fill="none" stroke={BLUE} strokeWidth="3" />
            <ellipse cx="180" cy="176" rx="54" ry="11" fill="none" stroke={TEAL} strokeWidth="2.5" />
            <path d="M180 44 C202 82 210 104 210 120 A30 30 0 1 1 150 120 C150 104 158 82 180 44 Z" fill={BLUE_SOFT} stroke={INK} strokeWidth="3" />
            <ellipse cx="170" cy="116" rx="6" ry="12" transform="rotate(-12 170 116)" fill={CREAM} opacity="0.7" />
          </>
        );

      case 272: // Liquid Pour
        return (
          <>
            <g transform="translate(76, 44) rotate(32)">
              <rect width="62" height="84" rx="10" fill={CREAM} stroke={INK} strokeWidth="3" />
              <rect x="6" y="42" width="50" height="36" rx="6" fill={TEAL} opacity="0.7" />
            </g>
            <path d="M150 96 Q192 98 198 156" stroke={TEAL} strokeWidth="10" strokeLinecap="round" fill="none" />
            <rect x="166" y="138" width="76" height="76" rx="10" fill={CREAM} stroke={INK} strokeWidth="3" />
            <rect x="172" y="168" width="64" height="40" rx="6" fill={BLUE_SOFT} />
          </>
        );

      case 273: // Color Drip
        return (
          <>
            <g transform="translate(166, 28)">
              <rect x="6" y="0" width="16" height="26" rx="7" fill={CORAL} stroke={INK} strokeWidth="2.4" />
              <polygon points="8,26 20,26 16,66 12,66" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            </g>
            <circle cx="180" cy="108" r="8" fill={ROSE} stroke={INK} strokeWidth="2" />
            <ellipse cx="180" cy="168" rx="92" ry="34" fill={CREAM} stroke={INK} strokeWidth="3" />
            <circle cx="164" cy="168" r="22" fill={ROSE} opacity="0.65" />
            <circle cx="198" cy="168" r="18" fill={TEAL} opacity="0.65" />
          </>
        );

      case 274: // Water Ripple
        return (
          <>
            {[112, 82, 54, 28].map((r, i) => (
              <ellipse key={r} cx="180" cy="132" rx={r} ry={r * 0.45} fill="none" stroke={i % 2 === 0 ? BLUE : TEAL} strokeWidth="3" opacity={0.45 + i * 0.15} />
            ))}
            <circle cx="180" cy="128" r="9" fill={SLATE} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 275: // Bubble Bath
        return (
          <>
            <path d="M72 132 H288 L266 196 H94 Z" fill={CREAM} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            {[112, 148, 184, 220, 248].map((cx, i) => (
              <circle key={cx} cx={cx} cy={126 - (i % 2) * 10} r={22 + (i % 3) * 4} fill="#ffffff" stroke={BLUE_SOFT} strokeWidth="2.4" />
            ))}
            <circle cx="180" cy="96" r="18" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
            <polygon points="196,96 208,100 196,104" fill={CORAL} stroke={INK} strokeWidth="1.8" />
            <circle cx="186" cy="92" r="3" fill={INK} />
          </>
        );

      case 276: // Liquid Mix
        return (
          <>
            <circle cx="180" cy="128" r="78" fill={CREAM} stroke={INK} strokeWidth="3.2" />
            <path d="M118 128 C124 76 192 66 206 106 C218 142 152 178 142 138" fill="none" stroke={CORAL_SOFT} strokeWidth="16" strokeLinecap="round" />
            <path d="M242 128 C236 180 168 188 154 148" fill="none" stroke={VIOLET_SOFT} strokeWidth="16" strokeLinecap="round" />
          </>
        );

      case 277: // Rain Window
        return (
          <>
            <rect x="64" y="34" width="232" height="182" rx="14" fill={SLATE} stroke={INK} strokeWidth="3.2" />
            <line x1="180" y1="34" x2="180" y2="216" stroke={CREAM} strokeWidth="3" opacity="0.4" />
            <line x1="64" y1="125" x2="296" y2="125" stroke={CREAM} strokeWidth="3" opacity="0.4" />
            <path d="M98 62 L134 146" stroke={BLUE_SOFT} strokeWidth="8" strokeLinecap="round" opacity="0.65" />
            <circle cx="236" cy="78" r="7" fill={BLUE_SOFT} />
            <circle cx="256" cy="112" r="5" fill={BLUE_SOFT} />
            <circle cx="220" cy="162" r="8" fill={BLUE_SOFT} />
          </>
        );

      case 278: // Ink Flow
        return (
          <>
            <circle cx="176" cy="130" r="56" fill={SLATE} opacity="0.72" />
            <circle cx="206" cy="118" r="38" fill={BLUE} opacity="0.52" />
            <circle cx="144" cy="144" r="30" fill={INK} opacity="0.58" />
            <g transform="translate(232, 34) rotate(28)">
              <rect width="12" height="84" rx="5" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.4" />
              <polygon points="0,84 12,84 6,104" fill={INK} />
            </g>
          </>
        );

      case 279: // Pour Perfect
        return (
          <>
            <rect x="130" y="48" width="100" height="158" rx="12" fill={CREAM} stroke={INK} strokeWidth="3.2" />
            <rect x="136" y="88" width="88" height="112" rx="8" fill={BLUE_SOFT} />
            <line x1="118" y1="86" x2="242" y2="86" stroke={CORAL} strokeWidth="3.2" strokeDasharray="6 4" />
            <text x="252" y="90" fill={CORAL} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="12">100%</text>
          </>
        );

      case 280: // Floating Bubbles
        return (
          <>
            <circle cx="116" cy="96" r="36" fill="#ffffff" opacity="0.65" stroke={BLUE} strokeWidth="2.6" />
            <circle cx="218" cy="86" r="46" fill="#ffffff" opacity="0.65" stroke={VIOLET} strokeWidth="2.6" />
            <circle cx="164" cy="166" r="30" fill="#ffffff" opacity="0.65" stroke={TEAL} strokeWidth="2.6" />
            <circle cx="258" cy="162" r="22" fill="#ffffff" opacity="0.65" stroke={ROSE} strokeWidth="2.4" />
          </>
        );

      // Texture & Material (281–290)
      case 281: // Sand Swipe
        return (
          <>
            <rect x="46" y="46" width="268" height="158" rx="16" fill={KRAFT} stroke={INK} strokeWidth="3.2" />
            <rect x="60" y="60" width="240" height="130" rx="10" fill="#efe2c8" stroke={INK} strokeWidth="2.2" />
            <path d="M74 92 Q150 74 282 94 M74 114 Q150 96 282 116 M74 136 Q150 118 282 138" stroke={KRAFT_DARK} strokeWidth="4" fill="none" strokeLinecap="round" />
            <g transform="translate(226, 72) rotate(22)">
              <rect x="0" y="0" width="10" height="62" rx="4" fill={SAGE} stroke={INK} strokeWidth="2.4" />
              <rect x="-14" y="58" width="38" height="10" rx="3" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.4" />
            </g>
          </>
        );

      case 282: // Pebble Stack
        return (
          <>
            <ellipse cx="180" cy="196" rx="92" ry="14" fill={KRAFT_DARK} opacity="0.45" />
            <ellipse cx="180" cy="172" rx="68" ry="20" fill="#7d848a" stroke={INK} strokeWidth="3" />
            <ellipse cx="180" cy="138" rx="52" ry="17" fill="#9ea6ad" stroke={INK} strokeWidth="3" />
            <ellipse cx="180" cy="108" rx="38" ry="14" fill="#c3c9ce" stroke={INK} strokeWidth="2.8" />
            <ellipse cx="180" cy="82" rx="26" ry="11" fill={CREAM} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 283: // Wood Tap
        return (
          <>
            <rect x="58" y="96" width="68" height="96" rx="10" fill={KRAFT} stroke={INK} strokeWidth="3" />
            <rect x="146" y="76" width="68" height="116" rx="10" fill="#c29866" stroke={INK} strokeWidth="3" />
            <rect x="234" y="108" width="68" height="84" rx="10" fill={KRAFT_DARK} stroke={INK} strokeWidth="3" />
            <g transform="translate(174, 34) rotate(-28)">
              <rect x="0" y="12" width="10" height="54" rx="4" fill={SLATE} stroke={INK} strokeWidth="2.2" />
              <circle cx="5" cy="10" r="10" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            </g>
          </>
        );

      case 284: // Glass Touch
        return (
          <>
            <g transform="translate(68, 46)">
              <rect x="0" y="0" width="106" height="74" rx="12" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
              <rect x="118" y="0" width="106" height="74" rx="12" fill={ROSE} opacity="0.82" stroke={INK} strokeWidth="2.8" />
              <rect x="0" y="86" width="106" height="74" rx="12" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
              <rect x="118" y="86" width="106" height="74" rx="12" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.8" />
            </g>
            <SparkStar x={118} y={84} size={11} fill={CREAM} />
          </>
        );

      case 285: // Velvet Brush
        return (
          <>
            <rect x="64" y="54" width="232" height="142" rx="18" fill="#8b263e" stroke={INK} strokeWidth="3.2" />
            <path d="M92 146 Q178 88 264 132" stroke="#c84c68" strokeWidth="28" strokeLinecap="round" fill="none" />
            <g transform="translate(216, 48) rotate(26)">
              <rect width="38" height="24" rx="6" fill={KRAFT} stroke={INK} strokeWidth="2.4" />
              <rect x="2" y="24" width="34" height="22" rx="3" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            </g>
          </>
        );

      case 286: // Paper Fold
        return (
          <>
            <g transform="translate(180, 126)">
              <polygon points="-86,44 0,-64 86,44" fill={CREAM} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
              <polygon points="0,-64 86,44 0,44" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
              <line x1="0" y1="-64" x2="0" y2="44" stroke={CORAL} strokeWidth="2.8" strokeDasharray="6 4" />
            </g>
          </>
        );

      case 287: // Crystal Tap
        return (
          <>
            <polygon points="106,184 126,74 152,184" fill={BLUE_SOFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <polygon points="146,192 180,44 214,192" fill={VIOLET_SOFT} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <polygon points="208,184 234,88 256,184" fill={TEAL} opacity="0.82" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <SparkStar x={180} y={40} size={11} fill={CREAM} />
          </>
        );

      case 288: // Gravel Crunch
        return (
          <>
            <rect x="58" y="64" width="244" height="122" rx="22" fill={KRAFT_DARK} stroke={INK} strokeWidth="3.2" />
            {[
              [106, 114, 18, '#8d949c'],
              [142, 102, 20, '#b5bbc2'],
              [184, 116, 22, '#737980'],
              [224, 104, 18, '#a6aeb5'],
              [254, 128, 17, '#8d949c'],
              [122, 146, 20, '#c3c8ce'],
              [164, 148, 19, '#8d949c'],
              [206, 146, 21, '#b5bbc2'],
            ].map(([cx, cy, r, fill], idx) => (
              <circle key={idx} cx={cx as number} cy={cy as number} r={r as number} fill={fill as string} stroke={INK} strokeWidth="2.4" />
            ))}
          </>
        );

      case 289: // Soft Brush
        return (
          <>
            <circle cx="136" cy="144" r="38" fill="#ffffff" opacity="0.65" />
            <circle cx="164" cy="156" r="24" fill="#ffffff" opacity="0.65" />
            <g transform="translate(184, 52) rotate(32)">
              <rect x="8" y="0" width="24" height="72" rx="8" fill={SLATE} stroke={INK} strokeWidth="2.8" />
              <path d="M-2 72 H42 L50 112 Q20 124 -10 112 Z" fill={ROSE} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            </g>
          </>
        );

      case 290: // Texture Match
        return (
          <>
            <g transform="translate(76, 40)">
              <rect x="0" y="0" width="98" height="78" rx="12" fill={KRAFT} stroke={INK} strokeWidth="2.8" />
              <line x1="12" y1="26" x2="86" y2="26" stroke={KRAFT_DARK} strokeWidth="3" />
              <line x1="12" y1="52" x2="86" y2="52" stroke={KRAFT_DARK} strokeWidth="3" />

              <rect x="110" y="0" width="98" height="78" rx="12" fill="#9ea6ad" stroke={INK} strokeWidth="2.8" />
              <circle cx="159" cy="39" r="18" fill="#737980" stroke={INK} strokeWidth="2.2" />

              <rect x="0" y="90" width="98" height="78" rx="12" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
              <line x1="18" y1="106" x2="44" y2="150" stroke={CREAM} strokeWidth="4" strokeLinecap="round" />

              <rect x="110" y="90" width="98" height="78" rx="12" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
              <circle cx="142" cy="122" r="5" fill={AMBER} />
              <circle cx="172" cy="138" r="6" fill={AMBER} />
            </g>
          </>
        );

      // Relaxing Sounds (291–300)
      case 291: // Rain Drops
        return (
          <>
            <rect x="64" y="38" width="232" height="174" rx="16" fill={SLATE} stroke={INK} strokeWidth="3.2" />
            {[
              [112, 78],
              [162, 68],
              [224, 86],
              [136, 134],
              [194, 126],
              [248, 152],
            ].map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r="7" fill={BLUE_SOFT} />
                <circle cx={x} cy={y} r="14" fill="none" stroke={BLUE_SOFT} strokeWidth="1.6" opacity="0.55" />
              </g>
            ))}
          </>
        );

      case 292: // Wind Chimes
        return (
          <>
            <ellipse cx="180" cy="54" rx="68" ry="12" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.8" />
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i}>
                <line x1={126 + i * 27} y1="62" x2={126 + i * 27} y2="80" stroke={INK} strokeWidth="2" />
                <rect x={120 + i * 27} y="80" width="12" height={64 + ((i * 17) % 44)} rx="6" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
              </g>
            ))}
          </>
        );

      case 293: // Tiny Piano (Wooden kalimba / toy piano)
        return (
          <>
            <rect x="68" y="64" width="224" height="128" rx="18" fill={KRAFT} stroke={INK} strokeWidth="3.2" />
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <rect key={i} x={86 + i * 28} y="84" width="20" height={64 + Math.abs(3 - i) * 6} rx="6" fill={CREAM} stroke={INK} strokeWidth="2.2" />
            ))}
            <circle cx="180" cy="44" r="7" fill={CORAL} />
            <path d="M187 44 V22 L202 26" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </>
        );

      case 294: // Crystal Bells
        return (
          <>
            <path d="M116 144 C116 92 142 64 180 64 C218 64 244 92 244 144 L258 164 H102 Z" fill={VIOLET_SOFT} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <circle cx="180" cy="176" r="14" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            <path d="M88 118 A102 102 0 0 0 88 156 M272 118 A102 102 0 0 1 272 156" stroke={VIOLET} strokeWidth="3.2" strokeLinecap="round" fill="none" />
          </>
        );

      case 295: // Ocean Waves
        return (
          <>
            <path d="M36 138 Q108 106 180 136 T324 128 V214 H36 Z" fill={BLUE} stroke={INK} strokeWidth="2.8" />
            <path d="M36 164 Q108 138 180 164 T324 156 V214 H36 Z" fill={TEAL} stroke={INK} strokeWidth="2.6" />
            <path d="M36 190 Q120 174 196 190 T324 186 V214 H36 Z" fill={CREAM} opacity="0.85" />
          </>
        );

      case 296: // Night Crickets
        return (
          <>
            <path d="M254 44 A26 26 0 1 1 224 76 A20 20 0 0 0 254 44 Z" fill={AMBER_SOFT} />
            <circle cx="106" cy="144" r="7" fill="#d8ff78" />
            <circle cx="106" cy="144" r="16" fill="#d8ff78" opacity="0.28" />
            <circle cx="186" cy="112" r="6" fill="#d8ff78" />
            <circle cx="186" cy="112" r="14" fill="#d8ff78" opacity="0.28" />
            <circle cx="246" cy="154" r="8" fill="#d8ff78" />
            <circle cx="246" cy="154" r="18" fill="#d8ff78" opacity="0.28" />
            <path d="M64 218 L78 168 M92 218 L96 156 M268 218 L256 164 M288 218 L298 172" stroke={SAGE} strokeWidth="5" strokeLinecap="round" />
          </>
        );

      case 297: // Singing Bowl
        return (
          <>
            <ellipse cx="180" cy="188" rx="84" ry="16" fill={CORAL} stroke={INK} strokeWidth="2.8" />
            <path d="M98 118 H262 C262 168 228 184 180 184 C132 184 98 168 98 118 Z" fill={AMBER} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <ellipse cx="180" cy="118" rx="82" ry="16" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
            <g transform="translate(234, 60) rotate(26)">
              <rect width="14" height="72" rx="7" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.6" />
            </g>
          </>
        );

      case 298: // Paper Crinkle
        return (
          <>
            <polygon points="180,52 248,84 264,148 214,196 132,192 96,136 118,74" fill={KRAFT} stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
            <polyline points="118,74 176,118 248,84" fill="none" stroke={INK} strokeWidth="2.4" />
            <polyline points="176,118 162,192" fill="none" stroke={INK} strokeWidth="2.4" />
            <polyline points="96,136 176,118 264,148" fill="none" stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 299: // Soft Tapping
        return (
          <>
            <rect x="64" y="64" width="108" height="58" rx="12" fill={KRAFT} stroke={INK} strokeWidth="2.8" />
            <rect x="188" y="64" width="108" height="58" rx="12" fill="#9ea6ad" stroke={INK} strokeWidth="2.8" />
            <rect x="64" y="138" width="108" height="58" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <rect x="188" y="138" width="108" height="58" rx="12" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            <TapHand x={128} y={108} rotate={-14} />
          </>
        );

      case 300: // Ambient Mixer (5-channel cozy audio console)
      default:
        return (
          <>
            <rect x="52" y="42" width="256" height="166" rx="18" fill={SLATE} stroke={INK} strokeWidth="3.2" />
            {[
              [88, 128, BLUE_SOFT],
              [134, 88, CORAL_SOFT],
              [180, 114, TEAL],
              [226, 76, AMBER_SOFT],
              [272, 136, VIOLET_SOFT],
            ].map(([x, knobY, col], idx) => (
              <g key={idx}>
                <line x1={x as number} y1="68" x2={x as number} y2="178" stroke="#47596d" strokeWidth="6" strokeLinecap="round" />
                <line x1={x as number} y1={knobY as number} x2={x as number} y2="178" stroke={col as string} strokeWidth="6" strokeLinecap="round" />
                <rect x={(x as number) - 12} y={(knobY as number) - 8} width="24" height="16" rx="5" fill={CREAM} stroke={INK} strokeWidth="2.4" />
              </g>
            ))}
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
