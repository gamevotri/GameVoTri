import {useCallback, useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {createStudioScene} from '../../lib/threeSetup';
import type {MiniGameProps} from '../../types';
import {
  buildBounceBallScene,
  buildFlanJellyScene,
  buildMarshmallowBagScene,
  buildMochiTrayScene,
  buildPuffyCloudScene,
  buildSlimeStretchScene,
  buildJellyDripScene,
} from './squishyBuilders';
import {
  buildBubbleWrap3DScene,
  buildFoamSqueezeScene,
  buildSoftCrush3DScene,
  buildTextureBoardScene,
} from './tactileBuilders';
import type {Asmr3DCtx, Asmr3DInstance, Asmr3DMode, AsmrSwatch} from './types';

interface Asmr3DStageProps extends MiniGameProps {
  mode: Asmr3DMode;
}

function buildScene(mode: Asmr3DMode, ctx: Asmr3DCtx): Asmr3DInstance {
  switch (mode) {
    case 'marshmallow': return buildMarshmallowBagScene(ctx);
    case 'squish': return buildMochiTrayScene(ctx);
    case 'jelly': return buildFlanJellyScene(ctx);
    case 'slime': return buildSlimeStretchScene(ctx);
    case 'bounce': return buildBounceBallScene(ctx);
    case 'cloud': return buildPuffyCloudScene(ctx);
    case 'drip': return buildJellyDripScene(ctx);
    case 'foam': return buildFoamSqueezeScene(ctx);
    case 'bubblewrap': return buildBubbleWrap3DScene(ctx);
    case 'crush': return buildSoftCrush3DScene(ctx);
    case 'textures': return buildTextureBoardScene(ctx, false);
    case 'tapping': return buildTextureBoardScene(ctx, true);
  }
}

export function Asmr3DStage({mode, muted, onScore, onPlayStart}: Asmr3DStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<Asmr3DInstance | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const onPlayStartRef = useRef(onPlayStart);
  onPlayStartRef.current = onPlayStart;
  const startedRef = useRef(false);
  const countRef = useRef(0);

  const [count, setCount] = useState(0);
  const [status, setStatus] = useState('Chạm trực tiếp vào đồ vật 3D để tương tác!');
  const [primaryLabel, setPrimaryLabel] = useState('Tương tác');
  const [secondaryLabel, setSecondaryLabel] = useState('Đổi mới');
  const [swatches, setSwatches] = useState<AsmrSwatch[]>([]);
  const [activeSwatch, setActiveSwatch] = useState<string>('');

  const handlePrimary = useCallback(() => {
    instanceRef.current?.primaryAction();
  }, []);

  const handleSecondary = useCallback(() => {
    instanceRef.current?.secondaryAction();
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    startedRef.current = false;
    countRef.current = 0;
    setCount(0);
    setSwatches([]);
    setActiveSwatch('');

    const studio = createStudioScene(el, {
      bgHex: 0xf3ece0,
      fogNear: 12,
      fogFar: 28,
      cameraPos: [0, 3.0, 5.6],
      fov: 42,
      shadowSize: 6,
    });

    const clickTargets: THREE.Object3D[] = [];
    const ctx: Asmr3DCtx = {
      scene: studio.scene,
      camera: studio.camera,
      renderer: studio.renderer,
      isSoftwareGl: studio.isSoftwareGl,
      muted: mutedRef.current,
      getMuted: () => mutedRef.current,
      bumpScore: (override) => {
        if (!startedRef.current) {
          startedRef.current = true;
          onPlayStartRef.current();
        }
        const next = countRef.current + 1;
        countRef.current = next;
        setCount(next);
        onScoreRef.current(override ?? next, 'higher');
      },
      setStatus: (s) => setStatus(s),
      setSwatches: (items, activeId) => {
        setSwatches(items);
        if (activeId) setActiveSwatch(activeId);
      },
      setActiveSwatch: (id) => setActiveSwatch(id),
      clickTargets,
    };

    const instance = buildScene(mode, ctx);
    instanceRef.current = instance;
    setPrimaryLabel(instance.primaryLabel);
    setSecondaryLabel(instance.secondaryLabel);
    setStatus(instance.initialStatus);

    // Responsive portrait FOV so trays & bags never crop on narrow phones
    const applyResponsiveFov = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      const aspect = w / h;
      const targetFov = aspect < 1.1 ? Math.min(68, 42 / Math.max(0.65, aspect)) : 42;
      if (Math.abs(studio.camera.fov - targetFov) > 0.2) {
        studio.camera.fov = targetFov;
        studio.camera.updateProjectionMatrix();
      }
    };
    applyResponsiveFov();

    const ro = new ResizeObserver(() => {
      studio.resize(el.clientWidth, el.clientHeight);
      applyResponsiveFov();
    });
    ro.observe(el);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(0, 0);
    let isPointerDown = false;

    const getHit = (clientX: number, clientY: number) => {
      const rect = studio.renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, studio.camera);
      const hits = raycaster.intersectObjects(clickTargets, false);
      return hits[0] ?? null;
    };

    const onDown = (e: PointerEvent) => {
      isPointerDown = true;
      const hit = getHit(e.clientX, e.clientY);
      instance.onPointerDown?.(hit, pointerNdc);
    };
    const onMove = (e: PointerEvent) => {
      const hit = getHit(e.clientX, e.clientY);
      instance.onPointerMove?.(hit, pointerNdc, isPointerDown);
    };
    const onUp = () => {
      if (isPointerDown) {
        isPointerDown = false;
        instance.onPointerUp?.();
      }
    };

    const dom = studio.renderer.domElement;
    dom.style.cursor = 'pointer';
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      instance.update(dt, elapsed, pointerNdc);
      studio.renderer.render(studio.scene, studio.camera);
      frameId = studio.scheduleNext(tick);
    };
    frameId = studio.scheduleNext(tick);

    return () => {
      disposed = true;
      ro.disconnect();
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      studio.cancelFrame(frameId);
      instanceRef.current = null;
      studio.dispose();
    };
  }, [mode]);

  return (
    <div className="w-full flex flex-col gap-3">
      {/* 3D Interactive ASMR Viewport */}
      <div className="relative w-full h-[50vh] min-h-[340px] max-h-[500px] rounded-xl overflow-hidden border border-hairline bg-[#f3ece0]">
        <div ref={mountRef} className="w-full h-full" />
      </div>

      {/* Real Procedural Texture Swatch Strip (shown on Texture Match / Soft Tapping!) */}
      {swatches.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {swatches.map((sw) => {
            const active = activeSwatch === sw.id;
            return (
              <button
                key={sw.id}
                type="button"
                onClick={() => instanceRef.current?.onSwatchClick?.(sw.id)}
                className={`group flex flex-col items-center gap-1 p-1.5 rounded-lg border-2 transition-transform cursor-pointer active:scale-95 bg-surface ${
                  active ? 'border-accent shadow-xs' : 'border-hairline hover:border-ink/40'
                }`}
              >
                <div
                  className="w-full h-11 rounded-md border border-ink/15 bg-cover bg-center"
                  style={{backgroundImage: `url(${sw.dataUrl})`, backgroundColor: sw.color}}
                />
                <span className="text-[11px] font-semibold text-ink leading-tight">{sw.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrimary}
            className="px-3.5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer active:scale-95 transition-transform"
          >
            {primaryLabel}
          </button>
          <button
            type="button"
            onClick={handleSecondary}
            className="px-3.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-ink text-xs font-semibold cursor-pointer active:scale-95 transition-transform"
          >
            {secondaryLabel}
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-ink-muted hidden sm:inline">{status}</span>
          <span className="font-mono font-semibold text-ink tabular-nums px-2 py-1 rounded bg-surface-muted border border-hairline">
            {count} lần
          </span>
        </div>
      </div>
    </div>
  );
}
