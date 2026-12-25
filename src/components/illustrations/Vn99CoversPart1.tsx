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

export function renderVn99ScenePart1(num: number): ReactNode {
  switch (num) {
    case 1: // Oẳn Tù Tì Bịp
      return (
        <>
          <g transform="translate(106, 126) rotate(-10)">
            <rect x="-32" y="-32" width="64" height="64" rx="16" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            <circle cx="0" cy="-2" r="16" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <line x1="-10" y1="8" x2="10" y2="8" stroke={INK} strokeWidth="2.4" />
          </g>
          <text x="180" y="132" textAnchor="middle" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="20">VS</text>
          <g transform="translate(254, 122) rotate(10)">
            <rect x="-32" y="-32" width="64" height="64" rx="16" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
            <circle cx="-10" cy="10" r="8" fill={CREAM} stroke={INK} strokeWidth="2.2" />
            <circle cx="10" cy="10" r="8" fill={CREAM} stroke={INK} strokeWidth="2.2" />
            <line x1="-6" y1="4" x2="12" y2="-16" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="6" y1="4" x2="-12" y2="-16" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          </g>
          <SparkStar x={180} y={58} size={10} fill={AMBER} />
        </>
      );

    case 2: // Xịt Rửa Heo Bùn
      return (
        <>
          <g transform="translate(160, 140)">
            <ellipse cx="0" cy="10" rx="58" ry="42" fill="#f7a8b8" stroke={INK} strokeWidth="3" />
            <path d="M-42 -22 L-54 -44 L-26 -30 Z M42 -22 L54 -44 L26 -30 Z" fill="#f48fa4" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            {/* Mud patches */}
            <ellipse cx="-24" cy="14" rx="18" ry="12" fill="#7c5234" opacity="0.88" />
            <ellipse cx="26" cy="22" rx="14" ry="9" fill="#6b4428" opacity="0.85" />
            <ellipse cx="0" cy="16" rx="18" ry="12" fill="#f9c2ce" stroke={INK} strokeWidth="2.4" />
            <circle cx="-6" cy="16" r="3" fill={INK} />
            <circle cx="6" cy="16" r="3" fill={INK} />
            <circle cx="-20" cy="-2" r="3.5" fill={INK} />
            <circle cx="20" cy="-2" r="3.5" fill={INK} />
          </g>
          {/* Spray nozzle & water jet */}
          <g transform="translate(278, 72) rotate(-25)">
            <rect x="-12" y="-8" width="38" height="16" rx="5" fill={SLATE} stroke={INK} strokeWidth="2.4" />
            <rect x="-24" y="-5" width="14" height="10" rx="2" fill={BLUE} stroke={INK} strokeWidth="2" />
          </g>
          <path d="M250 86 Q216 104 192 124" stroke={BLUE_SOFT} strokeWidth="5" strokeLinecap="round" strokeDasharray="6 6" />
          <circle cx="204" cy="112" r="8" fill="#ffffff" stroke={BLUE} strokeWidth="2" />
          <circle cx="186" cy="126" r="10" fill="#ffffff" stroke={BLUE} strokeWidth="2" />
          <SparkStar x={108} y={64} size={9} fill={BLUE_SOFT} />
        </>
      );

    case 3: // Cuộn Giấy Vô Tận
      return (
        <>
          <g transform="translate(180, 96)">
            <rect x="-54" y="-44" width="108" height="72" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
            <ellipse cx="0" cy="-44" rx="54" ry="16" fill="#ffffff" stroke={INK} strokeWidth="2.8" />
            <ellipse cx="0" cy="-44" rx="18" ry="6" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.2" />
            <path d="M54 20 V96 Q24 106 0 94 T-54 96 V20 Z" fill="#ffffff" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
            <line x1="-42" y1="54" x2="42" y2="54" stroke={KRAFT_DARK} strokeWidth="2" strokeDasharray="6 5" />
            <line x1="-42" y1="80" x2="42" y2="80" stroke={KRAFT_DARK} strokeWidth="2" strokeDasharray="6 5" />
          </g>
          <text x="180" y="218" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="13">100m</text>
        </>
      );

    case 4: // Đoán Từ 5 Chữ (Wordle)
      return (
        <>
          <rect x="64" y="34" width="232" height="182" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[
            ['C', 'H', 'O', 'I', 'G'],
            ['B', 'A', 'N', 'H', 'M'],
            ['T', 'R', 'A', 'S', 'U'],
          ].map((row, r) =>
            row.map((ch, c) => {
              const bg = r === 0 && c === 0 ? SAGE : r === 1 && c === 2 ? AMBER : r === 2 ? SAGE : '#e6dfd1';
              const fg = bg === '#e6dfd1' ? INK : CREAM;
              return (
                <g key={`${r}-${c}`} transform={`translate(${80 + c * 42}, ${52 + r * 48})`}>
                  <rect width="36" height="40" rx="7" fill={bg} stroke={INK} strokeWidth="2.2" />
                  <text x="18" y="26" textAnchor="middle" fill={fg} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="16">{ch}</text>
                </g>
              );
            }),
          )}
        </>
      );

    case 5: // Fidget Spinner Neon
      return (
        <>
          <g transform="translate(180, 125)">
            <circle cx="0" cy="0" r="80" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="10 8" opacity="0.55" />
            {[0, 120, 240].map((deg, i) => {
              const rad = ((deg - 90) * Math.PI) / 180;
              const px = Math.cos(rad) * 44;
              const py = Math.sin(rad) * 44;
              const col = [CORAL, '#22d3ee', VIOLET][i];
              return (
                <g key={deg}>
                  <line x1="0" y1="0" x2={px} y2={py} stroke="#0f172a" strokeWidth="22" strokeLinecap="round" />
                  <circle cx={px} cy={py} r="22" fill={col} stroke={CREAM} strokeWidth="3" />
                  <circle cx={px} cy={py} r="9" fill="#0f172a" />
                </g>
              );
            })}
            <circle cx="0" cy="0" r="18" fill={AMBER} stroke={CREAM} strokeWidth="3" />
            <circle cx="0" cy="0" r="7" fill="#0f172a" />
          </g>
          <SparkStar x={274} y={56} size={10} fill="#22d3ee" />
        </>
      );

    case 6: // Vuốt Ve Hoàng Thượng
      return (
        <>
          <g transform="translate(180, 134)">
            <polygon points="-50,-22 -60,-68 -18,-42" fill={AMBER} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <polygon points="50,-22 60,-68 18,-42" fill={AMBER} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="0" cy="4" rx="60" ry="48" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
            <path d="M-28 -2 Q-20 -10 -12 -2 M12 -2 Q20 -10 28 -2" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
            <polygon points="-5,8 5,8 0,14" fill={ROSE} />
            <path d="M-12 20 Q-4 26 0 18 Q4 26 12 20" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <ellipse cx="-34" cy="10" rx="8" ry="5" fill={ROSE} opacity="0.55" />
            <ellipse cx="34" cy="10" rx="8" ry="5" fill={ROSE} opacity="0.55" />
          </g>
          {/* Heart */}
          <path d="M268 62 C268 54, 256 54, 256 64 C256 74, 268 82, 268 82 C268 82, 280 74, 280 64 C280 54, 268 54, 268 62 Z" fill={ROSE} stroke={INK} strokeWidth="2.2" />
          <TapHand x={118} y={76} rotate={18} />
        </>
      );

    case 7: // Mặt Cao Su Biến Hình
      return (
        <>
          <g transform="translate(180, 126)">
            <path d="M-64 0 C-74 -48, 74 -58, 64 0 C76 48, -72 56, -64 0 Z" fill="#f7be8c" stroke={INK} strokeWidth="3" />
            <circle cx="-22" cy="-12" r="9" fill="#ffffff" stroke={INK} strokeWidth="2.4" />
            <circle cx="24" cy="-14" r="12" fill="#ffffff" stroke={INK} strokeWidth="2.4" />
            <circle cx="-20" cy="-12" r="3.5" fill={INK} />
            <circle cx="26" cy="-14" r="4.5" fill={INK} />
            <ellipse cx="-42" cy="12" rx="14" ry="11" fill={CORAL_SOFT} opacity="0.7" />
            <ellipse cx="44" cy="12" rx="14" ry="11" fill={CORAL_SOFT} opacity="0.7" />
            <path d="M-24 22 Q0 42 26 20" stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round" />
          </g>
          <path d="M84 128 H108 M252 128 H276" stroke={CORAL} strokeWidth="3" strokeDasharray="4 4" strokeLinecap="round" />
        </>
      );

    case 8: // Săn Đậu Đỏ
      return (
        <>
          <ellipse cx="180" cy="136" rx="92" ry="66" fill={CREAM} stroke={INK} strokeWidth="3" />
          <ellipse cx="180" cy="136" rx="76" ry="52" fill="#f0e7d6" stroke={INK} strokeWidth="2" />
          {[
            {x: 136, y: 118, red: true},
            {x: 174, y: 108, red: false},
            {x: 212, y: 122, red: true},
            {x: 150, y: 150, red: false},
            {x: 192, y: 148, red: true},
            {x: 224, y: 150, red: false},
            {x: 172, y: 164, red: true},
          ].map((b, i) => (
            <ellipse
              key={i}
              cx={b.x}
              cy={b.y}
              rx="14"
              ry="10"
              transform={`rotate(${(i * 35) % 90} ${b.x} ${b.y})`}
              fill={b.red ? CORAL : SAGE}
              stroke={INK}
              strokeWidth="2.4"
            />
          ))}
          <TapHand x={212} y={134} rotate={-14} />
        </>
      );

    case 9: // Góc Nhỏ Xả Stress
      return (
        <>
          {/* Mechanical keycap */}
          <g transform="translate(106, 134)">
            <rect x="-36" y="-26" width="72" height="60" rx="12" fill={VIOLET_SOFT} stroke={INK} strokeWidth="2.8" />
            <rect x="-28" y="-32" width="56" height="44" rx="9" fill={CREAM} stroke={INK} strokeWidth="2.4" />
            <text x="0" y="-4" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="14">ESC</text>
          </g>
          {/* Wooden fish / mõ */}
          <g transform="translate(246, 134)">
            <ellipse cx="0" cy="4" rx="44" ry="34" fill="#c97f3d" stroke={INK} strokeWidth="2.8" />
            <ellipse cx="14" cy="4" rx="14" ry="8" fill={INK} />
            <line x1="-26" y1="-26" x2="18" y2="-48" stroke={KRAFT_DARK} strokeWidth="6" strokeLinecap="round" />
            <circle cx="-28" cy="-24" r="9" fill={CREAM} stroke={INK} strokeWidth="2.2" />
          </g>
          <SparkStar x={180} y={62} size={10} fill={AMBER} />
        </>
      );

    case 10: // Trà Sữa Tiến Hóa
      return (
        <>
          <rect x="64" y="42" width="232" height="170" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[
            {x: 82, c: BLUE_SOFT, txt: 'ĐÁ'},
            {x: 150, c: SAGE_SOFT, txt: 'TRÀ'},
            {x: 218, c: AMBER, txt: 'TS'},
          ].map((tile, i) => (
            <g key={i} transform={`translate(${tile.x}, 78)`}>
              <rect width="58" height="84" rx="12" fill={tile.c} stroke={INK} strokeWidth="2.5" />
              <text x="29" y="49" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="15">{tile.txt}</text>
            </g>
          ))}
          <SparkStar x={252} y={56} size={9} fill={AMBER} />
        </>
      );

    case 11: // Phá Màn Hình Ảo
      return (
        <>
          <rect x="118" y="26" width="124" height="198" rx="18" fill={SLATE} stroke={INK} strokeWidth="3" />
          <rect x="128" y="42" width="104" height="164" rx="10" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.2" />
          {/* Crack star */}
          <path d="M182 114 L142 74 M182 114 L222 86 M182 114 L218 164 M182 114 L138 156 M182 114 L180 56" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="182" cy="114" r="7" fill={CREAM} stroke={INK} strokeWidth="2.4" />
          {/* Hammer */}
          <g transform="translate(246, 86) rotate(-32)">
            <rect x="-8" y="8" width="12" height="58" rx="4" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.4" />
            <rect x="-24" y="-12" width="46" height="22" rx="5" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          </g>
        </>
      );

    case 12: // Kéo Co Đại Chiến
      return (
        <>
          <line x1="48" y1="138" x2="312" y2="138" stroke="#c59961" strokeWidth="8" strokeLinecap="round" />
          <line x1="180" y1="70" x2="180" y2="200" stroke={INK} strokeWidth="2.5" strokeDasharray="6 5" opacity="0.4" />
          <polygon points="180,138 180,104 206,118" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="96" cy="114" r="18" fill={BLUE} stroke={INK} strokeWidth="2.8" />
          <circle cx="264" cy="114" r="18" fill={CORAL} stroke={INK} strokeWidth="2.8" />
          <SparkStar x={180} y={64} size={9} fill={AMBER} />
        </>
      );

    case 13: // Đàn Vịt Nối Đuôi
      return (
        <>
          {[
            {x: 236, y: 108, r: 22},
            {x: 174, y: 130, r: 15},
            {x: 124, y: 154, r: 13},
          ].map((d, i) => (
            <g key={i} transform={`translate(${d.x}, ${d.y})`}>
              <ellipse cx="0" cy="4" rx={d.r * 1.2} ry={d.r * 0.85} fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
              <circle cx={d.r * 0.5} cy={-d.r * 0.5} r={d.r * 0.55} fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
              <polygon points={`${d.r * 0.9},${-d.r * 0.5} ${d.r * 1.45},${-d.r * 0.35} ${d.r * 0.9},${-d.r * 0.2}`} fill={CORAL} stroke={INK} strokeWidth="1.8" />
              <circle cx={d.r * 0.65} cy={-d.r * 0.6} r="2.2" fill={INK} />
            </g>
          ))}
        </>
      );

    case 14: // Bong Bóng Nước Lung Linh
      return (
        <>
          {[
            {x: 126, y: 112, r: 38, c: '#7dd3fc'},
            {x: 222, y: 102, r: 28, c: '#f9a8d4'},
            {x: 184, y: 162, r: 32, c: '#a7f3d0'},
          ].map((b, i) => (
            <g key={i}>
              <circle cx={b.x} cy={b.y} r={b.r} fill={b.c} fillOpacity="0.48" stroke={INK} strokeWidth="2.6" />
              <ellipse cx={b.x - b.r * 0.35} cy={b.y - b.r * 0.35} rx={b.r * 0.22} ry={b.r * 0.12} transform={`rotate(-35 ${b.x - b.r * 0.35} ${b.y - b.r * 0.35})`} fill="#ffffff" />
            </g>
          ))}
          <SparkStar x={262} y={146} size={9} fill={AMBER} />
        </>
      );

    case 15: // Lau Kính Khám Phá
      return (
        <>
          <rect x="64" y="34" width="232" height="182" rx="14" fill="#d9ecfa" stroke={INK} strokeWidth="3" />
          <path d="M84 166 L146 92 L202 152 L242 112 L280 166 Z" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.2" />
          <circle cx="242" cy="74" r="16" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.2" />
          {/* Fog mask on half */}
          <path d="M64 34 H184 Q146 125 170 216 H64 Z" fill="#ffffff" fillOpacity="0.72" />
          {/* Squeegee */}
          <g transform="translate(178, 126) rotate(-24)">
            <rect x="-32" y="-12" width="64" height="14" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <rect x="-5" y="2" width="10" height="36" rx="4" fill={SLATE} stroke={INK} strokeWidth="2.2" />
          </g>
        </>
      );

    case 16: // Xếp Gạch Siêu Tốc
      return (
        <>
          <rect x="86" y="34" width="188" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const filled = (r === 2) || (r === 1 && c < 3) || (r === 0 && c === 1);
              const col = r === 2 ? AMBER : r === 1 ? VIOLET_SOFT : CORAL;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={106 + c * 38}
                  y={52 + r * 38}
                  width="32"
                  height="32"
                  rx="6"
                  fill={filled ? col : '#ece7dc'}
                  stroke={INK}
                  strokeWidth="2"
                />
              );
            }),
          )}
        </>
      );

    case 17: // Đừng Bấm Nút Đỏ!
      return (
        <>
          <ellipse cx="180" cy="166" rx="82" ry="26" fill={SLATE} stroke={INK} strokeWidth="3" />
          <path d="M116 154 V118 A64 22 0 0 1 244 118 V154 Z" fill={CORAL} stroke={INK} strokeWidth="3" />
          <ellipse cx="180" cy="118" rx="64" ry="22" fill="#f26244" stroke={INK} strokeWidth="3" />
          <text x="180" y="124" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="14">ĐỪNG BẤM</text>
          <TapHand x={228} y={84} rotate={-14} />
        </>
      );

    case 18: // Thử Thách Stroop
      return (
        <>
          <rect x="74" y="42" width="212" height="72" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          <text x="180" y="88" textAnchor="middle" fill={BLUE} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="30">ĐỎ</text>
          {[
            {x: 78, c: CORAL, label: 'ĐỎ'},
            {x: 150, c: BLUE, label: 'XANH'},
            {x: 222, c: SAGE, label: 'LÁ'},
          ].map((b, i) => (
            <g key={i} transform={`translate(${b.x}, 142)`}>
              <rect width="60" height="44" rx="10" fill={b.c} stroke={INK} strokeWidth="2.6" />
              <text x="30" y="28" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="12">{b.label}</text>
            </g>
          ))}
        </>
      );

    case 19: // Lật Thẻ Tìm Cặp
      return (
        <>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${86 + i * 68}, 74)`}>
              <rect width="54" height="96" rx="11" fill={i === 1 ? AMBER_SOFT : CREAM} stroke={INK} strokeWidth="2.8" />
              {i === 1 ? (
                <SparkStar x={27} y={48} size={13} fill={CORAL} />
              ) : (
                <circle cx="27" cy="48" r="14" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.2" />
              )}
            </g>
          ))}
        </>
      );

    case 20: // Cắt Cỏ ASMR
      return (
        <>
          <rect x="44" y="42" width="272" height="166" rx="16" fill={SAGE_SOFT} stroke={INK} strokeWidth="3" />
          <rect x="64" y="96" width="168" height="44" rx="12" fill="#d9f2b4" />
          <SparkStar x={110} y={118} size={10} fill={AMBER} />
          {/* Lawn mower */}
          <g transform="translate(216, 118)">
            <rect x="-26" y="-20" width="52" height="40" rx="10" fill={CORAL} stroke={INK} strokeWidth="2.8" />
            <path d="M20 -10 L46 -32 M20 10 L46 -32" stroke={INK} strokeWidth="3" strokeLinecap="round" />
            <circle cx="-16" cy="22" r="8" fill={INK} />
            <circle cx="16" cy="22" r="8" fill={INK} />
          </g>
        </>
      );

    case 21: // Mật Khẩu Hack Não
      return (
        <>
          <rect x="54" y="76" width="252" height="58" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
          <text x="180" y="112" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="18">P@ssW0rd_VN!</text>
          <rect x="82" y="150" width="196" height="36" rx="10" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
          <text x="180" y="173" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="13">10 / 10 LUẬT</text>
        </>
      );

    case 22: // Bóp Đậu Edamame
      return (
        <>
          <path d="M74 134 Q180 74 286 134 Q180 184 74 134 Z" fill={SAGE} stroke={INK} strokeWidth="3" />
          <circle cx="128" cy="128" r="18" fill="#84cc16" stroke={INK} strokeWidth="2.6" />
          <circle cx="180" cy="124" r="18" fill="#84cc16" stroke={INK} strokeWidth="2.6" />
          <circle cx="232" cy="128" r="18" fill="#a3e635" stroke={INK} strokeWidth="2.6" />
          <circle cx="180" cy="68" r="15" fill="#bef264" stroke={INK} strokeWidth="2.6" />
          <path d="M180 102 L180 86" stroke={INK} strokeWidth="2.5" strokeDasharray="3 3" />
        </>
      );

    case 23: // Xoa Bụng Ông Địa
      return (
        <>
          <g transform="translate(180, 128)">
            <ellipse cx="0" cy="24" rx="58" ry="46" fill={CORAL} stroke={INK} strokeWidth="3" />
            <ellipse cx="0" cy="26" rx="34" ry="26" fill="#f7c89c" stroke={INK} strokeWidth="2.6" />
            <circle cx="0" cy="-34" r="28" fill="#f7c89c" stroke={INK} strokeWidth="2.8" />
            <path d="M-12 -36 Q-8 -42 -4 -36 M4 -36 Q8 -42 12 -36 M-12 -22 Q0 -12 12 -22" stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>
          <circle cx="96" cy="84" r="13" fill={AMBER} stroke={INK} strokeWidth="2.4" />
          <circle cx="264" cy="96" r="13" fill={AMBER} stroke={INK} strokeWidth="2.4" />
          <SparkStar x={252} y={56} size={9} fill={AMBER} />
        </>
      );

    case 24: // Spa Heo Sạch Bóng
      return (
        <>
          <g transform="translate(180, 136)">
            <ellipse cx="0" cy="8" rx="58" ry="42" fill="#f9a8d4" stroke={INK} strokeWidth="3" />
            <ellipse cx="0" cy="14" rx="18" ry="12" fill="#f472b6" stroke={INK} strokeWidth="2.4" />
            <circle cx="-18" cy="-4" r="3.5" fill={INK} />
            <circle cx="18" cy="-4" r="3.5" fill={INK} />
          </g>
          {[
            [118, 86, 16],
            [144, 72, 20],
            [176, 68, 18],
            [212, 74, 19],
            [240, 92, 15],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="#ffffff" stroke={INK} strokeWidth="2.2" />
          ))}
          <SparkStar x={96} y={64} size={9} fill={BLUE_SOFT} />
        </>
      );

    case 25: // Đón Cánh Hoa Mai
      return (
        <>
          {[
            [126, 86, 1],
            [218, 114, 0.9],
            [168, 154, 1.15],
          ].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x}, ${y}) scale(${s})`}>
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx="0" cy="-14" rx="8" ry="12" transform={`rotate(${a})`} fill={AMBER_SOFT} stroke={INK} strokeWidth="2" />
              ))}
              <circle cx="0" cy="0" r="6" fill={CORAL} stroke={INK} strokeWidth="1.8" />
            </g>
          ))}
          <SparkStar x={268} y={68} size={9} fill={AMBER} />
        </>
      );

    case 26: // Trà Đá Thần Tốc
      return (
        <>
          <g transform="translate(180, 128)">
            <polygon points="-38,-50 38,-50 28,58 -28,58" fill="#bae6fd" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <polygon points="-33,-16 33,-16 26,54 -26,54" fill="#d97706" opacity="0.72" />
            <rect x="-18" y="-32" width="18" height="18" rx="4" transform="rotate(14 -9 -23)" fill="#ffffff" stroke={INK} strokeWidth="2" />
            <rect x="4" y="-26" width="18" height="18" rx="4" transform="rotate(-12 13 -17)" fill="#ffffff" stroke={INK} strokeWidth="2" />
            <line x1="12" y1="-72" x2="4" y2="28" stroke={SAGE} strokeWidth="6" strokeLinecap="round" />
          </g>
          <SparkStar x={252} y={70} size={9} fill={BLUE} />
        </>
      );

    case 27: // Nước Mía Siêu Tốc
      return (
        <>
          <rect x="74" y="90" width="84" height="90" rx="10" fill={SLATE} stroke={INK} strokeWidth="3" />
          <circle cx="116" cy="135" r="24" fill={CREAM} stroke={INK} strokeWidth="2.6" />
          <line x1="36" y1="122" x2="96" y2="122" stroke="#84cc16" strokeWidth="14" strokeLinecap="round" />
          <g transform="translate(232, 134)">
            <polygon points="-28,-42 28,-42 20,46 -20,46" fill="#bef264" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="0" cy="-42" rx="28" ry="8" fill="#ffffff" stroke={INK} strokeWidth="2.4" />
            <line x1="8" y1="-64" x2="2" y2="20" stroke={CORAL} strokeWidth="5" strokeLinecap="round" />
          </g>
        </>
      );

    case 28: // Quạt Mát Ngày Hè
      return (
        <>
          <g transform="translate(180, 120)">
            <path d="M-76 18 A84 84 0 0 1 76 18 L0 32 Z" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            {[-45, -22, 0, 22, 45].map((deg) => (
              <line key={deg} x1="0" y1="30" x2={Math.sin((deg * Math.PI) / 180) * 74} y2={30 - Math.cos((deg * Math.PI) / 180) * 74} stroke={KRAFT_DARK} strokeWidth="2" />
            ))}
            <rect x="-6" y="30" width="12" height="58" rx="5" fill={KRAFT} stroke={INK} strokeWidth="2.4" />
          </g>
          <path d="M262 84 Q282 78 298 88 M268 112 Q290 106 306 116" stroke={BLUE} strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      );

    case 29: // Cứu Nồi Cá Kho
      return (
        <>
          <rect x="86" y="176" width="188" height="22" rx="8" fill={SLATE} stroke={INK} strokeWidth="2.6" />
          <path d="M126 176 L142 152 L158 176 M180 176 L196 150 L212 176" fill={CORAL} />
          <ellipse cx="180" cy="134" rx="70" ry="34" fill="#9a4b25" stroke={INK} strokeWidth="3" />
          <ellipse cx="180" cy="112" rx="70" ry="18" fill="#c26839" stroke={INK} strokeWidth="2.8" />
          <path d="M148 80 Q140 62 154 46 M186 78 Q178 60 192 42 M218 82 Q212 64 224 48" stroke="#ffffff" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      );

    case 30: // Đếm Cừu Vào Giấc
      return (
        <>
          <line x1="76" y1="184" x2="284" y2="184" stroke={KRAFT} strokeWidth="8" strokeLinecap="round" />
          <line x1="126" y1="150" x2="126" y2="210" stroke={KRAFT_DARK} strokeWidth="8" strokeLinecap="round" />
          <line x1="234" y1="150" x2="234" y2="210" stroke={KRAFT_DARK} strokeWidth="8" strokeLinecap="round" />
          <g transform="translate(180, 108)">
            <circle cx="-20" cy="0" r="22" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <circle cx="8" cy="-4" r="24" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            <circle cx="32" cy="-2" r="15" fill="#2c3a4b" stroke={INK} strokeWidth="2.4" />
            <circle cx="37" cy="-5" r="2.5" fill={CREAM} />
          </g>
          <path d="M274 56 A18 18 0 1 1 258 76 A14 14 0 1 0 274 56 Z" fill={AMBER_SOFT} />
        </>
      );

    case 31: // Tiếng Chuông Bình Yên
      return (
        <>
          <path d="M180 42 C136 42, 118 86, 110 156 H250 C242 86, 224 42, 180 42 Z" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <ellipse cx="180" cy="156" rx="70" ry="14" fill={AMBER} stroke={INK} strokeWidth="2.8" />
          <circle cx="180" cy="172" r="11" fill={KRAFT_DARK} stroke={INK} strokeWidth="2.4" />
          <path d="M84 96 Q70 116 84 136 M276 96 Q290 116 276 136" stroke={AMBER} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      );

    case 32: // Công Tắc Ánh Sáng
      return (
        <>
          <rect x="116" y="42" width="128" height="166" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
          <rect x="150" y="76" width="60" height="98" rx="10" fill={SLATE} stroke={INK} strokeWidth="2.6" />
          <rect x="156" y="82" width="48" height="44" rx="7" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.2" />
          <text x="180" y="109" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="13">ON</text>
          <SparkStar x={82} y={70} size={11} fill={AMBER} />
          <SparkStar x={278} y={66} size={9} fill={AMBER} />
        </>
      );

    case 33: // Gà Cao Su Vui Nhộn
      return (
        <>
          <g transform="translate(180, 126) rotate(-8)">
            <ellipse cx="0" cy="36" rx="28" ry="42" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
            <rect x="-12" y="-34" width="24" height="48" rx="12" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            <circle cx="0" cy="-42" r="24" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
            <ellipse cx="14" cy="-36" rx="14" ry="12" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <circle cx="-6" cy="-50" r="4" fill={INK} />
          </g>
          <text x="256" y="80" textAnchor="middle" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="22">ÉC!</text>
        </>
      );

    case 34: // Đại Tiệc Bóng Bay
      return (
        <>
          {[
            {x: 112, y: 112, c: CORAL_SOFT},
            {x: 180, y: 86, c: BLUE_SOFT},
            {x: 244, y: 118, c: AMBER_SOFT},
          ].map((b, i) => (
            <g key={i} transform={`translate(${b.x}, ${b.y})`}>
              <path d="M0 34 Q-8 56 4 76" fill="none" stroke={INK} strokeWidth="2.2" />
              <ellipse cx="0" cy="0" rx="28" ry="34" fill={b.c} stroke={INK} strokeWidth="2.8" />
              <ellipse cx="-10" cy="-12" rx="6" ry="10" fill="#ffffff" opacity="0.65" />
            </g>
          ))}
          <SparkStar x={224} y={62} size={10} fill={ROSE} />
        </>
      );

    case 35: // Nhổ Cỏ Thần Tốc (3D Top-Down Đồng Ruộng & Secret)
      return (
        <>
          <rect x="44" y="34" width="272" height="182" rx="16" fill="#65a30d" stroke={INK} strokeWidth="3" />
          {/* Cleared paddy soil patch revealing gold secret */}
          <ellipse cx="180" cy="128" rx="68" ry="48" fill="#8b6239" stroke={INK} strokeWidth="2.4" />
          <polygon points="180,98 190,118 212,120 195,134 200,156 180,144 160,156 165,134 148,120 170,118" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
          {/* Tall rice grass tufts */}
          {[[76, 68], [282, 68], [76, 178], [282, 178], [130, 56], [234, 188]].map(([gx, gy], i) => (
            <path key={i} d={`M${gx - 12} ${gy + 12} L${gx - 6} ${gy - 12} M${gx} ${gy + 14} L${gx} ${gy - 16} M${gx + 12} ${gy + 12} L${gx + 6} ${gy - 12}`} stroke="#bef264" strokeWidth="4" strokeLinecap="round" />
          ))}
          <SparkStar x={218} y={96} size={9} fill={AMBER_SOFT} />
        </>
      );

    case 36: // Săn Đom Đóm Đêm Hè
      return (
        <>
          {[
            [112, 84, 18],
            [228, 92, 22],
            [168, 148, 24],
            [256, 166, 14],
          ].map(([cx, cy, r], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={r} fill="#fde047" opacity="0.28" />
              <circle cx={cx} cy={cy} r={r * 0.45} fill="#fef08a" stroke={INK} strokeWidth="2" />
            </g>
          ))}
          <SparkStar x={168} y={148} size={8} fill="#ffffff" />
        </>
      );

    case 37: // Đố Vui Ẩm Thực Việt
      return (
        <>
          <ellipse cx="180" cy="148" rx="74" ry="38" fill={CREAM} stroke={INK} strokeWidth="3" />
          <ellipse cx="180" cy="128" rx="74" ry="20" fill="#fef3c7" stroke={INK} strokeWidth="2.8" />
          <circle cx="156" cy="126" r="10" fill={CORAL} />
          <circle cx="204" cy="128" r="10" fill={SAGE} />
          <line x1="126" y1="68" x2="218" y2="112" stroke={KRAFT_DARK} strokeWidth="5" strokeLinecap="round" />
          <line x1="138" y1="54" x2="224" y2="104" stroke={KRAFT_DARK} strokeWidth="5" strokeLinecap="round" />
        </>
      );

    case 38: // Mưa Tim Livestream
      return (
        <>
          {[
            {x: 180, y: 120, s: 1.35, c: ROSE},
            {x: 110, y: 92, s: 0.85, c: CORAL},
            {x: 252, y: 96, s: 0.95, c: VIOLET_SOFT},
            {x: 138, y: 172, s: 0.75, c: AMBER_SOFT},
          ].map((h, i) => (
            <path
              key={i}
              transform={`translate(${h.x}, ${h.y}) scale(${h.s})`}
              d="M0 -10 C0 -24, -24 -24, -24 -6 C-24 14, 0 28, 0 28 C0 28, 24 14, 24 -6 C24 -24, 0 -24, 0 -10 Z"
              fill={h.c}
              stroke={INK}
              strokeWidth="2.4"
            />
          ))}
        </>
      );

    case 39: // Xúc Xắc Vận May
      return (
        <>
          <rect x="64" y="46" width="232" height="158" rx="18" fill={KRAFT} stroke={INK} strokeWidth="3" />
          <g transform="translate(136, 128) rotate(-14)">
            <rect x="-32" y="-32" width="64" height="64" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            {[[-14, -14], [14, 14], [0, 0]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="5.5" fill={CORAL} />)}
          </g>
          <g transform="translate(226, 118) rotate(12)">
            <rect x="-30" y="-30" width="60" height="60" rx="12" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            {[[-12, -12], [12, -12], [-12, 12], [12, 12]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="5" fill={INK} />)}
          </g>
        </>
      );

    case 40: // Vẽ Vòng Tròn Thần Sầu
      return (
        <>
          <circle cx="180" cy="125" r="76" fill="none" stroke={BLUE} strokeWidth="5" strokeDasharray="18 5" />
          <circle cx="180" cy="125" r="9" fill={INK} />
          <text x="180" y="222" textAnchor="middle" fill={BLUE} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="15">97.4%</text>
        </>
      );

    case 41: // Phản Xạ 1 Nốt Nhạc
      return (
        <>
          <rect x="74" y="44" width="212" height="162" rx="16" fill={SAGE} stroke={INK} strokeWidth="3" />
          <polygon points="186,74 150,130 176,130 166,176 210,116 182,116" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        </>
      );

    case 42: // Thử Thách 10 Giây
      return (
        <>
          <rect x="64" y="54" width="232" height="142" rx="18" fill={SLATE} stroke={INK} strokeWidth="3" />
          <rect x="82" y="72" width="196" height="106" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.4" />
          <text x="180" y="136" textAnchor="middle" fill={CORAL} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="34">10.00s</text>
        </>
      );

    case 43: // Châm Kim Thử Thách
      return (
        <>
          <circle cx="180" cy="118" r="38" fill={CORAL_SOFT} stroke={INK} strokeWidth="3" />
          {[0, 60, 140, 220, 300].map((a) => {
            const rad = (a * Math.PI) / 180;
            return (
              <g key={a}>
                <line x1={Math.cos(rad) * 38 + 180} y1={Math.sin(rad) * 38 + 118} x2={Math.cos(rad) * 76 + 180} y2={Math.sin(rad) * 76 + 118} stroke={INK} strokeWidth="2.8" />
                <circle cx={Math.cos(rad) * 78 + 180} cy={Math.sin(rad) * 78 + 118} r="6" fill={AMBER} stroke={INK} strokeWidth="2" />
              </g>
            );
          })}
          <line x1="180" y1="214" x2="180" y2="174" stroke={CORAL} strokeWidth="3.5" />
          <circle cx="180" cy="216" r="7" fill={CORAL} stroke={INK} strokeWidth="2.2" />
        </>
      );

    case 44: // Thử Thách Tốc Độ Bấm
      return (
        <>
          <rect x="84" y="64" width="192" height="122" rx="20" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
          <text x="180" y="122" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="28">12 CPS</text>
          <TapHand x={236} y={156} rotate={-15} />
        </>
      );

    case 45: // Thử Thách Nhổ Râu
      return (
        <>
          <path d="M106 46 Q180 218 254 46 Z" fill="#f7c89c" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M142 132 Q146 154 134 166 M174 140 Q180 164 170 180 M214 130 Q206 154 218 166" stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <circle cx="198" cy="118" r="7" fill={CORAL} stroke={INK} strokeWidth="2" />
          <line x1="218" y1="68" x2="176" y2="136" stroke={SLATE} strokeWidth="4" strokeLinecap="round" />
        </>
      );

    case 46: // Tìm Biểu Tượng Khác Biệt
      return (
        <>
          <rect x="82" y="34" width="196" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const odd = r === 1 && c === 2;
              return (
                <circle key={`${r}-${c}`} cx={124 + c * 56} cy={70 + r * 54} r="18" fill={odd ? CORAL : VIOLET_SOFT} stroke={INK} strokeWidth="2.4" />
              );
            }),
          )}
        </>
      );

    case 47: // Bảng Số 1–25
      return (
        <>
          <rect x="84" y="34" width="192" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
          {[7, 1, 14, 4, 2, 19, 9, 3, 25].map((n, i) => (
            <g key={n} transform={`translate(${102 + (i % 3) * 54}, ${50 + Math.floor(i / 3) * 52})`}>
              <rect width="46" height="44" rx="8" fill={n <= 3 ? BLUE_SOFT : '#efe9dc'} stroke={INK} strokeWidth="2.2" />
              <text x="23" y="29" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="16">{n}</text>
            </g>
          ))}
        </>
      );

    case 48: // Vịt Bay Vượt Chướng Ngại
      return (
        <>
          <rect x="218" y="0" width="44" height="86" fill={SAGE} stroke={INK} strokeWidth="3" />
          <rect x="218" y="156" width="44" height="94" fill={SAGE} stroke={INK} strokeWidth="3" />
          <g transform="translate(128, 118) rotate(-10)">
            <ellipse cx="0" cy="0" rx="28" ry="22" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            <polygon points="24,-4 40,2 24,8" fill={CORAL} stroke={INK} strokeWidth="2" />
            <circle cx="10" cy="-7" r="3.5" fill={INK} />
          </g>
        </>
      );

    case 49: // Săn Muỗi Đêm Khuya
      return (
        <>
          <polygon points="104,200 220,66 284,132" fill="#fde68a" opacity="0.45" />
          <circle cx="212" cy="116" r="46" fill="#fef08a" opacity="0.72" />
          <g transform="translate(212, 116)">
            <ellipse cx="0" cy="0" rx="14" ry="8" fill={INK} />
            <ellipse cx="-6" cy="-12" rx="12" ry="6" transform="rotate(-24 -6 -12)" fill={CREAM} stroke={INK} strokeWidth="1.8" />
            <ellipse cx="6" cy="-12" rx="12" ry="6" transform="rotate(24 6 -12)" fill={CREAM} stroke={INK} strokeWidth="1.8" />
          </g>
        </>
      );

    case 50: // Gà Hét Vượt Chướng Ngại
      return (
        <>
          <rect x="40" y="176" width="110" height="74" rx="8" fill={SAGE} stroke={INK} strokeWidth="3" />
          <rect x="210" y="176" width="110" height="74" rx="8" fill={SAGE} stroke={INK} strokeWidth="3" />
          <g transform="translate(148, 112)">
            <ellipse cx="0" cy="8" rx="26" ry="24" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            <polygon points="22,-4 38,0 22,6" fill={CORAL} stroke={INK} strokeWidth="2" />
            <circle cx="8" cy="-4" r="3.5" fill={INK} />
          </g>
          <path d="M196 106 Q210 116 196 126 M212 96 Q230 116 212 136" stroke={CORAL} strokeWidth="3.2" fill="none" strokeLinecap="round" />
        </>
      );

    default:
      return null;
  }
}
