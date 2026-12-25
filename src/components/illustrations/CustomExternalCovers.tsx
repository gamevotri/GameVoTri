import type {ReactNode} from 'react';
import {
  AMBER,
  AMBER_SOFT,
  BLUE,
  BLUE_SOFT,
  CORAL,
  CREAM,
  INK,
  KRAFT,
  KRAFT_DARK,
  SAGE,
  SAGE_SOFT,
  SparkStar,
  renderBackdrop,
} from './bgSystem';

export function renderCustomExternalCover(gameId: string): ReactNode | null {
  switch (gameId) {
    case 'ext-custom-bloxd-io':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', 951)}
          {/* Floating voxel sky island shadow */}
          <ellipse cx="180" cy="216" rx="108" ry="13" fill="#b9ced9" />
          {/* Isometric grass + dirt block cluster */}
          {[
            {x: 180, y: 158, top: SAGE_SOFT, left: KRAFT, right: KRAFT_DARK},
            {x: 142, y: 140, top: SAGE_SOFT, left: KRAFT, right: KRAFT_DARK},
            {x: 218, y: 140, top: SAGE_SOFT, left: KRAFT, right: KRAFT_DARK},
            {x: 180, y: 122, top: SAGE, left: SAGE, right: '#497358'},
            {x: 142, y: 104, top: BLUE_SOFT, left: BLUE, right: '#3d698f'},
            {x: 218, y: 104, top: AMBER_SOFT, left: AMBER, right: '#b8761c'},
          ].map((b, idx) => (
            <g key={idx} transform={`translate(${b.x}, ${b.y})`}>
              <polygon
                points="0,-20 36,-2 0,16 -36,-2"
                fill={b.top}
                stroke={INK}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <polygon
                points="-36,-2 0,16 0,50 -36,32"
                fill={b.left}
                stroke={INK}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <polygon
                points="36,-2 0,16 0,50 36,32"
                fill={b.right}
                stroke={INK}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            </g>
          ))}
          {/* Blocky hero avatar standing on center block */}
          <g transform="translate(180, 68)">
            {/* Body */}
            <rect x="-14" y="2" width="28" height="24" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            {/* Head */}
            <rect x="-16" y="-28" width="32" height="30" rx="5" fill={CREAM} stroke={INK} strokeWidth="2.5" />
            {/* Hair cap */}
            <path d="M-16 -18 H16 V-23 C16 -26, 13 -28, 10 -28 H-10 C-13 -28, -16 -26, -16 -23 Z" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.2" />
            {/* Eyes */}
            <rect x="-9" y="-12" width="5" height="6" rx="1.5" fill={INK} />
            <rect x="4" y="-12" width="5" height="6" rx="1.5" fill={INK} />
          </g>
          <SparkStar x={88} y={66} size={9} fill={AMBER} />
          <SparkStar x={274} y={72} size={8} fill={CORAL} />
        </>
      );

    default:
      return null;
  }
}
