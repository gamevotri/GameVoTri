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
} from './bgSystem';

export function renderVn99ScenePart2(num: number): ReactNode {
  switch (num) {
    case 51: // Vịt Đua Tốc Độ
      return (
        <>
          <polygon points="90,250 150,42 210,42 270,250" fill={SLATE} stroke={INK} strokeWidth="2.8" />
          <line x1="180" y1="54" x2="180" y2="236" stroke={CREAM} strokeWidth="4" strokeDasharray="16 14" />
          <g transform="translate(136, 174)">
            <ellipse cx="0" cy="0" rx="22" ry="18" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
            <polygon points="-6,-18 6,-18 0,-28" fill={CORAL} stroke={INK} strokeWidth="2" />
          </g>
          <rect x="196" y="96" width="38" height="44" rx="8" fill={CORAL} stroke={INK} strokeWidth="2.6" />
        </>
      );

    case 52: // Ghế Xoay Vượt Chướng Ngại
      return (
        <>
          <line x1="40" y1="188" x2="320" y2="188" stroke={INK} strokeWidth="3" />
          <ellipse cx="242" cy="188" rx="26" ry="8" fill={SLATE} />
          <g transform="translate(134, 134)">
            <rect x="-24" y="-36" width="14" height="44" rx="5" fill={BLUE} stroke={INK} strokeWidth="2.4" />
            <rect x="-20" y="6" width="44" height="14" rx="5" fill={BLUE} stroke={INK} strokeWidth="2.4" />
            <line x1="2" y1="20" x2="2" y2="42" stroke={INK} strokeWidth="4" />
            <circle cx="-12" cy="44" r="6" fill={INK} />
            <circle cx="16" cy="44" r="6" fill={INK} />
          </g>
        </>
      );

    case 53: // Pong – Đấu Bóng Bàn
      return (
        <>
          <rect x="52" y="42" width="256" height="166" rx="14" fill={SLATE} stroke={INK} strokeWidth="3" />
          <line x1="180" y1="48" x2="180" y2="202" stroke={CREAM} strokeWidth="2.4" strokeDasharray="7 7" opacity="0.5" />
          <rect x="74" y="84" width="12" height="58" rx="6" fill={BLUE_SOFT} />
          <rect x="274" y="108" width="12" height="58" rx="6" fill={CORAL_SOFT} />
          <circle cx="152" cy="112" r="10" fill={AMBER_SOFT} stroke={CREAM} strokeWidth="2" />
        </>
      );

    case 54: // Đại Chiến Gián Bay
      return (
        <>
          <g transform="translate(138, 128) rotate(-25)">
            <ellipse cx="0" cy="0" rx="22" ry="12" fill="#7c2d12" stroke={INK} strokeWidth="2.6" />
            <path d="M-24 -8 Q-36 -18 -40 -10 M-24 8 Q-36 18 -40 10" stroke={INK} strokeWidth="2" fill="none" />
          </g>
          <g transform="translate(236, 114) rotate(22)">
            <ellipse cx="0" cy="0" rx="26" ry="38" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            <path d="M-12 6 C-12 -14, 12 -14, 12 6" fill="none" stroke={BLUE} strokeWidth="6" strokeLinecap="round" />
          </g>
        </>
      );

    case 55: // Rắn Săn Trà Sữa
      return (
        <>
          <path d="M74 156 Q104 102 152 128 T222 112" fill="none" stroke={SAGE} strokeWidth="24" strokeLinecap="round" />
          <circle cx="222" cy="112" r="18" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.6" />
          <circle cx="228" cy="107" r="3" fill={INK} />
          <g transform="translate(274, 124)">
            <polygon points="-16,-24 16,-24 12,26 -12,26" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <circle cx="-4" cy="16" r="3.5" fill={INK} />
            <circle cx="5" cy="18" r="3.5" fill={INK} />
          </g>
        </>
      );

    case 56: // Ếch Qua Đường Phố
      return (
        <>
          <rect x="34" y="64" width="292" height="122" rx="12" fill={SLATE} stroke={INK} strokeWidth="2.8" />
          <line x1="42" y1="125" x2="318" y2="125" stroke={AMBER_SOFT} strokeWidth="3" strokeDasharray="14 12" />
          <rect x="74" y="76" width="66" height="34" rx="8" fill={CORAL} stroke={INK} strokeWidth="2.4" />
          <rect x="218" y="140" width="66" height="34" rx="8" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
          <g transform="translate(180, 128)">
            <circle cx="0" cy="0" r="20" fill="#4ade80" stroke={INK} strokeWidth="2.8" />
            <circle cx="-10" cy="-14" r="7" fill="#ffffff" stroke={INK} strokeWidth="2" />
            <circle cx="10" cy="-14" r="7" fill="#ffffff" stroke={INK} strokeWidth="2" />
            <circle cx="-10" cy="-14" r="2.6" fill={INK} />
            <circle cx="10" cy="-14" r="2.6" fill={INK} />
          </g>
        </>
      );

    case 57: // Khủng Long Mất Wifi
      return (
        <>
          <line x1="44" y1="186" x2="316" y2="186" stroke={INK} strokeWidth="3" />
          <path d="M98 186 V126 H128 V104 H160 V132 H142 V186 H126 V164 H112 V186 Z" fill={SLATE} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M236 186 V126 M220 144 V162 H236 M252 138 V156 H236" stroke={SAGE} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <text x="272" y="72" textAnchor="middle" fill={CORAL} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="13">NO WIFI</text>
        </>
      );

    case 58: // Vắt Sữa Siêu Tốc
      return (
        <>
          <ellipse cx="180" cy="86" rx="54" ry="30" fill="#fbcfe8" stroke={INK} strokeWidth="2.8" />
          <polygon points="146,126 214,126 202,196 158,196" fill={SLATE} stroke={INK} strokeWidth="2.8" />
          <ellipse cx="180" cy="126" rx="34" ry="8" fill="#ffffff" stroke={INK} strokeWidth="2.4" />
          <line x1="162" y1="108" x2="164" y2="128" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
          <line x1="198" y1="108" x2="196" y2="128" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
        </>
      );

    case 59: // Chụp Ảnh Đúng Khoảnh Khắc
      return (
        <>
          {[116, 180, 244].map((cx, i) => (
            <g key={i} transform={`translate(${cx}, 126)`}>
              <circle cx="0" cy="0" r="24" fill={[AMBER_SOFT, BLUE_SOFT, CORAL_SOFT][i]} stroke={INK} strokeWidth="2.6" />
              <circle cx="-7" cy="-4" r="3" fill={INK} />
              <circle cx="7" cy="-4" r="3" fill={INK} />
              <path d="M-9 7 Q0 15 9 7" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </g>
          ))}
          <rect x="64" y="64" width="232" height="122" rx="14" fill="none" stroke={CORAL} strokeWidth="3" strokeDasharray="16 14" />
          <SparkStar x={274} y={66} size={11} fill={AMBER} />
        </>
      );

    case 60: // Né Mưa Sài Gòn
      return (
        <>
          {[96, 152, 212, 266].map((rx, i) => (
            <path key={i} d={`M${rx} ${48 + (i % 2) * 26} C${rx - 10} ${68 + (i % 2) * 26}, ${rx + 10} ${68 + (i % 2) * 26}, ${rx} ${48 + (i % 2) * 26} Z`} fill={BLUE} stroke={INK} strokeWidth="2" />
          ))}
          <g transform="translate(180, 168)">
            <rect x="-46" y="-16" width="92" height="32" rx="10" fill={CORAL} stroke={INK} strokeWidth="2.8" />
            <rect x="-28" y="-32" width="56" height="20" rx="8" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
            <circle cx="-26" cy="18" r="10" fill={INK} />
            <circle cx="26" cy="18" r="10" fill={INK} />
          </g>
        </>
      );

    case 61: // Hứng Lì Xì Đón Tết
      return (
        <>
          <g transform="translate(124, 80) rotate(-14)">
            <rect x="-20" y="-28" width="40" height="56" rx="6" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <circle cx="0" cy="0" r="9" fill={AMBER_SOFT} />
          </g>
          <g transform="translate(234, 72) rotate(12)">
            <rect x="-20" y="-28" width="40" height="56" rx="6" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <circle cx="0" cy="0" r="9" fill={AMBER_SOFT} />
          </g>
          <polygon points="122,162 238,162 222,202 138,202" fill={KRAFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        </>
      );

    case 62: // Phản Xạ Đèn Giao Thông
      return (
        <>
          <rect x="142" y="32" width="76" height="186" rx="18" fill={SLATE} stroke={INK} strokeWidth="3" />
          <circle cx="180" cy="70" r="20" fill="#7f1d1d" stroke={INK} strokeWidth="2.4" />
          <circle cx="180" cy="125" r="20" fill="#78350f" stroke={INK} strokeWidth="2.4" />
          <circle cx="180" cy="180" r="20" fill="#22c55e" stroke={CREAM} strokeWidth="3" />
          <SparkStar x={248} y={178} size={10} fill="#22c55e" />
        </>
      );

    case 63: // Lạng Lách Qua Hẻm
      return (
        <>
          <line x1="40" y1="186" x2="320" y2="186" stroke={INK} strokeWidth="3" />
          <rect x="218" y="156" width="38" height="30" rx="6" fill={CORAL} stroke={INK} strokeWidth="2.4" />
          <g transform="translate(124, 152)">
            <rect x="-32" y="-12" width="60" height="20" rx="8" fill={AMBER} stroke={INK} strokeWidth="2.6" />
            <circle cx="-20" cy="18" r="12" fill={SLATE} stroke={INK} strokeWidth="2.4" />
            <circle cx="20" cy="18" r="12" fill={SLATE} stroke={INK} strokeWidth="2.4" />
          </g>
        </>
      );

    case 64: // Mèo Trộm Cá Tẩu Thoát
      return (
        <>
          <g transform="translate(148, 134)">
            <ellipse cx="0" cy="6" rx="34" ry="24" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            <circle cx="26" cy="-12" r="18" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            <polygon points="14,-24 18,-40 28,-28" fill={AMBER} stroke={INK} strokeWidth="2.2" />
            <ellipse cx="44" cy="-6" rx="14" ry="7" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.2" />
          </g>
          <line x1="252" y1="190" x2="268" y2="86" stroke={KRAFT_DARK} strokeWidth="6" strokeLinecap="round" />
          <polygon points="234,190 272,190 264,166 242,166" fill={KRAFT} stroke={INK} strokeWidth="2.4" />
        </>
      );

    case 65: // Chó Vàng Vượt Rào
      return (
        <>
          <line x1="40" y1="186" x2="320" y2="186" stroke={SAGE} strokeWidth="4" />
          <rect x="218" y="138" width="14" height="48" rx="4" fill={KRAFT} stroke={INK} strokeWidth="2.4" />
          <rect x="250" y="138" width="14" height="48" rx="4" fill={KRAFT} stroke={INK} strokeWidth="2.4" />
          <rect x="206" y="152" width="70" height="10" rx="3" fill={KRAFT_DARK} stroke={INK} strokeWidth="2" />
          <g transform="translate(132, 118) rotate(-14)">
            <ellipse cx="0" cy="0" rx="30" ry="18" fill={AMBER} stroke={INK} strokeWidth="2.8" />
            <circle cx="24" cy="-10" r="14" fill={AMBER} stroke={INK} strokeWidth="2.6" />
          </g>
        </>
      );

    case 66: // Đạp Xe Kịp Giờ Học
      return (
        <>
          <ellipse cx="236" cy="184" rx="46" ry="12" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.2" />
          <g transform="translate(128, 134)">
            <circle cx="-30" cy="30" r="20" fill="none" stroke={INK} strokeWidth="4" />
            <circle cx="30" cy="30" r="20" fill="none" stroke={INK} strokeWidth="4" />
            <polygon points="-30,30 0,6 22,6 -2,30" fill="none" stroke={BLUE} strokeWidth="4" strokeLinejoin="round" />
            <line x1="22" y1="6" x2="30" y2="30" stroke={BLUE} strokeWidth="4" />
          </g>
        </>
      );

    case 67: // Săn Ruồi Quán Bún
      return (
        <>
          <path d="M98 134 A82 62 0 0 0 262 134 Z" fill={CREAM} stroke={INK} strokeWidth="3" />
          <ellipse cx="180" cy="134" rx="82" ry="18" fill="#fef3c7" stroke={INK} strokeWidth="2.8" />
          <circle cx="156" cy="134" r="9" fill={CORAL} />
          <circle cx="204" cy="134" r="9" fill={SAGE} />
          {[118, 240].map((fx, i) => (
            <g key={i} transform={`translate(${fx}, ${78 + i * 14})`}>
              <circle cx="0" cy="0" r="8" fill={INK} />
              <ellipse cx="-8" cy="-8" rx="8" ry="4" fill="#ffffff" stroke={INK} strokeWidth="1.6" />
              <ellipse cx="8" cy="-8" rx="8" ry="4" fill="#ffffff" stroke={INK} strokeWidth="1.6" />
            </g>
          ))}
        </>
      );

    case 68: // Chọn Số Lớn Hơn
      return (
        <>
          <rect x="64" y="64" width="96" height="122" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
          <text x="112" y="138" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="34">42</text>
          <rect x="200" y="64" width="96" height="122" rx="16" fill={SAGE_SOFT} stroke={INK} strokeWidth="3" />
          <text x="248" y="138" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="34">89</text>
          <SparkStar x={282} y={54} size={9} fill={SAGE} />
        </>
      );

    case 69: // Khỉ Vượt Cầu Tre
      return (
        <>
          <rect x="64" y="138" width="54" height="112" rx="8" fill={SLATE} stroke={INK} strokeWidth="2.8" />
          <rect x="242" y="138" width="54" height="112" rx="8" fill={SLATE} stroke={INK} strokeWidth="2.8" />
          <line x1="112" y1="138" x2="256" y2="138" stroke="#65a30d" strokeWidth="9" strokeLinecap="round" />
          <circle cx="152" cy="108" r="20" fill="#a16207" stroke={INK} strokeWidth="2.8" />
          <circle cx="158" cy="106" r="10" fill="#fde68a" />
        </>
      );

    case 70: // Lắc Chai Bay Xa
      return (
        <>
          <g transform="translate(178, 128) rotate(36)">
            <rect x="-18" y="-44" width="36" height="84" rx="12" fill={CORAL} stroke={INK} strokeWidth="2.8" />
            <rect x="-8" y="-60" width="16" height="18" rx="4" fill={CREAM} stroke={INK} strokeWidth="2.2" />
            <path d="M-12 40 L0 72 L12 40 Z" fill="#e0f2fe" stroke={BLUE} strokeWidth="2" />
          </g>
          <SparkStar x={246} y={76} size={9} fill={AMBER} />
        </>
      );

    case 71: // Thả Dưa Hấu – Suika
      return (
        <>
          <rect x="86" y="42" width="188" height="170" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          <circle cx="180" cy="158" r="42" fill={SAGE} stroke={INK} strokeWidth="2.8" />
          <circle cx="180" cy="158" r="32" fill="#f43f5e" />
          <circle cx="130" cy="96" r="22" fill={AMBER} stroke={INK} strokeWidth="2.6" />
          <circle cx="222" cy="96" r="16" fill={CORAL} stroke={INK} strokeWidth="2.4" />
        </>
      );

    case 72: // Lật Bánh Tráng Nghệ Thuật
      return (
        <>
          <rect x="236" y="154" width="76" height="14" rx="6" fill={SLATE} stroke={INK} strokeWidth="2.4" />
          <path d="M108 154 H242 L228 178 H122 Z" fill={SLATE} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
          <ellipse cx="176" cy="96" rx="58" ry="18" transform="rotate(-14 176 96)" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
          <path d="M132 76 Q176 48 222 76" fill="none" stroke={CORAL} strokeWidth="3" strokeDasharray="6 5" />
        </>
      );

    case 73: // Ném Dép Tổ Ong
      return (
        <>
          <g transform="translate(120, 128) rotate(-28)">
            <ellipse cx="0" cy="0" rx="28" ry="48" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
            <circle cx="-10" cy="-16" r="4" fill={INK} />
            <circle cx="10" cy="-16" r="4" fill={INK} />
          </g>
          <circle cx="256" cy="116" r="26" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          <text x="256" y="122" textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="14">6:00</text>
        </>
      );

    case 74: // Hứng Đồ Rơi Từ Ban Công
      return (
        <>
          <rect x="116" y="64" width="38" height="38" rx="8" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
          <rect x="218" y="88" width="36" height="22" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.4" />
          <polygon points="122,162 238,162 222,202 138,202" fill={KRAFT} stroke={INK} strokeWidth="3" />
        </>
      );

    case 75: // Bắn Cung Trúng Táo
      return (
        <>
          <circle cx="236" cy="126" r="34" fill={CORAL} stroke={INK} strokeWidth="3" />
          <path d="M236 92 L242 74" stroke={SAGE} strokeWidth="4" strokeLinecap="round" />
          <line x1="82" y1="126" x2="216" y2="126" stroke={INK} strokeWidth="4" />
          <polygon points="222,126 206,118 206,134" fill={SLATE} />
          <path d="M96 68 Q128 126 96 184" fill="none" stroke={KRAFT_DARK} strokeWidth="6" strokeLinecap="round" />
        </>
      );

    case 76: // Bơm Bóng Thử Thách
      return (
        <>
          <circle cx="180" cy="112" r="62" fill={ROSE} stroke={INK} strokeWidth="3" />
          <ellipse cx="154" cy="86" rx="12" ry="20" transform="rotate(-24 154 86)" fill="#ffffff" opacity="0.45" />
          <rect x="160" y="182" width="40" height="32" rx="6" fill={SLATE} stroke={INK} strokeWidth="2.6" />
          <SparkStar x={256} y={76} size={10} fill={AMBER} />
        </>
      );

    case 77: // Brick Breaker – Phá Gạch
      return (
        <>
          {[0, 1, 2, 3].map((c) => (
            <rect key={c} x={68 + c * 58} y="48" width="50" height="22" rx="5" fill={[CORAL, AMBER, BLUE, SAGE][c]} stroke={INK} strokeWidth="2.2" />
          ))}
          {[0, 1, 2].map((c) => (
            <rect key={c} x={98 + c * 58} y="78" width="50" height="22" rx="5" fill={[VIOLET_SOFT, BLUE_SOFT, AMBER_SOFT][c]} stroke={INK} strokeWidth="2.2" />
          ))}
          <circle cx="196" cy="142" r="11" fill={CREAM} stroke={INK} strokeWidth="2.6" />
          <rect x="132" y="188" width="96" height="16" rx="8" fill={SLATE} stroke={INK} strokeWidth="2.6" />
        </>
      );

    case 78: // Búng Bi Đầu Hẻm
      return (
        <>
          <circle cx="180" cy="128" r="78" fill="none" stroke={CREAM} strokeWidth="4" strokeDasharray="10 8" />
          <circle cx="118" cy="144" r="18" fill={BLUE} stroke={INK} strokeWidth="2.6" />
          <circle cx="198" cy="112" r="16" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          <circle cx="222" cy="148" r="16" fill={SAGE} stroke={INK} strokeWidth="2.6" />
          <line x1="136" y1="136" x2="176" y2="120" stroke={AMBER} strokeWidth="3" strokeDasharray="5 5" />
        </>
      );

    case 79: // Bubble Shooter – Bắn Bóng
      return (
        <>
          {[116, 158, 200, 242].map((cx, i) => (
            <circle key={i} cx={cx} cy="62" r="20" fill={[CORAL, CORAL, BLUE, SAGE][i]} stroke={INK} strokeWidth="2.4" />
          ))}
          {[137, 179, 221].map((cx, i) => (
            <circle key={i} cx={cx} cy="98" r="20" fill={[VIOLET_SOFT, CORAL, AMBER][i]} stroke={INK} strokeWidth="2.4" />
          ))}
          <circle cx="180" cy="196" r="20" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          <line x1="180" y1="170" x2="180" y2="124" stroke={INK} strokeWidth="2.5" strokeDasharray="5 5" />
        </>
      );

    case 80: // Hứng Bánh Mì Nóng
      return (
        <>
          <ellipse cx="144" cy="84" rx="34" ry="16" transform="rotate(-14 144 84)" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
          <path d="M226 70 Q238 92 222 108" stroke={CORAL} strokeWidth="10" strokeLinecap="round" fill="none" />
          <polygon points="116,158 244,158 228,198 132,198" fill={KRAFT} stroke={INK} strokeWidth="3" />
        </>
      );

    case 81: // Tháp Đĩa Cơm Tấm
      return (
        <>
          {[184, 154, 124, 94].map((y, i) => (
            <g key={y} transform={`translate(${180 + (i - 1.5) * 6}, ${y})`}>
              <ellipse cx="0" cy="0" rx="54" ry="12" fill={CREAM} stroke={INK} strokeWidth="2.6" />
              <ellipse cx="0" cy="-4" rx="22" ry="6" fill={AMBER_SOFT} />
            </g>
          ))}
        </>
      );

    case 82: // Xây Tháp Trân Châu
      return (
        <>
          {[
            {y: 178, w: 156, c: KRAFT_DARK},
            {y: 146, w: 132, c: AMBER},
            {y: 114, w: 108, c: KRAFT},
            {y: 82, w: 88, c: CORAL_SOFT},
          ].map((b, i) => (
            <rect key={i} x={180 - b.w / 2} y={b.y} width={b.w} height="28" rx="7" fill={b.c} stroke={INK} strokeWidth="2.6" />
          ))}
        </>
      );

    case 83: // Vớt Cá Ao Quê
      return (
        <>
          <circle cx="152" cy="136" r="40" fill="none" stroke={INK} strokeWidth="4" />
          <ellipse cx="152" cy="136" rx="34" ry="34" fill="#ffffff" opacity="0.35" />
          <line x1="184" y1="164" x2="256" y2="216" stroke={KRAFT_DARK} strokeWidth="7" strokeLinecap="round" />
          <g transform="translate(150, 134)">
            <ellipse cx="0" cy="0" rx="22" ry="12" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <polygon points="-20,0 -32,-10 -32,10" fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
          </g>
        </>
      );

    case 84: // Hứng Dừa Miền Tây
      return (
        <>
          <circle cx="146" cy="88" r="24" fill={SAGE} stroke={INK} strokeWidth="2.8" />
          <circle cx="222" cy="96" r="18" fill={AMBER} stroke={INK} strokeWidth="2.6" />
          <polygon points="116,162 244,162 228,200 132,200" fill={KRAFT} stroke={INK} strokeWidth="3" />
        </>
      );

    case 85: // Bơm Lốp Kịp Giờ
      return (
        <>
          <circle cx="206" cy="134" r="56" fill="none" stroke={SLATE} strokeWidth="18" />
          <circle cx="206" cy="134" r="40" fill="none" stroke={CREAM} strokeWidth="3" />
          <rect x="86" y="84" width="22" height="106" rx="6" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          <line x1="70" y1="68" x2="124" y2="68" stroke={INK} strokeWidth="7" strokeLinecap="round" />
          <line x1="97" y1="68" x2="97" y2="84" stroke={SLATE} strokeWidth="6" />
        </>
      );

    case 86: // Bánh Chưng Phiêu Lưu
      return (
        <>
          <rect x="136" y="72" width="88" height="88" rx="14" fill={SAGE} stroke={INK} strokeWidth="3" />
          <line x1="136" y1="116" x2="224" y2="116" stroke={KRAFT} strokeWidth="6" />
          <line x1="180" y1="72" x2="180" y2="160" stroke={KRAFT} strokeWidth="6" />
          <path d="M126 206 L142 174 L158 206 M202 206 L218 174 L234 206" fill={CORAL} stroke={INK} strokeWidth="2" />
        </>
      );

    case 87: // Thoát Kiếp Deadline
      return (
        <>
          <g transform="translate(118, 86) rotate(-14)">
            <rect x="-42" y="-18" width="84" height="36" rx="7" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <text x="0" y="6" textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="13">TRẢ VỀ</text>
          </g>
          <rect x="128" y="158" width="104" height="34" rx="8" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
        </>
      );

    case 88: // Trưa Nay Ăn Gì?
      return (
        <>
          <circle cx="180" cy="126" r="76" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[CORAL, AMBER_SOFT, SAGE_SOFT, BLUE_SOFT].map((c, i) => {
            const a1 = (i * 90 * Math.PI) / 180;
            const a2 = ((i + 1) * 90 * Math.PI) / 180;
            return <path key={i} d={`M180 126 L${180 + Math.cos(a1) * 72} ${126 + Math.sin(a1) * 72} A72 72 0 0 1 ${180 + Math.cos(a2) * 72} ${126 + Math.sin(a2) * 72} Z`} fill={c} stroke={INK} strokeWidth="2.2" />;
          })}
          <circle cx="180" cy="126" r="14" fill={CREAM} stroke={INK} strokeWidth="2.6" />
          <polygon points="180,58 170,32 190,32" fill={CORAL} stroke={INK} strokeWidth="2.2" />
        </>
      );

    case 89: // Deadline Đuổi Tận Cùng
      return (
        <>
          <circle cx="118" cy="122" r="56" fill={CORAL} stroke={INK} strokeWidth="3" />
          <text x="118" y="128" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="14">DEADLINE</text>
          <circle cx="256" cy="146" r="24" fill={VIOLET_SOFT} stroke={INK} strokeWidth="2.8" />
          <path d="M214 148 H228 M204 160 H224" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </>
      );

    case 90: // Caro: Đấu Trí Cùng AI
      return (
        <>
          <rect x="88" y="34" width="184" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          <line x1="150" y1="52" x2="150" y2="198" stroke={INK} strokeWidth="3" />
          <line x1="210" y1="52" x2="210" y2="198" stroke={INK} strokeWidth="3" />
          <line x1="106" y1="96" x2="254" y2="96" stroke={INK} strokeWidth="3" />
          <line x1="106" y1="154" x2="254" y2="154" stroke={INK} strokeWidth="3" />
          <path d="M114 60 L138 84 M138 60 L114 84" stroke={CORAL} strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="180" cy="125" r="14" fill="none" stroke={BLUE} strokeWidth="4.5" />
          <path d="M222 164 L246 188 M246 164 L222 188" stroke={CORAL} strokeWidth="4.5" strokeLinecap="round" />
        </>
      );

    case 91: // Thang Máy Giờ Cao Điểm
      return (
        <>
          <rect x="86" y="36" width="188" height="178" rx="12" fill={SLATE} stroke={INK} strokeWidth="3" />
          <rect x="104" y="54" width="152" height="146" rx="8" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
          {[132, 164, 196, 228].map((px, i) => (
            <circle key={i} cx={px} cy={136 + (i % 2) * 14} r="18" fill={[AMBER_SOFT, CORAL_SOFT, SAGE_SOFT, CREAM][i]} stroke={INK} strokeWidth="2.4" />
          ))}
          <text x="180" y="76" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="14">08:59</text>
        </>
      );

    case 92: // Mìn Ẩn Văn Phòng
      return (
        <>
          <rect x="84" y="34" width="192" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect key={`${r}-${c}`} x={102 + c * 54} y={50 + r * 52} width="46" height="44" rx="8" fill={r === 1 && c === 1 ? '#fee2e2' : '#e5e0d5'} stroke={INK} strokeWidth="2.2" />
            )),
          )}
          <rect x="163" y="110" width="32" height="22" rx="4" fill={CORAL} stroke={INK} strokeWidth="2" />
          <path d="M163 110 L179 122 L195 110" fill="none" stroke={CREAM} strokeWidth="2" />
        </>
      );

    case 93: // Đập Tan Deadline
      return (
        <>
          {[116, 244].map((x) => (
            <ellipse key={x} cx={x} cy="166" rx="46" ry="18" fill={SLATE} stroke={INK} strokeWidth="2.6" />
          ))}
          <rect x="84" y="114" width="64" height="50" rx="10" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          <text x="116" y="144" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="12">HỌP!</text>
          <rect x="212" y="114" width="64" height="50" rx="10" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
          <text x="244" y="144" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="12">OT</text>
          <g transform="translate(178, 72) rotate(-25)">
            <rect x="-8" y="8" width="12" height="54" rx="4" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.4" />
            <rect x="-24" y="-12" width="46" height="22" rx="5" fill={BLUE} stroke={INK} strokeWidth="2.6" />
          </g>
        </>
      );

    case 94: // Cú Ném Chuẩn Xác
      return (
        <>
          <polygon points="154,128 242,128 228,204 168,204" fill={SLATE} stroke={INK} strokeWidth="3" />
          <circle cx="116" cy="76" r="20" fill={CREAM} stroke={INK} strokeWidth="2.6" />
          <path d="M138 72 Q178 52 196 118" fill="none" stroke={TEAL} strokeWidth="3" strokeDasharray="6 5" />
          <SparkStar x={252} y={78} size={9} fill={TEAL} />
        </>
      );

    case 95: // Thử Thách Gõ Phím
      return (
        <>
          <rect x="54" y="64" width="252" height="122" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[0, 1, 2, 3, 4].map((c) => (
            <rect key={c} x={72 + c * 44} y="88" width="38" height="34" rx="7" fill={c === 2 ? BLUE_SOFT : '#ece7dc'} stroke={INK} strokeWidth="2.2" />
          ))}
          <rect x="106" y="136" width="148" height="32" rx="8" fill={SLATE} stroke={INK} strokeWidth="2.4" />
          <text x="180" y="157" textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="13">90 WPM</text>
        </>
      );

    case 96: // Tiệm Trà Sữa Nhỏ
      return (
        <>
          <g transform="translate(132, 134)">
            <polygon points="-28,-42 28,-42 20,46 -20,46" fill="#d97706" stroke={INK} strokeWidth="2.8" />
            <ellipse cx="0" cy="-42" rx="28" ry="8" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <circle cx="-8" cy="26" r="5" fill={INK} />
            <circle cx="8" cy="28" r="5" fill={INK} />
          </g>
          <g transform="translate(232, 134)">
            <polygon points="-28,-42 28,-42 20,46 -20,46" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.8" />
            <ellipse cx="0" cy="-42" rx="28" ry="8" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <circle cx="0" cy="26" r="5" fill={INK} />
          </g>
        </>
      );

    case 97: // Săn Deal 0 Đồng
      return (
        <>
          <rect x="64" y="64" width="232" height="122" rx="18" fill={CORAL} stroke={INK} strokeWidth="3" />
          <text x="180" y="116" textAnchor="middle" fill={AMBER_SOFT} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="28">DEAL 0Đ</text>
          <rect x="108" y="136" width="144" height="32" rx="9" fill={CREAM} stroke={INK} strokeWidth="2.4" />
          <text x="180" y="157" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="13">CHỐT ĐƠN!</text>
        </>
      );

    case 98: // Vẫy Xe Kịp Giờ
      return (
        <>
          <line x1="40" y1="186" x2="320" y2="186" stroke={INK} strokeWidth="3" />
          <g transform="translate(180, 128)">
            <rect x="-78" y="-38" width="156" height="72" rx="14" fill={BLUE} stroke={INK} strokeWidth="3" />
            <rect x="-64" y="-24" width="40" height="26" rx="5" fill="#e0f2fe" stroke={INK} strokeWidth="2" />
            <rect x="-14" y="-24" width="40" height="26" rx="5" fill="#e0f2fe" stroke={INK} strokeWidth="2" />
            <rect x="36" y="-24" width="28" height="26" rx="5" fill="#e0f2fe" stroke={INK} strokeWidth="2" />
            <circle cx="-46" cy="40" r="14" fill={SLATE} stroke={INK} strokeWidth="2.6" />
            <circle cx="46" cy="40" r="14" fill={SLATE} stroke={INK} strokeWidth="2.6" />
          </g>
        </>
      );

    case 99: // Con Dấu Quyền Lực
      return (
        <>
          <rect x="74" y="64" width="212" height="142" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
          <rect x="112" y="114" width="136" height="58" rx="10" fill="#fee2e2" stroke={CORAL} strokeWidth="3" strokeDasharray="6 4" />
          <text x="180" y="150" textAnchor="middle" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="22">DUYỆT!</text>
          <g transform="translate(226, 72) rotate(-14)">
            <rect x="-18" y="-28" width="36" height="28" rx="12" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.4" />
            <rect x="-30" y="0" width="60" height="18" rx="5" fill={CORAL} stroke={INK} strokeWidth="2.4" />
          </g>
        </>
      );

    default:
      return <SparkStar x={180} y={125} size={24} fill={AMBER} />;
  }
}
