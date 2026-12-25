import {useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {playStoneTap, playWoodblock} from '../lib/asmrAudio';
import {playSound} from '../lib/sound';
import {createContactShadow, createStudioScene} from '../lib/threeSetup';
import type {MiniGameProps} from '../types';

export type Arcade3DMode =
  | 'golf'
  | 'hoop'
  | 'domino'
  | 'cannon'
  | 'seesaw'
  | 'bricks'
  | 'traffic'
  | 'ringfly'
  | 'blaster'
  | 'plinko';

export const ARCADE_3D_MAP: Record<string, Arcade3DMode> = {
  'm-043': 'bricks',
  'm-046': 'golf',
  'm-047': 'hoop',
  'm-049': 'blaster',
  'm-052': 'traffic',
  'm-055': 'ringfly',
  'm-073': 'domino',
  'm-125': 'domino',
  'm-128': 'cannon',
  'm-139': 'seesaw',
  'm-240': 'plinko',
};

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
        m.dispose();
      }
    }
  });
}

const BRICK_COLORS = [0xe04626, 0xd99b26, 0x2d6a54, 0x4f8cb5, 0x7b61a8];

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  renderer: THREE.WebGLRenderer,
) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function makeBasketballTex(renderer: THREE.WebGLRenderer) {
  return makeCanvasTex(
    256,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#d96326';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#241812';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.moveTo(w * 0.25, 0);
      ctx.bezierCurveTo(w * 0.36, h * 0.35, w * 0.36, h * 0.65, w * 0.25, h);
      ctx.moveTo(w * 0.75, 0);
      ctx.bezierCurveTo(w * 0.64, h * 0.35, w * 0.64, h * 0.65, w * 0.75, h);
      ctx.stroke();
    },
    renderer,
  );
}

function makeTurfTex(renderer: THREE.WebGLRenderer) {
  return makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#3d8b59';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#429560' : '#377f51';
        ctx.fillRect(0, (i * h) / 8, w, h / 8);
      }
    },
    renderer,
  );
}

function makeTargetTex(renderer: THREE.WebGLRenderer) {
  return makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      const rings = ['#faf8f3', '#e04626', '#faf8f3', '#e04626', '#d99b26'];
      rings.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, (w * 0.48 * (5 - i)) / 5, 0, Math.PI * 2);
        ctx.fill();
      });
    },
    renderer,
  );
}

function makeDominoTex(pipsTop: number, pipsBot: number, renderer: THREE.WebGLRenderer) {
  return makeCanvasTex(
    128,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#faf6ee';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.beginPath();
      ctx.moveTo(14, h / 2);
      ctx.lineTo(w - 14, h / 2);
      ctx.stroke();
      const drawHalf = (n: number, yOff: number) => {
        const layouts: Record<number, Array<[number, number]>> = {
          1: [[0.5, 0.5]],
          2: [[0.28, 0.28], [0.72, 0.72]],
          3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
          4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
          5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
          6: [[0.28, 0.25], [0.72, 0.25], [0.28, 0.5], [0.72, 0.5], [0.28, 0.75], [0.72, 0.75]],
        };
        ctx.fillStyle = n === 1 ? '#e04626' : '#1a1917';
        for (const [px, py] of layouts[n] || layouts[1]) {
          ctx.beginPath();
          ctx.arc(px * w, yOff + py * (h / 2), 9, 0, Math.PI * 2);
          ctx.fill();
        }
      };
      drawHalf(pipsTop, 0);
      drawHalf(pipsBot, h / 2);
    },
    renderer,
  );
}

interface ArcadePhysics3DProps extends MiniGameProps {
  mode: Arcade3DMode;
}

export function ArcadePhysics3D({mode, muted, onPlayStart, onScore}: ArcadePhysics3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [status, setStatus] = useState('');
  const [angle, setAngle] = useState(0); // golf aim deg (-45..45) or cannon yaw (-35..35) or hoop aim (-24..24)
  const [pitch, setPitch] = useState(32); // cannon elevation (12..60)
  const [power, setPower] = useState(65); // power %
  const [leftWeights, setLeftWeights] = useState<number[]>([2]);
  const [rightWeights, setRightWeights] = useState<number[]>([1]);
  const [autoFire, setAutoFire] = useState(true);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const onPlayStartRef = useRef(onPlayStart);
  onPlayStartRef.current = onPlayStart;
  const startedRef = useRef(false);
  const angleRef = useRef(angle);
  angleRef.current = angle;
  const pitchRef = useRef(pitch);
  pitchRef.current = pitch;
  const powerRef = useRef(power);
  powerRef.current = power;
  const leftWRef = useRef(leftWeights);
  leftWRef.current = leftWeights;
  const rightWRef = useRef(rightWeights);
  rightWRef.current = rightWeights;
  const autoFireRef = useRef(autoFire);
  autoFireRef.current = autoFire;

  const actionRef = useRef<((cmd?: string) => void) | null>(null);
  const resetRef = useRef<(() => void) | null>(null);
  const paddleDirRef = useRef(0);
  const steerYRef = useRef(0);

  const markStart = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const camMap: Record<Arcade3DMode, [number, number, number]> = {
      golf: [0, 4.4, 6.2],
      hoop: [0, 2.8, 7.0],
      domino: [0, 3.6, 5.8],
      cannon: [-3.4, 2.5, 5.8],
      seesaw: [0, 2.4, 5.8],
      bricks: [0, 5.2, 5.6],
      traffic: [0, 2.75, 5.4],
      ringfly: [0, 1.4, 5.2],
      blaster: [0, 4.4, 5.8],
      plinko: [0, 2.75, 7.8],
    };

    const bgHex =
      mode === 'bricks'
        ? 0x1b2232
        : mode === 'blaster'
          ? 0x0f1524
          : mode === 'traffic'
            ? 0xd8e6ef
            : mode === 'ringfly'
              ? 0xd6ebf7
              : mode === 'hoop'
                ? 0xf2ece1
                : 0xeee9df;

    const isActionNoOrbit =
      mode === 'bricks' || mode === 'traffic' || mode === 'ringfly' || mode === 'blaster';

    const studio = createStudioScene(container, {
      bgHex,
      fogNear: mode === 'traffic' || mode === 'ringfly' || mode === 'blaster' ? 18 : 14,
      fogFar: mode === 'traffic' || mode === 'ringfly' || mode === 'blaster' ? 48 : 32,
      cameraPos: camMap[mode],
      fov: mode === 'traffic' || mode === 'ringfly' ? 48 : 42,
      shadowSize: mode === 'plinko' ? 8 : 6.5,
    });
    const {scene, camera, renderer, isSoftwareGl, scheduleNext, cancelFrame} = studio;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableRotate = !isActionNoOrbit;
    controls.enableZoom = !isActionNoOrbit;
    controls.minDistance = 3.2;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(
      0,
      mode === 'hoop'
        ? 1.8
        : mode === 'plinko'
          ? 2.2
          : mode === 'traffic'
            ? 0.7
            : mode === 'ringfly'
              ? 0.35
              : mode === 'blaster'
                ? 0.2
                : 0.4,
      mode === 'traffic' || mode === 'ringfly' ? -3.5 : mode === 'blaster' ? -2.0 : 0,
    );
    controls.update();

    if (mode !== 'ringfly' && mode !== 'blaster' && mode !== 'traffic') {
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(10, 48),
        new THREE.MeshStandardMaterial({
          color: mode === 'bricks' ? 0x161b28 : 0xe3ddd0,
          roughness: 0.92,
        }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);
    }

    paddleDirRef.current = 0;
    steerYRef.current = 0;
    setScore(0);
    setLevel(1);
    let animUpdate = (_dt: number, _elapsed: number) => {};
    const clickTargets: THREE.Object3D[] = [];
    let onPointerClick = (_obj: THREE.Object3D, _point?: THREE.Vector3) => {};
    const cleanupFns: Array<() => void> = [];

    // ========================================================
    // 1. POCKET GOLF 3D (m-046)
    // ========================================================
    if (mode === 'golf') {
      setStatus('Chỉnh hướng và lực gạt để đưa bóng golf vào lỗ!');
      const turf = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.2, 6.4),
        new THREE.MeshStandardMaterial({map: makeTurfTex(renderer), roughness: 0.88}),
      );
      turf.position.y = 0.1;
      turf.receiveShadow = true;
      scene.add(turf);
      scene.add(createContactShadow(3.6, 0.24));

      const railMat = new THREE.MeshStandardMaterial({color: 0x7c5432, roughness: 0.62});
      [
        [0, 0.28, -3.26, 3.64, 0.28, 0.16],
        [0, 0.28, 3.26, 3.64, 0.28, 0.16],
        [-1.76, 0.28, 0, 0.16, 0.28, 6.4],
        [1.76, 0.28, 0, 0.16, 0.28, 6.4],
      ].forEach(([x, y, z, w, h, d]) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), railMat);
        m.position.set(x, y, z);
        m.castShadow = true;
        scene.add(m);
      });

      const bumper = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.26, 0.28),
        new THREE.MeshStandardMaterial({color: 0xd99b26, roughness: 0.45}),
      );
      bumper.position.set(0.3, 0.32, -0.35);
      bumper.castShadow = true;
      scene.add(bumper);

      const movingGate = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.26, 0.22),
        new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.38}),
      );
      movingGate.position.set(0, 0.32, -1.25);
      movingGate.castShadow = true;
      movingGate.visible = false;
      scene.add(movingGate);

      const sandBunker = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.62, 0.03, 24),
        new THREE.MeshStandardMaterial({color: 0xe7cc8f, roughness: 0.96}),
      );
      sandBunker.position.set(-0.85, 0.205, -0.75);
      sandBunker.visible = false;
      scene.add(sandBunker);

      const cupMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.04, 24),
        new THREE.MeshBasicMaterial({color: 0x161614}),
      );
      cupMesh.position.set(0, 0.205, -2.25);
      scene.add(cupMesh);

      const cupRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.025, 10, 28),
        new THREE.MeshStandardMaterial({color: 0xfaf8f3, roughness: 0.3}),
      );
      cupRim.rotation.x = Math.PI / 2;
      cupRim.position.set(0, 0.21, -2.25);
      scene.add(cupRim);

      const flagGroup = new THREE.Group();
      flagGroup.position.set(0, 0.2, -2.25);
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 1.5, 12),
        new THREE.MeshStandardMaterial({color: 0xe5e5e5, metalness: 0.7, roughness: 0.2}),
      );
      pole.position.y = 0.75;
      pole.castShadow = true;
      flagGroup.add(pole);
      const pennant = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.48, 3),
        new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.5}),
      );
      pennant.rotation.z = -Math.PI / 2;
      pennant.position.set(0.24, 1.32, 0);
      flagGroup.add(pennant);
      scene.add(flagGroup);

      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 24, 18),
        new THREE.MeshStandardMaterial({color: 0xfaf8f3, roughness: 0.32}),
      );
      ball.castShadow = true;
      scene.add(ball);

      // Aim indicator with trajectory dots
      const aimGroup = new THREE.Group();
      const aimShaft = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.02, 0.85),
        new THREE.MeshBasicMaterial({color: 0xffe082}),
      );
      aimShaft.position.z = -0.5;
      aimGroup.add(aimShaft);
      for (let d = 1; d <= 3; d++) {
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 8, 8),
          new THREE.MeshBasicMaterial({color: 0xffffff}),
        );
        dot.position.set(0, 0.02, -0.45 * d);
        aimGroup.add(dot);
      }
      scene.add(aimGroup);

      let bx = 0;
      let bz = 2.35;
      let vx = 0;
      let vz = 0;
      let moving = false;
      let holeNum = 1;
      let strokes = 0;
      let cupX = 0;
      const cupZ = -2.25;

      const setupHole = (n: number) => {
        bx = (n % 2 === 0 ? -0.55 : 0.45) * (n === 1 ? 0 : 1);
        bz = 2.35;
        vx = 0;
        vz = 0;
        moving = false;
        strokes = 0;
        cupX = n === 1 ? 0 : n % 2 === 0 ? 0.85 : -0.85;
        bumper.visible = n >= 2;
        bumper.position.x = n % 2 === 0 ? -0.25 : 0.35;
        movingGate.visible = n >= 3;
        sandBunker.visible = n >= 4;
        sandBunker.position.set(n % 2 === 0 ? 0.8 : -0.85, 0.205, -0.75);
        cupMesh.position.set(cupX, 0.205, cupZ);
        cupRim.position.set(cupX, 0.21, cupZ);
        flagGroup.position.set(cupX, 0.2, cupZ);
        ball.position.set(bx, 0.34, bz);
        setLevel(n);
      };
      setupHole(1);

      const putt = () => {
        if (moving) return;
        markStart();
        strokes += 1;
        const rad = (angleRef.current * Math.PI) / 180;
        const spd = 2.8 + (powerRef.current / 100) * 6.5;
        vx = Math.sin(rad) * spd;
        vz = -Math.cos(rad) * spd;
        moving = true;
        playWoodblock(mutedRef.current, 1.35);
      };

      actionRef.current = putt;
      resetRef.current = () => {
        setupHole(holeNum);
        playSound('click', mutedRef.current);
      };

      animUpdate = (dt, elapsed) => {
        pennant.rotation.y = Math.sin(elapsed * 4) * 0.18;
        aimGroup.visible = !moving;
        aimGroup.position.set(bx, 0.24, bz);
        aimGroup.rotation.y = -(angleRef.current * Math.PI) / 180;
        aimGroup.scale.z = 0.5 + (powerRef.current / 100) * 0.9;

        if (movingGate.visible) {
          movingGate.position.x = Math.sin(elapsed * (1.2 + Math.min(1.5, holeNum * 0.18))) * 0.95;
        }

        if (moving) {
          bx += vx * dt;
          bz += vz * dt;
          ball.rotation.x += (vz * dt) / 0.14;
          ball.rotation.z -= (vx * dt) / 0.14;
          const inSand =
            sandBunker.visible &&
            Math.hypot(bx - sandBunker.position.x, bz - sandBunker.position.z) < 0.62;
          const damp = Math.exp((inSand ? -4.8 : -1.55) * dt);
          vx *= damp;
          vz *= damp;

          if (bx < -1.52) { bx = -1.52; vx = Math.abs(vx) * 0.82; playWoodblock(mutedRef.current, 0.9); }
          if (bx > 1.52) { bx = 1.52; vx = -Math.abs(vx) * 0.82; playWoodblock(mutedRef.current, 0.9); }
          if (bz < -2.98) { bz = -2.98; vz = Math.abs(vz) * 0.82; playWoodblock(mutedRef.current, 0.9); }
          if (bz > 2.98) { bz = 2.98; vz = -Math.abs(vz) * 0.82; playWoodblock(mutedRef.current, 0.9); }

          for (const obs of [bumper, movingGate]) {
            if (!obs.visible) continue;
            const halfW = obs === bumper ? 0.7 : 0.58;
            const minX = obs.position.x - halfW;
            const maxX = obs.position.x + halfW;
            const minZ = obs.position.z - 0.25;
            const maxZ = obs.position.z + 0.25;
            if (bx > minX && bx < maxX && bz > minZ && bz < maxZ) {
              vz = -vz * 0.85;
              bz += vz > 0 ? 0.14 : -0.14;
              playWoodblock(mutedRef.current, 1.15);
            }
          }

          if (Math.hypot(bx - cupX, bz - cupZ) < 0.25 && Math.hypot(vx, vz) < 5.5) {
            moving = false;
            holeNum += 1;
            playSound('win', mutedRef.current);
            setScore((s) => {
              const next = s + 1;
              onScoreRef.current(next, 'higher');
              return next;
            });
            setStatus(`Lọt lỗ sau ${strokes} gậy! Sang Hố ${holeNum}${holeNum >= 3 ? ' (Có thanh chắn di động!)' : ''}...`);
            setupHole(holeNum);
            return;
          }

          if (Math.hypot(vx, vz) < 0.14) {
            vx = 0;
            vz = 0;
            moving = false;
            setStatus(inSand ? 'Bóng mắc bẫy cát! Gạt mạnh hơn chút nhé.' : `Hố ${holeNum} · Đã đánh ${strokes} gậy. Gạt tiếp!`);
          }
        }
        ball.position.set(bx, 0.34, bz);
      };
    }

    // ========================================================
    // 2. HOOP SHOT 3D (m-047)
    // ========================================================
    else if (mode === 'hoop') {
      setStatus('Chỉnh góc ném và lực rồi bấm Ném bóng!');
      const court = new THREE.Mesh(
        new THREE.BoxGeometry(5.8, 0.18, 6.2),
        new THREE.MeshStandardMaterial({color: 0xd19f66, roughness: 0.52}),
      );
      court.position.y = 0.09;
      court.receiveShadow = true;
      scene.add(court);
      scene.add(createContactShadow(3.2, 0.24));

      const hoopGroup = new THREE.Group();
      hoopGroup.position.set(0, 0.18, -2.1);
      scene.add(hoopGroup);

      const postMat = new THREE.MeshStandardMaterial({color: 0x2c3a4b, metalness: 0.72, roughness: 0.32});
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 18), postMat);
      pole.position.set(0, 1.55, -0.55);
      pole.castShadow = true;
      hoopGroup.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.55), postMat);
      arm.position.set(0, 2.75, -0.3);
      hoopGroup.add(arm);

      const board = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 1.4, 0.08),
        new THREE.MeshPhysicalMaterial({color: 0xfaf8f3, roughness: 0.14, clearcoat: 0.9, transparent: true, opacity: 0.85}),
      );
      board.position.set(0, 2.85, 0);
      board.castShadow = true;
      hoopGroup.add(board);

      const square = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.37, 4),
        new THREE.MeshBasicMaterial({color: 0xe04626, side: THREE.DoubleSide}),
      );
      square.rotation.z = Math.PI / 4;
      square.position.set(0, 2.66, 0.045);
      hoopGroup.add(square);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.04, 12, 36),
        new THREE.MeshStandardMaterial({color: 0xe04626, metalness: 0.5, roughness: 0.3}),
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 2.38, 0.48);
      rim.castShadow = true;
      hoopGroup.add(rim);

      const net = new THREE.Mesh(
        new THREE.CylinderGeometry(0.39, 0.25, 0.52, 16, 1, true),
        new THREE.MeshStandardMaterial({color: 0xfaf8f3, wireframe: true}),
      );
      net.position.set(0, 2.1, 0.48);
      hoopGroup.add(net);

      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 28, 22),
        new THREE.MeshStandardMaterial({map: makeBasketballTex(renderer), roughness: 0.58}),
      );
      ball.castShadow = true;
      scene.add(ball);

      let bPos = new THREE.Vector3(0, 0.95, 2.25);
      let bVel = new THREE.Vector3(0, 0, 0);
      let flying = false;
      let scoredThisShot = false;
      let hitBoard = false;
      let hoopX = 0;
      let curPts = 0;

      const aimDots: THREE.Mesh[] = [];
      const dotGeo = new THREE.SphereGeometry(0.055, 10, 8);
      const dotMat = new THREE.MeshBasicMaterial({color: 0xe04626, transparent: true, opacity: 0.7});
      for (let i = 0; i < 4; i++) {
        const dot = new THREE.Mesh(dotGeo, dotMat);
        scene.add(dot);
        aimDots.push(dot);
      }

      const resetBall = () => {
        bPos.set(0, 0.95, 2.25);
        bVel.set(0, 0, 0);
        flying = false;
        scoredThisShot = false;
        hitBoard = false;
        ball.position.copy(bPos);
      };
      resetBall();

      const shoot = () => {
        if (flying) return;
        markStart();
        const rad = (angleRef.current * Math.PI) / 180;
        const p = 0.72 + (powerRef.current / 100) * 0.52;
        bVel.set(Math.sin(rad) * 3.8, 6.2 * p, -4.65 * p);
        flying = true;
        scoredThisShot = false;
        hitBoard = false;
        playSound('click', mutedRef.current);
      };

      actionRef.current = shoot;
      resetRef.current = resetBall;

      animUpdate = (dt, elapsed) => {
        if (curPts >= 3) {
          hoopX = Math.sin(elapsed * (0.9 + Math.min(1.8, curPts * 0.1))) * (curPts >= 8 ? 1.35 : 1.05);
          hoopGroup.position.x = hoopX;
        }
        const previewRad = (angleRef.current * Math.PI) / 180;
        const previewP = 0.72 + (powerRef.current / 100) * 0.52;
        for (let i = 0; i < aimDots.length; i++) {
          const dot = aimDots[i];
          dot.visible = !flying;
          if (!flying) {
            const pt = (i + 1) * 0.11;
            dot.position.set(
              Math.sin(previewRad) * 3.8 * pt,
              0.95 + 6.2 * previewP * pt - 5.6 * pt * pt,
              2.25 - 4.65 * previewP * pt,
            );
          }
        }
        if (flying) {
          bVel.y -= 11.2 * dt;
          bPos.addScaledVector(bVel, dt);
          ball.rotation.x -= dt * 7;

          if (Math.abs(bPos.x - hoopX) < 1.1 && bPos.y > 2.15 && bPos.y < 3.6 && bPos.z < -1.86 && bPos.z > -2.25 && bVel.z < 0) {
            bVel.z = -bVel.z * 0.55;
            bPos.z = -1.85;
            hitBoard = true;
            playWoodblock(mutedRef.current, 0.85);
          }

          const rimZ = -2.1 + 0.48;
          if (!scoredThisShot && bVel.y < 0 && Math.abs(bPos.y - 2.52) < 0.28 && Math.hypot(bPos.x - hoopX, bPos.z - rimZ) < 0.36) {
            scoredThisShot = true;
            const bonus = hitBoard ? 1 : 2;
            curPts += bonus;
            const nextLvl = curPts >= 10 ? 3 : curPts >= 3 ? 2 : 1;
            setLevel(nextLvl);
            setScore(curPts);
            onScoreRef.current(curPts, 'higher');
            playSound('win', mutedRef.current);
            setStatus(
              hitBoard
                ? `Vào rổ! +1 điểm (Tổng: ${curPts})`
                : `SWISH! Không chạm bảng +2 điểm (Tổng: ${curPts})`,
            );
          }

          if (bPos.y <= 0.44 || bPos.z < -4.2 || bPos.y < -1) {
            if (!scoredThisShot) {
              setStatus('Chưa vào rổ! Chỉnh lại lực hoặc hướng ném nhé.');
              playSound('error', mutedRef.current);
            }
            resetBall();
          }
        }
        ball.position.copy(bPos);
      };
    }

    // ========================================================
    // 3. DOMINO DROP 3D (m-125)
    // ========================================================
    else if (mode === 'domino') {
      setStatus('Chạm quân đầu tiên hoặc bấm Đẩy đổ chuỗi domino!');
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.22, 3.6),
        new THREE.MeshStandardMaterial({color: 0xb58d60, roughness: 0.72}),
      );
      board.position.y = 0.11;
      board.receiveShadow = true;
      scene.add(board);
      scene.add(createContactShadow(3.6, 0.26));

      const dominoGroup = new THREE.Group();
      scene.add(dominoGroup);

      interface DominoPiece {
        pivot: THREE.Group;
        tilt: number;
        falling: boolean;
        settled: boolean;
      }
      const pieces: DominoPiece[] = [];
      let totalCount = 14;
      let chainActive = false;

      const buildLine = (n: number) => {
        for (const ch of [...dominoGroup.children]) {
          disposeObject3D(ch);
          dominoGroup.remove(ch);
        }
        pieces.length = 0;
        clickTargets.length = 0;
        chainActive = false;

        for (let i = 0; i < n; i++) {
          const t = i / Math.max(1, n - 1);
          const x = -2.6 + t * 5.2;
          const z = Math.sin(t * Math.PI * 1.6) * 0.75;
          const pivot = new THREE.Group();
          pivot.position.set(x, 0.22, z);
          const nextT = (i + 1) / Math.max(1, n - 1);
          const nx = -2.6 + nextT * 5.2;
          const nz = Math.sin(nextT * Math.PI * 1.6) * 0.75;
          pivot.rotation.y = Math.atan2(x - nx, z - nz);

          const tex = makeDominoTex(1 + (i % 6), 1 + ((i * 2) % 6), renderer);
          const sideMat = new THREE.MeshStandardMaterial({color: i === 0 ? 0xe04626 : 0xf4efe4, roughness: 0.35});
          const faceMat = new THREE.MeshStandardMaterial({map: tex, roughness: 0.32});
          const tile = new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 0.88, 0.14),
            [sideMat, sideMat, sideMat, sideMat, faceMat, faceMat],
          );
          tile.position.y = 0.44;
          tile.castShadow = true;
          tile.receiveShadow = true;
          tile.userData.dominoIdx = i;
          pivot.add(tile);
          dominoGroup.add(pivot);
          clickTargets.push(tile);
          pieces.push({pivot, tilt: 0, falling: false, settled: false});
        }
      };
      buildLine(totalCount);

      const trigger = () => {
        if (chainActive || pieces.length === 0) {
          buildLine(totalCount);
          return;
        }
        markStart();
        chainActive = true;
        pieces[0].falling = true;
        playStoneTap(mutedRef.current, 0.9);
      };

      actionRef.current = (cmd) => {
        if (cmd === 'add') {
          totalCount = Math.min(24, totalCount + 4);
          buildLine(totalCount);
          playSound('click', mutedRef.current);
          setStatus(`Đã bày thêm thành ${totalCount} quân domino!`);
        } else {
          trigger();
        }
      };
      resetRef.current = () => {
        buildLine(totalCount);
        playSound('click', mutedRef.current);
        setStatus(`Đã dựng lại ${totalCount} quân domino thẳng tắp.`);
      };
      onPointerClick = trigger;

      animUpdate = (dt) => {
        pieces.forEach((p, i) => {
          if (p.falling && !p.settled) {
            p.tilt += dt * 4.8;
            if (p.tilt >= 0.45 && i + 1 < pieces.length && !pieces[i + 1].falling) {
              pieces[i + 1].falling = true;
              playStoneTap(mutedRef.current, 0.85 + (i % 6) * 0.08);
              setScore((s) => {
                const next = Math.max(s, i + 2);
                onScoreRef.current(next, 'higher');
                return next;
              });
            }
            if (p.tilt >= 1.32) {
              p.tilt = 1.32;
              p.settled = true;
              if (i === pieces.length - 1) {
                setStatus(`Đổ trọn ${pieces.length} quân domino liên hoàn!`);
              }
            }
            p.pivot.rotation.x = -p.tilt;
          }
        });
      };
    }

    // ========================================================
    // 4. TINY CANNON 3D (m-128)
    // ========================================================
    else if (mode === 'cannon') {
      setStatus('Chỉnh góc xoay, góc nâng nòng và lực bắn trúng bia đỏ!');
      const field = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 0.2, 6.2),
        new THREE.MeshStandardMaterial({color: 0xd9d2c2, roughness: 0.9}),
      );
      field.position.y = 0.1;
      field.receiveShadow = true;
      scene.add(field);
      scene.add(createContactShadow(2.2, 0.25));

      const cannonGroup = new THREE.Group();
      cannonGroup.position.set(0, 0.2, 2.2);
      scene.add(cannonGroup);

      const oakMat = new THREE.MeshStandardMaterial({color: 0x6b472a, roughness: 0.65});
      const brassMat = new THREE.MeshStandardMaterial({color: 0xc9963b, metalness: 0.85, roughness: 0.22});

      const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.95), oakMat);
      carriage.position.y = 0.28;
      carriage.castShadow = true;
      cannonGroup.add(carriage);

      [-0.44, 0.44].forEach((x) => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 20), oakMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, 0.28, 0.08);
        wheel.castShadow = true;
        cannonGroup.add(wheel);
      });

      const barrelPivot = new THREE.Group();
      barrelPivot.position.set(0, 0.56, 0.05);
      cannonGroup.add(barrelPivot);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.35, 24), brassMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.z = -0.35;
      barrel.castShadow = true;
      barrelPivot.add(barrel);

      // Target board
      const targetGroup = new THREE.Group();
      const targetDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.68, 0.14, 32),
        new THREE.MeshStandardMaterial({map: makeTargetTex(renderer), roughness: 0.45}),
      );
      targetDisc.rotation.x = Math.PI / 2;
      targetDisc.position.y = 0.88;
      targetDisc.castShadow = true;
      targetGroup.add(targetDisc);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.9, 14), oakMat);
      post.position.y = 0.45;
      targetGroup.add(post);
      scene.add(targetGroup);

      const cBall = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 20, 16),
        new THREE.MeshStandardMaterial({color: 0x2a2d32, metalness: 0.78, roughness: 0.25}),
      );
      cBall.visible = false;
      cBall.castShadow = true;
      scene.add(cBall);

      // Stone shield wall for higher cannon levels
      const shieldWall = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.75, 0.24),
        new THREE.MeshStandardMaterial({color: 0x7a766d, roughness: 0.88}),
      );
      shieldWall.position.set(0, 0.58, -0.5);
      shieldWall.castShadow = true;
      shieldWall.visible = false;
      scene.add(shieldWall);

      let tx = 0;
      let baseTx = 0;
      let tz = -2.2;
      let cannonHits = 0;
      const placeTarget = () => {
        baseTx = (Math.random() - 0.5) * 3.2;
        tx = baseTx;
        tz = -1.7 - Math.random() * 1.4;
        targetGroup.position.set(tx, 0.2, tz);
        shieldWall.visible = cannonHits >= 2;
        shieldWall.position.set(baseTx * 0.5, 0.58, tz + 1.15);
      };
      placeTarget();

      const cannonAimDots: THREE.Mesh[] = [];
      const cDotGeo = new THREE.SphereGeometry(0.055, 10, 8);
      const cDotMat = new THREE.MeshBasicMaterial({color: 0xe04626, transparent: true, opacity: 0.65});
      for (let i = 0; i < 5; i++) {
        const dot = new THREE.Mesh(cDotGeo, cDotMat);
        scene.add(dot);
        cannonAimDots.push(dot);
      }

      let firing = false;
      let recoil = 0;
      const bPos = new THREE.Vector3();
      const bVel = new THREE.Vector3();

      const fire = () => {
        if (firing) return;
        markStart();
        const yaw = (angleRef.current * Math.PI) / 180;
        const elev = (pitchRef.current * Math.PI) / 180;
        const spd = 4.5 + (powerRef.current / 100) * 6.0;
        bPos.set(Math.sin(-yaw) * 0.6, 0.76 + Math.sin(elev) * 0.5, 2.2 - Math.cos(yaw) * 0.6);
        bVel.set(Math.sin(-yaw) * Math.cos(elev) * spd, Math.sin(elev) * spd, -Math.cos(yaw) * Math.cos(elev) * spd);
        firing = true;
        recoil = 0.24;
        cBall.visible = true;
        playWoodblock(mutedRef.current, 0.6);
      };

      actionRef.current = fire;
      resetRef.current = placeTarget;

      animUpdate = (dt, elapsed) => {
        const yaw = (angleRef.current * Math.PI) / 180;
        const elev = (pitchRef.current * Math.PI) / 180;
        const spd = 4.5 + (powerRef.current / 100) * 6.0;
        recoil = THREE.MathUtils.damp(recoil, 0, 14, dt);
        cannonGroup.rotation.y = yaw;
        barrelPivot.rotation.x = elev;
        barrel.position.z = -0.35 + recoil;

        if (cannonHits >= 4) {
          tx = THREE.MathUtils.clamp(baseTx + Math.sin(elapsed * 1.4) * 1.15, -2.2, 2.2);
          targetGroup.position.x = tx;
        }

        for (let i = 0; i < cannonAimDots.length; i++) {
          const dot = cannonAimDots[i];
          dot.visible = !firing;
          if (!firing) {
            const pt = (i + 1) * 0.1;
            dot.position.set(
              Math.sin(-yaw) * (0.6 + Math.cos(elev) * spd * pt),
              0.76 + Math.sin(elev) * (0.5 + spd * pt) - 4.9 * pt * pt,
              2.2 - Math.cos(yaw) * (0.6 + Math.cos(elev) * spd * pt),
            );
          }
        }

        if (firing) {
          bVel.y -= 9.8 * dt;
          bPos.addScaledVector(bVel, dt);
          cBall.position.copy(bPos);

          if (
            shieldWall.visible &&
            Math.abs(bPos.x - shieldWall.position.x) < 0.84 &&
            bPos.y < 1.05 &&
            Math.abs(bPos.z - shieldWall.position.z) < 0.24
          ) {
            firing = false;
            cBall.visible = false;
            playWoodblock(mutedRef.current, 0.7);
            setStatus('Đạn trúng tường chắn đá! Nâng góc nòng cao hơn để bắn cầu vồng!');
            return;
          }

          if (Math.hypot(bPos.x - tx, bPos.z - tz) < 0.72 && Math.abs(bPos.y - 1.08) < 0.72) {
            firing = false;
            cBall.visible = false;
            cannonHits += 1;
            const cLvl = 1 + Math.floor(cannonHits / 2);
            setLevel(cLvl);
            playSound('win', mutedRef.current);
            setScore((s) => {
              const next = s + 1;
              onScoreRef.current(next, 'higher');
              return next;
            });
            setStatus(
              cannonHits >= 4
                ? `Trúng bia di động (Cấp ${cLvl})! Bia mới tiếp tục di chuyển.`
                : cannonHits >= 2
                  ? `Trúng hồng tâm (Cấp ${cLvl})! Xuất hiện tường đá chắn phía trước.`
                  : 'Trúng hồng tâm 3D! Đổi vị trí bia mới.',
            );
            placeTarget();
            return;
          }
          if (bPos.y <= 0.35 || bPos.z < -5 || Math.abs(bPos.x) > 5) {
            firing = false;
            cBall.visible = false;
            playSound('error', mutedRef.current);
            setStatus('Đạn bay trượt bia! Điều chỉnh lại góc và lực bắn.');
          }
        }
      };
    }

    // ========================================================
    // 5. TINY SEESAW 3D (m-139)
    // ========================================================
    else if (mode === 'seesaw') {
      setStatus('Đặt thêm trọng lượng vào bên Trái hoặc Phải để cân bằng bập bênh!');
      const fulcrum = new THREE.Mesh(
        new THREE.ConeGeometry(0.68, 0.95, 3),
        new THREE.MeshStandardMaterial({color: 0xc9963b, metalness: 0.85, roughness: 0.25}),
      );
      fulcrum.rotation.y = Math.PI / 6;
      fulcrum.position.y = 0.48;
      fulcrum.castShadow = true;
      scene.add(fulcrum);
      scene.add(createContactShadow(2.4, 0.24));

      const beamPivot = new THREE.Group();
      beamPivot.position.y = 0.98;
      scene.add(beamPivot);

      const plank = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.16, 0.92),
        new THREE.MeshStandardMaterial({color: 0x8c5f3b, roughness: 0.62}),
      );
      plank.castShadow = true;
      plank.receiveShadow = true;
      beamPivot.add(plank);

      const weightGroup = new THREE.Group();
      beamPivot.add(weightGroup);

      const rebuildWeights = () => {
        for (const c of [...weightGroup.children]) {
          disposeObject3D(c);
          weightGroup.remove(c);
        }
        const addSide = (list: number[], sign: number) => {
          list.forEach((w, idx) => {
            const sz = 0.26 + w * 0.1;
            const m = new THREE.Mesh(
              new THREE.CylinderGeometry(sz, sz * 1.05, 0.28 + w * 0.12, 20),
              new THREE.MeshStandardMaterial({
                color: sign < 0 ? 0x2c6a9c : 0xe04626,
                metalness: 0.45,
                roughness: 0.32,
              }),
            );
            m.position.set(sign * (1.2 + (idx % 2) * 0.42), 0.24 + Math.floor(idx / 2) * 0.36, 0);
            m.castShadow = true;
            weightGroup.add(m);
          });
        };
        addSide(leftWRef.current, -1);
        addSide(rightWRef.current, 1);
      };
      rebuildWeights();

      let tilt = 0;
      let stableTime = 0;
      let levelCleared = false;

      actionRef.current = (cmd) => {
        markStart();
        if (cmd === 'rebuild') {
          rebuildWeights();
          stableTime = 0;
          levelCleared = false;
        }
      };
      resetRef.current = () => {
        tilt = 0;
        stableTime = 0;
        levelCleared = false;
        rebuildWeights();
      };

      animUpdate = (dt) => {
        const sumL = leftWRef.current.reduce((a, b) => a + b, 0);
        const sumR = rightWRef.current.reduce((a, b) => a + b, 0);
        const diff = sumR - sumL;
        const targetTilt = THREE.MathUtils.clamp(-diff * 0.085, -0.36, 0.36);
        tilt = THREE.MathUtils.damp(tilt, targetTilt, 6, dt);
        beamPivot.rotation.z = tilt;

        if (diff === 0 && sumL > 0) {
          stableTime += dt;
          if (!levelCleared && stableTime >= 1.2) {
            levelCleared = true;
            playSound('win', mutedRef.current);
            setScore((s) => {
              const next = s + 1;
              onScoreRef.current(next, 'higher');
              return next;
            });
            setStatus(`Cân bằng hoàn hảo (${sumL}kg vs ${sumR}kg)! Hãy thử thêm khối mới.`);
          }
        } else {
          stableTime = 0;
        }
      };
    }

    // ========================================================
    // 6. BRICK BREAK 3D (m-043)
    // ========================================================
    else if (mode === 'bricks') {
      setStatus('Di chuyển thanh trượt (trái/phải hoặc nút dưới) đập vỡ hết gạch 3D!');
      const table = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 0.18, 6.2),
        new THREE.MeshStandardMaterial({color: 0x222c3c, roughness: 0.72}),
      );
      table.position.y = 0.09;
      table.receiveShadow = true;
      scene.add(table);

      const railMat = new THREE.MeshStandardMaterial({color: 0x4b5c73, metalness: 0.65, roughness: 0.35});
      [[-2.68, 0.25, 0, 0.18, 0.36, 6.4], [2.68, 0.25, 0, 0.18, 0.36, 6.4], [0, 0.25, -3.18, 5.54, 0.36, 0.18]].forEach(
        ([x, y, z, w, h, d]) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), railMat);
          m.position.set(x, y, z);
          m.castShadow = true;
          scene.add(m);
        },
      );

      const paddle = new THREE.Group();
      const padCore = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.22, 0.26),
        new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.26, metalness: 0.3}),
      );
      padCore.castShadow = true;
      paddle.add(padCore);
      const padCapMat = new THREE.MeshStandardMaterial({color: 0x38bdf8, roughness: 0.2, metalness: 0.5});
      for (const sx of [-0.62, 0.62]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.28), padCapMat);
        cap.position.x = sx;
        cap.castShadow = true;
        paddle.add(cap);
      }
      paddle.position.set(0, 0.3, 2.55);
      scene.add(paddle);

      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 20, 16),
        new THREE.MeshStandardMaterial({color: 0xfaf8f3, metalness: 0.45, roughness: 0.18}),
      );
      sphere.castShadow = true;
      scene.add(sphere);

      // Pooled shatter particles when bricks break
      const shardGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
      const shards: Array<{mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; vx: number; vy: number; vz: number; life: number}> = [];
      for (let i = 0; i < 18; i++) {
        const mat = new THREE.MeshBasicMaterial({color: 0xffffff});
        const m = new THREE.Mesh(shardGeo, mat);
        m.visible = false;
        scene.add(m);
        shards.push({mesh: m, mat, vx: 0, vy: 0, vz: 0, life: 0});
      }
      const burstBrick = (x: number, z: number, color: number) => {
        let count = 0;
        for (const sh of shards) {
          if (sh.life <= 0) {
            sh.mat.color.setHex(color);
            sh.mesh.position.set(x, 0.35, z);
            sh.mesh.scale.setScalar(1);
            sh.mesh.visible = true;
            const a = (count / 6) * Math.PI * 2 + Math.random() * 0.4;
            sh.vx = Math.cos(a) * (1.8 + Math.random() * 1.4);
            sh.vy = 2.4 + Math.random() * 1.6;
            sh.vz = Math.sin(a) * (1.8 + Math.random() * 1.4);
            sh.life = 0.42;
            count++;
            if (count >= 6) break;
          }
        }
      };

      const bricksGroup = new THREE.Group();
      scene.add(bricksGroup);
      const bricks: Array<{mesh: THREE.Mesh; alive: boolean; x: number; z: number; hp: number; color: number; bonus: boolean}> = [];
      let brickLevel = 1;

      const buildBricks = (lvl: number) => {
        for (const ch of [...bricksGroup.children]) {
          disposeObject3D(ch);
          bricksGroup.remove(ch);
        }
        bricks.length = 0;
        const rows = lvl === 1 ? 3 : 4;
        const cols = lvl >= 3 ? 6 : 5;
        const spacingX = lvl >= 3 ? 0.8 : 0.95;
        const startX = -((cols - 1) * spacingX) / 2;
        const brickW = lvl >= 3 ? 0.72 : 0.84;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const isArmored = lvl >= 2 && r === 0 && (c + r) % 2 === 0;
            const isBonus = lvl >= 3 && r === rows - 1 && (c === 1 || c === cols - 2);
            const colHex = isArmored
              ? 0x94a3b8
              : isBonus
                ? 0xf5b314
                : BRICK_COLORS[(r + c) % BRICK_COLORS.length];
            const bx = startX + c * spacingX;
            const bz = -2.45 + r * 0.52;
            const m = new THREE.Mesh(
              new THREE.BoxGeometry(brickW, 0.24, 0.4),
              new THREE.MeshStandardMaterial({
                color: colHex,
                roughness: isArmored ? 0.2 : 0.28,
                metalness: isArmored ? 0.72 : isBonus ? 0.55 : 0.15,
              }),
            );
            m.position.set(bx, 0.3, bz);
            m.castShadow = true;
            bricksGroup.add(m);
            bricks.push({mesh: m, alive: true, x: bx, z: bz, hp: isArmored ? 2 : 1, color: colHex, bonus: isBonus});
          }
        }
      };
      buildBricks(1);

      let px = 0;
      let bx = 0;
      let bz = 1.9;
      let vx = 2.6;
      let vz = -3.1;

      const resetBoard = () => {
        brickLevel = 1;
        setLevel(1);
        setScore(0);
        buildBricks(1);
        px = 0;
        bx = 0;
        bz = 1.9;
        vx = 2.6;
        vz = -3.1;
      };

      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') paddleDirRef.current = -1;
        if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') paddleDirRef.current = 1;
      };
      const onKeyUp = (e: KeyboardEvent) => {
        if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].includes(e.key)) paddleDirRef.current = 0;
      };
      window.addEventListener('keydown', onKey);
      window.addEventListener('keyup', onKeyUp);

      actionRef.current = resetBoard;
      resetRef.current = resetBoard;

      let paddlePulse = 0;
      animUpdate = (dt) => {
        markStart();
        px = THREE.MathUtils.clamp(px + paddleDirRef.current * 4.7 * dt, -1.85, 1.85);
        paddle.position.x = px;
        paddlePulse = THREE.MathUtils.damp(paddlePulse, 0, 14, dt);
        paddle.scale.set(1 + paddlePulse * 0.08, 1 - paddlePulse * 0.15, 1 + paddlePulse * 0.15);

        for (const sh of shards) {
          if (sh.life > 0) {
            sh.life -= dt;
            sh.vy -= 10 * dt;
            sh.mesh.position.x += sh.vx * dt;
            sh.mesh.position.y = Math.max(0.18, sh.mesh.position.y + sh.vy * dt);
            sh.mesh.position.z += sh.vz * dt;
            sh.mesh.rotation.x += 6 * dt;
            sh.mesh.scale.setScalar(Math.max(0.01, sh.life / 0.42));
            if (sh.life <= 0) sh.mesh.visible = false;
          }
        }

        bx += vx * dt;
        bz += vz * dt;
        if (bx < -2.42) { bx = -2.42; vx = Math.abs(vx); playWoodblock(mutedRef.current, 1.2); }
        if (bx > 2.42) { bx = 2.42; vx = -Math.abs(vx); playWoodblock(mutedRef.current, 1.2); }
        if (bz < -2.92) { bz = -2.92; vz = Math.abs(vz); playWoodblock(mutedRef.current, 1.2); }

        if (vz > 0 && bz > 2.28 && bz < 2.65 && Math.abs(bx - px) < 0.8) {
          vz = -Math.min(5.6, Math.abs(vz) * 1.025);
          vx = THREE.MathUtils.clamp(vx + (bx - px) * 2.25, -4.8, 4.8);
          paddlePulse = 1;
          playSound('pop', mutedRef.current);
        }

        bricks.forEach((br) => {
          if (!br.alive) return;
          if (Math.abs(bx - br.x) < 0.54 && Math.abs(bz - br.z) < 0.35) {
            vz = -vz;
            br.hp -= 1;
            if (br.hp > 0) {
              (br.mesh.material as THREE.MeshStandardMaterial).color.setHex(0xf59e0b);
              playStoneTap(mutedRef.current, 1.3);
              return;
            }
            br.alive = false;
            br.mesh.visible = false;
            burstBrick(br.x, br.z, br.color);
            playSound('combo', mutedRef.current);
            const pts = br.bonus ? 25 : 10;
            setScore((s) => {
              const next = s + pts;
              onScoreRef.current(next, 'higher');
              return next;
            });
            if (bricks.every((b) => !b.alive)) {
              brickLevel += 1;
              setLevel(brickLevel);
              playSound('win', mutedRef.current);
              setStatus(`Hoàn thành Cấp ${brickLevel - 1}! Tiến vào Cấp ${brickLevel} nhiều gạch bọc thép hơn!`);
              bx = px;
              bz = 1.9;
              vz = -Math.min(4.6, 3.1 + (brickLevel - 1) * 0.35);
              buildBricks(brickLevel);
            }
          }
        });

        if (bz > 3.1) {
          playSound('error', mutedRef.current);
          bx = px;
          bz = 1.9;
          vx = (Math.random() < 0.5 ? 1 : -1) * 2.5;
          vz = -Math.min(4.4, 3.0 + (brickLevel - 1) * 0.3);
          setStatus('Rớt bóng! Di chuyển thanh trượt hứng bóng tiếp nhé.');
        }

        sphere.position.set(bx, 0.32, bz);
      };

      const onMove = (e: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        px = THREE.MathUtils.clamp(nx * 2.2, -1.85, 1.85);
      };
      renderer.domElement.addEventListener('pointerdown', onMove);
      renderer.domElement.addEventListener('pointermove', onMove);

      cleanupFns.push(() => {
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('keyup', onKeyUp);
        renderer.domElement.removeEventListener('pointerdown', onMove);
        renderer.domElement.removeEventListener('pointermove', onMove);
      });
    }

    // ========================================================
    // 7. TRAFFIC DASH 3D (m-052)
    // ========================================================
    else if (mode === 'traffic') {
      setStatus('Chuyển làn bằng phím mũi tên, A/D, vuốt hoặc bấm nút để né xe!');
      const LANE_X = [-1.5, 0, 1.5];

      // Meadow ground & highway road
      const meadow = new THREE.Mesh(
        new THREE.PlaneGeometry(50, 70),
        new THREE.MeshStandardMaterial({color: 0x7cb076, roughness: 0.92}),
      );
      meadow.rotation.x = -Math.PI / 2;
      meadow.position.set(0, -0.02, -16);
      meadow.receiveShadow = true;
      scene.add(meadow);

      const road = new THREE.Mesh(
        new THREE.BoxGeometry(5.1, 0.14, 62),
        new THREE.MeshStandardMaterial({color: 0x2b303a, roughness: 0.85, metalness: 0.05}),
      );
      road.position.set(0, -0.04, -18);
      road.receiveShadow = true;
      scene.add(road);

      const curbMat = new THREE.MeshStandardMaterial({color: 0xd9d4c9, roughness: 0.7});
      for (const sx of [-2.68, 2.68]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 62), curbMat);
        curb.position.set(sx, 0.04, -18);
        curb.receiveShadow = true;
        scene.add(curb);
      }

      // Scrolling dashed lane stripes
      const dashGeo = new THREE.PlaneGeometry(0.12, 1.5);
      dashGeo.rotateX(-Math.PI / 2);
      const dashMat = new THREE.MeshBasicMaterial({color: 0xf6f3ea});
      const dashes: THREE.Mesh[] = [];
      for (let i = 0; i < 12; i++) {
        for (const lx of [-0.75, 0.75]) {
          const d = new THREE.Mesh(dashGeo, dashMat);
          d.position.set(lx, 0.042, 4 - i * 4.2);
          scene.add(d);
          dashes.push(d);
        }
      }

      // Roadside trees scrolling
      const trunkGeo = new THREE.CylinderGeometry(0.1, 0.13, 0.9, 8);
      const trunkMat = new THREE.MeshStandardMaterial({color: 0x6b4428, roughness: 0.85});
      const foliageGeo = new THREE.ConeGeometry(0.65, 1.65, 9);
      const foliageMat = new THREE.MeshStandardMaterial({color: 0x2d6a54, roughness: 0.75});
      const trees: THREE.Group[] = [];
      for (let i = 0; i < 10; i++) {
        for (const sx of [-3.7, 3.7]) {
          const tg = new THREE.Group();
          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.y = 0.45;
          trunk.castShadow = true;
          tg.add(trunk);
          const crown = new THREE.Mesh(foliageGeo, foliageMat);
          crown.position.y = 1.45;
          crown.castShadow = true;
          tg.add(crown);
          tg.position.set(sx, 0, 2 - i * 5.2);
          scene.add(tg);
          trees.push(tg);
        }
      }

      const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14);
      wheelGeo.rotateZ(Math.PI / 2);
      const wheelMat = new THREE.MeshStandardMaterial({color: 0x16181c, roughness: 0.8});

      const buildCar = (bodyColor: number, isPlayer: boolean) => {
        const g = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({
          color: bodyColor,
          roughness: 0.24,
          metalness: 0.28,
        });
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.34, 2.05), bodyMat);
        chassis.position.y = 0.34;
        chassis.castShadow = true;
        g.add(chassis);

        const cabin = new THREE.Mesh(
          new THREE.BoxGeometry(0.84, 0.28, 1.05),
          new THREE.MeshStandardMaterial({color: 0x1d2c3f, roughness: 0.18, metalness: 0.35}),
        );
        cabin.position.set(0, 0.62, isPlayer ? 0.08 : -0.08);
        cabin.castShadow = true;
        g.add(cabin);

        for (const wx of [-0.52, 0.52]) {
          for (const wz of [-0.62, 0.62]) {
            const w = new THREE.Mesh(wheelGeo, wheelMat);
            w.position.set(wx, 0.22, wz);
            w.castShadow = true;
            g.add(w);
          }
        }

        if (isPlayer) {
          const tailMat = new THREE.MeshStandardMaterial({
            color: 0xff3b1f,
            emissive: new THREE.Color(0xe04626),
            emissiveIntensity: 0.65,
          });
          for (const tx of [-0.34, 0.34]) {
            const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.05), tailMat);
            tl.position.set(tx, 0.36, 1.03);
            g.add(tl);
          }
        } else {
          const headMat = new THREE.MeshStandardMaterial({
            color: 0xfff5cc,
            emissive: new THREE.Color(0xffe699),
            emissiveIntensity: 0.6,
          });
          for (const hx of [-0.34, 0.34]) {
            const hl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.05), headMat);
            hl.position.set(hx, 0.36, 1.03);
            g.add(hl);
          }
        }
        return g;
      };

      const playerCar = buildCar(0xe04626, true);
      playerCar.position.set(0, 0, 1.9);
      scene.add(playerCar);

      const enemyColors = [0x2c6a9c, 0xd99b26, 0x2d6a54, 0x7b61a8, 0xe8e2d5];
      const enemies: Array<{mesh: THREE.Group; lane: number; z: number; active: boolean; scored: boolean}> = [];
      for (let i = 0; i < 8; i++) {
        const m = buildCar(enemyColors[i % enemyColors.length], false);
        m.visible = false;
        scene.add(m);
        enemies.push({mesh: m, lane: 0, z: -40, active: false, scored: false});
      }

      let laneIdx = 1;
      let carX = 0;
      let speed = 11.5;
      let spawnTimer = 0.6;
      let localScore = 0;
      let crashPause = 0;

      const shiftLane = (delta: -1 | 1) => {
        markStart();
        const next = THREE.MathUtils.clamp(laneIdx + delta, 0, 2);
        if (next !== laneIdx) {
          laneIdx = next;
          playWoodblock(mutedRef.current, delta > 0 ? 1.25 : 1.0);
        }
      };

      const resetTraffic = () => {
        laneIdx = 1;
        carX = 0;
        speed = 11.5;
        spawnTimer = 0.5;
        localScore = 0;
        crashPause = 0;
        playerCar.visible = true;
        playerCar.position.set(0, 0, 1.9);
        playerCar.rotation.set(0, 0, 0);
        setScore(0);
        setLevel(1);
        setStatus('Chuyển làn bằng phím mũi tên, A/D, vuốt hoặc bấm nút để né xe!');
        for (const e of enemies) {
          e.active = false;
          e.mesh.visible = false;
        }
      };

      actionRef.current = (cmd) => {
        if (cmd === 'left') shiftLane(-1);
        else if (cmd === 'right') shiftLane(1);
        else resetTraffic();
      };
      resetRef.current = resetTraffic;

      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
          e.preventDefault();
          shiftLane(-1);
        } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
          e.preventDefault();
          shiftLane(1);
        }
      };
      window.addEventListener('keydown', onKey);

      let pDownX = 0;
      const onPD = (e: PointerEvent) => {
        pDownX = e.clientX;
      };
      const onPU = (e: PointerEvent) => {
        const dx = e.clientX - pDownX;
        if (Math.abs(dx) > 20) {
          shiftLane(dx > 0 ? 1 : -1);
          return;
        }
        const rect = renderer.domElement.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width;
        shiftLane(relX < 0.5 ? -1 : 1);
      };
      renderer.domElement.addEventListener('pointerdown', onPD);
      renderer.domElement.addEventListener('pointerup', onPU);

      cleanupFns.push(() => {
        window.removeEventListener('keydown', onKey);
        renderer.domElement.removeEventListener('pointerdown', onPD);
        renderer.domElement.removeEventListener('pointerup', onPU);
      });

      const spawnWave = () => {
        const openLane = Math.floor(Math.random() * 3);
        const count = Math.random() < 0.55 ? 2 : 1;
        const candidates = [0, 1, 2].filter((l) => l !== openLane);
        for (let k = 0; k < count; k++) {
          const slot = enemies.find((e) => !e.active);
          if (!slot) break;
          const l = candidates[k];
          slot.lane = l;
          slot.z = -44 - k * 0.4;
          slot.active = true;
          slot.scored = false;
          slot.mesh.position.set(LANE_X[l], 0, slot.z);
          slot.mesh.visible = true;
        }
      };

      animUpdate = (dt, elapsed) => {
        if (crashPause > 0) {
          crashPause -= dt;
          playerCar.visible = Math.floor(elapsed * 18) % 2 === 0;
          if (crashPause <= 0) {
            resetTraffic();
          }
          return;
        }

        const targetX = LANE_X[laneIdx];
        const prevX = carX;
        carX = THREE.MathUtils.damp(carX, targetX, 14, dt);
        playerCar.position.x = carX;
        playerCar.rotation.z = THREE.MathUtils.clamp((prevX - carX) * 2.4, -0.25, 0.25);

        // Scroll road dashes & roadside trees
        for (const d of dashes) {
          d.position.z += speed * dt;
          if (d.position.z > 6) d.position.z -= 50.4;
        }
        for (const tg of trees) {
          tg.position.z += speed * dt;
          if (tg.position.z > 6) tg.position.z -= 52;
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnWave();
          spawnTimer = Math.max(0.56, 1.32 - localScore * 0.015);
        }

        for (const e of enemies) {
          if (!e.active) continue;
          e.z += speed * dt;
          e.mesh.position.z = e.z;
          if (!e.scored && e.z > 3.1) {
            e.scored = true;
            localScore += 1;
            speed = Math.min(25, 11.5 + localScore * 0.24);
            setLevel(1 + Math.floor(localScore / 10));
            setScore(localScore);
            onScoreRef.current(localScore, 'higher');
            playSound('pop', mutedRef.current);
          }
          if (Math.abs(e.mesh.position.x - carX) < 0.78 && Math.abs(e.z - 1.9) < 1.68) {
            playSound('error', mutedRef.current);
            onScoreRef.current(localScore, 'higher');
            setStatus(`Va chạm rồi! Bạn né được ${localScore} lượt xe. Chơi lại ngay...`);
            crashPause = 1.0;
            break;
          }
          if (e.z > 8) {
            e.active = false;
            e.mesh.visible = false;
          }
        }
      };
    }

    // ========================================================
    // 8. RING FLYER 3D (m-055)
    // ========================================================
    else if (mode === 'ringfly') {
      setStatus('Di chuyển chuột / ngón tay hoặc phím WASD để lái máy bay xuyên qua vòng sáng!');

      // Composite 3D Prop Plane
      const plane = new THREE.Group();
      const fuselageMat = new THREE.MeshStandardMaterial({color: 0xfaf7ef, roughness: 0.28, metalness: 0.14});
      const wingRedMat = new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.3, metalness: 0.18});
      const canopyMat = new THREE.MeshStandardMaterial({color: 0x225a82, roughness: 0.15, metalness: 0.35});

      const bodyGeo = new THREE.CylinderGeometry(0.16, 0.24, 1.45, 14);
      bodyGeo.rotateX(Math.PI / 2);
      const body = new THREE.Mesh(bodyGeo, fuselageMat);
      body.castShadow = true;
      plane.add(body);

      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.48), wingRedMat);
      wing.position.set(0, -0.02, -0.1);
      wing.castShadow = true;
      plane.add(wing);

      const hTail = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.04, 0.26), wingRedMat);
      hTail.position.set(0, 0.02, 0.62);
      plane.add(hTail);

      const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.28), wingRedMat);
      vTail.position.set(0, 0.2, 0.6);
      plane.add(vTail);

      const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), canopyMat);
      canopy.scale.set(0.85, 0.72, 1.45);
      canopy.position.set(0, 0.16, -0.1);
      plane.add(canopy);

      const propGroup = new THREE.Group();
      propGroup.position.set(0, 0, -0.78);
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.07, 0.02),
        new THREE.MeshStandardMaterial({color: 0x24262b, roughness: 0.35}),
      );
      const spinner = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.18, 12),
        wingRedMat,
      );
      spinner.rotation.x = -Math.PI / 2;
      spinner.position.z = -0.06;
      propGroup.add(blade, spinner);
      plane.add(propGroup);
      plane.position.set(0, 0.4, 1.4);
      scene.add(plane);

      // Puffy 3D clouds
      const cloudMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.92});
      const puffGeo = new THREE.SphereGeometry(0.65, 12, 10);
      const clouds: THREE.Group[] = [];
      for (let i = 0; i < 12; i++) {
        const cg = new THREE.Group();
        for (let k = -1; k <= 1; k++) {
          const puff = new THREE.Mesh(puffGeo, cloudMat);
          puff.position.set(k * 0.52, k === 0 ? 0.18 : 0, (Math.random() - 0.5) * 0.25);
          puff.scale.setScalar(k === 0 ? 1.15 : 0.85);
          cg.add(puff);
        }
        cg.position.set(
          (Math.random() < 0.5 ? -1 : 1) * (3.2 + Math.random() * 4.5),
          -1.8 + Math.random() * 4.5,
          -4 - i * 3.8,
        );
        scene.add(cg);
        clouds.push(cg);
      }

      // Target golden rings pool
      const ringGeo = new THREE.TorusGeometry(0.95, 0.11, 14, 30);
      const innerHaloGeo = new THREE.CircleGeometry(0.84, 24);
      const innerHaloMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
      });
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xf5b314,
        emissive: new THREE.Color(0xd99b26),
        emissiveIntensity: 0.35,
        roughness: 0.22,
        metalness: 0.45,
      });
      const rings: Array<{group: THREE.Group; x: number; y: number; z: number; passed: boolean}> = [];
      for (let i = 0; i < 5; i++) {
        const rg = new THREE.Group();
        const torus = new THREE.Mesh(ringGeo, ringMat);
        const halo = new THREE.Mesh(innerHaloGeo, innerHaloMat);
        rg.add(torus, halo);
        const rx = (Math.random() - 0.5) * 4.4;
        const ry = -0.7 + Math.random() * 2.2;
        const rz = -12 - i * 8.5;
        rg.position.set(rx, ry, rz);
        scene.add(rg);
        rings.push({group: rg, x: rx, y: ry, z: rz, passed: false});
      }

      let px = 0;
      let py = 0.4;
      let targetPx = 0;
      let targetPy = 0.4;
      let flyScore = 0;
      let pointerControl = false;

      const resetFly = () => {
        px = 0;
        py = 0.4;
        targetPx = 0;
        targetPy = 0.4;
        pointerControl = false;
        flyScore = 0;
        setScore(0);
        setLevel(1);
        rings.forEach((r, idx) => {
          r.x = (Math.random() - 0.5) * 4.4;
          r.y = -0.7 + Math.random() * 2.2;
          r.z = -12 - idx * 8.5;
          r.passed = false;
          r.group.position.set(r.x, r.y, r.z);
          r.group.scale.setScalar(1);
        });
        setStatus('Bay xuyên qua các vòng sáng vàng để ghi điểm!');
      };

      resetRef.current = resetFly;

      const onKeyDown = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
        if (k === 'arrowleft' || k === 'a') { paddleDirRef.current = -1; pointerControl = false; }
        if (k === 'arrowright' || k === 'd') { paddleDirRef.current = 1; pointerControl = false; }
        if (k === 'arrowup' || k === 'w') { steerYRef.current = 1; pointerControl = false; }
        if (k === 'arrowdown' || k === 's') { steerYRef.current = -1; pointerControl = false; }
      };
      const onKeyUp = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        if (['arrowleft', 'arrowright', 'a', 'd'].includes(k)) paddleDirRef.current = 0;
        if (['arrowup', 'arrowdown', 'w', 's'].includes(k)) steerYRef.current = 0;
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      const onPointerMove = (e: PointerEvent) => {
        markStart();
        const rect = renderer.domElement.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        targetPx = THREE.MathUtils.clamp(nx * 3.1, -2.9, 2.9);
        targetPy = THREE.MathUtils.clamp(ny * 1.85 + 0.4, -1.35, 2.25);
        pointerControl = true;
      };
      renderer.domElement.addEventListener('pointerdown', onPointerMove);
      renderer.domElement.addEventListener('pointermove', onPointerMove);

      cleanupFns.push(() => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        renderer.domElement.removeEventListener('pointerdown', onPointerMove);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
      });

      animUpdate = (dt) => {
        markStart();
        propGroup.rotation.z += 28 * dt;

        if (!pointerControl) {
          targetPx = THREE.MathUtils.clamp(targetPx + paddleDirRef.current * 4.5 * dt, -2.9, 2.9);
          targetPy = THREE.MathUtils.clamp(targetPy + steerYRef.current * 3.6 * dt, -1.35, 2.25);
        }

        const oldX = px;
        const oldY = py;
        px = THREE.MathUtils.damp(px, targetPx, 9, dt);
        py = THREE.MathUtils.damp(py, targetPy, 9, dt);
        plane.position.set(px, py, 1.4);
        plane.rotation.z = THREE.MathUtils.clamp((oldX - px) * 5.2, -0.58, 0.58);
        plane.rotation.x = THREE.MathUtils.clamp((py - oldY) * 3.5, -0.35, 0.35);

        const flightSpeed = 10.5 + Math.min(8, flyScore * 0.25);

        for (const cg of clouds) {
          cg.position.z += flightSpeed * 0.72 * dt;
          if (cg.position.z > 6) {
            cg.position.z = -44;
            cg.position.x = (Math.random() < 0.5 ? -1 : 1) * (3.2 + Math.random() * 4.5);
          }
        }

        for (const r of rings) {
          r.z += flightSpeed * dt;
          r.group.position.z = r.z;
          r.group.rotation.z += 0.9 * dt;

          if (!r.passed && r.z > 1.0 && r.z < 2.0) {
            const dist = Math.hypot(px - r.x, py - r.y);
            if (dist < 1.18) {
              r.passed = true;
              r.group.scale.setScalar(1.35);
              flyScore += 1;
              setLevel(1 + Math.floor(flyScore / 5));
              setScore(flyScore);
              onScoreRef.current(flyScore, 'higher');
              playSound('combo', mutedRef.current);
              setStatus(`Tuyệt vời! Đã bay qua ${flyScore} vòng sáng.`);
            }
          }

          if (r.z > 5.5) {
            let minZ = 0;
            for (const other of rings) {
              if (other !== r && other.z < minZ) minZ = other.z;
            }
            r.z = Math.min(-34, minZ - 8.5);
            r.x = (Math.random() - 0.5) * 4.6;
            r.y = -0.75 + Math.random() * 2.3;
            r.passed = false;
            r.group.position.set(r.x, r.y, r.z);
            r.group.scale.setScalar(1);
          }
        }
      };
    }

    // ========================================================
    // 9. STAR BLASTER 3D (m-049)
    // ========================================================
    else if (mode === 'blaster') {
      setStatus('Lái phi thuyền né và bắn vỡ các thiên thạch đang lao tới!');

      // Instanced starfield
      const STAR_COUNT = 140;
      const starGeo = new THREE.SphereGeometry(0.055, 6, 6);
      const starMat = new THREE.MeshBasicMaterial({color: 0xdbeafe});
      const starsMesh = new THREE.InstancedMesh(starGeo, starMat, STAR_COUNT);
      scene.add(starsMesh);
      const starData = Array.from({length: STAR_COUNT}, () => ({
        x: (Math.random() - 0.5) * 26,
        y: -3 + Math.random() * 10,
        z: -42 + Math.random() * 50,
        s: 0.5 + Math.random() * 1.1,
      }));
      const starDummy = new THREE.Object3D();

      // Composite 3D Starfighter
      const ship = new THREE.Group();
      const hullMat = new THREE.MeshStandardMaterial({color: 0xdce4ee, roughness: 0.25, metalness: 0.45});
      const accentWingMat = new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.28, metalness: 0.25});
      const cyanGlowMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x0ea5e9),
        emissiveIntensity: 0.85,
        roughness: 0.15,
      });

      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 6), hullMat);
      nose.rotation.x = -Math.PI / 2;
      nose.castShadow = true;
      ship.add(nose);

      const deltaWing = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.62), accentWingMat);
      deltaWing.position.set(0, -0.02, 0.25);
      deltaWing.castShadow = true;
      ship.add(deltaWing);

      const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), cyanGlowMat);
      cockpit.scale.set(0.85, 0.7, 1.5);
      cockpit.position.set(0, 0.15, 0.05);
      ship.add(cockpit);

      for (const sx of [-0.45, 0.45]) {
        const thruster = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 10), cyanGlowMat);
        thruster.rotation.x = Math.PI / 2;
        thruster.position.set(sx, 0, 0.72);
        ship.add(thruster);
      }
      ship.position.set(0, 0.25, 2.3);
      scene.add(ship);

      // Pooled plasma bolts
      const boltGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.55, 8);
      boltGeo.rotateX(Math.PI / 2);
      const bolts: Array<{mesh: THREE.Mesh; x: number; z: number; active: boolean}> = [];
      for (let i = 0; i < 16; i++) {
        const m = new THREE.Mesh(boltGeo, cyanGlowMat);
        m.visible = false;
        scene.add(m);
        bolts.push({mesh: m, x: 0, z: 0, active: false});
      }

      // Pooled asteroids
      const rockGeo = new THREE.DodecahedronGeometry(0.48, 0);
      const rockMat = new THREE.MeshStandardMaterial({
        color: 0x8f7a68,
        roughness: 0.85,
        metalness: 0.1,
      });
      const asteroids: Array<{
        mesh: THREE.Mesh;
        x: number;
        z: number;
        rx: number;
        ry: number;
        scale: number;
        active: boolean;
      }> = [];
      for (let i = 0; i < 12; i++) {
        const m = new THREE.Mesh(rockGeo, rockMat);
        m.visible = false;
        m.castShadow = true;
        scene.add(m);
        asteroids.push({mesh: m, x: 0, z: -30, rx: 1, ry: 1, scale: 1, active: false});
      }

      let sx = 0;
      let targetSx = 0;
      let pointerControl = false;
      let fireCooldown = 0;
      let spawnRockTimer = 0.5;
      let blasterScore = 0;
      let shields = 3;

      const fireShot = () => {
        markStart();
        const b = bolts.find((item) => !item.active);
        if (!b) return;
        b.active = true;
        b.x = sx;
        b.z = 1.65;
        b.mesh.position.set(b.x, 0.25, b.z);
        b.mesh.visible = true;
        playWoodblock(mutedRef.current, 1.8);
      };

      const resetBlaster = () => {
        sx = 0;
        targetSx = 0;
        pointerControl = false;
        blasterScore = 0;
        shields = 3;
        setScore(0);
        for (const b of bolts) { b.active = false; b.mesh.visible = false; }
        for (const a of asteroids) { a.active = false; a.mesh.visible = false; }
        setStatus('Giáp còn 3/3 · Bắn hạ thiên thạch để ghi điểm!');
      };

      actionRef.current = (cmd) => {
        if (cmd === 'fire') fireShot();
        else resetBlaster();
      };
      resetRef.current = resetBlaster;

      const onKeyDown = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        if (['arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
        if (k === 'arrowleft' || k === 'a') { paddleDirRef.current = -1; pointerControl = false; }
        if (k === 'arrowright' || k === 'd') { paddleDirRef.current = 1; pointerControl = false; }
        if (k === ' ') fireShot();
      };
      const onKeyUp = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        if (['arrowleft', 'arrowright', 'a', 'd'].includes(k)) paddleDirRef.current = 0;
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      const onMove = (e: PointerEvent) => {
        markStart();
        const rect = renderer.domElement.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        targetSx = THREE.MathUtils.clamp(nx * 3.2, -3.1, 3.1);
        pointerControl = true;
      };
      renderer.domElement.addEventListener('pointerdown', onMove);
      renderer.domElement.addEventListener('pointermove', onMove);

      cleanupFns.push(() => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        renderer.domElement.removeEventListener('pointerdown', onMove);
        renderer.domElement.removeEventListener('pointermove', onMove);
      });

      animUpdate = (dt) => {
        markStart();

        // Update starfield
        for (let i = 0; i < STAR_COUNT; i++) {
          const st = starData[i];
          st.z += 16 * dt;
          if (st.z > 8) st.z = -42;
          starDummy.position.set(st.x, st.y, st.z);
          starDummy.scale.setScalar(st.s);
          starDummy.updateMatrix();
          starsMesh.setMatrixAt(i, starDummy.matrix);
        }
        starsMesh.instanceMatrix.needsUpdate = true;

        if (!pointerControl) {
          targetSx = THREE.MathUtils.clamp(targetSx + paddleDirRef.current * 5.8 * dt, -3.1, 3.1);
        }
        const prevSx = sx;
        sx = THREE.MathUtils.damp(sx, targetSx, 14, dt);
        ship.position.x = sx;
        ship.rotation.z = THREE.MathUtils.clamp((prevSx - sx) * 5.0, -0.5, 0.5);

        fireCooldown -= dt;
        if (autoFireRef.current && fireCooldown <= 0) {
          fireShot();
          fireCooldown = 0.24;
        }

        for (const b of bolts) {
          if (!b.active) continue;
          b.z -= 28 * dt;
          b.mesh.position.z = b.z;
          if (b.z < -34) {
            b.active = false;
            b.mesh.visible = false;
          }
        }

        spawnRockTimer -= dt;
        if (spawnRockTimer <= 0) {
          const a = asteroids.find((item) => !item.active);
          if (a) {
            a.active = true;
            a.x = (Math.random() - 0.5) * 5.6;
            a.z = -30;
            a.rx = (Math.random() - 0.5) * 3;
            a.ry = (Math.random() - 0.5) * 3;
            a.scale = 0.78 + Math.random() * 0.58;
            a.mesh.position.set(a.x, 0.25, a.z);
            a.mesh.scale.setScalar(a.scale);
            a.mesh.visible = true;
          }
          spawnRockTimer = Math.max(0.32, 0.85 - blasterScore * 0.002);
        }

        const rockSpeed = 9.5 + Math.min(9, blasterScore * 0.03);
        for (const a of asteroids) {
          if (!a.active) continue;
          a.z += rockSpeed * dt;
          a.mesh.position.z = a.z;
          a.mesh.rotation.x += a.rx * dt;
          a.mesh.rotation.y += a.ry * dt;

          // Check bolt hits
          for (const b of bolts) {
            if (!b.active) continue;
            if (Math.hypot(b.x - a.x, b.z - a.z) < 0.65 * a.scale) {
              b.active = false;
              b.mesh.visible = false;
              a.active = false;
              a.mesh.visible = false;
              blasterScore += 10;
              setLevel(1 + Math.floor(blasterScore / 80));
              setScore(blasterScore);
              onScoreRef.current(blasterScore, 'higher');
              playSound('pop', mutedRef.current);
              break;
            }
          }
          if (!a.active) continue;

          // Check collision with ship
          if (a.z > 1.7 && a.z < 2.9 && Math.abs(a.x - sx) < 0.82) {
            a.active = false;
            a.mesh.visible = false;
            shields -= 1;
            playSound('error', mutedRef.current);
            if (shields <= 0) {
              onScoreRef.current(blasterScore, 'higher');
              setStatus(`Vỡ giáp! Kỷ lục lượt này: ${blasterScore} điểm. Bắt đầu đợt mới!`);
              blasterScore = 0;
              shields = 3;
              setScore(0);
            } else {
              setStatus(`Trúng thiên thạch! Giáp còn ${shields}/3.`);
            }
          } else if (a.z > 5.5) {
            a.active = false;
            a.mesh.visible = false;
          }
        }
      };
    }

    // ========================================================
    // 10. LUCKY DROP / PLINKO 3D (m-240)
    // ========================================================
    else if (mode === 'plinko') {
      setStatus('Chạm thanh trên hoặc bấm "Thả bi 3D" để xem bi nảy vào ô điểm nào!');

      const plinkoGroup = new THREE.Group();
      plinkoGroup.rotation.x = -0.14;
      scene.add(plinkoGroup);

      const boardW = 5.4;
      const boardH = 6.2;
      const woodMat = new THREE.MeshStandardMaterial({color: 0x6b4328, roughness: 0.45, metalness: 0.08});
      const backMat = new THREE.MeshStandardMaterial({color: 0x223047, roughness: 0.72, metalness: 0.1});
      const brassMat = new THREE.MeshStandardMaterial({color: 0xd99b26, roughness: 0.24, metalness: 0.65});

      const back = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, 0.22), backMat);
      back.position.set(0, boardH / 2, 0);
      back.castShadow = true;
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
      bottomBar.castShadow = true;
      plinkoGroup.add(bottomBar);

      // Clickable drop bar at top
      const dropRail = new THREE.Mesh(
        new THREE.BoxGeometry(boardW - 0.4, 0.75, 0.42),
        new THREE.MeshStandardMaterial({color: 0x3b597d, roughness: 0.4}),
      );
      dropRail.position.set(0, boardH - 0.35, 0.12);
      plinkoGroup.add(dropRail);
      clickTargets.push(dropRail);

      // Staggered brass pegs
      const pegGeo = new THREE.CylinderGeometry(0.082, 0.082, 0.34, 14);
      pegGeo.rotateX(Math.PI / 2);
      const pegs: Array<{x: number; y: number}> = [];
      const PEG_ROWS = 7;
      for (let r = 0; r < PEG_ROWS; r++) {
        const cols = r % 2 === 0 ? 7 : 6;
        const y = boardH - 1.15 - r * 0.66;
        for (let c = 0; c < cols; c++) {
          const x = (c - (cols - 1) / 2) * 0.7;
          const peg = new THREE.Mesh(pegGeo, brassMat);
          peg.position.set(x, y, 0.22);
          peg.castShadow = true;
          plinkoGroup.add(peg);
          pegs.push({x, y});
        }
      }

      // 7 score slots at bottom
      const SLOT_SCORES = [10, 25, 50, 200, 50, 25, 10];
      const SLOT_COLORS = ['#4f8cb5', '#2d6a54', '#d99b26', '#e04626', '#d99b26', '#2d6a54', '#4f8cb5'];
      const slotWidth = boardW / SLOT_SCORES.length;
      const slotPlates: THREE.Mesh[] = [];

      for (let i = 0; i <= SLOT_SCORES.length; i++) {
        const dx = -boardW / 2 + i * slotWidth;
        if (i > 0 && i < SLOT_SCORES.length) {
          const div = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.42), woodMat);
          div.position.set(dx, 0.48, 0.18);
          plinkoGroup.add(div);
        }
      }

      SLOT_SCORES.forEach((pts, idx) => {
        const cx = -boardW / 2 + (idx + 0.5) * slotWidth;
        const tex = makeCanvasTex(
          128,
          96,
          (ctx, w, h) => {
            ctx.fillStyle = SLOT_COLORS[idx];
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 42px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(pts), w / 2, h / 2);
          },
          renderer,
        );
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(slotWidth - 0.1, 0.52, 0.16),
          new THREE.MeshStandardMaterial({map: tex, roughness: 0.35}),
        );
        plate.position.set(cx, 0.42, 0.14);
        plinkoGroup.add(plate);
        slotPlates.push(plate);
      });

      scene.add(createContactShadow(3.6, 0.28));

      // Pooled marbles
      const ballGeo = new THREE.SphereGeometry(0.155, 20, 16);
      const ballMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        roughness: 0.14,
        metalness: 0.72,
      });
      const balls: Array<{
        mesh: THREE.Mesh;
        x: number;
        y: number;
        vx: number;
        vy: number;
        active: boolean;
        fadeTimer: number;
      }> = [];
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(ballGeo, ballMat);
        m.visible = false;
        m.castShadow = true;
        plinkoGroup.add(m);
        balls.push({mesh: m, x: 0, y: 0, vx: 0, vy: 0, active: false, fadeTimer: 0});
      }

      let plinkoScore = 0;
      const slotFlash = new Array(SLOT_SCORES.length).fill(0);

      const spawnBall = (xHint?: number) => {
        markStart();
        const b = balls.find((item) => !item.active);
        if (!b) return;
        const clampedX = THREE.MathUtils.clamp(
          xHint ?? (Math.random() - 0.5) * 1.4,
          -boardW / 2 + 0.32,
          boardW / 2 - 0.32,
        );
        b.active = true;
        b.fadeTimer = 0;
        b.x = clampedX + (Math.random() - 0.5) * 0.08;
        b.y = boardH - 0.4;
        b.vx = (Math.random() - 0.5) * 0.4;
        b.vy = -0.3;
        b.mesh.position.set(b.x, b.y, 0.26);
        b.mesh.scale.setScalar(1);
        b.mesh.visible = true;
        playSound('click', mutedRef.current);
      };

      onPointerClick = (_obj, hitPoint) => {
        if (hitPoint) {
          spawnBall(hitPoint.x);
        } else {
          spawnBall();
        }
      };

      actionRef.current = () => spawnBall();
      resetRef.current = () => {
        plinkoScore = 0;
        setScore(0);
        for (const b of balls) {
          b.active = false;
          b.mesh.visible = false;
        }
        setStatus('Chạm thanh trên hoặc bấm "Thả bi 3D" để thả bi may mắn!');
      };

      animUpdate = (dt) => {
        const subSteps = 2;
        const sdt = dt / subSteps;

        for (let i = 0; i < SLOT_SCORES.length; i++) {
          if (slotFlash[i] > 0) {
            slotFlash[i] = Math.max(0, slotFlash[i] - dt * 2.5);
            slotPlates[i].position.z = 0.14 + slotFlash[i] * 0.12;
          }
        }

        for (const b of balls) {
          if (!b.active) continue;
          if (b.fadeTimer > 0) {
            b.fadeTimer -= dt;
            b.mesh.scale.setScalar(Math.max(0.01, b.fadeTimer / 0.45));
            if (b.fadeTimer <= 0) {
              b.active = false;
              b.mesh.visible = false;
            }
            continue;
          }

          for (let s = 0; s < subSteps; s++) {
            b.vy -= 12.5 * sdt;
            b.x += b.vx * sdt;
            b.y += b.vy * sdt;

            // Side wall bounce
            const maxX = boardW / 2 - 0.18;
            if (b.x < -maxX) {
              b.x = -maxX;
              b.vx = Math.abs(b.vx) * 0.65;
            } else if (b.x > maxX) {
              b.x = maxX;
              b.vx = -Math.abs(b.vx) * 0.65;
            }

            // Peg collisions
            const minD = 0.155 + 0.082;
            for (const p of pegs) {
              const dx = b.x - p.x;
              const dy = b.y - p.y;
              const dSq = dx * dx + dy * dy;
              if (dSq < minD * minD && dSq > 0.00001) {
                const d = Math.sqrt(dSq);
                const nx = dx / d;
                const ny = dy / d;
                b.x = p.x + nx * minD;
                b.y = p.y + ny * minD;
                const dot = b.vx * nx + b.vy * ny;
                if (dot < 0) {
                  b.vx = (b.vx - 1.55 * dot * nx) * 0.84 + (Math.random() - 0.5) * 0.18;
                  b.vy = (b.vy - 1.55 * dot * ny) * 0.84;
                  playStoneTap(mutedRef.current, 0.95 + Math.random() * 0.35);
                }
              }
            }
          }

          b.mesh.position.set(b.x, b.y, 0.26);

          if (b.y <= 0.52) {
            const rawSlot = Math.floor((b.x + boardW / 2) / slotWidth);
            const slot = THREE.MathUtils.clamp(rawSlot, 0, SLOT_SCORES.length - 1);
            const pts = SLOT_SCORES[slot];
            plinkoScore += pts;
            setScore(plinkoScore);
            onScoreRef.current(plinkoScore, 'higher');
            slotFlash[slot] = 1;
            b.fadeTimer = 0.45;
            if (pts >= 200) {
              playSound('win', mutedRef.current);
              setStatus(`TRÚNG LỚN +${pts} điểm!`);
            } else {
              playSound('combo', mutedRef.current);
              setStatus(`Bi rơi vào ô +${pts} điểm!`);
            }
          }
        }
      };
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickTargets, false);
      if (hits.length > 0) onPointerClick(hits[0].object, hits[0].point);
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) studio.resize(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(container);

    let lastNow = performance.now();
    let elapsed = 0;
    let frameId = 0;
    let disposed = false;
    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      elapsed += dt;
      controls.update();
      animUpdate(dt, elapsed);
      renderer.render(scene, camera);
      frameId = scheduleNext(tick);
    };
    frameId = scheduleNext(tick);

    return () => {
      disposed = true;
      cancelFrame(frameId);
      ro.disconnect();
      cleanupFns.forEach((fn) => fn());
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      studio.dispose();
    };
  }, [mode]);

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-ink-muted">
        <span>
          {mode === 'bricks'
            ? 'Chế độ 3D vật lý · Di chuyển hoặc chạm kéo để đỡ bóng'
            : mode === 'traffic'
              ? 'Chế độ 3D · Mũi tên / A-D / vuốt để chuyển làn'
              : mode === 'ringfly'
                ? 'Chế độ 3D · Di chuột hoặc phím WASD để lái qua vòng'
                : mode === 'blaster'
                  ? 'Chế độ 3D · Di chuột / phím A-D để né & bắn thiên thạch'
                  : 'Chế độ 3D vật lý · Kéo chuột xoay góc nhìn'}
        </span>
        <span>
          Cấp <strong className="text-ink tabular-nums mr-3">{level}</strong>
          Điểm: <strong className="text-ink tabular-nums">{score}</strong>
        </span>
      </div>

      <div
        ref={mountRef}
        className={`w-full aspect-[16/10] min-h-[280px] sm:min-h-[340px] rounded-xl overflow-hidden border border-hairline bg-surface-muted select-none ${
          mode === 'bricks' || mode === 'traffic' || mode === 'ringfly' || mode === 'blaster'
            ? 'touch-none cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      <p className="text-sm text-ink text-center font-medium min-h-[1.4rem]">{status}</p>

      {(mode === 'golf' || mode === 'hoop' || mode === 'cannon') && (
        <div className="w-full max-w-md mx-auto grid grid-cols-2 gap-3 text-xs font-medium text-ink">
          <label className="flex flex-col gap-1">
            <span>Hướng ({angle}°)</span>
            <input
              type="range"
              min={mode === 'hoop' ? -24 : -40}
              max={mode === 'hoop' ? 24 : 40}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="accent-[#e04626]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Lực ({power}%)</span>
            <input
              type="range"
              min={25}
              max={100}
              value={power}
              onChange={(e) => setPower(Number(e.target.value))}
              className="accent-[#e04626]"
            />
          </label>
          {mode === 'cannon' && (
            <label className="col-span-2 flex flex-col gap-1">
              <span>Góc nâng nòng ({pitch}°)</span>
              <input
                type="range"
                min={12}
                max={60}
                value={pitch}
                onChange={(e) => setPitch(Number(e.target.value))}
                className="accent-[#2d6a54]"
              />
            </label>
          )}
        </div>
      )}

      {mode === 'seesaw' && (
        <div className="w-full max-w-md mx-auto grid grid-cols-2 gap-3 text-xs">
          <div className="flex flex-col items-center gap-1.5 p-2 rounded-lg border border-hairline bg-surface">
            <span className="font-semibold text-[#2c6a9c]">
              Bên Trái ({leftWeights.reduce((a, b) => a + b, 0)} kg)
            </span>
            <div className="flex gap-1">
              {[1, 2, 3].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => {
                    const next = [...leftWeights, w].slice(-5);
                    leftWRef.current = next;
                    setLeftWeights(next);
                    actionRef.current?.('rebuild');
                  }}
                  className="px-2 py-1 rounded border border-hairline bg-surface-muted hover:bg-hairline font-mono cursor-pointer"
                >
                  +{w}kg
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const next = leftWeights.slice(0, -1);
                  leftWRef.current = next;
                  setLeftWeights(next);
                  actionRef.current?.('rebuild');
                }}
                className="px-2 py-1 rounded border border-hairline text-ink-muted cursor-pointer"
              >
                Bớt
              </button>
            </div>
          </div>
          <div className="flex flex-col items-center gap-1.5 p-2 rounded-lg border border-hairline bg-surface">
            <span className="font-semibold text-[#e04626]">
              Bên Phải ({rightWeights.reduce((a, b) => a + b, 0)} kg)
            </span>
            <div className="flex gap-1">
              {[1, 2, 3].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => {
                    const next = [...rightWeights, w].slice(-5);
                    rightWRef.current = next;
                    setRightWeights(next);
                    actionRef.current?.('rebuild');
                  }}
                  className="px-2 py-1 rounded border border-hairline bg-surface-muted hover:bg-hairline font-mono cursor-pointer"
                >
                  +{w}kg
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const next = rightWeights.slice(0, -1);
                  rightWRef.current = next;
                  setRightWeights(next);
                  actionRef.current?.('rebuild');
                }}
                className="px-2 py-1 rounded border border-hairline text-ink-muted cursor-pointer"
              >
                Bớt
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2">
        {mode === 'bricks' && (
          <>
            <button
              type="button"
              onPointerDown={() => { paddleDirRef.current = -1; }}
              onPointerUp={() => { paddleDirRef.current = 0; }}
              onPointerLeave={() => { paddleDirRef.current = 0; }}
              className="px-5 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-semibold text-ink cursor-pointer"
            >
              ← Sang trái
            </button>
            <button
              type="button"
              onPointerDown={() => { paddleDirRef.current = 1; }}
              onPointerUp={() => { paddleDirRef.current = 0; }}
              onPointerLeave={() => { paddleDirRef.current = 0; }}
              className="px-5 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-semibold text-ink cursor-pointer"
            >
              Sang phải →
            </button>
          </>
        )}

        {mode === 'traffic' && (
          <>
            <button
              type="button"
              onClick={() => actionRef.current?.('left')}
              className="px-5 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-semibold text-ink cursor-pointer"
            >
              ← Làn trái
            </button>
            <button
              type="button"
              onClick={() => actionRef.current?.('right')}
              className="px-5 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-semibold text-ink cursor-pointer"
            >
              Làn phải →
            </button>
          </>
        )}

        {mode === 'ringfly' && (
          <>
            <button
              type="button"
              onPointerDown={() => { paddleDirRef.current = -1; }}
              onPointerUp={() => { paddleDirRef.current = 0; }}
              onPointerLeave={() => { paddleDirRef.current = 0; }}
              className="px-3.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-semibold text-ink cursor-pointer"
            >
              ← Trái
            </button>
            <button
              type="button"
              onPointerDown={() => { steerYRef.current = 1; }}
              onPointerUp={() => { steerYRef.current = 0; }}
              onPointerLeave={() => { steerYRef.current = 0; }}
              className="px-3.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-semibold text-ink cursor-pointer"
            >
              ↑ Lên
            </button>
            <button
              type="button"
              onPointerDown={() => { steerYRef.current = -1; }}
              onPointerUp={() => { steerYRef.current = 0; }}
              onPointerLeave={() => { steerYRef.current = 0; }}
              className="px-3.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-semibold text-ink cursor-pointer"
            >
              ↓ Xuống
            </button>
            <button
              type="button"
              onPointerDown={() => { paddleDirRef.current = 1; }}
              onPointerUp={() => { paddleDirRef.current = 0; }}
              onPointerLeave={() => { paddleDirRef.current = 0; }}
              className="px-3.5 py-2 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-semibold text-ink cursor-pointer"
            >
              Phải →
            </button>
          </>
        )}

        {mode === 'blaster' && (
          <>
            <button
              type="button"
              onPointerDown={() => { paddleDirRef.current = -1; }}
              onPointerUp={() => { paddleDirRef.current = 0; }}
              onPointerLeave={() => { paddleDirRef.current = 0; }}
              className="px-4 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-semibold text-ink cursor-pointer"
            >
              ← Trái
            </button>
            <button
              type="button"
              onClick={() => actionRef.current?.('fire')}
              className="px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
            >
              Bắn laser
            </button>
            <button
              type="button"
              onPointerDown={() => { paddleDirRef.current = 1; }}
              onPointerUp={() => { paddleDirRef.current = 0; }}
              onPointerLeave={() => { paddleDirRef.current = 0; }}
              className="px-4 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-semibold text-ink cursor-pointer"
            >
              Phải →
            </button>
            <button
              type="button"
              onClick={() => setAutoFire((v) => !v)}
              className={`px-3.5 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                autoFire
                  ? 'bg-[#2d6a54] text-white border-[#225241]'
                  : 'bg-surface border-hairline text-ink'
              }`}
            >
              {autoFire ? 'Tự bắn: Bật' : 'Tự bắn: Tắt'}
            </button>
          </>
        )}

        {(mode === 'golf' || mode === 'hoop' || mode === 'domino' || mode === 'cannon' || mode === 'plinko') && (
          <button
            type="button"
            onClick={() => actionRef.current?.()}
            className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
          >
            {mode === 'golf'
              ? 'Gạt bóng'
              : mode === 'hoop'
                ? 'Ném bóng'
                : mode === 'domino'
                  ? 'Đẩy đổ chuỗi'
                  : mode === 'plinko'
                    ? 'Thả bi 3D'
                    : 'Bắn đại bác'}
          </button>
        )}

        {mode === 'domino' && (
          <button
            type="button"
            onClick={() => actionRef.current?.('add')}
            className="px-4 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-medium text-ink cursor-pointer"
          >
            +4 quân domino
          </button>
        )}

        <button
          type="button"
          onClick={() => resetRef.current?.()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-hairline bg-surface hover:bg-surface-muted text-sm font-medium text-ink cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Đặt lại
        </button>
      </div>
    </div>
  );
}
