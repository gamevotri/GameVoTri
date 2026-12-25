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
  SAGE,
  SAGE_SOFT,
  SLATE,
  SparkStar,
  TEAL,
  VIOLET,
  renderBackdrop,
} from './bgSystem';

const P = [BLUE, CORAL, SAGE, AMBER];
const PS = [BLUE_SOFT, CORAL_SOFT, SAGE_SOFT, AMBER_SOFT];

function FourDots({cx, cy, r = 13, gap = 34}: {cx: number; cy: number; r?: number; gap?: number}) {
  const pts: [number, number][] = [
    [cx - gap, cy - gap * 0.52],
    [cx + gap, cy - gap * 0.52],
    [cx - gap * 0.8, cy + gap * 0.6],
    [cx + gap * 0.8, cy + gap * 0.6],
  ];
  return (
    <>
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={P[i]} stroke={INK} strokeWidth="2.6" />
      ))}
    </>
  );
}

export function renderParty4PCover(gameId: string): ReactNode {
  if (!gameId.startsWith('p4d-')) return null;

  switch (gameId) {
    case 'p4d-bomber':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 401)}
          <ellipse cx="180" cy="156" rx="124" ry="58" fill="#dfe6db" stroke={INK} strokeWidth="2.8" />
          <FourDots cx={180} cy={136} r={16} gap={68} />
          {/* Ticking bomb center */}
          <circle cx="180" cy="126" r="24" fill="#2c2a29" stroke={INK} strokeWidth="2.8" />
          <path d="M180 102 Q188 80 202 78" stroke="#8b5a34" strokeWidth="4" fill="none" strokeLinecap="round" />
          <SparkStar x={204} y={76} size={11} fill={CORAL} />
          <text x="180" y="132" textAnchor="middle" fill={AMBER_SOFT} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="14">4P</text>
        </>
      );

    case 'p4d-sumo':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', 402)}
          <ellipse cx="180" cy="152" rx="126" ry="56" fill="#d9b37c" stroke={INK} strokeWidth="3" />
          <ellipse cx="180" cy="152" rx="112" ry="46" fill="none" stroke={CORAL} strokeWidth="6" />
          <FourDots cx={180} cy={130} r={20} gap={58} />
          <SparkStar x={180} y={84} size={10} fill={AMBER} />
        </>
      );

    case 'p4d-crown':
      return (
        <>
          {renderBackdrop(gameId, 'zenSand', 403)}
          <rect x="44" y="132" width="272" height="82" rx="18" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.6" />
          <FourDots cx={180} cy={156} r={16} gap={82} />
          {/* Golden Crown */}
          <polygon points="146,98 156,58 180,80 204,58 214,98" fill={AMBER} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <rect x="146" y="96" width="68" height="14" rx="4" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
          <SparkStar x={122} y={54} size={8} fill={AMBER} />
          <SparkStar x={240} y={58} size={8} fill={CORAL} />
        </>
      );

    case 'p4d-boulder':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 404)}
          <polygon points="0,250 100,48 260,48 360,250" fill="#c9a070" stroke={INK} strokeWidth="2.4" />
          <circle cx="136" cy="96" r="24" fill="#6d6864" stroke={INK} strokeWidth="2.8" />
          <circle cx="228" cy="116" r="20" fill="#5e5955" stroke={INK} strokeWidth="2.6" />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={88 + i * 62} cy={184 + (i % 2) * 14} r="15" fill={P[i]} stroke={INK} strokeWidth="2.6" />
          ))}
        </>
      );

    case 'p4d-paint':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 405)}
          {Array.from({length: 16}, (_, idx) => {
            const x = 104 + (idx % 4) * 39;
            const y = 52 + Math.floor(idx / 4) * 36;
            const c = [0, 1, 0, 2, 1, 1, 3, 2, 2, 3, 3, 0, 0, 2, 1, 3][idx];
            return <rect key={idx} x={x} y={y} width="35" height="32" rx="6" fill={PS[c]} stroke={INK} strokeWidth="2.2" />;
          })}
          <FourDots cx={180} cy={126} r={12} gap={58} />
        </>
      );

    case 'p4d-sprint':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', 406)}
          <rect x="0" y="108" width="360" height="142" fill="#d06342" />
          {[138, 174, 210].map((y) => (
            <line key={y} x1="0" y1={y} x2="360" y2={y} stroke={CREAM} strokeWidth="3" />
          ))}
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(${94 + i * 58}, ${122 + i * 32})`}>
              <circle cx="0" cy="0" r="14" fill={P[i]} stroke={INK} strokeWidth="2.5" />
            </g>
          ))}
          <rect x="278" y="108" width="12" height="142" fill={CREAM} stroke={INK} strokeWidth="2.2" />
          <SparkStar x={294} y={68} size={10} fill={AMBER} />
        </>
      );

    case 'p4d-meteor':
      return (
        <>
          {renderBackdrop(gameId, 'nightStars', 407)}
          <ellipse cx="180" cy="176" rx="134" ry="48" fill="#d4c7b4" stroke={INK} strokeWidth="2.6" />
          <ellipse cx="132" cy="172" rx="28" ry="12" fill="none" stroke={CORAL} strokeWidth="3.5" />
          <ellipse cx="236" cy="182" rx="28" ry="12" fill="none" stroke={CORAL} strokeWidth="3.5" />
          <path d="M108 62 L132 152" stroke={AMBER} strokeWidth="6" strokeLinecap="round" strokeDasharray="8 6" />
          <circle cx="132" cy="144" r="16" fill="#4f4642" stroke={INK} strokeWidth="2.6" />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={84 + i * 64} cy={180 - (i % 2) * 14} r="13" fill={P[i]} stroke={INK} strokeWidth="2.4" />
          ))}
        </>
      );

    case 'p4d-coin':
      return (
        <>
          {renderBackdrop(gameId, 'waterDepth', 408)}
          <ellipse cx="180" cy="152" rx="130" ry="64" fill="#e6cb94" stroke={INK} strokeWidth="2.8" />
          <ellipse cx="180" cy="148" rx="94" ry="44" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" />
          <FourDots cx={180} cy={148} r={14} gap={68} />
          <circle cx="180" cy="126" r="22" fill={AMBER} stroke={INK} strokeWidth="2.8" />
          <text x="180" y="133" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">$</text>
          <polygon points="180,58 194,76 180,94 166,76" fill={VIOLET} stroke={INK} strokeWidth="2.4" />
        </>
      );

    case 'p4d-hex':
      return (
        <>
          {renderBackdrop(gameId, 'waterDepth', 409)}
          {[
            {x: 84, y: 108, f: '#cfd6cc'},
            {x: 134, y: 108, f: '#e07856'},
            {x: 184, y: 108, f: '#cfd6cc'},
            {x: 234, y: 108, f: '#bec8ba'},
            {x: 84, y: 156, f: '#bec8ba'},
            {x: 134, y: 156, f: '#cfd6cc'},
            {x: 184, y: 156, f: '#e07856'},
            {x: 234, y: 156, f: '#cfd6cc'},
          ].map((t, i) => (
            <rect key={i} x={t.x} y={t.y} width="44" height="40" rx="8" fill={t.f} stroke={INK} strokeWidth="2.4" />
          ))}
          <FourDots cx={180} cy={136} r={13} gap={66} />
        </>
      );

    case 'p4d-cannon':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 410)}
          <rect x="44" y="54" width="272" height="148" rx="14" fill="#d9b37c" stroke={INK} strokeWidth="3" />
          <rect x="166" y="106" width="28" height="44" rx="5" fill="#a8764c" stroke={INK} strokeWidth="2.4" />
          {[
            {x: 88, y: 92},
            {x: 272, y: 92},
            {x: 88, y: 164},
            {x: 272, y: 164},
          ].map((pos, i) => (
            <g key={i} transform={`translate(${pos.x}, ${pos.y})`}>
              <rect x="-22" y="-12" width="44" height="24" rx="6" fill={P[i]} stroke={INK} strokeWidth="2.4" />
              <circle cx="0" cy="0" r="8" fill={PS[i]} stroke={INK} strokeWidth="2" />
            </g>
          ))}
          <circle cx="136" cy="96" r="6" fill={SLATE} />
          <circle cx="222" cy="158" r="6" fill={TEAL} />
        </>
      );

    default:
      return null;
  }
}
