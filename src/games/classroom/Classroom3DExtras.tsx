import {useEffect, useRef} from 'react';
import * as THREE from 'three';
import {createContactShadow, createStudioScene, createWoodTexture} from '../../lib/threeSetup';
import {playSound} from '../../lib/sound';

const PIP_COORDS: Record<number, Array<[number, number]>> = {
  1: [[0.5, 0.5]],
  2: [
    [0.27, 0.27],
    [0.73, 0.73],
  ],
  3: [
    [0.27, 0.27],
    [0.5, 0.5],
    [0.73, 0.73],
  ],
  4: [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  5: [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.5, 0.5],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  6: [
    [0.27, 0.23],
    [0.73, 0.23],
    [0.27, 0.5],
    [0.73, 0.5],
    [0.27, 0.77],
    [0.73, 0.77],
  ],
};

function makeDieFaceTexture(value: number, renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fcfaf5';
  ctx.fillRect(0, 0, size, size);

  // Subtle recessed border shading
  ctx.strokeStyle = '#e2dcd0';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, size - 14, size - 14);

  const isRed = value === 1 || value === 4;
  const pts = PIP_COORDS[value] || PIP_COORDS[1];
  const radius = value === 1 ? 30 : 22;

  for (const [nx, ny] of pts) {
    const cx = nx * size;
    const cy = ny * size;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.beginPath();
    ctx.arc(cx, cy + 3, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isRed ? '#dc2626' : '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(cx - radius * 0.25, cy - radius * 0.25, radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

// BoxGeometry material face order: [+X, -X, +Y, -Y, +Z, -Z]
// We assign values: +X=3, -X=4, +Y=1, -Y=6, +Z=2, -Z=5 (opposite faces sum to 7)
const DIE_FACE_VALUES = [3, 4, 1, 6, 2, 5];

function eulerForTopValue(val: number): [number, number, number] {
  switch (val) {
    case 1:
      return [0, 0, 0]; // +Y up
    case 6:
      return [Math.PI, 0, 0]; // -Y up
    case 2:
      return [-Math.PI / 2, 0, 0]; // +Z up
    case 5:
      return [Math.PI / 2, 0, 0]; // -Z up
    case 3:
      return [0, 0, Math.PI / 2]; // +X up
    case 4:
      return [0, 0, -Math.PI / 2]; // -X up
    default:
      return [0, 0, 0];
  }
}

function makeCoinFaceTexture(
  label: string,
  sub: string,
  isHeads: boolean,
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size * 0.35, size * 0.3, 18, size / 2, size / 2, size * 0.52);
  if (isHeads) {
    grad.addColorStop(0, '#fde68a');
    grad.addColorStop(0.65, '#f59e0b');
    grad.addColorStop(1, '#b45309');
  } else {
    grad.addColorStop(0, '#f1f5f9');
    grad.addColorStop(0.65, '#cbd5e1');
    grad.addColorStop(1, '#64748b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = isHeads ? '#92400e' : '#475569';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.43, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.37, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = isHeads ? '#78350f' : '#1e293b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 54px "Bricolage Grotesque", sans-serif';
  ctx.fillText(label, size / 2, size * 0.46);
  ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
  ctx.fillText(sub, size / 2, size * 0.67);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/* ============================================================================
   1. DICE & COIN 3D STAGE
   ============================================================================ */
interface DiceCoin3DStageProps {
  mode: 'dice' | 'coin';
  diceCount: number;
  diceValues: number[];
  coinSide: 'Ngửa' | 'Sấp';
  rollTrigger: number;
  muted: boolean;
}

export function DiceCoin3DStage({
  mode,
  diceCount,
  diceValues,
  coinSide,
  rollTrigger,
  muted,
}: DiceCoin3DStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({mode, diceCount, diceValues, coinSide, rollTrigger, muted});
  stateRef.current = {mode, diceCount, diceValues, coinSide, rollTrigger, muted};

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const studio = createStudioScene(el, {
      bgHex: 0xf1f5f9,
      fogNear: 12,
      fogFar: 28,
      cameraPos: [0, 5.2, 5.4],
      fov: 40,
      shadowSize: 6,
    });
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 0.25, 0);

    // Tray tabletop (felt + wooden frame)
    const feltMat = new THREE.MeshStandardMaterial({
      color: 0x165b53,
      roughness: 0.92,
      metalness: 0.0,
    });
    const felt = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.26, 4.9), feltMat);
    felt.position.y = -0.14;
    felt.receiveShadow = true;
    scene.add(felt);

    const woodTex = createWoodTexture(renderer, '#7c5333', '#54351c');
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.62,
      metalness: 0.05,
    });
    const borderN = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.56, 0.34), woodMat);
    borderN.position.set(0, 0.08, -2.55);
    scene.add(borderN);
    const borderS = borderN.clone();
    borderS.position.z = 2.55;
    scene.add(borderS);
    const borderW = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.56, 5.44), woodMat);
    borderW.position.set(-4.43, 0.08, 0);
    scene.add(borderW);
    const borderE = borderW.clone();
    borderE.position.x = 4.43;
    scene.add(borderE);

    // Prebuild 6 dice meshes with painted pip materials
    const faceTexs = DIE_FACE_VALUES.map((v) => makeDieFaceTexture(v, renderer));
    const dieMats = faceTexs.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.24,
          metalness: 0.04,
        }),
    );

    const diceGroup = new THREE.Group();
    scene.add(diceGroup);
    const diceMeshes: THREE.Mesh[] = [];
    const diceShadows: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 1.02), dieMats);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      diceGroup.add(mesh);
      diceMeshes.push(mesh);

      const shadow = createContactShadow(0.76, 0.32);
      shadow.position.y = 0.005;
      diceGroup.add(shadow);
      diceShadows.push(shadow);
    }

    // Coin mesh
    const headsTex = makeCoinFaceTexture('NGỬA', 'Mặt chữ', true, renderer);
    const tailsTex = makeCoinFaceTexture('SẤP', 'Mặt hình', false, renderer);
    const coinEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.32,
      metalness: 0.85,
    });
    const coinHeadsMat = new THREE.MeshStandardMaterial({
      map: headsTex,
      roughness: 0.28,
      metalness: 0.65,
    });
    const coinTailsMat = new THREE.MeshStandardMaterial({
      map: tailsTex,
      roughness: 0.32,
      metalness: 0.6,
    });
    const coinGroup = new THREE.Group();
    const coin = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.22, 0.16, 40),
      [coinEdgeMat, coinHeadsMat, coinTailsMat],
    );
    coin.position.y = 0.09;
    coin.castShadow = true;
    coinGroup.add(coin);

    const coinShadow = createContactShadow(1.45, 0.35);
    coinShadow.position.y = 0.006;
    coinGroup.add(coinShadow);
    scene.add(coinGroup);

    const layoutDice = (count: number): Array<[number, number]> => {
      if (count === 1) return [[0, 0]];
      if (count === 2) return [[-1.05, 0], [1.05, 0]];
      if (count === 3) return [[-1.7, 0.1], [0, -0.15], [1.7, 0.1]];
      if (count === 4) return [[-1.2, -0.85], [1.2, -0.85], [-1.2, 0.85], [1.2, 0.85]];
      return [
        [-1.95, -0.85],
        [0, -0.85],
        [1.95, -0.85],
        [-1.95, 0.85],
        [0, 0.85],
        [1.95, 0.85],
      ];
    };

    let lastTrigger = stateRef.current.rollTrigger;
    let animStart = -1;
    const animDur = 920; // ms
    let spinSeeds = Array.from({length: 6}, (_, i) => 1 + (i % 3) * 0.35);
    let disposed = false;
    let frameId = 0;

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r && r.width > 0 && r.height > 0) studio.resize(r.width, r.height);
    });
    ro.observe(el);

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const s = stateRef.current;

      if (s.rollTrigger !== lastTrigger) {
        lastTrigger = s.rollTrigger;
        animStart = now;
        spinSeeds = Array.from({length: 6}, () => 1.4 + Math.random() * 1.1);
        playSound('tick', s.muted);
      }

      const rolling = animStart >= 0 && now - animStart < animDur;
      const progress = rolling ? (now - animStart) / animDur : 1;
      const easeOut = 1 - Math.pow(1 - progress, 3);

      diceGroup.visible = s.mode === 'dice';
      coinGroup.visible = s.mode === 'coin';

      if (s.mode === 'dice') {
        const slots = layoutDice(s.diceCount);
        for (let i = 0; i < 6; i++) {
          const visible = i < s.diceCount;
          diceMeshes[i].visible = visible;
          diceShadows[i].visible = visible;
          if (!visible) continue;
          const [tx, tz] = slots[i];
          const val = s.diceValues[i] ?? 1;
          const [rx, ry, rz] = eulerForTopValue(val);

          if (rolling) {
            const hop = Math.abs(Math.sin(progress * Math.PI * 2.2 + i * 0.4)) * (1 - progress * 0.65) * 2.25;
            const spread = (1 - easeOut) * (i % 2 === 0 ? -0.4 : 0.4);
            diceMeshes[i].position.set(tx + spread, 0.52 + hop, tz);
            const decay = (1 - easeOut) * spinSeeds[i];
            diceMeshes[i].rotation.set(rx + decay * 7.2, ry + decay * 5.8, rz + decay * 4.4);
            diceShadows[i].position.set(tx + spread, 0.005, tz);
            const sc = Math.max(0.45, 1 - hop * 0.2);
            diceShadows[i].scale.setScalar(sc);
          } else {
            const idleBob = Math.sin(now * 0.0016 + i * 0.9) * 0.015;
            diceMeshes[i].position.set(tx, 0.52 + idleBob, tz);
            diceMeshes[i].rotation.set(rx, ry + (i - (s.diceCount - 1) / 2) * 0.06, rz);
            diceShadows[i].position.set(tx, 0.005, tz);
            diceShadows[i].scale.setScalar(1);
          }
        }
      } else {
        const targetFlip = s.coinSide === 'Ngửa' ? 0 : Math.PI;
        if (rolling) {
          const hop = Math.sin(progress * Math.PI) * 2.7;
          coin.position.y = 0.09 + hop;
          const spins = (1 - easeOut) * Math.PI * 10;
          coin.rotation.set(targetFlip + spins, 0.2 * (1 - easeOut), 0.15 * Math.sin(progress * 10));
          coinShadow.scale.setScalar(Math.max(0.4, 1 - hop * 0.2));
        } else {
          coin.position.y = 0.09 + Math.sin(now * 0.002) * 0.025;
          coin.rotation.set(targetFlip, Math.sin(now * 0.001) * 0.18, 0);
          coinShadow.scale.setScalar(1);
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
      studio.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="dice-coin-3d-canvas"
      className="w-full h-[320px] sm:h-[380px] lg:h-[440px] rounded-2xl overflow-hidden border border-hairline bg-[#f1f5f9] shadow-xs"
    />
  );
}

/* ============================================================================
   2. CLAW MACHINE 3D STAGE
   ============================================================================ */
const CAPSULE_COLORS = [
  0x0f766e, 0xe04626, 0x2563eb, 0xd97706, 0x7c3aed, 0x059669, 0xdb2777, 0x0284c7,
];

interface Claw3DStageProps {
  students: string[];
  clawXRatio: number; // 0..1 across cabinet width
  grabTrigger: number;
  pickedNameHint: string | null;
  muted: boolean;
  onGrabResult: (name: string) => void;
}

export function Claw3DStage({
  students,
  clawXRatio,
  grabTrigger,
  pickedNameHint,
  muted,
  onGrabResult,
}: Claw3DStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelsRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({students, clawXRatio, grabTrigger, pickedNameHint, muted, onGrabResult});
  stateRef.current = {students, clawXRatio, grabTrigger, pickedNameHint, muted, onGrabResult};

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const studio = createStudioScene(el, {
      bgHex: 0xecf2f7,
      fogNear: 15,
      fogFar: 32,
      cameraPos: [0, 2.55, 8.1],
      fov: 38,
      shadowSize: 6,
    });
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 1.85, 0);

    // Cabinet frame
    const frameMat = new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.42, metalness: 0.35});
    const trimMat = new THREE.MeshStandardMaterial({color: 0x0f766e, roughness: 0.35, metalness: 0.2});
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.16,
      roughness: 0.08,
      metalness: 0.15,
      depthWrite: false,
    });

    // Base plinth
    const base = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.72, 3.2), trimMat);
    base.position.y = 0.36;
    base.receiveShadow = true;
    scene.add(base);

    // Interior floor deck
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(6.1, 0.1, 2.7),
      new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.8}),
    );
    deck.position.y = 0.75;
    deck.receiveShadow = true;
    scene.add(deck);

    // Back wall inside cabinet
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 3.8, 0.12),
      new THREE.MeshStandardMaterial({color: 0xf1f5f9, roughness: 0.9}),
    );
    backWall.position.set(0, 2.6, -1.45);
    scene.add(backWall);

    // Corner pillars + top roof
    for (const sx of [-3.1, 3.1]) {
      for (const sz of [-1.45, 1.45]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.85, 0.18), frameMat);
        pillar.position.set(sx, 2.6, sz);
        scene.add(pillar);
      }
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.34, 3.25), trimMat);
    roof.position.y = 4.6;
    scene.add(roof);

    // Overhead rail bar
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 5.9, 14),
      new THREE.MeshStandardMaterial({color: 0x94a3b8, metalness: 0.85, roughness: 0.22}),
    );
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 4.18, 0);
    scene.add(rail);

    // Translucent glass panels (front + sides)
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(6.05, 3.65), glassMat);
    frontGlass.position.set(0, 2.55, 1.45);
    scene.add(frontGlass);

    // Articulated Claw Assembly
    const carriage = new THREE.Group();
    carriage.position.set(0, 4.18, 0);
    scene.add(carriage);

    const trolley = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.26, 0.44),
      new THREE.MeshStandardMaterial({color: 0x334155, metalness: 0.65, roughness: 0.3}),
    );
    carriage.add(trolley);

    const cableMat = new THREE.MeshStandardMaterial({color: 0x475569, metalness: 0.8, roughness: 0.25});
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 10), cableMat);
    carriage.add(cable);

    // Subtle vertical red aiming laser line
    const laserMat = new THREE.MeshBasicMaterial({
      color: 0xe11d48,
      transparent: true,
      opacity: 0.55,
    });
    const laser = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 3.3, 8), laserMat);
    laser.position.y = -1.7;
    carriage.add(laser);

    const clawHead = new THREE.Group();
    carriage.add(clawHead);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.16, 0.22, 16),
      new THREE.MeshStandardMaterial({color: 0xcbd5e1, metalness: 0.85, roughness: 0.2}),
    );
    clawHead.add(hub);

    const prongs: THREE.Group[] = [];
    for (let i = 0; i < 3; i++) {
      const yawGroup = new THREE.Group();
      yawGroup.rotation.y = (i * Math.PI * 2) / 3;

      const hinge = new THREE.Group();
      hinge.position.set(0.14, -0.06, 0);

      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.38, 0.055),
        new THREE.MeshStandardMaterial({color: 0x64748b, metalness: 0.85, roughness: 0.2}),
      );
      upper.position.set(0.09, -0.17, 0);
      upper.rotation.z = 0.48;
      hinge.add(upper);

      const lower = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.34, 0.05),
        new THREE.MeshStandardMaterial({color: 0x475569, metalness: 0.85, roughness: 0.25}),
      );
      lower.position.set(0.11, -0.45, 0);
      lower.rotation.z = -0.58;
      hinge.add(lower);

      yawGroup.add(hinge);
      clawHead.add(yawGroup);
      prongs.push(hinge);
    }

    // Student Capsules
    const capGroup = new THREE.Group();
    scene.add(capGroup);
    let capsules: Array<{mesh: THREE.Group; name: string; home: THREE.Vector3; row: number}> = [];
    let builtKey = '';

    const rebuildCapsules = (list: string[]) => {
      while (capGroup.children.length > 0) {
        capGroup.remove(capGroup.children[0]);
      }
      capsules = [];
      const shown = list.slice(0, 18);
      const count = shown.length;
      if (count === 0) return;

      shown.forEach((name, idx) => {
        const g = new THREE.Group();
        const col = CAPSULE_COLORS[idx % CAPSULE_COLORS.length];

        const topHalf = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({color: col, roughness: 0.24, metalness: 0.12}),
        );
        g.add(topHalf);

        const bottomHalf = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
          new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.32, metalness: 0.05}),
        );
        g.add(bottomHalf);

        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.36, 0.025, 8, 24),
          new THREE.MeshStandardMaterial({color: 0xf59e0b, metalness: 0.7, roughness: 0.25}),
        );
        ring.rotation.x = Math.PI / 2;
        g.add(ring);

        const row = idx % 2;
        const colIdx = Math.floor(idx / 2);
        const totalCols = Math.ceil(count / 2);
        const span = Math.min(4.7, Math.max(2.2, (totalCols - 1) * 0.78));
        const colStep = totalCols <= 1 ? 0 : span / (totalCols - 1);
        const baseX = totalCols === 1 ? 0 : -span / 2 + colIdx * colStep;
        const rowShift = totalCols > 1 ? (row === 0 ? -0.18 : 0.18) : 0;
        const x = Math.max(-2.5, Math.min(2.5, baseX + rowShift));
        const z = row === 0 ? -0.52 : 0.55;
        const y = row === 0 ? 1.24 : 1.12;

        const home = new THREE.Vector3(x, y, z);
        g.position.copy(home);
        capGroup.add(g);
        capsules.push({mesh: g, name, home, row});
      });

      if (labelsRef.current) {
        labelsRef.current.innerHTML = '';
        capsules.forEach((c, idx) => {
          const hex = `#${CAPSULE_COLORS[idx % CAPSULE_COLORS.length].toString(16).padStart(6, '0')}`;
          const tag = document.createElement('div');
          tag.className =
            'absolute -translate-x-1/2 flex items-center gap-1 px-1.5 py-[2px] rounded-md bg-white/95 border border-slate-300 text-[10px] font-bold text-slate-900 shadow-xs whitespace-nowrap leading-none';
          tag.style.transform = c.row === 0 ? 'translate(-50%, -100%)' : 'translate(-50%, 0%)';
          const dot = document.createElement('span');
          dot.className = 'w-1.5 h-1.5 rounded-full shrink-0';
          dot.style.backgroundColor = hex;
          tag.appendChild(dot);
          tag.appendChild(document.createTextNode(c.name));
          labelsRef.current?.appendChild(tag);
        });
      }
      builtKey = list.join('|');
    };

    let lastTrigger = stateRef.current.grabTrigger;
    let phase: 'idle' | 'move' | 'drop' | 'close' | 'lift' | 'present' = 'idle';
    let phaseTime = 0;
    let targetIdx = -1;
    let targetX = 0;
    let cableLen = 0.65;
    let lastTs = performance.now();
    let disposed = false;
    let frameId = 0;
    const projVec = new THREE.Vector3();

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r && r.width > 0 && r.height > 0) studio.resize(r.width, r.height);
    });
    ro.observe(el);

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.06, (now - lastTs) / 1000);
      lastTs = now;
      const s = stateRef.current;

      const key = s.students.join('|');
      if (key !== builtKey) {
        rebuildCapsules(s.students);
      }

      if (s.grabTrigger !== lastTrigger && capsules.length > 0) {
        lastTrigger = s.grabTrigger;
        if (s.pickedNameHint) {
          targetIdx = capsules.findIndex((c) => c.name === s.pickedNameHint);
        }
        if (targetIdx < 0) {
          targetIdx = Math.floor(Math.random() * capsules.length);
        }
        targetX = capsules[targetIdx].home.x;
        phase = 'move';
        phaseTime = 0;
        playSound('tick', s.muted);
      }

      phaseTime += dt;
      let clawOpen = 0.42;

      if (phase === 'idle') {
        const desiredX = -2.45 + s.clawXRatio * 4.9;
        carriage.position.x += (desiredX - carriage.position.x) * Math.min(1, dt * 10);
        cableLen += (0.65 - cableLen) * Math.min(1, dt * 8);
        laser.visible = true;
      } else if (phase === 'move') {
        laser.visible = true;
        carriage.position.x += (targetX - carriage.position.x) * Math.min(1, dt * 5.2);
        if (Math.abs(carriage.position.x - targetX) < 0.04 || phaseTime > 1.2) {
          carriage.position.x = targetX;
          phase = 'drop';
          phaseTime = 0;
        }
      } else if (phase === 'drop') {
        laser.visible = true;
        clawOpen = 0.65;
        cableLen = Math.min(2.68, cableLen + dt * 2.5);
        if (cableLen >= 2.66) {
          phase = 'close';
          phaseTime = 0;
          playSound('click', s.muted);
        }
      } else if (phase === 'close') {
        laser.visible = false;
        clawOpen = 0.06;
        if (phaseTime >= 0.45) {
          phase = 'lift';
          phaseTime = 0;
        }
      } else if (phase === 'lift') {
        laser.visible = false;
        clawOpen = 0.06;
        cableLen = Math.max(0.95, cableLen - dt * 1.9);
        if (targetIdx >= 0 && capsules[targetIdx]) {
          const cap = capsules[targetIdx];
          cap.mesh.position.set(carriage.position.x, 4.18 - cableLen - 0.56, cap.home.z * 0.2);
        }
        if (cableLen <= 0.98) {
          phase = 'present';
          phaseTime = 0;
          playSound('win', s.muted);
          if (targetIdx >= 0 && capsules[targetIdx]) {
            s.onGrabResult(capsules[targetIdx].name);
          }
        }
      } else if (phase === 'present') {
        laser.visible = false;
        clawOpen = 0.06;
        if (phaseTime > 1.6) {
          if (targetIdx >= 0 && capsules[targetIdx]) {
            capsules[targetIdx].mesh.position.copy(capsules[targetIdx].home);
          }
          phase = 'idle';
          targetIdx = -1;
        }
      }

      cable.scale.set(1, cableLen, 1);
      cable.position.y = -cableLen / 2;
      clawHead.position.y = -cableLen;
      prongs.forEach((p) => {
        p.rotation.z = clawOpen * 0.42;
      });

      // Gentle breathing bob on un-grabbed capsules
      capsules.forEach((c, idx) => {
        if (phase === 'lift' || phase === 'present') {
          if (idx === targetIdx) return;
        }
        c.mesh.rotation.y = Math.sin(now * 0.0012 + idx) * 0.2;
      });

      renderer.render(scene, camera);

      if (labelsRef.current && el.clientWidth > 0 && el.clientHeight > 0) {
        const w = el.clientWidth;
        const h = el.clientHeight;
        const children = labelsRef.current.children;
        capsules.forEach((c, idx) => {
          const tag = children[idx] as HTMLElement | undefined;
          if (!tag) return;
          const isLifted = (phase === 'lift' || phase === 'present') && idx === targetIdx;
          const yOffset = isLifted ? 0.56 : c.row === 0 ? 0.5 : -0.44;
          projVec.set(c.mesh.position.x, c.mesh.position.y + yOffset, c.mesh.position.z);
          projVec.project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          tag.style.left = `${sx}px`;
          tag.style.top = `${sy}px`;
          tag.style.transform =
            isLifted || c.row === 0 ? 'translate(-50%, -100%)' : 'translate(-50%, 0%)';
        });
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
    <div className="relative w-full h-[360px] sm:h-[420px] lg:h-[500px] xl:h-[540px] rounded-2xl overflow-hidden border border-hairline bg-[#ecf2f7] shadow-xs">
      <div ref={mountRef} data-testid="claw-3d-canvas" className="w-full h-full" />
      <div ref={labelsRef} className="pointer-events-none absolute inset-0 overflow-hidden" />
    </div>
  );
}
