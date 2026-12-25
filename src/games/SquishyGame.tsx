import {useEffect, useRef, useState} from 'react';
import {playSquish} from '../lib/asmrAudio';
import type {MiniGameProps} from '../types';

interface SquishyToy {
  id: string;
  label: string;
  baseColor: string;
  shadeColor: string;
  highlightColor: string;
  cheekColor: string;
  kind: 'cat' | 'bun' | 'toast' | 'berry' | 'duck';
}

const TOYS: SquishyToy[] = [
  {
    id: 'cat',
    label: 'Mèo ú',
    baseColor: '#f7c873',
    shadeColor: '#db9f40',
    highlightColor: '#fff2cf',
    cheekColor: '#f29b9b',
    kind: 'cat',
  },
  {
    id: 'bun',
    label: 'Bánh bao',
    baseColor: '#faf5eb',
    shadeColor: '#dfd4c0',
    highlightColor: '#ffffff',
    cheekColor: '#f5b0a8',
    kind: 'bun',
  },
  {
    id: 'toast',
    label: 'Bánh mì bơ',
    baseColor: '#e8c488',
    shadeColor: '#a87038',
    highlightColor: '#faebc8',
    cheekColor: '#ed9e87',
    kind: 'toast',
  },
  {
    id: 'berry',
    label: 'Dâu kem',
    baseColor: '#f28b93',
    shadeColor: '#c95c68',
    highlightColor: '#ffd4d8',
    cheekColor: '#ffe2e5',
    kind: 'berry',
  },
  {
    id: 'duck',
    label: 'Vịt vàng',
    baseColor: '#f7d85c',
    shadeColor: '#d4ab26',
    highlightColor: '#fff4bd',
    cheekColor: '#f2966d',
    kind: 'duck',
  },
];

const POINTS = 28;

export function SquishyGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const [toyIdx, setToyIdx] = useState(0);
  const [bouncy, setBouncy] = useState(false);
  const [squishCount, setSquishCount] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const toyRef = useRef<SquishyToy>(TOYS[0]);
  const bouncyRef = useRef(false);
  const mutedRef = useRef(muted);
  const startedRef = useRef(false);

  // Soft-body radial displacement array & velocities
  const dispRef = useRef<number[]>(Array(POINTS).fill(0));
  const velRef = useRef<number[]>(Array(POINTS).fill(0));
  const pointerRef = useRef<{active: boolean; x: number; y: number; downAt: number}>({
    active: false,
    x: 0,
    y: 0,
    downAt: 0,
  });
  const globalSquashRef = useRef(0);
  const globalSquashVelRef = useRef(0);

  toyRef.current = TOYS[toyIdx];
  bouncyRef.current = bouncy;
  mutedRef.current = muted;

  const triggerPoke = (x: number, y: number, w: number, h: number, strength = 1) => {
    const cx = w / 2;
    const cy = h / 2 + 12;
    const dx = x - cx;
    const dy = y - cy;
    const ang = Math.atan2(dy, dx);
    const dist = Math.hypot(dx, dy);
    if (dist > 145) return;

    const disp = dispRef.current;
    const vel = velRef.current;
    for (let i = 0; i < POINTS; i++) {
      const a = (i / POINTS) * Math.PI * 2;
      let diff = Math.abs(a - ang);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < 1.15) {
        const push = Math.cos((diff / 1.15) * (Math.PI / 2)) * 28 * strength;
        vel[i] -= push * 0.48;
      } else {
        // volume conservation bulge opposite poke
        vel[i] += 2.2 * strength;
      }
    }
    globalSquashVelRef.current += 0.11 * strength;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(parent.clientWidth, 280);
      const h = 330;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    const loop = () => {
      const w = canvas.clientWidth || 500;
      const h = canvas.clientHeight || 330;
      const toy = toyRef.current;
      const isBouncy = bouncyRef.current;

      const disp = dispRef.current;
      const vel = velRef.current;

      // Apply continuous hold pressure if user holds finger/mouse
      if (pointerRef.current.active) {
        const cx = w / 2;
        const cy = h / 2 + 12;
        const dx = pointerRef.current.x - cx;
        const dy = pointerRef.current.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < 130) {
          const ang = Math.atan2(dy, dx);
          for (let i = 0; i < POINTS; i++) {
            const a = (i / POINTS) * Math.PI * 2;
            let diff = Math.abs(a - ang);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            if (diff < 1.1) {
              const target = -Math.cos((diff / 1.1) * (Math.PI / 2)) * 32;
              vel[i] += (target - disp[i]) * 0.14;
            }
          }
          globalSquashRef.current += (0.18 - globalSquashRef.current) * 0.14;
        }
      }

      // Spring-mass physics (slow rise vs bouncy jelly)
      const stiffness = isBouncy ? 0.14 : 0.045;
      const damping = isBouncy ? 0.86 : 0.72;
      const neighborPull = isBouncy ? 0.18 : 0.25;

      for (let i = 0; i < POINTS; i++) {
        const left = disp[(i - 1 + POINTS) % POINTS];
        const right = disp[(i + 1) % POINTS];
        const force = -disp[i] * stiffness + ((left + right) / 2 - disp[i]) * neighborPull;
        vel[i] = (vel[i] + force) * damping;
      }
      for (let i = 0; i < POINTS; i++) {
        disp[i] = Math.max(-54, Math.min(34, disp[i] + vel[i]));
      }

      globalSquashVelRef.current =
        (globalSquashVelRef.current - globalSquashRef.current * (isBouncy ? 0.16 : 0.055)) *
        (isBouncy ? 0.84 : 0.75);
      globalSquashRef.current += globalSquashVelRef.current;

      // Soft studio mat backdrop
      ctx.fillStyle = '#f4ece6';
      ctx.fillRect(0, 0, w, h);

      // Subtle polka mat dots
      ctx.fillStyle = 'rgba(202,180,168,0.28)';
      for (let x = 28; x < w; x += 42) {
        for (let y = 28; y < h; y += 42) {
          ctx.beginPath();
          ctx.arc(x, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const cx = w / 2;
      const cy = h / 2 + 12;
      const rx = 104 * (1 + globalSquashRef.current * 0.65);
      const ry = (toy.kind === 'bun' ? 88 : 96) * (1 - globalSquashRef.current * 0.45);

      // Ground shadow
      ctx.fillStyle = 'rgba(130,104,88,0.22)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + ry + 10, rx * 0.92, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Build organic soft-body blob contour
      const pts: Array<{x: number; y: number}> = [];
      for (let i = 0; i < POINTS; i++) {
        const a = (i / POINTS) * Math.PI * 2;
        let modX = rx;
        let modY = ry;
        if (toy.kind === 'toast') {
          const sq = Math.pow(Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), -0.22);
          modX *= sq * 0.92;
          modY *= sq * 0.9;
        } else if (toy.kind === 'berry' && Math.sin(a) > 0) {
          modX *= 1 - Math.sin(a) * 0.24;
        } else if (toy.kind === 'bun' && Math.sin(a) > 0.2) {
          modY *= 0.85;
        }
        const rOff = disp[i];
        pts.push({
          x: cx + Math.cos(a) * (modX + rOff),
          y: cy + Math.sin(a) * (modY + rOff),
        });
      }

      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < POINTS; i++) {
        const curr = pts[i];
        const next = pts[(i + 1) % POINTS];
        const mx = (curr.x + next.x) / 2;
        const my = (curr.y + next.y) / 2;
        if (i === 0) {
          const prev = pts[POINTS - 1];
          ctx.moveTo((prev.x + curr.x) / 2, (prev.y + curr.y) / 2);
        }
        ctx.quadraticCurveTo(curr.x, curr.y, mx, my);
      }
      ctx.closePath();

      // Soft pillowy radial shading
      const bodyGrad = ctx.createRadialGradient(
        cx - rx * 0.3,
        cy - ry * 0.34,
        14,
        cx,
        cy + 10,
        Math.max(rx, ry) * 1.15,
      );
      bodyGrad.addColorStop(0, toy.highlightColor);
      bodyGrad.addColorStop(0.55, toy.baseColor);
      bodyGrad.addColorStop(1, toy.shadeColor);
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      ctx.lineWidth = 3.5;
      ctx.strokeStyle = toy.kind === 'toast' ? '#8c5523' : 'rgba(26,25,23,0.75)';
      ctx.stroke();

      // Ears / Leaf / Butter detail
      if (toy.kind === 'cat') {
        const drawEar = (dir: number) => {
          ctx.beginPath();
          ctx.moveTo(cx + dir * 28, cy - ry + 12 + disp[21] * 0.4);
          ctx.lineTo(cx + dir * 68, cy - ry - 26 + disp[21] * 0.5);
          ctx.lineTo(cx + dir * 78, cy - ry + 34 + disp[21] * 0.3);
          ctx.closePath();
          ctx.fillStyle = toy.baseColor;
          ctx.fill();
          ctx.stroke();
        };
        drawEar(-1);
        drawEar(1);
      } else if (toy.kind === 'berry') {
        ctx.fillStyle = '#4e9c6b';
        ctx.strokeStyle = '#234a31';
        ctx.lineWidth = 3;
        for (let l = -1; l <= 1; l++) {
          ctx.beginPath();
          ctx.ellipse(
            cx + l * 26,
            cy - ry + 12 + disp[21] * 0.45,
            24,
            11,
            l * 0.35,
            0,
            Math.PI * 2,
          );
          ctx.fill();
          ctx.stroke();
        }
      } else if (toy.kind === 'toast') {
        // Melting butter pat
        ctx.fillStyle = '#fae17c';
        ctx.strokeStyle = '#b58d22';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(cx - 22, cy - ry * 0.45 + disp[21] * 0.25, 44, 24, 6);
        ctx.fill();
        ctx.stroke();
      } else if (toy.kind === 'bun') {
        // Top pleats
        ctx.strokeStyle = '#cbbca6';
        ctx.lineWidth = 2.5;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(cx + k * 5, cy - ry + 10 + disp[21] * 0.4);
          ctx.lineTo(cx + k * 14, cy - ry + 26 + disp[21] * 0.4);
          ctx.stroke();
        }
      }

      // Glossy specular sheen
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.35, cy - ry * 0.35, 22, 11, -0.5, 0, Math.PI * 2);
      ctx.fill();

      // Cute sleepy/squished face follows global squash
      const eyeY = cy + 2 + globalSquashRef.current * 14;
      const eyeSquished = globalSquashRef.current > 0.08 || pointerRef.current.active;

      ctx.strokeStyle = '#1a1917';
      ctx.fillStyle = '#1a1917';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';

      if (eyeSquished) {
        // Happy squished > < eyes
        ctx.beginPath();
        ctx.moveTo(cx - 34, eyeY - 6);
        ctx.lineTo(cx - 22, eyeY);
        ctx.lineTo(cx - 34, eyeY + 6);
        ctx.moveTo(cx + 34, eyeY - 6);
        ctx.lineTo(cx + 22, eyeY);
        ctx.lineTo(cx + 34, eyeY + 6);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(cx - 26, eyeY, 5.5, 0, Math.PI * 2);
        ctx.arc(cx + 26, eyeY, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(cx - 28, eyeY - 2, 1.8, 0, Math.PI * 2);
        ctx.arc(cx + 24, eyeY - 2, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rosy cheeks
      ctx.fillStyle = toy.cheekColor;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(cx - 46, eyeY + 12, 12, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 46, eyeY + 12, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Mouth / Duck beak
      if (toy.kind === 'duck') {
        ctx.fillStyle = '#f28738';
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(cx, eyeY + 12, 16, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(cx - 10, eyeY + 12);
        ctx.quadraticCurveTo(cx - 5, eyeY + 18, cx, eyeY + 12);
        ctx.quadraticCurveTo(cx + 5, eyeY + 18, cx + 10, eyeY + 12);
        ctx.stroke();
      }

      ctx.restore();
      raf = window.requestAnimationFrame(loop);
    };

    raf = window.requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  const handlePress = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const lw = canvas.clientWidth || rect.width;
    const lh = canvas.clientHeight || rect.height;
    const x = (clientX - rect.left) * (rect.width > 0 ? lw / rect.width : 1);
    const y = (clientY - rect.top) * (rect.height > 0 ? lh / rect.height : 1);
    pointerRef.current = {active: true, x, y, downAt: Date.now()};

    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }

    playSquish(mutedRef.current, bouncyRef.current);
    triggerPoke(x, y, lw, lh, 1.15);

    setSquishCount((c) => {
      const next = c + 1;
      onScore(next, 'higher');
      return next;
    });
  };

  return (
    <div className="w-full flex flex-col items-center gap-4 select-none">
      {/* Top quiet stats & feel toggle */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-ink-muted tabular-nums">
          Đã bóp <strong className="text-ink font-mono">{squishCount}</strong> lần
        </span>

        <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline">
          <button
            type="button"
            onClick={() => setBouncy(false)}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
              !bouncy ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Chậm đàn hồi
          </button>
          <button
            type="button"
            onClick={() => setBouncy(true)}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
              bouncy ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Nảy giòn
          </button>
        </div>
      </div>

      {/* Toy picker */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {TOYS.map((t, idx) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setToyIdx(idx)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
              toyIdx === idx
                ? 'bg-ink text-cream border-ink font-semibold'
                : 'bg-surface border-hairline text-ink hover:bg-surface-muted'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/20"
              style={{backgroundColor: t.baseColor}}
            />
            {t.label}
          </button>
        ))}
      </div>

      {/* Squishy canvas */}
      <div className="w-full rounded-2xl overflow-hidden border border-hairline bg-[#f4ece6]">
        <canvas
          ref={canvasRef}
          className="w-full h-[330px] block touch-none cursor-pointer"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            handlePress(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!pointerRef.current.active) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const lw = e.currentTarget.clientWidth || rect.width;
            const lh = e.currentTarget.clientHeight || rect.height;
            pointerRef.current.x = (e.clientX - rect.left) * (rect.width > 0 ? lw / rect.width : 1);
            pointerRef.current.y = (e.clientY - rect.top) * (rect.height > 0 ? lh / rect.height : 1);
          }}
          onPointerUp={() => {
            pointerRef.current.active = false;
          }}
          onPointerLeave={() => {
            pointerRef.current.active = false;
          }}
        />
      </div>

      <p className="text-xs text-ink-muted text-center">
        Chạm hoặc giữ đè bất kỳ góc nào để nắn bóp em squishy. Chuyển giữa chế độ chậm đàn hồi (slow-rise) và nảy giòn kiểu thạch.
      </p>
    </div>
  );
}
