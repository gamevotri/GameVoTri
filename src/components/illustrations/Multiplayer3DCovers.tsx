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

const P1 = BLUE;
const P2 = CORAL;

export function renderMultiplayer3DCover(gameId: string): ReactNode {
  if (!gameId.startsWith('mp3d-')) return null;

  switch (gameId) {
    case 'mp3d-run':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', 301)}
          <rect x="0" y="150" width="360" height="100" fill="#d06342" />
          <line x1="0" y1="194" x2="360" y2="194" stroke={CREAM} strokeWidth="4" />
          <line x1="0" y1="150" x2="360" y2="150" stroke={CREAM} strokeWidth="4" />
          {/* Hurdle */}
          <rect x="195" y="132" width="12" height="58" fill={CREAM} stroke={INK} strokeWidth="2.4" />
          <rect x="176" y="128" width="50" height="16" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.4" />
          {/* Two runners */}
          <g transform="translate(115, 118)">
            <circle cx="0" cy="-22" r="14" fill="#f4cfa8" stroke={INK} strokeWidth="2.6" />
            <path d="M-12 0 L12 0 L16 32 L-16 32 Z" fill={P1} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M-8 32 L-20 56 M8 32 L22 52" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          </g>
          <g transform="translate(245, 96)">
            <circle cx="0" cy="-22" r="14" fill="#f4cfa8" stroke={INK} strokeWidth="2.6" />
            <path d="M-12 0 L12 0 L16 32 L-16 32 Z" fill={P2} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M-8 32 L-24 44 M8 32 L20 50" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          </g>
          <circle cx="202" cy="82" r="12" fill={AMBER} stroke={INK} strokeWidth="2.5" />
          <SparkStar x={68} y={62} size={8} fill={AMBER_SOFT} />
        </>
      );

    case 'mp3d-fish':
      return (
        <>
          {renderBackdrop(gameId, 'waterDepth', 302)}
          <rect x="0" y="152" width="360" height="98" fill={TEAL} opacity="0.45" />
          <path d="M0 152 Q90 140 180 152 T360 152" stroke={CREAM} strokeWidth="3.2" fill="none" />
          {/* Two fishing rods */}
          <line x1="36" y1="68" x2="128" y2="112" stroke="#5b3d24" strokeWidth="5" strokeLinecap="round" />
          <line x1="128" y1="112" x2="128" y2="178" stroke={CREAM} strokeWidth="2" />
          <line x1="324" y1="68" x2="232" y2="112" stroke="#5b3d24" strokeWidth="5" strokeLinecap="round" />
          <line x1="232" y1="112" x2="232" y2="178" stroke={CREAM} strokeWidth="2" />
          {/* Bobbers */}
          <circle cx="128" cy="152" r="11" fill={P1} stroke={INK} strokeWidth="2.4" />
          <circle cx="232" cy="152" r="11" fill={P2} stroke={INK} strokeWidth="2.4" />
          {/* Gold & King fish */}
          <g transform="translate(178, 198)">
            <ellipse cx="0" cy="0" rx="34" ry="18" fill={AMBER} stroke={INK} strokeWidth="2.6" />
            <polygon points="-32,0 -50,-14 -50,14" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="18" cy="-4" r="3.5" fill={INK} />
          </g>
          <SparkStar x={180} y={76} size={9} fill={AMBER_SOFT} />
        </>
      );

    case 'mp3d-boat':
      return (
        <>
          {renderBackdrop(gameId, 'waterDepth', 303)}
          <g transform="translate(115, 118) rotate(-14)">
            <path d="M-24 0 Q0 -58 24 0 Q0 58 -24 0 Z" fill={P1} stroke={INK} strokeWidth="2.8" />
            <ellipse cx="0" cy="0" rx="11" ry="18" fill={CREAM} stroke={INK} strokeWidth="2.2" />
            <line x1="-38" y1="-2" x2="38" y2="-2" stroke="#6b472a" strokeWidth="4.5" strokeLinecap="round" />
          </g>
          <g transform="translate(245, 134) rotate(-10)">
            <path d="M-24 0 Q0 -58 24 0 Q0 58 -24 0 Z" fill={P2} stroke={INK} strokeWidth="2.8" />
            <ellipse cx="0" cy="0" rx="11" ry="18" fill={CREAM} stroke={INK} strokeWidth="2.2" />
            <line x1="-38" y1="-2" x2="38" y2="-2" stroke="#6b472a" strokeWidth="4.5" strokeLinecap="round" />
          </g>
          <SparkStar x={180} y={66} size={11} fill={AMBER} />
        </>
      );

    case 'mp3d-kart':
      return (
        <>
          {renderBackdrop(gameId, 'arcadeCourt', 304)}
          <ellipse cx="180" cy="136" rx="142" ry="76" fill="none" stroke={SLATE} strokeWidth="36" />
          <ellipse cx="180" cy="136" rx="142" ry="76" fill="none" stroke={CREAM} strokeWidth="3" strokeDasharray="14 14" />
          <g transform="translate(120, 96) rotate(-18)">
            <rect x="-24" y="-14" width="48" height="28" rx="8" fill={P1} stroke={INK} strokeWidth="2.6" />
            <circle cx="0" cy="0" r="9" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.2" />
          </g>
          <g transform="translate(238, 172) rotate(162)">
            <rect x="-24" y="-14" width="48" height="28" rx="8" fill={P2} stroke={INK} strokeWidth="2.6" />
            <circle cx="0" cy="0" r="9" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.2" />
          </g>
        </>
      );

    case 'mp3d-sumo':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 305)}
          <ellipse cx="180" cy="158" rx="116" ry="54" fill="#d9b37c" stroke={INK} strokeWidth="3" />
          <ellipse cx="180" cy="158" rx="102" ry="44" fill="none" stroke={CORAL} strokeWidth="6" />
          <circle cx="136" cy="126" r="28" fill={P1} stroke={INK} strokeWidth="3" />
          <circle cx="224" cy="126" r="28" fill={P2} stroke={INK} strokeWidth="3" />
          <SparkStar x={180} y={96} size={11} fill={AMBER} />
        </>
      );

    case 'mp3d-soccer':
      return (
        <>
          {renderBackdrop(gameId, 'zenSand', 306)}
          <rect x="46" y="48" width="268" height="154" rx="12" fill="#4f9954" stroke={INK} strokeWidth="3" />
          <line x1="180" y1="48" x2="180" y2="202" stroke={CREAM} strokeWidth="3.2" />
          <circle cx="180" cy="125" r="30" fill="none" stroke={CREAM} strokeWidth="3.2" />
          <circle cx="110" cy="125" r="18" fill={P1} stroke={INK} strokeWidth="2.6" />
          <circle cx="250" cy="125" r="18" fill={P2} stroke={INK} strokeWidth="2.6" />
          <circle cx="180" cy="125" r="14" fill={CREAM} stroke={INK} strokeWidth="2.6" />
        </>
      );

    case 'mp3d-tug':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 307)}
          <rect x="0" y="168" width="360" height="82" fill={SAGE_SOFT} />
          <line x1="180" y1="150" x2="180" y2="220" stroke={CREAM} strokeWidth="4" strokeDasharray="8 6" />
          <line x1="60" y1="138" x2="300" y2="138" stroke="#a67c44" strokeWidth="10" strokeLinecap="round" />
          <rect x="172" y="128" width="16" height="42" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.4" />
          <circle cx="88" cy="120" r="24" fill={P1} stroke={INK} strokeWidth="2.8" />
          <circle cx="272" cy="120" r="24" fill={P2} stroke={INK} strokeWidth="2.8" />
        </>
      );

    case 'mp3d-ski':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', 308)}
          <polygon points="0,250 140,36 220,36 360,250" fill="#f4f8fc" stroke={INK} strokeWidth="2.4" />
          <line x1="112" y1="136" x2="112" y2="186" stroke={CORAL} strokeWidth="5" strokeLinecap="round" />
          <line x1="248" y1="136" x2="248" y2="186" stroke={BLUE} strokeWidth="5" strokeLinecap="round" />
          <g transform="translate(150, 118) rotate(-14)">
            <circle cx="0" cy="-12" r="14" fill={P1} stroke={INK} strokeWidth="2.5" />
            <line x1="-18" y1="16" x2="18" y2="16" stroke={P1} strokeWidth="6" strokeLinecap="round" />
          </g>
          <g transform="translate(214, 154) rotate(12)">
            <circle cx="0" cy="-12" r="14" fill={P2} stroke={INK} strokeWidth="2.5" />
            <line x1="-18" y1="16" x2="18" y2="16" stroke={P2} strokeWidth="6" strokeLinecap="round" />
          </g>
        </>
      );

    case 'mp3d-coin':
      return (
        <>
          {renderBackdrop(gameId, 'waterDepth', 309)}
          <ellipse cx="180" cy="150" rx="126" ry="62" fill="#e6cb94" stroke={INK} strokeWidth="2.8" />
          <ellipse cx="180" cy="146" rx="92" ry="44" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" />
          <circle cx="180" cy="118" r="22" fill={AMBER} stroke={INK} strokeWidth="2.8" />
          <text x="180" y="125" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">$</text>
          <polygon points="108,108 122,126 108,144 94,126" fill={VIOLET} stroke={INK} strokeWidth="2.4" />
          <circle cx="242" cy="156" r="18" fill={P2} stroke={INK} strokeWidth="2.6" />
          <circle cx="122" cy="166" r="18" fill={P1} stroke={INK} strokeWidth="2.6" />
        </>
      );

    case 'mp3d-volcano':
      return (
        <>
          {renderBackdrop(gameId, 'waterDepth', 310)}
          {[
            {x: 110, y: 110, f: '#cfd6cc'},
            {x: 162, y: 110, f: '#e07856'},
            {x: 214, y: 110, f: '#cfd6cc'},
            {x: 110, y: 158, f: '#bec8ba'},
            {x: 162, y: 158, f: '#cfd6cc'},
            {x: 214, y: 158, f: '#e07856'},
          ].map((t, i) => (
            <rect key={i} x={t.x} y={t.y} width="46" height="40" rx="8" fill={t.f} stroke={INK} strokeWidth="2.6" />
          ))}
          <circle cx="133" cy="108" r="15" fill={P1} stroke={INK} strokeWidth="2.5" />
          <circle cx="237" cy="152" r="15" fill={P2} stroke={INK} strokeWidth="2.5" />
        </>
      );

    case 'mp3d-tank':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 311)}
          <rect x="0" y="168" width="360" height="82" fill="#d9b37c" />
          <g transform="translate(96, 146)">
            <rect x="-32" y="-14" width="64" height="32" rx="8" fill={P1} stroke={INK} strokeWidth="2.6" />
            <rect x="-16" y="-30" width="32" height="18" rx="5" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
            <line x1="16" y1="-22" x2="52" y2="-26" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          </g>
          <g transform="translate(264, 146)">
            <rect x="-32" y="-14" width="64" height="32" rx="8" fill={P2} stroke={INK} strokeWidth="2.6" />
            <rect x="-16" y="-30" width="32" height="18" rx="5" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.4" />
            <line x1="-16" y1="-22" x2="-52" y2="-26" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          </g>
          <circle cx="180" cy="112" r="9" fill={INK} />
          <SparkStar x={180} y={84} size={9} fill={AMBER} />
        </>
      );

    case 'mp3d-jump':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', 312)}
          {[
            {x: 68, y: 184, w: 92},
            {x: 196, y: 146, w: 92},
            {x: 112, y: 104, w: 92},
            {x: 174, y: 62, w: 102},
          ].map((p, i) => (
            <rect key={i} x={p.x} y={p.y} width={p.w} height="18" rx="9" fill={i % 2 === 0 ? CREAM : SAGE_SOFT} stroke={INK} strokeWidth="2.5" />
          ))}
          <polygon points="225,24 239,40 225,56 211,40" fill={AMBER} stroke={INK} strokeWidth="2.4" />
          <circle cx="114" cy="166" r="14" fill={P1} stroke={INK} strokeWidth="2.4" />
          <circle cx="242" cy="128" r="14" fill={P2} stroke={INK} strokeWidth="2.4" />
        </>
      );

    default:
      return null;
  }
}
