import {useEffect, useRef} from 'react';
import * as THREE from 'three';
import {createContactShadow, createStudioScene} from '../../lib/threeSetup';
import {playSound} from '../../lib/sound';
import {
  buildCloud,
  buildFish,
  buildPalmTree,
  makeBinLabelTexture,
  makeNameWheelTexture,
  makeWaterTexture,
} from './classroom3dModels';
import {clampDurationSeconds} from './eduToolsLogic';

const WHEEL_COLORS = [
  '#e04626',
  '#f2cf7e',
  '#5d9c89',
  '#faf8f3',
  '#2c3a4b',
  '#f08a6c',
  '#2d6a54',
  '#4f86b5',
];

const _projVec = new THREE.Vector3();

/* ============================================================================
   1. WHEEL 3D STAGE (Reuses ThreeToys3D.tsx Wooden Stand, Brass Rim & Flapper)
   ============================================================================ */
interface Wheel3DStageProps {
  students: string[];
  highlightNames: string[];
  spinTrigger: number;
  spinDurationSec: number;
  muted: boolean;
  onSpinClick: () => void;
  onPickResult: (name: string) => void;
}

export function Wheel3DStage({
  students,
  highlightNames,
  spinTrigger,
  spinDurationSec,
  muted,
  onSpinClick,
  onPickResult,
}: Wheel3DStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const studentsRef = useRef(students);
  const highlightRef = useRef(highlightNames);
  const durationRef = useRef(spinDurationSec);
  const mutedRef = useRef(muted);
  const onSpinClickRef = useRef(onSpinClick);
  const onPickResultRef = useRef(onPickResult);
  const triggerSpinRef = useRef<(() => void) | null>(null);
  const refreshTexRef = useRef<(() => void) | null>(null);
  const lastTriggerRef = useRef(spinTrigger);

  studentsRef.current = students;
  highlightRef.current = highlightNames;
  durationRef.current = spinDurationSec;
  mutedRef.current = muted;
  onSpinClickRef.current = onSpinClick;
  onPickResultRef.current = onPickResult;

  useEffect(() => {
    refreshTexRef.current?.();
  }, [students, highlightNames]);

  useEffect(() => {
    if (spinTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = spinTrigger;
      triggerSpinRef.current?.();
    }
  }, [spinTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0xefeae0,
      fogNear: 14,
      fogFar: 32,
      cameraPos: [0, 0.92, 6.95],
      fov: 40,
      shadowSize: 5,
    });
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 0.88, 0);

    // Reused wooden stand & pedestal from ThreeToys3D.tsx
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 0.24, 1.6),
      new THREE.MeshStandardMaterial({color: 0x5c3f26, roughness: 0.65}),
    );
    base.position.set(0, -1.78, -0.32);
    base.receiveShadow = true;
    scene.add(base);

    const shadow = createContactShadow(2.4, 0.26);
    shadow.position.set(0, -1.65, -0.32);
    scene.add(shadow);

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.26, 2.8, 24),
      new THREE.MeshStandardMaterial({color: 0x7c5a3c, roughness: 0.55}),
    );
    post.position.set(0, -0.45, -0.42);
    post.castShadow = true;
    scene.add(post);

    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, 0.85, 0);
    scene.add(wheelGroup);

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd99b26,
      roughness: 0.22,
      metalness: 0.88,
    });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.94, 0.14, 18, 64), brassMat);
    rim.castShadow = true;
    wheelGroup.add(rim);

    const backTrimMat = new THREE.MeshStandardMaterial({color: 0x5c3f26, roughness: 0.55});
    const faceMat = new THREE.MeshStandardMaterial({roughness: 0.36, metalness: 0.06});
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.88, 0.22, 64), [
      backTrimMat,
      faceMat,
      backTrimMat,
    ]);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    wheelGroup.add(disc);

    const pegsGroup = new THREE.Group();
    wheelGroup.add(pegsGroup);

    const rebuildWheelFace = () => {
      if (faceMat.map) faceMat.map.dispose();
      const list = studentsRef.current.length > 0 ? studentsRef.current : ['?'];
      faceMat.map = makeNameWheelTexture(list, WHEEL_COLORS, highlightRef.current, renderer);
      faceMat.needsUpdate = true;

      // Rebuild perimeter brass pegs matching slice boundaries
      while (pegsGroup.children.length > 0) {
        const ch = pegsGroup.children.pop() as THREE.Mesh;
        ch.geometry.dispose();
      }
      const pegCount = Math.max(list.length, 12);
      const pegGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.28, 10);
      pegGeo.rotateX(Math.PI / 2);
      for (let i = 0; i < pegCount; i++) {
        const a = (i / pegCount) * Math.PI * 2;
        const peg = new THREE.Mesh(pegGeo, brassMat);
        peg.position.set(Math.sin(a) * 1.78, Math.cos(a) * 1.78, 0.16);
        pegsGroup.add(peg);
      }
    };
    rebuildWheelFace();
    refreshTexRef.current = rebuildWheelFace;

    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 20), brassMat);
    hub.position.z = 0.18;
    wheelGroup.add(hub);

    // Flapper at top
    const flapper = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.56, 4),
      new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.3}),
    );
    flapper.rotation.x = Math.PI;
    flapper.position.set(0, 2.9, 0.24);
    flapper.castShadow = true;
    scene.add(flapper);

    // Spin state (exact timed cubic-out curve to honor custom durationSec)
    let spinning = false;
    let spinElapsed = 0;
    let spinTotal = 4;
    let startRot = 0;
    let endRot = 0;
    let targetIndex = 0;
    let lastSeg = -1;
    let lastTickMs = 0;

    const startSpin = () => {
      const list = studentsRef.current;
      if (spinning || list.length < 2) return;
      const availableIdx = list
        .map((n, i) => (highlightRef.current.includes(n) ? -1 : i))
        .filter((i) => i >= 0);
      targetIndex =
        availableIdx.length > 0
          ? availableIdx[Math.floor(Math.random() * availableIdx.length)]
          : Math.floor(Math.random() * list.length);

      const safeDur = clampDurationSeconds(durationRef.current, 1, 30);
      const step = (Math.PI * 2) / list.length;
      const jitter = (Math.random() - 0.5) * step * 0.55;
      // Three.js CylinderGeometry cap UV rotates clockwise when rotation.z decreases
      const targetAngle = (targetIndex + 0.5) * step + jitter;
      const currentNorm = ((wheelGroup.rotation.z % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const targetMod = targetAngle % (Math.PI * 2);
      const extraSpins = Math.max(4, Math.round(safeDur * 1.9)) * Math.PI * 2;
      startRot = wheelGroup.rotation.z;
      endRot = startRot + extraSpins + ((targetMod - currentNorm + Math.PI * 2) % (Math.PI * 2));
      spinElapsed = 0;
      spinTotal = safeDur;
      lastSeg = -1;
      spinning = true;
      playSound('click', mutedRef.current);
    };
    triggerSpinRef.current = startSpin;

    const onPointerDown = () => {
      if (!spinning) onSpinClickRef.current();
    };
    renderer.domElement.style.cursor = 'pointer';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      studio.resize(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(container);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (spinning) {
        spinElapsed += dt;
        const t = Math.min(1, spinElapsed / spinTotal);
        const eased = 1 - Math.pow(1 - t, 3.6);
        wheelGroup.rotation.z = startRot + (endRot - startRot) * eased;

        const listLen = Math.max(1, studentsRef.current.length);
        const norm = ((wheelGroup.rotation.z % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const seg = Math.floor((norm / (Math.PI * 2)) * listLen);
        if (seg !== lastSeg) {
          lastSeg = seg;
          flapper.rotation.z = -0.34;
          const nowMs = performance.now();
          if (nowMs - lastTickMs > 55) {
            lastTickMs = nowMs;
            playSound('tick', mutedRef.current, 1.2 + (1 - t) * 0.35);
          }
        }

        if (t >= 1) {
          spinning = false;
          const picked = studentsRef.current[targetIndex] ?? studentsRef.current[0];
          if (picked) onPickResultRef.current(picked);
        }
      } else {
        // Gentle idle studio sway
        wheelGroup.rotation.y = Math.sin(elapsed * 0.5) * 0.06;
      }
      flapper.rotation.z = THREE.MathUtils.damp(flapper.rotation.z, 0, 14, dt);
      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };
    tick();

    return () => {
      disposed = true;
      studio.cancelFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      studio.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="wheel-3d-canvas"
      className="w-full h-[380px] sm:h-[430px] lg:h-[500px] xl:h-[540px] rounded-2xl overflow-hidden border border-hairline bg-[#efeae0] shadow-xs"
    />
  );
}

/* ============================================================================
   2. PLINKO 3D STAGE (Reuses ArcadePhysics3D.tsx Board, Brass Pegs & Marbles)
   ============================================================================ */
interface Plinko3DStageProps {
  students: string[];
  highlightNames: string[];
  dropTrigger: number;
  dropXRatio: number; // 0..1 across board
  speedMode: 'slow' | 'normal' | 'fast';
  muted: boolean;
  onLandResult: (name: string) => void;
  onRequestDrop: () => void;
}

export function Plinko3DStage({
  students,
  highlightNames,
  dropTrigger,
  dropXRatio,
  speedMode,
  muted,
  onLandResult,
  onRequestDrop,
}: Plinko3DStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const studentsRef = useRef(students);
  const highlightRef = useRef(highlightNames);
  const dropRatioRef = useRef(dropXRatio);
  const speedRef = useRef(speedMode);
  const mutedRef = useRef(muted);
  const onLandRef = useRef(onLandResult);
  const onReqDropRef = useRef(onRequestDrop);
  const spawnRef = useRef<(() => void) | null>(null);
  const rebuildBinsRef = useRef<(() => void) | null>(null);
  const lastTriggerRef = useRef(dropTrigger);

  studentsRef.current = students;
  highlightRef.current = highlightNames;
  dropRatioRef.current = dropXRatio;
  speedRef.current = speedMode;
  mutedRef.current = muted;
  onLandRef.current = onLandResult;
  onReqDropRef.current = onRequestDrop;

  useEffect(() => {
    rebuildBinsRef.current?.();
  }, [students, highlightNames]);

  useEffect(() => {
    if (dropTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = dropTrigger;
      spawnRef.current?.();
    }
  }, [dropTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0xede7db,
      fogNear: 16,
      fogFar: 36,
      cameraPos: [0, 3.05, 8.6],
      fov: 40,
      shadowSize: 8,
    });
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 2.85, 0);

    const plinkoGroup = new THREE.Group();
    plinkoGroup.rotation.x = -0.14;
    scene.add(plinkoGroup);

    const boardW = 5.8;
    const boardH = 6.2;
    const woodMat = new THREE.MeshStandardMaterial({color: 0x6b4328, roughness: 0.45, metalness: 0.08});
    const backMat = new THREE.MeshStandardMaterial({color: 0x223047, roughness: 0.72, metalness: 0.1});
    const brassMat = new THREE.MeshStandardMaterial({color: 0xd99b26, roughness: 0.24, metalness: 0.65});

    const back = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, 0.22), backMat);
    back.position.set(0, boardH / 2, 0);
    back.receiveShadow = true;
    plinkoGroup.add(back);

    for (const sx of [-boardW / 2 - 0.12, boardW / 2 + 0.12]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, boardH + 0.2, 0.56), woodMat);
      rail.position.set(sx, boardH / 2, 0.12);
      rail.castShadow = true;
      plinkoGroup.add(rail);
    }

    const bottomBar = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.48, 0.24, 0.58), woodMat);
    bottomBar.position.set(0, 0.05, 0.12);
    plinkoGroup.add(bottomBar);

    const dropRail = new THREE.Mesh(
      new THREE.BoxGeometry(boardW - 0.35, 0.62, 0.42),
      new THREE.MeshStandardMaterial({color: 0x3b597d, roughness: 0.4}),
    );
    dropRail.position.set(0, boardH - 0.3, 0.12);
    plinkoGroup.add(dropRail);

    // Drop marker indicator at top
    const marker = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.36, 12),
      new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.3}),
    );
    marker.rotation.x = Math.PI;
    marker.position.set(0, boardH - 0.22, 0.45);
    plinkoGroup.add(marker);

    // Staggered brass pegs (exact ArcadePhysics3D layout)
    const pegGeo = new THREE.CylinderGeometry(0.082, 0.082, 0.34, 14);
    pegGeo.rotateX(Math.PI / 2);
    const pegs: Array<{x: number; y: number}> = [];
    for (let r = 0; r < 7; r++) {
      const cols = r % 2 === 0 ? 7 : 6;
      const y = boardH - 1.15 - r * 0.66;
      for (let c = 0; c < cols; c++) {
        const x = (c - (cols - 1) / 2) * 0.72;
        const peg = new THREE.Mesh(pegGeo, brassMat);
        peg.position.set(x, y, 0.22);
        peg.castShadow = true;
        plinkoGroup.add(peg);
        pegs.push({x, y});
      }
    }

    const binsGroup = new THREE.Group();
    plinkoGroup.add(binsGroup);

    const rebuildBins = () => {
      while (binsGroup.children.length > 0) {
        const ch = binsGroup.children.pop() as THREE.Mesh;
        ch.geometry.dispose();
        const m = ch.material as THREE.MeshStandardMaterial;
        if (m.map) m.map.dispose();
        m.dispose();
      }
      const list = studentsRef.current.length > 0 ? studentsRef.current : ['?'];
      const slotW = boardW / list.length;

      for (let i = 1; i < list.length; i++) {
        const dx = -boardW / 2 + i * slotW;
        const div = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.42), woodMat);
        div.position.set(dx, 0.48, 0.18);
        binsGroup.add(div);
      }
      list.forEach((name, idx) => {
        const cx = -boardW / 2 + (idx + 0.5) * slotW;
        const isHit = highlightRef.current.includes(name);
        const bgHex = isHit ? '#f5b82e' : WHEEL_COLORS[idx % WHEEL_COLORS.length];
        const tex = makeBinLabelTexture(name, bgHex, renderer);
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(0.22, slotW - 0.08), 0.58, 0.16),
          new THREE.MeshStandardMaterial({map: tex, roughness: 0.35}),
        );
        plate.position.set(cx, isHit ? 0.5 : 0.42, isHit ? 0.22 : 0.14);
        binsGroup.add(plate);
      });
    };
    rebuildBins();
    rebuildBinsRef.current = rebuildBins;

    scene.add(createContactShadow(3.6, 0.26));

    // Metallic red/gold hero marble
    const ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 22, 18),
      new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.16, metalness: 0.55}),
    );
    ballMesh.castShadow = true;
    ballMesh.visible = false;
    plinkoGroup.add(ballMesh);

    const ball = {x: 0, y: boardH - 0.4, vx: 0, vy: 0, active: false};

    spawnRef.current = () => {
      const originX = (dropRatioRef.current - 0.5) * (boardW - 0.9);
      ball.x = THREE.MathUtils.clamp(
        originX + (Math.random() - 0.5) * 0.25,
        -boardW / 2 + 0.35,
        boardW / 2 - 0.35,
      );
      ball.y = boardH - 0.42;
      ball.vx = (Math.random() - 0.5) * 0.85;
      ball.vy = -0.35;
      ball.active = true;
      ballMesh.visible = true;
      ballMesh.position.set(ball.x, ball.y, 0.26);
      playSound('click', mutedRef.current);
    };

    const onPointerDown = () => {
      if (!ball.active) onReqDropRef.current();
    };
    renderer.domElement.style.cursor = 'pointer';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      studio.resize(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(container);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const tick = () => {
      if (disposed) return;
      const rawDt = Math.min(clock.getDelta(), 0.05);
      const scale = speedRef.current === 'slow' ? 0.65 : speedRef.current === 'fast' ? 1.5 : 1;
      const dt = rawDt * scale;

      const markerTargetX = (dropRatioRef.current - 0.5) * (boardW - 0.9);
      marker.position.x = THREE.MathUtils.damp(marker.position.x, markerTargetX, 12, rawDt);

      if (ball.active) {
        ball.vy -= 9.5 * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        if (ball.x < -boardW / 2 + 0.22) {
          ball.x = -boardW / 2 + 0.22;
          ball.vx = Math.abs(ball.vx) * 0.72;
        } else if (ball.x > boardW / 2 - 0.22) {
          ball.x = boardW / 2 - 0.22;
          ball.vx = -Math.abs(ball.vx) * 0.72;
        }

        const minDist = 0.165 + 0.082;
        for (const p of pegs) {
          const dx = ball.x - p.x;
          const dy = ball.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            ball.x = p.x + nx * minDist;
            ball.y = p.y + ny * minDist;
            const dot = ball.vx * nx + ball.vy * ny;
            ball.vx = (ball.vx - 2 * dot * nx) * 0.7 + (Math.random() - 0.5) * 0.55;
            ball.vy = (ball.vy - 2 * dot * ny) * 0.62;
            playSound('tick', mutedRef.current, 0.95 + Math.random() * 0.25);
          }
        }

        ballMesh.position.set(ball.x, ball.y, 0.26);
        ballMesh.rotation.z -= ball.vx * dt * 2.5;

        if (ball.y <= 0.65) {
          ball.active = false;
          const list = studentsRef.current;
          const slotW = boardW / Math.max(1, list.length);
          const idx = Math.max(0, Math.min(list.length - 1, Math.floor((ball.x + boardW / 2) / slotW)));
          const chosen = list[idx] ?? list[0];
          if (chosen) onLandRef.current(chosen);
        }
      }

      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };
    tick();

    return () => {
      disposed = true;
      studio.cancelFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      studio.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="plinko-3d-canvas"
      className="w-full h-[400px] sm:h-[440px] lg:h-[520px] xl:h-[560px] rounded-2xl overflow-hidden border border-hairline bg-[#ede7db] shadow-xs"
    />
  );
}

/* ============================================================================
   3. FISHING 3D STAGE (Reuses buildFish, makeWaterTexture, buildPalmTree, buildCloud)
   ============================================================================ */
interface Fishing3DStageProps {
  students: string[];
  castTrigger: number;
  fishDurationSec: number;
  excludeNames: string[];
  muted: boolean;
  onCatchResult: (name: string) => void;
}

export function Fishing3DStage({
  students,
  castTrigger,
  fishDurationSec,
  excludeNames,
  muted,
  onCatchResult,
}: Fishing3DStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelsRef = useRef<HTMLDivElement | null>(null);
  const studentsRef = useRef(students);
  const excludeRef = useRef(excludeNames);
  const durationRef = useRef(fishDurationSec);
  const mutedRef = useRef(muted);
  const onCatchRef = useRef(onCatchResult);
  const triggerCastRef = useRef<(() => void) | null>(null);
  const rebuildFishesRef = useRef<(() => void) | null>(null);
  const lastTriggerRef = useRef(castTrigger);

  studentsRef.current = students;
  excludeRef.current = excludeNames;
  durationRef.current = fishDurationSec;
  mutedRef.current = muted;
  onCatchRef.current = onCatchResult;

  useEffect(() => {
    rebuildFishesRef.current?.();
  }, [students]);

  useEffect(() => {
    if (castTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = castTrigger;
      triggerCastRef.current?.();
    }
  }, [castTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0xcbe8f7,
      fogNear: 15,
      fogFar: 38,
      cameraPos: [0, 5.2, 8.2],
      fov: 42,
      shadowSize: 8,
    });
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, -0.35, 0);

    // Reused procedural water texture from multiplayer3d/models.ts
    const waterTex = makeWaterTexture(renderer, '#2c93b5', '#8be0f0');
    waterTex.repeat.set(4, 3);
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 16),
      new THREE.MeshStandardMaterial({
        map: waterTex,
        roughness: 0.24,
        metalness: 0.14,
        transparent: true,
        opacity: 0.88,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0;
    water.receiveShadow = true;
    scene.add(water);

    // Distant sandy bank + reused Palm trees & Clouds
    const bank = new THREE.Mesh(
      new THREE.BoxGeometry(26, 0.8, 4.2),
      new THREE.MeshStandardMaterial({color: 0xe8d0a3, roughness: 0.9}),
    );
    bank.position.set(0, -0.1, -6.2);
    scene.add(bank);

    const palmL = buildPalmTree(0.95);
    palmL.position.set(-4.6, 0.25, -5.6);
    const palmR = buildPalmTree(0.85);
    palmR.position.set(4.8, 0.25, -5.8);
    scene.add(palmL, palmR);

    const cloudA = buildCloud(0.75);
    cloudA.position.set(-3.8, 4.2, -9.5);
    const cloudB = buildCloud(0.65);
    cloudB.position.set(4.1, 4.6, -10.5);
    scene.add(cloudA, cloudB);

    // 3D Fishing Rod (cork grip, reel, tapered blank, and tracked tip)
    const rodGroup = new THREE.Group();
    rodGroup.position.set(1.25, 3.35, 5.1);
    const baseRodRotX = -0.22;
    const baseRodRotY = 0.22;
    rodGroup.rotation.set(baseRodRotX, baseRodRotY, 0);

    const rodHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.075, 0.72, 12),
      new THREE.MeshStandardMaterial({color: 0xc2935b, roughness: 0.75}),
    );
    rodHandle.rotation.x = Math.PI / 2;
    rodHandle.position.set(0, 0, -0.2);

    const rodReel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.12, 14),
      new THREE.MeshStandardMaterial({color: 0xd99b26, metalness: 0.55, roughness: 0.3}),
    );
    rodReel.rotation.z = Math.PI / 2;
    rodReel.position.set(0.06, -0.07, -0.45);

    const rodShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.055, 2.75, 10),
      new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.35, metalness: 0.25}),
    );
    rodShaft.rotation.x = Math.PI / 2;
    rodShaft.position.set(0, 0.04, -1.75);

    const rodTipRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.042, 0.012, 8, 16),
      new THREE.MeshStandardMaterial({color: 0xfef3c7, emissive: 0xd99b26, emissiveIntensity: 0.25}),
    );
    rodTipRing.position.set(0, 0.04, -3.12);

    const rodTipNode = new THREE.Object3D();
    rodTipNode.position.set(0, 0.04, -3.14);
    rodGroup.add(rodHandle, rodReel, rodShaft, rodTipRing, rodTipNode);
    scene.add(rodGroup);

    // Fishing line (8-segment dynamic buffer for realistic sag + tug vibration)
    const bobber = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 14, 12),
      new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.25}),
    );
    bobber.position.set(0, 0.08, 0);
    scene.add(bobber);

    const LINE_SEGMENTS = 8;
    const linePoints = Array.from({length: LINE_SEGMENTS + 1}, () => new THREE.Vector3());
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    const lineMat = new THREE.LineBasicMaterial({color: 0x1a1917});
    const fishingLine = new THREE.Line(lineGeo, lineMat);
    scene.add(fishingLine);

    // Water splash droplets + expanding ripple rings ("nước bắn")
    interface SplashDrop {
      mesh: THREE.Mesh;
      active: boolean;
      vx: number;
      vy: number;
      vz: number;
      life: number;
      maxLife: number;
    }
    const splashDrops: SplashDrop[] = [];
    const dropGeo = new THREE.SphereGeometry(0.075, 8, 8);
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(
        dropGeo,
        new THREE.MeshBasicMaterial({color: i % 3 === 0 ? 0xe0f7ff : 0xffffff, transparent: true, opacity: 0.9}),
      );
      m.visible = false;
      scene.add(m);
      splashDrops.push({mesh: m, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.55});
    }

    interface RippleRing {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      active: boolean;
      life: number;
      maxLife: number;
    }
    const ripples: RippleRing[] = [];
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.85});
      const m = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.28, 28), mat);
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      scene.add(m);
      ripples.push({mesh: m, mat, active: false, life: 0, maxLife: 0.8});
    }

    const spawnSplash = (wx: number, wz: number, power = 1) => {
      let spawned = 0;
      const targetCount = Math.round(12 * power);
      for (const d of splashDrops) {
        if (!d.active && spawned < targetCount) {
          d.active = true;
          d.life = 0;
          d.maxLife = 0.42 + Math.random() * 0.28;
          const ang = Math.random() * Math.PI * 2;
          const spd = (1.1 + Math.random() * 2.1) * power;
          d.vx = Math.cos(ang) * spd;
          d.vz = Math.sin(ang) * spd;
          d.vy = (2.6 + Math.random() * 2.5) * Math.min(1.4, power);
          d.mesh.position.set(wx, 0.08, wz);
          d.mesh.scale.setScalar(0.8 + Math.random() * 0.7);
          d.mesh.visible = true;
          spawned++;
        }
      }
      for (const r of ripples) {
        if (!r.active) {
          r.active = true;
          r.life = 0;
          r.maxLife = 0.75;
          r.mesh.position.set(wx, 0.04, wz);
          r.mesh.scale.setScalar(0.75);
          r.mat.opacity = 0.9;
          r.mesh.visible = true;
          break;
        }
      }
    };

    // Animated underwater target reticle ring
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.78, 32),
      new THREE.MeshBasicMaterial({color: 0xffdf6b, side: THREE.DoubleSide, transparent: true, opacity: 0.9}),
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.y = 0.06;
    targetRing.visible = false;
    scene.add(targetRing);

    // Rising bubbles
    const bubbleGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const bubbleMat = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.55});
    const bubbles: Array<{mesh: THREE.Mesh; speed: number; drift: number}> = [];
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(bubbleGeo, bubbleMat);
      m.position.set((Math.random() - 0.5) * 9, -0.5 + Math.random() * 0.5, (Math.random() - 0.5) * 5.2);
      scene.add(m);
      bubbles.push({mesh: m, speed: 0.35 + Math.random() * 0.4, drift: Math.random() * Math.PI * 2});
    }

    interface SwimFish {
      name: string;
      group: THREE.Group;
      x: number;
      z: number;
      vx: number;
      vz: number;
      phase: number;
      labelEl: HTMLDivElement;
    }
    const fishes: SwimFish[] = [];
    const fishesRoot = new THREE.Group();
    scene.add(fishesRoot);

    const rebuildFishes = () => {
      while (fishesRoot.children.length > 0) fishesRoot.remove(fishesRoot.children[0]);
      if (labelsRef.current) labelsRef.current.innerHTML = '';
      fishes.length = 0;

      const list = studentsRef.current;
      list.forEach((name, idx) => {
        const bodyHex = parseInt(WHEEL_COLORS[idx % WHEEL_COLORS.length].slice(1), 16);
        const grp = buildFish(bodyHex, 0xf2cf7e, 1.08);
        const x = -4.2 + ((idx * 1.9) % 8.4);
        const z = -2.2 + ((idx * 1.25) % 4.4);
        grp.position.set(x, -0.02, z);
        fishesRoot.add(grp);

        const el = document.createElement('div');
        el.className =
          'absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md bg-white/90 text-[#1a1917] text-[10px] font-bold border border-[#1a1917]/30 whitespace-nowrap shadow-xs';
        el.textContent = name.length > 11 ? `${name.slice(0, 10)}…` : name;
        labelsRef.current?.appendChild(el);

        fishes.push({
          name,
          group: grp,
          x,
          z,
          vx: (idx % 2 === 0 ? 1 : -1) * (0.75 + (idx % 3) * 0.25),
          vz: (idx % 3 === 0 ? 1 : -1) * 0.16,
          phase: Math.random() * Math.PI * 2,
          labelEl: el,
        });
      });
    };
    rebuildFishes();
    rebuildFishesRef.current = rebuildFishes;

    let phase: 'idle' | 'aiming' | 'reeling' = 'idle';
    let targetFish: SwimFish | null = null;
    let aimElapsed = 0;
    let aimDur = 1.4;
    let reelElapsed = 0;
    let bitePulseStage = 0;
    let breachSplashDone = false;
    const _rodTipWorld = new THREE.Vector3();

    triggerCastRef.current = () => {
      if (phase !== 'idle' || fishes.length === 0) return;
      const pool = fishes.filter((f) => !excludeRef.current.includes(f.name));
      const candidates = pool.length > 0 ? pool : fishes;
      targetFish = candidates[Math.floor(Math.random() * candidates.length)];
      const safeDur = clampDurationSeconds(durationRef.current, 1, 15);
      aimDur = Math.max(0.65, safeDur * 0.65);
      aimElapsed = 0;
      reelElapsed = 0;
      bitePulseStage = 0;
      breachSplashDone = false;
      phase = 'aiming';
      targetRing.visible = true;
      playSound('whoosh', mutedRef.current);
    };

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      studio.resize(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(container);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const width = container.clientWidth;
      const height = container.clientHeight;

      waterTex.offset.x += dt * 0.03;
      cloudA.position.x = -3.8 + Math.sin(t * 0.25) * 0.8;
      cloudB.position.x = 4.1 - Math.sin(t * 0.2) * 0.8;

      for (const b of bubbles) {
        b.mesh.position.y += b.speed * dt;
        b.drift += dt * 2.2;
        b.mesh.position.x += Math.sin(b.drift) * 0.15 * dt;
        if (b.mesh.position.y > 0.15) {
          b.mesh.position.y = -0.6;
        }
      }

      // Animate water splash droplets & surface ripple rings
      for (const d of splashDrops) {
        if (!d.active) continue;
        d.life += dt;
        d.vy -= 9.8 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        if (d.life >= d.maxLife || d.mesh.position.y < -0.05) {
          d.active = false;
          d.mesh.visible = false;
        }
      }
      for (const r of ripples) {
        if (!r.active) continue;
        r.life += dt;
        const rp = r.life / r.maxLife;
        r.mesh.scale.setScalar(0.75 + rp * 3.8);
        r.mat.opacity = Math.max(0, (1 - rp) * 0.85);
        if (r.life >= r.maxLife) {
          r.active = false;
          r.mesh.visible = false;
        }
      }

      for (const f of fishes) {
        if (phase === 'reeling' && f === targetFish) continue;
        f.phase += dt * 5;
        f.x += f.vx * dt;
        f.z += f.vz * dt;
        if (f.x < -4.5) { f.x = -4.5; f.vx = Math.abs(f.vx); }
        if (f.x > 4.5) { f.x = 4.5; f.vx = -Math.abs(f.vx); }
        if (f.z < -2.7) { f.z = -2.7; f.vz = Math.abs(f.vz); }
        if (f.z > 2.7) { f.z = 2.7; f.vz = -Math.abs(f.vz); }

        f.group.position.set(f.x, -0.02 + Math.sin(f.phase) * 0.05, f.z);
        f.group.rotation.y = Math.atan2(f.vx, f.vz);
      }

      let tugTension = 0;

      if (phase === 'aiming' && targetFish) {
        aimElapsed += dt;
        const aimP = aimElapsed / aimDur;
        const biting = aimP > 0.48;
        const jerkX = biting ? Math.sin(t * 28) * 0.16 : 0;
        const jerkZ = biting ? Math.cos(t * 23) * 0.12 : 0;

        bobber.position.x = THREE.MathUtils.damp(bobber.position.x, targetFish.x + jerkX, 9, dt);
        bobber.position.z = THREE.MathUtils.damp(bobber.position.z, targetFish.z + jerkZ, 9, dt);
        bobber.position.y = biting ? -0.14 + Math.abs(Math.sin(t * 22)) * 0.14 : 0.06 + Math.sin(t * 4) * 0.04;

        if (aimP > 0.5 && bitePulseStage === 0) {
          bitePulseStage = 1;
          spawnSplash(bobber.position.x, bobber.position.z, 0.75);
          playSound('pop', mutedRef.current);
        } else if (aimP > 0.78 && bitePulseStage === 1) {
          bitePulseStage = 2;
          spawnSplash(bobber.position.x, bobber.position.z, 0.9);
        }
        tugTension = biting ? 0.65 : 0.12;

        targetRing.position.set(bobber.position.x, 0.06, bobber.position.z);
        const pulse = 1 + Math.sin(t * 14) * 0.16;
        targetRing.scale.setScalar(pulse);
        if (aimElapsed >= aimDur) {
          phase = 'reeling';
          targetRing.visible = false;
          spawnSplash(bobber.position.x, bobber.position.z, 1.35);
          playSound('pop', mutedRef.current);
        }
      } else if (phase === 'reeling' && targetFish) {
        reelElapsed += dt;
        const p = Math.min(1, reelElapsed / 0.85);
        tugTension = 1 - p * 0.25;
        const swayX = Math.sin(t * 24) * 0.2 * (1 - p * 0.6);
        bobber.position.y = THREE.MathUtils.lerp(-0.08, 2.35, p);
        bobber.position.x = THREE.MathUtils.damp(bobber.position.x, bobber.position.x * 0.92 + swayX, 10, dt);

        if (!breachSplashDone && bobber.position.y > 0.28) {
          breachSplashDone = true;
          spawnSplash(bobber.position.x, bobber.position.z, 1.45);
        }

        targetFish.group.position.set(
          bobber.position.x + Math.sin(t * 30) * 0.08,
          bobber.position.y - 0.36,
          bobber.position.z,
        );
        targetFish.group.rotation.x = -0.68 + Math.sin(t * 24) * 0.18;
        targetFish.group.rotation.z = Math.sin(t * 28) * 0.42;
        if (p >= 1) {
          const pickedName = targetFish.name;
          targetFish.group.rotation.set(0, 0, 0);
          targetFish = null;
          bobber.position.set(0, 0.08, 0);
          phase = 'idle';
          onCatchRef.current(pickedName);
        }
      } else {
        bobber.position.x = THREE.MathUtils.damp(bobber.position.x, 0, 6, dt);
        bobber.position.z = THREE.MathUtils.damp(bobber.position.z, 0, 6, dt);
        bobber.position.y = 0.06 + Math.sin(t * 3.5) * 0.04;
      }

      // Bend and shake fishing rod under tension ("cá giật dây")
      const targetRodX = baseRodRotX - tugTension * 0.36 + (tugTension > 0.3 ? Math.sin(t * 30) * 0.075 * tugTension : Math.sin(t * 1.6) * 0.015);
      const targetRodZ = tugTension > 0.3 ? Math.sin(t * 22) * 0.065 * tugTension : 0;
      const targetRodY = baseRodRotY - bobber.position.x * 0.06;
      rodGroup.rotation.x = THREE.MathUtils.damp(rodGroup.rotation.x, targetRodX, 14, dt);
      rodGroup.rotation.z = THREE.MathUtils.damp(rodGroup.rotation.z, targetRodZ, 14, dt);
      rodGroup.rotation.y = THREE.MathUtils.damp(rodGroup.rotation.y, targetRodY, 10, dt);

      // Update dynamic 8-segment fishing line (sag when idle, vibrating taut string on tug)
      rodGroup.updateMatrixWorld();
      rodTipNode.getWorldPosition(_rodTipWorld);
      const posAttr = fishingLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i <= LINE_SEGMENTS; i++) {
        const frac = i / LINE_SEGMENTS;
        const lx = THREE.MathUtils.lerp(_rodTipWorld.x, bobber.position.x, frac);
        const ly = THREE.MathUtils.lerp(_rodTipWorld.y, bobber.position.y, frac);
        const lz = THREE.MathUtils.lerp(_rodTipWorld.z, bobber.position.z, frac);
        const bow = Math.sin(frac * Math.PI);
        const sag = (1 - tugTension) * 0.22 * bow;
        const vib = tugTension > 0.3 ? Math.sin(t * 48 + frac * 6) * 0.045 * bow * tugTension : 0;
        posAttr.setXYZ(i, lx + vib, ly - sag, lz);
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);

      // Update crisp HTML name labels projected from 3D world positions
      for (const f of fishes) {
        _projVec.set(f.group.position.x, f.group.position.y + 0.55, f.group.position.z);
        _projVec.project(camera);
        if (_projVec.z < 1) {
          const sx = (_projVec.x * 0.5 + 0.5) * width;
          const sy = (-_projVec.y * 0.5 + 0.5) * height;
          f.labelEl.style.left = `${sx}px`;
          f.labelEl.style.top = `${sy}px`;
          f.labelEl.style.display = 'block';
        } else {
          f.labelEl.style.display = 'none';
        }
      }

      frameId = studio.scheduleNext(tick);
    };
    tick();

    return () => {
      disposed = true;
      studio.cancelFrame(frameId);
      ro.disconnect();
      studio.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-[380px] sm:h-[430px] lg:h-[500px] xl:h-[540px] rounded-2xl overflow-hidden border border-hairline bg-[#cbe8f7] shadow-xs">
      <div ref={mountRef} data-testid="fishing-3d-canvas" className="w-full h-full" />
      <div ref={labelsRef} className="pointer-events-none absolute inset-0 overflow-hidden" />
    </div>
  );
}
