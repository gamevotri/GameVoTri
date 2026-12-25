import type {ReactNode} from 'react';
import {EXTERNAL_GITHUB_MAP} from '../../data/externalGithubGames';
import {EXTERNAL_Y8_MAP} from '../../data/externalY8Games';
import {EXTERNAL_8GAMES_MAP} from '../../data/external8Games';
import {EXTERNAL_ONLINEGAMES_MAP} from '../../data/externalOnlineGames';
import {renderExternalY8Or8GamesCover} from './ExternalY8Covers';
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

function renderGithubScene(gameId: string, index: number): ReactNode {
  const seed = 310 + index * 17;

  switch (gameId) {
    case 'ext-gh-c4':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', seed)}
          <ellipse cx="180" cy="222" rx="108" ry="12" fill="#d3cbb8" />
          {/* Blue Connect 4 frame */}
          <rect x="84" y="42" width="192" height="172" rx="14" fill={BLUE} stroke={INK} strokeWidth="3" />
          <rect x="74" y="204" width="212" height="18" rx="6" fill={SLATE} stroke={INK} strokeWidth="2.8" />
          {/* Dropping coral disc at top */}
          <circle cx="180" cy="24" r="14" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          <path d="M180 4 V10" stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeDasharray="3 3" />
          {[0, 1, 2, 3, 4].map((c) =>
            [0, 1, 2, 3].map((r) => {
              const cx = 108 + c * 36;
              const cy = 66 + r * 36;
              const isCoral =
                (c === 1 && r === 3) ||
                (c === 2 && r === 2) ||
                (c === 3 && r === 1) ||
                (c === 4 && r === 0) ||
                (c === 0 && r === 2);
              const isAmber =
                (c === 0 && r === 3) ||
                (c === 2 && r === 3) ||
                (c === 3 && r === 3) ||
                (c === 3 && r === 2) ||
                (c === 1 && r === 2);
              const fill = isCoral ? CORAL : isAmber ? AMBER_SOFT : CREAM;
              return <circle key={`${c}-${r}`} cx={cx} cy={cy} r="13" fill={fill} stroke={INK} strokeWidth="2.3" />;
            }),
          )}
          {/* Highlight diagonal win */}
          <line x1="144" y1="174" x2="252" y2="66" stroke={AMBER_SOFT} strokeWidth="4" strokeDasharray="6 5" strokeLinecap="round" />
          <SparkStar x={294} y={56} size={9} fill={AMBER} />
        </>
      );

    case 'ext-gh-alges-escapade':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', seed)}
          {/* Platforms */}
          <rect x="28" y="182" width="120" height="24" rx="8" fill={SAGE} stroke={INK} strokeWidth="2.8" />
          <rect x="196" y="148" width="132" height="24" rx="8" fill={SAGE} stroke={INK} strokeWidth="2.8" />
          <rect x="86" y="96" width="94" height="20" rx="8" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.6" />
          {/* Spiky hazard */}
          <polygon points="212,148 224,126 236,148" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="236,148 248,126 260,148" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          {/* Jump arc */}
          <path d="M98 156 Q142 66 204 114" fill="none" stroke={INK} strokeWidth="2.4" strokeDasharray="5 5" />
          {/* Hero green algae blob */}
          <g transform="translate(154, 86)">
            <path d="M-24 14 C-28 -18, 28 -18, 24 14 C22 24, -22 24, -24 14 Z" fill={TEAL} stroke={INK} strokeWidth="2.8" />
            <circle cx="-8" cy="-2" r="5" fill={CREAM} stroke={INK} strokeWidth="2" />
            <circle cx="8" cy="-2" r="5" fill={CREAM} stroke={INK} strokeWidth="2" />
            <circle cx="-7" cy="-2" r="2" fill={INK} />
            <circle cx="9" cy="-2" r="2" fill={INK} />
            <path d="M-6 9 Q0 14 6 9" stroke={INK} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </g>
          {/* Floating golden orb */}
          <circle cx="294" cy="108" r="14" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.5" />
          <SparkStar x={294} y={78} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-alien-invasion':
      return (
        <>
          {renderBackdrop(gameId, 'nightStars', seed)}
          {/* Alien fleet */}
          {[
            {x: 92, y: 66, c: SAGE_SOFT},
            {x: 180, y: 52, c: CORAL_SOFT},
            {x: 268, y: 68, c: VIOLET_SOFT},
            {x: 136, y: 108, c: AMBER_SOFT},
            {x: 226, y: 106, c: TEAL},
          ].map((u, i) => (
            <g key={i} transform={`translate(${u.x}, ${u.y})`}>
              <ellipse cx="0" cy="4" rx="22" ry="9" fill={u.c} stroke={INK} strokeWidth="2.4" />
              <path d="M-12 2 C-12 -12, 12 -12, 12 2 Z" fill={CREAM} stroke={INK} strokeWidth="2.2" />
              <circle cx="-9" cy="4" r="2.2" fill={INK} />
              <circle cx="0" cy="5" r="2.2" fill={INK} />
              <circle cx="9" cy="4" r="2.2" fill={INK} />
            </g>
          ))}
          {/* Laser bolts */}
          <rect x="177" y="132" width="6" height="22" rx="3" fill={AMBER_SOFT} stroke={INK} strokeWidth="1.6" />
          <rect x="148" y="148" width="5" height="16" rx="2.5" fill={CORAL} />
          <rect x="208" y="148" width="5" height="16" rx="2.5" fill={CORAL} />
          {/* Defender starfighter */}
          <g transform="translate(180, 198)">
            <polygon points="0,-28 28,16 8,8 0,20 -8,8 -28,16" fill={BLUE} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <circle cx="0" cy="-2" r="7" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.2" />
          </g>
          <SparkStar x={66} y={142} size={8} fill={AMBER_SOFT} />
        </>
      );

    case 'ext-gh-avabranch':
      return (
        <>
          {renderBackdrop(gameId, 'darkNeon', seed)}
          {/* Neon branch obstacles */}
          <path d="M0 92 H128 L164 56" fill="none" stroke={SAGE_SOFT} strokeWidth="12" strokeLinecap="round" />
          <path d="M360 154 H232 L194 192" fill="none" stroke={VIOLET_SOFT} strokeWidth="12" strokeLinecap="round" />
          <path d="M40 212 L112 162" fill="none" stroke={TEAL} strokeWidth="10" strokeLinecap="round" />
          {/* Winding glowing trail + orb */}
          <path
            d="M42 152 C92 152, 114 114, 166 118 C218 122, 224 72, 294 74"
            fill="none"
            stroke={CORAL}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M42 152 C92 152, 114 114, 166 118 C218 122, 224 72, 294 74"
            fill="none"
            stroke={AMBER_SOFT}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="294" cy="74" r="16" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
          <circle cx="298" cy="70" r="5" fill={CREAM} />
          <SparkStar x={286} y={148} size={8} fill={AMBER} />
          <SparkStar x={84} y={52} size={7} fill={CORAL_SOFT} />
        </>
      );

    case 'ext-gh-ball-and-wall':
      return (
        <>
          {renderBackdrop(gameId, 'arcadeCourt', seed)}
          {/* Brick wall rows */}
          {[0, 1, 2].map((row) =>
            [0, 1, 2, 3, 4].map((col) => {
              if (row === 2 && (col === 2 || col === 3)) return null;
              const colors = [CORAL, AMBER_SOFT, BLUE_SOFT];
              return (
                <rect
                  key={`${row}-${col}`}
                  x={44 + col * 56}
                  y={34 + row * 24}
                  width="50"
                  height="18"
                  rx="4"
                  fill={colors[row]}
                  stroke={INK}
                  strokeWidth="2.3"
                />
              );
            }),
          )}
          {/* Bounce path */}
          <path d="M132 192 L226 100 L272 146" fill="none" stroke={INK} strokeWidth="2.2" strokeDasharray="5 5" />
          <circle cx="226" cy="100" r="11" fill={CREAM} stroke={INK} strokeWidth="2.6" />
          {/* Paddle */}
          <rect x="86" y="196" width="96" height="18" rx="9" fill={SLATE} stroke={INK} strokeWidth="2.8" />
          <rect x="98" y="200" width="72" height="6" rx="3" fill={BLUE_SOFT} />
          <SparkStar x={226} y={134} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-captain-rogers':
      return (
        <>
          {renderBackdrop(gameId, 'nightStars', seed)}
          {/* Asteroids */}
          <polygon points="74,56 98,44 116,64 104,88 76,84" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="92" cy="64" r="5" fill={KRAFT} />
          <polygon points="258,154 286,144 304,168 290,192 262,184" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="278" cy="166" r="6" fill={KRAFT} />
          <polygon points="266,46 290,40 302,60 282,76 260,64" fill={SLATE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          {/* Retro Red/Cream Rocket */}
          <g transform="translate(154, 134) rotate(-28)">
            <path d="M-36 10 L-48 22 L-22 18 Z" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M-36 -10 L-48 -22 L-22 -18 Z" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M-34 -16 C-8 -22, 24 -16, 42 0 C24 16, -8 22, -34 16 Z" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <path d="M18 -12 C28 -8, 36 -4, 42 0 C36 4, 28 8, 18 12 Z" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <circle cx="-2" cy="0" r="9" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
            {/* Flame */}
            <path d="M-38 -8 L-64 0 L-38 8 Z" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          </g>
          <SparkStar x={210} y={54} size={9} fill={AMBER_SOFT} />
        </>
      );

    case 'ext-gh-coffee-snake':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', seed)}
          {/* Coffee mug on left */}
          <g transform="translate(86, 136)">
            <path d="M24 -12 C42 -12, 42 18, 24 18" fill="none" stroke={CREAM} strokeWidth="8" strokeLinecap="round" />
            <path d="M24 -12 C42 -12, 42 18, 24 18" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
            <rect x="-28" y="-26" width="56" height="62" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <ellipse cx="0" cy="-26" rx="28" ry="8" fill="#6b4423" stroke={INK} strokeWidth="2.4" />
            {/* Steam */}
            <path d="M-10 -44 Q-16 -54 -8 -62 M8 -42 Q2 -52 10 -62" stroke={CREAM} strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
          {/* Snake winding toward coffee bean */}
          <path
            d="M150 182 H214 V126 H286 V74"
            fill="none"
            stroke={SAGE}
            strokeWidth="22"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M150 182 H214 V126 H286 V74"
            fill="none"
            stroke={INK}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="286" cy="70" r="14" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.6" />
          <circle cx="281" cy="66" r="2.6" fill={INK} />
          <circle cx="291" cy="66" r="2.6" fill={INK} />
          {/* Coffee bean treat */}
          <ellipse cx="286" cy="180" rx="14" ry="10" fill="#6b4423" stroke={INK} strokeWidth="2.4" />
          <path d="M276 180 Q286 175 296 180" stroke={CREAM} strokeWidth="2" fill="none" />
        </>
      );

    case 'ext-gh-coil':
      return (
        <>
          {renderBackdrop(gameId, 'darkNeon', seed)}
          {/* Glowing coil loop */}
          <path
            d="M110 142 C82 88, 134 46, 188 60 C252 76, 268 156, 212 184 C156 212, 92 174, 126 120 C148 86, 218 96, 224 134"
            fill="none"
            stroke={TEAL}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M110 142 C82 88, 134 46, 188 60 C252 76, 268 156, 212 184 C156 212, 92 174, 126 120 C148 86, 218 96, 224 134"
            fill="none"
            stroke={CREAM}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Captured orbs inside */}
          <circle cx="170" cy="126" r="14" fill={CORAL} stroke={INK} strokeWidth="2.5" />
          <circle cx="204" cy="148" r="11" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.3" />
          <circle cx="148" cy="156" r="10" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.3" />
          <circle cx="292" cy="78" r="11" fill={ROSE} stroke={INK} strokeWidth="2.3" />
          <SparkStar x={176} y={90} size={8} fill={AMBER_SOFT} />
        </>
      );

    case 'ext-gh-custom-tetris':
    case 'ext-gh-blockrain': {
      const isRain = gameId === 'ext-gh-blockrain';
      return (
        <>
          {renderBackdrop(gameId, isRain ? 'darkNeon' : 'blueprint', seed)}
          {/* Arcade frame */}
          <rect x="106" y="24" width="148" height="202" rx="12" fill={isRain ? SLATE : CREAM} stroke={INK} strokeWidth="3" />
          {/* Stacked tetrominoes at bottom */}
          {[
            {x: 118, y: 186, c: CORAL},
            {x: 148, y: 186, c: CORAL},
            {x: 178, y: 186, c: CORAL},
            {x: 148, y: 156, c: CORAL},
            {x: 208, y: 186, c: BLUE_SOFT},
            {x: 208, y: 156, c: BLUE_SOFT},
            {x: 208, y: 126, c: BLUE_SOFT},
            {x: 118, y: 156, c: AMBER_SOFT},
            {x: 118, y: 126, c: AMBER_SOFT},
            {x: 148, y: 126, c: AMBER_SOFT},
          ].map((b, i) => (
            <rect key={i} x={b.x} y={b.y} width="28" height="28" rx="4" fill={b.c} stroke={INK} strokeWidth="2.2" />
          ))}
          {/* Falling Z-piece */}
          <rect x="148" y="48" width="28" height="28" rx="4" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" />
          <rect x="178" y="48" width="28" height="28" rx="4" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" />
          <rect x="178" y="78" width="28" height="28" rx="4" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" />
          <rect x="208" y="78" width="28" height="28" rx="4" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" />
          {/* Motion lines */}
          <path d="M162 32 V42 M192 32 V42" stroke={isRain ? AMBER_SOFT : CORAL} strokeWidth="2.4" strokeLinecap="round" />
          <SparkStar x={66} y={76} size={9} fill={AMBER} />
          <SparkStar x={294} y={142} size={8} fill={CORAL_SOFT} />
        </>
      );
    }

    case 'ext-gh-drill-bunny':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', seed)}
          {/* Underground dirt strata */}
          <rect x="0" y="64" width="360" height="186" fill="#c79e72" />
          <rect x="0" y="132" width="360" height="118" fill="#a87c52" />
          <path d="M0 64 Q90 54 180 64 T360 64" stroke={INK} strokeWidth="2.8" fill={SAGE_SOFT} />
          {/* Dug tunnel behind bunny */}
          <path d="M150 64 L150 132 L210 132 L210 64 Z" fill="#593f2a" stroke={INK} strokeWidth="2.2" />
          {/* Gems in soil */}
          <polygon points="62,148 78,136 94,148 78,166" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="274,174 290,162 306,174 290,192" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="74,202 88,192 100,202 88,216" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          {/* Bunny in yellow hard hat riding giant drill */}
          <g transform="translate(180, 146)">
            <ellipse cx="-10" cy="-42" rx="7" ry="18" fill={CREAM} stroke={INK} strokeWidth="2.4" transform="rotate(-10 -10 -42)" />
            <ellipse cx="10" cy="-42" rx="7" ry="18" fill={CREAM} stroke={INK} strokeWidth="2.4" transform="rotate(10 10 -42)" />
            <circle cx="0" cy="-20" r="18" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <path d="M-20 -24 C-20 -38, 20 -38, 20 -24 Z" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <circle cx="-6" cy="-18" r="2.4" fill={INK} />
            <circle cx="6" cy="-18" r="2.4" fill={INK} />
            {/* Drill cone */}
            <polygon points="-22,0 22,0 0,58" fill={SLATE} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M-16 14 L16 20 M-10 30 L10 35" stroke={CREAM} strokeWidth="2.6" strokeLinecap="round" />
          </g>
        </>
      );

    case 'ext-gh-duckhunt-js':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', seed)}
          {/* Pixel bushes & ground */}
          <rect x="0" y="182" width="360" height="68" fill={SAGE} stroke={INK} strokeWidth="2.6" />
          <path d="M18 184 Q42 134 78 164 Q108 134 134 184 Z" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.6" />
          <path d="M250 184 Q282 142 314 166 Q336 146 352 184 Z" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.6" />
          {/* Flying duck */}
          <g transform="translate(154, 98) rotate(-14)">
            <ellipse cx="0" cy="6" rx="26" ry="15" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.8" />
            <path d="M-10 -4 L-32 -28 L0 -12 Z" fill={CREAM} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="24" cy="-6" r="13" fill={SAGE} stroke={INK} strokeWidth="2.6" />
            <circle cx="27" cy="-9" r="3" fill={CREAM} />
            <polygon points="35,-8 52,-4 35,2" fill={AMBER} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          </g>
          {/* Red Crosshair */}
          <g transform="translate(182, 96)">
            <circle r="34" fill="none" stroke={CORAL} strokeWidth="3.2" />
            <line x1="-46" y1="0" x2="-22" y2="0" stroke={CORAL} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="22" y1="0" x2="46" y2="0" stroke={CORAL} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="0" y1="-46" x2="0" y2="-22" stroke={CORAL} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="0" y1="22" x2="0" y2="46" stroke={CORAL} strokeWidth="3.2" strokeLinecap="round" />
          </g>
        </>
      );

    case 'ext-gh-fluid-tennis':
      return (
        <>
          {renderBackdrop(gameId, 'darkNeon', seed)}
          {/* Swirling neon fluid ribbon */}
          <path
            d="M44 166 C94 68, 178 192, 232 94 C264 42, 304 94, 318 144"
            fill="none"
            stroke={TEAL}
            strokeWidth="26"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M44 166 C94 68, 178 192, 232 94 C264 42, 304 94, 318 144"
            fill="none"
            stroke={ROSE}
            strokeWidth="12"
            strokeLinecap="round"
            opacity="0.85"
          />
          {/* Left & Right glowing paddles */}
          <rect x="40" y="96" width="18" height="86" rx="9" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
          <rect x="302" y="70" width="18" height="86" rx="9" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          {/* Glowing ball */}
          <circle cx="196" cy="128" r="14" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
          <SparkStar x={144} y={66} size={8} fill={BLUE_SOFT} />
          <SparkStar x={252} y={178} size={8} fill={AMBER_SOFT} />
        </>
      );

    case 'ext-gh-hurry':
      return (
        <>
          {renderBackdrop(gameId, 'radialStudio', seed)}
          {/* Stopwatch + burst streaks */}
          <g transform="translate(180, 128)">
            <rect x="-12" y="-76" width="24" height="14" rx="4" fill={SLATE} stroke={INK} strokeWidth="2.6" />
            <circle r="60" fill={CORAL} stroke={INK} strokeWidth="3.2" />
            <circle r="46" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <path d="M0 0 L0 -30 M0 0 L24 14" stroke={INK} strokeWidth="4" strokeLinecap="round" />
            <circle r="6" fill={CORAL} stroke={INK} strokeWidth="2" />
          </g>
          {/* Speed lines & laser spark */}
          <path d="M36 92 H96 M24 128 H82 M42 164 H98" stroke={CORAL} strokeWidth="4" strokeLinecap="round" />
          <path d="M262 92 H324 M278 128 H336 M262 164 H318" stroke={AMBER} strokeWidth="4" strokeLinecap="round" />
          <SparkStar x={262} y={58} size={9} fill={AMBER} />
        </>
      );

    case 'ext-gh-hyperspace-garbage':
      return (
        <>
          {renderBackdrop(gameId, 'nightStars', seed)}
          {/* Tractor beam cone */}
          <polygon points="148,108 192,108 264,218 112,218" fill={TEAL} opacity="0.32" />
          {/* Spaceship collector */}
          <g transform="translate(170, 80)">
            <path d="M-44 12 L-22 -18 H22 L44 12 Z" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <rect x="-18" y="-26" width="36" height="16" rx="8" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" />
            <rect x="-14" y="12" width="28" height="10" rx="4" fill={SLATE} stroke={INK} strokeWidth="2.2" />
          </g>
          {/* Floating space junk (gears, satellite panel, tin can) */}
          <g transform="translate(148, 178)">
            <circle r="16" fill={SLATE} stroke={INK} strokeWidth="2.6" />
            <circle r="6" fill={CREAM} stroke={INK} strokeWidth="2" />
          </g>
          <rect x="208" y="164" width="28" height="22" rx="4" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.4" transform="rotate(18 222 175)" />
          <polygon points="74,158 92,146 106,166 86,182" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <SparkStar x={286} y={74} size={8} fill={AMBER_SOFT} />
        </>
      );

    case 'ext-gh-monster-wants-candy':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', seed)}
          {/* Ground */}
          <ellipse cx="180" cy="212" rx="88" ry="12" fill="#d3c5d8" />
          {/* Falling wrapped candies */}
          <g transform="translate(116, 62) rotate(-18)">
            <polygon points="-24,-8 -14,0 -24,8" fill={CORAL} stroke={INK} strokeWidth="2" />
            <polygon points="24,-8 14,0 24,8" fill={CORAL} stroke={INK} strokeWidth="2" />
            <ellipse cx="0" cy="0" rx="16" ry="11" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
          </g>
          <g transform="translate(244, 74) rotate(22)">
            <polygon points="-22,-7 -12,0 -22,7" fill={TEAL} stroke={INK} strokeWidth="2" />
            <polygon points="22,-7 12,0 22,7" fill={TEAL} stroke={INK} strokeWidth="2" />
            <ellipse cx="0" cy="0" rx="14" ry="10" fill={ROSE} stroke={INK} strokeWidth="2.4" />
          </g>
          {/* Cute hungry purple monster */}
          <g transform="translate(180, 162)">
            <polygon points="-26,-42 -14,-60 -6,-42" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <polygon points="26,-42 14,-60 6,-42" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M-46 28 C-52 -46, 52 -46, 46 28 C46 44, -46 44, -46 28 Z" fill={VIOLET} stroke={INK} strokeWidth="3" />
            <circle cx="-18" cy="-14" r="9" fill={CREAM} stroke={INK} strokeWidth="2.2" />
            <circle cx="18" cy="-14" r="9" fill={CREAM} stroke={INK} strokeWidth="2.2" />
            <circle cx="-16" cy="-14" r="4" fill={INK} />
            <circle cx="20" cy="-14" r="4" fill={INK} />
            {/* Happy open mouth */}
            <path d="M-24 6 Q0 36 24 6 Z" fill={CORAL} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="-12,6 -6,15 0,6" fill={CREAM} />
            <polygon points="4,6 10,15 16,6" fill={CREAM} />
          </g>
          <SparkStar x={180} y={42} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-octocat-jump':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', seed)}
          {/* Step platforms */}
          <rect x="64" y="192" width="110" height="18" rx="9" fill={SAGE} stroke={INK} strokeWidth="2.6" />
          <rect x="192" y="138" width="110" height="18" rx="9" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" />
          <rect x="92" y="72" width="100" height="18" rx="9" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
          {/* Cute dark octocat character jumping */}
          <g transform="translate(220, 102)">
            {/* Tentacles */}
            <path d="M-14 14 Q-22 30 -12 34 M-4 16 Q-6 32 4 34 M8 16 Q16 32 22 26" stroke={SLATE} strokeWidth="6" strokeLinecap="round" fill="none" />
            <polygon points="-20,-12 -24,-34 -4,-22" fill={SLATE} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="20,-12 24,-34 4,-22" fill={SLATE} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <ellipse cx="0" cy="0" rx="28" ry="24" fill={SLATE} stroke={INK} strokeWidth="2.8" />
            <ellipse cx="0" cy="4" rx="19" ry="13" fill="#f3d6c4" stroke={INK} strokeWidth="2" />
            <circle cx="-7" cy="2" r="3" fill={INK} />
            <circle cx="7" cy="2" r="3" fill={INK} />
            <path d="M-4 9 Q0 13 4 9" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
          <SparkStar x={294} y={56} size={9} fill={AMBER} />
        </>
      );

    case 'ext-gh-ski-free':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', seed)}
          {/* Snowy slope */}
          <path d="M0 98 L360 176 V250 H0 Z" fill={CREAM} stroke={INK} strokeWidth="2.8" />
          {/* Ski tracks */}
          <path d="M62 114 Q140 162 212 238 M76 118 Q154 164 226 240" stroke={BLUE_SOFT} strokeWidth="3.5" fill="none" strokeDasharray="8 6" />
          {/* Pine trees */}
          {[
            {x: 64, y: 178},
            {x: 288, y: 136},
            {x: 318, y: 196},
          ].map((t, i) => (
            <g key={i} transform={`translate(${t.x}, ${t.y})`}>
              <rect x="-4" y="8" width="8" height="14" fill={KRAFT_DARK} stroke={INK} strokeWidth="2" />
              <polygon points="0,-30 18,10 -18,10" fill={SAGE} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            </g>
          ))}
          {/* Skier */}
          <g transform="translate(174, 152) rotate(16)">
            <line x1="-22" y1="22" x2="26" y2="26" stroke={CORAL} strokeWidth="4.5" strokeLinecap="round" />
            <rect x="-10" y="-6" width="20" height="24" rx="6" fill={BLUE} stroke={INK} strokeWidth="2.5" />
            <circle cx="0" cy="-16" r="10" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <rect x="-8" y="-20" width="16" height="6" rx="2" fill={SLATE} />
          </g>
          {/* Peeking Yeti monster behind ridge */}
          <g transform="translate(238, 96)">
            <path d="M-18 22 C-22 -14, 22 -14, 18 22 Z" fill="#cfd6de" stroke={INK} strokeWidth="2.5" />
            <circle cx="-6" cy="2" r="2.5" fill={CORAL} />
            <circle cx="6" cy="2" r="2.5" fill={CORAL} />
          </g>
        </>
      );

    case 'ext-gh-snake-new':
      return (
        <>
          {renderBackdrop(gameId, 'kitchenTile', seed)}
          {/* Retro Nokia / grid screen */}
          <rect x="46" y="28" width="268" height="194" rx="16" fill="#d8e7ce" stroke={INK} strokeWidth="3.2" />
          {/* Pixelated snake segments */}
          {[
            {x: 82, y: 158},
            {x: 112, y: 158},
            {x: 142, y: 158},
            {x: 142, y: 128},
            {x: 142, y: 98},
            {x: 172, y: 98},
            {x: 202, y: 98},
          ].map((s, i, arr) => (
            <rect
              key={i}
              x={s.x}
              y={s.y}
              width="26"
              height="26"
              rx="6"
              fill={i === arr.length - 1 ? SAGE : SAGE_SOFT}
              stroke={INK}
              strokeWidth="2.4"
            />
          ))}
          <circle cx="220" cy="106" r="2.5" fill={CREAM} />
          <circle cx="220" cy="116" r="2.5" fill={CREAM} />
          {/* Red Apple */}
          <circle cx="256" cy="158" r="14" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          <path d="M256 144 C258 134, 266 134, 268 138" stroke={SAGE} strokeWidth="3" fill="none" strokeLinecap="round" />
          <SparkStar x={258} y={66} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-spashal':
      return (
        <>
          {renderBackdrop(gameId, 'darkNeon', seed)}
          {/* Orbit hazard rings */}
          <circle cx="180" cy="125" r="88" fill="none" stroke={CORAL} strokeWidth="2.5" strokeDasharray="10 8" />
          <circle cx="180" cy="125" r="54" fill="none" stroke={BLUE_SOFT} strokeWidth="2" />
          {/* Incoming enemy bullets */}
          <circle cx="88" cy="76" r="8" fill={CORAL} stroke={INK} strokeWidth="2" />
          <circle cx="272" cy="82" r="8" fill={CORAL} stroke={INK} strokeWidth="2" />
          <circle cx="96" cy="180" r="8" fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
          <circle cx="268" cy="176" r="8" fill={CORAL} stroke={INK} strokeWidth="2" />
          {/* Wireframe starfighter center */}
          <g transform="translate(180, 125)">
            <polygon points="0,-28 24,22 0,10 -24,22" fill={TEAL} stroke={CREAM} strokeWidth="2.6" strokeLinejoin="round" />
            <circle cx="0" cy="-2" r="6" fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
          </g>
          <SparkStar x={180} y={54} size={8} fill={AMBER_SOFT} />
        </>
      );

    case 'ext-gh-square-off':
      return (
        <>
          {renderBackdrop(gameId, 'arcadeCourt', seed)}
          {/* Table goals left & right */}
          <rect x="22" y="80" width="14" height="90" rx="5" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          <rect x="324" y="80" width="14" height="90" rx="5" fill={BLUE} stroke={INK} strokeWidth="2.6" />
          {/* Deflecting square blocks */}
          <rect x="108" y="88" width="44" height="44" rx="8" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          <rect x="210" y="122" width="44" height="44" rx="8" fill={BLUE} stroke={INK} strokeWidth="2.8" />
          {/* Ricochet path & puck */}
          <path d="M56 164 L130 132 L210 144 L298 110" fill="none" stroke={INK} strokeWidth="2.6" strokeDasharray="6 5" />
          <circle cx="176" cy="138" r="14" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
          <SparkStar x={130} y={132} size={8} fill={AMBER} />
          <SparkStar x={210} y={144} size={8} fill={CORAL_SOFT} />
        </>
      );

    case 'ext-gh-super-mario-js':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', seed)}
          {/* Brick ground */}
          <rect x="0" y="196" width="360" height="54" fill="#c96b3b" stroke={INK} strokeWidth="2.8" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line key={i} x1={i * 60} y1="196" x2={i * 60} y2="250" stroke={INK} strokeWidth="2.2" />
          ))}
          {/* Green warp pipe */}
          <rect x="242" y="132" width="56" height="64" fill={SAGE} stroke={INK} strokeWidth="2.8" />
          <rect x="234" y="118" width="72" height="18" rx="4" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.8" />
          {/* Brick + Question block */}
          <rect x="66" y="96" width="38" height="38" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          <rect x="104" y="96" width="38" height="38" rx="4" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
          <text x="123" y="124" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="24">
            ?
          </text>
          <rect x="142" y="96" width="38" height="38" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          {/* Floating coin */}
          <ellipse cx="123" cy="60" rx="11" ry="15" fill={AMBER} stroke={INK} strokeWidth="2.5" />
          {/* Mini Mushroom / Goomba on ground */}
          <path d="M180 196 C180 172, 214 172, 214 196 Z" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.5" />
          <circle cx="191" cy="186" r="2.2" fill={INK} />
          <circle cx="203" cy="186" r="2.2" fill={INK} />
          <SparkStar x={156} y={54} size={7} fill={AMBER} />
        </>
      );

    case 'ext-gh-bananabread':
      return (
        <>
          {renderBackdrop(gameId, 'radialStudio', seed)}
          {/* 3D corridor stone arches */}
          <polygon points="0,250 96,170 264,170 360,250" fill="#c9bfa9" stroke={INK} strokeWidth="2.4" />
          <rect x="66" y="34" width="228" height="148" rx="12" fill={SLATE} stroke={INK} strokeWidth="3" />
          <rect x="108" y="64" width="144" height="98" rx="8" fill="#46586e" stroke={INK} strokeWidth="2.4" />
          {/* Center target reticle */}
          <circle cx="180" cy="112" r="22" fill="none" stroke={CORAL} strokeWidth="2.8" />
          <circle cx="180" cy="112" r="5" fill={AMBER_SOFT} />
          {/* First-person blaster bottom right */}
          <g transform="translate(248, 198) rotate(-18)">
            <rect x="-24" y="-16" width="82" height="28" rx="6" fill={CORAL} stroke={INK} strokeWidth="2.8" />
            <rect x="18" y="-22" width="44" height="14" rx="4" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
          </g>
        </>
      );

    case 'ext-gh-diablo-js':
      return (
        <>
          {renderBackdrop(gameId, 'nightStars', seed)}
          {/* Gothic dungeon archway */}
          <path d="M98 222 V92 C98 40, 262 40, 262 92 V222 Z" fill={SLATE} stroke={INK} strokeWidth="3" />
          <path d="M124 222 V102 C124 64, 236 64, 236 102 V222 Z" fill="#181c24" stroke={INK} strokeWidth="2.4" />
          {/* Torches */}
          <rect x="64" y="122" width="12" height="44" rx="3" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.2" />
          <path d="M70 86 C82 102, 80 120, 70 122 C60 120, 58 102, 70 86 Z" fill={CORAL} stroke={INK} strokeWidth="2.2" />
          <rect x="284" y="122" width="12" height="44" rx="3" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.2" />
          <path d="M290 86 C302 102, 300 120, 290 122 C280 120, 278 102, 290 86 Z" fill={CORAL} stroke={INK} strokeWidth="2.2" />
          {/* Sword & Health Orb */}
          <g transform="translate(180, 128) rotate(32)">
            <rect x="-5" y="-44" width="10" height="66" rx="3" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <rect x="-18" y="14" width="36" height="8" rx="4" fill={AMBER} stroke={INK} strokeWidth="2.2" />
          </g>
          <circle cx="94" cy="196" r="22" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          <circle cx="88" cy="188" r="6" fill={CORAL_SOFT} />
          <circle cx="266" cy="196" r="22" fill={BLUE} stroke={INK} strokeWidth="2.8" />
        </>
      );

    case 'ext-gh-ancient-beast':
      return (
        <>
          {renderBackdrop(gameId, 'zenSand', seed)}
          {/* Hex tactical board */}
          {[
            {x: 118, y: 126, f: CREAM},
            {x: 180, y: 92, f: VIOLET_SOFT},
            {x: 242, y: 126, f: CREAM},
            {x: 180, y: 162, f: AMBER_SOFT},
          ].map((h, i) => (
            <polygon
              key={i}
              transform={`translate(${h.x}, ${h.y})`}
              points="0,-32 28,-16 28,16 0,32 -28,16 -28,-16"
              fill={h.f}
              stroke={INK}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
          ))}
          {/* Horned purple creature */}
          <g transform="translate(180, 118)">
            <path d="M-22 -24 C-34 -42, -20 -52, -10 -34" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M22 -24 C34 -42, 20 -52, 10 -34" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <ellipse cx="0" cy="-6" rx="26" ry="24" fill={VIOLET} stroke={INK} strokeWidth="2.8" />
            <circle cx="-9" cy="-10" r="4" fill={AMBER_SOFT} />
            <circle cx="9" cy="-10" r="4" fill={AMBER_SOFT} />
            <path d="M-10 4 L-4 10 L0 4 L4 10 L10 4" stroke={CREAM} strokeWidth="2.2" fill="none" strokeLinejoin="round" />
          </g>
          <SparkStar x={294} y={64} size={8} fill={VIOLET} />
        </>
      );

    case 'ext-gh-hexa-battle':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', seed)}
          {/* Hex grid floor */}
          {[
            {x: 126, y: 152, f: CREAM},
            {x: 180, y: 120, f: BLUE_SOFT},
            {x: 234, y: 152, f: CORAL_SOFT},
            {x: 180, y: 184, f: SAGE_SOFT},
          ].map((h, i) => (
            <polygon
              key={i}
              transform={`translate(${h.x}, ${h.y})`}
              points="0,-28 26,-14 26,14 0,28 -26,14 -26,-14"
              fill={h.f}
              stroke={INK}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          ))}
          {/* Knight shield left */}
          <g transform="translate(126, 128)">
            <path d="M-18 -24 H18 V0 C18 16, 0 26, 0 26 C0 26, -18 16, -18 0 Z" fill={BLUE} stroke={INK} strokeWidth="2.6" />
            <path d="M0 -14 V14 M-10 -2 H10" stroke={CREAM} strokeWidth="3.5" strokeLinecap="round" />
          </g>
          {/* Slime enemy right */}
          <g transform="translate(234, 134)">
            <path d="M-22 14 C-24 -16, 24 -16, 22 14 Z" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <circle cx="-7" cy="2" r="2.5" fill={INK} />
            <circle cx="7" cy="2" r="2.5" fill={INK} />
          </g>
          <SparkStar x={180} y={58} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-hexgl':
      return (
        <>
          {renderBackdrop(gameId, 'darkNeon', seed)}
          {/* Perspective glowing speed track */}
          <polygon points="46,238 144,64 216,64 314,238" fill="#1b263b" stroke={BLUE_SOFT} strokeWidth="2.8" />
          <line x1="180" y1="64" x2="180" y2="238" stroke={AMBER_SOFT} strokeWidth="3" strokeDasharray="10 8" />
          <polygon points="104,238 158,64 166,64 128,238" fill={TEAL} opacity="0.4" />
          {/* Futuristic Wipeout hover racer */}
          <g transform="translate(180, 166)">
            <polygon points="0,-42 42,26 14,16 0,28 -14,16 -42,26" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <polygon points="0,-24 14,8 -14,8" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <ellipse cx="-16" cy="24" rx="8" ry="4" fill={AMBER_SOFT} />
            <ellipse cx="16" cy="24" rx="8" ry="4" fill={AMBER_SOFT} />
          </g>
          <SparkStar x={74} y={64} size={8} fill={TEAL} />
          <SparkStar x={286} y={76} size={8} fill={AMBER_SOFT} />
        </>
      );

    case 'ext-gh-3d-city':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', seed)}
          {/* City ground plane */}
          <polygon points="180,84 328,158 180,232 32,158" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.6" />
          {/* Cross roads */}
          <polygon points="106,121 128,110 254,173 232,184" fill={SLATE} />
          <polygon points="106,195 232,132 254,143 128,206" fill={SLATE} />
          {/* Isometric towers */}
          <g transform="translate(154, 96)">
            <rect x="-18" y="-36" width="36" height="68" rx="4" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" />
            <rect x="-10" y="-24" width="8" height="8" fill={CREAM} />
            <rect x="4" y="-24" width="8" height="8" fill={CREAM} />
            <rect x="-10" y="-8" width="8" height="8" fill={CREAM} />
            <rect x="4" y="-8" width="8" height="8" fill={CREAM} />
          </g>
          <g transform="translate(216, 122)">
            <rect x="-18" y="-52" width="36" height="78" rx="4" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.6" />
            <rect x="-10" y="-38" width="8" height="10" fill={AMBER_SOFT} />
            <rect x="4" y="-38" width="8" height="10" fill={AMBER_SOFT} />
            <rect x="-10" y="-20" width="8" height="10" fill={AMBER_SOFT} />
            <rect x="4" y="-20" width="8" height="10" fill={AMBER_SOFT} />
          </g>
          <g transform="translate(116, 146)">
            <rect x="-16" y="-24" width="32" height="44" rx="4" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.5" />
          </g>
          <circle cx="268" cy="158" r="14" fill={SAGE} stroke={INK} strokeWidth="2.4" />
        </>
      );

    case 'ext-gh-blk-game':
      return (
        <>
          {renderBackdrop(gameId, 'skyHorizon', seed)}
          {/* Voxel grass hill blocks */}
          {[
            {x: 84, y: 158, top: SAGE_SOFT, side: KRAFT_DARK},
            {x: 132, y: 158, top: SAGE_SOFT, side: KRAFT_DARK},
            {x: 180, y: 158, top: SAGE_SOFT, side: KRAFT_DARK},
            {x: 228, y: 158, top: SAGE_SOFT, side: KRAFT_DARK},
            {x: 132, y: 112, top: SAGE_SOFT, side: KRAFT_DARK},
            {x: 180, y: 112, top: BLUE_SOFT, side: BLUE},
          ].map((v, i) => (
            <g key={i} transform={`translate(${v.x}, ${v.y})`}>
              <rect x="0" y="0" width="46" height="46" rx="4" fill={v.side} stroke={INK} strokeWidth="2.6" />
              <rect x="0" y="0" width="46" height="14" rx="3" fill={v.top} stroke={INK} strokeWidth="2.4" />
            </g>
          ))}
          {/* Voxel tree */}
          <rect x="242" y="106" width="18" height="52" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.4" />
          <rect x="220" y="54" width="62" height="54" rx="6" fill={SAGE} stroke={INK} strokeWidth="2.6" />
          <SparkStar x={86} y={66} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-cube-engine':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', seed)}
          {/* Isometric 3D cube cluster */}
          {[
            {x: 180, y: 148, top: AMBER_SOFT, left: AMBER, right: CORAL},
            {x: 140, y: 124, top: BLUE_SOFT, left: BLUE, right: SLATE},
            {x: 220, y: 124, top: SAGE_SOFT, left: SAGE, right: TEAL},
            {x: 180, y: 98, top: CREAM, left: VIOLET_SOFT, right: VIOLET},
          ].map((c, i) => (
            <g key={i} transform={`translate(${c.x}, ${c.y})`}>
              <polygon points="0,-24 34,-8 0,8 -34,-8" fill={c.top} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
              <polygon points="-34,-8 0,8 0,44 -34,28" fill={c.left} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
              <polygon points="34,-8 0,8 0,44 34,28" fill={c.right} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            </g>
          ))}
          <SparkStar x={290} y={66} size={8} fill={CORAL} />
        </>
      );

    case 'ext-gh-0hh1':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', seed)}
          <rect x="92" y="34" width="176" height="176" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const grid = [
                ['R', 'B', 'R', 'B'],
                ['B', 'R', 'B', 'R'],
                ['R', 'R', 'B', 'B'],
                ['B', 'B', 'R', 'R'],
              ];
              const v = grid[r][c];
              return (
                <rect
                  key={`${r}-${c}`}
                  x={106 + c * 38}
                  y={48 + r * 38}
                  width="32"
                  height="32"
                  rx="8"
                  fill={v === 'R' ? CORAL : BLUE}
                  stroke={INK}
                  strokeWidth="2.2"
                />
              );
            }),
          )}
          <TapHand x={246} y={182} rotate={-16} />
        </>
      );

    case 'ext-gh-0hn0':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', seed)}
          <rect x="92" y="34" width="176" height="176" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[
            {r: 0, c: 0, t: 'blue', n: '3'},
            {r: 0, c: 1, t: 'blue'},
            {r: 0, c: 2, t: 'blue'},
            {r: 0, c: 3, t: 'red'},
            {r: 1, c: 0, t: 'blue'},
            {r: 1, c: 1, t: 'red'},
            {r: 1, c: 2, t: 'blue', n: '2'},
            {r: 1, c: 3, t: 'blue'},
            {r: 2, c: 0, t: 'red'},
            {r: 2, c: 1, t: 'blue', n: '1'},
            {r: 2, c: 2, t: 'blue'},
            {r: 2, c: 3, t: 'red'},
            {r: 3, c: 0, t: 'blue'},
            {r: 3, c: 1, t: 'red'},
            {r: 3, c: 2, t: 'red'},
            {r: 3, c: 3, t: 'blue', n: '2'},
          ].map((cell) => {
            const cx = 122 + cell.c * 38;
            const cy = 64 + cell.r * 38;
            return (
              <g key={`${cell.r}-${cell.c}`}>
                <circle cx={cx} cy={cy} r="15" fill={cell.t === 'blue' ? BLUE : CORAL} stroke={INK} strokeWidth="2.2" />
                {cell.n && (
                  <text x={cx} y={cy + 5} textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="14">
                    {cell.n}
                  </text>
                )}
              </g>
            );
          })}
          <SparkStar x={294} y={62} size={8} fill={BLUE} />
        </>
      );

    case 'ext-gh-a-dark-room':
      return (
        <>
          {renderBackdrop(gameId, 'nightStars', seed)}
          {/* Warm firelight glow */}
          <circle cx="180" cy="146" r="78" fill={AMBER} opacity="0.22" />
          <circle cx="180" cy="146" r="46" fill={CORAL} opacity="0.28" />
          {/* Campfire logs */}
          <rect x="122" y="176" width="116" height="16" rx="7" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.6" transform="rotate(-12 180 184)" />
          <rect x="122" y="176" width="116" height="16" rx="7" fill="#7d5634" stroke={INK} strokeWidth="2.6" transform="rotate(14 180 184)" />
          {/* Campfire flames */}
          <path
            d="M180 62 C214 102, 224 148, 180 176 C136 148, 146 102, 180 62 Z"
            fill={CORAL}
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M180 96 C200 122, 204 152, 180 172 C156 152, 160 122, 180 96 Z"
            fill={AMBER_SOFT}
            stroke={INK}
            strokeWidth="2.2"
          />
          <SparkStar x={142} y={68} size={6} fill={AMBER_SOFT} />
          <SparkStar x={218} y={78} size={7} fill={CORAL_SOFT} />
        </>
      );

    case 'ext-gh-astray':
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', seed)}
          {/* Wooden 3D labyrinth box */}
          <rect x="74" y="34" width="212" height="182" rx="14" fill={KRAFT} stroke={INK} strokeWidth="3" />
          <rect x="90" y="50" width="180" height="150" rx="8" fill={CREAM} stroke={INK} strokeWidth="2.4" />
          {/* Maze walls */}
          <path
            d="M90 100 H176 M140 50 V142 H224 M224 94 V162 H140 M180 200 V162"
            fill="none"
            stroke={SLATE}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Goal hole & rolling chrome marble */}
          <circle cx="242" cy="176" r="13" fill={SAGE} stroke={INK} strokeWidth="2.5" />
          <circle cx="118" cy="74" r="13" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" />
          <circle cx="114" cy="70" r="4" fill={CREAM} />
        </>
      );

    case 'ext-gh-cube-composer':
      return (
        <>
          {renderBackdrop(gameId, 'radialStudio', seed)}
          {/* Musical staff rails */}
          <line x1="42" y1="86" x2="318" y2="86" stroke={SLATE} strokeWidth="2" opacity="0.4" />
          <line x1="42" y1="126" x2="318" y2="126" stroke={SLATE} strokeWidth="2" opacity="0.4" />
          <line x1="42" y1="166" x2="318" y2="166" stroke={SLATE} strokeWidth="2" opacity="0.4" />
          {/* Input/transformed colored cubes + arrows */}
          {[
            {x: 68, y: 106, c: BLUE_SOFT},
            {x: 112, y: 146, c: CORAL},
            {x: 196, y: 66, c: AMBER_SOFT},
            {x: 242, y: 106, c: VIOLET_SOFT},
            {x: 286, y: 146, c: SAGE_SOFT},
          ].map((b, i) => (
            <rect key={i} x={b.x - 18} y={b.y - 18} width="36" height="36" rx="8" fill={b.c} stroke={INK} strokeWidth="2.6" />
          ))}
          <path d="M138 144 Q162 126 176 92" fill="none" stroke={INK} strokeWidth="2.8" strokeDasharray="5 4" strokeLinecap="round" />
          {/* Note crest */}
          <circle cx="164" cy="182" r="9" fill={INK} />
          <path d="M172 182 V146 L192 140 V152" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      );

    case 'ext-gh-hex-2048':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', seed)}
          {[
            {x: 180, y: 74, c: AMBER_SOFT, t: '256'},
            {x: 122, y: 108, c: CORAL_SOFT, t: '64'},
            {x: 238, y: 108, c: BLUE_SOFT, t: '128'},
            {x: 180, y: 142, c: CORAL, t: '2048', dark: true},
            {x: 122, y: 176, c: CREAM, t: '16'},
            {x: 238, y: 176, c: SAGE_SOFT, t: '32'},
          ].map((h, i) => (
            <g key={i} transform={`translate(${h.x}, ${h.y})`}>
              <polygon points="0,-32 28,-16 28,16 0,32 -28,16 -28,-16" fill={h.c} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
              <text
                x="0"
                y="6"
                textAnchor="middle"
                fill={h.dark ? CREAM : INK}
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
                fontSize={h.t.length > 3 ? '14' : '16'}
              >
                {h.t}
              </text>
            </g>
          ))}
          <SparkStar x={294} y={64} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-hexahedral':
      return (
        <>
          {renderBackdrop(gameId, 'zenSand', seed)}
          {/* Board plane + toppled blocks */}
          <polygon points="180,104 304,158 180,214 56,158" fill={CREAM} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          {/* Standing prism & fallen blocks */}
          <rect x="98" y="138" width="54" height="24" rx="5" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.5" transform="rotate(-14 125 150)" />
          <rect x="164" y="64" width="34" height="86" rx="6" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          <rect x="218" y="132" width="44" height="24" rx="5" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.5" transform="rotate(18 240 144)" />
          <path d="M198 62 Q226 54 242 78" fill="none" stroke={INK} strokeWidth="2.6" strokeDasharray="4 4" strokeLinecap="round" />
          <SparkStar x={262} y={76} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-infectors':
      return (
        <>
          {renderBackdrop(gameId, 'kitchenTile', seed)}
          {/* Sokoban grid + slime microbes */}
          <rect x="78" y="34" width="204" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={98 + c * 56}
                y={48 + r * 52}
                width="48"
                height="44"
                rx="8"
                fill={(r === 1 && c === 2) ? '#f9e3dc' : '#eef4ec'}
                stroke={INK}
                strokeWidth="2"
              />
            )),
          )}
          {/* Green microbe hero pushing purple microbe */}
          <circle cx="122" cy="122" r="16" fill={SAGE} stroke={INK} strokeWidth="2.4" />
          <circle cx="117" cy="118" r="2.2" fill={CREAM} />
          <circle cx="127" cy="118" r="2.2" fill={CREAM} />
          <circle cx="178" cy="122" r="16" fill={VIOLET} stroke={INK} strokeWidth="2.4" />
          <circle cx="173" cy="118" r="2.2" fill={CREAM} />
          <circle cx="183" cy="118" r="2.2" fill={CREAM} />
          {/* Target cross */}
          <path d="M226 114 L242 130 M242 114 L226 130" stroke={CORAL} strokeWidth="3.5" strokeLinecap="round" />
        </>
      );

    case 'ext-gh-orbium':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', seed)}
          {/* Rotating mechanical gear wheel with colored marbles */}
          <g transform="translate(180, 126)">
            <circle r="76" fill={SLATE} stroke={INK} strokeWidth="3" />
            <circle r="22" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <circle cx="0" cy="-48" r="16" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <circle cx="48" cy="0" r="16" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
            <circle cx="0" cy="48" r="16" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <circle cx="-48" cy="0" r="16" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
          </g>
          {/* Side marble rail */}
          <path d="M36 62 H112" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <circle cx="62" cy="50" r="12" fill={CORAL} stroke={INK} strokeWidth="2.4" />
          <SparkStar x={286} y={64} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-parity':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', seed)}
          <rect x="92" y="34" width="176" height="176" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[
            ['2', '3', '3'],
            ['3', '3', '2'],
            ['2', '2', '3'],
          ].map((row, r) =>
            row.map((num, c) => {
              const isCursor = r === 1 && c === 1;
              return (
                <g key={`${r}-${c}`}>
                  <rect
                    x={106 + c * 50}
                    y={48 + r * 50}
                    width="44"
                    height="44"
                    rx="9"
                    fill={isCursor ? CORAL : num === '3' ? AMBER_SOFT : BLUE_SOFT}
                    stroke={INK}
                    strokeWidth={isCursor ? '3' : '2.2'}
                  />
                  <text
                    x={128 + c * 50}
                    y={77 + r * 50}
                    textAnchor="middle"
                    fill={isCursor ? CREAM : INK}
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                    fontSize="20"
                  >
                    {num}
                  </text>
                </g>
              );
            }),
          )}
          <SparkStar x={294} y={66} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-pond':
      return (
        <>
          {renderBackdrop(gameId, 'waterDepth', seed)}
          {/* Ripples */}
          <circle cx="184" cy="126" r="78" fill="none" stroke={CREAM} strokeWidth="2.4" opacity="0.65" />
          <circle cx="184" cy="126" r="48" fill="none" stroke={CREAM} strokeWidth="2" opacity="0.45" />
          {/* Lily pads */}
          <g transform="translate(96, 86)">
            <path d="M0 0 L28 -10 A30 22 0 1 1 20 18 Z" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          </g>
          <g transform="translate(268, 174)">
            <path d="M0 0 L-24 -8 A26 20 0 1 0 -18 16 Z" fill={SAGE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="-10" cy="-12" r="8" fill={ROSE} stroke={INK} strokeWidth="2" />
          </g>
          {/* Swimming koi fish */}
          <g transform="translate(182, 128) rotate(-22)">
            <polygon points="-34,0 -52,-14 -46,0 -52,14" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <ellipse cx="0" cy="0" rx="34" ry="16" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <ellipse cx="10" cy="-4" rx="10" ry="6" fill={CREAM} />
            <circle cx="20" cy="-5" r="2.6" fill={INK} />
          </g>
        </>
      );

    case 'ext-gh-pop-pop-win':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', seed)}
          <rect x="92" y="34" width="176" height="176" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const isFlag = r === 0 && c === 2;
              const isMine = r === 2 && c === 0;
              const isHidden = (r === 0 && c === 1) || (r === 2 && c === 2);
              const label = r === 1 && c === 1 ? '2' : r === 0 && c === 0 ? '1' : r === 1 && c === 0 ? '1' : '';
              return (
                <g key={`${r}-${c}`}>
                  <rect
                    x={106 + c * 50}
                    y={48 + r * 50}
                    width="44"
                    height="44"
                    rx="8"
                    fill={isHidden ? BLUE_SOFT : isMine ? CORAL_SOFT : '#efeae0'}
                    stroke={INK}
                    strokeWidth="2.2"
                  />
                  {label && (
                    <text x={128 + c * 50} y={77 + r * 50} textAnchor="middle" fill={BLUE} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="20">
                      {label}
                    </text>
                  )}
                  {isFlag && (
                    <g transform={`translate(${128 + c * 50}, ${70 + r * 50})`}>
                      <line x1="-6" y1="12" x2="-6" y2="-12" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
                      <polygon points="-6,-12 12,-4 -6,4" fill={CORAL} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
                    </g>
                  )}
                  {isMine && <circle cx={128 + c * 50} cy={70 + r * 50} r="10" fill={INK} />}
                </g>
              );
            }),
          )}
          <SparkStar x={294} y={62} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-shape-experiment':
      return (
        <>
          {renderBackdrop(gameId, 'radialStudio', seed)}
          {/* Target frame + crisp primary shapes */}
          <rect x="66" y="46" width="228" height="158" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
          <circle cx="116" cy="124" r="30" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          <polygon points="180,82 216,154 144,154" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <rect x="220" y="96" width="52" height="52" rx="10" fill={BLUE} stroke={INK} strokeWidth="2.8" />
          <TapHand x={198} y={176} rotate={-14} />
        </>
      );

    case 'ext-gh-sudoku-js':
      return (
        <>
          {renderBackdrop(gameId, 'notebook', seed)}
          <rect x="92" y="34" width="176" height="176" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
          <line x1="150" y1="34" x2="150" y2="210" stroke={INK} strokeWidth="2.6" />
          <line x1="210" y1="34" x2="210" y2="210" stroke={INK} strokeWidth="2.6" />
          <line x1="92" y1="92" x2="268" y2="92" stroke={INK} strokeWidth="2.6" />
          <line x1="92" y1="152" x2="268" y2="152" stroke={INK} strokeWidth="2.6" />
          <rect x="150" y="92" width="60" height="60" fill={AMBER_SOFT} opacity="0.7" />
          {[
            {x: 121, y: 71, n: '5', c: INK},
            {x: 180, y: 71, n: '3', c: BLUE},
            {x: 239, y: 129, n: '8', c: INK},
            {x: 180, y: 129, n: '7', c: CORAL},
            {x: 121, y: 188, n: '9', c: BLUE},
            {x: 239, y: 188, n: '4', c: INK},
          ].map((d, i) => (
            <text key={i} x={d.x} y={d.y} textAnchor="middle" fill={d.c} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="24">
              {d.n}
            </text>
          ))}
          {/* Pencil */}
          <g transform="translate(284, 152) rotate(32)">
            <rect x="-6" y="-44" width="12" height="72" rx="3" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <polygon points="-6,28 6,28 0,42" fill={CREAM} stroke={INK} strokeWidth="2.2" />
          </g>
        </>
      );

    case 'ext-gh-swap':
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', seed)}
          {/* Two square characters connected by swap arrows */}
          <rect x="76" y="88" width="66" height="66" rx="14" fill={CORAL} stroke={INK} strokeWidth="3" />
          <circle cx="96" cy="114" r="4" fill={CREAM} />
          <circle cx="122" cy="114" r="4" fill={CREAM} />
          <path d="M100 132 Q109 138 118 132" stroke={CREAM} strokeWidth="2.6" fill="none" strokeLinecap="round" />

          <rect x="218" y="88" width="66" height="66" rx="14" fill={BLUE} stroke={INK} strokeWidth="3" />
          <circle cx="238" cy="114" r="4" fill={CREAM} />
          <circle cx="264" cy="114" r="4" fill={CREAM} />
          <path d="M242 132 Q251 138 260 132" stroke={CREAM} strokeWidth="2.6" fill="none" strokeLinecap="round" />

          {/* Curved swap arrows */}
          <path d="M132 66 Q180 34 228 66" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <polygon points="234,70 218,68 226,56" fill={INK} />
          <path d="M228 176 Q180 208 132 176" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <polygon points="126,172 142,174 134,186" fill={INK} />
          <SparkStar x={180} y={120} size={9} fill={AMBER} />
        </>
      );

    case 'ext-gh-transcube':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', seed)}
          {/* Platform steps */}
          <rect x="40" y="182" width="110" height="24" rx="6" fill={SLATE} stroke={INK} strokeWidth="2.6" />
          <rect x="200" y="142" width="120" height="24" rx="6" fill={SLATE} stroke={INK} strokeWidth="2.6" />
          {/* Transforming cube forms */}
          <rect x="74" y="132" width="44" height="44" rx="8" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" strokeDasharray="5 4" />
          <path d="M126 142 Q168 86 216 108" fill="none" stroke={INK} strokeWidth="2.4" strokeDasharray="5 5" />
          <rect x="228" y="88" width="48" height="48" rx="10" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          <circle cx="244" cy="108" r="3.5" fill={CREAM} />
          <circle cx="260" cy="108" r="3.5" fill={CREAM} />
          <SparkStar x={294} y={66} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-untrusted':
      return (
        <>
          {renderBackdrop(gameId, 'darkNeon', seed)}
          {/* Terminal window */}
          <rect x="48" y="34" width="264" height="182" rx="12" fill="#131c18" stroke={SAGE_SOFT} strokeWidth="2.8" />
          {/* Code brackets & @ hero & # walls */}
          <text x="82" y="86" fill={SAGE_SOFT} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">
            {'{ // exit }'}
          </text>
          <text x="82" y="128" fill={SAGE} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="22">
            {'######'}
          </text>
          <text x="196" y="128" fill={AMBER_SOFT} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="22">
            {'@'}
          </text>
          <text x="236" y="128" fill={SAGE} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="22">
            {'###'}
          </text>
          {/* Glowing exit door */}
          <rect x="242" y="144" width="34" height="48" rx="4" fill={TEAL} stroke={CREAM} strokeWidth="2.4" />
          <path d="M204 140 L236 164" stroke={AMBER_SOFT} strokeWidth="2.6" strokeDasharray="4 4" strokeLinecap="round" />
        </>
      );

    case 'ext-gh-zoko':
      return (
        <>
          {renderBackdrop(gameId, 'checkerDesk', seed)}
          {/* Isometric Sokoban floor + crate onto glowing tile */}
          <polygon points="180,82 296,138 180,196 64,138" fill={CREAM} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          {/* Target diamond */}
          <polygon points="222,126 254,142 222,158 190,142" fill={SAGE_SOFT} stroke={SAGE} strokeWidth="2.5" />
          {/* Wooden crate */}
          <g transform="translate(148, 120)">
            <rect x="-24" y="-24" width="48" height="48" rx="6" fill={KRAFT} stroke={INK} strokeWidth="2.8" />
            <line x1="-18" y1="-18" x2="18" y2="18" stroke={KRAFT_DARK} strokeWidth="4" strokeLinecap="round" />
            <line x1="18" y1="-18" x2="-18" y2="18" stroke={KRAFT_DARK} strokeWidth="4" strokeLinecap="round" />
          </g>
          {/* Push arrow */}
          <path d="M182 124 L216 140" stroke={CORAL} strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="222,142 206,144 212,130" fill={CORAL} />
        </>
      );

    case 'ext-gh-zop':
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', seed)}
          <rect x="74" y="34" width="212" height="182" rx="18" fill={CREAM} stroke={INK} strokeWidth="3" />
          {/* Connected colored paths */}
          <path d="M114 74 H180 V126 H244" fill="none" stroke={CORAL} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M114 174 V126 H144" fill="none" stroke={BLUE} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M244 74 V174 H180" fill="none" stroke={SAGE} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          {/* Dots */}
          <circle cx="114" cy="74" r="14" fill={CORAL} stroke={INK} strokeWidth="2.5" />
          <circle cx="244" cy="126" r="14" fill={CORAL} stroke={INK} strokeWidth="2.5" />
          <circle cx="114" cy="174" r="14" fill={BLUE} stroke={INK} strokeWidth="2.5" />
          <circle cx="144" cy="126" r="14" fill={BLUE} stroke={INK} strokeWidth="2.5" />
          <circle cx="244" cy="74" r="14" fill={SAGE} stroke={INK} strokeWidth="2.5" />
          <circle cx="180" cy="174" r="14" fill={SAGE} stroke={INK} strokeWidth="2.5" />
          <SparkStar x={294} y={54} size={8} fill={AMBER} />
        </>
      );

    case 'ext-gh-particle-clicker':
      return (
        <>
          {renderBackdrop(gameId, 'darkNeon', seed)}
          {/* CERN detector rings + colliding particles */}
          <g transform="translate(180, 125)">
            <ellipse rx="88" ry="34" fill="none" stroke={BLUE_SOFT} strokeWidth="3" transform="rotate(-28)" />
            <ellipse rx="88" ry="34" fill="none" stroke={TEAL} strokeWidth="3" transform="rotate(28)" />
            <ellipse rx="88" ry="34" fill="none" stroke={VIOLET_SOFT} strokeWidth="2.4" transform="rotate(90)" />
            <circle r="20" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            <circle cx="62" cy="-34" r="9" fill={CORAL} stroke={INK} strokeWidth="2.2" />
            <circle cx="-64" cy="-26" r="8" fill={BLUE} stroke={INK} strokeWidth="2.2" />
            <circle cx="0" cy="78" r="8" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" />
          </g>
          <TapHand x={236} y={176} rotate={-16} />
          <SparkStar x={74} y={62} size={8} fill={AMBER_SOFT} />
        </>
      );

    case 'ext-gh-the-house':
      return (
        <>
          {renderBackdrop(gameId, 'nightStars', seed)}
          {/* Moon */}
          <circle cx="288" cy="54" r="22" fill={AMBER_SOFT} opacity="0.9" />
          {/* Hill */}
          <path d="M0 202 Q180 166 360 202 V250 H0 Z" fill="#232a36" />
          {/* Victorian spooky house */}
          <g transform="translate(180, 134)">
            <rect x="-56" y="-22" width="112" height="82" fill={SLATE} stroke={INK} strokeWidth="2.8" />
            <polygon points="-68,-20 0,-74 68,-20" fill="#1b222c" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            {/* Glowing doorway & arched windows */}
            <rect x="-14" y="18" width="28" height="42" rx="4" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <rect x="-42" y="-4" width="18" height="24" rx="4" fill={AMBER} stroke={INK} strokeWidth="2.2" />
            <rect x="24" y="-4" width="18" height="24" rx="4" fill="#1b222c" stroke={INK} strokeWidth="2.2" />
            <circle cx="0" cy="-40" r="10" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.2" />
          </g>
        </>
      );

    case 'ext-gh-turkey-cooking':
      return (
        <>
          {renderBackdrop(gameId, 'kitchenTile', seed)}
          {/* Roasting tray + golden roast turkey */}
          <ellipse cx="180" cy="186" rx="108" ry="18" fill="#d9d1c0" />
          <rect x="86" y="150" width="188" height="34" rx="14" fill={SLATE} stroke={INK} strokeWidth="2.8" />
          <g transform="translate(180, 134)">
            {/* Turkey body */}
            <ellipse cx="0" cy="6" rx="56" ry="34" fill={AMBER} stroke={INK} strokeWidth="2.8" />
            {/* Drumsticks with white paper frills */}
            <ellipse cx="-44" cy="-8" rx="18" ry="12" fill="#b86b1a" stroke={INK} strokeWidth="2.4" transform="rotate(-24 -44 -8)" />
            <rect x="-72" y="-22" width="14" height="10" rx="4" fill={CREAM} stroke={INK} strokeWidth="2" transform="rotate(-24 -65 -17)" />
            <ellipse cx="44" cy="-8" rx="18" ry="12" fill="#b86b1a" stroke={INK} strokeWidth="2.4" transform="rotate(24 44 -8)" />
            <rect x="58" y="-22" width="14" height="10" rx="4" fill={CREAM} stroke={INK} strokeWidth="2" transform="rotate(24 65 -17)" />
          </g>
          {/* Steam & chef hat */}
          <path d="M154 74 Q148 58 158 46 M182 70 Q176 54 186 42 M208 74 Q202 58 212 46" stroke={CORAL} strokeWidth="3" fill="none" strokeLinecap="round" />
          <SparkStar x={294} y={76} size={9} fill={AMBER} />
        </>
      );

    case 'ext-cd-offline-downloader':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', seed)}
          {/* Retro game cartridge + download cloud/tray */}
          <g transform="translate(180, 122)">
            <rect x="-64" y="-68" width="128" height="136" rx="12" fill={SLATE} stroke={INK} strokeWidth="3" />
            <rect x="-46" y="-44" width="92" height="58" rx="8" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <text x="0" y="-10" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">
              350+
            </text>
            {/* Download arrow circle */}
            <circle cx="0" cy="40" r="22" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.6" />
            <path d="M0 30 V48 M-8 41 L0 49 L8 41" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <SparkStar x={74} y={64} size={8} fill={AMBER} />
          <SparkStar x={286} y={176} size={8} fill={BLUE} />
        </>
      );

    case 'ext-cd-sandspiel':
      return (
        <>
          {renderBackdrop(gameId, 'zenSand', seed)}
          {/* Framed falling-sand canvas */}
          <rect x="64" y="34" width="232" height="182" rx="14" fill="#1d2229" stroke={INK} strokeWidth="3" />
          {/* Sand dunes, blue water pool, green vine & flame */}
          <path d="M68 186 Q128 118 192 178 Q242 200 292 162 V212 H68 Z" fill={AMBER_SOFT} />
          <path d="M180 182 Q232 184 292 168 V212 H180 Z" fill={BLUE} opacity="0.88" />
          <path d="M108 164 Q102 122 128 96 Q142 114 134 148" fill="none" stroke={SAGE_SOFT} strokeWidth="8" strokeLinecap="round" />
          <path d="M236 122 C248 136, 246 154, 236 158 C226 154, 224 136, 236 122 Z" fill={CORAL} />
          {/* Falling sand stream */}
          <line x1="128" y1="48" x2="128" y2="126" stroke={AMBER_SOFT} strokeWidth="5" strokeDasharray="4 4" />
          <SparkStar x={264} y={76} size={8} fill={AMBER_SOFT} />
        </>
      );

    case 'ext-cd-little-alchemy-2':
      return (
        <>
          {renderBackdrop(gameId, 'radialStudio', seed)}
          {/* 4 Element flasks/badges */}
          <circle cx="96" cy="76" r="24" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          <circle cx="264" cy="76" r="24" fill={BLUE} stroke={INK} strokeWidth="2.6" />
          <circle cx="96" cy="176" r="24" fill={SAGE} stroke={INK} strokeWidth="2.6" />
          <circle cx="264" cy="176" r="24" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" />
          {/* Center glowing alchemy star */}
          <line x1="118" y1="90" x2="160" y2="114" stroke={INK} strokeWidth="2.4" strokeDasharray="4 4" />
          <line x1="242" y1="90" x2="200" y2="114" stroke={INK} strokeWidth="2.4" strokeDasharray="4 4" />
          <line x1="118" y1="162" x2="160" y2="138" stroke={INK} strokeWidth="2.4" strokeDasharray="4 4" />
          <line x1="242" y1="162" x2="200" y2="138" stroke={INK} strokeWidth="2.4" strokeDasharray="4 4" />
          <circle cx="180" cy="126" r="36" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
          <SparkStar x={180} y={126} size={18} fill={CORAL} />
        </>
      );

    case 'ext-cd-territorial-io':
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', seed)}
          {/* Map frame with colored territories & arrows */}
          <rect x="64" y="34" width="232" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          <path d="M68 38 H184 L164 134 H68 Z" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.4" />
          <path d="M184 38 H292 V128 L164 134 Z" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
          <path d="M68 134 H164 L196 212 H68 Z" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
          <path d="M164 134 L292 128 V212 H196 Z" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
          {/* Expansion arrows */}
          <path d="M124 88 L206 92" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="214,92 198,84 198,100" fill={INK} />
          <path d="M124 174 L212 168" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="220,168 204,160 204,176" fill={INK} />
        </>
      );

    case 'ext-cd-idle-dice':
      return (
        <>
          {renderBackdrop(gameId, 'arcadeCourt', seed)}
          <ellipse cx="180" cy="212" rx="116" ry="14" fill="#a7bfaf" />
          {/* Three tumbling 3D dice */}
          {[
            {x: 112, y: 122, r: -16, c: CREAM, dots: [[-10, -10], [0, 0], [10, 10]]},
            {x: 186, y: 100, r: 12, c: AMBER_SOFT, dots: [[-10, -10], [10, -10], [-10, 10], [10, 10], [0, 0]]},
            {x: 244, y: 156, r: -8, c: CORAL_SOFT, dots: [[-10, -10], [10, 10]]},
          ].map((d, i) => (
            <g key={i} transform={`translate(${d.x}, ${d.y}) rotate(${d.r})`}>
              <rect x="-26" y="-26" width="52" height="52" rx="10" fill={d.c} stroke={INK} strokeWidth="2.8" />
              {d.dots.map(([dx, dy], j) => (
                <circle key={j} cx={dx} cy={dy} r="4.5" fill={INK} />
              ))}
            </g>
          ))}
          <SparkStar x={82} y={64} size={9} fill={AMBER} />
          <SparkStar x={288} y={78} size={8} fill={CORAL} />
        </>
      );

    case 'ext-cd-ice-dodo':
      return (
        <>
          {renderBackdrop(gameId, 'nightStars', seed)}
          {/* Floating icy 3D ramp corridor */}
          <polygon points="74,232 148,72 212,72 286,232" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="104,232 162,72 198,72 256,232" fill="#cde8fb" />
          {/* Spikes along ramp */}
          <polygon points="122,172 134,144 146,172" fill={CORAL} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="214,154 226,126 238,154" fill={CORAL} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          {/* Rolling dodo sphere */}
          <circle cx="180" cy="176" r="24" fill={CREAM} stroke={INK} strokeWidth="2.8" />
          <circle cx="174" cy="168" r="6" fill={BLUE} />
          <SparkStar x={274} y={66} size={9} fill={BLUE_SOFT} />
        </>
      );

    case 'ext-cd-ducklings-io':
      return (
        <>
          {renderBackdrop(gameId, 'waterDepth', seed)}
          {/* Ripples */}
          <ellipse cx="144" cy="150" rx="52" ry="16" fill="none" stroke={CREAM} strokeWidth="2.4" opacity="0.6" />
          {/* Nest at bottom left */}
          <ellipse cx="76" cy="186" rx="44" ry="18" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.6" />
          {/* Mama duck */}
          <g transform="translate(154, 128)">
            <ellipse cx="0" cy="8" rx="30" ry="18" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <circle cx="-18" cy="-14" r="14" fill={SAGE} stroke={INK} strokeWidth="2.6" />
            <circle cx="-22" cy="-16" r="2.6" fill={CREAM} />
            <polygon points="-31,-14 -44,-10 -31,-5" fill={AMBER} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          </g>
          {/* Following yellow ducklings */}
          {[
            {x: 214, y: 138},
            {x: 254, y: 146},
            {x: 292, y: 152},
          ].map((d, i) => (
            <g key={i} transform={`translate(${d.x}, ${d.y})`}>
              <ellipse cx="0" cy="6" rx="13" ry="9" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.3" />
              <circle cx="-8" cy="-5" r="7" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.3" />
              <polygon points="-14,-5 -21,-2 -14,0" fill={CORAL} stroke={INK} strokeWidth="1.6" />
            </g>
          ))}
        </>
      );

    case 'ext-cd-yohoho-io':
      return (
        <>
          {renderBackdrop(gameId, 'waterDepth', seed)}
          {/* Sandy pirate island */}
          <ellipse cx="180" cy="176" rx="126" ry="44" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
          {/* Palm tree left */}
          <path d="M98 164 Q86 112 104 72" fill="none" stroke={KRAFT_DARK} strokeWidth="12" strokeLinecap="round" />
          <path d="M104 72 Q68 58 54 84 Q82 82 104 72 Z" fill={SAGE} stroke={INK} strokeWidth="2.2" />
          <path d="M104 72 Q138 56 154 80 Q126 82 104 72 Z" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" />
          {/* Treasure chest + gold coins */}
          <g transform="translate(226, 152)">
            <rect x="-34" y="-12" width="68" height="36" rx="6" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.6" />
            <path d="M-36 -12 C-34 -34, 34 -34, 36 -12 Z" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <rect x="-8" y="-16" width="16" height="14" rx="3" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.2" />
          </g>
          {/* Pirate cutlass & coin */}
          <circle cx="148" cy="172" r="10" fill={AMBER} stroke={INK} strokeWidth="2.2" />
          <SparkStar x={228} y={88} size={9} fill={AMBER} />
        </>
      );

    default:
      return null;
  }
}

export function renderGithubGameCover(gameId: string): ReactNode {
  const gh = EXTERNAL_GITHUB_MAP.get(gameId);
  if (gh) {
    return renderGithubScene(gameId, gh.index);
  }
  const ext =
    EXTERNAL_Y8_MAP.get(gameId) ??
    EXTERNAL_8GAMES_MAP.get(gameId) ??
    EXTERNAL_ONLINEGAMES_MAP.get(gameId);
  if (ext) {
    return renderExternalY8Or8GamesCover(gameId, ext.index);
  }
  return null;
}
