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
  'pastelPop',
  'arcadeCourt',
  'radialStudio',
  'nightStars',
  'blueprint',
  'warmPaper',
  'darkNeon',
  'checkerDesk',
  'skyHorizon',
  'notebook',
  'waterDepth',
  'woodTable',
  'kitchenTile',
  'zenSand',
];

export function renderMini100Cover(num: number): ReactNode {
  const id = `m-${String(num).padStart(3, '0')}`;
  const seed = 100 + num;
  const theme =
    num === 4 || num === 49 || num === 71
      ? 'nightStars'
      : num === 53 || num === 65 || num === 79
        ? 'darkNeon'
        : num === 15 || num === 42 || num === 55
          ? 'skyHorizon'
          : num === 66 || num === 67
            ? 'waterDepth'
            : num === 36 || num === 39
              ? 'notebook'
              : num === 46 || num === 47 || num === 51 || num === 52
                ? 'arcadeCourt'
                : THEMES[(num * 5) % THEMES.length];

  const renderScene = (): ReactNode => {
    switch (num) {
      case 1: // Color Tap
        return (
          <>
            <rect x="116" y="20" width="128" height="30" rx="8" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <text x="180" y="40" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="14">CHẠM: ĐỎ</text>
            <g transform="translate(106, 60)">
              {[BLUE, AMBER, SAGE, VIOLET, CORAL, TEAL, AMBER_SOFT, BLUE_SOFT, SAGE_SOFT].map((col, i) => (
                <rect key={i} x={(i % 3) * 52} y={Math.floor(i / 3) * 52} width="44" height="44" rx="9" fill={col} stroke={INK} strokeWidth={i === 4 ? 3.5 : 2.2} />
              ))}
            </g>
            <TapHand x={186} y={136} rotate={-12} />
          </>
        );

      case 2: // Falling Blocks
        return (
          <>
            <rect x="58" y="24" width="244" height="202" rx="14" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            {[
              [82, 46, 28],
              [166, 66, 32],
              [240, 40, 26],
              [118, 124, 30],
            ].map(([x, y, s], i) => (
              <g key={i}>
                <line x1={x + s / 2} y1={y - 16} x2={x + s / 2} y2={y - 4} stroke={CORAL} strokeWidth="2.2" strokeDasharray="3 3" />
                <rect x={x} y={y} width={s} height={s} rx="5" fill={CORAL} stroke={INK} strokeWidth="2.4" />
              </g>
            ))}
            <rect x="198" y="182" width="32" height="32" rx="6" fill={SAGE} stroke={INK} strokeWidth="2.6" />
            <path d="M168 198 H192 M236 198 H260" stroke={SAGE} strokeWidth="2.5" strokeLinecap="round" />
          </>
        );

      case 3: // Perfect Timing
        return (
          <>
            <circle cx="180" cy="125" r="78" fill="none" stroke={INK} strokeWidth="3" strokeDasharray="7 5" opacity="0.35" />
            <circle cx="180" cy="125" r="54" fill={CREAM} stroke={SAGE} strokeWidth="5" />
            <circle cx="180" cy="125" r="58" fill="none" stroke={AMBER} strokeWidth="4" />
            <circle cx="180" cy="125" r="16" fill={CORAL} stroke={INK} strokeWidth="2.5" />
            <SparkStar x={246} y={70} size={9} fill={AMBER} />
            <text x="180" y="228" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="13">CHUẨN TÂM!</text>
          </>
        );

      case 4: // Light Catcher
        return (
          <>
            <circle cx="96" cy="76" r="22" fill="#ffe066" opacity="0.28" />
            <circle cx="96" cy="76" r="12" fill="#ffe066" stroke={CREAM} strokeWidth="2" />
            <circle cx="256" cy="96" r="28" fill="#5fe3ff" opacity="0.25" />
            <circle cx="256" cy="96" r="14" fill="#5fe3ff" stroke={CREAM} strokeWidth="2" />
            <circle cx="164" cy="166" r="26" fill="#ffbe3b" opacity="0.32" />
            <circle cx="164" cy="166" r="15" fill="#ffbe3b" stroke={CREAM} strokeWidth="2.4" />
            <SparkStar x={164} y={166} size={7} fill="#fff" />
            <TapHand x={174} y={178} rotate={-14} />
          </>
        );

      case 5: // Stop the Bar
        return (
          <>
            <rect x="42" y="92" width="276" height="44" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
            <rect x="150" y="96" width="58" height="36" rx="6" fill={SAGE_SOFT} stroke={SAGE} strokeWidth="2" />
            <rect x="174" y="80" width="12" height="68" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.5" />
            <rect x="128" y="164" width="104" height="36" rx="10" fill={INK} />
            <text x="180" y="187" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="14">DỪNG!</text>
          </>
        );

      case 6: // Odd One Out
        return (
          <>
            <g transform="translate(88, 34)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => {
                  const odd = r === 2 && c === 1;
                  const cx = 24 + c * 46;
                  const cy = 24 + r * 46;
                  return odd ? (
                    <rect key={`${r}-${c}`} x={cx - 15} y={cy - 15} width="30" height="30" rx="5" fill={CORAL} stroke={INK} strokeWidth="3" />
                  ) : (
                    <circle key={`${r}-${c}`} cx={cx} cy={cy} r="15" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.2" />
                  );
                }),
              )}
            </g>
            <circle cx="158" cy="150" r="24" fill="none" stroke={SAGE} strokeWidth="3" strokeDasharray="5 4" />
          </>
        );

      case 7: // Line Dodger
        return (
          <>
            <rect x="54" y="30" width="252" height="190" rx="14" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <line x1="54" y1="88" x2="306" y2="88" stroke={CORAL} strokeWidth="6" />
            <line x1="54" y1="88" x2="306" y2="88" stroke="#ffd4c8" strokeWidth="2" />
            <line x1="214" y1="30" x2="214" y2="220" stroke={CORAL} strokeWidth="5" strokeDasharray="8 6" />
            <circle cx="128" cy="154" r="16" fill={BLUE} stroke={INK} strokeWidth="2.6" />
            <path d="M128 134 V112" stroke={BLUE} strokeWidth="2.4" strokeDasharray="3 3" />
          </>
        );

      case 8: // Red Alert
        return (
          <>
            <circle cx="92" cy="76" r="24" fill={CORAL} stroke={INK} strokeWidth="3" />
            <path d="M84 76 L90 82 L102 68" stroke={CREAM} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="182" cy="70" r="22" fill={BLUE} stroke={INK} strokeWidth="2.5" opacity="0.65" />
            <circle cx="268" cy="84" r="24" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.5" opacity="0.65" />
            <circle cx="124" cy="166" r="22" fill={SAGE} stroke={INK} strokeWidth="2.5" opacity="0.65" />
            <circle cx="228" cy="162" r="26" fill={CORAL} stroke={INK} strokeWidth="3" />
            <path d="M219 162 L226 169 L238 154" stroke={CREAM} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );

      case 9: // Safe Zone
        return (
          <>
            <rect x="48" y="28" width="264" height="194" rx="14" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <path d="M96 86 Q156 150 226 118" stroke={SAGE_SOFT} strokeWidth="3" strokeDasharray="6 5" fill="none" />
            <circle cx="226" cy="118" r="46" fill="#d9efe2" stroke={SAGE} strokeWidth="3" strokeDasharray="7 5" />
            <circle cx="218" cy="114" r="14" fill={BLUE} stroke={INK} strokeWidth="2.5" />
          </>
        );

      case 10: // Quick Touch
        return (
          <>
            {[
              [96, 74, 24, CORAL],
              [254, 70, 20, AMBER],
              [236, 174, 26, SAGE],
              [104, 170, 18, BLUE],
            ].map(([cx, cy, r, c], i) => (
              <g key={i} transform={`translate(${cx}, ${cy})`}>
                <circle r={r as number} fill={CREAM} stroke={INK} strokeWidth="2.5" />
                <circle r={(r as number) * 0.6} fill={c as string} />
                <circle r={(r as number) * 0.25} fill={CREAM} />
              </g>
            ))}
            <TapHand x={242} y={182} rotate={-16} />
          </>
        );

      case 11: // Switch Direction
        return (
          <>
            <rect x="42" y="96" width="276" height="58" rx="29" fill={CREAM} stroke={INK} strokeWidth="3" />
            <rect x="262" y="106" width="42" height="38" rx="19" fill={SAGE_SOFT} stroke={SAGE} strokeWidth="2.4" />
            <circle cx="152" cy="125" r="18" fill={BLUE} stroke={INK} strokeWidth="2.6" />
            <path d="M178 125 H226 M214 114 L226 125 L214 136" stroke={CORAL} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <text x="180" y="70" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="14">ĐỔI CHIỀU ↔</text>
          </>
        );

      case 12: // Flying Catch
        return (
          <>
            <path d="M34 86 Q116 66 196 92" stroke={AMBER} strokeWidth="3" strokeDasharray="6 4" fill="none" />
            <circle cx="204" cy="94" r="18" fill="#f7c844" stroke={INK} strokeWidth="2.6" />
            <path d="M46 156 Q132 178 242 150" stroke={CORAL} strokeWidth="3" strokeDasharray="6 4" fill="none" />
            <circle cx="250" cy="148" r="15" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <TapHand x={208} y={102} rotate={-10} />
          </>
        );

      case 13: // Number Rush
        return (
          <>
            <g transform="translate(68, 42)">
              {[
                [0, 0, '4', CREAM],
                [60, 0, '1', SAGE_SOFT],
                [120, 0, '7', CREAM],
                [180, 0, '2', AMBER_SOFT],
                [0, 62, '9', CREAM],
                [60, 62, '5', CREAM],
                [120, 62, '3', CORAL_SOFT],
                [180, 62, '8', CREAM],
              ].map(([x, y, lbl, bg], i) => (
                <g key={i} transform={`translate(${x}, ${y})`}>
                  <rect width="48" height="48" rx="9" fill={bg as string} stroke={INK} strokeWidth="2.5" />
                  <text x="24" y="32" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="20">{lbl}</text>
                </g>
              ))}
              <path d="M98 24 L176 24 L148 74" stroke={CORAL} strokeWidth="3" strokeDasharray="4 4" fill="none" />
            </g>
          </>
        );

      case 14: // Shrinking Circle
        return (
          <>
            <g transform="translate(114, 96)">
              <circle r="44" fill="none" stroke={CORAL} strokeWidth="3" strokeDasharray="5 4" />
              <circle r="24" fill={CORAL} stroke={INK} strokeWidth="2.5" />
            </g>
            <g transform="translate(242, 148)">
              <circle r="54" fill="none" stroke={BLUE} strokeWidth="3" strokeDasharray="5 4" />
              <circle r="34" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.5" />
            </g>
            <path d="M74 96 H86 M142 96 H154" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          </>
        );

      case 15: // Tiny Passage
        return (
          <>
            <rect x="134" y="16" width="28" height="82" rx="6" fill={SAGE} stroke={INK} strokeWidth="2.6" />
            <rect x="134" y="148" width="28" height="86" rx="6" fill={SAGE} stroke={INK} strokeWidth="2.6" />
            <rect x="234" y="16" width="28" height="114" rx="6" fill={SAGE} stroke={INK} strokeWidth="2.6" />
            <rect x="234" y="178" width="28" height="56" rx="6" fill={SAGE} stroke={INK} strokeWidth="2.6" />
            <path d="M64 124 Q148 124 214 154" stroke={AMBER} strokeWidth="3" strokeDasharray="6 5" fill="none" />
            <circle cx="96" cy="124" r="14" fill="#f7c844" stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 16: // Color Rush
        return (
          <>
            <rect x="96" y="28" width="168" height="84" rx="14" fill={VIOLET} stroke={INK} strokeWidth="3" />
            <text x="180" y="78" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="22">TÍM</text>
            {[CORAL, VIOLET, SAGE, AMBER].map((c, i) => (
              <rect key={i} x={52 + i * 68} y="138" width="56" height="56" rx="10" fill={c} stroke={INK} strokeWidth={i === 1 ? 3.5 : 2.2} />
            ))}
            <TapHand x={150} y={176} rotate={-10} />
          </>
        );

      case 17: // Color Reaction
        return (
          <>
            <rect x="64" y="34" width="232" height="182" rx="18" fill={SAGE} stroke={INK} strokeWidth="3" />
            <text x="180" y="114" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="28">BẤM!</text>
            <rect x="118" y="138" width="124" height="34" rx="8" fill={CREAM} stroke={INK} strokeWidth="2.2" />
            <text x="180" y="161" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="16">192 ms</text>
          </>
        );

      case 18: // Flash Touch
        return (
          <>
            <g transform="translate(88, 34)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => {
                  const lit = r === 1 && c === 2;
                  return <rect key={`${r}-${c}`} x={c * 46} y={r * 46} width="40" height="40" rx="8" fill={lit ? '#ffdf4d' : SLATE} stroke={lit ? CORAL : INK} strokeWidth={lit ? 3 : 2} />;
                }),
              )}
            </g>
            <SparkStar x={200} y={100} size={10} fill={CORAL} />
          </>
        );

      case 19: // Stop the Clock
        return (
          <>
            <g transform="translate(180, 130)">
              <circle r="76" fill={CREAM} stroke={INK} strokeWidth="3.2" />
              <path d="M54 -38 A66 66 0 0 1 66 0" stroke={SAGE} strokeWidth="10" strokeLinecap="round" fill="none" />
              <line x1="0" y1="0" x2="54" y2="-18" stroke={CORAL} strokeWidth="5" strokeLinecap="round" />
              <circle r="8" fill={INK} />
              <rect x="-12" y="-92" width="24" height="14" rx="4" fill={SLATE} stroke={INK} strokeWidth="2.4" />
            </g>
          </>
        );

      case 20: // Danger Tiles
        return (
          <>
            <g transform="translate(88, 34)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => {
                  const danger = (r === 0 && c === 1) || (r === 1 && c === 3) || (r === 2 && c === 0) || (r === 3 && c === 2);
                  return (
                    <g key={`${r}-${c}`} transform={`translate(${c * 46}, ${r * 46})`}>
                      <rect width="40" height="40" rx="8" fill={danger ? CORAL : CREAM} stroke={INK} strokeWidth="2.4" />
                      {danger && <path d="M12 12 L28 28 M28 12 L12 28" stroke={CREAM} strokeWidth="3.2" strokeLinecap="round" />}
                    </g>
                  );
                }),
              )}
            </g>
          </>
        );

      case 21: // Color Connect
        return (
          <>
            <rect x="86" y="34" width="188" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <path d="M116 64 H206 V148" stroke={CORAL} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M116 148 H164 V184 H244" stroke={BLUE} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="116" cy="64" r="13" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <circle cx="206" cy="148" r="13" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <circle cx="116" cy="148" r="13" fill={BLUE} stroke={INK} strokeWidth="2.4" />
            <circle cx="244" cy="184" r="13" fill={BLUE} stroke={INK} strokeWidth="2.4" />
            <circle cx="244" cy="64" r="13" fill={AMBER} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 22: // Tiny Blocks
        return (
          <>
            <rect x="88" y="34" width="184" height="182" rx="14" fill="#ddd5c4" stroke={INK} strokeWidth="3" />
            <rect x="100" y="46" width="76" height="76" rx="8" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <path d="M184 46 H256 V162 H222 V80 H184 Z" fill={SAGE} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <rect x="100" y="130" width="114" height="36" rx="8" fill={AMBER} stroke={INK} strokeWidth="2.4" />
            <rect x="100" y="172" width="156" height="32" rx="8" fill={BLUE} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 23: // Missing Piece
        return (
          <>
            <g transform="translate(88, 34)">
              <rect width="184" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
              {[0, 1, 2].map((r) =>
                [0, 1, 2].map((c) => {
                  const miss = r === 2 && c === 2;
                  return (
                    <g key={`${r}-${c}`} transform={`translate(${14 + c * 54}, ${14 + r * 54})`}>
                      <rect width="46" height="46" rx="8" fill={miss ? '#f7e5b7' : '#eae4d7'} stroke={miss ? CORAL : INK} strokeWidth="2.2" strokeDasharray={miss ? '4 3' : undefined} />
                      {miss ? (
                        <text x="23" y="31" textAnchor="middle" fill={CORAL} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="24">?</text>
                      ) : (
                        <circle cx="23" cy="23" r={8 + (r + c) * 2} fill={c === 0 ? BLUE : c === 1 ? SAGE : AMBER} />
                      )}
                    </g>
                  );
                }),
              )}
            </g>
          </>
        );

      case 24: // Rotate & Fit
        return (
          <>
            <g transform="translate(86, 36)">
              {[0, 1, 2].map((r) =>
                [0, 1, 2].map((c) => {
                  const tilted = (r + c) % 2 === 1;
                  return (
                    <g key={`${r}-${c}`} transform={`translate(${c * 64 + 28}, ${r * 60 + 26}) rotate(${tilted ? 90 : 0})`}>
                      <rect x="-22" y="-22" width="44" height="44" rx="8" fill={tilted ? AMBER_SOFT : SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
                      <path d="M0 12 V-12 M-8 -4 L0 -12 L8 -4" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                  );
                }),
              )}
            </g>
          </>
        );

      case 25: // Memory Match
        return (
          <>
            <g transform="translate(56, 34)">
              {[0, 1, 2].map((c) =>
                [0, 1].map((r) => {
                  const open = (r === 0 && c === 1) || (r === 1 && c === 0);
                  return (
                    <g key={`${r}-${c}`} transform={`translate(${c * 88}, ${r * 96})`}>
                      <rect width="74" height="84" rx="10" fill={open ? CREAM : BLUE} stroke={INK} strokeWidth="2.6" />
                      {open ? (
                        <polygon points="37,18 56,56 18,56" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
                      ) : (
                        <circle cx="37" cy="42" r="14" fill="none" stroke={CREAM} strokeWidth="2.5" strokeDasharray="4 4" />
                      )}
                    </g>
                  );
                }),
              )}
            </g>
          </>
        );

      case 26: // Number Order
        return (
          <>
            <g transform="translate(96, 36)">
              {[
                ['1', SAGE_SOFT],
                ['2', SAGE_SOFT],
                ['5', AMBER_SOFT],
                ['4', CREAM],
                ['3', CORAL_SOFT],
                ['6', CREAM],
                ['7', CREAM],
                ['8', CREAM],
                ['9', CREAM],
              ].map(([t, col], i) => (
                <g key={i} transform={`translate(${(i % 3) * 58}, ${Math.floor(i / 3) * 58})`}>
                  <rect width="50" height="50" rx="10" fill={col as string} stroke={INK} strokeWidth="2.5" />
                  <text x="25" y="33" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="22">{t}</text>
                </g>
              ))}
              <path d="M140 24 Q176 54 96 86" stroke={CORAL} strokeWidth="3" strokeDasharray="4 4" fill="none" />
            </g>
          </>
        );

      case 27: // Mini Maze
        return (
          <>
            <g transform="translate(86, 32)">
              <rect width="188" height="186" rx="12" fill={CREAM} stroke={INK} strokeWidth="3.2" />
              <path d="M0 46 H132 M188 94 H54 M0 140 H126 M54 0 V46 M132 94 V186" stroke={INK} strokeWidth="8" strokeLinecap="round" />
              <circle cx="24" cy="24" r="11" fill={BLUE} stroke={INK} strokeWidth="2.2" />
              <rect x="148" y="150" width="26" height="26" rx="6" fill={SAGE} stroke={INK} strokeWidth="2.2" />
            </g>
          </>
        );

      case 28: // Color Crush
        return (
          <>
            <g transform="translate(94, 34)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => {
                  const cluster = (r === 1 && (c === 1 || c === 2)) || (r === 2 && c === 1);
                  const col = cluster ? CORAL : (r + c) % 2 === 0 ? BLUE_SOFT : AMBER_SOFT;
                  return <rect key={`${r}-${c}`} x={c * 44} y={r * 44} width="38" height="38" rx="7" fill={col} stroke={cluster ? '#fff' : INK} strokeWidth={cluster ? 3 : 2.2} />;
                }),
              )}
            </g>
            <SparkStar x={158} y={96} size={9} fill="#fff" />
          </>
        );

      case 29: // Size Matters
        return (
          <>
            {[
              [96, 80, 18],
              [180, 80, 18],
              [264, 80, 18],
              [96, 166, 18],
              [180, 166, 28],
              [264, 166, 18],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill={i === 4 ? CORAL : BLUE_SOFT} stroke={INK} strokeWidth="2.8" />
            ))}
            <circle cx="180" cy="166" r="35" fill="none" stroke={CORAL} strokeWidth="2.5" strokeDasharray="5 4" />
          </>
        );

      case 30: // Ball Path
        return (
          <>
            <rect x="64" y="34" width="232" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <path d="M84 74 H172 V174 H258" stroke={BLUE} strokeWidth="4" strokeDasharray="7 5" fill="none" />
            <line x1="156" y1="58" x2="188" y2="90" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <line x1="156" y1="190" x2="188" y2="158" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <circle cx="88" cy="74" r="13" fill={CORAL} stroke={INK} strokeWidth="2.5" />
            <rect x="252" y="156" width="28" height="32" rx="6" fill={SAGE} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 31: // Pipe Puzzle
        return (
          <>
            <rect x="74" y="34" width="212" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <path d="M74 82 H152 V166 H286" stroke={BLUE} strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M74 82 H152 V166 H286" stroke="#b6e2ff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="152" cy="82" r="14" fill={SLATE} stroke={INK} strokeWidth="2.4" />
            <circle cx="152" cy="166" r="14" fill={SLATE} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 32: // Perfect Fit
        return (
          <>
            <g transform="translate(134, 34)">
              <rect width="92" height="86" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.8" />
              <polygon points="46,16 74,66 18,66" fill="#d9d3c6" stroke={INK} strokeWidth="2.4" strokeDasharray="5 4" />
            </g>
            <g transform="translate(54, 146)">
              <rect width="74" height="68" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.4" />
              <circle cx="37" cy="34" r="18" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.2" />
            </g>
            <g transform="translate(143, 146)">
              <rect width="74" height="68" rx="10" fill={CREAM} stroke={SAGE} strokeWidth="3.2" />
              <polygon points="37,16 58,52 16,52" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            </g>
            <g transform="translate(232, 146)">
              <rect width="74" height="68" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.4" />
              <rect x="20" y="18" width="34" height="32" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.2" />
            </g>
          </>
        );

      case 33: // Flip Finder
        return (
          <>
            <g transform="translate(74, 40)">
              {[0, 1, 2].map((r) =>
                [0, 1, 2].map((c) => {
                  const flipped = r === 1 && c === 2;
                  return (
                    <g key={`${r}-${c}`} transform={`translate(${c * 74 + 32}, ${r * 58 + 26}) rotate(${flipped ? 180 : 0})`}>
                      <rect x="-26" y="-22" width="52" height="44" rx="9" fill={flipped ? CORAL_SOFT : CREAM} stroke={INK} strokeWidth="2.4" />
                      <path d="M-12 0 H12 M4 -8 L12 0 L4 8" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                  );
                }),
              )}
            </g>
          </>
        );

      case 34: // Mirror Match
        return (
          <>
            <g transform="translate(56, 40)">
              <rect width="248" height="170" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
              <line x1="124" y1="6" x2="124" y2="164" stroke={CORAL} strokeWidth="3" strokeDasharray="6 4" />
              {[0, 1, 2].map((r) =>
                [0, 1].map((c) => {
                  const on = (r === 0 && c === 1) || r === 1 || (r === 2 && c === 1);
                  return (
                    <g key={`${r}-${c}`}>
                      <rect x={22 + c * 44} y={24 + r * 44} width="38" height="38" rx="6" fill={on ? CORAL : '#eae4d7'} stroke={INK} strokeWidth="2" />
                      <rect x={188 - c * 44} y={24 + r * 44} width="38" height="38" rx="6" fill={on ? CORAL_SOFT : '#eae4d7'} stroke={INK} strokeWidth="2" strokeDasharray={on ? '4 3' : undefined} />
                    </g>
                  );
                }),
              )}
            </g>
          </>
        );

      case 35: // Color Spectrum
        return (
          <>
            <rect x="40" y="76" width="280" height="98" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            {['#e04626', '#eb7a44', '#f2aa5c', '#f5cf7e', '#8cb5a4'].map((c, i) => (
              <rect key={c} x={54 + i * 52} y="92" width="44" height="66" rx="8" fill={c} stroke={INK} strokeWidth="2.4" />
            ))}
            <path d="M124 56 Q168 38 212 56" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" />
          </>
        );

      case 36: // Spot the Mistake
        return (
          <>
            <g transform="translate(56, 36)">
              <rect width="248" height="178" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
              {[
                ['4 + 7 = 11', false, 48],
                ['8 × 3 = 24', false, 94],
                ['9 + 6 = 17', true, 140],
              ].map(([txt, wrong, y], i) => (
                <g key={i}>
                  <rect x="20" y={(y as number) - 26} width="208" height="36" rx="8" fill={wrong ? '#fde2dc' : '#e6f2ea'} stroke={wrong ? CORAL : SAGE} strokeWidth="2.2" />
                  <text x="114" y={y as number} textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">{txt}</text>
                  <text x="204" y={y as number} textAnchor="middle" fill={wrong ? CORAL : SAGE} fontWeight="700" fontSize="18">{wrong ? '✕' : '✓'}</text>
                </g>
              ))}
            </g>
          </>
        );

      case 37: // Shape Builder
        return (
          <>
            {/* House target + loose geometric parts */}
            <g transform="translate(132, 34)">
              <polygon points="48,4 92,42 4,42" fill={CORAL} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <rect x="16" y="42" width="64" height="58" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" />
            </g>
            <g transform="translate(58, 154)">
              <polygon points="24,0 48,42 0,42" fill={CORAL} stroke={INK} strokeWidth="2.4" />
              <rect x="76" y="4" width="40" height="40" rx="4" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
              <circle cx="166" cy="24" r="20" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
              <rect x="208" y="8" width="44" height="30" rx="4" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
            </g>
          </>
        );

      case 38: // No Crossing
        return (
          <>
            <rect x="52" y="34" width="256" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <line x1="92" y1="68" x2="268" y2="178" stroke={CORAL} strokeWidth="4" />
            <line x1="268" y1="68" x2="92" y2="178" stroke={CORAL} strokeWidth="4" />
            <line x1="92" y1="68" x2="268" y2="68" stroke={SAGE} strokeWidth="4" />
            <line x1="92" y1="178" x2="268" y2="178" stroke={SAGE} strokeWidth="4" />
            {[
              [92, 68],
              [268, 68],
              [92, 178],
              [268, 178],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="13" fill={BLUE} stroke={INK} strokeWidth="2.6" />
            ))}
          </>
        );

      case 39: // Math Minute
        return (
          <>
            <rect x="54" y="30" width="252" height="106" rx="14" fill={SAGE} stroke={INK} strokeWidth="3" />
            <text x="180" y="96" textAnchor="middle" fill={CREAM} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="36">7 × 8 = ?</text>
            {[
              ['54', CREAM],
              ['56', AMBER_SOFT],
              ['48', CREAM],
              ['64', CREAM],
            ].map(([n, bg], i) => (
              <g key={i} transform={`translate(${54 + i * 65}, 154)`}>
                <rect width="56" height="46" rx="10" fill={bg as string} stroke={INK} strokeWidth="2.4" />
                <text x="28" y="30" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">{n}</text>
              </g>
            ))}
          </>
        );

      case 40: // Shadow Guess
        return (
          <>
            <rect x="122" y="28" width="116" height="106" rx="14" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <path d="M180 42 L150 72 H158 V112 H202 V72 H210 Z" fill={INK} />
            <g transform="translate(64, 152)">
              {['Ngôi nhà', 'Cây thông', 'Tên lửa'].map((lbl, i) => (
                <g key={lbl} transform={`translate(${i * 80}, 0)`}>
                  <rect width="74" height="44" rx="9" fill={i === 0 ? SAGE_SOFT : CREAM} stroke={INK} strokeWidth="2.4" />
                  <text x="37" y="27" textAnchor="middle" fill={INK} fontFamily="Be Vietnam Pro, sans-serif" fontWeight="700" fontSize="11">{lbl}</text>
                </g>
              ))}
            </g>
          </>
        );

      case 41: // Tiny Pong
        return (
          <>
            <rect x="46" y="38" width="268" height="174" rx="14" fill={SLATE} stroke={INK} strokeWidth="3" />
            <line x1="180" y1="48" x2="180" y2="202" stroke={CREAM} strokeWidth="3" strokeDasharray="7 7" opacity="0.5" />
            <rect x="64" y="78" width="12" height="62" rx="6" fill={CORAL} stroke={INK} strokeWidth="2" />
            <rect x="284" y="114" width="12" height="62" rx="6" fill={BLUE_SOFT} stroke={INK} strokeWidth="2" />
            <circle cx="196" cy="112" r="12" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 42: // Sky Hopper
        return (
          <>
            <rect x="198" y="0" width="44" height="72" fill={TEAL} stroke={INK} strokeWidth="2.6" />
            <rect x="192" y="60" width="56" height="16" rx="3" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
            <rect x="198" y="162" width="44" height="88" fill={TEAL} stroke={INK} strokeWidth="2.6" />
            <rect x="192" y="162" width="56" height="16" rx="3" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
            <circle cx="220" cy="118" r="13" fill="#f7c844" stroke={INK} strokeWidth="2.4" />
            <g transform="translate(96, 122) rotate(-14)">
              <circle r="21" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.8" />
              <circle cx="8" cy="-4" r="5" fill="#fff" stroke={INK} strokeWidth="1.8" />
              <polygon points="18,-2 31,3 18,9" fill={AMBER} stroke={INK} strokeWidth="2" />
            </g>
          </>
        );

      case 43: // Brick Break
        return (
          <>
            <g transform="translate(52, 34)">
              {[0, 1, 2].map((r) =>
                [0, 1, 2, 3, 4].map((c) => (
                  <rect key={`${r}-${c}`} x={c * 52} y={r * 24} width="46" height="18" rx="4" fill={r === 0 ? CORAL : r === 1 ? AMBER : c === 2 ? '#8f98a3' : SAGE} stroke={INK} strokeWidth="2" />
                )),
              )}
            </g>
            <circle cx="176" cy="144" r="11" fill={CREAM} stroke={INK} strokeWidth="2.5" />
            <rect x="128" y="190" width="96" height="16" rx="8" fill={SLATE} stroke={INK} strokeWidth="2.6" />
            <rect x="128" y="190" width="16" height="16" rx="6" fill={BLUE_SOFT} stroke={INK} strokeWidth="2" />
            <rect x="208" y="190" width="16" height="16" rx="6" fill={BLUE_SOFT} stroke={INK} strokeWidth="2" />
          </>
        );

      case 44: // Little Snake
        return (
          <>
            <rect x="56" y="34" width="248" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <path d="M92 162 H176 V96 H128 V68 H212" stroke={INK} strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M92 162 H176 V96 H128 V68 H212" stroke={BLUE} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="256" cy="68" r="13" fill={CORAL} stroke={INK} strokeWidth="2.5" />
          </>
        );

      case 45: // Dodge Dot
        return (
          <>
            <rect x="48" y="30" width="264" height="190" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <circle cx="180" cy="126" r="16" fill={BLUE} stroke={INK} strokeWidth="2.6" />
            {[
              [94, 72],
              [262, 74],
              [102, 180],
              [256, 174],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="13" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            ))}
            <path d="M108 82 L134 100 M246 86 L220 104" stroke={CORAL} strokeWidth="2.2" strokeDasharray="4 4" />
          </>
        );

      case 46: // Pocket Golf
        return (
          <>
            <ellipse cx="180" cy="138" rx="136" ry="74" fill="#77b887" stroke={INK} strokeWidth="3" />
            <ellipse cx="176" cy="172" rx="28" ry="14" fill="#ecd294" stroke={INK} strokeWidth="2" />
            <ellipse cx="254" cy="122" rx="14" ry="8" fill={INK} />
            <line x1="254" y1="36" x2="254" y2="122" stroke={INK} strokeWidth="3.5" />
            <polygon points="254,36 296,52 254,68" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M106 134 Q180 96 248 120" stroke={CREAM} strokeWidth="3" strokeDasharray="6 5" fill="none" />
            <circle cx="102" cy="136" r="11" fill="#fff" stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 47: // Hoop Shot
        return (
          <>
            <rect x="202" y="34" width="94" height="76" rx="8" fill={CREAM} stroke={INK} strokeWidth="3" />
            <rect x="228" y="64" width="42" height="32" fill="none" stroke={CORAL} strokeWidth="3" />
            <rect x="218" y="96" width="62" height="10" rx="5" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <path d="M224 106 L232 142 H266 L274 106" stroke={INK} strokeWidth="2.5" strokeDasharray="5 4" fill="none" />
            <path d="M74 176 Q142 36 244 88" stroke={AMBER} strokeWidth="3" strokeDasharray="6 5" fill="none" />
            <circle cx="76" cy="176" r="24" fill="#e87a2e" stroke={INK} strokeWidth="2.8" />
            <path d="M52 176 H100 M76 152 V200" stroke={INK} strokeWidth="2" />
          </>
        );

      case 48: // One Jump
        return (
          <>
            <line x1="24" y1="196" x2="336" y2="196" stroke={INK} strokeWidth="3.2" />
            <polygon points="164,196 184,154 204,196" fill={CORAL} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="244,196 264,154 284,196" fill={CORAL} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M74 176 Q150 64 218 134" stroke={BLUE} strokeWidth="3" strokeDasharray="6 5" fill="none" />
            <rect x="120" y="88" width="32" height="32" rx="6" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.8" transform="rotate(14 136 104)" />
          </>
        );

      case 49: // Star Blaster
        return (
          <>
            {/* Asteroids */}
            <polygon points="88,48 112,40 124,62 104,78 82,66" fill="#8b7d6b" stroke={CREAM} strokeWidth="2.4" />
            <polygon points="246,56 276,48 286,74 260,88 238,72" fill="#8b7d6b" stroke={CREAM} strokeWidth="2.4" />
            {/* Lasers */}
            <line x1="168" y1="100" x2="168" y2="148" stroke="#5ef0ff" strokeWidth="4" strokeLinecap="round" />
            <line x1="192" y1="100" x2="192" y2="148" stroke="#5ef0ff" strokeWidth="4" strokeLinecap="round" />
            {/* Ship */}
            <g transform="translate(180, 182)">
              <polygon points="0,-32 28,20 0,8 -28,20" fill={CREAM} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <circle cy="-6" r="7" fill={BLUE_SOFT} stroke={INK} strokeWidth="2" />
            </g>
          </>
        );

      case 50: // Falling Down
        return (
          <>
            <rect x="52" y="28" width="256" height="194" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <rect x="64" y="84" width="112" height="14" rx="5" fill={SLATE} />
            <rect x="224" y="84" width="72" height="14" rx="5" fill={SLATE} />
            <rect x="64" y="156" width="54" height="14" rx="5" fill={SLATE} />
            <rect x="166" y="156" width="130" height="14" rx="5" fill={SLATE} />
            <path d="M198 54 V134" stroke={CORAL} strokeWidth="3" strokeDasharray="5 4" />
            <circle cx="198" cy="114" r="14" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 51: // Mini Hockey
        return (
          <>
            <rect x="44" y="42" width="272" height="166" rx="22" fill="#e9f4fa" stroke={INK} strokeWidth="3" />
            <line x1="180" y1="42" x2="180" y2="208" stroke={CORAL} strokeWidth="3" />
            <circle cx="180" cy="125" r="28" fill="none" stroke={BLUE} strokeWidth="2.4" />
            <circle cx="96" cy="125" r="19" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <circle cx="264" cy="125" r="19" fill={BLUE} stroke={INK} strokeWidth="2.6" />
            <circle cx="164" cy="108" r="10" fill={INK} />
          </>
        );

      case 52: // Traffic Dash
        return (
          <>
            <rect x="86" y="20" width="188" height="210" rx="14" fill="#3a4552" stroke={INK} strokeWidth="3" />
            <line x1="148" y1="28" x2="148" y2="222" stroke={CREAM} strokeWidth="3" strokeDasharray="14 12" />
            <line x1="212" y1="28" x2="212" y2="222" stroke={CREAM} strokeWidth="3" strokeDasharray="14 12" />
            <rect x="98" y="44" width="38" height="58" rx="8" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <rect x="224" y="68" width="38" height="58" rx="8" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
            <rect x="161" y="142" width="38" height="62" rx="9" fill={CORAL} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 53: // Bounce Box
        return (
          <>
            <rect x="64" y="34" width="232" height="182" rx="14" fill="#182230" stroke={CREAM} strokeWidth="3" />
            <polyline points="96,178 164,74 260,132 192,188" stroke="#62d9ff" strokeWidth="3" strokeDasharray="5 4" fill="none" />
            <circle cx="164" cy="74" r="12" fill={AMBER_SOFT} />
            <circle cx="260" cy="132" r="12" fill={SAGE_SOFT} />
            <circle cx="192" cy="188" r="12" fill={CORAL} />
          </>
        );

      case 54: // Stair Jumper
        return (
          <>
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={56 + i * 56} y={176 - i * 34} width="72" height="20" rx="6" fill={i === 2 ? CORAL : SAGE} stroke={INK} strokeWidth="2.4" />
            ))}
            <circle cx="148" cy="112" r="15" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
            <path d="M148 92 Q178 58 202 82" stroke={INK} strokeWidth="2.4" strokeDasharray="4 4" fill="none" />
          </>
        );

      case 55: // Ring Flyer
        return (
          <>
            <ellipse cx="244" cy="118" rx="16" ry="44" fill="none" stroke={AMBER} strokeWidth="7" />
            <ellipse cx="164" cy="138" rx="14" ry="38" fill="none" stroke={BLUE} strokeWidth="6" />
            <g transform="translate(88, 128) rotate(-8)">
              <polygon points="-24,-10 28,0 -24,14 -12,2" fill={CREAM} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            </g>
          </>
        );

      case 56: // Target Pop
        return (
          <>
            {[
              [88, 66],
              [180, 56],
              [272, 74],
            ].map(([x, y], i) => (
              <g key={i} transform={`translate(${x}, ${y})`}>
                <circle r="24" fill={CREAM} stroke={INK} strokeWidth="2.4" />
                <circle r="14" fill={CORAL} />
                <circle r="5" fill={CREAM} />
              </g>
            ))}
            <line x1="180" y1="188" x2="180" y2="86" stroke={CORAL} strokeWidth="3" strokeDasharray="6 5" />
            <circle cx="180" cy="196" r="18" fill={SLATE} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 57: // Push Away
        return (
          <>
            <rect x="56" y="34" width="248" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <path d="M56 34 H146 L56 124 Z" fill={CORAL} opacity="0.75" />
            <circle cx="176" cy="126" r="16" fill={BLUE} stroke={INK} strokeWidth="2.6" />
            <rect x="122" y="88" width="16" height="58" rx="8" transform="rotate(-38 130 117)" fill={SAGE} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 58: // Keep It Up
        return (
          <>
            <circle cx="180" cy="84" r="28" fill="#f7c844" stroke={INK} strokeWidth="2.8" />
            <path d="M164 62 Q180 84 196 62" stroke={INK} strokeWidth="2" fill="none" />
            <path d="M180 120 V158" stroke={CORAL} strokeWidth="3" strokeDasharray="4 4" />
            <rect x="132" y="176" width="96" height="16" rx="8" fill={SAGE} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 59: // Slice Rush
        return (
          <>
            <g transform="translate(128, 108) rotate(-18)">
              <path d="M-24 0 A24 24 0 0 1 24 0 Z" fill={CORAL} stroke={INK} strokeWidth="2.5" />
              <path d="M-24 10 A24 24 0 0 0 24 10 Z" fill={CORAL} stroke={INK} strokeWidth="2.5" />
            </g>
            <g transform="translate(232, 134) rotate(16)">
              <rect x="-20" y="-22" width="40" height="18" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
              <rect x="-20" y="6" width="40" height="18" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            </g>
            <line x1="68" y1="184" x2="294" y2="56" stroke={CREAM} strokeWidth="7" strokeLinecap="round" />
            <line x1="68" y1="184" x2="294" y2="56" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
          </>
        );

      case 60: // One Screen Escape
        return (
          <>
            <rect x="46" y="34" width="268" height="182" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
            <rect x="128" y="34" width="16" height="106" fill={SLATE} />
            <rect x="218" y="110" width="16" height="106" fill={SLATE} />
            <rect x="168" y="76" width="24" height="24" rx="5" fill={CORAL} stroke={INK} strokeWidth="2" />
            <rect x="276" y="102" width="24" height="46" rx="5" fill={SAGE} stroke={INK} strokeWidth="2.4" />
            <circle cx="80" cy="126" r="13" fill={BLUE} stroke={INK} strokeWidth="2.4" />
            <path d="M98 126 Q142 186 268 126" stroke={BLUE} strokeWidth="2.5" strokeDasharray="5 4" fill="none" />
          </>
        );

      case 61: // Color Shift
        return (
          <>
            <rect x="64" y="54" width="110" height="144" rx="14" fill={CORAL} stroke={INK} strokeWidth="2.6" transform="rotate(-8 119 126)" />
            <rect x="126" y="50" width="110" height="144" rx="14" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
            <rect x="188" y="54" width="110" height="144" rx="14" fill={SAGE} stroke={INK} strokeWidth="2.6" transform="rotate(8 243 126)" />
          </>
        );

      case 62: // Color Oddity
        return (
          <>
            <g transform="translate(96, 44)">
              {[0, 1, 2].map((r) =>
                [0, 1, 2].map((c) => (
                  <rect key={`${r}-${c}`} x={c * 58} y={r * 58} width="50" height="50" rx="9" fill={r === 1 && c === 2 ? '#59b58e' : '#358868'} stroke={INK} strokeWidth="2.2" />
                )),
              )}
            </g>
          </>
        );

      case 63: // Mix It
        return (
          <>
            <circle cx="138" cy="114" r="48" fill={CORAL} opacity="0.88" stroke={INK} strokeWidth="2.6" />
            <circle cx="222" cy="114" r="48" fill={BLUE} opacity="0.85" stroke={INK} strokeWidth="2.6" />
            <rect x="80" y="182" width="200" height="16" rx="8" fill={CREAM} stroke={INK} strokeWidth="2.2" />
            <circle cx="180" cy="190" r="11" fill={VIOLET} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 64: // Light to Dark
        return (
          <>
            <g transform="translate(56, 56)">
              {['#c7e3f7', '#94c3ea', '#5c9cd3', '#3272ab', '#194978'].map((c, i) => (
                <rect key={c} x={i * 52} y="0" width="44" height="136" rx="9" fill={c} stroke={INK} strokeWidth="2.4" />
              ))}
            </g>
          </>
        );

      case 65: // Glow Chaser
        return (
          <>
            <path d="M56 172 Q128 84 188 134 T266 78" stroke={ROSE} strokeWidth="14" strokeLinecap="round" opacity="0.45" fill="none" />
            <circle cx="266" cy="78" r="20" fill="#ff7ad9" opacity="0.4" />
            <circle cx="266" cy="78" r="11" fill="#fff" />
          </>
        );

      case 66: // Ripple Touch
        return (
          <>
            <circle cx="180" cy="125" r="82" fill="none" stroke={BLUE} strokeWidth="2.5" opacity="0.35" />
            <circle cx="180" cy="125" r="56" fill="none" stroke={BLUE} strokeWidth="3" opacity="0.6" />
            <circle cx="180" cy="125" r="30" fill="none" stroke={CREAM} strokeWidth="3.5" />
            <circle cx="180" cy="125" r="8" fill={CREAM} stroke={INK} strokeWidth="2" />
          </>
        );

      case 67: // Circle Wave
        return (
          <>
            <circle cx="180" cy="125" r="84" fill="none" stroke={CORAL} strokeWidth="8" opacity="0.45" />
            <circle cx="180" cy="125" r="56" fill="none" stroke={AMBER} strokeWidth="8" opacity="0.7" />
            <circle cx="180" cy="125" r="28" fill={SAGE} stroke={INK} strokeWidth="2.8" />
          </>
        );

      case 68: // Color Eraser
        return (
          <>
            <g transform="translate(86, 40)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => {
                  const wiped = r + c < 3;
                  return <rect key={`${r}-${c}`} x={c * 48} y={r * 44} width="42" height="38" rx="6" fill={wiped ? '#fff' : [CORAL, AMBER, BLUE, SAGE][(r + c) % 4]} stroke={INK} strokeWidth="2" />;
                }),
              )}
            </g>
            <rect x="148" y="88" width="44" height="24" rx="5" transform="rotate(-24 170 100)" fill={CORAL_SOFT} stroke={INK} strokeWidth="2.6" />
          </>
        );

      case 69: // Beat the Color
        return (
          <>
            <rect x="114" y="24" width="132" height="32" rx="8" fill={SAGE} stroke={INK} strokeWidth="2.4" />
            <text x="180" y="45" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="13">CHỜ MÀU XANH</text>
            <circle cx="180" cy="138" r="56" fill={SAGE} stroke={INK} strokeWidth="3.2" />
            <SparkStar x={246} y={96} size={8} fill={AMBER} />
          </>
        );

      case 70: // Perfect Circles
        return (
          <>
            <circle cx="180" cy="125" r="78" fill={SLATE} stroke={INK} strokeWidth="2.6" />
            <circle cx="180" cy="125" r="56" fill={CORAL} stroke={INK} strokeWidth="2.6" />
            <circle cx="180" cy="125" r="36" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.6" />
            <circle cx="180" cy="125" r="16" fill={CREAM} stroke={INK} strokeWidth="2.4" />
          </>
        );

      case 71: // Firework Pop
        return (
          <>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => (
              <line
                key={deg}
                x1="180"
                y1="118"
                x2={180 + Math.cos((deg * Math.PI) / 180) * (54 + (i % 2) * 18)}
                y2={118 + Math.sin((deg * Math.PI) / 180) * (54 + (i % 2) * 18)}
                stroke={[CORAL, AMBER_SOFT, '#7be3ff', ROSE][i % 4]}
                strokeWidth="5"
                strokeLinecap="round"
              />
            ))}
            <circle cx="180" cy="118" r="9" fill="#fff" />
          </>
        );

      case 72: // Particle Play
        return (
          <>
            {[
              [84, 72, CORAL],
              [142, 114, AMBER],
              [172, 82, BLUE],
              [216, 132, SAGE],
              [254, 96, VIOLET],
              [118, 168, ROSE],
              [224, 178, TEAL],
            ].map(([x, y, c], i) => (
              <circle key={i} cx={x as number} cy={y as number} r={7 + (i % 3) * 3} fill={c as string} stroke={INK} strokeWidth="2" />
            ))}
            <path d="M96 150 Q176 92 246 112" stroke={INK} strokeWidth="2" strokeDasharray="4 4" fill="none" />
          </>
        );

      case 73: // Domino Effect
        return (
          <>
            {[0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                x={68 + i * 44}
                y="72"
                width="26"
                height="98"
                rx="6"
                fill={[CORAL, AMBER, SAGE, BLUE, VIOLET][i]}
                stroke={INK}
                strokeWidth="2.6"
                transform={`rotate(${i === 0 ? 28 : i === 1 ? 14 : 0} ${81 + i * 44} 170)`}
              />
            ))}
          </>
        );

      case 74: // Polygon Spin
        return (
          <>
            <circle cx="180" cy="125" r="76" fill="none" stroke={INK} strokeWidth="2" strokeDasharray="5 5" opacity="0.4" />
            <polygon points="180,58 232,82 244,138 208,184 152,184 116,138 128,82" fill={VIOLET_SOFT} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            <text x="180" y="132" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="22">7 CẠNH</text>
          </>
        );

      case 75: // Color Harmony
        return (
          <>
            <circle cx="180" cy="125" r="74" fill="none" stroke={INK} strokeWidth="14" opacity="0.15" />
            <circle cx="122" cy="108" r="34" fill={CORAL} stroke={INK} strokeWidth="2.8" />
            <circle cx="238" cy="142" r="34" fill={TEAL} stroke={INK} strokeWidth="2.8" />
            <line x1="154" y1="118" x2="206" y2="134" stroke={INK} strokeWidth="3" strokeDasharray="5 4" />
          </>
        );

      case 76: // Kaleido
        return (
          <>
            <g transform="translate(180, 125)">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => (
                <ellipse key={deg} rx="14" ry="56" fill={i % 2 === 0 ? ROSE : VIOLET_SOFT} opacity="0.78" stroke={INK} strokeWidth="2" transform={`rotate(${deg})`} />
              ))}
              <circle r="14" fill={CREAM} stroke={INK} strokeWidth="2.6" />
            </g>
          </>
        );

      case 77: // Bouncy Colors
        return (
          <>
            <rect x="64" y="34" width="232" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            {[
              [114, 92, 22, CORAL],
              [216, 78, 18, BLUE],
              [164, 152, 26, AMBER_SOFT],
              [244, 162, 16, SAGE],
            ].map(([x, y, r, c], i) => (
              <circle key={i} cx={x as number} cy={y as number} r={r as number} fill={c as string} stroke={INK} strokeWidth="2.6" />
            ))}
          </>
        );

      case 78: // Fill the Screen
        return (
          <>
            <g transform="translate(96, 36)">
              {[0, 1, 2, 3].map((r) =>
                [0, 1, 2, 3].map((c) => (
                  <rect key={`${r}-${c}`} x={c * 42} y={r * 42} width="38" height="38" rx="6" fill={r + c <= 3 ? CORAL : (r + c) % 2 === 0 ? BLUE_SOFT : AMBER_SOFT} stroke={INK} strokeWidth="2" />
                )),
              )}
            </g>
          </>
        );

      case 79: // Neon Draw
        return (
          <>
            <rect x="48" y="36" width="264" height="178" rx="14" fill="#131926" stroke={INK} strokeWidth="3" />
            <path d="M84 156 C126 56, 226 192, 276 82" stroke="#ff5eb3" strokeWidth="12" strokeLinecap="round" opacity="0.45" fill="none" />
            <path d="M84 156 C126 56, 226 192, 276 82" stroke="#72f2ff" strokeWidth="4" strokeLinecap="round" fill="none" />
          </>
        );

      case 80: // Shape Dissolve
        return (
          <>
            <polygon points="104,76 154,168 54,168" fill={SAGE} stroke={INK} strokeWidth="2.6" />
            <rect x="206" y="72" width="38" height="38" rx="4" fill={CORAL} stroke={INK} strokeWidth="2.4" />
            <rect x="258" y="92" width="16" height="16" rx="3" fill={CORAL_SOFT} stroke={INK} strokeWidth="2" />
            <rect x="234" y="132" width="14" height="14" rx="3" fill={AMBER} stroke={INK} strokeWidth="2" />
            <rect x="266" y="144" width="12" height="12" rx="3" fill={BLUE} stroke={INK} strokeWidth="2" />
          </>
        );

      case 81: // Heads or Tails
        return (
          <>
            <circle cx="180" cy="120" r="64" fill="#f5c644" stroke={INK} strokeWidth="3.2" />
            <circle cx="180" cy="120" r="48" fill="#e8b22c" stroke={INK} strokeWidth="2" />
            <text x="180" y="130" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="24">NGỬA</text>
            <path d="M96 90 A88 88 0 0 1 124 44" stroke={CORAL} strokeWidth="3" strokeLinecap="round" fill="none" />
          </>
        );

      case 82: // Dice Roll
        return (
          <>
            <g transform="translate(86, 68) rotate(-8)">
              <rect width="84" height="84" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
              {[
                [24, 24],
                [60, 24],
                [42, 42],
                [24, 60],
                [60, 60],
              ].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="7" fill={INK} />
              ))}
            </g>
            <g transform="translate(188, 86) rotate(10)">
              <rect width="84" height="84" rx="16" fill={CREAM} stroke={INK} strokeWidth="3" />
              {[
                [24, 24],
                [42, 42],
                [60, 60],
              ].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="7" fill={CORAL} />
              ))}
            </g>
          </>
        );

      case 83: // Lucky Wheel
        return (
          <>
            <g transform="translate(180, 128)">
              <circle r="76" fill={CREAM} stroke={INK} strokeWidth="3" />
              {[CORAL, AMBER_SOFT, SAGE_SOFT, BLUE_SOFT].map((c, i) => (
                <path key={c} d="M0 0 L0 -70 A70 70 0 0 1 70 0 Z" fill={c} stroke={INK} strokeWidth="2.4" transform={`rotate(${i * 90})`} />
              ))}
              <circle r="13" fill={CREAM} stroke={INK} strokeWidth="2.6" />
              <polygon points="0,-64 -10,-92 10,-92" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            </g>
          </>
        );

      case 84: // Pick One
        return (
          <>
            {[0, 1, 2, 3].map((i) => (
              <g key={i} transform={`translate(${44 + i * 70}, 62)`}>
                <rect width="60" height="122" rx="10" fill={i === 2 ? SAGE : CREAM} stroke={INK} strokeWidth="2.8" />
                <text x="30" y="72" textAnchor="middle" fill={i === 2 ? CREAM : INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize={i === 2 ? 15 : 28}>
                  {i === 2 ? 'TRÚNG!' : '?'}
                </text>
              </g>
            ))}
          </>
        );

      case 85: // Shape Generator
        return (
          <>
            <rect x="92" y="34" width="176" height="182" rx="12" fill={CREAM} stroke={INK} strokeWidth="3" />
            <rect x="112" y="54" width="84" height="102" rx="10" fill={BLUE_SOFT} />
            <circle cx="192" cy="112" r="40" fill={CORAL} opacity="0.9" />
            <polygon points="116,184 242,124 234,192" fill={AMBER_SOFT} />
          </>
        );

      case 86: // Mood Face
        return (
          <>
            <circle cx="180" cy="125" r="64" fill={AMBER_SOFT} stroke={INK} strokeWidth="3.2" />
            <circle cx="158" cy="112" r="7" fill={INK} />
            <line x1="194" y1="112" x2="214" y2="108" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <path d="M154 146 Q184 166 210 138" stroke={INK} strokeWidth="4.5" fill="none" strokeLinecap="round" />
          </>
        );

      case 87: // Random Palette
        return (
          <>
            <g transform="translate(46, 56)">
              {[CORAL, AMBER, SAGE, BLUE, VIOLET].map((c, i) => (
                <g key={c} transform={`translate(${i * 54}, 0)`}>
                  <rect width="48" height="136" rx="10" fill={c} stroke={INK} strokeWidth="2.4" />
                  <rect x="6" y="104" width="36" height="22" rx="4" fill={CREAM} />
                </g>
              ))}
            </g>
          </>
        );

      case 88: // Sound Button
        return (
          <>
            <g transform="translate(68, 56)">
              {[CORAL, SAGE, AMBER, BLUE, VIOLET, ROSE].map((c, i) => (
                <g key={c} transform={`translate(${(i % 3) * 78}, ${Math.floor(i / 3) * 74})`}>
                  <rect width="66" height="60" rx="10" fill={c} stroke={INK} strokeWidth="2.6" />
                  <circle cx="33" cy="30" r="10" fill={CREAM} stroke={INK} strokeWidth="2" />
                </g>
              ))}
            </g>
            <path d="M294 64 Q314 84 294 104" stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none" />
          </>
        );

      case 89: // More or Less
        return (
          <>
            <rect x="46" y="54" width="118" height="142" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <circle cx="84" cy="96" r="10" fill={CORAL} />
            <circle cx="124" cy="96" r="10" fill={CORAL} />
            <circle cx="84" cy="146" r="10" fill={CORAL} />
            <circle cx="124" cy="146" r="10" fill={CORAL} />
            <circle cx="104" cy="121" r="10" fill={CORAL} />
            <rect x="196" y="54" width="118" height="142" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <circle cx="236" cy="112" r="10" fill={BLUE} />
            <circle cx="274" cy="138" r="10" fill={BLUE} />
            <text x="180" y="132" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="26">&gt;</text>
          </>
        );

      case 90: // Biggest Wins
        return (
          <>
            <circle cx="84" cy="142" r="20" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
            <circle cx="156" cy="108" r="44" fill={CORAL} stroke={INK} strokeWidth="3" />
            <circle cx="256" cy="122" r="28" fill={AMBER_SOFT} stroke={INK} strokeWidth="2.4" />
            <circle cx="236" cy="182" r="16" fill={SAGE_SOFT} stroke={INK} strokeWidth="2.4" />
            <polygon points="142,56 156,42 170,56" fill={AMBER} stroke={INK} strokeWidth="2" />
          </>
        );

      case 91: // Arrow Guess
        return (
          <>
            <rect x="128" y="34" width="104" height="96" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            <path d="M152 82 H206 M186 62 L206 82 L186 102" stroke={CORAL} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            {['↑', '↓', '←', '→'].map((a, i) => (
              <g key={a} transform={`translate(${66 + i * 60}, 158)`}>
                <rect width="48" height="44" rx="9" fill={i === 3 ? SAGE_SOFT : CREAM} stroke={INK} strokeWidth="2.4" />
                <text x="24" y="30" textAnchor="middle" fill={INK} fontWeight="700" fontSize="22">{a}</text>
              </g>
            ))}
          </>
        );

      case 92: // Mystery Button
        return (
          <>
            <ellipse cx="180" cy="156" rx="78" ry="26" fill={SLATE} stroke={INK} strokeWidth="3" />
            <path d="M122 152 V120 A58 22 0 0 1 238 120 V152 A58 22 0 0 1 122 152 Z" fill={VIOLET} stroke={INK} strokeWidth="3" />
            <ellipse cx="180" cy="120" rx="58" ry="22" fill={VIOLET_SOFT} stroke={INK} strokeWidth="3" />
            <text x="180" y="128" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="22">?</text>
            <SparkStar x={108} y={66} size={8} fill={CORAL} />
            <SparkStar x={252} y={70} size={9} fill={AMBER} />
          </>
        );

      case 93: // Weird Shapes
        return (
          <>
            <path d="M124 68 C168 38, 246 66, 238 124 C232 178, 262 184, 198 194 C138 202, 92 174, 108 134 C122 102, 86 92, 124 68 Z" fill={CORAL_SOFT} stroke={INK} strokeWidth="3.2" />
            <circle cx="158" cy="116" r="6" fill={INK} />
            <circle cx="192" cy="116" r="6" fill={INK} />
          </>
        );

      case 94: // Count It
        return (
          <>
            <rect x="64" y="34" width="232" height="126" rx="14" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            {[
              [106, 72],
              [158, 62],
              [224, 78],
              [126, 120],
              [194, 124],
              [254, 114],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="13" fill={i % 2 === 0 ? CORAL : BLUE} stroke={INK} strokeWidth="2.2" />
            ))}
            {['5', '6', '7'].map((n, i) => (
              <g key={n} transform={`translate(${94 + i * 60}, 174)`}>
                <rect width="50" height="38" rx="8" fill={i === 1 ? AMBER_SOFT : CREAM} stroke={INK} strokeWidth="2.4" />
                <text x="25" y="25" textAnchor="middle" fill={INK} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="18">{n}</text>
              </g>
            ))}
          </>
        );

      case 95: // Motion Spot
        return (
          <>
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} cx={74 + i * 52} cy="96" r="16" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.4" />
            ))}
            <circle cx="180" cy="168" r="19" fill={CORAL} stroke={INK} strokeWidth="2.8" />
            <path d="M148 168 Q180 132 212 168" stroke={CORAL} strokeWidth="2.5" strokeDasharray="4 4" fill="none" />
          </>
        );

      case 96: // Yes or No
        return (
          <>
            <rect x="66" y="42" width="104" height="156" rx="14" fill={SAGE} stroke={INK} strokeWidth="3" transform="rotate(-6 118 120)" />
            <text x="118" y="130" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="24" transform="rotate(-6 118 120)">CÓ!</text>
            <rect x="190" y="46" width="104" height="156" rx="14" fill={CORAL} stroke={INK} strokeWidth="3" transform="rotate(6 242 124)" />
            <text x="242" y="134" textAnchor="middle" fill={CREAM} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="20" transform="rotate(6 242 124)">KHÔNG</text>
          </>
        );

      case 97: // Silhouette
        return (
          <>
            <rect x="108" y="30" width="144" height="130" rx="14" fill={CREAM} stroke={INK} strokeWidth="2.8" />
            <path d="M138 140 L138 72 L156 94 L204 94 L222 72 L222 140 Q180 156 138 140 Z" fill={INK} />
            <text x="180" y="198" textAnchor="middle" fill={INK} fontFamily="Bricolage Grotesque, sans-serif" fontWeight="700" fontSize="14">CON GÌ ĐÂY?</text>
          </>
        );

      case 98: // Face Factory
        return (
          <>
            <circle cx="180" cy="134" r="56" fill="#f7cf79" stroke={INK} strokeWidth="3" />
            {/* Top hat */}
            <rect x="148" y="38" width="64" height="44" rx="6" fill={SLATE} stroke={INK} strokeWidth="2.6" />
            <rect x="132" y="76" width="96" height="10" rx="5" fill={SLATE} stroke={INK} strokeWidth="2.6" />
            {/* Sunglasses */}
            <rect x="140" y="114" width="34" height="22" rx="5" fill={INK} />
            <rect x="186" y="114" width="34" height="22" rx="5" fill={INK} />
            <line x1="174" y1="124" x2="186" y2="124" stroke={INK} strokeWidth="3" />
            <path d="M162 158 Q180 172 198 158" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
          </>
        );

      case 99: // Pattern Pop
        return (
          <>
            <rect x="64" y="34" width="232" height="182" rx="14" fill={CREAM} stroke={INK} strokeWidth="3" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <circle key={`${r}-${c}`} cx={102 + c * 52} cy={72 + r * 52} r={(r + c) % 2 === 0 ? 15 : 8} fill={[CORAL, AMBER, SAGE, BLUE][(r + c) % 4]} stroke={INK} strokeWidth="2" />
              )),
            )}
          </>
        );

      case 100: // Surprise Me
      default:
        return (
          <>
            <circle cx="180" cy="125" r="64" fill={AMBER_SOFT} stroke={INK} strokeWidth="3" />
            <text x="180" y="138" textAnchor="middle" fill={CORAL} fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="34">100!</text>
            <SparkStar x={86} y={64} size={9} fill={CORAL} />
            <SparkStar x={274} y={68} size={8} fill={BLUE} />
            <SparkStar x={96} y={188} size={7} fill={SAGE} />
            <SparkStar x={266} y={182} size={9} fill={VIOLET} />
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
