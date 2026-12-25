import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';

interface PackProps extends MiniGameProps {
  num: number;
}

const BRUSHES = ['#e04626', '#2d6a54', '#d99b26', '#2e6fa8', '#7c55a8', '#1a1917'];
const W = 480;
const H = 290;

const CONSTELLATION_PTS = [
  {x: 90, y: 205},
  {x: 155, y: 120},
  {x: 235, y: 150},
  {x: 300, y: 78},
  {x: 375, y: 145},
  {x: 410, y: 215},
];

const CONNECT8_PTS = [
  {x: 240, y: 42},
  {x: 325, y: 76},
  {x: 356, y: 155},
  {x: 315, y: 226},
  {x: 240, y: 250},
  {x: 165, y: 226},
  {x: 124, y: 155},
  {x: 155, y: 76},
];

const ONE_LINE_NODES = [
  {x: 160, y: 220},
  {x: 320, y: 220},
  {x: 320, y: 125},
  {x: 240, y: 60},
  {x: 160, y: 125},
];

function floodPixelFill(grid: string[], startIdx: number, newColor: string): string[] {
  const size = 6;
  const target = grid[startIdx];
  if (target === newColor) return grid;
  const next = [...grid];
  const stack = [startIdx];
  const seen = new Set<number>([startIdx]);
  while (stack.length > 0) {
    const idx = stack.pop()!;
    next[idx] = newColor;
    const r = Math.floor(idx / size);
    const c = idx % size;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      const ni = nr * size + nc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size && !seen.has(ni) && grid[ni] === target) {
        seen.add(ni);
        stack.push(ni);
      }
    }
  }
  return next;
}

export function DrawingPack({num, muted, onScore, onPlayStart}: PackProps) {
  const [score, setScore] = useState(0);
  const [color, setColor] = useState(BRUSHES[0]);
  const [pixels, setPixels] = useState<string[]>(() => Array(num === 172 || num === 180 ? 36 : 64).fill('#faf8f3'));
  const [circleScore, setCircleScore] = useState<number | null>(null);
  const [doodleSeed, setDoodleSeed] = useState(1);
  const [connectStep, setConnectStep] = useState(0);
  const [oneLineVisited, setOneLineVisited] = useState<number[]>([]);
  const [erasePct, setErasePct] = useState(0);
  const [blocks, setBlocks] = useState(() =>
    Array.from({length: 6}, (_, i) => ({
      id: i,
      color: BRUSHES[i % 5],
      cut: false,
      angle: 0,
    })),
  );
  const [tracePtr, setTracePtr] = useState<{x: number; y: number} | null>(null);
  const tracingRef = useRef(false);
  const [slashTrail, setSlashTrail] = useState<Array<{x: number; y: number}>>([]);
  const slashingRef = useRef(false);
  const [doodleKnots, setDoodleKnots] = useState<Array<{x1: number; y1: number; cx: number; cy: number; x2: number; y2: number}>>(() =>
    Array.from({length: 5}, (_, i) => ({
      x1: 30 + i * 22,
      y1: 40 + ((29 + i * 41) % 120),
      cx: 120 + i * 36,
      cy: 20 + ((53 + i * 23) % 180),
      x2: 230 + i * 24,
      y2: 60 + ((17 + i * 37) % 120),
    })),
  );
  const doodleDragIdxRef = useRef<number | null>(null);
  const pixelGridRef = useRef<HTMLDivElement | null>(null);
  const pixelDownRef = useRef(false);
  const lastPixelIdxRef = useRef<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const downRef = useRef(false);
  const ptsRef = useRef<Array<{x: number; y: number}>>([]);
  const lineStartRef = useRef<{x: number; y: number; snap: ImageData | null} | null>(null);
  const hasDraggedLineRef = useRef(false);
  const eraseMaskRef = useRef<Set<string>>(new Set());
  const startedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const defer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const bump = useCallback(
    (val = 1, absolute = false) => {
      if (!startedRef.current) {
        startedRef.current = true;
        onPlayStart();
      }
      setScore((s) => {
        const next = absolute ? val : s + val;
        onScore(next, 'higher');
        return next;
      });
    },
    [onPlayStart, onScore],
  );

  const isPixelMode = num === 163 || num === 172 || num === 176 || num === 180;

  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    eraseMaskRef.current.clear();
    setErasePct(0);

    if (num === 171) {
      // Gray scratch coating over hidden SVG sunset artwork underneath!
      ctx.globalCompositeOperation = 'source-over';
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#bdb9b1');
      grad.addColorStop(1, '#9d9890');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    } else if (num === 164) {
      ctx.fillStyle = '#161f2e';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(120,232,255,0.28)';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(60, 145);
      ctx.bezierCurveTo(160, 35, 320, 255, 420, 145);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = '#faf8f3';
      ctx.fillRect(0, 0, W, H);
      if (num === 168) {
        ctx.strokeStyle = 'rgba(26,25,23,0.16)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(W / 2, 0);
        ctx.lineTo(W / 2, H);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (num === 162) {
        ctx.strokeStyle = 'rgba(26,25,23,0.18)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(W / 2 - 10, H / 2);
        ctx.lineTo(W / 2 + 10, H / 2);
        ctx.moveTo(W / 2, H / 2 - 10);
        ctx.lineTo(W / 2, H / 2 + 10);
        ctx.stroke();
      }
    }
    setCircleScore(null);
  }, [num]);

  useEffect(() => {
    if (!isPixelMode && ![161, 165, 177, 178, 179].includes(num)) {
      initCanvas();
    }
  }, [initCanvas, isPixelMode, num]);

  const handleDraw = (clientX: number, clientY: number, isStart: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    const y = ((clientY - rect.top) / rect.height) * H;

    if (num === 170) {
      if (isStart) {
        hasDraggedLineRef.current = false;
        lineStartRef.current = {x, y, snap: ctx.getImageData(0, 0, W, H)};
      } else if (lineStartRef.current?.snap) {
        if (Math.hypot(x - lineStartRef.current.x, y - lineStartRef.current.y) > 6) {
          hasDraggedLineRef.current = true;
        }
        ctx.putImageData(lineStartRef.current.snap, 0, 0);
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lineStartRef.current.x, lineStartRef.current.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      return;
    }

    if (isStart) {
      ptsRef.current = [{x, y}];
      if (num === 166) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 8 + Math.random() * 6, 0, Math.PI * 2);
        ctx.fill();
        playSound('pop', muted);
        bump(1);
        return;
      }
      if (num === 169) {
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.28;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(x + (Math.random() - 0.5) * 26, y + (Math.random() - 0.5) * 26, 16 + Math.random() * 20, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        playSound('pop', muted);
        bump(1);
        return;
      }
      if (num === 175) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, 14 + Math.random() * 24, 0, Math.PI * 2);
        ctx.stroke();
        playSound('pop', muted);
        bump(1);
        return;
      }
    }

    const prev = ptsRef.current[ptsRef.current.length - 1] || {x, y};
    ptsRef.current.push({x, y});

    // 171: true destination-out scratch eraser!
    if (num === 171) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      const gx = Math.floor(x / 32);
      const gy = Math.floor(y / 29);
      eraseMaskRef.current.add(`${gx},${gy}`);
      const pct = Math.min(100, Math.round((eraseMaskRef.current.size / 150) * 100));
      setErasePct(pct);
      bump(pct, true);
      return;
    }

    // 167: Shape Scribble (stamp colorful triangles, circles, squares!)
    if (num === 167) {
      if (Math.hypot(x - prev.x, y - prev.y) < 16 && !isStart) return;
      ctx.fillStyle = BRUSHES[Math.floor(Math.random() * 5)];
      const kind = Math.floor(Math.random() * 3);
      if (kind === 0) {
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 1) {
        ctx.fillRect(x - 10, y - 10, 20, 20);
      } else {
        ctx.beginPath();
        ctx.moveTo(x, y - 12);
        ctx.lineTo(x + 12, y + 10);
        ctx.lineTo(x - 12, y + 10);
        ctx.closePath();
        ctx.fill();
      }
      return;
    }

    // 174: Wave Maker (sine-ribbon wave!)
    if (num === 174) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      const wy = y + Math.sin(x * 0.14) * 14;
      const pwy = prev.y + Math.sin(prev.x * 0.14) * 14;
      ctx.beginPath();
      ctx.moveTo(prev.x, pwy);
      ctx.lineTo(x, wy);
      ctx.stroke();
      return;
    }

    // 164: Neon Trace (with glowing shadowBlur!)
    if (num === 164) {
      ctx.save();
      ctx.strokeStyle = '#78e8ff';
      ctx.shadowColor = '#78e8ff';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(x, y);
    ctx.stroke();

    if (num === 168) {
      ctx.beginPath();
      ctx.moveTo(W - prev.x, prev.y);
      ctx.lineTo(W - x, y);
      ctx.stroke();
    }
  };

  const finishStroke = () => {
    downRef.current = false;
    lineStartRef.current = null;
    if (num === 170 && hasDraggedLineRef.current) {
      hasDraggedLineRef.current = false;
      playSound('pop', muted);
      bump(1);
    } else if (num === 162 && ptsRef.current.length > 12) {
      const pts = ptsRef.current;
      const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      const radii = pts.map((p) => Math.hypot(p.x - cx, p.y - cy));
      const avg = radii.reduce((s, r) => s + r, 0) / radii.length;
      const variance = radii.reduce((s, r) => s + Math.abs(r - avg), 0) / radii.length;
      const pct = Math.max(0, Math.min(100, Math.round((1 - variance / Math.max(20, avg)) * 100)));
      setCircleScore(pct);
      bump(pct, true);
      playSound('win', muted);
    } else if (ptsRef.current.length > 2 && num !== 171) {
      bump(1);
    }
    ptsRef.current = [];
  };

  const header = (
    <div className="w-full flex flex-wrap items-center justify-between gap-2 text-sm mb-3">
      <div className="flex items-center gap-1.5">
        {BRUSHES.map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => setColor(b)}
            style={{backgroundColor: b}}
            className={`w-6 h-6 rounded-full border-2 cursor-pointer ${color === b ? 'border-ink scale-110' : 'border-black/20'}`}
          />
        ))}
      </div>
      <div className="flex items-center gap-3 text-ink-muted tabular-nums">
        <span>
          {num === 162 && circleScore !== null
            ? `Độ tròn: ${circleScore}%`
            : num === 171
              ? `Đã xóa: ${erasePct}%`
              : `Điểm: ${score}`}
        </span>
        <button
          type="button"
          onClick={() => {
            setPixels(Array(num === 172 || num === 180 ? 36 : 64).fill('#faf8f3'));
            initCanvas();
            setDoodleSeed((s) => {
              const ns = s + 1;
              setDoodleKnots(
                Array.from({length: 5}, (_, i) => ({
                  x1: 30 + i * 22,
                  y1: 40 + ((ns * 29 + i * 41) % 120),
                  cx: 120 + i * 36,
                  cy: 20 + ((ns * 53 + i * 23) % 180),
                  x2: 230 + i * 24,
                  y2: 60 + ((ns * 17 + i * 37) % 120),
                })),
              );
              return ns;
            });
            setConnectStep(0);
            setOneLineVisited([]);
            setBlocks(Array.from({length: 6}, (_, i) => ({id: i, color: BRUSHES[i % 5], cut: false, angle: 0})));
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Làm mới
        </button>
      </div>
    </div>
  );

  // 161: One Line (continuous finger-drag tracing connecting all 5 nodes!)
  if (num === 161) {
    const toPt = (clientX: number, clientY: number, svg: SVGSVGElement) => {
      const r = svg.getBoundingClientRect();
      return {x: ((clientX - r.left) / r.width) * W, y: ((clientY - r.top) / r.height) * H};
    };
    const tryVisit = (pt: {x: number; y: number}) => {
      ONE_LINE_NODES.forEach((node, idx) => {
        if (Math.hypot(pt.x - node.x, pt.y - node.y) < 26) {
          setOneLineVisited((prev) => {
            if (prev.includes(idx)) return prev;
            const next = [...prev, idx];
            playSound('pop', muted);
            if (next.length === ONE_LINE_NODES.length) {
              playSound('win', muted);
              bump(1);
              defer(() => setOneLineVisited([]), 550);
            }
            return next;
          });
        }
      });
    };
    const lastNode = oneLineVisited.length > 0 ? ONE_LINE_NODES[oneLineVisited[oneLineVisited.length - 1]] : null;
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full max-w-[480px] rounded-2xl border border-hairline bg-[#faf8f3] touch-none select-none cursor-crosshair"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            tracingRef.current = true;
            const pt = toPt(e.clientX, e.clientY, e.currentTarget);
            setTracePtr(pt);
            tryVisit(pt);
          }}
          onPointerMove={(e) => {
            if (!tracingRef.current) return;
            const pt = toPt(e.clientX, e.clientY, e.currentTarget);
            setTracePtr(pt);
            tryVisit(pt);
          }}
          onPointerUp={() => {
            tracingRef.current = false;
            setTracePtr(null);
          }}
          onPointerCancel={() => {
            tracingRef.current = false;
            setTracePtr(null);
          }}
        >
          {/* House outline edges */}
          <path d="M160 220 L320 220 L320 125 L240 60 L160 125 Z M160 125 L320 125" fill="none" stroke="#d5cfc4" strokeWidth="5" strokeLinejoin="round" />
          {oneLineVisited.length > 1 && (
            <polyline
              points={oneLineVisited.map((i) => `${ONE_LINE_NODES[i].x},${ONE_LINE_NODES[i].y}`).join(' ')}
              fill="none"
              stroke={color}
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {tracingRef.current && lastNode && tracePtr && oneLineVisited.length < ONE_LINE_NODES.length && (
            <line
              x1={lastNode.x}
              y1={lastNode.y}
              x2={tracePtr.x}
              y2={tracePtr.y}
              stroke={color}
              strokeWidth="4"
              strokeDasharray="6 6"
              strokeLinecap="round"
            />
          )}
          {ONE_LINE_NODES.map((pt, i) => {
            const done = oneLineVisited.includes(i);
            return (
              <g key={i} className="cursor-pointer">
                <circle cx={pt.x} cy={pt.y} r="19" fill={done ? '#2d6a54' : '#e04626'} stroke="#1a1917" strokeWidth="3" />
                <text x={pt.x} y={pt.y + 5} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="bold" className="pointer-events-none">
                  {i + 1}
                </text>
              </g>
            );
          })}
        </svg>
        <p className="text-xs text-ink-muted">Kéo ngón tay một nét liền mạch đi qua đủ 5 điểm ngôi nhà.</p>
      </div>
    );
  }

  // 165: Connect the Stars | 178: Line Connect (continuous finger-drag sequential dot-to-dot!)
  if (num === 165 || num === 178) {
    const pts = num === 165 ? CONSTELLATION_PTS : CONNECT8_PTS;
    const isNight = num === 165;
    const toPt = (clientX: number, clientY: number, svg: SVGSVGElement) => {
      const r = svg.getBoundingClientRect();
      return {x: ((clientX - r.left) / r.width) * W, y: ((clientY - r.top) / r.height) * H};
    };
    const checkHit = (pt: {x: number; y: number}) => {
      if (connectStep >= pts.length) return;
      const target = pts[connectStep];
      if (Math.hypot(pt.x - target.x, pt.y - target.y) < 26) {
        playSound('pop', muted);
        const ns = connectStep + 1;
        setConnectStep(ns);
        if (ns === pts.length) {
          playSound('win', muted);
          bump(1);
          defer(() => setConnectStep(0), 650);
        }
      }
    };
    const prevDot = connectStep > 0 ? pts[connectStep - 1] : null;
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className={`w-full max-w-[480px] rounded-2xl border border-hairline touch-none select-none cursor-crosshair ${isNight ? 'bg-[#162033]' : 'bg-[#faf8f3]'}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            tracingRef.current = true;
            const pt = toPt(e.clientX, e.clientY, e.currentTarget);
            setTracePtr(pt);
            checkHit(pt);
          }}
          onPointerMove={(e) => {
            if (!tracingRef.current) return;
            const pt = toPt(e.clientX, e.clientY, e.currentTarget);
            setTracePtr(pt);
            checkHit(pt);
          }}
          onPointerUp={() => {
            tracingRef.current = false;
            setTracePtr(null);
          }}
          onPointerCancel={() => {
            tracingRef.current = false;
            setTracePtr(null);
          }}
        >
          {connectStep > 1 && (
            <polyline
              points={pts.slice(0, connectStep).map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke={isNight ? '#ffd966' : color}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          )}
          {tracingRef.current && prevDot && tracePtr && connectStep < pts.length && (
            <line
              x1={prevDot.x}
              y1={prevDot.y}
              x2={tracePtr.x}
              y2={tracePtr.y}
              stroke={isNight ? '#ffd966' : color}
              strokeWidth="3.5"
              strokeDasharray="6 6"
              strokeLinecap="round"
            />
          )}
          {pts.map((p, i) => {
            const done = i < connectStep;
            const next = i === connectStep;
            return (
              <g key={i} className="cursor-pointer">
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={next ? 19 : 15}
                  fill={done ? '#2d6a54' : next ? (isNight ? '#ffd966' : '#e04626') : isNight ? '#344766' : '#e6dfd3'}
                  stroke="#1a1917"
                  strokeWidth="2.5"
                />
                <text x={p.x} y={p.y + 5} textAnchor="middle" fill={next && isNight ? '#1a1917' : '#fff'} fontSize="12" fontWeight="bold" className="pointer-events-none">
                  {i + 1}
                </text>
              </g>
            );
          })}
        </svg>
        <p className="text-xs text-ink-muted">Kéo hoặc chạm nối các điểm theo đúng thứ tự 1 → {pts.length}.</p>
      </div>
    );
  }

  // 177: Cut the Shape (interactive finger-blade swipe slicer!)
  if (num === 177) {
    const coords = (id: number) => ({
      cx: 95 + (id % 3) * 145,
      cy: 84 + Math.floor(id / 3) * 122,
    });
    const toPt = (clientX: number, clientY: number, svg: SVGSVGElement) => {
      const r = svg.getBoundingClientRect();
      return {x: ((clientX - r.left) / r.width) * W, y: ((clientY - r.top) / r.height) * H};
    };
    const sliceAt = (p1: {x: number; y: number}, p2: {x: number; y: number}) => {
      const cutAngle = Math.round((Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI);
      setBlocks((prev) => {
        let changed = false;
        const next = prev.map((b) => {
          if (b.cut) return b;
          const {cx, cy} = coords(b.id);
          // Check distance from block center to slash segment or endpoints
          const vx = p2.x - p1.x;
          const vy = p2.y - p1.y;
          const len2 = vx * vx + vy * vy || 1;
          const t = Math.max(0, Math.min(1, ((cx - p1.x) * vx + (cy - p1.y) * vy) / len2));
          const dist = Math.hypot(cx - (p1.x + t * vx), cy - (p1.y + t * vy));
          if (dist < 42) {
            changed = true;
            return {...b, cut: true, angle: cutAngle};
          }
          return b;
        });
        if (changed) {
          playSound('pop', muted);
          bump(1);
          if (next.every((x) => x.cut)) {
            defer(() => setBlocks(Array.from({length: 6}, (_, i) => ({id: i, color: BRUSHES[i % 5], cut: false, angle: 0}))), 620);
          }
        }
        return changed ? next : prev;
      });
    };
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full max-w-[480px] rounded-2xl border border-hairline bg-[#f5efe4] touch-none select-none cursor-crosshair"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            slashingRef.current = true;
            const pt = toPt(e.clientX, e.clientY, e.currentTarget);
            setSlashTrail([pt]);
            sliceAt(pt, pt);
          }}
          onPointerMove={(e) => {
            if (!slashingRef.current) return;
            const pt = toPt(e.clientX, e.clientY, e.currentTarget);
            setSlashTrail((prev) => {
              const last = prev[prev.length - 1] ?? pt;
              sliceAt(last, pt);
              return [...prev.slice(-10), pt];
            });
          }}
          onPointerUp={() => {
            slashingRef.current = false;
            setSlashTrail([]);
          }}
          onPointerCancel={() => {
            slashingRef.current = false;
            setSlashTrail([]);
          }}
        >
          {blocks.map((b) => {
            const {cx, cy} = coords(b.id);
            return (
              <g key={b.id} transform={`translate(${cx} ${cy}) rotate(${b.cut ? b.angle * 0.15 : 0})`}>
                <rect
                  x={b.cut ? -54 : -40}
                  y={b.cut ? -38 : -34}
                  width="38"
                  height="68"
                  rx="8"
                  fill={b.color}
                  stroke="#1a1917"
                  strokeWidth="3"
                  opacity={b.cut ? 0.65 : 1}
                  transform={b.cut ? 'rotate(-14)' : undefined}
                />
                <rect
                  x={b.cut ? 16 : 2}
                  y={b.cut ? -30 : -34}
                  width="38"
                  height="68"
                  rx="8"
                  fill={b.color}
                  stroke="#1a1917"
                  strokeWidth="3"
                  opacity={b.cut ? 0.65 : 1}
                  transform={b.cut ? 'rotate(14)' : undefined}
                />
              </g>
            );
          })}
          {slashTrail.length > 1 && (
            <polyline
              points={slashTrail.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="#1a1917"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
        <p className="text-xs text-ink-muted">Vuốt nhanh qua các khối màu như lưỡi dao để cắt đôi giòn tan!</p>
      </div>
    );
  }

  // 179: Random Doodle (Interactive draggable Bezier ribbons!)
  if (num === 179) {
    const toPt = (clientX: number, clientY: number, svg: SVGSVGElement) => {
      const r = svg.getBoundingClientRect();
      return {
        x: Math.max(12, Math.min(348, ((clientX - r.left) / r.width) * 360)),
        y: Math.max(12, Math.min(208, ((clientY - r.top) / r.height) * 220)),
      };
    };
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <svg
          viewBox="0 0 360 220"
          className="w-full max-w-[440px] rounded-2xl border border-hairline bg-[#faf8f3] touch-none select-none cursor-grab active:cursor-grabbing"
          onPointerMove={(e) => {
            const idx = doodleDragIdxRef.current;
            if (idx === null) return;
            const pt = toPt(e.clientX, e.clientY, e.currentTarget);
            setDoodleKnots((prev) =>
              prev.map((k, i) => (i === idx ? {...k, cx: pt.x, cy: pt.y} : k)),
            );
          }}
          onPointerUp={() => {
            if (doodleDragIdxRef.current !== null) {
              doodleDragIdxRef.current = null;
              playSound('pop', muted);
              bump(1);
            }
          }}
          onPointerCancel={() => {
            doodleDragIdxRef.current = null;
          }}
        >
          {doodleKnots.map((k, i) => {
            const stroke = BRUSHES[(doodleSeed + i) % BRUSHES.length];
            return (
              <g key={i}>
                <path
                  d={`M${k.x1} ${k.y1} Q${k.cx} ${k.cy}, ${k.x2} ${k.y2}`}
                  stroke={stroke}
                  strokeWidth="6"
                  fill="none"
                  strokeLinecap="round"
                />
                <circle
                  cx={k.cx}
                  cy={k.cy}
                  r="7"
                  fill="#faf8f3"
                  stroke={stroke}
                  strokeWidth="2.5"
                  className="cursor-grab"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    const svg = e.currentTarget.ownerSVGElement;
                    if (!svg) return;
                    svg.setPointerCapture(e.pointerId);
                    doodleDragIdxRef.current = i;
                  }}
                />
              </g>
            );
          })}
        </svg>
        <button
          type="button"
          onClick={() => {
            const ns = doodleSeed + 1;
            setDoodleSeed(ns);
            setDoodleKnots(
              Array.from({length: 5}, (_, i) => ({
                x1: 30 + i * 22,
                y1: 40 + ((ns * 29 + i * 41) % 120),
                cx: 120 + i * 36,
                cy: 20 + ((ns * 53 + i * 23) % 180),
                x2: 230 + i * 24,
                y2: 60 + ((ns * 17 + i * 37) % 120),
              })),
            );
            playSound('pop', muted);
            bump(1);
          }}
          className="px-6 py-2 rounded-xl bg-accent text-white font-semibold cursor-pointer text-sm"
        >
          Vẽ nét ngẫu nhiên mới
        </button>
        <p className="text-xs text-ink-muted">Kéo các điểm tròn trên dây để uốn cong tranh trừu tượng theo ý bạn!</p>
      </div>
    );
  }

  // Pixel modes: 163 (8x8 paint), 172 (6x6 mosaic), 176 (8x8 B/W flip), 180 (6x6 flood fill!)
  if (isPixelMode) {
    const cols = num === 172 || num === 180 ? 6 : 8;
    const paintPixelAt = (clientX: number, clientY: number) => {
      const grid = pixelGridRef.current;
      if (!grid) return;
      const r = grid.getBoundingClientRect();
      const col = Math.floor(((clientX - r.left) / r.width) * cols);
      const row = Math.floor(((clientY - r.top) / r.height) * cols);
      if (col < 0 || col >= cols || row < 0 || row >= cols) return;
      const idx = row * cols + col;
      if (lastPixelIdxRef.current === idx) return;
      lastPixelIdxRef.current = idx;
      playSound('click', muted);
      setPixels((prev) => {
        if (num === 180) return floodPixelFill(prev, idx, color);
        const next = prev.slice();
        next[idx] = num === 176 ? (next[idx] === '#1a1917' ? '#faf8f3' : '#1a1917') : color;
        return next;
      });
      bump(1);
    };
    return (
      <div className="w-full flex flex-col items-center gap-3">
        {header}
        <div
          ref={pixelGridRef}
          style={{gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`}}
          className={`grid gap-1 p-2 rounded-2xl border border-hairline w-full max-w-[340px] touch-none select-none ${num === 172 ? 'bg-[#d4cdc0]' : 'bg-surface-muted'}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pixelDownRef.current = true;
            lastPixelIdxRef.current = null;
            paintPixelAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!pixelDownRef.current || num === 180) return;
            paintPixelAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            pixelDownRef.current = false;
            lastPixelIdxRef.current = null;
          }}
          onPointerCancel={() => {
            pixelDownRef.current = false;
            lastPixelIdxRef.current = null;
          }}
        >
          {pixels.map((bg, idx) => (
            <div
              key={idx}
              style={{backgroundColor: bg}}
              className={`aspect-square border border-black/10 cursor-pointer ${num === 172 ? 'rounded-lg' : 'rounded-sm'}`}
            />
          ))}
        </div>
        {num === 176 && (
          <button
            type="button"
            onClick={() => setPixels((p) => p.map((c) => (c === '#1a1917' ? '#faf8f3' : '#1a1917')))}
            className="text-xs text-ink-muted underline cursor-pointer"
          >
            Đảo trắng / đen toàn bảng
          </button>
        )}
        <p className="text-xs text-ink-muted">
          {num === 180 ? 'Chạm vào ô bất kỳ để đổ màu loang vùng liền kề.' : 'Chạm hoặc rê ngón tay mượt qua các ô để tô màu liên tục.'}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center">
      {header}
      <div className="relative w-full max-w-[480px] rounded-2xl overflow-hidden border border-hairline">
        {num === 171 && (
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block pointer-events-none select-none">
            <rect width={W} height={H} fill="#f7c873" />
            <circle cx="240" cy="128" r="56" fill="#e04626" />
            <path d="M0 210 L130 110 L260 220 L370 120 L480 210 L480 290 L0 290 Z" fill="#2d6a54" />
            <path d="M0 235 Q120 200 240 235 T480 235 L480 290 L0 290 Z" fill="#2e6fa8" />
          </svg>
        )}
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className={`w-full h-auto block cursor-crosshair touch-none ${num === 171 ? 'absolute inset-0' : ''}`}
          onPointerDown={(e) => {
            downRef.current = true;
            handleDraw(e.clientX, e.clientY, true);
          }}
          onPointerMove={(e) => {
            if (downRef.current) handleDraw(e.clientX, e.clientY, false);
          }}
          onPointerUp={finishStroke}
          onPointerCancel={() => {
            if (downRef.current) finishStroke();
          }}
          onPointerLeave={() => {
            if (downRef.current) finishStroke();
          }}
        />
      </div>
    </div>
  );
}
