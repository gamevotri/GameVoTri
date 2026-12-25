import type {FC} from 'react';
import type {BlindBoxItem} from '../data/blindBoxItems';

interface BlindBoxFigurineProps {
  item: BlindBoxItem;
  size?: number;
  silhouette?: boolean;
  className?: string;
}

const INK = '#1a1917';

export const BlindBoxFigurine: FC<BlindBoxFigurineProps> = ({
  item,
  size = 96,
  silhouette = false,
  className = '',
}) => {
  const fill = silhouette ? '#c9c4ba' : item.color;
  const accent = silhouette ? '#b3ada1' : item.accent;
  const stroke = silhouette ? '#a8a296' : INK;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      aria-label={silhouette ? 'Chưa sở hữu' : item.name}
    >
      {/* Subtle aura for higher rarities */}
      {!silhouette && (item.rarity === 'legendary' || item.rarity === 'secret') && (
        <circle
          cx="50"
          cy="52"
          r="40"
          fill={item.rarity === 'secret' ? '#ff9f87' : '#ffe082'}
          opacity="0.28"
        />
      )}
      {!silhouette && item.rarity === 'epic' && (
        <circle cx="50" cy="52" r="36" fill="#c9b5f2" opacity="0.28" />
      )}

      {/* Ground pedestal shadow */}
      <ellipse cx="50" cy="84" rx="28" ry="6" fill={silhouette ? '#dcd7cc' : 'rgba(26,25,23,0.14)'} />

      {/* Back wings accessory */}
      {!silhouette && item.accessory === 'wings' && (
        <g>
          <path
            d="M26 54 C6 42, 6 66, 28 66 Z"
            fill="#faf8f3"
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M74 54 C94 42, 94 66, 72 66 Z"
            fill="#faf8f3"
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Halo accessory */}
      {!silhouette && item.accessory === 'halo' && (
        <ellipse
          cx="50"
          cy="18"
          rx="18"
          ry="5"
          stroke={item.rarity === 'secret' ? '#ffda66' : '#e0aa2b'}
          strokeWidth="3.5"
          fill="none"
        />
      )}

      {/* Body silhouettes */}
      {item.body === 'cat' && (
        <g>
          <polygon points="26,38 30,14 46,28" fill={fill} stroke={stroke} strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="74,38 70,14 54,28" fill={fill} stroke={stroke} strokeWidth="2.8" strokeLinejoin="round" />
          <ellipse cx="50" cy="54" rx="27" ry="26" fill={fill} stroke={stroke} strokeWidth="2.8" />
        </g>
      )}

      {item.body === 'bear' && (
        <g>
          <circle cx="29" cy="30" r="10" fill={fill} stroke={stroke} strokeWidth="2.8" />
          <circle cx="71" cy="30" r="10" fill={fill} stroke={stroke} strokeWidth="2.8" />
          <ellipse cx="50" cy="54" rx="27" ry="26" fill={fill} stroke={stroke} strokeWidth="2.8" />
        </g>
      )}

      {item.body === 'bunny' && (
        <g>
          <ellipse cx="36" cy="24" rx="8" ry="18" transform="rotate(-10 36 24)" fill={fill} stroke={stroke} strokeWidth="2.8" />
          <ellipse cx="64" cy="24" rx="8" ry="18" transform="rotate(10 64 24)" fill={fill} stroke={stroke} strokeWidth="2.8" />
          <ellipse cx="50" cy="56" rx="26" ry="24" fill={fill} stroke={stroke} strokeWidth="2.8" />
        </g>
      )}

      {item.body === 'round' && (
        <circle cx="50" cy="53" r="27" fill={fill} stroke={stroke} strokeWidth="2.8" />
      )}

      {item.body === 'bun' && (
        <path
          d="M22 60 C22 36, 36 26, 50 26 C64 26, 78 36, 78 60 C78 75, 68 80, 50 80 C32 80, 22 75, 22 60 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.8"
        />
      )}

      {item.body === 'cup' && (
        <g>
          <rect x="44" y="14" width="12" height="16" rx="3" fill={accent} stroke={stroke} strokeWidth="2.2" transform="rotate(12 50 22)" />
          <polygon points="28,32 72,32 66,80 34,80" fill={fill} stroke={stroke} strokeWidth="2.8" strokeLinejoin="round" />
          <rect x="24" y="28" width="52" height="9" rx="4.5" fill={accent} stroke={stroke} strokeWidth="2.6" />
        </g>
      )}

      {item.body === 'ghost' && (
        <path
          d="M26 50 C26 30, 38 22, 50 22 C62 22, 74 30, 74 50 V78 Q66 72 58 78 Q50 72 42 78 Q34 72 26 78 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      )}

      {item.body === 'mushroom' && (
        <g>
          <rect x="36" y="48" width="28" height="32" rx="10" fill={silhouette ? fill : '#f5ede0'} stroke={stroke} strokeWidth="2.8" />
          <path d="M18 52 C18 28, 34 18, 50 18 C66 18, 82 28, 82 52 Z" fill={fill} stroke={stroke} strokeWidth="2.8" strokeLinejoin="round" />
          {!silhouette && (
            <>
              <circle cx="38" cy="34" r="4.5" fill={accent} opacity="0.85" />
              <circle cx="62" cy="38" r="3.5" fill={accent} opacity="0.85" />
              <circle cx="50" cy="27" r="3" fill={accent} opacity="0.85" />
            </>
          )}
        </g>
      )}

      {item.body === 'bot' && (
        <g>
          <rect x="26" y="28" width="48" height="48" rx="12" fill={fill} stroke={stroke} strokeWidth="2.8" />
          {!silhouette && <rect x="34" y="38" width="32" height="24" rx="6" fill={accent} opacity="0.22" />}
        </g>
      )}

      {item.body === 'dragon' && (
        <g>
          <polygon points="32,32 24,14 44,24" fill={accent} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="68,32 76,14 56,24" fill={accent} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
          <ellipse cx="50" cy="54" rx="26" ry="26" fill={fill} stroke={stroke} strokeWidth="2.8" />
        </g>
      )}

      {/* Top/Head Accessories */}
      {!silhouette && item.accessory === 'crown' && (
        <polygon
          points="36,28 38,14 46,22 50,12 54,22 62,14 64,28"
          fill="#f7cf48"
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {!silhouette && item.accessory === 'leaf' && (
        <g>
          <path d="M50 28 Q50 18 54 14" stroke="#2d6a54" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="59" cy="17" rx="8" ry="4.5" transform="rotate(-22 59 17)" fill="#63b37a" stroke={stroke} strokeWidth="2" />
        </g>
      )}
      {!silhouette && item.accessory === 'hat' && (
        <g>
          <ellipse cx="50" cy="30" rx="24" ry="5.5" fill={accent} stroke={stroke} strokeWidth="2.2" />
          <path d="M36 30 L42 12 L58 12 L64 30 Z" fill={accent} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        </g>
      )}
      {!silhouette && item.accessory === 'antenna' && (
        <g>
          <line x1="50" y1="28" x2="50" y2="14" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="50" cy="12" r="4.5" fill={accent} stroke={stroke} strokeWidth="2" />
        </g>
      )}
      {!silhouette && item.accessory === 'bow' && (
        <g transform="translate(64, 30) rotate(18)">
          <polygon points="0,0 -10,-6 -10,6" fill={accent} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="0,0 10,-6 10,6" fill={accent} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="0" cy="0" r="3" fill="#fff" stroke={stroke} strokeWidth="1.6" />
        </g>
      )}
      {!silhouette && item.accessory === 'star' && (
        <polygon
          points="78,20 80.5,25.5 86.5,26 82,30 83.2,36 78,32.8 72.8,36 74,30 69.5,26 75.5,25.5"
          fill="#ffd94a"
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}
      {!silhouette && item.accessory === 'heart' && (
        <path
          d="M78 24 C78 19, 71 19, 71 24 C71 29, 78 33, 78 33 C78 33, 85 29, 85 24 C85 19, 78 19, 78 24 Z"
          fill="#eb5e5e"
          stroke={stroke}
          strokeWidth="1.6"
        />
      )}
      {!silhouette && item.accessory === 'flame' && (
        <path
          d="M76 34 C72 28, 76 22, 78 18 C82 22, 86 28, 82 34 Z"
          fill="#ff8f3f"
          stroke={stroke}
          strokeWidth="1.6"
        />
      )}

      {/* Expressions */}
      {silhouette ? (
        <text
          x="50"
          y="60"
          textAnchor="middle"
          fill="#7d776c"
          fontFamily="JetBrains Mono, monospace"
          fontWeight="700"
          fontSize="24"
        >
          ?
        </text>
      ) : (
        <g>
          {item.mood === 'sleepy' && (
            <>
              <path d="M36 56 Q40 60 44 56" stroke={INK} strokeWidth="2.4" strokeLinecap="round" fill="none" />
              <path d="M56 56 Q60 60 64 56" stroke={INK} strokeWidth="2.4" strokeLinecap="round" fill="none" />
            </>
          )}
          {(item.mood === 'happy' || item.mood === 'blush' || item.mood === 'cool') && (
            <>
              <circle cx="40" cy="56" r="3.2" fill={INK} />
              <circle cx="60" cy="56" r="3.2" fill={INK} />
            </>
          )}
          {item.mood === 'derp' && (
            <>
              <circle cx="40" cy="55" r="3.6" fill="#fff" stroke={INK} strokeWidth="2" />
              <circle cx="41" cy="55" r="1.4" fill={INK} />
              <circle cx="60" cy="57" r="3.6" fill="#fff" stroke={INK} strokeWidth="2" />
              <circle cx="59" cy="57" r="1.4" fill={INK} />
            </>
          )}
          {item.accessory === 'glasses' && (
            <g stroke={INK} strokeWidth="2.2" fill="none">
              <circle cx="40" cy="56" r="7" />
              <circle cx="60" cy="56" r="7" />
              <line x1="47" y1="56" x2="53" y2="56" />
            </g>
          )}
          {(item.mood === 'blush' || item.mood === 'happy') && (
            <>
              <ellipse cx="32" cy="63" rx="4.5" ry="2.6" fill="#f08989" opacity="0.65" />
              <ellipse cx="68" cy="63" rx="4.5" ry="2.6" fill="#f08989" opacity="0.65" />
            </>
          )}
          <path
            d={
              item.mood === 'derp'
                ? 'M45 64 Q50 69 55 64'
                : item.mood === 'cool'
                  ? 'M45 65 L55 63'
                  : 'M44 63 Q50 68 56 63'
            }
            stroke={INK}
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}
    </svg>
  );
};
