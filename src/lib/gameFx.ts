// Reusable pure game-feel utilities: clamped dt, trauma screen shake,
// hitstop timer, zero-GC pooled particles, floating text popups, and Hi-DPI canvas helpers.

export function clampDt(rawSeconds: number, maxSeconds = 0.05): number {
  if (!Number.isFinite(rawSeconds) || rawSeconds < 0) return 0;
  return Math.min(rawSeconds, maxSeconds);
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function calculateComboBonus(basePoints: number, streak: number, step = 4, maxMul = 4): number {
  if (basePoints <= 0) return 0;
  const safeStreak = Math.max(0, Math.floor(streak));
  const mul = Math.min(maxMul, 1 + Math.floor(safeStreak / Math.max(1, step)));
  return Math.round(basePoints * mul);
}

export interface MedalInfo {
  tier: 'none' | 'bronze' | 'silver' | 'gold' | 'platinum';
  label: string;
  color: string;
  rim: string;
}

export function computeMedal(
  score: number,
  thresholds: [number, number, number, number] = [5, 12, 24, 40],
): MedalInfo {
  const [b, s, g, p] = thresholds;
  if (score >= p) return {tier: 'platinum', label: 'Bạch kim', color: '#e2e8f0', rim: '#64748b'};
  if (score >= g) return {tier: 'gold', label: 'Vàng', color: '#f4c542', rim: '#b45309'};
  if (score >= s) return {tier: 'silver', label: 'Bạc', color: '#cbd5e1', rim: '#475569'};
  if (score >= b) return {tier: 'bronze', label: 'Đồng', color: '#d4935d', rim: '#7c2d12'};
  return {tier: 'none', label: 'Khởi đầu', color: '#e6e1d6', rim: '#9ca3af'};
}

export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function lerpColorHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const rr = Math.round(ar + (br - ar) * clamped);
  const rg = Math.round(ag + (bg - ag) * clamped);
  const rb = Math.round(ab + (bb - ab) * clamped);
  return `rgb(${rr}, ${rg}, ${rb})`;
}

/** Decaying squared-trauma camera shake controller. */
export class ShakeController {
  trauma = 0;
  maxOffset: number;
  decayPerSec: number;
  offsetX = 0;
  offsetY = 0;
  rotation = 0;

  constructor(maxOffset = 8, decayPerSec = 2.6) {
    this.maxOffset = maxOffset;
    this.decayPerSec = decayPerSec;
  }

  add(amount: number): void {
    this.trauma = Math.min(1, this.trauma + Math.max(0, amount));
  }

  reset(): void {
    this.trauma = 0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.rotation = 0;
  }

  update(dt: number, elapsed: number): void {
    this.trauma = Math.max(0, this.trauma - this.decayPerSec * dt);
    if (this.trauma <= 0) {
      this.offsetX = 0;
      this.offsetY = 0;
      this.rotation = 0;
      return;
    }
    const shake = this.trauma * this.trauma;
    this.offsetX = (Math.sin(elapsed * 73.1) + Math.cos(elapsed * 41.7) * 0.5) * this.maxOffset * shake * 0.67;
    this.offsetY = (Math.cos(elapsed * 67.3) + Math.sin(elapsed * 37.9) * 0.5) * this.maxOffset * shake * 0.67;
    this.rotation = Math.sin(elapsed * 53.2) * 0.025 * shake;
  }
}

/** Brief freeze-frame timer for weighty impacts while rendering/shake continue. */
export class HitstopController {
  remaining = 0;

  trigger(seconds: number): void {
    this.remaining = Math.max(this.remaining, Math.max(0, seconds));
  }

  reset(): void {
    this.remaining = 0;
  }

  /** Returns true if simulation should advance this frame, false if frozen. */
  tick(dt: number): boolean {
    if (this.remaining <= 0) return true;
    this.remaining = Math.max(0, this.remaining - dt);
    return this.remaining <= 0;
  }
}

export interface FxParticle {
  active: boolean;
  kind: 'dot' | 'ring' | 'rect' | 'star' | 'text';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  maxSize: number;
  life: number;
  maxLife: number;
  gravity: number;
  rot: number;
  vRot: number;
  color: string;
  text: string;
}

/** Fixed-capacity zero-allocation particle & floating-text ring buffer. */
export class ParticlePool {
  readonly items: FxParticle[];
  private cursor = 0;

  constructor(capacity = 96) {
    this.items = Array.from({length: capacity}, () => ({
      active: false,
      kind: 'dot',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      maxSize: 4,
      life: 0,
      maxLife: 0.4,
      gravity: 0,
      rot: 0,
      vRot: 0,
      color: '#ffffff',
      text: '',
    }));
  }

  private alloc(): FxParticle {
    const p = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    p.active = true;
    p.rot = 0;
    p.vRot = 0;
    p.text = '';
    p.gravity = 0;
    return p;
  }

  clear(): void {
    for (const p of this.items) p.active = false;
  }

  burst(
    x: number,
    y: number,
    colors: string[],
    options: {
      count?: number;
      speed?: number;
      size?: number;
      life?: number;
      gravity?: number;
      kind?: 'dot' | 'rect' | 'star';
    } = {},
  ): void {
    const {
      count = 10,
      speed = 160,
      size = 4.5,
      life = 0.5,
      gravity = 320,
      kind = 'dot',
    } = options;
    for (let i = 0; i < count; i++) {
      const p = this.alloc();
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      p.kind = kind;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - (gravity > 0 ? speed * 0.3 : 0);
      p.size = size * (0.65 + Math.random() * 0.7);
      p.maxSize = p.size;
      p.life = life * (0.75 + Math.random() * 0.45);
      p.maxLife = p.life;
      p.gravity = gravity;
      p.rot = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 10;
      p.color = colors[i % colors.length];
    }
  }

  spawnRing(x: number, y: number, color: string, maxSize = 42, life = 0.38): void {
    const p = this.alloc();
    p.kind = 'ring';
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    p.size = 6;
    p.maxSize = maxSize;
    p.life = life;
    p.maxLife = life;
    p.color = color;
  }

  spawnText(x: number, y: number, text: string, color = '#1a1917', size = 15, life = 0.75): void {
    const p = this.alloc();
    p.kind = 'text';
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = -52;
    p.size = size;
    p.maxSize = size;
    p.life = life;
    p.maxLife = life;
    p.gravity = -18;
    p.color = color;
    p.text = text;
  }

  update(dt: number): void {
    for (const p of this.items) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.items) {
      if (!p.active) continue;
      const t = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      if (p.kind === 'ring') {
        const radius = p.size + (p.maxSize - p.size) * (1 - t);
        ctx.globalAlpha = t * 0.78;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, 3.5 * t);
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'text') {
        ctx.globalAlpha = Math.min(1, t * 1.6);
        ctx.font = `700 ${p.size}px "Bricolage Grotesque", "Be Vietnam Pro", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      } else if (p.kind === 'rect') {
        ctx.globalAlpha = t;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        const s = p.maxSize * (0.4 + t * 0.6);
        ctx.fillRect(-s, -s * 0.55, s * 2, s * 1.1);
      } else if (p.kind === 'star') {
        ctx.globalAlpha = t;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        const r = p.maxSize * (0.4 + t * 0.7);
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const rad = k % 2 === 0 ? r * 1.35 : r * 0.48;
          const a = (k * Math.PI) / 4;
          if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.globalAlpha = t;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, p.maxSize * t), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

/** Configure a Canvas 2D element for crisp Retina/Hi-DPI rendering at fixed logical size. */
export function setupHiDpiCanvas(
  canvas: HTMLCanvasElement,
  logicalWidth: number,
  logicalHeight: number,
): CanvasRenderingContext2D | null {
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const targetW = Math.round(logicalWidth * dpr);
  const targetH = Math.round(logicalHeight * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

/** Draw a rounded rectangle path compatible with all Canvas 2D implementations. */
export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
