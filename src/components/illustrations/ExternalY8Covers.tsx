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

const P = [
  {main: CORAL, soft: CORAL_SOFT},
  {main: BLUE, soft: BLUE_SOFT},
  {main: SAGE, soft: SAGE_SOFT},
  {main: AMBER, soft: AMBER_SOFT},
  {main: VIOLET, soft: VIOLET_SOFT},
  {main: TEAL, soft: '#84cfc9'},
  {main: ROSE, soft: '#f3afc0'},
];

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function FireboyCharacter({x, y}: {x: number; y: number}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <path d="M-16 26 L-12 0 L12 0 L16 26 Z" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path
        d="M-18 -6 C-22 -24, -4 -30, 0 -42 C8 -28, 22 -24, 18 -6 C18 8, -18 8, -18 -6 Z"
        fill="#f25e40"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="-6" cy="-8" r="3" fill={AMBER_SOFT} />
      <circle cx="6" cy="-8" r="3" fill={AMBER_SOFT} />
      <circle cx="-5" cy="-8" r="1.3" fill={INK} />
      <circle cx="7" cy="-8" r="1.3" fill={INK} />
    </g>
  );
}

function WatergirlCharacter({x, y}: {x: number; y: number}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <path d="M-16 26 L-11 0 L11 0 L16 26 Z" fill={BLUE} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path
        d="M0 -40 C16 -22, 20 -4, 16 4 C10 10, -10 10, -16 4 C-20 -4, -16 -22, 0 -40 Z"
        fill="#53a7e8"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="-6" cy="-8" r="3" fill={CREAM} />
      <circle cx="6" cy="-8" r="3" fill={CREAM} />
      <circle cx="-5" cy="-8" r="1.3" fill={INK} />
      <circle cx="7" cy="-8" r="1.3" fill={INK} />
    </g>
  );
}

export function renderExternalY8Or8GamesCover(gameId: string, index: number): ReactNode | null {
  const seed = hashStr(gameId) + index * 29;
  const palA = P[seed % P.length];
  const palB = P[(seed + 2) % P.length];
  const palC = P[(seed + 4) % P.length];

  // 1) Fireboy & Watergirl series (all 8 editions with distinct temple settings)
  if (gameId.includes('fireboy') || gameId.includes('watergirl')) {
    const isForest = gameId.includes('forest');
    const isLight = gameId.includes('light');
    const isIce = gameId.includes('ice');
    const isCrystal = gameId.includes('crystal');
    const isElements = gameId.includes('elements');
    const isFairy = gameId.includes('fairy');
    const theme: BackdropTheme = isIce
      ? 'blueprint'
      : isLight
        ? 'warmPaper'
        : isCrystal || isFairy
          ? 'pastelPop'
          : isElements
            ? 'arcadeCourt'
            : 'zenSand';

    return (
      <>
        {renderBackdrop(gameId, theme, 600 + index)}
        {/* Stone temple floor & side columns */}
        <rect x="28" y="34" width="24" height="176" rx="4" fill="#9a9386" stroke={INK} strokeWidth="2.5" />
        <rect x="308" y="34" width="24" height="176" rx="4" fill="#9a9386" stroke={INK} strokeWidth="2.5" />
        <rect x="20" y="196" width="320" height="24" rx="6" fill="#7d766b" stroke={INK} strokeWidth="2.6" />

        {/* Twin exit temple doors */}
        <path d="M120 196 V142 A22 22 0 0 1 164 142 V196 Z" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.4" />
        <path d="M196 196 V142 A22 22 0 0 1 240 142 V196 Z" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />

        {isForest && (
          <>
            <path d="M52 44 Q96 76 122 50 M308 44 Q264 76 238 50" stroke={SAGE} strokeWidth="6" strokeLinecap="round" fill="none" />
            <ellipse cx="94" cy="196" rx="34" ry="8" fill={SAGE} stroke={INK} strokeWidth="2" />
          </>
        )}
        {isLight && (
          <>
            <line x1="60" y1="54" x2="180" y2="96" stroke="#f7cf48" strokeWidth="6" opacity="0.85" />
            <line x1="180" y1="96" x2="296" y2="54" stroke="#f7cf48" strokeWidth="6" opacity="0.85" />
            <rect x="166" y="84" width="28" height="20" rx="4" fill={CREAM} stroke={INK} strokeWidth="2.4" />
          </>
        )}
        {isIce && (
          <>
            <polygon points="74,34 86,68 98,34" fill="#b7e2f7" stroke={INK} strokeWidth="2.2" />
            <polygon points="168,34 180,74 192,34" fill="#b7e2f7" stroke={INK} strokeWidth="2.2" />
            <polygon points="262,34 274,64 286,34" fill="#b7e2f7" stroke={INK} strokeWidth="2.2" />
            <rect x="52" y="192" width="256" height="8" rx="3" fill="#b7e2f7" />
          </>
        )}
        {isCrystal && (
          <>
            <ellipse cx="86" cy="96" rx="18" ry="28" fill={VIOLET_SOFT} stroke={VIOLET} strokeWidth="3" />
            <ellipse cx="274" cy="96" rx="18" ry="28" fill={TEAL} stroke={INK} strokeWidth="2.6" />
          </>
        )}
        {isElements && (
          <>
            <circle cx="180" cy="72" r="28" fill={CREAM} stroke={INK} strokeWidth="2.5" />
            <circle cx="180" cy="54" r="6" fill={CORAL} />
            <circle cx="198" cy="72" r="6" fill={BLUE} />
            <circle cx="180" cy="90" r="6" fill={SAGE} />
            <circle cx="162" cy="72" r="6" fill={AMBER} />
          </>
        )}
        {isFairy && (
          <>
            <circle cx="180" cy="78" r="14" fill="#ffe97d" stroke={INK} strokeWidth="2.2" />
            <ellipse cx="164" cy="74" rx="10" ry="5" fill={CREAM} stroke={INK} strokeWidth="1.8" />
            <ellipse cx="196" cy="74" rx="10" ry="5" fill={CREAM} stroke={INK} strokeWidth="1.8" />
          </>
        )}

        {/* Lava & Water pools */}
        <rect x="56" y="196" width="54" height="10" rx="4" fill={CORAL} stroke={INK} strokeWidth="2" />
        <rect x="250" y="196" width="54" height="10" rx="4" fill={BLUE} stroke={INK} strokeWidth="2" />

        {/* Collectible elemental diamonds */}
        <polygon points="84,126 95,138 84,150 73,138" fill={CORAL} stroke={INK} strokeWidth="2.2" />
        <polygon points="276,126 287,138 276,150 265,138" fill={BLUE} stroke={INK} strokeWidth="2.2" />

        <FireboyCharacter x={142} y={170} />
        <WatergirlCharacter x={218} y={170} />
        <SparkStar x={180} y={42} size={8} fill={AMBER} />
      </>
    );
  }

  // 2) Cooking, Drinks, Bento & Sweet Treats
  if (
    gameId.includes('roxie') ||
    gameId.includes('fast-food') ||
    gameId.includes('fruit-blender') ||
    gameId.includes('fruit-slice') ||
    gameId.includes('pretty-drinks') ||
    gameId.includes('bento-box') ||
    gameId.includes('sweet-macaron') ||
    gameId.includes('rolling-candy')
  ) {
    if (gameId.includes('fast-food')) {
      return (
        <>
          {renderBackdrop(gameId, 'kitchenTile', 601 + index)}
          {/* Tray */}
          <rect x="44" y="176" width="272" height="36" rx="10" fill={CORAL} stroke={INK} strokeWidth="3" />
          {/* Fries cup */}
          <g transform="translate(68, 78)">
            <rect x="6" y="-12" width="12" height="44" rx="4" fill="#f7c844" stroke={INK} strokeWidth="2.2" />
            <rect x="22" y="-18" width="12" height="50" rx="4" fill="#f7c844" stroke={INK} strokeWidth="2.2" />
            <rect x="38" y="-10" width="12" height="42" rx="4" fill="#f7c844" stroke={INK} strokeWidth="2.2" />
            <polygon points="0,24 56,24 48,96 8,96" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          </g>
          {/* Cheeseburger */}
          <g transform="translate(178, 128)">
            <path d="M-46 0 C-46 -32, 46 -32, 46 0 Z" fill="#e6a855" stroke={INK} strokeWidth="2.8" />
            <path d="M-48 8 Q-24 18 0 8 Q24 18 48 8" stroke={SAGE} strokeWidth="7" strokeLinecap="round" fill="none" />
            <rect x="-46" y="12" width="92" height="16" rx="7" fill="#6b3e26" stroke={INK} strokeWidth="2.6" />
            <polygon points="-24,10 24,10 0,24" fill="#f7c844" stroke={INK} strokeWidth="2" />
            <rect x="-44" y="28" width="88" height="18" rx="7" fill="#e6a855" stroke={INK} strokeWidth="2.8" />
          </g>
          {/* Soda cup */}
          <g transform="translate(248, 74)">
            <line x1="28" y1="-22" x2="22" y2="10" stroke={CORAL} strokeWidth="5" strokeLinecap="round" />
            <polygon points="4,10 44,10 38,100 10,100" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
            <rect x="0" y="4" width="48" height="10" rx="4" fill={CREAM} stroke={INK} strokeWidth="2.4" />
          </g>
        </>
      );
    }

    if (gameId.includes('bento')) {
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 602 + index)}
          <rect x="54" y="44" width="252" height="162" rx="18" fill="#a86e42" stroke={INK} strokeWidth="3.2" />
          <rect x="68" y="58" width="110" height="134" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.4" />
          <rect x="186" y="58" width="106" height="62" rx="10" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
          <rect x="186" y="130" width="106" height="62" rx="10" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
          {/* Panda Onigiri */}
          <circle cx="123" cy="126" r="34" fill="#fff" stroke={INK} strokeWidth="2.6" />
          <circle cx="96" cy="98" r="10" fill={INK} />
          <circle cx="150" cy="98" r="10" fill={INK} />
          <circle cx="111" cy="122" r="5" fill={INK} />
          <circle cx="135" cy="122" r="5" fill={INK} />
          <ellipse cx="123" cy="133" rx="6" ry="4" fill={CORAL} />
          {/* Tamago & tomatoes */}
          <rect x="200" y="72" width="38" height="32" rx="6" fill="#f7cf48" stroke={INK} strokeWidth="2.2" />
          <rect x="246" y="72" width="34" height="32" rx="6" fill={SAGE} stroke={INK} strokeWidth="2.2" />
          <circle cx="216" cy="160" r="14" fill={CORAL} stroke={INK} strokeWidth="2.2" />
          <circle cx="256" cy="160" r="14" fill={CORAL} stroke={INK} strokeWidth="2.2" />
        </>
      );
    }

    if (gameId.includes('blender')) {
      return (
        <>
          {renderBackdrop(gameId, 'kitchenTile', 603 + index)}
          {/* Blender base */}
          <polygon points="134,172 226,172 238,216 122,216" fill={CORAL} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <circle cx="180" cy="194" r="10" fill={CREAM} stroke={INK} strokeWidth="2.2" />
          {/* Glass jar filled with smoothie */}
          <polygon points="122,52 238,52 222,172 138,172" fill="#e6f5fc" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <polygon points="128,88 232,88 220,170 140,170" fill={CORAL_SOFT} stroke={INK} strokeWidth="2" />
          <rect x="116" y="40" width="128" height="14" rx="6" fill={SLATE} stroke={INK} strokeWidth="2.6" />
          {/* Floating fruits dropping in */}
          <circle cx="162" cy="126" r="14" fill={CORAL} stroke={INK} strokeWidth="2.2" />
          <circle cx="198" cy="138" r="14" fill={AMBER} stroke={INK} strokeWidth="2.2" />
          <circle cx="182" cy="108" r="11" fill={SAGE} stroke={INK} strokeWidth="2.2" />
          <SparkStar x={96} y={76} size={8} fill={AMBER} />
          <SparkStar x={268} y={84} size={8} fill={CORAL} />
        </>
      );
    }

    if (gameId.includes('fruit-slice')) {
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 604 + index)}
          {/* Watermelon half A & B split */}
          <g transform="translate(132, 108) rotate(-22)">
            <path d="M-46 0 A46 46 0 0 0 46 0 Z" fill={SAGE} stroke={INK} strokeWidth="3" />
            <path d="M-36 0 A36 36 0 0 0 36 0 Z" fill={CORAL} stroke={INK} strokeWidth="2.2" />
          </g>
          <g transform="translate(224, 144) rotate(154)">
            <path d="M-46 0 A46 46 0 0 0 46 0 Z" fill={SAGE} stroke={INK} strokeWidth="3" />
            <path d="M-36 0 A36 36 0 0 0 36 0 Z" fill={CORAL} stroke={INK} strokeWidth="2.2" />
          </g>
          {/* Katana slash streak */}
          <path d="M62 194 Q178 122 298 46" stroke={CREAM} strokeWidth="9" strokeLinecap="round" />
          <path d="M62 194 Q178 122 298 46" stroke={CORAL} strokeWidth="3.5" strokeLinecap="round" />
          <SparkStar x={180} y={122} size={12} fill={AMBER} />
        </>
      );
    }

    if (gameId.includes('macaron')) {
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 605 + index)}
          {[
            {y: 158, shell: SAGE_SOFT, cream: CREAM},
            {y: 118, shell: AMBER_SOFT, cream: CREAM},
            {y: 78, shell: ROSE, cream: CREAM},
          ].map((m, idx) => (
            <g key={idx} transform={`translate(180, ${m.y})`}>
              <rect x="-56" y="6" width="112" height="14" rx="7" fill={m.shell} stroke={INK} strokeWidth="2.5" />
              <rect x="-54" y="-3" width="108" height="10" rx="5" fill={m.cream} stroke={INK} strokeWidth="2" />
              <path d="M-56 -3 C-56 -24, 56 -24, 56 -3 Z" fill={m.shell} stroke={INK} strokeWidth="2.5" />
            </g>
          ))}
          <SparkStar x={92} y={72} size={8} fill={AMBER} />
          <SparkStar x={274} y={96} size={9} fill={CORAL} />
        </>
      );
    }

    if (gameId.includes('croissant')) {
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 606 + index)}
          <ellipse cx="180" cy="144" rx="118" ry="62" fill={CREAM} stroke={INK} strokeWidth="3" />
          {/* Golden crescent croissant */}
          <path
            d="M84 150 C96 92, 264 92, 276 150 C252 162, 232 146, 180 146 C128 146, 108 162, 84 150 Z"
            fill="#e8a74c"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M136 106 L146 146 M180 100 V146 M224 106 L214 146" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <SparkStar x={180} y={62} size={9} fill={AMBER} />
        </>
      );
    }

    if (gameId.includes('dubai-chocolate')) {
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 607 + index)}
          <g transform="translate(88, 62) rotate(-6)">
            <rect width="184" height="126" rx="12" fill="#5c3622" stroke={INK} strokeWidth="3" />
            {[0, 1, 2].map((c) =>
              [0, 1].map((r) => (
                <rect key={`${c}-${r}`} x={14 + c * 54} y={14 + r * 52} width="46" height="44" rx="6" fill="#78482f" stroke={INK} strokeWidth="2.2" />
              )),
            )}
            {/* Gooey pistachio knafeh center split */}
            <path d="M96 0 L122 126 L160 126 L138 0 Z" fill="#9bd667" stroke={INK} strokeWidth="2.6" />
          </g>
          <SparkStar x={286} y={76} size={9} fill={AMBER} />
        </>
      );
    }

    if (gameId.includes('rolling-candy')) {
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 608 + index)}
          <path d="M24 202 Q180 154 336 202" stroke={INK} strokeWidth="24" fill="none" strokeLinecap="round" />
          <path d="M24 202 Q180 154 336 202" stroke={AMBER_SOFT} strokeWidth="18" fill="none" strokeLinecap="round" />
          <g transform="translate(180, 114)">
            <circle r="54" fill={CORAL} stroke={INK} strokeWidth="3.2" />
            <path d="M0 0 m-36 0 a36 36 0 1 0 72 0 a22 22 0 1 0 -44 0 a10 10 0 1 0 20 0" stroke={CREAM} strokeWidth="8" fill="none" strokeLinecap="round" />
          </g>
          <SparkStar x={94} y={64} size={9} fill={AMBER} />
          <SparkStar x={274} y={64} size={9} fill={SAGE} />
        </>
      );
    }

    // Eggnog, Rainbow Pudding, Pretty Drinks
    return (
      <>
        {renderBackdrop(gameId, 'kitchenTile', 609 + index)}
        <line x1="212" y1="34" x2="190" y2="96" stroke={CORAL} strokeWidth="7" strokeLinecap="round" />
        <polygon points="122,94 238,94 222,202 138,202" fill={CREAM} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <rect x="132" y="108" width="96" height="22" rx="4" fill={ROSE} />
        <rect x="135" y="132" width="90" height="22" rx="4" fill={AMBER_SOFT} />
        <rect x="138" y="156" width="84" height="22" rx="4" fill={SAGE_SOFT} />
        <rect x="140" y="180" width="80" height="18" rx="4" fill={BLUE_SOFT} />
        <ellipse cx="180" cy="86" rx="48" ry="18" fill="#fff" stroke={INK} strokeWidth="2.8" />
        <circle cx="180" cy="64" r="12" fill={CORAL} stroke={INK} strokeWidth="2.4" />
        <SparkStar x={96} y={76} size={8} fill={AMBER} />
      </>
    );
  }

  // 3) Fashion, Dress-up, Diary & Lifestyle
  if (
    gameId.includes('vivienne') ||
    gameId.includes('maria') ||
    gameId.includes('mia') ||
    gameId.includes('maggie') ||
    gameId.includes('sofia') ||
    gameId.includes('fashion') ||
    gameId.includes('halloween-style-fit') ||
    gameId.includes('cathy') ||
    gameId.includes('sara-vet') ||
    gameId.includes('inspector-cat')
  ) {
    // Pet / Vet / Animal focus
    if (gameId.includes('sara-vet') || gameId.includes('inspector-cat')) {
      const petFill = gameId.includes('goldie')
        ? AMBER
        : gameId.includes('ducky')
          ? '#f7cf48'
          : gameId.includes('cockatiel')
            ? SAGE_SOFT
            : gameId.includes('cat')
              ? SLATE
              : '#e6b88a';
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 610 + index)}
          <circle cx="180" cy="128" r="76" fill={CREAM} stroke={INK} strokeWidth="3" />
          {/* Cute animal face */}
          <polygon points="128,88 138,44 166,76" fill={petFill} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="232,88 222,44 194,76" fill={petFill} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="180" cy="126" r="52" fill={petFill} stroke={INK} strokeWidth="3" />
          <circle cx="162" cy="120" r="5.5" fill={INK} />
          <circle cx="198" cy="120" r="5.5" fill={INK} />
          <ellipse cx="180" cy="134" rx="8" ry="5.5" fill={CORAL} stroke={INK} strokeWidth="2" />
          <path d="M168 144 Q180 152 192 144" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          {/* Vet heart or detective magnifying glass */}
          {gameId.includes('cat') ? (
            <g transform="translate(248, 168)">
              <circle r="24" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
              <line x1="16" y1="16" x2="36" y2="36" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            </g>
          ) : (
            <g transform="translate(256, 68)">
              <circle r="22" fill={CORAL} stroke={INK} strokeWidth="2.6" />
              <path d="M-8 0 H8 M0 -8 V8" stroke={CREAM} strokeWidth="4.5" strokeLinecap="round" />
            </g>
          )}
        </>
      );
    }

    if (gameId.includes('doll-house')) {
      return (
        <>
          {renderBackdrop(gameId, 'pastelPop', 611 + index)}
          <polygon points="62,92 180,26 298,92" fill={CORAL} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <rect x="76" y="92" width="208" height="128" fill={CREAM} stroke={INK} strokeWidth="3" />
          <line x1="76" y1="156" x2="284" y2="156" stroke={INK} strokeWidth="3" />
          <line x1="180" y1="92" x2="180" y2="220" stroke={INK} strokeWidth="3" />
          <rect x="96" y="122" width="60" height="24" rx="5" fill={ROSE} stroke={INK} strokeWidth="2" />
          <rect x="206" y="110" width="44" height="36" rx="4" fill={BLUE_SOFT} stroke={INK} strokeWidth="2" />
          <rect x="104" y="176" width="52" height="34" rx="5" fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
          <rect x="208" y="170" width="38" height="50" rx="4" fill={SAGE_SOFT} stroke={INK} strokeWidth="2" />
        </>
      );
    }

    if (gameId.includes('halloween')) {
      return (
        <>
          {renderBackdrop(gameId, 'nightStars', 612 + index)}
          {/* Witch hat + smiling pumpkin */}
          <g transform="translate(132, 136)">
            <ellipse cx="0" cy="24" rx="54" ry="38" fill="#eb7a2d" stroke={INK} strokeWidth="3" />
            <polygon points="-24,14 -14,2 -4,14" fill="#ffe175" stroke={INK} strokeWidth="2" />
            <polygon points="4,14 14,2 24,14" fill="#ffe175" stroke={INK} strokeWidth="2" />
            <path d="M-24 34 Q0 50 24 34" stroke="#ffe175" strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>
          <g transform="translate(232, 128) rotate(8)">
            <ellipse cx="0" cy="26" rx="56" ry="14" fill={VIOLET} stroke={INK} strokeWidth="2.8" />
            <polygon points="-32,24 0,-54 32,24" fill={VIOLET} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <rect x="-24" y="12" width="48" height="10" fill={AMBER} stroke={INK} strokeWidth="2" />
          </g>
        </>
      );
    }

    if (gameId.includes('bonsai')) {
      return (
        <>
          {renderBackdrop(gameId, 'zenSand', 613 + index)}
          <polygon points="116,174 244,174 228,214 132,214" fill={SLATE} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M180 174 C180 138, 146 132, 148 98 C150 76, 198 76, 206 106" stroke="#7d4f2b" strokeWidth="14" strokeLinecap="round" fill="none" />
          <circle cx="132" cy="86" r="34" fill={SAGE} stroke={INK} strokeWidth="2.8" />
          <circle cx="198" cy="68" r="38" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.8" />
          <circle cx="236" cy="108" r="28" fill={SAGE} stroke={INK} strokeWidth="2.8" />
        </>
      );
    }

    if (gameId.includes('zodiac')) {
      return (
        <>
          {renderBackdrop(gameId, 'nightStars', 614 + index)}
          <circle cx="180" cy="125" r="80" fill="none" stroke={AMBER_SOFT} strokeWidth="3" />
          <circle cx="180" cy="125" r="56" fill="#23314d" stroke={AMBER} strokeWidth="2.6" />
          <path d="M148 110 L176 94 L204 126 L168 152" stroke={AMBER_SOFT} strokeWidth="2.4" fill="none" />
          <SparkStar x={148} y={110} size={8} fill={AMBER} />
          <SparkStar x={176} y={94} size={7} fill={CREAM} />
          <SparkStar x={204} y={126} size={9} fill={AMBER} />
          <SparkStar x={168} y={152} size={7} fill={CREAM} />
        </>
      );
    }

    if (gameId.includes('detective')) {
      return (
        <>
          {renderBackdrop(gameId, 'blueprint', 615 + index)}
          <rect x="68" y="40" width="224" height="170" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          <line x1="94" y1="84" x2="210" y2="84" stroke="#c8c2b6" strokeWidth="4" strokeLinecap="round" />
          <line x1="94" y1="114" x2="180" y2="114" stroke="#c8c2b6" strokeWidth="4" strokeLinecap="round" />
          <circle cx="212" cy="124" r="44" fill={BLUE_SOFT} opacity="0.6" stroke={INK} strokeWidth="3" />
          <circle cx="212" cy="124" r="44" fill="none" stroke={INK} strokeWidth="4" />
          <line x1="244" y1="156" x2="282" y2="194" stroke="#7d4f2b" strokeWidth="11" strokeLinecap="round" />
          <SparkStar x={198} y={110} size={7} fill={CORAL} />
        </>
      );
    }

    // Couture / Dress-up / Diary / Gala / Alpine / Polo / Christmas / World Tour / Lady in Red
    const dressColor = gameId.includes('lady-in-red') || gameId.includes('christmas')
      ? CORAL
      : gameId.includes('goth') || gameId.includes('midnight')
        ? VIOLET
        : gameId.includes('alpine')
          ? BLUE
          : gameId.includes('polo')
            ? SAGE
            : palA.main;
    const accentColor = gameId.includes('paris') || gameId.includes('world-tour')
      ? AMBER
      : palB.soft;

    return (
      <>
        {renderBackdrop(gameId, 'pastelPop', 616 + index)}
        {/* Dress mannequin + handbag + perfume/ribbon */}
        <g transform="translate(172, 128)">
          {/* Hanger hook */}
          <path d="M0 -84 C0 -94, 14 -94, 12 -82 L0 -70" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M-38 -48 L0 -70 L38 -48" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* Gown silhouette */}
          <polygon points="-24,-48 24,-48 16,-14 -16,-14" fill={dressColor} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M-16 -14 L16 -14 L52 72 Q0 84 -52 72 Z" fill={dressColor} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <rect x="-18" y="-18" width="36" height="9" rx="4" fill={accentColor} stroke={INK} strokeWidth="2" />
        </g>
        {/* Fashion accessory props */}
        <g transform="translate(66, 134)">
          <path d="M12 0 A12 14 0 0 1 36 0" stroke={INK} strokeWidth="3" fill="none" />
          <rect x="0" y="0" width="48" height="40" rx="8" fill={accentColor} stroke={INK} strokeWidth="2.6" />
        </g>
        <g transform="translate(256, 128)">
          <rect x="10" y="-12" width="20" height="12" rx="3" fill={AMBER} stroke={INK} strokeWidth="2.2" />
          <rect x="0" y="0" width="40" height="44" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.6" />
          <circle cx="20" cy="22" r="9" fill={dressColor} opacity="0.6" />
        </g>
        <SparkStar x={86} y={62} size={8} fill={AMBER} />
        <SparkStar x={278} y={64} size={8} fill={dressColor} />
      </>
    );
  }

  // 4) Lexi Cozy Cafe / Desert Glow / Urban Story
  if (gameId.includes('lexi-')) {
    if (gameId.includes('cafe')) {
      return (
        <>
          {renderBackdrop(gameId, 'woodTable', 620 + index)}
          {/* Saucer & steaming latte cup */}
          <ellipse cx="180" cy="186" rx="94" ry="18" fill={CREAM} stroke={INK} strokeWidth="2.8" />
          <path d="M114 96 H246 C244 156, 218 182, 180 182 C142 182, 116 156, 114 96 Z" fill={CREAM} stroke={INK} strokeWidth="3" />
          <path d="M244 114 C274 114, 274 154, 236 154" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <ellipse cx="180" cy="96" rx="66" ry="14" fill="#a87042" stroke={INK} strokeWidth="2.6" />
          {/* Heart foam */}
          <path d="M180 102 C168 92, 168 86, 175 86 C178 86, 180 90, 180 90 C180 90, 182 86, 185 86 C192 86, 192 92, 180 102 Z" fill={CREAM} />
          <path d="M150 66 Q142 48 154 34 M180 62 Q172 44 184 30 M210 66 Q202 48 214 34" stroke={CREAM} strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </>
      );
    }
    if (gameId.includes('desert')) {
      return (
        <>
          {renderBackdrop(gameId, 'warmPaper', 621 + index)}
          <circle cx="180" cy="108" r="56" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
          <path d="M0 176 Q100 144 180 168 T360 162 V250 H0 Z" fill="#df9b62" stroke={INK} strokeWidth="2.6" />
          {/* Cactus */}
          <g transform="translate(116, 108)">
            <rect x="-10" y="0" width="20" height="72" rx="10" fill={SAGE} stroke={INK} strokeWidth="2.6" />
            <path d="M-10 38 H-26 V18" stroke={SAGE} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M10 28 H26 V12" stroke={SAGE} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
          <SparkStar x={262} y={62} size={8} fill={CORAL} />
        </>
      );
    }
    // Urban Story
    return (
      <>
        {renderBackdrop(gameId, 'nightStars', 622 + index)}
        <rect x="44" y="94" width="58" height="156" fill={SLATE} stroke={INK} strokeWidth="2.6" />
        <rect x="112" y="54" width="76" height="196" fill="#2d4059" stroke={INK} strokeWidth="2.6" />
        <rect x="198" y="84" width="64" height="166" fill={SLATE} stroke={INK} strokeWidth="2.6" />
        <rect x="272" y="114" width="48" height="136" fill="#3b516e" stroke={INK} strokeWidth="2.6" />
        {[0, 1, 2].map((r) =>
          [0, 1].map((c) => (
            <rect key={`${r}-${c}`} x={128 + c * 26} y={76 + r * 34} width="16" height="20" rx="2" fill={AMBER_SOFT} />
          )),
        )}
      </>
    );
  }

  // 5) Sports, Racing, Jumping, Runner, Cyber & Sheep Escape
  if (gameId.includes('ping-pong')) {
    return (
      <>
        {renderBackdrop(gameId, 'arcadeCourt', 623 + index)}
        <polygon points="48,176 112,78 248,78 312,176" fill={SAGE} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <line x1="78" y1="126" x2="282" y2="126" stroke={CREAM} strokeWidth="5" />
        <g transform="translate(122, 168) rotate(-24)">
          <rect x="-6" y="18" width="12" height="32" rx="4" fill="#9c6c42" stroke={INK} strokeWidth="2.4" />
          <circle r="28" fill={CORAL} stroke={INK} strokeWidth="2.8" />
        </g>
        <circle cx="226" cy="72" r="14" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
        <path d="M150 128 Q186 80 214 78" stroke={CREAM} strokeWidth="3" strokeDasharray="5 5" fill="none" />
      </>
    );
  }

  if (gameId.includes('basketball') || gameId.includes('dunk')) {
    return (
      <>
        {renderBackdrop(gameId, 'skyHorizon', 624 + index)}
        <rect x="116" y="40" width="128" height="84" rx="10" fill={CREAM} stroke={INK} strokeWidth="3" />
        <rect x="148" y="64" width="64" height="44" rx="4" fill="none" stroke={CORAL} strokeWidth="3.5" />
        <ellipse cx="180" cy="118" rx="34" ry="8" fill="none" stroke={CORAL} strokeWidth="5" />
        <polygon points="150,120 210,120 198,162 162,162" fill="none" stroke={CREAM} strokeWidth="2.8" />
        {/* Basketball */}
        <g transform="translate(180, 178)">
          <circle r="28" fill="#eb7a2d" stroke={INK} strokeWidth="3" />
          <path d="M-28 0 H28 M0 -28 V28" stroke={INK} strokeWidth="2.2" />
        </g>
      </>
    );
  }

  if (gameId.includes('car-') || gameId.includes('police-escape') || gameId.includes('moto-flip')) {
    const isMoto = gameId.includes('moto');
    const isPolice = gameId.includes('police');
    return (
      <>
        {renderBackdrop(gameId, isPolice ? 'darkNeon' : 'arcadeCourt', 625 + index)}
        <path d="M0 184 Q180 156 360 184 V250 H0 Z" fill={SLATE} stroke={INK} strokeWidth="2.6" />
        <line x1="20" y1="210" x2="340" y2="210" stroke={AMBER_SOFT} strokeWidth="4" strokeDasharray="18 14" />
        {isMoto ? (
          <g transform="translate(180, 122) rotate(-22)">
            <circle cx="-40" cy="24" r="22" fill={SLATE} stroke={INK} strokeWidth="3" />
            <circle cx="40" cy="24" r="22" fill={SLATE} stroke={INK} strokeWidth="3" />
            <path d="M-40 24 L-8 -8 L32 -4 L40 24" stroke={CORAL} strokeWidth="8" strokeLinecap="round" fill="none" />
            <circle cx="-4" cy="-26" r="14" fill={AMBER} stroke={INK} strokeWidth="2.6" />
          </g>
        ) : (
          <g transform="translate(180, 148)">
            <path d="M-78 16 L-64 -14 L-26 -34 L28 -34 L62 -14 L78 16 Z" fill={isPolice ? CREAM : CORAL} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            {isPolice && <rect x="-12" y="-44" width="24" height="10" rx="3" fill={BLUE} stroke={INK} strokeWidth="2" />}
            <circle cx="-44" cy="20" r="18" fill={INK} />
            <circle cx="-44" cy="20" r="8" fill={CREAM} />
            <circle cx="44" cy="20" r="18" fill={INK} />
            <circle cx="44" cy="20" r="8" fill={CREAM} />
          </g>
        )}
        <SparkStar x={84} y={64} size={8} fill={AMBER} />
      </>
    );
  }

  if (gameId.includes('piano')) {
    return (
      <>
        {renderBackdrop(gameId, 'darkNeon', 626 + index)}
        <rect x="78" y="28" width="204" height="194" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
        {[129, 180, 231].map((x) => (
          <line key={x} x1={x} y1="28" x2={x} y2="222" stroke="#cfc8b8" strokeWidth="2" />
        ))}
        <rect x="82" y="34" width="43" height="58" rx="6" fill={INK} />
        <rect x="184" y="76" width="43" height="58" rx="6" fill={INK} />
        <rect x="133" y="138" width="43" height="58" rx="6" fill={BLUE} stroke={INK} strokeWidth="2.2" />
        <rect x="235" y="156" width="43" height="58" rx="6" fill={INK} />
        <SparkStar x={52} y={76} size={9} fill={AMBER} />
      </>
    );
  }

  if (gameId.includes('neon-jump') || gameId.includes('neon-rush')) {
    return (
      <>
        {renderBackdrop(gameId, 'darkNeon', 627 + index)}
        <rect x="34" y="176" width="292" height="16" rx="8" fill={TEAL} stroke={INK} strokeWidth="2.6" />
        <rect x="156" y="128" width="48" height="48" rx="8" fill={ROSE} stroke={INK} strokeWidth="2.6" />
        <circle cx="110" cy="86" r="22" fill="#63e0ff" stroke={INK} strokeWidth="2.8" />
        <path d="M110 112 Q144 64 218 96" stroke="#63e0ff" strokeWidth="3.5" strokeDasharray="6 5" fill="none" />
        <SparkStar x={264} y={64} size={9} fill={AMBER} />
      </>
    );
  }

  if (gameId.includes('sheep-escape')) {
    return (
      <>
        {renderBackdrop(gameId, 'skyHorizon', 628 + index)}
        <rect x="0" y="170" width="360" height="80" fill={SAGE_SOFT} />
        {/* Wooden fence */}
        <rect x="148" y="136" width="14" height="52" rx="3" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.2" />
        <rect x="220" y="136" width="14" height="52" rx="3" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.2" />
        <rect x="132" y="148" width="118" height="12" rx="3" fill={KRAFT} stroke={INK} strokeWidth="2.2" />
        {/* Fluffy jumping sheep */}
        <g transform="translate(178, 98) rotate(-10)">
          <circle cx="-18" cy="4" r="20" fill="#fff" stroke={INK} strokeWidth="2.6" />
          <circle cx="10" cy="-4" r="22" fill="#fff" stroke={INK} strokeWidth="2.6" />
          <circle cx="-2" cy="14" r="20" fill="#fff" stroke={INK} strokeWidth="2.6" />
          <circle cx="32" cy="-2" r="14" fill={INK} />
          <circle cx="36" cy="-5" r="3" fill="#fff" />
        </g>
      </>
    );
  }

  if (gameId.includes('chrono-x')) {
    return (
      <>
        {renderBackdrop(gameId, 'darkNeon', 629 + index)}
        <circle cx="180" cy="122" r="64" fill={VIOLET} stroke={INK} strokeWidth="3" />
        <rect x="132" y="102" width="96" height="26" rx="10" fill="#63e0ff" stroke={INK} strokeWidth="2.8" />
        <line x1="92" y1="190" x2="268" y2="54" stroke={CORAL} strokeWidth="8" strokeLinecap="round" />
        <SparkStar x={274} y={54} size={11} fill={AMBER} />
      </>
    );
  }

  if (gameId.includes('crazy-long-runner')) {
    return (
      <>
        {renderBackdrop(gameId, 'arcadeCourt', 630 + index)}
        <polygon points="86,250 156,56 204,56 274,250" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.6" />
        <circle cx="180" cy="68" r="18" fill={AMBER} stroke={INK} strokeWidth="2.8" />
        <rect x="166" y="88" width="28" height="84" rx="12" fill={BLUE} stroke={INK} strokeWidth="2.8" />
        <line x1="170" y1="172" x2="152" y2="218" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <line x1="190" y1="172" x2="212" y2="218" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      </>
    );
  }

  // 6) Specific Puzzles, Cards, Flags, Gears, Water Sort, Snakes, Towers
  if (gameId.includes('jewels-kingdom')) {
    return (
      <>
        {renderBackdrop(gameId, 'pastelPop', 631 + index)}
        {/* Crown + faceted ruby, emerald, sapphire */}
        <polygon points="146,72 156,42 180,58 204,42 214,72" fill={AMBER} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <polygon points="104,116 132,96 160,116 132,162" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <polygon points="180,98 214,126 180,174 146,126" fill={BLUE} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <polygon points="228,116 256,96 284,116 256,162" fill={SAGE} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <SparkStar x={86} y={76} size={8} fill={AMBER} />
        <SparkStar x={274} y={76} size={8} fill={CORAL} />
      </>
    );
  }

  if (gameId.includes('happy-farm')) {
    return (
      <>
        {renderBackdrop(gameId, 'kitchenTile', 632 + index)}
        <rect x="68" y="42" width="224" height="166" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
        {/* Strawberry, Carrot, Corn, Apple match grid */}
        <circle cx="122" cy="94" r="24" fill={CORAL} stroke={INK} strokeWidth="2.5" />
        <ellipse cx="122" cy="68" rx="12" ry="6" fill={SAGE} stroke={INK} strokeWidth="2" />
        <polygon points="180,72 198,120 162,120" fill="#eb7a2d" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="238" cy="94" r="22" fill="#f7cf48" stroke={INK} strokeWidth="2.5" />
        <circle cx="122" cy="160" r="22" fill={SAGE} stroke={INK} strokeWidth="2.5" />
        <circle cx="180" cy="160" r="24" fill={CORAL} stroke={INK} strokeWidth="2.5" />
        <circle cx="238" cy="160" r="22" fill={AMBER} stroke={INK} strokeWidth="2.5" />
      </>
    );
  }

  if (gameId.includes('castle-story') || gameId.includes('queen-rescue')) {
    return (
      <>
        {renderBackdrop(gameId, 'skyHorizon', 633 + index)}
        <rect x="92" y="102" width="176" height="114" fill={CREAM} stroke={INK} strokeWidth="3" />
        <rect x="74" y="76" width="46" height="140" fill="#dfd8ca" stroke={INK} strokeWidth="3" />
        <rect x="240" y="76" width="46" height="140" fill="#dfd8ca" stroke={INK} strokeWidth="3" />
        <polygon points="68,76 97,36 126,76" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <polygon points="234,76 263,36 292,76" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M154 216 V164 A26 26 0 0 1 206 164 V216 Z" fill="#8b5a34" stroke={INK} strokeWidth="2.8" />
        <polygon points="158,64 166,42 180,54 194,42 202,64" fill={AMBER} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      </>
    );
  }

  if (gameId.includes('gear-up')) {
    return (
      <>
        {renderBackdrop(gameId, 'blueprint', 634 + index)}
        {[
          {cx: 134, cy: 134, r: 46, fill: AMBER},
          {cx: 222, cy: 102, r: 34, fill: CORAL},
          {cx: 226, cy: 176, r: 28, fill: BLUE},
        ].map((g, i) => (
          <g key={i} transform={`translate(${g.cx}, ${g.cy})`}>
            {[0, 45, 90, 135].map((a) => (
              <rect
                key={a}
                x={-10}
                y={-(g.r + 10)}
                width="20"
                height={(g.r + 10) * 2}
                rx="4"
                transform={`rotate(${a})`}
                fill={g.fill}
                stroke={INK}
                strokeWidth="2.2"
              />
            ))}
            <circle r={g.r} fill={g.fill} stroke={INK} strokeWidth="2.8" />
            <circle r={g.r * 0.36} fill={CREAM} stroke={INK} strokeWidth="2.4" />
          </g>
        ))}
      </>
    );
  }

  if (gameId.includes('world-flags')) {
    return (
      <>
        {renderBackdrop(gameId, 'skyHorizon', 635 + index)}
        <circle cx="180" cy="128" r="64" fill={BLUE_SOFT} stroke={INK} strokeWidth="3" />
        <path d="M148 94 Q176 112 162 146 Q142 152 134 128 Z" fill={SAGE} stroke={INK} strokeWidth="2.2" />
        <path d="M196 98 Q224 114 214 152 Q194 148 192 122 Z" fill={SAGE} stroke={INK} strokeWidth="2.2" />
        {/* Flag badges */}
        <rect x="64" y="64" width="46" height="30" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.2" />
        <polygon points="87,72 91,84 80,76 94,76 83,84" fill={AMBER_SOFT} />
        <rect x="250" y="64" width="46" height="30" rx="4" fill={CREAM} stroke={INK} strokeWidth="2.2" />
        <circle cx="273" cy="79" r="8" fill={CORAL} />
        <rect x="254" y="158" width="46" height="30" rx="4" fill={BLUE} stroke={INK} strokeWidth="2.2" />
        <rect x="269" y="158" width="16" height="30" fill={CREAM} />
      </>
    );
  }

  if (gameId.includes('solitaire')) {
    return (
      <>
        {renderBackdrop(gameId, 'zenSand', 636 + index)}
        <g transform="translate(116, 60) rotate(-12)">
          <rect width="84" height="122" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.8" />
          <text x="16" y="28" fill={CORAL} fontWeight="700" fontSize="20">A</text>
          <path d="M42 78 C24 62, 24 46, 35 46 C40 46, 42 52, 42 52 C42 52, 44 46, 49 46 C60 46, 60 62, 42 78 Z" fill={CORAL} />
        </g>
        <g transform="translate(174, 56) rotate(10)">
          <rect width="84" height="122" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.8" />
          <text x="16" y="28" fill={INK} fontWeight="700" fontSize="20">K</text>
          <circle cx="42" cy="64" r="16" fill={INK} />
        </g>
      </>
    );
  }

  if (gameId.includes('jigsaw')) {
    return (
      <>
        {renderBackdrop(gameId, 'pastelPop', 637 + index)}
        <g transform="translate(96, 48)">
          <rect x="0" y="0" width="80" height="76" rx="8" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.8" />
          <rect x="88" y="0" width="80" height="76" rx="8" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
          <rect x="0" y="84" width="80" height="76" rx="8" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.8" />
          <rect x="96" y="92" width="76" height="72" rx="8" transform="rotate(8 134 128)" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
          <circle cx="84" cy="38" r="12" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.4" />
          <circle cx="40" cy="80" r="12" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
        </g>
      </>
    );
  }

  if (gameId.includes('ball-sort') || gameId.includes('water-sort')) {
    const tubes = [
      [CORAL, BLUE, AMBER],
      [SAGE, CORAL, BLUE],
      [AMBER, SAGE, CORAL],
      [],
    ];
    return (
      <>
        {renderBackdrop(gameId, 'warmPaper', 638 + index)}
        {tubes.map((cols, tIdx) => {
          const x = 66 + tIdx * 62;
          return (
            <g key={tIdx}>
              <rect x={x} y="62" width="42" height="142" rx="20" fill={CREAM} stroke={INK} strokeWidth="2.8" />
              {cols.map((c, bIdx) =>
                gameId.includes('water') ? (
                  <rect key={bIdx} x={x + 4} y={160 - bIdx * 34} width="34" height="32" rx="6" fill={c} stroke={INK} strokeWidth="1.8" />
                ) : (
                  <circle key={bIdx} cx={x + 21} cy={176 - bIdx * 34} r="14" fill={c} stroke={INK} strokeWidth="2.2" />
                ),
              )}
            </g>
          );
        })}
      </>
    );
  }

  if (gameId.includes('word-connect') || gameId.includes('word-search')) {
    const letters = ['C', 'H', 'Ơ', 'I'];
    return (
      <>
        {renderBackdrop(gameId, 'notebook', 639 + index)}
        <circle cx="180" cy="128" r="78" fill={CREAM} stroke={INK} strokeWidth="3" />
        <path d="M180 76 L232 128 L180 180 L128 128" stroke={CORAL} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {[
          [180, 76],
          [232, 128],
          [180, 180],
          [128, 128],
        ].map(([lx, ly], i) => (
          <g key={i} transform={`translate(${lx}, ${ly})`}>
            <circle r="22" fill={i === 0 ? CORAL : AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <text y="7" textAnchor="middle" fill={i === 0 ? CREAM : INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="18">
              {letters[i]}
            </text>
          </g>
        ))}
      </>
    );
  }

  if (gameId.includes('bubble-shoot') || gameId.includes('bubble-challenge')) {
    return (
      <>
        {renderBackdrop(gameId, 'pastelPop', 640 + index)}
        {[0, 1, 2, 3, 4].map((c) =>
          [0, 1].map((r) => (
            <circle
              key={`${r}-${c}`}
              cx={96 + c * 42 + (r % 2) * 20}
              cy={58 + r * 36}
              r="18"
              fill={P[(c + r) % 4].main}
              stroke={INK}
              strokeWidth="2.4"
            />
          )),
        )}
        <line x1="180" y1="202" x2="152" y2="118" stroke={INK} strokeWidth="3" strokeDasharray="5 5" />
        <circle cx="180" cy="202" r="20" fill={CORAL} stroke={INK} strokeWidth="2.8" />
        <SparkStar x={144} y={108} size={9} fill={AMBER} />
      </>
    );
  }

  if (gameId.includes('triple-cups')) {
    return (
      <>
        {renderBackdrop(gameId, 'woodTable', 641 + index)}
        <polygon points="56,176 70,104 118,104 132,176" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <polygon points="142,144 156,72 204,72 218,144" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <circle cx="180" cy="180" r="16" fill={AMBER} stroke={INK} strokeWidth="2.6" />
        <polygon points="228,176 242,104 290,104 304,176" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
        <SparkStar x={180} y={48} size={8} fill={AMBER} />
      </>
    );
  }

  if (gameId.includes('snake')) {
    return (
      <>
        {renderBackdrop(gameId, gameId.includes('color') ? 'darkNeon' : 'arcadeCourt', 642 + index)}
        <path
          d="M62 184 C62 114, 134 114, 134 148 C134 182, 206 182, 206 116 C206 64, 276 64, 276 112"
          stroke={INK}
          strokeWidth="30"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M62 184 C62 114, 134 114, 134 148 C134 182, 206 182, 206 116 C206 64, 276 64, 276 112"
          stroke={palA.main}
          strokeWidth="22"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="276" cy="112" r="16" fill={palA.main} stroke={INK} strokeWidth="2.8" />
        <circle cx="282" cy="107" r="3" fill={CREAM} />
        <circle cx="282" cy="117" r="3" fill={CREAM} />
        <circle cx="284" cy="176" r="14" fill={AMBER} stroke={INK} strokeWidth="2.4" />
      </>
    );
  }

  if (gameId.includes('build-up') || gameId.includes('cut-tower') || gameId.includes('jump-stack') || gameId.includes('build-balance')) {
    return (
      <>
        {renderBackdrop(gameId, 'skyHorizon', 643 + index)}
        <rect x="116" y="176" width="128" height="32" rx="7" fill={BLUE} stroke={INK} strokeWidth="2.6" />
        <rect x="122" y="140" width="116" height="32" rx="7" fill={SAGE} stroke={INK} strokeWidth="2.6" />
        <rect x="128" y="104" width="104" height="32" rx="7" fill={AMBER} stroke={INK} strokeWidth="2.6" />
        <rect x="148" y="54" width="96" height="32" rx="7" transform="rotate(-6 196 70)" fill={CORAL} stroke={INK} strokeWidth="2.6" />
        <SparkStar x={88} y={78} size={8} fill={AMBER} />
      </>
    );
  }

  if (gameId.includes('paint-swipe') || gameId.includes('color-war')) {
    return (
      <>
        {renderBackdrop(gameId, 'checkerDesk', 644 + index)}
        <rect x="72" y="46" width="216" height="158" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
        <path d="M98 164 H196 V108 H134 V72 H256" stroke={palA.main} strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <rect x="234" y="54" width="32" height="36" rx="6" fill={palB.main} stroke={INK} strokeWidth="2.6" />
        <SparkStar x={250} y={168} size={9} fill={AMBER} />
      </>
    );
  }

  if (gameId.includes('draw-logic')) {
    return (
      <>
        {renderBackdrop(gameId, 'notebook', 645 + index)}
        <path d="M64 166 Q180 86 296 166" stroke={INK} strokeWidth="7" strokeLinecap="round" fill="none" />
        <circle cx="116" cy="116" r="22" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
        <g transform="translate(232, 68) rotate(32)">
          <rect width="14" height="58" rx="3" fill={AMBER} stroke={INK} strokeWidth="2.4" />
          <polygon points="0,58 14,58 7,72" fill={CREAM} stroke={INK} strokeWidth="2.2" />
        </g>
      </>
    );
  }

  if (gameId.includes('pin-spin') || gameId.includes('pull-the-ring')) {
    return (
      <>
        {renderBackdrop(gameId, 'woodTable', 646 + index)}
        <circle cx="152" cy="126" r="46" fill="none" stroke={AMBER} strokeWidth="14" />
        <circle cx="152" cy="126" r="46" fill="none" stroke={INK} strokeWidth="2.6" />
        <circle cx="212" cy="126" r="46" fill="none" stroke={CORAL} strokeWidth="14" />
        <circle cx="212" cy="126" r="46" fill="none" stroke={INK} strokeWidth="2.6" />
        <circle cx="180" cy="126" r="10" fill={CREAM} stroke={INK} strokeWidth="2.4" />
      </>
    );
  }

  if (gameId.includes('hexa') || gameId.includes('poly-puzzle') || gameId.includes('perfect-match')) {
    return (
      <>
        {renderBackdrop(gameId, 'pastelPop', 647 + index)}
        {[
          {x: 180, y: 124, f: palA.main},
          {x: 132, y: 96, f: palB.soft},
          {x: 228, y: 96, f: palC.soft},
          {x: 132, y: 154, f: CREAM},
          {x: 228, y: 154, f: palB.main},
        ].map((h, i) => (
          <polygon
            key={i}
            transform={`translate(${h.x}, ${h.y})`}
            points="0,-28 24,-14 24,14 0,28 -24,14 -24,-14"
            fill={h.f}
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        ))}
      </>
    );
  }

  // Remaining Y8 puzzle / ball / block / connect / bounce titles: rich bespoke scene by category & hash
  const mode = seed % 4;
  if (mode === 0) {
    // Dot / Ball Connect board
    return (
      <>
        {renderBackdrop(gameId, 'blueprint', 648 + index)}
        <rect x="66" y="40" width="228" height="170" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
        <path d="M106 82 H182 V166 H254" stroke={palA.main} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M106 166 V124 H254 V82" stroke={palB.main} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="106" cy="82" r="14" fill={palA.main} stroke={INK} strokeWidth="2.4" />
        <circle cx="254" cy="166" r="14" fill={palA.main} stroke={INK} strokeWidth="2.4" />
        <circle cx="106" cy="166" r="14" fill={palB.main} stroke={INK} strokeWidth="2.4" />
        <circle cx="254" cy="82" r="14" fill={palB.main} stroke={INK} strokeWidth="2.4" />
      </>
    );
  }

  if (mode === 1) {
    // Sliding Block Sort / Color Block Away
    return (
      <>
        {renderBackdrop(gameId, 'arcadeCourt', 649 + index)}
        <rect x="74" y="42" width="212" height="166" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
        <rect x="94" y="64" width="98" height="36" rx="8" fill={palA.main} stroke={INK} strokeWidth="2.6" />
        <rect x="206" y="64" width="58" height="92" rx="8" fill={palB.main} stroke={INK} strokeWidth="2.6" />
        <rect x="94" y="114" width="58" height="74" rx="8" fill={palC.main} stroke={INK} strokeWidth="2.6" />
        <rect x="166" y="166" width="98" height="24" rx="7" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
        <TapHand x={156} y={96} rotate={-10} />
      </>
    );
  }

  if (mode === 2) {
    // Arcade ring / jump / ball rush / rise
    return (
      <>
        {renderBackdrop(gameId, 'radialStudio', 650 + index)}
        <circle cx="180" cy="126" r="74" fill="none" stroke={palA.main} strokeWidth="14" strokeDasharray="130 45" />
        <circle cx="180" cy="126" r="74" fill="none" stroke={INK} strokeWidth="2.5" strokeDasharray="130 45" />
        <circle cx="180" cy="126" r="24" fill={palB.main} stroke={INK} strokeWidth="2.8" />
        <SparkStar x={108} y={64} size={9} fill={AMBER} />
        <SparkStar x={256} y={182} size={8} fill={palC.main} />
      </>
    );
  }

  // Tile / Piece Match board
  return (
    <>
      {renderBackdrop(gameId, 'warmPaper', 651 + index)}
      <g transform="translate(86, 44)">
        <rect x="0" y="0" width="84" height="74" rx="12" fill={palA.soft} stroke={INK} strokeWidth="2.6" />
        <rect x="104" y="0" width="84" height="74" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.6" />
        <rect x="0" y="88" width="84" height="74" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.6" />
        <rect x="104" y="88" width="84" height="74" rx="12" fill={palA.soft} stroke={INK} strokeWidth="2.6" />
        <circle cx="42" cy="37" r="18" fill={palA.main} stroke={INK} strokeWidth="2.2" />
        <polygon points="146,19 164,55 128,55" fill={palB.main} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="42,107 60,143 24,143" fill={palB.main} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="146" cy="125" r="18" fill={palA.main} stroke={INK} strokeWidth="2.2" />
      </g>
    </>
  );
}
