import {useCallback, useEffect, useRef, useState} from 'react';
import {Mic, MicOff, RotateCcw} from 'lucide-react';
import * as THREE from 'three';
import {playSound} from '../../lib/sound';
import {playReveal} from '../../lib/asmrAudio';
import {createContactShadow, createStudioScene} from '../../lib/threeSetup';
import type {MiniGameProps} from '../../types';
import {
  buildApricotBlossom3D,
  buildBalloon3D,
  buildBanhChung3D,
  buildBanhMi3D,
  buildBasket3D,
  buildBicycle3D,
  buildBobaCup3D,
  buildCar3D,
  buildCatRider3D,
  buildChicken3D,
  buildCoconut3D,
  buildDino3D,
  buildDuck3D,
  buildEnvelope3D,
  buildFirefly3D,
  buildFish3D,
  buildFrog3D,
  buildLightningBolt3D,
  buildNoodleBowl3D,
  buildObstacle3D,
  buildOfficeChair3D,
  buildPest3D,
  buildRunnerPerson3D,
  buildSandal3D,
  buildScooter3D,
  buildTruck3D,
  buildWeedTuft3D,
  buildYellowDog3D,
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

// ==================== 35. Nhổ Cỏ Thần Tốc (3D Top-Down Paddy Field + Hidden Secrets) ====================
export const FieldMow3DStage: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [mowedCount, setMowedCount] = useState(0);
  const [totalTufts, setTotalTufts] = useState(56);
  const [foundSecrets, setFoundSecrets] = useState<string[]>([]);
  const [latestSecret, setLatestSecret] = useState<string>('Rê hoặc chạm lên ruộng để cắt cỏ và tìm bí mật ẩn dưới gốc!');
  const [resetTick, setResetTick] = useState(0);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const onStartRef = useRef(onPlayStart);
  onStartRef.current = onPlayStart;
  const mowAllHintRef = useRef<() => void>(() => {});

  useEffect(() => {
    setMowedCount(0);
    setFoundSecrets([]);
    setLatestSecret('Rê hoặc chạm lên ruộng để cắt cỏ và tìm bí mật ẩn dưới gốc!');
  }, [resetTick]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    // Fixed top-down camera looking over an outdoor rice-paddy field
    const studio = createStudioScene(el, {
      bgHex: 0xd9f2d0,
      cameraPos: [0, 10.6, 2.6],
      fov: 40,
    });
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 0, 0);

    // Paddy field soil & raised mud dikes (bờ ruộng)
    const soilMat = new THREE.MeshStandardMaterial({color: 0x6b4c35, roughness: 0.94, metalness: 0.02});
    const dikeMat = new THREE.MeshStandardMaterial({color: 0x4d7c3f, roughness: 0.88, metalness: 0.02});
    const ditchMat = new THREE.MeshStandardMaterial({color: 0x38bdf8, roughness: 0.16, metalness: 0.15});

    const outerGrass = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshStandardMaterial({color: 0x86efac, roughness: 0.92}),
    );
    outerGrass.rotation.x = -Math.PI / 2;
    outerGrass.position.y = -0.05;
    scene.add(outerGrass);

    const fieldBed = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.22, 6.4), soilMat);
    fieldBed.position.y = -0.06;
    fieldBed.receiveShadow = true;
    scene.add(fieldBed);

    // Dike frame around the paddy plot
    for (const [x, z, w, d] of [
      [0, -3.35, 9.2, 0.48],
      [0, 3.35, 9.2, 0.48],
      [-4.45, 0, 0.48, 7.18],
      [4.45, 0, 0.48, 7.18],
    ] as const) {
      const dike = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, d), dikeMat);
      dike.position.set(x, 0.14, z);
      dike.receiveShadow = true;
      dike.castShadow = true;
      scene.add(dike);
    }

    // Irrigation ditch along far dike
    const ditch = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.08, 0.68), ditchMat);
    ditch.position.set(0, 0.02, -4.05);
    scene.add(ditch);

    // 6 Hidden 3D Secrets buried under the grass clumps
    const secretSpecs = [
      {name: 'Dép Tổ Ong Vàng', x: -2.4, z: -1.4, build: () => buildSandal3D()},
      {name: 'Ếch Đồng May Mắn', x: 2.3, z: -1.5, build: () => buildFrog3D()},
      {name: 'Bao Lì Xì Bí Ẩn', x: 0.1, z: 0.1, build: () => buildEnvelope3D(false)},
      {name: 'Trái Dừa Bến Tre', x: -2.2, z: 1.5, build: () => buildCoconut3D()},
      {name: 'Bánh Chưng Cổ Truyền', x: 2.4, z: 1.4, build: () => buildBanhChung3D()},
      {name: 'Tô Bún Bò Khổng Lồ', x: 0.0, z: -1.8, build: () => buildNoodleBowl3D()},
    ];

    const secrets = secretSpecs.map((sp) => {
      const group = sp.build();
      group.position.set(sp.x, -0.14, sp.z);
      group.scale.setScalar(0.85);
      const glow = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.62, 22),
        new THREE.MeshBasicMaterial({color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0}),
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = 0.22;
      group.add(glow);
      scene.add(group);
      return {...sp, group, glowMat: glow.material as THREE.MeshBasicMaterial, found: false, popT: 0};
    });

    // Dense grid of 56 interactive 3D weed/grass tufts across the field
    const tufts: Array<{mesh: THREE.Group; x: number; z: number; cut: boolean}> = [];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 8; c++) {
        const x = -3.5 + c * 1.0 + ((r % 2) * 0.22 - 0.11);
        const z = -2.4 + r * 0.8 + ((c % 2) * 0.15 - 0.07);
        const tuft = buildWeedTuft3D();
        const s = 1.08 + ((r * 7 + c) % 4) * 0.12;
        tuft.scale.set(s, s * 1.15, s);
        tuft.position.set(x, 0.04, z);
        tuft.rotation.y = ((r * 13 + c * 29) % 10) * 0.6;
        scene.add(tuft);
        tufts.push({mesh: tuft, x, z, cut: false});
      }
    }
    setTotalTufts(tufts.length);

    // Top-down mower / blade ring cursor following pointer
    const cutterRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.045, 10, 28),
      new THREE.MeshBasicMaterial({color: 0x22c55e, transparent: true, opacity: 0.85}),
    );
    cutterRing.rotation.x = Math.PI / 2;
    cutterRing.position.set(0, 0.32, 0);
    scene.add(cutterRing);

    const bladeCross = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.04, 0.12),
      new THREE.MeshStandardMaterial({color: 0xe2e8f0, metalness: 0.85, roughness: 0.2}),
    );
    bladeCross.position.y = 0.28;
    scene.add(bladeCross);

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.05);
    const hitPt = new THREE.Vector3(0, 0.05, 0);
    const chips: Array<{mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number}> = [];
    const chipGeo = new THREE.BoxGeometry(0.1, 0.22, 0.06);
    const chipMat = new THREE.MeshStandardMaterial({color: 0x22c55e, roughness: 0.65});

    let started = false;
    let pointerDown = false;
    let cutTotal = 0;

    const cutAt = (wx: number, wz: number) => {
      if (!started) {
        started = true;
        onStartRef.current();
      }
      let cutNow = 0;
      for (const t of tufts) {
        if (t.cut) continue;
        if (Math.hypot(t.x - wx, t.z - wz) <= 1.02) {
          t.cut = true;
          t.mesh.visible = false;
          cutTotal++;
          cutNow++;
          for (let k = 0; k < 2; k++) {
            const c = new THREE.Mesh(chipGeo, chipMat);
            c.position.set(t.x, 0.35, t.z);
            scene.add(c);
            chips.push({
              mesh: c,
              vx: (Math.random() - 0.5) * 2.5,
              vy: 2.0 + Math.random() * 1.4,
              vz: (Math.random() - 0.5) * 2.5,
              life: 0.42,
            });
          }
        }
      }
      if (cutNow > 0) {
        playSound('click', mutedRef.current);
        setMowedCount(cutTotal);
        let revealedBonus = 0;
        const newlyFound: string[] = [];
        for (const sec of secrets) {
          if (sec.found) continue;
          const covered = tufts.some((t) => !t.cut && Math.hypot(t.x - sec.x, t.z - sec.z) <= 1.15);
          if (!covered) {
            sec.found = true;
            sec.popT = 1;
            newlyFound.push(sec.name);
            revealedBonus += 15;
          }
        }
        if (newlyFound.length > 0) {
          playReveal(mutedRef.current, 'rare');
          setFoundSecrets((prev) => [...prev, ...newlyFound]);
          setLatestSecret(`Tìm thấy bí mật dưới cỏ: ${newlyFound[newlyFound.length - 1]}!`);
        }
        const totalFoundCount = secrets.filter((s) => s.found).length;
        onScoreRef.current(cutTotal + totalFoundCount * 15 + revealedBonus, 'higher');
      }
    };

    mowAllHintRef.current = () => {
      const next = tufts.find((t) => !t.cut);
      if (next) {
        hitPt.set(next.x, 0.05, next.z);
        cutAt(next.x, next.z);
      }
    };

    const projectPointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      raycaster.ray.intersectPlane(groundPlane, hitPt);
      hitPt.x = Math.max(-4.0, Math.min(4.0, hitPt.x));
      hitPt.z = Math.max(-2.9, Math.min(2.9, hitPt.z));
    };

    const onDown = (e: PointerEvent) => {
      pointerDown = true;
      projectPointer(e.clientX, e.clientY);
      cutAt(hitPt.x, hitPt.z);
    };
    const onMove = (e: PointerEvent) => {
      projectPointer(e.clientX, e.clientY);
      if (pointerDown) cutAt(hitPt.x, hitPt.z);
    };
    const onUp = () => {
      pointerDown = false;
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) studio.resize(r.width, r.height);
    });
    ro.observe(el);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      cutterRing.position.set(hitPt.x, 0.25, hitPt.z);
      bladeCross.position.set(hitPt.x, 0.26, hitPt.z);
      bladeCross.rotation.y += dt * (pointerDown ? 18 : 6);

      for (const sec of secrets) {
        if (sec.found) {
          sec.group.position.y += (0.28 - sec.group.position.y) * Math.min(1, dt * 8);
          sec.group.rotation.y += dt * 1.8;
          sec.glowMat.opacity = 0.72;
        }
      }

      for (let i = chips.length - 1; i >= 0; i--) {
        const c = chips[i];
        c.life -= dt;
        c.mesh.position.x += c.vx * dt;
        c.mesh.position.y += c.vy * dt;
        c.mesh.position.z += c.vz * dt;
        c.vy -= 7.5 * dt;
        c.mesh.rotation.z += dt * 9;
        if (c.life <= 0) {
          scene.remove(c.mesh);
          chips.splice(i, 1);
        }
      }

      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };
    frameId = studio.scheduleNext(tick);

    return () => {
      disposed = true;
      studio.cancelFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      studio.dispose();
    };
  }, [resetTick]);

  return (
    <StageShell
      headerLeft={
        <>
          <span>
            Đã cắt: <strong className="text-emerald-700">{mowedCount}/{totalTufts}</strong> bụi cỏ
          </span>
          <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-xs font-semibold">
            Bí mật: {foundSecrets.length}/6
          </span>
        </>
      }
      headerRight={
        <button
          type="button"
          onClick={() => setResetTick((v) => v + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-hairline bg-surface-muted hover:bg-hairline text-xs font-medium text-ink cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Trồng cỏ lại
        </button>
      }
      footer={
        <>
          <button
            type="button"
            onClick={() => mowAllHintRef.current()}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            Nhổ cụm cỏ kế tiếp
          </button>
          <span className="text-xs text-ink-muted">{latestSecret}</span>
        </>
      }
    >
      <div
        ref={hostRef}
        data-testid="field-mow-3d"
        className="w-full h-[380px] sm:h-[440px] rounded-2xl border border-hairline overflow-hidden cursor-crosshair bg-[#d9f2d0]"
      />
    </StageShell>
  );
};

// ==================== TapField3DStage (25 Hoa Mai, 34 Bóng Bay, 36 Đom Đóm, 54 Gián, 67 Ruồi, 83 Vớt Cá) ====================
export type TapFieldVariant = 'apricot' | 'balloon' | 'firefly' | 'roach' | 'fly' | 'fish';

export const TapField3DStage: React.FC<MiniGameProps & {variant: TapFieldVariant; durationSec: number; unit: string}> = ({
  muted,
  onScore,
  onPlayStart,
  variant,
  durationSec,
  unit,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(durationSec);
  const [score, setScore] = useState(0);

  const runningRef = useRef(false);
  runningRef.current = running;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const hitNearestRef = useRef<() => void>(() => {});

  useEffect(() => {
    setRunning(false);
    setTimeLeft(durationSec);
    setScore(0);
  }, [variant, durationSec]);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      setTimeLeft((p) => {
        if (p <= 1) {
          setRunning(false);
          playSound('win', mutedRef.current);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running]);

  useEffect(() => {
    if (!running && timeLeft === 0 && score > 0) onScoreRef.current(score, 'higher');
  }, [running, timeLeft, score]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const bgHex =
      variant === 'firefly'
        ? 0x0f172a
        : variant === 'fish'
          ? 0x0284c7
          : variant === 'balloon'
            ? 0xe0f2fe
            : variant === 'apricot'
              ? 0xfef3c7
              : 0xf3ece0;

    const studio = createStudioScene(el, {bgHex, cameraPos: [0, 3.2, 6.4], fov: 44});
    const {scene, camera, renderer} = studio;
    const shadow = createContactShadow(2.4, 0.2);
    scene.add(shadow);

    // Centerpiece props when appropriate
    if (variant === 'fly') {
      const bowl = buildNoodleBowl3D();
      bowl.scale.setScalar(1.3);
      bowl.position.y = 0.05;
      scene.add(bowl);
    } else if (variant === 'apricot') {
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.45, 0.55, 16),
        new THREE.MeshStandardMaterial({color: 0xb91c1c, roughness: 0.45}),
      );
      pot.position.y = 0.28;
      scene.add(pot);
    } else if (variant === 'fish') {
      const water = new THREE.Mesh(
        new THREE.CircleGeometry(4.2, 32),
        new THREE.MeshStandardMaterial({color: 0x38bdf8, roughness: 0.15, transparent: true, opacity: 0.55}),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.02;
      scene.add(water);
    }

    const palette = [0xec4899, 0x38bdf8, 0xfacc15, 0xa855f7];
    const makeActor = () => {
      if (variant === 'apricot') return buildApricotBlossom3D();
      if (variant === 'balloon') return buildBalloon3D(palette[Math.floor(Math.random() * palette.length)]);
      if (variant === 'firefly') return buildFirefly3D();
      if (variant === 'roach') return buildPest3D('roach');
      if (variant === 'fly') return buildPest3D('fly');
      return buildFish3D();
    };

    const actors: Array<{group: THREE.Group; vx: number; vy: number; phase: number}> = [];
    const spawnActor = () => {
      const g = makeActor();
      const x = (Math.random() - 0.5) * 4.6;
      const y = variant === 'apricot' ? 3.8 : variant === 'balloon' ? -0.2 : 0.7 + Math.random() * 2.2;
      const z = (Math.random() - 0.5) * 1.6;
      g.position.set(x, y, z);
      g.scale.setScalar(1.25);
      scene.add(g);
      actors.push({
        group: g,
        vx: (Math.random() - 0.5) * (variant === 'roach' || variant === 'fly' || variant === 'fish' ? 1.8 : 0.5),
        vy: variant === 'apricot' ? -1.1 : variant === 'balloon' ? 1.25 : (Math.random() - 0.5) * 0.6,
        phase: Math.random() * 6,
      });
    };

    for (let i = 0; i < 6; i++) spawnActor();

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const removeActor = (idx: number) => {
      const a = actors[idx];
      if (!a) return;
      scene.remove(a.group);
      actors.splice(idx, 1);
      spawnActor();
      if (runningRef.current) {
        setScore((s) => s + 1);
        playSound('coin', mutedRef.current);
      }
    };

    hitNearestRef.current = () => {
      if (actors.length > 0) removeActor(0);
    };

    const onDown = (e: PointerEvent) => {
      if (!runningRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(
        actors.map((a) => a.group),
        true,
      );
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && obj.parent && obj.parent !== scene) obj = obj.parent;
        const idx = actors.findIndex((a) => a.group === obj);
        if (idx >= 0) removeActor(idx);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) studio.resize(r.width, r.height);
    });
    ro.observe(el);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      for (const a of actors) {
        a.group.position.x += a.vx * dt;
        a.group.position.y += a.vy * dt + Math.sin(clock.elapsedTime * 3 + a.phase) * 0.006;
        a.group.rotation.y += dt * 1.4;
        if (a.group.position.x < -2.6 || a.group.position.x > 2.6) a.vx *= -1;
        if (variant === 'apricot' && a.group.position.y < 0.2) a.group.position.y = 3.8;
        else if (variant === 'balloon' && a.group.position.y > 3.9) a.group.position.y = 0.1;
        else if ((a.group.position.y < 0.4 || a.group.position.y > 3.2) && variant !== 'apricot' && variant !== 'balloon') {
          a.vy *= -1;
        }
      }
      camera.lookAt(0, 1.5, 0);
      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };
    frameId = studio.scheduleNext(tick);

    return () => {
      disposed = true;
      studio.cancelFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      studio.dispose();
    };
  }, [variant]);

  return (
    <StageShell
      headerLeft={<span>Đã chạm: <strong className="text-accent">{score}</strong> {unit}</span>}
      headerRight={<span>Còn lại: <strong>{timeLeft}s</strong></span>}
      footer={
        running ? (
          <button
            type="button"
            onClick={() => hitNearestRef.current()}
            className="px-5 py-2 rounded-lg bg-accent text-white text-xs sm:text-sm font-semibold cursor-pointer"
          >
            Bắt nhanh 1 mục tiêu
          </button>
        ) : undefined
      }
    >
      <div className="relative h-[340px] rounded-2xl border border-hairline overflow-hidden">
        <div ref={hostRef} className="w-full h-full cursor-pointer" />
        {!running && (
          <div className="absolute inset-0 bg-[#141414]/45 flex flex-col items-center justify-center gap-3 text-white p-4 text-center">
            <div className="text-lg font-bold">
              {timeLeft === 0 ? `Hoàn thành! Bạn đạt ${score} ${unit}` : `Chạm trực tiếp vào mô hình 3D (${durationSec}s)`}
            </div>
            <button
              type="button"
              onClick={() => {
                onPlayStart();
                setScore(0);
                setTimeLeft(durationSec);
                setRunning(true);
              }}
              className="px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
            >
              {timeLeft === 0 ? 'Chơi lại' : 'Bắt đầu'}
            </button>
          </div>
        )}
      </div>
    </StageShell>
  );
};

// ==================== SideRunner3DStage (52, 57, 63, 64, 65, 66) ====================
export type RunnerHeroKind = 'chair' | 'dino' | 'scooter' | 'cat' | 'dog' | 'bike';

export const SideRunner3DStage: React.FC<
  MiniGameProps & {
    heroKind: RunnerHeroKind;
    obstacleKind: 'pothole' | 'cactus' | 'barrier' | 'broom' | 'fence' | 'puddle';
    bgHex: number;
    groundHex: number;
    doubleJump?: boolean;
    unit: string;
  }
> = ({muted, onScore, onPlayStart, heroKind, obstacleKind, bgHex, groundHex, doubleJump, unit}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [score, setScore] = useState(0);
  const [dead, setDead] = useState(false);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const onStartRef = useRef(onPlayStart);
  onStartRef.current = onPlayStart;
  const jumpRef = useRef<() => void>(() => {});

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const studio = createStudioScene(el, {bgHex, cameraPos: [0, 2.2, 6.8], fov: 42});
    const {scene, camera, renderer} = studio;
    const shadow = createContactShadow(1.6, 0.28);
    scene.add(shadow);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.4, 4.2),
      new THREE.MeshStandardMaterial({color: groundHex, roughness: 0.85}),
    );
    floor.position.set(0, -0.2, 0);
    floor.receiveShadow = true;
    scene.add(floor);

    const hero =
      heroKind === 'chair'
        ? buildOfficeChair3D()
        : heroKind === 'dino'
          ? buildDino3D()
          : heroKind === 'scooter'
            ? buildScooter3D()
            : heroKind === 'cat'
              ? buildCatRider3D()
              : heroKind === 'dog'
                ? buildYellowDog3D()
                : buildBicycle3D();
    hero.position.set(-2.1, 0, 0);
    scene.add(hero);

    const obsList: THREE.Group[] = [buildObstacle3D(obstacleKind)];
    obsList[0].position.set(4.5, 0, 0);
    scene.add(obsList[0]);

    const state = {y: 0, vy: 0, jumps: 0, dist: 0, running: false, dead: false};

    const doJump = () => {
      if (!state.running || state.dead) {
        state.y = 0;
        state.vy = 0;
        state.jumps = 0;
        state.dist = 0;
        state.running = true;
        state.dead = false;
        obsList[0].position.x = 5.0;
        setScore(0);
        setDead(false);
        onStartRef.current();
        return;
      }
      if (state.y <= 0.02 || (doubleJump && state.jumps < 2)) {
        state.vy = 8.4;
        state.jumps += 1;
        playSound('jump', mutedRef.current);
      }
    };
    jumpRef.current = doJump;

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') {
        e.preventDefault();
        doJump();
      }
    };
    window.addEventListener('keydown', onKey);
    renderer.domElement.addEventListener('pointerdown', doJump);

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) studio.resize(r.width, r.height);
    });
    ro.observe(el);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      if (state.running && !state.dead) {
        state.vy -= 21 * dt;
        state.y += state.vy * dt;
        if (state.y <= 0) {
          state.y = 0;
          state.vy = 0;
          state.jumps = 0;
        }
        state.dist += dt * 14;
        const sc = Math.floor(state.dist);
        if (Math.floor((state.dist - dt * 14)) !== sc) setScore(sc);

        const speed = 4.6 + Math.min(3.5, state.dist / 90);
        for (const o of obsList) {
          o.position.x -= speed * dt;
          if (o.position.x < -5.2) o.position.x = 4.8 + Math.random() * 2.5;
          if (Math.abs(o.position.x - hero.position.x) < 0.62 && state.y < 0.56) {
            state.dead = true;
            state.running = false;
            setDead(true);
            onScoreRef.current(sc, 'higher');
            playSound('error', mutedRef.current);
          }
        }
      }
      hero.position.y = state.y;
      hero.rotation.z = state.y > 0.05 ? 0.14 : Math.sin(clock.elapsedTime * 10) * 0.03;
      shadow.position.x = hero.position.x;
      shadow.scale.setScalar(Math.max(0.45, 1 - state.y * 0.2));

      camera.lookAt(0, 0.9, 0);
      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };
    frameId = studio.scheduleNext(tick);

    return () => {
      disposed = true;
      studio.cancelFrame(frameId);
      ro.disconnect();
      window.removeEventListener('keydown', onKey);
      renderer.domElement.removeEventListener('pointerdown', doJump);
      studio.dispose();
    };
  }, [heroKind, obstacleKind, bgHex, groundHex, doubleJump]);

  return (
    <StageShell
      headerLeft={<span>Đạt: <strong className="text-accent">{score}</strong> {unit}</span>}
      headerRight={<span>Space / chạm để nhảy{doubleJump ? ' (nhảy kép!)' : ''}</span>}
      footer={
        <button
          type="button"
          onClick={() => jumpRef.current()}
          className="px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
        >
          {dead ? 'Chạy lại ngay!' : 'Nhảy vượt chướng ngại! (Space)'}
        </button>
      }
    >
      <div className="relative h-[320px] rounded-2xl border border-hairline overflow-hidden">
        <div ref={hostRef} className="w-full h-full cursor-pointer" />
      </div>
    </StageShell>
  );
};

// ==================== Flappy3DStage (48 Vịt Bay & 50 Gà Hét) ====================
export const Flappy3DStage: React.FC<MiniGameProps & {micMode?: boolean}> = ({muted, onScore, onPlayStart, micMode}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [score, setScore] = useState(0);
  const [dead, setDead] = useState(false);
  const [micOn, setMicOn] = useState(false);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const onStartRef = useRef(onPlayStart);
  onStartRef.current = onPlayStart;
  const flapRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!micMode || !micOn) return;
    let stream: MediaStream | null = null;
    let raf = 0;
    navigator.mediaDevices
      ?.getUserMedia({audio: true})
      .then((st) => {
        stream = st;
        const ac = new AudioContext();
        const src = ac.createMediaStreamSource(st);
        const analyser = ac.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const check = () => {
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((a, b) => a + b, 0) / data.length;
          if (avg > 38) flapRef.current();
          raf = requestAnimationFrame(check);
        };
        raf = requestAnimationFrame(check);
      })
      .catch(() => setMicOn(false));
    return () => {
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [micMode, micOn]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const studio = createStudioScene(el, {bgHex: micMode ? 0xfef3c7 : 0xdbeafe, cameraPos: [0, 1.8, 7.6], fov: 44});
    const {scene, camera, renderer} = studio;
    const bird = micMode ? buildChicken3D() : buildDuck3D();
    bird.position.set(-2.0, 1.8, 0);
    bird.scale.setScalar(0.85);
    scene.add(bird);

    const pipeMat = new THREE.MeshStandardMaterial({color: micMode ? 0x92400e : 0x16a34a, roughness: 0.48});
    const pairs = [0, 1].map((idx) => {
      const gTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 4.5, 16), pipeMat);
      const gBot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 4.5, 16), pipeMat);
      scene.add(gTop, gBot);
      return {x: 4.0 + idx * 4.5, gapY: 1.8, gTop, gBot, scored: false};
    });

    const st = {y: 1.8, vy: 0, started: false, dead: false, sc: 0};

    const doFlap = () => {
      if (st.dead) {
        st.y = 1.8;
        st.vy = 4.6;
        st.started = true;
        st.dead = false;
        st.sc = 0;
        pairs.forEach((p, idx) => {
          p.x = 4.2 + idx * 4.5;
          p.gapY = 1.4 + Math.random() * 1.4;
          p.scored = false;
        });
        setScore(0);
        setDead(false);
        onStartRef.current();
        return;
      }
      if (!st.started) {
        st.started = true;
        onStartRef.current();
      }
      st.vy = 5.2;
      playSound('jump', mutedRef.current);
    };
    flapRef.current = doFlap;

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        doFlap();
      }
    };
    window.addEventListener('keydown', onKey);
    renderer.domElement.addEventListener('pointerdown', doFlap);

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) studio.resize(r.width, r.height);
    });
    ro.observe(el);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      if (st.started && !st.dead) {
        st.vy -= 13.5 * dt;
        st.y += st.vy * dt;
        for (const p of pairs) {
          p.x -= 2.9 * dt;
          if (!p.scored && p.x < bird.position.x) {
            p.scored = true;
            st.sc += 1;
            setScore(st.sc);
            onScoreRef.current(st.sc, 'higher');
            playSound('coin', mutedRef.current);
          }
          if (Math.abs(p.x - bird.position.x) < 0.65 && (st.y > p.gapY + 0.9 || st.y < p.gapY - 0.9)) {
            st.dead = true;
            setDead(true);
            playSound('error', mutedRef.current);
          }
          if (p.x < -5.0) {
            p.x = 4.6;
            p.gapY = 1.2 + Math.random() * 1.6;
            p.scored = false;
          }
        }
        if (st.y > 4.1 || st.y < -0.2) {
          st.dead = true;
          setDead(true);
          playSound('error', mutedRef.current);
        }
      }
      bird.position.y = st.y;
      bird.rotation.z = Math.max(-0.5, Math.min(0.5, st.vy * 0.08));
      for (const p of pairs) {
        p.gTop.position.set(p.x, p.gapY + 3.25, 0);
        p.gBot.position.set(p.x, p.gapY - 3.25, 0);
      }
      camera.lookAt(0, 1.8, 0);
      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };
    frameId = studio.scheduleNext(tick);

    return () => {
      disposed = true;
      studio.cancelFrame(frameId);
      ro.disconnect();
      window.removeEventListener('keydown', onKey);
      renderer.domElement.removeEventListener('pointerdown', doFlap);
      studio.dispose();
    };
  }, [micMode]);

  return (
    <StageShell
      headerLeft={<span>Qua cổng: <strong className="text-accent">{score}</strong></span>}
      headerRight={
        micMode ? (
          <button
            type="button"
            onClick={() => setMicOn((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-hairline bg-surface text-xs font-semibold cursor-pointer"
          >
            {micOn ? <><Mic className="w-3.5 h-3.5 text-emerald-600" /> Đang nghe mic</> : <><MicOff className="w-3.5 h-3.5" /> Bật micro hét</>}
          </button>
        ) : (
          <span>Space hoặc chạm để vỗ cánh</span>
        )
      }
      footer={
        <button
          type="button"
          onClick={() => flapRef.current()}
          className="px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
        >
          {dead ? 'Đụng ống rồi! Bay lại!' : 'Vỗ cánh bay lên! (Space)'}
        </button>
      }
    >
      <div className="h-[340px] rounded-2xl border border-hairline overflow-hidden">
        <div ref={hostRef} className="w-full h-full cursor-pointer" />
      </div>
    </StageShell>
  );
};

// ==================== DuckHighway3DStage (51 Vịt Đua Tốc Độ) ====================
export const DuckHighway3DStage: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(110);

  const laneRef = useRef(1);
  const runRef = useRef(false);
  runRef.current = running;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') laneRef.current = Math.max(0, laneRef.current - 1);
      if (e.key === 'ArrowRight' || e.key === 'd') laneRef.current = Math.min(2, laneRef.current + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const studio = createStudioScene(el, {bgHex: 0xdbeafe, cameraPos: [0, 3.6, 5.4], fov: 46});
    const {scene, camera, renderer} = studio;
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.14, 18),
      new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.85}),
    );
    road.position.y = -0.07;
    road.receiveShadow = true;
    scene.add(road);

    const duck = buildDuck3D();
    duck.rotation.y = Math.PI / 2;
    duck.position.set(0, 0, 2.2);
    scene.add(duck);

    const entities: Array<{mesh: THREE.Group; lane: number; boost: boolean}> = [];
    const spawn = (z: number) => {
      const boost = Math.random() < 0.28;
      const lane = Math.floor(Math.random() * 3);
      const mesh = boost ? buildLightningBolt3D() : buildTruck3D(0xef4444);
      mesh.position.set((lane - 1) * 1.35, 0, z);
      scene.add(mesh);
      entities.push({mesh, lane, boost});
    };
    spawn(-5);
    spawn(-10);

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) studio.resize(r.width, r.height);
    });
    ro.observe(el);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let sc = 0;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const targetX = (laneRef.current - 1) * 1.35;
      duck.position.x += (targetX - duck.position.x) * Math.min(1, dt * 12);

      if (runRef.current) {
        sc += dt * 10;
        const scInt = Math.floor(sc);
        setScore(scInt);
        for (const ent of entities) {
          ent.mesh.position.z += 7.2 * dt;
          if (Math.abs(ent.mesh.position.z - duck.position.z) < 0.72 && Math.abs(ent.mesh.position.x - duck.position.x) < 0.65) {
            if (ent.boost) {
              sc += 20;
              setSpeed((sp) => Math.min(300, sp + 20));
              playSound('coin', mutedRef.current);
              ent.mesh.position.z = -12;
              ent.lane = Math.floor(Math.random() * 3);
              ent.mesh.position.x = (ent.lane - 1) * 1.35;
            } else {
              runRef.current = false;
              setRunning(false);
              onScoreRef.current(Math.floor(sc), 'higher');
              playSound('error', mutedRef.current);
            }
          }
          if (ent.mesh.position.z > 4.2) {
            ent.mesh.position.z = -11 - Math.random() * 3;
            ent.lane = Math.floor(Math.random() * 3);
            ent.mesh.position.x = (ent.lane - 1) * 1.35;
          }
        }
      }
      camera.lookAt(0, 0.4, 0);
      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };
    frameId = studio.scheduleNext(tick);

    return () => {
      disposed = true;
      studio.cancelFrame(frameId);
      ro.disconnect();
      studio.dispose();
    };
  }, []);

  return (
    <StageShell
      headerLeft={<span>Điểm: <strong className="text-accent">{score}</strong> · {speed} km/h</span>}
      headerRight={<span>Phím Trái/Phải hoặc nút chuyển làn</span>}
      footer={
        <div className="flex gap-2">
          <button type="button" onClick={() => { laneRef.current = Math.max(0, laneRef.current - 1); }} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-semibold cursor-pointer">← Sang trái</button>
          <button type="button" onClick={() => { laneRef.current = Math.min(2, laneRef.current + 1); }} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-semibold cursor-pointer">Sang phải →</button>
        </div>
      }
    >
      <div className="relative h-[340px] rounded-2xl border border-hairline overflow-hidden">
        <div ref={hostRef} className="w-full h-full" />
        {!running && (
          <div className="absolute inset-0 bg-[#0f172a]/50 flex flex-col items-center justify-center gap-3 text-white">
            <div className="text-lg font-bold">{score > 0 ? `Đụng xe tải! Điểm: ${score}` : 'Vịt Đua Cao Tốc 3D'}</div>
            <button
              type="button"
              onClick={() => {
                onPlayStart();
                laneRef.current = 1;
                setScore(0);
                setSpeed(110);
                setRunning(true);
              }}
              className="px-6 py-2.5 rounded-xl bg-accent text-white font-semibold cursor-pointer"
            >
              Xuất phát!
            </button>
          </div>
        )}
      </div>
    </StageShell>
  );
};

// ==================== BobaSnake3DStage (55 Rắn Săn Trà Sữa 3D) ====================
export const BobaSnake3DStage: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [score, setScore] = useState(0);
  const [resetTick, setResetTick] = useState(0);

  const dirRef = useRef({x: 1, z: 0});
  const startedRef = useRef(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const onStartRef = useRef(onPlayStart);
  onStartRef.current = onPlayStart;

  const setDir = (dx: number, dz: number) => {
    const cur = dirRef.current;
    if (cur.x === -dx && cur.z === -dz) return;
    dirRef.current = {x: dx, z: dz};
    if (!startedRef.current) {
      startedRef.current = true;
      onStartRef.current();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); setDir(0, -1); }
      if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); setDir(0, 1); }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); setDir(-1, 0); }
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); setDir(1, 0); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    startedRef.current = false;
    dirRef.current = {x: 1, z: 0};

    const studio = createStudioScene(el, {bgHex: 0xecfdf5, cameraPos: [0, 7.6, 5.2], fov: 42});
    const {scene, camera, renderer} = studio;
    const grid = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.2, 6.8),
      new THREE.MeshStandardMaterial({color: 0xd1fae5, roughness: 0.85}),
    );
    grid.position.y = -0.1;
    scene.add(grid);

    const boba = buildBobaCup3D();
    boba.scale.setScalar(0.75);
    scene.add(boba);

    const headMat = new THREE.MeshStandardMaterial({color: 0x047857, roughness: 0.35});
    const bodyMat = new THREE.MeshStandardMaterial({color: 0x10b981, roughness: 0.45});
    const segGeo = new THREE.BoxGeometry(0.46, 0.36, 0.46);

    let snake = [{x: 0, z: 0}, {x: -1, z: 0}, {x: -2, z: 0}];
    let food = {x: 3, z: 0};
    let dead = false;
    let sc = 0;

    const segMeshes: THREE.Mesh[] = [];
    const syncMeshes = () => {
      while (segMeshes.length < snake.length) {
        const m = new THREE.Mesh(segGeo, segMeshes.length === 0 ? headMat : bodyMat);
        m.castShadow = true;
        scene.add(m);
        segMeshes.push(m);
      }
      segMeshes.forEach((m, i) => {
        m.visible = i < snake.length;
        if (snake[i]) m.position.set(snake[i].x * 0.52, 0.18, snake[i].z * 0.52);
      });
      boba.position.set(food.x * 0.52, 0, food.z * 0.52);
    };
    syncMeshes();

    const stepId = window.setInterval(() => {
      if (dead || !startedRef.current) return;
      const head = {x: snake[0].x + dirRef.current.x, z: snake[0].z + dirRef.current.z};
      if (head.x < -5 || head.x > 5 || head.z < -5 || head.z > 5 || snake.some((p) => p.x === head.x && p.z === head.z)) {
        dead = true;
        playSound('error', mutedRef.current);
        return;
      }
      snake.unshift(head);
      if (head.x === food.x && head.z === food.z) {
        sc += 1;
        setScore(sc);
        onScoreRef.current(sc, 'higher');
        playSound('coin', mutedRef.current);
        food = {x: Math.floor(Math.random() * 11) - 5, z: Math.floor(Math.random() * 11) - 5};
      } else {
        snake.pop();
      }
      syncMeshes();
    }, 170);

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) studio.resize(r.width, r.height);
    });
    ro.observe(el);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      boba.rotation.y = clock.elapsedTime * 2.2;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };
    frameId = studio.scheduleNext(tick);

    return () => {
      disposed = true;
      window.clearInterval(stepId);
      studio.cancelFrame(frameId);
      ro.disconnect();
      studio.dispose();
    };
  }, [resetTick]);

  return (
    <StageShell
      headerLeft={<span>Trà sữa: <strong className="text-emerald-700">{score}</strong> ly</span>}
      headerRight={
        <button
          type="button"
          onClick={() => { setScore(0); setResetTick((v) => v + 1); }}
          className="px-3 py-1 rounded-lg border border-hairline bg-surface text-xs font-medium cursor-pointer"
        >
          Chơi mới
        </button>
      }
      footer={
        <div className="flex gap-2">
          <button type="button" onClick={() => setDir(-1, 0)} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-bold cursor-pointer">←</button>
          <button type="button" onClick={() => setDir(0, -1)} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-bold cursor-pointer">↑</button>
          <button type="button" onClick={() => setDir(0, 1)} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-bold cursor-pointer">↓</button>
          <button type="button" onClick={() => setDir(1, 0)} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-bold cursor-pointer">→</button>
        </div>
      }
    >
      <div className="h-[340px] rounded-2xl border border-hairline overflow-hidden">
        <div ref={hostRef} className="w-full h-full" />
      </div>
    </StageShell>
  );
};

// ==================== Frogger3DStage (56 Ếch Qua Đường Phố 3D) ====================
export const Frogger3DStage: React.FC<MiniGameProps> = ({muted, onScore, onPlayStart}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [score, setScore] = useState(0);
  const frogPosRef = useRef({x: 0, row: 3});
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;

  const hop = useCallback((dx: number, drow: number) => {
    onPlayStart();
    frogPosRef.current.x = Math.max(-3.2, Math.min(3.2, frogPosRef.current.x + dx * 0.8));
    frogPosRef.current.row = Math.max(-2, Math.min(3, frogPosRef.current.row + drow));
    playSound('jump', mutedRef.current);
  }, [onPlayStart]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); hop(0, -1); }
      if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); hop(0, 1); }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); hop(-1, 0); }
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); hop(1, 0); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hop]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const studio = createStudioScene(el, {bgHex: 0xdcfce7, cameraPos: [0, 5.8, 5.8], fov: 44});
    const {scene, camera, renderer} = studio;

    const bankMat = new THREE.MeshStandardMaterial({color: 0x86efac, roughness: 0.85});
    const roadMat = new THREE.MeshStandardMaterial({color: 0x475569, roughness: 0.88});
    const startBank = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.2, 1.4), bankMat);
    startBank.position.set(0, -0.1, 3.0);
    const goalBank = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.2, 1.4), bankMat);
    goalBank.position.set(0, -0.1, -2.0);
    const road = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.16, 4.0), roadMat);
    road.position.set(0, -0.12, 0.5);
    scene.add(startBank, goalBank, road);

    const frog = buildFrog3D();
    scene.add(frog);

    const cars = [-1, 0, 1, 2].map((r, i) => {
      const dir = i % 2 === 0 ? 1 : -1;
      const veh = dir > 0 ? buildScooter3D() : buildCar3D(0x0284c7);
      veh.rotation.y = dir > 0 ? 0 : Math.PI / 2;
      veh.scale.setScalar(0.8);
      veh.position.set(dir * -3, 0, r * 1.0);
      scene.add(veh);
      return {mesh: veh, z: r * 1.0, dir, speed: 2.2 + i * 0.45};
    });

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) studio.resize(r.width, r.height);
    });
    ro.observe(el);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let sc = 0;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      frog.position.set(frogPosRef.current.x, 0, frogPosRef.current.row * 1.0);

      for (const c of cars) {
        c.mesh.position.x += c.dir * c.speed * dt;
        if (c.mesh.position.x > 4.4) c.mesh.position.x = -4.4;
        if (c.mesh.position.x < -4.4) c.mesh.position.x = 4.4;
        if (Math.abs(c.mesh.position.x - frog.position.x) < 0.72 && Math.abs(c.z - frog.position.z) < 0.55) {
          frogPosRef.current = {x: 0, row: 3};
          playSound('error', mutedRef.current);
        }
      }
      if (frogPosRef.current.row <= -2) {
        sc += 1;
        setScore(sc);
        onScoreRef.current(sc, 'higher');
        playSound('win', mutedRef.current);
        frogPosRef.current = {x: 0, row: 3};
      }
      camera.lookAt(0, 0, 0.4);
      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };
    frameId = studio.scheduleNext(tick);

    return () => {
      disposed = true;
      studio.cancelFrame(frameId);
      ro.disconnect();
      studio.dispose();
    };
  }, []);

  return (
    <StageShell
      headerLeft={<span>Qua đường: <strong className="text-emerald-700">{score}</strong> lượt</span>}
      footer={
        <div className="flex gap-2">
          <button type="button" onClick={() => hop(-1, 0)} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-bold cursor-pointer">←</button>
          <button type="button" onClick={() => hop(0, -1)} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-bold cursor-pointer">↑</button>
          <button type="button" onClick={() => hop(0, 1)} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-bold cursor-pointer">↓</button>
          <button type="button" onClick={() => hop(1, 0)} className="px-4 py-2 rounded-lg border border-hairline bg-surface font-bold cursor-pointer">→</button>
        </div>
      }
    >
      <div className="h-[340px] rounded-2xl border border-hairline overflow-hidden">
        <div ref={hostRef} className="w-full h-full" />
      </div>
    </StageShell>
  );
};

// ==================== CatchDodge3DStage (60, 61, 74, 80, 84, 86, 87) ====================
export type CatchVariant = 'rain' | 'lixi' | 'balcony' | 'banhmi' | 'coconut' | 'banhchung' | 'deadline';

export const CatchDodge3DStage: React.FC<MiniGameProps & {variant: CatchVariant; unit: string}> = ({
  muted,
  onScore,
  onPlayStart,
  variant,
  unit,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);

  const playerXRef = useRef(0);
  const runRef = useRef(false);
  runRef.current = running;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;

  const dodgeOnly = variant === 'rain' || variant === 'banhchung' || variant === 'deadline';

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const bgHex =
      variant === 'rain'
        ? 0x475569
        : variant === 'lixi' || variant === 'banhchung'
          ? 0xfee2e2
          : variant === 'coconut'
            ? 0xecfdf5
            : 0xfef3c7;

    const studio = createStudioScene(el, {bgHex, cameraPos: [0, 2.2, 6.2], fov: 44});
    const {scene, camera, renderer} = studio;
    const shadow = createContactShadow(2.0, 0.25);
    scene.add(shadow);

    const catcher =
      variant === 'rain'
        ? buildCar3D(0x2563eb)
        : variant === 'banhchung'
          ? buildBanhChung3D()
          : variant === 'deadline'
            ? buildRunnerPerson3D(0xe04626)
            : buildBasket3D();
    catcher.position.set(0, 0.05, 0);
    scene.add(catcher);

    const makeFalling = (isBad: boolean) => {
      if (isBad) {
        if (variant === 'lixi' || variant === 'deadline') return buildEnvelope3D(true);
        const m = new THREE.Group();
        m.add(
          new THREE.Mesh(
            new THREE.OctahedronGeometry(0.28, 0),
            new THREE.MeshStandardMaterial({
              color: variant === 'rain' ? 0x38bdf8 : 0xef4444,
              roughness: 0.25,
              emissive: variant === 'banhchung' ? 0xf97316 : 0x000000,
              emissiveIntensity: 0.5,
            }),
          ),
        );
        return m;
      }
      if (variant === 'lixi') return buildEnvelope3D(false);
      if (variant === 'banhmi') return buildBanhMi3D();
      if (variant === 'coconut') return buildCoconut3D();
      return Math.random() < 0.5 ? buildBobaCup3D() : buildBanhMi3D();
    };

    const items: Array<{mesh: THREE.Group; bad: boolean; speed: number}> = [];
    const spawnItem = () => {
      const bad = dodgeOnly || Math.random() < 0.3;
      const mesh = makeFalling(bad);
      mesh.scale.setScalar(0.85);
      mesh.position.set((Math.random() - 0.5) * 4.8, 3.8 + Math.random() * 1.5, 0);
      scene.add(mesh);
      items.push({mesh, bad, speed: 2.2 + Math.random() * 1.4});
    };

    const onMove = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      if (!r.width) return;
      const norm = ((e.clientX - r.left) / r.width) * 2 - 1;
      playerXRef.current = Math.max(-2.6, Math.min(2.6, norm * 2.8));
    };
    renderer.domElement.addEventListener('pointermove', onMove);

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) studio.resize(r.width, r.height);
    });
    ro.observe(el);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let spawnAcc = 0;
    let sc = 0;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      catcher.position.x += (playerXRef.current - catcher.position.x) * Math.min(1, dt * 14);
      shadow.position.x = catcher.position.x;

      if (runRef.current) {
        if (dodgeOnly) {
          sc += dt * 4;
          setScore(Math.floor(sc));
        }
        spawnAcc -= dt;
        if (spawnAcc <= 0) {
          spawnAcc = 0.65;
          spawnItem();
        }
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.mesh.position.y -= it.speed * dt;
          it.mesh.rotation.y += dt * 2.5;
          if (Math.abs(it.mesh.position.y - 0.35) < 0.45 && Math.abs(it.mesh.position.x - catcher.position.x) < 0.72) {
            scene.remove(it.mesh);
            items.splice(i, 1);
            if (it.bad) {
              if (dodgeOnly) {
                runRef.current = false;
                setRunning(false);
                onScoreRef.current(Math.floor(sc), 'higher');
                playSound('error', mutedRef.current);
              } else {
                sc = Math.max(0, sc - 3);
                setScore(Math.floor(sc));
                playSound('bonk', mutedRef.current);
              }
            } else {
              sc += variant === 'lixi' ? 10 : 1;
              setScore(Math.floor(sc));
              onScoreRef.current(Math.floor(sc), 'higher');
              playSound('coin', mutedRef.current);
            }
            continue;
          }
          if (it.mesh.position.y < -0.6) {
            scene.remove(it.mesh);
            items.splice(i, 1);
          }
        }
      }
      camera.lookAt(0, 1.5, 0);
      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };
    frameId = studio.scheduleNext(tick);

    return () => {
      disposed = true;
      studio.cancelFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onMove);
      studio.dispose();
    };
  }, [variant, dodgeOnly]);

  return (
    <StageShell
      headerLeft={<span>Thành tích: <strong className="text-accent">{score}</strong> {unit}</span>}
      headerRight={<span>Di chuột trái/phải để điều khiển</span>}
    >
      <div className="relative h-[340px] rounded-2xl border border-hairline overflow-hidden">
        <div ref={hostRef} className="w-full h-full cursor-ew-resize" />
        {!running && (
          <div className="absolute inset-0 bg-[#141414]/45 flex flex-col items-center justify-center gap-3 text-white">
            <div className="text-lg font-bold">{score > 0 ? `Kết quả: ${score} ${unit}` : 'Sẵn sàng chưa?'}</div>
            <button
              type="button"
              onClick={() => {
                onPlayStart();
                setScore(0);
                setRunning(true);
              }}
              className="px-6 py-2.5 rounded-xl bg-accent text-white font-semibold cursor-pointer"
            >
              Bắt đầu ngay!
            </button>
          </div>
        )}
      </div>
    </StageShell>
  );
};
