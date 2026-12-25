import {useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowLeft, ArrowRight, ArrowUp} from 'lucide-react';

export interface Vec2 {
  x: number;
  y: number;
}

export interface DualKeyState {
  p1: {up: boolean; down: boolean; left: boolean; right: boolean; act: boolean};
  p2: {up: boolean; down: boolean; left: boolean; right: boolean; act: boolean};
}

/** Smooth shared keyboard state: P1 = WASD (+F/Space), P2 = Arrows (+L/Enter). */
export function useDualKeys(onAction?: (player: 1 | 2) => void, onDir?: (player: 1 | 2, dir: Vec2) => void) {
  const keysRef = useRef<DualKeyState>({
    p1: {up: false, down: false, left: false, right: false, act: false},
    p2: {up: false, down: false, left: false, right: false, act: false},
  });
  const onActionRef = useRef(onAction);
  const onDirRef = useRef(onDir);
  onActionRef.current = onAction;
  onDirRef.current = onDir;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      const st = keysRef.current;
      if (k === 'w') {
        st.p1.up = true;
        onDirRef.current?.(1, {x: 0, y: -1});
      } else if (k === 's') {
        st.p1.down = true;
        onDirRef.current?.(1, {x: 0, y: 1});
      } else if (k === 'a') {
        st.p1.left = true;
        onDirRef.current?.(1, {x: -1, y: 0});
        if (!e.repeat) onActionRef.current?.(1);
      } else if (k === 'd') {
        st.p1.right = true;
        onDirRef.current?.(1, {x: 1, y: 0});
      } else if (k === 'f' || k === ' ') {
        st.p1.act = true;
        if (!e.repeat) onActionRef.current?.(1);
      } else if (k === 'arrowup') {
        st.p2.up = true;
        onDirRef.current?.(2, {x: 0, y: -1});
      } else if (k === 'arrowdown') {
        st.p2.down = true;
        onDirRef.current?.(2, {x: 0, y: 1});
      } else if (k === 'arrowleft') {
        st.p2.left = true;
        onDirRef.current?.(2, {x: -1, y: 0});
      } else if (k === 'arrowright') {
        st.p2.right = true;
        onDirRef.current?.(2, {x: 1, y: 0});
      } else if (k === 'l' || k === 'enter') {
        st.p2.act = true;
        if (!e.repeat) onActionRef.current?.(2);
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const st = keysRef.current;
      if (k === 'w') st.p1.up = false;
      else if (k === 's') st.p1.down = false;
      else if (k === 'a') st.p1.left = false;
      else if (k === 'd') st.p1.right = false;
      else if (k === 'f' || k === ' ') st.p1.act = false;
      else if (k === 'arrowup') st.p2.up = false;
      else if (k === 'arrowdown') st.p2.down = false;
      else if (k === 'arrowleft') st.p2.left = false;
      else if (k === 'arrowright') st.p2.right = false;
      else if (k === 'l' || k === 'enter') st.p2.act = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  return keysRef;
}

interface VirtualJoystickProps {
  label: string;
  hint: string;
  color: string;
  verticalOnly?: boolean;
  onChange: (vec: Vec2) => void;
}

export function VirtualJoystick({
  label,
  hint,
  color,
  verticalOnly = false,
  onChange,
}: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState<Vec2>({x: 0, y: 0});
  const activeRef = useRef(false);
  const radius = 34;

  const updateFromClient = (cx: number, cy: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let dx = cx - (rect.left + rect.width / 2);
    let dy = cy - (rect.top + rect.height / 2);
    if (verticalOnly) dx = 0;
    const dist = Math.hypot(dx, dy);
    if (dist > radius) {
      dx = (dx / dist) * radius;
      dy = (dy / dist) * radius;
    }
    setKnob({x: dx, y: dy});
    onChange({x: dx / radius, y: dy / radius});
  };

  const reset = () => {
    activeRef.current = false;
    setKnob({x: 0, y: 0});
    onChange({x: 0, y: 0});
  };

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          activeRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!activeRef.current) return;
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={reset}
        onPointerCancel={reset}
        className="w-24 h-24 rounded-full border-2 border-ink bg-surface-muted relative flex items-center justify-center touch-none cursor-grab active:cursor-grabbing shadow-inner"
      >
        <div
          className="w-10 h-10 rounded-full border-2 border-ink shadow-sm pointer-events-none transition-transform duration-75"
          style={{
            backgroundColor: color,
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>
      <span className="text-[11px] font-semibold text-ink">{label}</span>
      <span className="text-[10px] font-mono text-ink-muted">{hint}</span>
    </div>
  );
}

interface MiniDpadProps {
  label: string;
  hint: string;
  color: string;
  horizontalOnly?: boolean;
  onDir: (dir: Vec2) => void;
}

export function MiniDpad({label, hint, color, horizontalOnly = false, onDir}: MiniDpadProps) {
  const btnCls =
    'w-9 h-9 rounded-lg border-2 border-ink bg-surface hover:bg-surface-muted active:scale-95 flex items-center justify-center cursor-pointer touch-none';
  return (
    <div className="flex flex-col items-center gap-1 select-none">
      {horizontalOnly ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => onDir({x: -1, y: 0})}
            className={btnCls}
            style={{borderColor: color}}
            aria-label={`${label} trái`}
          >
            <ArrowLeft className="w-4 h-4 text-ink" />
          </button>
          <button
            type="button"
            onPointerDown={() => onDir({x: 1, y: 0})}
            className={btnCls}
            style={{borderColor: color}}
            aria-label={`${label} phải`}
          >
            <ArrowRight className="w-4 h-4 text-ink" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1">
          <div />
          <button
            type="button"
            onPointerDown={() => onDir({x: 0, y: -1})}
            className={btnCls}
            style={{borderColor: color}}
            aria-label={`${label} lên`}
          >
            <ArrowUp className="w-4 h-4 text-ink" />
          </button>
          <div />
          <button
            type="button"
            onPointerDown={() => onDir({x: -1, y: 0})}
            className={btnCls}
            style={{borderColor: color}}
            aria-label={`${label} trái`}
          >
            <ArrowLeft className="w-4 h-4 text-ink" />
          </button>
          <button
            type="button"
            onPointerDown={() => onDir({x: 0, y: 1})}
            className={btnCls}
            style={{borderColor: color}}
            aria-label={`${label} xuống`}
          >
            <ArrowDown className="w-4 h-4 text-ink" />
          </button>
          <button
            type="button"
            onPointerDown={() => onDir({x: 1, y: 0})}
            className={btnCls}
            style={{borderColor: color}}
            aria-label={`${label} phải`}
          >
            <ArrowRight className="w-4 h-4 text-ink" />
          </button>
        </div>
      )}
      <span className="text-[11px] font-semibold text-ink">{label}</span>
      <span className="text-[10px] font-mono text-ink-muted">{hint}</span>
    </div>
  );
}
