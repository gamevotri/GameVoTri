import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../../lib/sound';
import {generateGravityMaze} from '../../lib/puzzleGen';
import type {MiniGameProps} from '../../types';

interface PackProps extends MiniGameProps {
  num: number;
}

const W = 480;
const H = 290;

const PIP_LAYOUT: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

// 135: Gravity mazes are now generated via BFS-verified generateGravityMaze()

export function PhysicsPack({num, muted, onScore, onPlayStart}: PackProps) {
  const [score, setScore] = useState(0);
  const [diceVals, setDiceVals] = useState([2, 6]);
  const [diceSpin, setDiceSpin] = useState(false);

  // 124: Stack It (true overhang trimming!)
  const [stackLayers, setStackLayers] = useState<Array<{x: number; w: number; c: string}>>([
    {x: 170, w: 140, c: '#2c3a4b'},
  ]);
  const [movingX, setMovingX] = useState(40);
  const [movingW, setMovingW] = useState(140);
  const [stackOver, setStackOver] = useState(false);

  // 125: Domino Drop (add more + real cascading knock-down!)
  const [domCount, setDomCount] = useState(6);
  const [domFallen, setDomFallen] = useState(-1);

  // 128: Tiny Cannon angle slider
  const [cannonDeg, setCannonDeg] = useState(38);

  // 132: Box Balance (real torque tipping plank!)
  const [boxes, setBoxes] = useState<Array<{offset: number; w: number; c: string}>>([]);
  const [plankAngle, setPlankAngle] = useState(0);
  const [boxOver, setBoxOver] = useState(false);

  // 135: Gravity Maze (guaranteed BFS-solvable!)
  const [gmData, setGmData] = useState<{grid: number[][]; minMoves: number}>(() => generateGravityMaze(4, 4));
  const [gmPos, setGmPos] = useState({r: 0, c: 0});

  // 137: Magnetic Balls attract/repel toggle
  const [magnetRepel, setMagnetRepel] = useState(false);

  // 139: Tiny Seesaw torque balancing puzzle
  const [seesawLeft, setSeesawLeft] = useState({weight: 4, dist: 3});
  const [seesawRightWeight, setSeesawRightWeight] = useState(2);
  const [seesawRightDist, setSeesawRightDist] = useState(2);

  // 130: Water Drop countdown
  const [waterTime, setWaterTime] = useState(30);
  const [waterStarted, setWaterStarted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<any>({
    x: W / 2,
    y: H / 2,
    vx: 2.2,
    vy: 0,
    angle: 0.72,
    aVel: 0,
    px: W / 2,
    py: H / 2,
    tilt: 0,
    gravDir: 1,
    dropped: false,
    dropX: W / 2,
    dropY: 160,
    dropVx: 0,
    dropVy: 0,
    targetX: W / 2,
    targetY: 252,
    ringY: 70,
    springPull: 0,
    springReleased: false,
    startTime: performance.now(),
    lastSec: 0,
    pillars: [
      {x: 340, gapY: 120, gapH: 96, scored: false},
      {x: 560, gapY: 165, gapH: 96, scored: false},
    ],
    drops: Array.from({length: 5}, (_, i) => ({
      x: 50 + i * 92,
      y: -i * 65,
      vy: 2.6 + (i % 2) * 0.5,
    })),
    magnets: Array.from({length: 7}, (_, i) => ({
      x: 60 + i * 58,
      y: 44 + ((i * 53) % 190),
      vx: 0,
      vy: 0,
      caught: false,
    })),
    balls: Array.from({length: 12}, (_, i) => ({
      x: 60 + (i % 6) * 68,
      y: 66 + Math.floor(i / 6) * 120,
      vx: (Math.random() - 0.5) * 2.8,
      vy: (Math.random() - 0.5) * 2.8,
      r: 12 + (i % 3) * 3,
      c: ['#e04626', '#2d6a54', '#d99b26', '#4f8cb5', '#7c55a8'][i % 5],
      alive: true,
    })),
    blasts: [] as Array<{x: number; y: number; r: number; maxR: number; c: string}>,
    stackDir: 1,
    movingX: 40,
    scroll: 0,
    timer: 0,
    pendSide: 1,
    chainUsed: false,
    grabMode: null as null | 'spring' | 'pendulum' | 'bubble',
    grabStartY: 0,
    lastAngle: 0.72,
    score: 0,
  });
  const gmSwipeRef = useRef<{x: number; y: number} | null>(null);
  const startedRef = useRef(false);
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const cannonDegRef = useRef(cannonDeg);
  const repelRef = useRef(magnetRepel);
  const waterTimeRef = useRef(waterTime);
  const timersRef = useRef<number[]>([]);

  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;
  cannonDegRef.current = cannonDeg;
  repelRef.current = magnetRepel;
  waterTimeRef.current = waterTime;

  const defer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const bump = useCallback((d = 1) => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }
    playSound('pop', mutedRef.current);
    setScore((s) => {
      const n = s + d;
      stateRef.current.score = n;
      onScoreRef.current(n, 'higher');
      return n;
    });
  }, []);

  const bumpRef = useRef(bump);
  bumpRef.current = bump;

  // 124 / 132 sliding block bar
  useEffect(() => {
    if ((num !== 124 && num !== 132) || stackOver || boxOver) return;
    const t = window.setInterval(() => {
      const s = stateRef.current;
      s.movingX += s.stackDir * 5.2;
      if (s.movingX > W - movingW - 24 || s.movingX < 24) s.stackDir *= -1;
      setMovingX(s.movingX);
    }, 24);
    return () => window.clearInterval(t);
  }, [boxOver, movingW, num, stackOver]);

  // 130 Water Drop timer
  useEffect(() => {
    if (num !== 130 || !waterStarted || waterTime <= 0) return;
    const t = window.setInterval(() => setWaterTime((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [num, waterStarted, waterTime]);

  const isCanvas = ![124, 125, 132, 135, 138, 139].includes(num);

  useEffect(() => {
    if (!isCanvas) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const s = stateRef.current;
      s.timer += 1;
      ctx.fillStyle = num === 140 ? '#18202c' : num === 126 || num === 130 ? '#dff0f6' : '#f2ede4';
      ctx.fillRect(0, 0, W, H);

      // 121: Ball Balance (survival timer in seconds!)
      if (num === 121) {
        s.vx += s.tilt * 0.28 + Math.sin(s.timer * 0.025) * 0.04;
        s.vx *= 0.965;
        s.x += s.vx;
        if (Math.abs(s.x - W / 2) > 148) {
          s.x = W / 2;
          s.vx = 0;
          s.startTime = performance.now();
          s.lastSec = 0;
          setScore(0);
          playSound('error', mutedRef.current);
        } else {
          const sec = Math.floor((performance.now() - s.startTime) / 1000);
          if (sec > s.lastSec) {
            s.lastSec = sec;
            s.score = sec;
            setScore(sec);
            onScoreRef.current(sec, 'higher');
          }
        }
        ctx.save();
        ctx.translate(W / 2, H / 2 + 28);
        ctx.rotate(s.tilt * 0.22);
        ctx.fillStyle = '#8c6239';
        ctx.beginPath();
        ctx.roundRect(-155, -8, 310, 16, 6);
        ctx.fill();
        ctx.fillStyle = '#e04626';
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.x - W / 2, -24, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#2c3a4b';
        ctx.beginPath();
        ctx.moveTo(W / 2 - 22, H / 2 + 70);
        ctx.lineTo(W / 2, H / 2 + 28);
        ctx.lineTo(W / 2 + 22, H / 2 + 70);
        ctx.fill();
      }
      // 122: Gravity Flip (flip gravity to thread scrolling pillar gaps!)
      else if (num === 122) {
        s.vy += 0.3 * s.gravDir;
        s.y += s.vy;
        if (s.y < 18) {
          s.y = 18;
          s.vy = 0;
        }
        if (s.y > H - 18) {
          s.y = H - 18;
          s.vy = 0;
        }
        for (const p of s.pillars) {
          p.x -= 2.5 + Math.min((s.score || 0) * 0.08, 1.8);
          if (p.x < -34) {
            p.x = W + 60;
            p.gapY = 76 + Math.random() * (H - 152);
            p.scored = false;
          }
          ctx.fillStyle = '#2c3a4b';
          ctx.fillRect(p.x, 0, 28, p.gapY - p.gapH / 2);
          ctx.fillRect(p.x, p.gapY + p.gapH / 2, 28, H - p.gapY - p.gapH / 2);
          if (!p.scored && p.x + 28 < 105) {
            p.scored = true;
            bumpRef.current(1);
          }
          if (p.x < 126 && p.x + 28 > 94 && Math.abs(s.y - p.gapY) > p.gapH / 2 - 14) {
            playSound('error', mutedRef.current);
            p.x = W + 140;
            s.score = 0;
            setScore(0);
          }
        }
        ctx.fillStyle = '#2d6a54';
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(110, s.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // 123: Pendulum (drop bob into green target bin!) | 129: Swing Shot (launch into hoop!)
      else if (num === 123 || num === 129) {
        if (s.grabMode !== 'pendulum') {
          const aAcc = -0.009 * Math.sin(s.angle);
          s.aVel = (s.aVel + aAcc) * 0.999;
          s.angle += s.aVel;
        }
        const bobX = (num === 129 ? 140 : W / 2) + Math.sin(s.angle) * 145;
        const bobY = 28 + Math.cos(s.angle) * 145;

        // Target zone
        if (num === 123) {
          ctx.fillStyle = '#2d6a54';
          ctx.fillRect(s.targetX - 38, H - 28, 76, 20);
        } else {
          ctx.strokeStyle = '#e04626';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(350, 128);
          ctx.lineTo(410, 128);
          ctx.stroke();
          ctx.fillStyle = '#2c3a4b';
          ctx.fillRect(410, 92, 8, 60);
        }

        if (!s.dropped) {
          ctx.strokeStyle = '#2c3a4b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(num === 129 ? 140 : W / 2, 28);
          ctx.lineTo(bobX, bobY);
          ctx.stroke();
          ctx.fillStyle = '#e04626';
          ctx.beginPath();
          ctx.arc(bobX, bobY, 18, 0, Math.PI * 2);
          ctx.fill();
        } else {
          s.dropVy += 0.34;
          s.dropX += s.dropVx;
          s.dropY += s.dropVy;
          ctx.fillStyle = '#e04626';
          ctx.beginPath();
          ctx.arc(s.dropX, s.dropY, 18, 0, Math.PI * 2);
          ctx.fill();

          if (num === 123 && s.dropY >= H - 28) {
            if (Math.abs(s.dropX - s.targetX) < 42) {
              bumpRef.current(1);
              s.targetX = 110 + Math.random() * 260;
            } else {
              playSound('error', mutedRef.current);
            }
            s.dropped = false;
          } else if (num === 129) {
            if (s.dropY > 120 && s.dropY < 142 && s.dropX > 348 && s.dropX < 412 && s.dropVy > 0) {
              bumpRef.current(1);
              s.dropped = false;
            } else if (s.dropY > H + 20 || s.dropX > W + 30) {
              s.dropped = false;
            }
          }
        }
      }
      // 126: Balloon Float (gentle upward puff dodging scrolling bars!)
      else if (num === 126) {
        s.vy += 0.14;
        s.y += s.vy;
        if (s.y < 24) {
          s.y = 24;
          s.vy = 0.5;
        }
        if (s.y > H - 24) {
          s.y = H - 24;
          s.vy = -1.2;
        }
        const sec = Math.floor((performance.now() - s.startTime) / 1000);
        if (sec > s.lastSec) {
          s.lastSec = sec;
          s.score = sec;
          setScore(sec);
          onScoreRef.current(sec, 'higher');
        }
        for (const p of s.pillars) {
          p.x -= 2.1;
          if (p.x < -30) {
            p.x = W + 60;
            p.gapY = 74 + Math.random() * 140;
          }
          ctx.fillStyle = '#5c4b3c';
          ctx.fillRect(p.x, p.gapY - 12, 24, 24);
          if (Math.hypot(p.x + 12 - 120, p.gapY - s.y) < 30) {
            playSound('error', mutedRef.current);
            s.startTime = performance.now();
            s.lastSec = 0;
            setScore(0);
            p.x = W + 120;
          }
        }
        // Balloon string + body
        ctx.strokeStyle = '#555';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(120, s.y + 22);
        ctx.lineTo(120, s.y + 44);
        ctx.stroke();
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.ellipse(120, s.y, 18, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // 127: Magnet Mania (pull steel balls inside dashed green ring!)
      else if (num === 127) {
        const ringX = W / 2;
        const ringY = H / 2;
        const ringR = 56;
        ctx.strokeStyle = '#2d6a54';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(ringX, ringY, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        let caughtCount = 0;
        for (const m of s.magnets) {
          if (m.caught) {
            caughtCount++;
            continue;
          }
          const dx = s.px - m.x;
          const dy = s.py - m.y;
          const d = Math.hypot(dx, dy);
          if (d < 130 && d > 4) {
            m.vx += (dx / d) * 0.35;
            m.vy += (dy / d) * 0.35;
          }
          m.vx *= 0.93;
          m.vy *= 0.93;
          m.x = Math.max(12, Math.min(W - 12, m.x + m.vx));
          m.y = Math.max(12, Math.min(H - 12, m.y + m.vy));
          if (Math.hypot(m.x - ringX, m.y - ringY) < ringR - 10) {
            m.caught = true;
            bumpRef.current(1);
          }
          ctx.fillStyle = '#5c6670';
          ctx.strokeStyle = '#1a1917';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(m.x, m.y, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        if (caughtCount === s.magnets.length) {
          s.magnets.forEach((m: any) => {
            m.caught = false;
            m.x = Math.random() < 0.5 ? 28 + Math.random() * 80 : W - 28 - Math.random() * 80;
            m.y = 32 + Math.random() * (H - 64);
          });
        }
        // Magnet cursor
        ctx.strokeStyle = '#e04626';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(s.px, s.py, 16, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 128: Tiny Cannon (angle slider + gravity shot at red bullseye!)
      else if (num === 128) {
        const rad = (-cannonDegRef.current * Math.PI) / 180;
        const muzzleX = 48 + Math.cos(rad) * 44;
        const muzzleY = H - 36 + Math.sin(rad) * 44;
        // Dotted trajectory preview
        ctx.fillStyle = 'rgba(26,25,23,0.35)';
        const v0 = 9.2;
        for (let t = 4; t <= 48; t += 4) {
          const px = muzzleX + Math.cos(rad) * v0 * t;
          const py = muzzleY + Math.sin(rad) * v0 * t + 0.5 * 0.24 * t * t;
          if (py > H || px > W) break;
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Cannon barrel
        ctx.save();
        ctx.translate(48, H - 36);
        ctx.rotate(rad);
        ctx.fillStyle = '#2c3a4b';
        ctx.fillRect(0, -10, 44, 20);
        ctx.restore();
        ctx.fillStyle = '#1a1917';
        ctx.beginPath();
        ctx.arc(48, H - 36, 18, 0, Math.PI * 2);
        ctx.fill();
        // Bullseye target
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.arc(s.targetX, s.targetY, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(s.targetX, s.targetY, 12, 0, Math.PI * 2);
        ctx.fill();
        if (s.dropped) {
          s.dropVy += 0.24;
          s.dropX += s.dropVx;
          s.dropY += s.dropVy;
          ctx.fillStyle = '#1a1917';
          ctx.beginPath();
          ctx.arc(s.dropX, s.dropY, 9, 0, Math.PI * 2);
          ctx.fill();
          if (Math.hypot(s.dropX - s.targetX, s.dropY - s.targetY) < 26) {
            bumpRef.current(1);
            s.dropped = false;
            s.targetX = 250 + Math.random() * 190;
            s.targetY = 80 + Math.random() * 150;
          } else if (s.dropY > H + 12 || s.dropX > W + 12) {
            s.dropped = false;
          }
        }
      }
      // 130: Water Drop (catch falling blue drops in movable cup!)
      else if (num === 130) {
        const cupX = Math.max(40, Math.min(W - 40, s.px));
        for (const d of s.drops) {
          d.y += d.vy;
          if (d.y > H - 46 && d.y < H - 16 && Math.abs(d.x - cupX) < 34) {
            if (waterTimeRef.current > 0) bumpRef.current(1);
            d.y = -20 - Math.random() * 40;
            d.x = 36 + Math.random() * (W - 72);
          } else if (d.y > H + 14) {
            d.y = -20 - Math.random() * 40;
            d.x = 36 + Math.random() * (W - 72);
          }
          ctx.fillStyle = '#2e6fa8';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 9, 0, Math.PI * 2);
          ctx.moveTo(d.x - 8, d.y - 3);
          ctx.lineTo(d.x, d.y - 16);
          ctx.lineTo(d.x + 8, d.y - 3);
          ctx.fill();
        }
        // Cup
        ctx.fillStyle = '#faf8f3';
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cupX - 30, H - 44);
        ctx.lineTo(cupX - 24, H - 8);
        ctx.lineTo(cupX + 24, H - 8);
        ctx.lineTo(cupX + 30, H - 44);
        ctx.stroke();
        ctx.fill();
      }
      // 131: Rolling Ring (rolling along sine wave track!)
      else if (num === 131) {
        s.scroll += 2.8;
        ctx.strokeStyle = '#2d6a54';
        ctx.lineWidth = 6;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 6) {
          const y = 178 + Math.sin((x + s.scroll) * 0.018) * 46;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        const roadY = 178 + Math.sin((130 + s.scroll) * 0.018) * 46;
        s.vy += 0.28;
        s.y += s.vy;
        if (s.y >= roadY - 18) {
          s.y = roadY - 18;
          s.vy = 0;
        }
        if (s.timer % 40 === 0) bumpRef.current(1);
        ctx.strokeStyle = '#e04626';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(130, s.y, 16, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 133: Bubble Physics (iridescent floating soap bubbles colliding!)
      else if (num === 133) {
        for (const b of s.balls) {
          b.x += b.vx;
          b.y += b.vy - 0.12;
          if (b.x < b.r || b.x > W - b.r) b.vx *= -1;
          if (b.y < -b.r) {
            b.y = H + b.r;
            b.x = 30 + Math.random() * (W - 60);
          }
          ctx.fillStyle = 'rgba(130,200,235,0.34)';
          ctx.strokeStyle = 'rgba(255,255,255,0.9)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.65)';
          ctx.beginPath();
          ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 134: Spring Bounce (drag-pull coiled spring down and release to launch!)
      else if (num === 134) {
        const baseY = H - 14;
        const springTop = baseY - Math.max(12, 46 - s.springPull * 0.45);
        // Zigzag coil spring
        ctx.strokeStyle = s.grabMode === 'spring' ? '#e04626' : '#2c3a4b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(W / 2 - 20, baseY);
        for (let i = 1; i <= 5; i++) {
          const yy = baseY - ((baseY - springTop) * i) / 5;
          ctx.lineTo(W / 2 + (i % 2 === 0 ? -20 : 20), yy);
        }
        ctx.stroke();
        // Floating target ring
        ctx.strokeStyle = '#d99b26';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(W / 2, s.ringY, 24, 0, Math.PI * 2);
        ctx.stroke();

        if (!s.springReleased) {
          s.dropY = springTop - 16;
        } else {
          s.dropVy += 0.25;
          s.dropY += s.dropVy;
          if (Math.abs(s.dropY - s.ringY) < 22) {
            bumpRef.current(1);
            s.ringY = 48 + Math.random() * 96;
            s.springReleased = false;
            s.springPull = 0;
          } else if (s.dropY >= springTop - 16 && s.dropVy > 0) {
            s.springReleased = false;
            s.springPull = 0;
          }
        }
        ctx.fillStyle = '#e04626';
        ctx.beginPath();
        ctx.arc(W / 2, s.dropY, 16, 0, Math.PI * 2);
        ctx.fill();
        if (s.grabMode === 'spring') {
          const pct = Math.min(100, Math.round((s.springPull / 76) * 100));
          ctx.fillStyle = '#1a1917';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`Lực nén ${pct}%`, W / 2, springTop - 30);
        }
      }
      // 136: Pendulum Swing (grab & swing bob directly, gentle damped swing + beat tally!)
      else if (num === 136) {
        if (s.grabMode !== 'pendulum') {
          const prevSide = s.pendSide;
          const aAcc = -0.008 * Math.sin(s.angle);
          s.aVel = (s.aVel + aAcc) * 0.998;
          s.angle += s.aVel;
          s.pendSide = s.angle >= 0 ? 1 : -1;
          if (s.pendSide !== prevSide && Math.abs(s.aVel) > 0.005) {
            bumpRef.current(1);
          }
        }
        const bobX = W / 2 + Math.sin(s.angle) * 185;
        const bobY = 24 + Math.cos(s.angle) * 185;
        ctx.strokeStyle = '#2c3a4b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(W / 2, 24);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();
        ctx.fillStyle = s.grabMode === 'pendulum' ? '#e04626' : '#2d6a54';
        ctx.beginPath();
        ctx.arc(bobX, bobY, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      // 137: Magnetic Balls (attract or repel around cursor!)
      else if (num === 137) {
        for (const b of s.balls) {
          const dx = s.px - b.x;
          const dy = s.py - b.y;
          const dist = Math.max(24, Math.hypot(dx, dy));
          const dir = repelRef.current ? -1 : 1;
          b.vx += (dx / dist) * 0.25 * dir;
          b.vy += (dy / dist) * 0.25 * dir;
          b.vx *= 0.96;
          b.vy *= 0.96;
          b.x += b.vx;
          b.y += b.vy;
          if (b.x < b.r || b.x > W - b.r) b.vx *= -1;
          if (b.y < b.r || b.y > H - b.r) b.vy *= -1;
          ctx.fillStyle = b.c;
          ctx.strokeStyle = '#1a1917';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      // 140: Chain Reaction (click once -> expanding blast waves pop moving orbs!)
      else if (num === 140) {
        for (const bl of s.blasts) {
          bl.r = Math.min(bl.maxR, bl.r + 1.8);
          ctx.strokeStyle = bl.c;
          ctx.fillStyle = bl.c + '33';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(bl.x, bl.y, bl.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        s.blasts = s.blasts.filter((bl: any) => bl.r < bl.maxR);
        for (const b of s.balls) {
          if (!b.alive) continue;
          b.x += b.vx;
          b.y += b.vy;
          if (b.x < b.r || b.x > W - b.r) b.vx *= -1;
          if (b.y < b.r || b.y > H - b.r) b.vy *= -1;
          if (s.blasts.some((bl: any) => Math.hypot(b.x - bl.x, b.y - bl.y) < bl.r + b.r)) {
            b.alive = false;
            s.blasts.push({x: b.x, y: b.y, r: 10, maxR: 56, c: b.c});
            bumpRef.current(1);
          }
          ctx.fillStyle = b.c;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
        }
        if (s.chainUsed && s.blasts.length === 0) {
          s.chainUsed = false;
        }
        if (s.balls.every((b: any) => !b.alive)) {
          s.balls.forEach((b: any) => (b.alive = true));
          s.chainUsed = false;
        }
      }

      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [isCanvas, num]);

  const header = (
    <div className="w-full flex items-center justify-between text-sm text-ink-muted tabular-nums mb-4">
      <span>
        {num === 121 || num === 126
          ? 'Giây'
          : num === 124
            ? 'Tầng'
            : num === 130
              ? 'Giọt'
              : num === 132
                ? 'Hộp'
                : num === 135 || num === 139
                  ? 'Màn'
                  : 'Điểm'}{' '}
        <strong className="text-ink font-mono">{score}</strong>
        {num === 130 && <span className="ml-3">Còn <strong className="text-ink font-mono">{waterTime}s</strong></span>}
      </span>
      <button
        type="button"
        onClick={() => {
          clearTimers();
          setStackLayers([{x: 170, w: 140, c: '#2c3a4b'}]);
          setMovingW(140);
          setStackOver(false);
          setBoxes([]);
          setPlankAngle(0);
          setBoxOver(false);
          setDomFallen(-1);
          setGmPos({r: 0, c: 0});
          setWaterTime(30);
          setWaterStarted(false);
          stateRef.current.balls.forEach((b: any) => (b.alive = true));
          stateRef.current.blasts = [];
          stateRef.current.chainUsed = false;
          stateRef.current.angle = 0.85;
          stateRef.current.aVel = 0;
          stateRef.current.dropped = false;
          stateRef.current.startTime = performance.now();
          stateRef.current.lastSec = 0;
          stateRef.current.score = 0;
        }}
        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Đặt lại
      </button>
    </div>
  );

  // 124: Stack It (true overhang trimming!)
  if (num === 124) {
    const dropStack = () => {
      if (stackOver) return;
      const top = stackLayers[stackLayers.length - 1];
      const left = Math.max(top.x, movingX);
      const right = Math.min(top.x + top.w, movingX + movingW);
      const overlap = right - left;
      if (overlap <= 4) {
        setStackOver(true);
        playSound('error', muted);
        return;
      }
      const colors = ['#e04626', '#2d6a54', '#d99b26', '#4f8cb5'];
      setStackLayers((prev) => [...prev, {x: left, w: overlap, c: colors[prev.length % colors.length]}]);
      setMovingW(overlap);
      bump(1);
    };
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="relative w-full max-w-[480px] h-[250px] rounded-2xl border border-hairline bg-[#f2ede4] overflow-hidden">
          {!stackOver && (
            <div style={{left: movingX, width: movingW}} className="absolute top-6 h-7 rounded-md bg-accent border-2 border-ink" />
          )}
          {stackLayers.slice(-6).map((l, idx) => (
            <div key={idx} style={{left: l.x, width: l.w, bottom: idx * 29, backgroundColor: l.c}} className="absolute h-7 rounded-md border-2 border-ink" />
          ))}
        </div>
        <button
          type="button"
          onClick={stackOver ? () => { setStackLayers([{x: 170, w: 140, c: '#2c3a4b'}]); setMovingW(140); setStackOver(false); setScore(0); } : dropStack}
          className="px-7 py-2.5 rounded-xl bg-ink text-white font-semibold cursor-pointer"
        >
          {stackOver ? 'Chơi lại' : 'Thả khối'}
        </button>
      </div>
    );
  }

  // 125: Domino Drop (add more + real cascading topple!)
  if (num === 125) {
    return (
      <div className="w-full flex flex-col items-center gap-5">
        {header}
        <div className="flex items-end justify-center gap-2.5 h-[180px]">
          {Array.from({length: domCount}, (_, i) => (
            <div
              key={i}
              style={{
                backgroundColor: ['#e04626', '#2d6a54', '#d99b26', '#4f8cb5'][i % 4],
                transform: i <= domFallen ? 'rotate(66deg)' : 'rotate(0deg)',
                transformOrigin: 'bottom center',
              }}
              className="w-7 h-28 rounded-md border-2 border-ink transition-transform duration-300"
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setDomCount((c) => Math.min(11, c + 1));
              playSound('click', muted);
            }}
            className="px-4 py-2 rounded-xl border border-hairline bg-surface font-medium text-sm cursor-pointer"
          >
            + Thêm quân
          </button>
          <button
            type="button"
            onClick={() => {
              clearTimers();
              setDomFallen(-1);
              for (let i = 0; i < domCount; i++) {
                defer(() => {
                  setDomFallen(i);
                  bump(1);
                }, i * 110);
              }
            }}
            className="px-6 py-2 rounded-xl bg-accent text-white font-semibold text-sm cursor-pointer"
          >
            Gõ đổ chuỗi
          </button>
        </div>
      </div>
    );
  }

  // 132: Box Balance (real torque tipping plank!)
  if (num === 132) {
    const dropBox = () => {
      if (boxOver) return;
      const offset = movingX + 20 - W / 2;
      const nextBoxes = [...boxes, {offset, w: 40, c: ['#e04626', '#2d6a54', '#d99b26', '#4f8cb5'][boxes.length % 4]}];
      const torque = nextBoxes.reduce((acc, b) => acc + b.offset, 0);
      const angle = torque / 18;
      setBoxes(nextBoxes);
      setPlankAngle(angle);
      if (Math.abs(angle) > 22) {
        setBoxOver(true);
        playSound('error', muted);
      } else {
        bump(1);
      }
    };
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="relative w-full max-w-[480px] h-[250px] rounded-2xl border border-hairline bg-[#f1ebe2] overflow-hidden flex items-end justify-center pb-12">
          {!boxOver && <div style={{left: movingX, width: 40}} className="absolute top-6 h-9 rounded-md bg-accent border-2 border-ink" />}
          <div style={{transform: `rotate(${plankAngle}deg)`}} className="relative w-[320px] h-4 bg-[#8c6239] rounded-md transition-transform duration-300">
            {boxes.map((b, i) => (
              <div
                key={i}
                style={{left: 160 + b.offset - 20, bottom: 16 + Math.floor(i / 4) * 32, width: b.w, backgroundColor: b.c}}
                className="absolute h-8 rounded-sm border-2 border-ink"
              />
            ))}
          </div>
          <div className="absolute bottom-2 w-0 h-0 border-l-[22px] border-l-transparent border-r-[22px] border-r-transparent border-b-[40px] border-b-[#2c3a4b]" />
        </div>
        <button
          type="button"
          onClick={boxOver ? () => { setBoxes([]); setPlankAngle(0); setBoxOver(false); setScore(0); } : dropBox}
          className="px-7 py-2.5 rounded-xl bg-ink text-white font-semibold cursor-pointer"
        >
          {boxOver ? 'Xếp lại' : 'Thả hộp'}
        </button>
      </div>
    );
  }

  // 135: Gravity Maze (slide marble by flipping gravity 4 ways — guaranteed solvable!)
  if (num === 135) {
    const grid = gmData.grid;
    const n = grid.length;
    const slide = (dr: number, dc: number) => {
      let {r, c} = gmPos;
      while (true) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= n || nc < 0 || nc >= n || grid[nr][nc] === 1) break;
        r = nr;
        c = nc;
      }
      setGmPos({r, c});
      playSound('click', muted);
      if (r === n - 1 && c === n - 1) {
        bump(1);
        const nextSize = score + 1 >= 3 ? 5 : 4;
        const nextMin = nextSize === 5 ? 5 : 4;
        defer(() => {
          setGmData(generateGravityMaze(nextSize, nextMin));
          setGmPos({r: 0, c: 0});
        }, 320);
      }
    };
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div
          className="grid gap-1.5 p-2 rounded-2xl border border-hairline bg-surface w-full max-w-[280px] touch-none select-none cursor-grab active:cursor-grabbing"
          style={{gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`}}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            gmSwipeRef.current = {x: e.clientX, y: e.clientY};
          }}
          onPointerUp={(e) => {
            const st = gmSwipeRef.current;
            gmSwipeRef.current = null;
            if (!st) return;
            const dx = e.clientX - st.x;
            const dy = e.clientY - st.y;
            if (Math.hypot(dx, dy) < 16) return;
            if (Math.abs(dx) > Math.abs(dy)) slide(0, dx > 0 ? 1 : -1);
            else slide(dy > 0 ? 1 : -1, 0);
          }}
          onPointerCancel={() => {
            gmSwipeRef.current = null;
          }}
        >
          {grid.flatMap((row, r) =>
            row.map((cell, c) => (
              <div
                key={`${r}-${c}`}
                className={`aspect-square rounded-lg flex items-center justify-center ${
                  cell === 1 ? 'bg-[#2c3a4b]' : r === n - 1 && c === n - 1 ? 'bg-sage/30 border-2 border-sage' : 'bg-[#f2ede4]'
                }`}
              >
                {gmPos.r === r && gmPos.c === c && <span className="w-7 h-7 rounded-full bg-accent border-2 border-ink block" />}
              </div>
            )),
          )}
        </div>
        <p className="text-xs text-ink-muted">
          Vuốt hoặc bấm mũi tên để trượt bi về ô xanh (tối thiểu {gmData.minMoves} lượt trượt).
        </p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => slide(-1, 0)} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-bold cursor-pointer">↑</button>
          <button type="button" onClick={() => slide(1, 0)} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-bold cursor-pointer">↓</button>
          <button type="button" onClick={() => slide(0, -1)} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-bold cursor-pointer">←</button>
          <button type="button" onClick={() => slide(0, 1)} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-bold cursor-pointer">→</button>
        </div>
        <button
          type="button"
          onClick={() => {
            const sz = score >= 3 ? 5 : 4;
            setGmData(generateGravityMaze(sz, sz === 5 ? 5 : 4));
            setGmPos({r: 0, c: 0});
          }}
          className="px-4 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-xs font-medium text-ink cursor-pointer"
        >
          Tạo mê cung mới
        </button>
      </div>
    );
  }

  // 138: Rolling Dice (SVG pip dice!)
  if (num === 138) {
    const sum = diceVals.reduce((a, b) => a + b, 0);
    return (
      <div className="w-full flex flex-col items-center gap-5">
        {header}
        <div className={`flex items-center gap-4 transition-transform duration-300 ${diceSpin ? 'rotate-180 scale-90' : ''}`}>
          {diceVals.map((v, i) => (
            <svg key={i} width="86" height="86" viewBox="0 0 100 100">
              <rect x="4" y="4" width="92" height="92" rx="18" fill="#faf8f3" stroke="#1a1917" strokeWidth="5" />
              {PIP_LAYOUT[v].map(([cx, cy], p) => (
                <circle key={p} cx={cx} cy={cy} r="9" fill={v === 1 ? '#e04626' : '#1a1917'} />
              ))}
            </svg>
          ))}
        </div>
        <p className="text-sm text-ink-muted">Tổng: <strong className="text-ink font-mono">{sum}</strong></p>
        <button
          type="button"
          onClick={() => {
            setDiceSpin(true);
            playSound('click', muted);
            defer(() => {
              setDiceVals([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]);
              setDiceSpin(false);
              bump(1);
            }, 260);
          }}
          className="px-6 py-2.5 rounded-xl bg-accent text-white font-semibold cursor-pointer"
        >
          Lăn xúc xắc
        </button>
      </div>
    );
  }

  // 139: Tiny Seesaw (torque balance puzzle!)
  if (num === 139) {
    const leftTorque = seesawLeft.weight * seesawLeft.dist;
    const rightTorque = seesawRightWeight * seesawRightDist;
    const diff = rightTorque - leftTorque;
    const angle = Math.max(-18, Math.min(18, diff * 1.8));
    const balanced = diff === 0;
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {header}
        <div className="h-[150px] flex flex-col items-center justify-end pb-4">
          <div style={{transform: `rotate(${angle}deg)`}} className="relative w-[300px] h-4 bg-[#8c6239] rounded-md transition-transform duration-300">
            <div style={{left: `${50 - seesawLeft.dist * 10}%`}} className="absolute -top-11 -translate-x-1/2 w-11 h-11 rounded-lg bg-[#2c3a4b] text-white font-mono text-xs font-bold flex items-center justify-center">
              {seesawLeft.weight}kg
            </div>
            <div style={{left: `${50 + seesawRightDist * 10}%`}} className={`absolute -top-11 -translate-x-1/2 w-11 h-11 rounded-lg text-white font-mono text-xs font-bold flex items-center justify-center ${balanced ? 'bg-sage' : 'bg-accent'}`}>
              {seesawRightWeight}kg
            </div>
          </div>
          <div className="w-0 h-0 border-l-[18px] border-l-transparent border-r-[18px] border-r-transparent border-b-[30px] border-b-[#2c3a4b]" />
        </div>
        <div className="flex flex-wrap justify-center gap-2 text-xs">
          <span className="px-2 py-1 rounded bg-surface border border-hairline">Nặng: {seesawRightWeight}kg</span>
          <button type="button" onClick={() => setSeesawRightWeight((w) => Math.max(1, w - 1))} className="px-3 py-1 rounded border border-hairline bg-surface cursor-pointer">-</button>
          <button type="button" onClick={() => setSeesawRightWeight((w) => Math.min(8, w + 1))} className="px-3 py-1 rounded border border-hairline bg-surface cursor-pointer">+</button>
          <span className="px-2 py-1 rounded bg-surface border border-hairline">Vị trí: {seesawRightDist}</span>
          <button type="button" onClick={() => setSeesawRightDist((d) => Math.max(1, d - 1))} className="px-3 py-1 rounded border border-hairline bg-surface cursor-pointer">←</button>
          <button type="button" onClick={() => setSeesawRightDist((d) => Math.min(4, d + 1))} className="px-3 py-1 rounded border border-hairline bg-surface cursor-pointer">→</button>
        </div>
        <button
          type="button"
          onClick={() => {
            if (balanced) {
              bump(1);
              setSeesawLeft({weight: 2 + Math.floor(Math.random() * 5), dist: 2 + Math.floor(Math.random() * 3)});
              setSeesawRightWeight(2);
              setSeesawRightDist(2);
            } else {
              playSound('error', muted);
            }
          }}
          className={`px-6 py-2 rounded-xl text-white font-semibold cursor-pointer ${balanced ? 'bg-sage' : 'bg-ink'}`}
        >
          {balanced ? 'Cân bằng! Sang màn' : 'Kiểm tra cân bằng'}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center gap-3">
      {header}
      <div className="relative w-full max-w-[480px]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full rounded-2xl border border-hairline cursor-pointer touch-none block"
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - rect.left) / rect.width) * W;
            const py = ((e.clientY - rect.top) / rect.height) * H;
            const s = stateRef.current;
            s.px = px;
            s.py = py;
            if (num === 121) {
              s.tilt = (px - W / 2) / (W / 2);
            } else if (num === 134 && s.grabMode === 'spring') {
              s.springPull = Math.max(0, Math.min(76, py - s.grabStartY));
            } else if (s.grabMode === 'pendulum') {
              const pivotX = num === 129 ? 140 : W / 2;
              const nextAng = Math.max(-1.25, Math.min(1.25, Math.atan2(px - pivotX, Math.max(20, py - 26))));
              s.aVel = nextAng - s.lastAngle;
              s.lastAngle = nextAng;
              s.angle = nextAng;
            } else if (num === 133 && s.grabMode === 'bubble' && s.timer % 4 === 0) {
              if (s.balls.length >= 40) s.balls.shift();
              s.balls.push({x: px, y: py, vx: (Math.random() - 0.5) * 3, vy: -1.6, r: 10 + Math.random() * 8, c: '#82c8eb', alive: true});
              bump(1);
            }
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const rect = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - rect.left) / rect.width) * W;
            const py = ((e.clientY - rect.top) / rect.height) * H;
            const s = stateRef.current;
            s.px = px;
            s.py = py;
            if (num === 130 && !waterStarted) setWaterStarted(true);
            if (num === 122) {
              s.gravDir *= -1;
              playSound('click', muted);
            } else if (num === 126) {
              s.vy = -4.2;
              playSound('pop', muted);
            } else if (num === 123 && !s.dropped) {
              const bobX = W / 2 + Math.sin(s.angle) * 145;
              const bobY = 28 + Math.cos(s.angle) * 145;
              if (Math.hypot(px - bobX, py - bobY) < 42) {
                s.grabMode = 'pendulum';
                s.lastAngle = s.angle;
              } else {
                s.dropped = true;
                s.dropX = bobX;
                s.dropY = bobY;
                s.dropVx = Math.cos(s.angle) * s.aVel * 145;
                s.dropVy = 0;
                playSound('click', muted);
              }
            } else if (num === 129 && !s.dropped) {
              const bobX = 140 + Math.sin(s.angle) * 145;
              const bobY = 28 + Math.cos(s.angle) * 145;
              if (Math.hypot(px - bobX, py - bobY) < 42) {
                s.grabMode = 'pendulum';
                s.lastAngle = s.angle;
              } else {
                s.dropped = true;
                s.dropX = bobX;
                s.dropY = bobY;
                s.dropVx = Math.max(4.5, Math.abs(s.aVel) * 260);
                s.dropVy = -6.8;
                playSound('click', muted);
              }
            } else if (num === 131) {
              s.vy = -6.2;
              playSound('pop', muted);
            } else if (num === 133) {
              s.grabMode = 'bubble';
              if (s.balls.length >= 40) s.balls.shift();
              s.balls.push({x: px, y: py, vx: (Math.random() - 0.5) * 3, vy: -1.4, r: 12 + Math.random() * 8, c: '#82c8eb', alive: true});
              bump(1);
            } else if (num === 134 && !s.springReleased) {
              s.grabMode = 'spring';
              s.grabStartY = py;
              s.springPull = 4;
            } else if (num === 136) {
              s.grabMode = 'pendulum';
              s.lastAngle = s.angle;
            } else if (num === 140 && !s.chainUsed) {
              s.chainUsed = true;
              s.blasts.push({x: px, y: py, r: 12, maxR: 64, c: '#ffd25a'});
              playSound('combo', muted);
            }
          }}
          onPointerUp={() => {
            const s = stateRef.current;
            if (num === 134 && s.grabMode === 'spring' && !s.springReleased) {
              s.springReleased = true;
              const power = Math.max(0.45, Math.min(1.25, 0.5 + s.springPull / 72));
              s.dropVy = -9.4 * power;
              playSound('pop', muted);
            }
            s.grabMode = null;
          }}
          onPointerCancel={() => {
            stateRef.current.grabMode = null;
          }}
        />
        {num === 130 && waterTime <= 0 && (
          <div className="absolute inset-0 rounded-2xl bg-paper/85 flex flex-col items-center justify-center gap-3 text-center p-4">
            <p className="font-display text-2xl font-bold text-ink">Hết giờ! Hứng được {score} giọt.</p>
            <button
              type="button"
              onClick={() => {
                setScore(0);
                stateRef.current.score = 0;
                setWaterTime(30);
                setWaterStarted(false);
              }}
              className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
            >
              Chơi lại 30s
            </button>
          </div>
        )}
      </div>
      {num === 128 && (
        <div className="flex items-center gap-3 w-full max-w-[340px]">
          <span className="text-xs font-mono text-ink-muted w-12">{cannonDeg}°</span>
          <input
            type="range"
            min={15}
            max={75}
            value={cannonDeg}
            onChange={(e) => setCannonDeg(Number(e.target.value))}
            className="flex-1 accent-accent"
          />
          <button
            type="button"
            onClick={() => {
              const s = stateRef.current;
              if (s.dropped) return;
              const rad = (-cannonDeg * Math.PI) / 180;
              s.dropped = true;
              s.dropX = 48 + Math.cos(rad) * 44;
              s.dropY = H - 36 + Math.sin(rad) * 44;
              s.dropVx = Math.cos(rad) * 9.2;
              s.dropVy = Math.sin(rad) * 9.2;
              playSound('click', muted);
            }}
            className="px-4 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold cursor-pointer"
          >
            Bắn
          </button>
        </div>
      )}
      {num === 137 && (
        <button
          type="button"
          onClick={() => setMagnetRepel((r) => !r)}
          className="px-5 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-semibold cursor-pointer"
        >
          Chế độ: {magnetRepel ? 'Đẩy ra' : 'Hút vào'}
        </button>
      )}
    </div>
  );
}
