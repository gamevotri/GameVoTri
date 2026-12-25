import {useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import * as THREE from 'three';
import {playSound} from '../../lib/sound';
import {createContactShadow, createStudioScene, createWoodTexture} from '../../lib/threeSetup';
import type {MiniGameProps} from '../../types';
import {
  buildAlarmClock3D,
  buildBicycle3D,
  buildBus3D,
  buildClayPot3D,
  buildComTamPlate3D,
  buildCow3D,
  buildHeartGem3D,
  buildIcedTea3D,
  buildObstacle3D,
  buildOfficeStamp3D,
  buildPaperFan3D,
  buildPest3D,
  buildRpsHand3D,
  buildRunnerPerson3D,
  buildSandal3D,
  buildSheep3D,
  buildShoppingCart3D,
  buildSodaBottle3D,
  buildSugarcaneCup3D,
  buildTrashBin3D,
} from './vn3dCatalogModels';

const StageShell: React.FC<{
  headerLeft: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({headerLeft, headerRight, children, footer}) => (
  <div className="w-full max-w-4xl mx-auto flex flex-col gap-3 select-none">
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-surface border border-hairline text-sm">
      <div className="flex items-center gap-3 min-w-0 font-medium text-ink">{headerLeft}</div>
      {headerRight && <div className="flex items-center gap-2 text-xs text-ink-muted">{headerRight}</div>}
    </div>
    {children}
    {footer && <div className="flex flex-wrap items-center justify-center gap-2">{footer}</div>}
  </div>
);

function attachResize(el: HTMLElement, studio: ReturnType<typeof createStudioScene>) {
  const ro = new ResizeObserver((entries) => {
    for (const e of entries) {
      studio.resize(e.contentRect.width, e.contentRect.height);
    }
  });
  ro.observe(el);
  return ro;
}

// ==================== 1. Oẳn Tù Tì Bịp 3D (vn-01) ====================
export const Rps3DStage: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [player, setPlayer] = useState<'rock' | 'scissors' | 'paper'>('rock');
  const [ai, setAi] = useState<'rock' | 'scissors' | 'paper'>('scissors');
  const [msg, setMsg] = useState('Chọn Búa, Kéo hoặc Bao để so tài 3D cùng AI!');

  const playerRef = useRef(player);
  const aiRef = useRef(ai);
  const clashRef = useRef(0);
  playerRef.current = player;
  aiRef.current = ai;

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const studio = createStudioScene(el, {
      bgHex: 0xf4efe6,
      cameraPos: [0, 2.5, 6.4],
      fov: 40,
    });
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 0.7, 0);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.1, 0.2, 32),
      new THREE.MeshStandardMaterial({color: 0xe6dfd3, roughness: 0.85}),
    );
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    scene.add(floor);

    const pedGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.4, 24);
    const pedL = new THREE.Mesh(pedGeo, new THREE.MeshStandardMaterial({color: 0x3b82f6, roughness: 0.5}));
    pedL.position.set(-1.65, 0.2, 0);
    pedL.castShadow = true;
    pedL.receiveShadow = true;
    scene.add(pedL);

    const pedR = new THREE.Mesh(pedGeo, new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.5}));
    pedR.position.set(1.65, 0.2, 0);
    pedR.castShadow = true;
    pedR.receiveShadow = true;
    scene.add(pedR);

    const handsL = {
      rock: buildRpsHand3D('rock'),
      scissors: buildRpsHand3D('scissors'),
      paper: buildRpsHand3D('paper'),
    };
    const handsR = {
      rock: buildRpsHand3D('rock'),
      scissors: buildRpsHand3D('scissors'),
      paper: buildRpsHand3D('paper'),
    };
    (['rock', 'scissors', 'paper'] as const).forEach((k) => {
      handsL[k].rotation.y = Math.PI / 2;
      handsL[k].scale.setScalar(1.3);
      handsL[k].position.set(-1.65, 1.05, 0);
      scene.add(handsL[k]);

      handsR[k].rotation.y = -Math.PI / 2;
      handsR[k].scale.setScalar(1.3);
      handsR[k].position.set(1.65, 1.05, 0);
      scene.add(handsR[k]);
    });

    const ro = attachResize(el, studio);
    let alive = true;
    let rafId = 0;
    let last = performance.now();

    const tick = () => {
      if (!alive) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (clashRef.current > 0) clashRef.current = Math.max(0, clashRef.current - dt * 2.8);
      const t = now * 0.0025;
      const lunge = Math.sin(clashRef.current * Math.PI) * 0.65;

      (['rock', 'scissors', 'paper'] as const).forEach((k) => {
        handsL[k].visible = playerRef.current === k;
        handsR[k].visible = aiRef.current === k;
        if (handsL[k].visible) {
          handsL[k].position.set(-1.65 + lunge, 1.08 + Math.sin(t) * 0.08, 0);
          handsL[k].rotation.z = -lunge * 0.35;
        }
        if (handsR[k].visible) {
          handsR[k].position.set(1.65 - lunge, 1.08 + Math.cos(t) * 0.08, 0);
          handsR[k].rotation.z = lunge * 0.35;
        }
      });

      renderer.render(scene, camera);
      rafId = studio.scheduleNext(tick);
    };
    rafId = studio.scheduleNext(tick);

    return () => {
      alive = false;
      studio.cancelFrame(rafId);
      ro.disconnect();
      studio.dispose();
    };
  }, []);

  const play = (pick: 'rock' | 'scissors' | 'paper') => {
    onPlayStart();
    const opts: ('rock' | 'scissors' | 'paper')[] = ['rock', 'scissors', 'paper'];
    const aiPick = opts[Math.floor(Math.random() * 3)];
    setPlayer(pick);
    setAi(aiPick);
    clashRef.current = 1;
    if (pick === aiPick) {
      playSound('tick', muted);
      setMsg('Hòa nhau! Ra chiêu lại xem nào.');
      return;
    }
    const win =
      (pick === 'rock' && aiPick === 'scissors') ||
      (pick === 'scissors' && aiPick === 'paper') ||
      (pick === 'paper' && aiPick === 'rock');
    if (win) {
      const next = streak + 1;
      setStreak(next);
      if (next > best) {
        setBest(next);
        onScore(next, 'higher');
      }
      playSound('win', muted);
      setMsg(next >= 3 ? `Quá đỉnh! Chuỗi thắng ${next} trận liên tiếp!` : 'Bạn thắng rồi! Giữ chuỗi ngay!');
    } else {
      playSound('error', muted);
      setStreak(0);
      setMsg('AI đọc bài quá chuẩn! Chuỗi thắng reset về 0.');
    }
  };

  return (
    <StageShell
      headerLeft={
        <span>
          Chuỗi thắng: <strong className="text-[#E04626] tabular-nums">{streak}</strong>
        </span>
      }
      headerRight={
        <span>
          Kỷ lục: <strong className="tabular-nums">{best}</strong>
        </span>
      }
      footer={
        <>
          {(
            [
              {id: 'rock', label: 'Chọn Búa'},
              {id: 'scissors', label: 'Chọn Kéo'},
              {id: 'paper', label: 'Chọn Bao'},
            ] as const
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => play(c.id)}
              className="px-5 py-2.5 rounded-xl bg-ink text-paper hover:bg-[#2a2825] text-sm font-semibold transition active:scale-95 cursor-pointer"
            >
              {c.label}
            </button>
          ))}
        </>
      }
    >
      <div className="relative h-[300px] sm:h-[340px] rounded-2xl overflow-hidden border border-hairline bg-[#f4efe6]">
        <div ref={hostRef} className="w-full h-full" />
        <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#2563eb] text-white text-xs font-semibold">
          Bạn
        </div>
        <div className="pointer-events-none absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#e04626] text-white text-xs font-semibold">
          AI Bịp
        </div>
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-lg bg-surface/95 border border-hairline text-xs font-semibold text-ink whitespace-nowrap">
          {msg}
        </div>
      </div>
    </StageShell>
  );
};

// ==================== 2. Shared 3D Clicker / Mash Stage ====================
export type Clicker3DVariant =
  | 'icedtea'
  | 'sugarcane'
  | 'fan'
  | 'heart'
  | 'milk'
  | 'pump'
  | 'deadline'
  | 'elevator'
  | 'flashsale';

export const Clicker3DStage: React.FC<
  MiniGameProps & {
    variant: Clicker3DVariant;
    durationSec: number;
    unit: string;
    btnLabel: string;
    altLabel?: string;
    targetGoal?: number;
  }
> = ({muted, onScore, onPlayStart, variant, durationSec, unit, btnLabel, altLabel, targetGoal}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [timeLeft, setTimeLeft] = useState(durationSec);
  const [count, setCount] = useState(0);
  const [lastSide, setLastSide] = useState<'L' | 'R'>('R');
  const [saleOpen, setSaleOpen] = useState(variant !== 'flashsale');

  const impulseRef = useRef(0);
  const progressRef = useRef(0);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;

  const start = () => {
    onPlayStart();
    setCount(0);
    setTimeLeft(durationSec);
    setPhase('playing');
    setSaleOpen(variant !== 'flashsale');
    progressRef.current = 0;
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('done');
          onScoreRef.current(progressRef.current, 'higher');
          playSound('win', mutedRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (variant !== 'flashsale' || phase !== 'playing') return;
    const t = window.setInterval(() => {
      setSaleOpen((s) => !s);
    }, 1350);
    return () => window.clearInterval(t);
  }, [variant, phase]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const bgByVariant: Record<Clicker3DVariant, number> = {
      icedtea: 0xdcf4ff,
      sugarcane: 0xecfccb,
      fan: 0xfff3d6,
      heart: 0xffe4ec,
      milk: 0xecfdf5,
      pump: 0xe6f2ff,
      deadline: 0xefe9f8,
      elevator: 0xe2e8f0,
      flashsale: 0xfff1eb,
    };

    const studio = createStudioScene(el, {
      bgHex: bgByVariant[variant],
      cameraPos: [0, 2.3, 6.2],
      fov: 42,
    });
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 0.85, 0);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.5, 0.2, 32),
      new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.82}),
    );
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    scene.add(floor);

    const shadow = createContactShadow(1.4, 0.3);
    scene.add(shadow);

    const heroGroup = new THREE.Group();
    const extraGroup = new THREE.Group();
    scene.add(heroGroup, extraGroup);

    let secondaryObj: THREE.Object3D | null = null;
    if (variant === 'icedtea') {
      const m = buildIcedTea3D();
      m.scale.setScalar(1.35);
      heroGroup.add(m);
    } else if (variant === 'sugarcane') {
      const m = buildSugarcaneCup3D();
      m.scale.setScalar(1.35);
      heroGroup.add(m);
    } else if (variant === 'fan') {
      const m = buildPaperFan3D();
      m.scale.setScalar(1.35);
      heroGroup.add(m);
    } else if (variant === 'heart') {
      const m = buildHeartGem3D();
      m.scale.setScalar(1.4);
      heroGroup.add(m);
    } else if (variant === 'milk') {
      const m = buildCow3D();
      m.scale.setScalar(1.25);
      heroGroup.add(m);
      const bucket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.32, 0.52, 16),
        new THREE.MeshStandardMaterial({color: 0x0284c7, roughness: 0.35}),
      );
      bucket.position.set(1.3, 0.26, 0.4);
      bucket.castShadow = true;
      extraGroup.add(bucket);
      secondaryObj = bucket;
    } else if (variant === 'pump') {
      const m = buildBicycle3D();
      m.scale.setScalar(1.2);
      heroGroup.add(m);
    } else if (variant === 'deadline') {
      const runner = buildRunnerPerson3D(0x7c3aed);
      runner.scale.setScalar(1.1);
      runner.position.set(0.9, 0, 0);
      runner.rotation.y = Math.PI / 2;
      heroGroup.add(runner);
      const boulder = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.95, 1),
        new THREE.MeshStandardMaterial({color: 0xdc2626, roughness: 0.55}),
      );
      boulder.position.set(-1.5, 0.95, 0);
      boulder.castShadow = true;
      extraGroup.add(boulder);
      secondaryObj = boulder;
    } else if (variant === 'elevator') {
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 2.3, 1.8),
        new THREE.MeshStandardMaterial({color: 0x94a3b8, roughness: 0.4, metalness: 0.25, transparent: true, opacity: 0.45}),
      );
      cabin.position.y = 1.15;
      cabin.castShadow = true;
      extraGroup.add(cabin);
      for (let i = 0; i < 6; i++) {
        const w = buildRunnerPerson3D([0x2563eb, 0xe04626, 0x16a34a, 0xf59e0b, 0x8b5cf6, 0xec4899][i]);
        w.position.set(((i % 3) - 1) * 0.65, 0, i < 3 ? -0.35 : 0.35);
        w.scale.setScalar(0.85);
        w.visible = false;
        heroGroup.add(w);
      }
    } else {
      const cart = buildShoppingCart3D();
      cart.scale.setScalar(1.3);
      heroGroup.add(cart);
    }

    // Floating feedback cubes
    const fxPool: {mesh: THREE.Mesh; vy: number; life: number}[] = [];
    for (let i = 0; i < 12; i++) {
      const fx = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({
          color: variant === 'heart' ? 0xf43f5e : variant === 'flashsale' ? 0xf97316 : 0x38bdf8,
          roughness: 0.25,
        }),
      );
      fx.visible = false;
      scene.add(fx);
      fxPool.push({mesh: fx, vy: 0, life: 0});
    }

    const spawnBurst = () => {
      for (const item of fxPool) {
        if (item.life <= 0) {
          item.life = 1;
          item.vy = 2.4 + Math.random() * 1.4;
          item.mesh.position.set((Math.random() - 0.5) * 1.3, 1.0, (Math.random() - 0.5) * 0.8);
          item.mesh.visible = true;
          break;
        }
      }
    };

    const onPointerDown = () => {
      if (variant === 'milk') return;
      if (phaseRef.current === 'ready') return;
      if (phaseRef.current === 'playing') {
        spawnBurst();
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const ro = attachResize(el, studio);
    let alive = true;
    let rafId = 0;
    let last = performance.now();

    const tick = () => {
      if (!alive) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (impulseRef.current > 0) {
        impulseRef.current = Math.max(0, impulseRef.current - dt * 4);
      }
      const bounce = impulseRef.current;

      if (variant === 'fan') {
        heroGroup.rotation.z = Math.sin(now * 0.012 + bounce * 6) * (0.2 + bounce * 0.7);
      } else if (variant === 'deadline' && secondaryObj) {
        secondaryObj.rotation.z -= dt * 3.5;
        heroGroup.position.y = Math.abs(Math.sin(now * 0.012)) * 0.18;
      } else if (variant === 'elevator') {
        const shown = Math.min(6, Math.floor(progressRef.current / 2) + (progressRef.current > 0 ? 1 : 0));
        heroGroup.children.forEach((c, idx) => {
          c.visible = idx < shown;
          if (c.visible) c.position.y = Math.abs(Math.sin(now * 0.008 + idx)) * 0.08;
        });
      } else {
        heroGroup.rotation.y = Math.sin(now * 0.0018) * 0.35;
        const sc = 1 + bounce * 0.18;
        heroGroup.scale.set(sc, 1 - bounce * 0.08, sc);
        if (secondaryObj && variant === 'milk') {
          secondaryObj.scale.y = 1 + Math.min(0.5, progressRef.current * 0.01);
        }
      }

      for (const item of fxPool) {
        if (item.life > 0) {
          item.life -= dt * 1.4;
          item.mesh.position.y += item.vy * dt;
          item.mesh.rotation.y += dt * 4;
          item.mesh.scale.setScalar(Math.max(0.01, item.life));
          if (item.life <= 0) item.mesh.visible = false;
        }
      }

      renderer.render(scene, camera);
      rafId = studio.scheduleNext(tick);
    };
    rafId = studio.scheduleNext(tick);

    return () => {
      alive = false;
      studio.cancelFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      ro.disconnect();
      studio.dispose();
    };
  }, [variant]);

  const triggerAction = (side?: 'L' | 'R') => {
    if (phase === 'ready') {
      start();
      return;
    }
    if (phase !== 'playing') return;
    if (variant === 'milk' && side) {
      if (side === lastSide) return;
      setLastSide(side);
    }
    if (variant === 'flashsale' && !saleOpen) {
      playSound('error', muted);
      return;
    }
    impulseRef.current = 1;
    const step = variant === 'milk' ? 50 : variant === 'pump' ? 5 : 1;
    const next = count + step;
    progressRef.current = next;
    setCount(next);
    playSound('pop', muted);
    if (targetGoal && next >= targetGoal) {
      setPhase('done');
      onScore(next + timeLeft * 10, 'higher');
      playSound('win', muted);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'playing') return;
      if (variant === 'milk') {
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') triggerAction('L');
        if (e.code === 'KeyD' || e.code === 'ArrowRight') triggerAction('R');
      } else if (e.code === 'Space') {
        e.preventDefault();
        triggerAction();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <StageShell
      headerLeft={
        <span>
          Kết quả: <strong className="text-[#E04626] tabular-nums">{count}</strong> {unit}
          {targetGoal ? ` / ${targetGoal}` : ''}
        </span>
      }
      headerRight={
        <span>
          Còn: <strong className="tabular-nums">{timeLeft}s</strong>
        </span>
      }
      footer={
        phase === 'playing' ? (
          variant === 'milk' ? (
            <>
              <button
                type="button"
                onClick={() => triggerAction('L')}
                className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  lastSide === 'R' ? 'bg-[#16a34a] text-white' : 'bg-surface border border-hairline text-ink'
                }`}
              >
                Vắt bên TRÁI (A)
              </button>
              <button
                type="button"
                onClick={() => triggerAction('R')}
                className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  lastSide === 'L' ? 'bg-[#16a34a] text-white' : 'bg-surface border border-hairline text-ink'
                }`}
              >
                {altLabel || 'Vắt bên PHẢI (D)'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => triggerAction()}
              className={`px-8 py-3 rounded-xl text-sm font-semibold transition active:scale-95 cursor-pointer ${
                variant === 'flashsale' && !saleOpen
                  ? 'bg-surface border border-hairline text-ink-muted'
                  : 'bg-[#E04626] hover:bg-[#c53a1e] text-white'
              }`}
            >
              {variant === 'flashsale'
                ? saleOpen
                  ? 'CHỐT ĐƠN NGAY!'
                  : 'Chờ mở Flash Sale...'
                : btnLabel}
            </button>
          )
        ) : (
          <button
            type="button"
            onClick={start}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-ink text-paper hover:bg-[#2a2825] text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{phase === 'done' ? 'Chơi lại' : 'Bắt đầu ngay'}</span>
          </button>
        )
      }
    >
      <div className="relative h-[300px] sm:h-[340px] rounded-2xl overflow-hidden border border-hairline">
        <div
          ref={hostRef}
          onClick={() => phase === 'playing' && variant !== 'milk' && triggerAction()}
          className="w-full h-full cursor-pointer"
        />
        {variant === 'flashsale' && phase === 'playing' && (
          <div
            className={`pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg text-xs font-bold ${
              saleOpen ? 'bg-[#16a34a] text-white' : 'bg-[#dc2626] text-white'
            }`}
          >
            {saleOpen ? 'MỞ SALE 0 ĐỒNG — BẤM LIỀN!' : 'CHỜ ĐỒNG HỒ MỞ...'}
          </div>
        )}
      </div>
    </StageShell>
  );
};

// ==================== 3. Cứu Nồi Cá Kho 3D (vn-29) ====================
export const FishPot3DStage: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [heat, setHeat] = useState(0);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState('Bật bếp rồi nhấn TẮT BẾP khi độ chín đạt 80–95%!');

  const heatRef = useRef(0);
  heatRef.current = heat;

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      setHeat((h) => {
        const next = h + 1.65;
        if (next >= 100) {
          setRunning(false);
          playSound('error', muted);
          setMsg('Cháy khét nồi cá kho mất rồi!');
          return 100;
        }
        return next;
      });
    }, 55);
    return () => window.clearInterval(t);
  }, [running, muted]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const studio = createStudioScene(el, {bgHex: 0xf7efe4, cameraPos: [0, 3.2, 5.2], fov: 40});
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 0.7, 0);

    const stove = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.65, 0.3, 24),
      new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.55}),
    );
    stove.position.y = 0.15;
    scene.add(stove);

    const flame = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.15, 0.08, 24),
      new THREE.MeshStandardMaterial({color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.8}),
    );
    flame.position.y = 0.33;
    scene.add(flame);

    const pot = buildClayPot3D();
    pot.position.y = 0.36;
    pot.scale.setScalar(1.25);
    scene.add(pot);

    const bubbles: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 10),
        new THREE.MeshStandardMaterial({color: 0xfde68a, roughness: 0.2}),
      );
      b.position.set(Math.cos(i) * 0.5, 1.05, Math.sin(i) * 0.5);
      scene.add(b);
      bubbles.push(b);
    }

    const ro = attachResize(el, studio);
    let alive = true;
    let rafId = 0;

    const tick = () => {
      if (!alive) return;
      const now = performance.now() * 0.004;
      const h = heatRef.current / 100;
      (flame.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3 + h * 1.4;
      flame.scale.setScalar(0.8 + h * 0.35);
      bubbles.forEach((b, idx) => {
        b.position.y = 1.02 + ((now * (0.4 + h * 1.2) + idx * 0.2) % 0.65);
        b.scale.setScalar(0.4 + h * 0.8);
      });
      pot.rotation.y = Math.sin(now * 0.35) * 0.1;
      renderer.render(scene, camera);
      rafId = studio.scheduleNext(tick);
    };
    rafId = studio.scheduleNext(tick);

    return () => {
      alive = false;
      studio.cancelFrame(rafId);
      ro.disconnect();
      studio.dispose();
    };
  }, []);

  const stopPot = () => {
    setRunning(false);
    if (heat >= 80 && heat <= 95) {
      const pts = Math.round(heat);
      const ns = score + pts;
      setScore(ns);
      onScore(ns, 'higher');
      playSound('win', muted);
      setMsg(`Quá chuẩn! Cá kho chín thơm (${pts}%), +${pts} điểm!`);
    } else if (heat < 80) {
      playSound('tick', muted);
      setMsg(`Còn hơi sống (${Math.round(heat)}%)! Đợi đến 80–95% nhé.`);
    } else {
      playSound('error', muted);
      setMsg('Hơi quá lửa rồi!');
    }
  };

  return (
    <StageShell
      headerLeft={
        <span>
          Điểm cá kho: <strong className="text-[#B45309] tabular-nums">{score}</strong>
        </span>
      }
      headerRight={
        <span>
          Độ chín: <strong className="tabular-nums">{Math.round(heat)}%</strong>
        </span>
      }
      footer={
        !running ? (
          <button
            type="button"
            onClick={() => {
              onPlayStart();
              setHeat(0);
              setRunning(true);
              setMsg('Đang kho lửa liu riu... canh đúng vùng vàng 80–95%!');
            }}
            className="px-6 py-2.5 rounded-xl bg-ink text-paper text-sm font-semibold cursor-pointer"
          >
            Bật bếp kho cá
          </button>
        ) : (
          <button
            type="button"
            onClick={stopPot}
            className="px-8 py-2.5 rounded-xl bg-[#E04626] text-white text-sm font-semibold cursor-pointer"
          >
            TẮT BẾP NGAY!
          </button>
        )
      }
    >
      <div className="relative h-[280px] sm:h-[320px] rounded-2xl overflow-hidden border border-hairline">
        <div ref={hostRef} className="w-full h-full" />
        <div className="pointer-events-none absolute top-3 left-4 right-4 bg-surface/95 rounded-xl p-2.5 border border-hairline">
          <div className="relative h-4 bg-[#e5e0d5] rounded-full overflow-hidden">
            <div className="absolute top-0 bottom-0 left-[80%] w-[15%] bg-[#FACC15]/80 border-x-2 border-[#b45309]" />
            <div
              className={`h-full transition-all duration-75 ${heat > 95 ? 'bg-[#dc2626]' : 'bg-[#ea580c]'}`}
              style={{width: `${heat}%`}}
            />
          </div>
          <p className="text-xs font-medium text-ink text-center mt-1.5">{msg}</p>
        </div>
      </div>
    </StageShell>
  );
};

// ==================== 4. Đếm Cừu Vào Giấc 3D (vn-30) ====================
export const CountSheep3DStage: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [count, setCount] = useState(0);
  const jumpRef = useRef(0);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const studio = createStudioScene(el, {bgHex: 0x1e2547, fogNear: 10, fogFar: 24, cameraPos: [0, 2.3, 6.4], fov: 42});
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 0.9, 0);

    const meadow = new THREE.Mesh(
      new THREE.CylinderGeometry(5, 5, 0.25, 32),
      new THREE.MeshStandardMaterial({color: 0x1f4d3a, roughness: 0.9}),
    );
    meadow.position.y = -0.12;
    scene.add(meadow);

    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.7, 20, 20),
      new THREE.MeshStandardMaterial({color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.65}),
    );
    moon.position.set(2.8, 3.2, -3.5);
    scene.add(moon);

    const fence = buildObstacle3D('fence');
    fence.scale.set(1.2, 1.15, 1.2);
    scene.add(fence);

    const sheep = buildSheep3D();
    sheep.scale.setScalar(1.25);
    scene.add(sheep);

    const ro = attachResize(el, studio);
    let alive = true;
    let rafId = 0;

    const tick = () => {
      if (!alive) return;
      const now = performance.now() * 0.0018;
      if (jumpRef.current > 0) jumpRef.current = Math.max(0, jumpRef.current - 0.03);
      const u = (now % 1);
      const x = -2.6 + u * 5.2;
      const y = Math.sin(u * Math.PI) * 1.45 + Math.sin(jumpRef.current * Math.PI) * 0.4;
      sheep.position.set(x, y, 0);
      sheep.rotation.z = Math.cos(u * Math.PI) * -0.25;
      renderer.render(scene, camera);
      rafId = studio.scheduleNext(tick);
    };
    rafId = studio.scheduleNext(tick);

    return () => {
      alive = false;
      studio.cancelFrame(rafId);
      ro.disconnect();
      studio.dispose();
    };
  }, []);

  const countOne = () => {
    onPlayStart();
    jumpRef.current = 1;
    const next = count + 1;
    setCount(next);
    onScore(next, 'higher');
    playSound('pop', muted);
  };

  return (
    <StageShell
      headerLeft={
        <span>
          Đã đếm: <strong className="text-[#4F46E5] tabular-nums">{count}</strong> chú cừu
        </span>
      }
      footer={
        <button
          type="button"
          onClick={countOne}
          className="px-7 py-2.5 rounded-xl bg-ink text-paper text-sm font-semibold cursor-pointer"
        >
          Đếm +1 chú cừu
        </button>
      }
    >
      <div className="relative h-[300px] sm:h-[340px] rounded-2xl overflow-hidden border border-hairline">
        <div ref={hostRef} onClick={countOne} className="w-full h-full cursor-pointer" />
      </div>
    </StageShell>
  );
};

// ==================== 5. Chụp Ảnh Đúng Khoảnh Khắc 3D (vn-59) ====================
export const GroupPhoto3DStage: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [score, setScore] = useState(0);
  const [readyCount, setReadyCount] = useState(0);
  const [msg, setMsg] = useState('Chờ cả 4 nhân vật quay mặt về ống kính rồi bấm Chụp ngay!');

  const statesRef = useRef([true, false, true, true]);
  const flashRef = useRef(0);

  useEffect(() => {
    const t = window.setInterval(() => {
      statesRef.current = statesRef.current.map(() => Math.random() > 0.34);
      setReadyCount(statesRef.current.filter(Boolean).length);
    }, 620);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const studio = createStudioScene(el, {bgHex: 0xfef2f8, cameraPos: [0, 2.2, 6.4], fov: 42});
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 0.9, 0);

    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.35, 1.4),
      new THREE.MeshStandardMaterial({color: 0x78350f, roughness: 0.75}),
    );
    bench.position.set(0, 0.18, 0);
    scene.add(bench);

    const colors = [0xec4899, 0x3b82f6, 0x16a34a, 0xf59e0b];
    const figures = colors.map((col, idx) => {
      const fig = buildRunnerPerson3D(col);
      fig.position.set(-1.65 + idx * 1.1, 0.35, 0);
      fig.scale.setScalar(1.05);
      scene.add(fig);
      return fig;
    });

    const ro = attachResize(el, studio);
    let alive = true;
    let rafId = 0;

    const tick = () => {
      if (!alive) return;
      const now = performance.now() * 0.005;
      if (flashRef.current > 0) flashRef.current = Math.max(0, flashRef.current - 0.05);
      figures.forEach((f, idx) => {
        const good = statesRef.current[idx];
        const targetRot = good ? 0 : idx % 2 === 0 ? 1.85 : -1.85;
        f.rotation.y += (targetRot - f.rotation.y) * 0.22;
        f.position.y = 0.35 + (good ? Math.abs(Math.sin(now + idx)) * 0.12 : 0);
      });
      renderer.render(scene, camera);
      rafId = studio.scheduleNext(tick);
    };
    rafId = studio.scheduleNext(tick);

    return () => {
      alive = false;
      studio.cancelFrame(rafId);
      ro.disconnect();
      studio.dispose();
    };
  }, []);

  const snap = () => {
    onPlayStart();
    flashRef.current = 1;
    const allGood = statesRef.current.every(Boolean);
    if (allGood) {
      const ns = score + 100;
      setScore(ns);
      onScore(ns, 'higher');
      playSound('win', muted);
      setMsg('Tách! Bức ảnh 10 điểm không có nhưng!');
    } else {
      playSound('error', muted);
      setMsg(`Ôi! Có ${4 - readyCount} bạn đang quay mặt đi chỗ khác rồi.`);
    }
  };

  return (
    <StageShell
      headerLeft={
        <span>
          Điểm ảnh đẹp: <strong className="text-[#EC4899] tabular-nums">{score}</strong>
        </span>
      }
      headerRight={
        <span>
          Sẵn sàng: <strong className="tabular-nums">{readyCount}/4</strong>
        </span>
      }
      footer={
        <button
          type="button"
          onClick={snap}
          className="px-7 py-2.5 rounded-xl bg-[#EC4899] hover:bg-[#db2777] text-white text-sm font-semibold cursor-pointer"
        >
          CHỤP ẢNH NGAY!
        </button>
      }
    >
      <div className="relative h-[290px] sm:h-[330px] rounded-2xl overflow-hidden border border-hairline">
        <div ref={hostRef} className="w-full h-full" />
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-lg bg-surface/95 border border-hairline text-xs font-medium text-ink whitespace-nowrap">
          {msg}
        </div>
      </div>
    </StageShell>
  );
};

// ==================== 6. Khỉ Vượt Cầu Tre 3D (vn-69) ====================
export const StickBridge3DStage: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [gap, setGap] = useState(2.2);
  const [growing, setGrowing] = useState(false);
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState('Nhấn giữ để kéo dài gậy tre rồi thả đúng lúc!');

  const lenRef = useRef(0);
  const gapRef = useRef(gap);
  const growingRef = useRef(false);
  gapRef.current = gap;
  growingRef.current = growing;

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const studio = createStudioScene(el, {bgHex: 0xecfdf5, cameraPos: [0, 3.0, 6.8], fov: 42});
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 1.0, 0);

    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 14),
      new THREE.MeshStandardMaterial({color: 0x7dd3fc, roughness: 0.25}),
    );
    water.rotation.x = -Math.PI / 2;
    scene.add(water);

    const pillarMat = new THREE.MeshStandardMaterial({color: 0x14532d, roughness: 0.85});
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 1.2), pillarMat);
    pillarL.position.set(-2.2, 0.9, 0);
    pillarL.castShadow = true;
    scene.add(pillarL);

    const pillarR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 1.2), pillarMat);
    pillarR.position.set(-1.1 + gapRef.current, 0.9, 0);
    pillarR.castShadow = true;
    scene.add(pillarR);

    const stickPivot = new THREE.Group();
    stickPivot.position.set(-1.65, 1.82, 0);
    const stickMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.09, 1, 10),
      new THREE.MeshStandardMaterial({color: 0xa16207, roughness: 0.65}),
    );
    stickMesh.rotation.z = -Math.PI / 2;
    stickMesh.position.x = 0.5;
    stickPivot.add(stickMesh);
    scene.add(stickPivot);

    const hero = buildRunnerPerson3D(0x92400e);
    hero.position.set(-2.2, 1.8, 0);
    hero.rotation.y = Math.PI / 2;
    scene.add(hero);

    const ro = attachResize(el, studio);
    let alive = true;
    let rafId = 0;

    const tick = () => {
      if (!alive) return;
      if (growingRef.current) {
        lenRef.current = Math.min(4.8, lenRef.current + 0.09);
      }
      pillarR.position.x = -1.65 + gapRef.current + 0.55;
      stickMesh.scale.y = Math.max(0.05, lenRef.current);
      stickMesh.position.x = lenRef.current * 0.5;
      stickPivot.visible = lenRef.current > 0.04;
      renderer.render(scene, camera);
      rafId = studio.scheduleNext(tick);
    };
    rafId = studio.scheduleNext(tick);

    return () => {
      alive = false;
      studio.cancelFrame(rafId);
      ro.disconnect();
      studio.dispose();
    };
  }, []);

  const release = () => {
    if (!growing) return;
    setGrowing(false);
    const l = lenRef.current;
    if (l >= gap - 0.12 && l <= gap + 0.95) {
      const ns = score + 1;
      setScore(ns);
      onScore(ns, 'higher');
      playSound('win', muted);
      setMsg(`Bắc cầu chuẩn! Qua trụ ${ns}!`);
      window.setTimeout(() => {
        lenRef.current = 0;
        setGap(1.5 + Math.random() * 2.2);
      }, 450);
    } else {
      playSound('error', muted);
      setMsg(l < gap - 0.12 ? 'Gậy tre ngắn quá! Rớt suối rồi!' : 'Gậy tre dài quá! Vượt lố trụ bên kia!');
      window.setTimeout(() => {
        lenRef.current = 0;
      }, 500);
    }
  };

  return (
    <StageShell
      headerLeft={
        <span>
          Đã qua: <strong className="text-[#15803D] tabular-nums">{score}</strong> trụ
        </span>
      }
      footer={
        <button
          type="button"
          onPointerDown={() => {
            onPlayStart();
            lenRef.current = 0;
            setGrowing(true);
          }}
          onPointerUp={release}
          onPointerLeave={release}
          className="px-8 py-3 rounded-xl bg-ink text-paper text-sm font-semibold cursor-pointer"
        >
          NHẤN GIỮ KÉO GẬY TRE
        </button>
      }
    >
      <div className="relative h-[280px] sm:h-[320px] rounded-2xl overflow-hidden border border-hairline">
        <div ref={hostRef} className="w-full h-full" />
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-lg bg-surface/95 border border-hairline text-xs font-medium text-ink whitespace-nowrap">
          {msg}
        </div>
      </div>
    </StageShell>
  );
};

// ==================== 7. Ném Dép Tổ Ong 3D (vn-73) ====================
export const SandalThrow3DStage: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [angle, setAngle] = useState(40);
  const [power, setPower] = useState(65);
  const [score, setScore] = useState(0);
  const [targetKind, setTargetKind] = useState<'clock' | 'roach'>('clock');
  const [msg, setMsg] = useState('Chỉnh góc & lực rồi ném dép trúng mục tiêu 3D!');

  const projRef = useRef<{active: boolean; x: number; y: number; vx: number; vy: number}>({
    active: false,
    x: -2.4,
    y: 0.4,
    vx: 0,
    vy: 0,
  });
  const targetXRef = useRef(2.0);
  const targetKindRef = useRef(targetKind);
  targetKindRef.current = targetKind;

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const studio = createStudioScene(el, {bgHex: 0xfef3c7, cameraPos: [0, 2.6, 6.8], fov: 42});
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 1.0, 0);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 14),
      new THREE.MeshStandardMaterial({color: 0xfde68a, roughness: 0.88}),
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const sandal = buildSandal3D();
    sandal.scale.setScalar(1.25);
    sandal.position.set(-2.4, 0.4, 0);
    scene.add(sandal);

    const clockTarget = buildAlarmClock3D();
    clockTarget.scale.setScalar(1.3);
    clockTarget.position.set(2.0, 0.8, 0);
    scene.add(clockTarget);

    const roachTarget = buildPest3D('roach');
    roachTarget.scale.setScalar(1.3);
    roachTarget.position.set(2.0, 0.7, 0);
    scene.add(roachTarget);

    const ro = attachResize(el, studio);
    let alive = true;
    let rafId = 0;

    const tick = () => {
      if (!alive) return;
      clockTarget.visible = targetKindRef.current === 'clock';
      roachTarget.visible = targetKindRef.current === 'roach';
      clockTarget.position.x = targetXRef.current;
      roachTarget.position.x = targetXRef.current;

      const p = projRef.current;
      if (p.active) {
        p.x += p.vx * 0.04;
        p.y += p.vy * 0.04;
        p.vy -= 0.16;
        sandal.position.set(p.x, Math.max(0.2, p.y), 0);
        sandal.rotation.z -= 0.25;
        if (Math.hypot(p.x - targetXRef.current, p.y - 0.8) < 0.75) {
          p.active = false;
          playSound('win', muted);
          setScore((s) => {
            const ns = s + 25;
            onScore(ns, 'higher');
            return ns;
          });
          setMsg('Bốp!! Trúng phóc mục tiêu +25 điểm!');
          targetXRef.current = 0.8 + Math.random() * 1.9;
          setTargetKind((k) => (k === 'clock' ? 'roach' : 'clock'));
        } else if (p.y <= 0.15 || p.x > 4.2) {
          p.active = false;
          playSound('error', muted);
          setMsg('Hụt mất rồi! Chỉnh lại góc ném nhé.');
        }
      } else {
        sandal.position.set(-2.4, 0.4, 0);
        sandal.rotation.z = 0;
      }

      renderer.render(scene, camera);
      rafId = studio.scheduleNext(tick);
    };
    rafId = studio.scheduleNext(tick);

    return () => {
      alive = false;
      studio.cancelFrame(rafId);
      ro.disconnect();
      studio.dispose();
    };
  }, [muted, onScore]);

  const throwSandal = () => {
    onPlayStart();
    if (projRef.current.active) return;
    const rad = (angle * Math.PI) / 180;
    const v = 1.6 + (power / 100) * 2.1;
    projRef.current = {
      active: true,
      x: -2.4,
      y: 0.5,
      vx: Math.cos(rad) * v * 1.8,
      vy: Math.sin(rad) * v * 1.9,
    };
    playSound('whoosh', muted);
  };

  return (
    <StageShell
      headerLeft={
        <span>
          Điểm ném dép: <strong className="text-[#E04626] tabular-nums">{score}</strong>
        </span>
      }
      headerRight={
        <span>
          Góc {angle}° · Lực {power}%
        </span>
      }
      footer={
        <div className="w-full flex flex-wrap items-center justify-center gap-4">
          <label className="text-xs text-ink-muted flex items-center gap-2">
            Góc {angle}°
            <input type="range" min={15} max={75} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
          </label>
          <label className="text-xs text-ink-muted flex items-center gap-2">
            Lực {power}%
            <input type="range" min={35} max={100} value={power} onChange={(e) => setPower(Number(e.target.value))} />
          </label>
          <button
            type="button"
            onClick={throwSandal}
            className="px-6 py-2.5 rounded-xl bg-[#E04626] hover:bg-[#c53a1e] text-white text-sm font-semibold cursor-pointer"
          >
            NÉM DÉP TỔ ONG
          </button>
        </div>
      }
    >
      <div className="relative h-[280px] sm:h-[320px] rounded-2xl overflow-hidden border border-hairline">
        <div ref={hostRef} className="w-full h-full" />
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-lg bg-surface/95 border border-hairline text-xs font-medium text-ink whitespace-nowrap">
          {msg}
        </div>
      </div>
    </StageShell>
  );
};

// ==================== 8. Tháp Đĩa Cơm Tấm 3D (vn-81) ====================
export const BalancePlate3DStage: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState(0);
  const [sec, setSec] = useState(0);
  const [active, setActive] = useState(false);

  const tiltRef = useRef(0);
  tiltRef.current = tilt;

  useEffect(() => {
    if (!active) return;
    const t = window.setInterval(() => {
      setSec((s) => {
        const ns = s + 1;
        onScore(ns, 'higher');
        return ns;
      });
      setTilt((x) => {
        const drift = (Math.random() - 0.5) * 9 + (x > 0 ? 3.5 : -3.5);
        const nx = x + drift;
        if (Math.abs(nx) >= 42) {
          setActive(false);
          playSound('error', muted);
          return nx > 0 ? 45 : -45;
        }
        return nx;
      });
    }, 320);
    return () => window.clearInterval(t);
  }, [active, muted, onScore]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const studio = createStudioScene(el, {bgHex: 0xfef3c7, cameraPos: [0, 2.8, 6.2], fov: 42});
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 1.4, 0);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.1, 0.2, 24),
      new THREE.MeshStandardMaterial({color: 0xfde68a, roughness: 0.85}),
    );
    floor.position.y = -0.1;
    scene.add(floor);

    const tower = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const plate = buildComTamPlate3D();
      plate.position.y = 0.25 + i * 0.34;
      tower.add(plate);
    }
    scene.add(tower);

    const ro = attachResize(el, studio);
    let alive = true;
    let rafId = 0;
    const tick = () => {
      if (!alive) return;
      const targetZ = (-tiltRef.current * Math.PI) / 180;
      tower.rotation.z += (targetZ - tower.rotation.z) * 0.25;
      renderer.render(scene, camera);
      rafId = studio.scheduleNext(tick);
    };
    rafId = studio.scheduleNext(tick);

    return () => {
      alive = false;
      studio.cancelFrame(rafId);
      ro.disconnect();
      studio.dispose();
    };
  }, []);

  return (
    <StageShell
      headerLeft={
        <span>
          Giữ thăng bằng: <strong className="text-[#B45309] tabular-nums">{sec}</strong> giây
        </span>
      }
      footer={
        active ? (
          <>
            <button
              type="button"
              onClick={() => setTilt((x) => x - 11)}
              className="px-6 py-2.5 rounded-xl bg-surface border border-hairline text-ink text-sm font-semibold cursor-pointer"
            >
              Nghiêng TRÁI
            </button>
            <button
              type="button"
              onClick={() => setTilt((x) => x + 11)}
              className="px-6 py-2.5 rounded-xl bg-surface border border-hairline text-ink text-sm font-semibold cursor-pointer"
            >
              Nghiêng PHẢI
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              onPlayStart();
              setTilt(4);
              setSec(0);
              setActive(true);
            }}
            className="px-7 py-2.5 rounded-xl bg-ink text-paper text-sm font-semibold cursor-pointer"
          >
            {sec > 0 ? 'Thử giữ thăng bằng lại' : 'Bắt đầu giữ đĩa cơm'}
          </button>
        )
      }
    >
      <div className="relative h-[290px] sm:h-[330px] rounded-2xl overflow-hidden border border-hairline">
        <div ref={hostRef} className="w-full h-full" />
      </div>
    </StageShell>
  );
};

// ==================== 9. Cú Ném Chuẩn Xác 3D (vn-94) ====================
export const PaperToss3DStage: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [wind, setWind] = useState(1.2);
  const [aim, setAim] = useState(0);
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState('Nhìn hướng gió và chỉnh độ lệch để ném giấy lọt sọt rác 3D!');

  const ballRef = useRef<{active: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number}>({
    active: false,
    x: 0,
    y: 0.4,
    z: 2.8,
    vx: 0,
    vy: 0,
    vz: 0,
  });

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const studio = createStudioScene(el, {bgHex: 0xecfdf5, cameraPos: [0, 2.5, 6.2], fov: 44});
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 0.8, -1.2);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({color: 0xdbeafe, map: createWoodTexture(renderer, '#d9e3ec', '#cbd5e1'), roughness: 0.78}),
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const bin = buildTrashBin3D();
    bin.position.set(0, 0, -2.0);
    bin.scale.setScalar(1.3);
    scene.add(bin);

    const ball = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.8}),
    );
    ball.position.set(0, 0.4, 2.8);
    ball.castShadow = true;
    scene.add(ball);

    const ro = attachResize(el, studio);
    let alive = true;
    let rafId = 0;

    const tick = () => {
      if (!alive) return;
      const b = ballRef.current;
      if (b.active) {
        b.x += b.vx * 0.04;
        b.y += b.vy * 0.04;
        b.z += b.vz * 0.04;
        b.vy -= 0.14;
        ball.position.set(b.x, Math.max(0.2, b.y), b.z);
        ball.rotation.x += 0.2;
        ball.rotation.y += 0.15;
        if (b.z <= -1.7) {
          b.active = false;
          if (Math.abs(b.x) <= 0.65 && b.y <= 1.25) {
            playSound('win', muted);
            setScore((s) => {
              const ns = s + 1;
              onScore(ns, 'higher');
              return ns;
            });
            setMsg('Chuẩn không cần chỉnh! Lọt sọt rác!');
          } else {
            playSound('error', muted);
            setMsg('Lệch rồi! Gió thổi bay ra ngoài sọt.');
          }
          setWind(Number(((Math.random() - 0.5) * 4).toFixed(1)));
        }
      } else {
        ball.position.set(0, 0.4, 2.8);
      }

      renderer.render(scene, camera);
      rafId = studio.scheduleNext(tick);
    };
    rafId = studio.scheduleNext(tick);

    return () => {
      alive = false;
      studio.cancelFrame(rafId);
      ro.disconnect();
      studio.dispose();
    };
  }, [muted, onScore]);

  const toss = () => {
    onPlayStart();
    if (ballRef.current.active) return;
    ballRef.current = {
      active: true,
      x: 0,
      y: 0.45,
      z: 2.8,
      vx: aim * 0.12 + wind * 0.35,
      vy: 2.35,
      vz: -3.2,
    };
    playSound('whoosh', muted);
  };

  return (
    <StageShell
      headerLeft={
        <span>
          Vào sọt: <strong className="text-[#0F766E] tabular-nums">{score}</strong> quả
        </span>
      }
      headerRight={
        <span>
          Gió: <strong>{wind >= 0 ? `→ ${wind}` : `← ${Math.abs(wind)}`} m/s</strong>
        </span>
      }
      footer={
        <div className="w-full flex flex-wrap items-center justify-center gap-4">
          <label className="text-xs text-ink-muted flex items-center gap-2">
            Chỉnh hướng {aim}
            <input type="range" min={-15} max={15} value={aim} onChange={(e) => setAim(Number(e.target.value))} />
          </label>
          <button
            type="button"
            onClick={toss}
            className="px-7 py-2.5 rounded-xl bg-ink text-paper text-sm font-semibold cursor-pointer"
          >
            NÉM GIẤY VÀO SỌT
          </button>
        </div>
      }
    >
      <div className="relative h-[280px] sm:h-[320px] rounded-2xl overflow-hidden border border-hairline">
        <div ref={hostRef} className="w-full h-full" />
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-lg bg-surface/95 border border-hairline text-xs font-medium text-ink whitespace-nowrap">
          {msg}
        </div>
      </div>
    </StageShell>
  );
};

// ==================== 10. Gauge Hero 3D (vn-70, vn-75, vn-98, vn-99) ====================
export const GaugeHero3DStage: React.FC<
  MiniGameProps & {
    variant: 'soda' | 'apple' | 'bus' | 'stamp';
    targetStart: number;
    targetEnd: number;
    label: string;
    unit: string;
  }
> = ({muted, onScore, onPlayStart, variant, targetStart, targetEnd, label, unit}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState(0);
  const [dir, setDir] = useState(1);
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState(`Nhấn ${label} đúng vùng xanh mục tiêu!`);

  const posRef = useRef(0);
  const hitFxRef = useRef(0);
  posRef.current = pos;

  useEffect(() => {
    const t = window.setInterval(() => {
      setPos((p) => {
        const np = p + dir * 3.1;
        if (np >= 100) {
          setDir(-1);
          return 100;
        }
        if (np <= 0) {
          setDir(1);
          return 0;
        }
        return np;
      });
    }, 30);
    return () => window.clearInterval(t);
  }, [dir]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const bgMap = {
      soda: 0xffe4e6,
      apple: 0xfef2f2,
      bus: 0xe0f2fe,
      stamp: 0xf8fafc,
    };
    const studio = createStudioScene(el, {bgHex: bgMap[variant], cameraPos: [0, 2.3, 6.4], fov: 42});
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 0.9, 0);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 14),
      new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.85}),
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const hero =
      variant === 'soda'
        ? buildSodaBottle3D()
        : variant === 'bus'
          ? buildBus3D()
          : variant === 'stamp'
            ? buildOfficeStamp3D()
            : (() => {
                const g = new THREE.Group();
                const apple = new THREE.Mesh(
                  new THREE.SphereGeometry(0.65, 18, 18),
                  new THREE.MeshStandardMaterial({color: 0xef4444, roughness: 0.25}),
                );
                apple.position.y = 1.05;
                apple.castShadow = true;
                const stem = new THREE.Mesh(
                  new THREE.CylinderGeometry(0.05, 0.06, 0.35, 8),
                  new THREE.MeshStandardMaterial({color: 0x78350f}),
                );
                stem.position.y = 1.75;
                g.add(apple, stem);
                return g;
              })();

    hero.scale.setScalar(1.25);
    scene.add(hero);

    const ro = attachResize(el, studio);
    let alive = true;
    let rafId = 0;

    const tick = () => {
      if (!alive) return;
      if (hitFxRef.current > 0) hitFxRef.current = Math.max(0, hitFxRef.current - 0.04);
      const u = posRef.current / 100;
      if (variant === 'bus' || variant === 'apple') {
        hero.position.x = -2.6 + u * 5.2;
        hero.position.y = Math.sin(hitFxRef.current * Math.PI) * 0.55;
      } else if (variant === 'soda') {
        hero.position.y = Math.sin(hitFxRef.current * Math.PI) * 2.2;
        hero.rotation.z = Math.sin(u * Math.PI * 2) * 0.15;
      } else {
        hero.position.y = 0.7 - Math.sin(hitFxRef.current * Math.PI) * 0.65;
        hero.position.x = -1.6 + u * 3.2;
      }
      renderer.render(scene, camera);
      rafId = studio.scheduleNext(tick);
    };
    rafId = studio.scheduleNext(tick);

    return () => {
      alive = false;
      studio.cancelFrame(rafId);
      ro.disconnect();
      studio.dispose();
    };
  }, [variant]);

  const strike = () => {
    onPlayStart();
    hitFxRef.current = 1;
    if (pos >= targetStart && pos <= targetEnd) {
      const pts = variant === 'soda' ? Math.round(pos * 1.4) : 1;
      const ns = score + pts;
      setScore(ns);
      onScore(ns, 'higher');
      playSound('win', muted);
      setMsg(variant === 'soda' ? `Phóng vọt ${pts}m cực đã!` : `Chuẩn xác! (${Math.round(pos)}%)`);
    } else {
      playSound('error', muted);
      setMsg('Lệch nhịp mục tiêu rồi! Thử lại nào.');
    }
  };

  return (
    <StageShell
      headerLeft={
        <span>
          Kết quả: <strong className="text-[#E04626] tabular-nums">{score}</strong> {unit}
        </span>
      }
      footer={
        <button
          type="button"
          onClick={strike}
          className="px-8 py-2.5 rounded-xl bg-ink text-paper text-sm font-semibold cursor-pointer"
        >
          {label}
        </button>
      }
    >
      <div className="relative h-[280px] sm:h-[320px] rounded-2xl overflow-hidden border border-hairline">
        <div ref={hostRef} className="w-full h-full" />
        <div className="pointer-events-none absolute top-3 left-4 right-4 bg-surface/95 rounded-xl p-2.5 border border-hairline">
          <div className="relative h-5 bg-[#e5e0d5] rounded-full overflow-hidden">
            <div
              className="absolute top-0 bottom-0 bg-[#22c55e]/75"
              style={{left: `${targetStart}%`, width: `${targetEnd - targetStart}%`}}
            />
            <div
              className="absolute top-0 bottom-0 w-2 bg-ink rounded-full -translate-x-1/2"
              style={{left: `${pos}%`}}
            />
          </div>
          <p className="text-xs font-medium text-ink text-center mt-1.5">{msg}</p>
        </div>
      </div>
    </StageShell>
  );
};
