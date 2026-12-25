import {useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {Toy3DConfig} from '../data/mini300';
import {
  playBoxTear,
  playReveal,
  playSingingBowl,
  playSoapSlice,
  playSquish,
  playStoneTap,
  playWindChime,
  playWoodblock,
} from '../lib/asmrAudio';
import {playSound} from '../lib/sound';
import {createContactShadow, createStudioScene} from '../lib/threeSetup';
import type {MiniGameProps} from '../types';

const _dummy = new THREE.Object3D();

const PALETTE_HEX = [0xe04626, 0x2d6a54, 0xd99b26, 0x2c3a4b, 0x7b61a8, 0x4f8cb5, 0xf28b73, 0x8cb5a4];
const COLOR_NAMES = ['Đỏ san hô', 'Xanh rêu', 'Vàng hổ phách', 'Xanh đá', 'Tím lavender', 'Xanh trời', 'Hồng đào', 'Xanh ngọc'];
const FATE_LABELS = ['Làm luôn', 'Đợi chút', 'Ăn ngon', 'Ngủ sớm', 'Đi dạo', 'Thử lại', 'Uống nước', 'Tới bến'];
const DICE_SYMBOLS = ['★', '◆', '●', '▲', '♥', '☀'];
const CUBE_SYMBOLS = ['✦', '☾', '⚡', '✿', '◆', '♫'];
const DIRECTIONS = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];
const PRIZE_LABELS = [
  'Vương miện vàng',
  'Ngôi sao pha lê',
  'Viên ngọc lục bảo',
  'Trái tim san hô',
  'Mặt trăng bạc',
  'Khối kim cương',
];

function makeCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function makeDiceFaceTexture(
  value: number,
  symbolMode: boolean,
  bg: string,
  fg: string,
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(26,25,23,0.12)';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, s - 20, s - 20);
      ctx.fillStyle = fg;
      if (symbolMode) {
        ctx.font = 'bold 124px "Bricolage Grotesque", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(DICE_SYMBOLS[value - 1] ?? '★', s / 2, s / 2 + 6);
        return;
      }
      const pip = (x: number, y: number) => {
        ctx.beginPath();
        ctx.arc(x * s, y * s, s * 0.088, 0, Math.PI * 2);
        ctx.fill();
      };
      const layouts: Record<number, Array<[number, number]>> = {
        1: [[0.5, 0.5]],
        2: [[0.28, 0.28], [0.72, 0.72]],
        3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
        4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
        5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
        6: [[0.28, 0.23], [0.72, 0.23], [0.28, 0.5], [0.72, 0.5], [0.28, 0.77], [0.72, 0.77]],
      };
      if (value === 1) ctx.fillStyle = '#e04626';
      for (const [px, py] of layouts[value] || layouts[1]) pip(px, py);
    },
    renderer,
  );
}

function makeCoinTexture(isHeads: boolean, renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    (ctx, s) => {
      const grad = ctx.createRadialGradient(s * 0.38, s * 0.32, 10, s / 2, s / 2, s * 0.52);
      grad.addColorStop(0, '#fae29a');
      grad.addColorStop(0.65, '#d99b26');
      grad.addColorStop(1, '#9c6c16');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#6f4b0c';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#4e3508';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 54px "Bricolage Grotesque", sans-serif';
      ctx.fillText(isHeads ? 'NGỬA' : 'SẤP', s / 2, s / 2 - 6);
      ctx.font = 'bold 26px "JetBrains Mono", monospace';
      ctx.fillText(isHeads ? '★ 01 ★' : '◆ 02 ◆', s / 2, s / 2 + 46);
    },
    renderer,
  );
}

function makeWheelTexture(
  labels: string[],
  colors: string[],
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    512,
    (ctx, s) => {
      const cx = s / 2;
      const cy = s / 2;
      const r = s * 0.48;
      const step = (Math.PI * 2) / labels.length;
      ctx.clearRect(0, 0, s, s);
      labels.forEach((label, i) => {
        const a0 = -Math.PI / 2 + i * step;
        const a1 = a0 + step;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, a0, a1);
        ctx.closePath();
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        ctx.strokeStyle = '#1a1917';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a0 + step / 2);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        const dark = colors[i % colors.length] === '#2c3a4b' || colors[i % colors.length] === '#e04626' || colors[i % colors.length] === '#2d6a54' || colors[i % colors.length] === '#7b61a8';
        ctx.fillStyle = dark ? '#faf8f3' : '#1a1917';
        ctx.font = labels[0].length <= 2 ? 'bold 38px "JetBrains Mono", monospace' : 'bold 24px "Bricolage Grotesque", sans-serif';
        ctx.fillText(label, r - 26, 0);
        ctx.restore();
      });
    },
    renderer,
  );
}

function makePlanetTexture(seed: number, renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const hue = (seed * 67) % 360;
  return makeCanvasTexture(
    512,
    (ctx, s) => {
      const h = s / 2;
      const c = document.createElement('canvas');
      c.width = s;
      c.height = h;
      const bctx = c.getContext('2d')!;
      bctx.fillStyle = `hsl(${hue}, 48%, 54%)`;
      bctx.fillRect(0, 0, s, h);
      for (let i = 0; i < 18; i++) {
        const y = ((i * 31 + seed * 17) % h);
        const bh = 8 + ((i * 19 + seed * 7) % 24);
        bctx.fillStyle = `hsla(${(hue + (i % 3) * 28 - 22) % 360}, 52%, ${38 + ((i * 13) % 36)}%, 0.65)`;
        bctx.fillRect(0, y, s, bh);
      }
      ctx.drawImage(c, 0, 0, s, s);
      // Soft atmospheric craters/swirls
      for (let i = 0; i < 10; i++) {
        const px = ((i * 97 + seed * 43) % s);
        const py = ((i * 53 + seed * 29) % s);
        const pr = 12 + ((i * 11) % 32);
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.beginPath();
        ctx.ellipse(px, py, pr * 1.4, pr * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    renderer,
  );
}

function makeSymbolFaceTexture(sym: string, bg: string, fg: string, renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(250,248,243,0.45)';
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, s - 28, s - 28);
      ctx.fillStyle = fg;
      ctx.font = 'bold 122px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sym, s / 2, s / 2 + 6);
    },
    renderer,
  );
}

function makeWoodTexture(base: string, grain: string, renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = grain;
      ctx.lineWidth = 2;
      for (let i = 0; i < 36; i++) {
        ctx.globalAlpha = 0.14 + (i % 4) * 0.05;
        ctx.beginPath();
        const y = (i / 36) * s;
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(s * 0.3, y + Math.sin(i) * 6, s * 0.7, y - Math.cos(i) * 6, s, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    renderer,
  );
}

function makePrizeMesh(idx: number): THREE.Mesh {
  const mat = new THREE.MeshPhysicalMaterial({
    color: PALETTE_HEX[idx % PALETTE_HEX.length],
    roughness: 0.18,
    metalness: 0.55,
    clearcoat: 0.9,
  });
  switch (idx % 6) {
    case 0:
      return new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mat);
    case 1:
      return new THREE.Mesh(new THREE.TorusKnotGeometry(0.28, 0.09, 64, 12), mat);
    case 2:
      return new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), mat);
    case 3:
      return new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.12, 16, 32), mat);
    case 4:
      return new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), mat);
    default:
      return new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.72, 6), mat);
  }
}

interface ThreeToys3DProps extends MiniGameProps {
  config: Toy3DConfig;
}

export function ThreeToys3D({config, muted, onPlayStart, onScore}: ThreeToys3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [count, setCount] = useState(0);
  const [diceQty, setDiceQty] = useState(config.mode === 'dice' ? (config.variant === 'symbol' ? 1 : 2) : 1);
  const [resultText, setResultText] = useState<string>('Chạm vào mô hình 3D hoặc nhấn nút bên dưới để tương tác.');

  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  const startedRef = useRef(false);
  const diceQtyRef = useRef(diceQty);
  const actionRef = useRef<((arg?: number) => void) | null>(null);
  const resetRef = useRef<(() => void) | null>(null);

  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;
  diceQtyRef.current = diceQty;

  const markStart = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSpace = config.mode === 'planet';
    const isSoap = config.mode === 'soap';
    const isBox = config.mode === 'box';

    const studio = createStudioScene(container, {
      bgHex: isSpace ? 0x161c2a : 0xeee9df,
      fogNear: isSpace ? 18 : 11,
      fogFar: isSpace ? 44 : 26,
      cameraPos:
        config.mode === 'wheel'
          ? [0, 0.8, 6.2]
          : isBox
            ? [0, 2.75, 6.4]
            : isSoap
              ? [2.6, 2.8, 5.2]
              : config.mode === 'pebble' || config.mode === 'blocks'
                ? [0, 2.6, 6.0]
                : [0, 2.2, 5.4],
      fov: 40,
      shadowSize: 5,
    });
    const {scene, camera, renderer, isSoftwareGl, scheduleNext, cancelFrame} = studio;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = isSpace ? Math.PI : Math.PI * 0.49;
    if (config.mode === 'wheel') controls.maxPolarAngle = Math.PI * 0.65;
    controls.target.set(0, isBox || config.mode === 'bottle' || config.mode === 'arrow' ? 0.5 : 0.9, 0);
    controls.update();

    if (!isSpace) {
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(9, 48),
        new THREE.MeshStandardMaterial({color: 0xe3ddd0, roughness: 0.92, metalness: 0}),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const clickTargets: THREE.Object3D[] = [];

    let animUpdate = (_dt: number, _elapsed: number) => {};
    let onPointerClick = (_obj: THREE.Object3D) => {};
    const timers: number[] = [];
    const defer = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        if (!disposed) fn();
      }, ms);
      timers.push(id);
    };

    // ========================================================
    // MODE: BOX (3D Lucky Gift Boxes)
    // ========================================================
    if (config.mode === 'box') {
      const isSingle = config.variant === 'single';
      const isIdentical = config.variant === 'identical';
      const boxCount = isSingle ? 1 : 3;
      const boxes: Array<{
        group: THREE.Group;
        lid: THREE.Group;
        hit: THREE.Mesh;
        prize: THREE.Mesh | null;
        open: boolean;
        openAmt: number;
        shakeAmt: number;
        prizeIdx: number;
        hasPrize: boolean;
      }> = [];
      const colors = isSingle
        ? [0xe04626]
        : isIdentical
          ? [0xd8ccb8, 0xd8ccb8, 0xd8ccb8]
          : [0xe04626, 0x2d6a54, 0x2c3a4b];
      const ribbons = isSingle
        ? [0xf2cf7e]
        : isIdentical
          ? [0x9a7b4f, 0x9a7b4f, 0x9a7b4f]
          : [0xf2cf7e, 0xfaf8f3, 0xe04626];

      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(isSingle ? 3.2 : 5.6, 0.24, 2.3),
        new THREE.MeshStandardMaterial({
          map: makeWoodTexture('#b59469', '#8c6d45', renderer),
          roughness: 0.78,
        }),
      );
      plinth.position.y = 0.12;
      plinth.receiveShadow = true;
      scene.add(plinth);
      scene.add(createContactShadow(isSingle ? 2.0 : 3.0, 0.26));

      let luckyIdx = Math.floor(Math.random() * boxCount);

      for (let i = 0; i < boxCount; i++) {
        const g = new THREE.Group();
        const scale = isSingle ? 1.38 : 1;
        g.scale.setScalar(scale);
        g.position.set(isSingle ? 0 : (i - 1) * 1.75, 0.24, 0);

        const bodyMat = new THREE.MeshStandardMaterial({color: colors[i], roughness: isSingle ? 0.35 : 0.48, metalness: 0.05});
        const ribMat = new THREE.MeshStandardMaterial({color: ribbons[i], roughness: 0.22, metalness: isSingle ? 0.65 : 0.45});

        const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.96, 1.18), bodyMat);
        base.position.y = 0.48;
        base.castShadow = true;
        base.receiveShadow = true;
        base.userData.boxIdx = i;
        g.add(base);

        const bandX = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.97, 0.18), ribMat);
        bandX.position.y = 0.48;
        g.add(bandX);
        const bandZ = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.97, 1.22), ribMat);
        bandZ.position.y = 0.48;
        g.add(bandZ);

        const lid = new THREE.Group();
        lid.position.set(0, 0.96, -0.62);
        const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.24, 1.28), bodyMat);
        lidMesh.position.set(0, 0.12, 0.62);
        lidMesh.castShadow = true;
        lidMesh.userData.boxIdx = i;
        lid.add(lidMesh);

        const lidBandX = new THREE.Mesh(new THREE.BoxGeometry(1.31, 0.26, 0.19), ribMat);
        lidBandX.position.set(0, 0.12, 0.62);
        lid.add(lidBandX);
        const lidBandZ = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.26, 1.31), ribMat);
        lidBandZ.position.set(0, 0.12, 0.62);
        lid.add(lidBandZ);

        for (const s of [-1, 1]) {
          const loop = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 10, 20), ribMat);
          loop.position.set(s * 0.18, 0.34, 0.62);
          loop.rotation.set(0.3, 0, s * -0.5);
          lid.add(loop);
        }

        g.add(lid);
        scene.add(g);
        clickTargets.push(base, lidMesh);

        boxes.push({
          group: g,
          lid,
          hit: base,
          prize: null,
          open: false,
          openAmt: 0,
          shakeAmt: 0,
          prizeIdx: 0,
          hasPrize: !isIdentical || i === luckyIdx,
        });
      }

      const openBox = (idx: number) => {
        const b = boxes[idx];
        if (!b) return;
        markStart();
        if (b.open) {
          resetRef.current?.();
          return;
        }
        b.open = true;
        b.shakeAmt = 1;
        b.prizeIdx = Math.floor(Math.random() * PRIZE_LABELS.length);
        if (b.prize) {
          b.group.remove(b.prize);
          b.prize.geometry.dispose();
          b.prize = null;
        }
        if (b.hasPrize) {
          const prize = makePrizeMesh(b.prizeIdx);
          prize.position.set(0, 0.55, 0);
          prize.scale.setScalar(0.01);
          prize.castShadow = true;
          b.group.add(prize);
          b.prize = prize;
        }

        playBoxTear(mutedRef.current);
        if (isIdentical) {
          if (b.hasPrize) {
            defer(() => playReveal(mutedRef.current, 'legendary'), 180);
            setCount((c) => {
              const next = c + 1;
              onScoreRef.current(next, 'higher');
              return next;
            });
            setResultText(`Trúng rồi! Chiếc hộp giống hệt số ${idx + 1} giấu ${PRIZE_LABELS[b.prizeIdx]}!`);
          } else {
            defer(() => playSound('error', mutedRef.current), 180);
            setResultText(`Hộp số ${idx + 1} trống không! Thử chọn hộp khác hoặc bấm Làm mới.`);
          }
          return;
        }

        defer(() => playReveal(mutedRef.current, 'rare'), 180);
        setCount((c) => {
          const next = c + 1;
          onScoreRef.current(next, 'higher');
          return next;
        });
        setResultText(
          isSingle
            ? `Mở hộp quà 3D: Nhận được ${PRIZE_LABELS[b.prizeIdx]}!`
            : `Mở hộp số ${idx + 1}: Nhận được ${PRIZE_LABELS[b.prizeIdx]}!`,
        );
      };

      actionRef.current = (idx) => {
        if (typeof idx === 'number') openBox(idx);
        else {
          const closed = boxes.map((b, i) => (!b.open ? i : -1)).filter((i) => i >= 0);
          if (closed.length === 0) {
            resetRef.current?.();
          } else {
            openBox(closed[Math.floor(Math.random() * closed.length)]);
          }
        }
      };

      resetRef.current = () => {
        luckyIdx = Math.floor(Math.random() * boxCount);
        boxes.forEach((b, i) => {
          b.open = false;
          b.shakeAmt = 0.25;
          b.hasPrize = !isIdentical || i === luckyIdx;
          if (b.prize) {
            b.group.remove(b.prize);
            b.prize.geometry.dispose();
            b.prize = null;
          }
        });
        playSound('click', mutedRef.current);
        setResultText(
          isSingle
            ? 'Đã gói lại hộp quà mới. Chạm vào hộp để mở!'
            : isIdentical
              ? 'Đã tráo quà vào 1 trong 3 hộp giống hệt nhau. Chọn thử vận may!'
              : 'Đã đóng lại cả 3 hộp quà 3D. Chọn một chiếc để mở!',
        );
      };

      onPointerClick = (obj) => {
        if (typeof obj.userData.boxIdx === 'number') openBox(obj.userData.boxIdx);
      };

      animUpdate = (dt, elapsed) => {
        boxes.forEach((b, i) => {
          b.openAmt = THREE.MathUtils.damp(b.openAmt, b.open ? 1 : 0, 7, dt);
          b.shakeAmt = THREE.MathUtils.damp(b.shakeAmt, 0, 5, dt);
          b.lid.rotation.x = -b.openAmt * 1.9;
          b.group.rotation.z = Math.sin(elapsed * 28 + i) * b.shakeAmt * 0.14;
          if (b.prize) {
            b.prize.position.y = THREE.MathUtils.lerp(0.55, 1.85 + Math.sin(elapsed * 2.8 + i) * 0.1, b.openAmt);
            b.prize.scale.setScalar(Math.max(0.01, b.openAmt * 1.05));
            b.prize.rotation.y += dt * 1.5;
          }
        });
      };
    }

    // ========================================================
    // MODE: DICE (3D Tumbling Dice on Felt Walnut Tray)
    // ========================================================
    else if (config.mode === 'dice') {
      const symbolMode = config.variant === 'symbol';
      const trayBase = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 0.22, 3.2),
        new THREE.MeshStandardMaterial({
          map: makeWoodTexture('#7c5a3c', '#4f3722', renderer),
          roughness: 0.65,
        }),
      );
      trayBase.position.y = 0.11;
      trayBase.receiveShadow = true;
      scene.add(trayBase);

      const felt = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 0.06, 2.7),
        new THREE.MeshStandardMaterial({color: 0x2d6a54, roughness: 0.96, metalness: 0}),
      );
      felt.position.y = 0.23;
      felt.receiveShadow = true;
      scene.add(felt);

      const railGeoLong = new THREE.BoxGeometry(4.6, 0.42, 0.22);
      const railGeoShort = new THREE.BoxGeometry(0.22, 0.42, 3.2);
      const railMat = new THREE.MeshStandardMaterial({color: 0x5c3f26, roughness: 0.55});
      for (const s of [-1, 1]) {
        const rl = new THREE.Mesh(railGeoLong, railMat);
        rl.position.set(0, 0.34, s * 1.49);
        rl.castShadow = true;
        scene.add(rl);
        const rs = new THREE.Mesh(railGeoShort, railMat);
        rs.position.set(s * 2.19, 0.34, 0);
        rs.castShadow = true;
        scene.add(rs);
      }
      scene.add(createContactShadow(2.8, 0.28));

      // Three.js BoxGeometry material order: +X, -X, +Y, -Y, +Z, -Z
      const faceValues = [3, 4, 1, 6, 2, 5];
      const dieGeo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
      const diceObjs: Array<{
        mesh: THREE.Mesh;
        velY: number;
        spinVel: THREE.Vector3;
        targetEuler: THREE.Euler;
        rolling: boolean;
        value: number;
      }> = [];

      const faceRotations: Record<number, [number, number, number]> = {
        1: [0, 0, 0],
        6: [Math.PI, 0, 0],
        2: [-Math.PI / 2, 0, 0],
        5: [Math.PI / 2, 0, 0],
        3: [0, 0, Math.PI / 2],
        4: [0, 0, -Math.PI / 2],
      };

      const bgs = ['#faf8f3', '#f2e8da', '#e8edf2'];
      for (let i = 0; i < 3; i++) {
        const mats = faceValues.map(
          (v) =>
            new THREE.MeshStandardMaterial({
              map: makeDiceFaceTexture(v, symbolMode, bgs[i], '#1a1917', renderer),
              roughness: 0.28,
              metalness: 0.05,
            }),
        );
        const mesh = new THREE.Mesh(dieGeo, mats);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.position.set((i - 1) * 1.25, 0.72, 0);
        mesh.userData.roll = true;
        scene.add(mesh);
        clickTargets.push(mesh);
        diceObjs.push({
          mesh,
          velY: 0,
          spinVel: new THREE.Vector3(),
          targetEuler: new THREE.Euler(0, 0, 0),
          rolling: false,
          value: 1,
        });
      }

      const rollAll = () => {
        markStart();
        const qty = diceQtyRef.current;
        const vals: number[] = [];
        diceObjs.forEach((d, i) => {
          d.mesh.visible = i < qty;
          if (i >= qty) return;
          const v = 1 + Math.floor(Math.random() * 6);
          d.value = v;
          vals.push(v);
          const rot = faceRotations[v];
          d.targetEuler.set(rot[0], rot[1] + (Math.random() - 0.5) * 0.5, rot[2]);
          d.mesh.position.set((i - (qty - 1) / 2) * 1.32, 0.74, (Math.random() - 0.5) * 0.5);
          d.velY = 5.4 + Math.random() * 1.8;
          d.spinVel.set(10 + Math.random() * 8, 9 + Math.random() * 8, 10 + Math.random() * 8);
          d.rolling = true;
        });
        playStoneTap(mutedRef.current, 0.85);
        defer(() => playStoneTap(mutedRef.current, 1.1), 240);
        const sum = vals.reduce((a, b) => a + b, 0);
        setCount((c) => {
          const next = c + 1;
          onScoreRef.current(symbolMode ? next : sum, 'higher');
          return next;
        });
        if (symbolMode) {
          setResultText(`Biểu tượng: ${vals.map((v) => DICE_SYMBOLS[v - 1]).join(' · ')}`);
        } else {
          setResultText(`Kết quả: ${vals.join(' + ')} = ${sum} điểm`);
        }
      };

      actionRef.current = rollAll;
      resetRef.current = rollAll;
      onPointerClick = rollAll;

      animUpdate = (dt) => {
        const qty = diceQtyRef.current;
        diceObjs.forEach((d, i) => {
          d.mesh.visible = i < qty;
          if (!d.mesh.visible) return;
          if (d.rolling) {
            d.velY -= 16 * dt;
            d.mesh.position.y += d.velY * dt;
            d.mesh.rotation.x += d.spinVel.x * dt;
            d.mesh.rotation.y += d.spinVel.y * dt;
            d.mesh.rotation.z += d.spinVel.z * dt;
            if (d.mesh.position.y <= 0.72) {
              d.mesh.position.y = 0.72;
              if (Math.abs(d.velY) > 1.8) {
                d.velY = -d.velY * 0.42;
                d.spinVel.multiplyScalar(0.5);
              } else {
                d.rolling = false;
              }
            }
          } else {
            d.mesh.position.y = THREE.MathUtils.damp(d.mesh.position.y, 0.72, 10, dt);
            d.mesh.rotation.x = THREE.MathUtils.damp(d.mesh.rotation.x, d.targetEuler.x, 9, dt);
            d.mesh.rotation.y = THREE.MathUtils.damp(d.mesh.rotation.y, d.targetEuler.y, 9, dt);
            d.mesh.rotation.z = THREE.MathUtils.damp(d.mesh.rotation.z, d.targetEuler.z, 9, dt);
          }
        });
      };
    }

    // ========================================================
    // MODE: COIN (3D Brass Coin Flip)
    // ========================================================
    else if (config.mode === 'coin') {
      const mat = new THREE.MeshStandardMaterial({color: 0x2c3a4b, roughness: 0.9});
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.35, 0.16, 48), mat);
      pad.position.y = 0.08;
      pad.receiveShadow = true;
      scene.add(pad);
      scene.add(createContactShadow(2.4, 0.28));

      const edgeMat = new THREE.MeshStandardMaterial({color: 0xc99324, roughness: 0.22, metalness: 0.92});
      const headsMat = new THREE.MeshStandardMaterial({
        map: makeCoinTexture(true, renderer),
        roughness: 0.24,
        metalness: 0.88,
      });
      const tailsMat = new THREE.MeshStandardMaterial({
        map: makeCoinTexture(false, renderer),
        roughness: 0.24,
        metalness: 0.88,
      });

      const coin = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.14, 64), [edgeMat, headsMat, tailsMat]);
      coin.position.y = 0.24;
      coin.castShadow = true;
      coin.receiveShadow = true;
      scene.add(coin);
      clickTargets.push(coin);

      let velY = 0;
      let flipping = false;
      let targetFlipX = 0;

      const flip = () => {
        if (flipping) return;
        markStart();
        const isHeads = Math.random() < 0.5;
        flipping = true;
        velY = 8.4;
        const turns = 4 + Math.floor(Math.random() * 2);
        targetFlipX = Math.PI * 2 * turns + (isHeads ? 0 : Math.PI);
        coin.rotation.x = 0;
        coin.position.y = 0.24;
        playSound('click', mutedRef.current);
        defer(() => {
          playStoneTap(mutedRef.current, 0.65);
          setCount((c) => {
            const next = c + 1;
            onScoreRef.current(next, 'higher');
            return next;
          });
          setResultText(isHeads ? 'Kết quả: NGỬA (★)' : 'Kết quả: SẤP (◆)');
        }, 900);
      };

      actionRef.current = flip;
      resetRef.current = flip;
      onPointerClick = flip;

      animUpdate = (dt) => {
        if (flipping) {
          velY -= 17.5 * dt;
          coin.position.y += velY * dt;
          coin.rotation.x = THREE.MathUtils.damp(coin.rotation.x, targetFlipX, 4.2, dt);
          if (coin.position.y <= 0.24 && velY < 0) {
            coin.position.y = 0.24;
            if (Math.abs(velY) > 1.6) {
              velY = -velY * 0.35;
            } else {
              flipping = false;
            }
          }
        } else {
          coin.rotation.x = THREE.MathUtils.damp(coin.rotation.x, targetFlipX, 10, dt);
        }
      };
    }

    // ========================================================
    // MODE: EGG (3D Surprise Capsule Egg)
    // ========================================================
    else if (config.mode === 'egg') {
      const stand = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.01, 0),
            new THREE.Vector2(0.95, 0),
            new THREE.Vector2(0.75, 0.25),
            new THREE.Vector2(0.6, 0.55),
            new THREE.Vector2(0.72, 0.72),
            new THREE.Vector2(0.55, 0.72),
            new THREE.Vector2(0.01, 0.55),
          ],
          32,
        ),
        new THREE.MeshStandardMaterial({color: 0xb59469, roughness: 0.65}),
      );
      stand.castShadow = true;
      stand.receiveShadow = true;
      scene.add(stand);
      scene.add(createContactShadow(1.6, 0.28));

      const eggGroup = new THREE.Group();
      eggGroup.position.y = 1.4;
      scene.add(eggGroup);

      const bottomMat = new THREE.MeshPhysicalMaterial({color: 0xe04626, roughness: 0.22, clearcoat: 0.8});
      const topMat = new THREE.MeshPhysicalMaterial({color: 0xfaf8f3, roughness: 0.18, clearcoat: 0.9});
      const ringMat = new THREE.MeshStandardMaterial({color: 0xd99b26, roughness: 0.28, metalness: 0.8});

      const bottomShell = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 32, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
        bottomMat,
      );
      bottomShell.castShadow = true;
      eggGroup.add(bottomShell);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 12, 48), ringMat);
      rim.rotation.x = Math.PI / 2;
      eggGroup.add(rim);

      const topGroup = new THREE.Group();
      const topShell = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2),
        topMat,
      );
      topShell.castShadow = true;
      topGroup.add(topShell);
      eggGroup.add(topGroup);

      clickTargets.push(bottomShell, topShell);

      let opened = false;
      let openAmt = 0;
      let shakeAmt = 0;
      let prize: THREE.Mesh | null = null;

      const toggleEgg = () => {
        markStart();
        if (opened) {
          opened = false;
          if (prize) {
            eggGroup.remove(prize);
            prize.geometry.dispose();
            prize = null;
          }
          topMat.color.setHex(0xfaf8f3);
          bottomMat.color.setHex(PALETTE_HEX[Math.floor(Math.random() * PALETTE_HEX.length)]);
          playSound('click', mutedRef.current);
          setResultText('Đã đóng quả trứng mới! Chạm để mở quà.');
          return;
        }
        opened = true;
        shakeAmt = 1;
        const pIdx = Math.floor(Math.random() * PRIZE_LABELS.length);
        prize = makePrizeMesh(pIdx);
        prize.position.y = 0.05;
        prize.scale.setScalar(0.01);
        eggGroup.add(prize);
        playBoxTear(mutedRef.current);
        defer(() => playReveal(mutedRef.current, 'epic'), 150);
        setCount((c) => {
          const next = c + 1;
          onScoreRef.current(next, 'higher');
          return next;
        });
        setResultText(`Mở trứng 3D: Xuất hiện ${PRIZE_LABELS[pIdx]}!`);
      };

      actionRef.current = toggleEgg;
      resetRef.current = () => {
        if (opened) toggleEgg();
      };
      onPointerClick = toggleEgg;

      animUpdate = (dt, elapsed) => {
        openAmt = THREE.MathUtils.damp(openAmt, opened ? 1 : 0, 6.5, dt);
        shakeAmt = THREE.MathUtils.damp(shakeAmt, 0, 5, dt);
        eggGroup.rotation.z = Math.sin(elapsed * 30) * shakeAmt * 0.16;
        topGroup.position.set(0, openAmt * 1.15, -openAmt * 0.7);
        topGroup.rotation.x = -openAmt * 1.0;
        if (prize) {
          prize.position.y = THREE.MathUtils.lerp(0.05, 0.72 + Math.sin(elapsed * 3) * 0.1, openAmt);
          prize.scale.setScalar(Math.max(0.01, openAmt * 1.15));
          prize.rotation.y += dt * 1.8;
        }
      };
    }

    // ========================================================
    // MODE: PLANET / GALAXY (3D Planet + Rings + Moon + Stars)
    // ========================================================
    else if (config.mode === 'planet') {
      const isGalaxy = config.variant === 'galaxy';
      const starGeo = new THREE.OctahedronGeometry(0.045, 0);
      const starMat = new THREE.MeshBasicMaterial({color: 0xffffff});
      const starCount = isGalaxy ? 260 : 120;
      const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
      for (let i = 0; i < starCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const r = isGalaxy ? 2.2 + Math.random() * 8 : 6 + Math.random() * 9;
        const y = isGalaxy ? (Math.random() - 0.5) * 1.6 * Math.exp(-r * 0.15) : (Math.random() - 0.5) * 10;
        _dummy.position.set(Math.cos(theta) * r, y + 0.9, Math.sin(theta) * r);
        const s = 0.6 + Math.random() * 1.4;
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        stars.setMatrixAt(i, _dummy.matrix);
        stars.setColorAt(i, new THREE.Color().setHSL(Math.random() * 0.2 + 0.55, 0.5, 0.85));
      }
      stars.instanceMatrix.needsUpdate = true;
      if (stars.instanceColor) stars.instanceColor.needsUpdate = true;
      stars.computeBoundingSphere();
      scene.add(stars);

      const planetGroup = new THREE.Group();
      planetGroup.position.y = 0.9;
      scene.add(planetGroup);

      const pMat = new THREE.MeshStandardMaterial({
        map: makePlanetTexture(1, renderer),
        roughness: 0.72,
        metalness: 0.05,
      });
      const planet = new THREE.Mesh(new THREE.SphereGeometry(isGalaxy ? 0.72 : 1.15, 40, 32), pMat);
      planetGroup.add(planet);
      clickTargets.push(planet);

      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xe6d3b3,
        roughness: 0.6,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.35, 64), ringMat);
      ring.rotation.x = Math.PI * 0.44;
      planetGroup.add(ring);

      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 24, 20),
        new THREE.MeshStandardMaterial({color: 0xd0d4dc, roughness: 0.85}),
      );
      planetGroup.add(moon);

      const regenerate = () => {
        markStart();
        const nextSeed = Math.floor(Math.random() * 999);
        if (pMat.map) pMat.map.dispose();
        pMat.map = makePlanetTexture(nextSeed, renderer);
        pMat.needsUpdate = true;
        ringMat.color.setHSL(((nextSeed * 43) % 360) / 360, 0.45, 0.72);
        ring.rotation.x = Math.PI * (0.34 + Math.random() * 0.25);
        ring.rotation.y = (Math.random() - 0.5) * 0.5;
        ring.visible = isGalaxy || Math.random() > 0.15;
        playWindChime(mutedRef.current);
        setCount((c) => {
          const next = c + 1;
          onScoreRef.current(next, 'higher');
          return next;
        });
        setResultText(
          isGalaxy
            ? `Thiên hà #${nextSeed}: Kéo chuột để xoay 360° ngắm dải sao.`
            : `Hành tinh #${nextSeed}: Kéo chuột để xoay ngắm từ mọi góc.`,
        );
      };

      actionRef.current = regenerate;
      resetRef.current = regenerate;
      onPointerClick = regenerate;

      animUpdate = (dt, elapsed) => {
        planet.rotation.y += dt * 0.35;
        stars.rotation.y += dt * 0.04;
        moon.position.set(Math.cos(elapsed * 0.85) * 2.4, Math.sin(elapsed * 0.85) * 0.45, Math.sin(elapsed * 0.85) * 2.4);
      };
    }

    // ========================================================
    // MODE: CUBE (3D Mystery Carved Cube)
    // ========================================================
    else if (config.mode === 'cube') {
      const stand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 1.15, 0.22, 32),
        new THREE.MeshStandardMaterial({color: 0x2c3a4b, roughness: 0.4, metalness: 0.55}),
      );
      stand.position.y = 0.11;
      stand.receiveShadow = true;
      scene.add(stand);
      scene.add(createContactShadow(1.8, 0.26));

      const cubeMats = CUBE_SYMBOLS.map((sym, i) => {
        const bg = ['#e04626', '#2d6a54', '#d99b26', '#2c3a4b', '#7b61a8', '#4f8cb5'][i];
        return new THREE.MeshStandardMaterial({
          map: makeSymbolFaceTexture(sym, bg, '#faf8f3', renderer),
          roughness: 0.32,
          metalness: 0.15,
        });
      });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.65, 1.65), cubeMats);
      cube.position.y = 1.45;
      cube.castShadow = true;
      scene.add(cube);
      clickTargets.push(cube);

      let targetX = 0;
      let targetY = 0;

      const spinCube = () => {
        markStart();
        const faces = [
          {sym: CUBE_SYMBOLS[0], rx: 0, ry: -Math.PI / 2},
          {sym: CUBE_SYMBOLS[1], rx: 0, ry: Math.PI / 2},
          {sym: CUBE_SYMBOLS[2], rx: Math.PI / 2, ry: 0},
          {sym: CUBE_SYMBOLS[3], rx: -Math.PI / 2, ry: 0},
          {sym: CUBE_SYMBOLS[4], rx: 0, ry: 0},
          {sym: CUBE_SYMBOLS[5], rx: 0, ry: Math.PI},
        ];
        const f = faces[Math.floor(Math.random() * faces.length)];
        targetX = f.rx + Math.PI * 2 * (1 + Math.floor(Math.random() * 2));
        targetY = f.ry + Math.PI * 2 * (1 + Math.floor(Math.random() * 2));
        playWoodblock(mutedRef.current, 1.05);
        setCount((c) => {
          const next = c + 1;
          onScoreRef.current(next, 'higher');
          return next;
        });
        setResultText(`Mặt bí ẩn xuất hiện: ${f.sym}`);
      };

      actionRef.current = spinCube;
      resetRef.current = spinCube;
      onPointerClick = spinCube;

      animUpdate = (dt, elapsed) => {
        cube.position.y = 1.45 + Math.sin(elapsed * 2) * 0.08;
        cube.rotation.x = THREE.MathUtils.damp(cube.rotation.x, targetX, 4.5, dt);
        cube.rotation.y = THREE.MathUtils.damp(cube.rotation.y, targetY, 4.5, dt);
      };
    }

    // ========================================================
    // MODE: HAT (3D Magician Top Hat)
    // ========================================================
    else if (config.mode === 'hat') {
      const hatGroup = new THREE.Group();
      scene.add(hatGroup);
      scene.add(createContactShadow(2.0, 0.28));

      const velvet = new THREE.MeshStandardMaterial({color: 0x222026, roughness: 0.88, metalness: 0.05});
      const satin = new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.3, metalness: 0.25});

      const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.8, 0.14, 48), velvet);
      brim.position.y = 0.07;
      brim.castShadow = true;
      brim.receiveShadow = true;
      hatGroup.add(brim);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.94, 1.45, 48, 1, true), velvet);
      crown.material.side = THREE.DoubleSide;
      crown.position.y = 0.82;
      crown.castShadow = true;
      hatGroup.add(crown);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.95, 0.24, 48), satin);
      band.position.y = 0.28;
      hatGroup.add(band);

      const hole = new THREE.Mesh(
        new THREE.CircleGeometry(1.02, 48),
        new THREE.MeshBasicMaterial({color: 0x0b0a0d}),
      );
      hole.rotation.x = -Math.PI / 2;
      hole.position.y = 1.5;
      hatGroup.add(hole);

      clickTargets.push(brim, crown, band);

      let prize: THREE.Mesh | null = null;
      let popAmt = 0;

      const pull = () => {
        markStart();
        if (prize) {
          hatGroup.remove(prize);
          prize.geometry.dispose();
        }
        const idx = Math.floor(Math.random() * PRIZE_LABELS.length);
        prize = makePrizeMesh(idx);
        prize.position.y = 0.8;
        prize.scale.setScalar(0.01);
        hatGroup.add(prize);
        popAmt = 0;
        playReveal(mutedRef.current, 'legendary');
        setCount((c) => {
          const next = c + 1;
          onScoreRef.current(next, 'higher');
          return next;
        });
        setResultText(`Úm ba la! Rút được ${PRIZE_LABELS[idx]} từ chiếc mũ.`);
      };

      actionRef.current = pull;
      resetRef.current = pull;
      onPointerClick = pull;

      animUpdate = (dt, elapsed) => {
        if (prize) {
          popAmt = THREE.MathUtils.damp(popAmt, 1, 5.5, dt);
          prize.position.y = THREE.MathUtils.lerp(0.8, 2.15 + Math.sin(elapsed * 2.8) * 0.12, popAmt);
          prize.scale.setScalar(Math.max(0.01, popAmt * 1.15));
          prize.rotation.y += dt * 1.6;
        }
      };
    }

    // ========================================================
    // MODE: WHEEL (3D Roulette Wheel with Wooden Stand & Flapper)
    // ========================================================
    else if (config.mode === 'wheel') {
      const isColor = config.variant === 'color';
      const isNum = config.variant === 'number';
      const isMagic = config.variant === 'magic';
      const magicLabels = ['TỎA SÁNG', 'MƯA SAO', 'GỌI GIÓ', 'ĐỔI MÀU', 'BAY LÊN', 'CẦU VỒNG', 'SẤM RỀN', 'MỘNG MƠ'];
      const labels = isColor
        ? ['ĐỎ', 'RÊU', 'VÀNG', 'ĐÁ', 'TÍM', 'TRỜI', 'ĐÀO', 'NGỌC']
        : isNum
          ? ['1', '2', '3', '4', '5', '6', '7', '8']
          : isMagic
            ? magicLabels
            : FATE_LABELS;
      const colors = isMagic
        ? ['#4b2e83', '#2c3a4b', '#2d6a54', '#7b61a8', '#3c5a7d', '#a24e6e', '#5a438a', '#35706a']
        : ['#e04626', '#2d6a54', '#d99b26', '#2c3a4b', '#7b61a8', '#4f8cb5', '#f28b73', '#8cb5a4'];

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.24, 1.5),
        new THREE.MeshStandardMaterial({color: isMagic ? 0x2c2440 : 0x5c3f26, roughness: 0.65}),
      );
      base.position.set(0, -1.78, -0.3);
      base.receiveShadow = true;
      scene.add(base);

      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 2.8, 24),
        new THREE.MeshStandardMaterial({color: isMagic ? 0x4b3d69 : 0x7c5a3c, roughness: 0.55}),
      );
      post.position.set(0, -0.45, -0.36);
      post.castShadow = true;
      scene.add(post);

      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(0, 0.85, 0);
      scene.add(wheelGroup);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(1.9, 0.14, 18, 64),
        new THREE.MeshStandardMaterial({
          color: isMagic ? 0xd99b26 : 0x7c5a3c,
          roughness: isMagic ? 0.22 : 0.48,
          metalness: isMagic ? 0.9 : 0.15,
        }),
      );
      rim.castShadow = true;
      wheelGroup.add(rim);

      const haloRing = isMagic
        ? new THREE.Mesh(
            new THREE.RingGeometry(2.08, 2.34, 64),
            new THREE.MeshBasicMaterial({color: 0xf2cf7e, transparent: true, opacity: 0, side: THREE.DoubleSide}),
          )
        : null;
      if (haloRing) {
        haloRing.position.set(0, 0.85, -0.08);
        scene.add(haloRing);
      }

      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(1.86, 1.86, 0.2, 64),
        [
          new THREE.MeshStandardMaterial({color: isMagic ? 0x2c2440 : 0x5c3f26, roughness: 0.55}),
          new THREE.MeshStandardMaterial({
            map: makeWheelTexture(labels, colors, renderer),
            roughness: 0.38,
            metalness: isMagic ? 0.18 : 0.08,
          }),
          new THREE.MeshStandardMaterial({color: isMagic ? 0x2c2440 : 0x5c3f26, roughness: 0.55}),
        ],
      );
      disc.rotation.x = Math.PI / 2;
      disc.castShadow = true;
      wheelGroup.add(disc);

      // Brass pegs
      const pegMat = new THREE.MeshStandardMaterial({color: 0xd99b26, roughness: 0.22, metalness: 0.9});
      for (let i = 0; i < labels.length; i++) {
        const a = (i / labels.length) * Math.PI * 2;
        const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 12), pegMat);
        peg.rotation.x = Math.PI / 2;
        peg.position.set(Math.sin(a) * 1.72, Math.cos(a) * 1.72, 0.16);
        wheelGroup.add(peg);
      }

      const hub = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 24, 20),
        new THREE.MeshStandardMaterial({color: 0xd99b26, roughness: 0.18, metalness: 0.92}),
      );
      hub.position.z = 0.16;
      wheelGroup.add(hub);

      // Pointer flapper at top
      const flapper = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.52, 4),
        new THREE.MeshStandardMaterial({color: isMagic ? 0x7b61a8 : 0xe04626, roughness: 0.3}),
      );
      flapper.rotation.x = Math.PI;
      flapper.position.set(0, 2.88, 0.22);
      flapper.castShadow = true;
      scene.add(flapper);

      clickTargets.push(disc, hub);

      let angVel = 0;
      let lastPegIdx = -1;
      let settledReported = true;
      let burstAmt = 0;

      const spin = () => {
        if (angVel > 1.2) return;
        markStart();
        angVel = 12 + Math.random() * 8;
        settledReported = false;
        burstAmt = 0;
        playSound('click', mutedRef.current);
      };

      actionRef.current = spin;
      resetRef.current = spin;
      onPointerClick = spin;

      animUpdate = (dt, elapsed) => {
        if (angVel > 0.01) {
          wheelGroup.rotation.z -= angVel * dt;
          angVel *= Math.exp(-0.95 * dt);
          const norm = ((-wheelGroup.rotation.z % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const seg = Math.floor((norm / (Math.PI * 2)) * labels.length);
          if (seg !== lastPegIdx) {
            lastPegIdx = seg;
            flapper.rotation.z = -0.32;
            playWoodblock(mutedRef.current, isMagic ? 1.7 : 1.45);
          }
          if (angVel <= 0.12 && !settledReported) {
            settledReported = true;
            angVel = 0;
            const picked = isColor ? COLOR_NAMES[seg] : labels[seg];
            if (isMagic) {
              burstAmt = 1;
              playWindChime(mutedRef.current);
            }
            setCount((c) => {
              const next = c + 1;
              onScoreRef.current(next, 'higher');
              return next;
            });
            setResultText(isMagic ? `Bánh xe ma thuật kích hoạt: ${picked}!` : `Kim dừng tại: ${picked}`);
          }
        }
        if (haloRing) {
          burstAmt = THREE.MathUtils.damp(burstAmt, 0, 2.2, dt);
          const haloMat = haloRing.material as THREE.MeshBasicMaterial;
          haloMat.opacity = burstAmt * 0.85;
          haloRing.scale.setScalar(1 + (1 - burstAmt) * 0.25 + Math.sin(elapsed * 8) * burstAmt * 0.05);
        }
        flapper.rotation.z = THREE.MathUtils.damp(flapper.rotation.z, 0, 14, dt);
      };
    }

    // ========================================================
    // MODE: BOTTLE / ARROW (3D Spin Bottle or Brass Compass)
    // ========================================================
    else if (config.mode === 'bottle' || config.mode === 'arrow') {
      const isBottle = config.mode === 'bottle';
      const table = new THREE.Mesh(
        new THREE.CylinderGeometry(2.35, 2.5, 0.24, 48),
        new THREE.MeshStandardMaterial({
          map: makeWoodTexture('#a8875f', '#735838', renderer),
          roughness: 0.72,
        }),
      );
      table.position.y = 0.12;
      table.receiveShadow = true;
      scene.add(table);
      scene.add(createContactShadow(2.7, 0.26));

      const dialRing = new THREE.Mesh(
        new THREE.RingGeometry(1.78, 1.88, 64),
        new THREE.MeshStandardMaterial({color: 0xd99b26, roughness: 0.35, metalness: 0.75}),
      );
      dialRing.rotation.x = -Math.PI / 2;
      dialRing.position.y = 0.25;
      scene.add(dialRing);

      const spinner = new THREE.Group();
      spinner.position.y = 0.28;
      scene.add(spinner);

      if (isBottle) {
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0x2f8564,
          roughness: 0.12,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.88,
        });
        const bottleLathe = new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.01, -1.1),
            new THREE.Vector2(0.36, -1.1),
            new THREE.Vector2(0.38, -0.95),
            new THREE.Vector2(0.38, 0.1),
            new THREE.Vector2(0.14, 0.65),
            new THREE.Vector2(0.14, 1.15),
            new THREE.Vector2(0.18, 1.22),
            new THREE.Vector2(0.12, 1.28),
          ],
          32,
        );
        const bottle = new THREE.Mesh(bottleLathe, glassMat);
        bottle.rotation.x = Math.PI / 2;
        bottle.position.y = 0.36;
        bottle.castShadow = true;
        spinner.add(bottle);

        const cork = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.1, 0.22, 16),
          new THREE.MeshStandardMaterial({color: 0xc29563, roughness: 0.92}),
        );
        cork.rotation.x = Math.PI / 2;
        cork.position.set(0, 0.36, 1.32);
        spinner.add(cork);

        const label = new THREE.Mesh(
          new THREE.CylinderGeometry(0.39, 0.39, 0.56, 24, 1, true, -0.7, 1.4),
          new THREE.MeshStandardMaterial({color: 0xfaf8f3, roughness: 0.85, side: THREE.DoubleSide}),
        );
        label.rotation.x = Math.PI / 2;
        label.position.set(0, 0.36, -0.4);
        spinner.add(label);
        clickTargets.push(bottle, cork);
      } else {
        const brassMat = new THREE.MeshStandardMaterial({color: 0xd99b26, roughness: 0.2, metalness: 0.92});
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 2.2), brassMat);
        shaft.position.y = 0.16;
        shaft.castShadow = true;
        spinner.add(shaft);
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.72, 4), new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.3}));
        head.rotation.x = Math.PI / 2;
        head.position.set(0, 0.16, 1.35);
        head.castShadow = true;
        spinner.add(head);
        const pin = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), brassMat);
        pin.position.y = 0.22;
        spinner.add(pin);
        clickTargets.push(shaft, head, pin);
      }

      let angVel = 0;
      let reported = true;

      const spin = () => {
        if (angVel > 1.2) return;
        markStart();
        angVel = 13 + Math.random() * 9;
        reported = false;
        playSound('click', mutedRef.current);
      };

      actionRef.current = spin;
      resetRef.current = spin;
      onPointerClick = spin;

      animUpdate = (dt) => {
        if (angVel > 0.01) {
          spinner.rotation.y += angVel * dt;
          angVel *= Math.exp(-1.1 * dt);
          if (angVel <= 0.1 && !reported) {
            reported = true;
            angVel = 0;
            const norm = ((spinner.rotation.y % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            const idx = Math.floor((norm / (Math.PI * 2)) * DIRECTIONS.length) % DIRECTIONS.length;
            playStoneTap(mutedRef.current, 0.9);
            setCount((c) => {
              const next = c + 1;
              onScoreRef.current(next, 'higher');
              return next;
            });
            setResultText(`${isBottle ? 'Miệng chai' : 'Mũi tên'} chỉ hướng: ${DIRECTIONS[idx]}`);
          }
        }
      };
    }

    // ========================================================
    // MODE: PEBBLE / BLOCKS (3D Zen Pebble & Block Stacker)
    // ========================================================
    else if (config.mode === 'pebble' || config.mode === 'blocks') {
      const isBlocks = config.mode === 'blocks';
      const tray = new THREE.Mesh(
        new THREE.CylinderGeometry(2.3, 2.45, 0.24, 48),
        new THREE.MeshStandardMaterial({color: 0xe6dcc7, roughness: 0.95}),
      );
      tray.position.y = 0.12;
      tray.receiveShadow = true;
      scene.add(tray);
      scene.add(createContactShadow(2.6, 0.25));

      const stackGroup = new THREE.Group();
      scene.add(stackGroup);
      const items: Array<{mesh: THREE.Mesh; targetY: number; velY: number}> = [];
      let totalH = 0.24;

      const addItem = () => {
        markStart();
        const idx = items.length;
        if (idx >= 12) {
          resetRef.current?.();
          return;
        }
        const scale = Math.max(0.45, 1.15 - idx * 0.065);
        let mesh: THREE.Mesh;
        if (isBlocks) {
          const mat = new THREE.MeshStandardMaterial({
            color: PALETTE_HEX[idx % PALETTE_HEX.length],
            roughness: 0.42,
            metalness: 0.05,
          });
          mesh = new THREE.Mesh(new THREE.BoxGeometry(1.55 * scale, 0.36, 1.55 * scale), mat);
          mesh.rotation.y = (Math.random() - 0.5) * 0.25;
        } else {
          const shades = [0x908b82, 0x6f6a63, 0xb2aba0, 0x7b7f82, 0xc3b9a8];
          const mat = new THREE.MeshStandardMaterial({
            color: shades[idx % shades.length],
            roughness: 0.65 + (idx % 3) * 0.1,
            metalness: 0.04,
          });
          mesh = new THREE.Mesh(new THREE.SphereGeometry(0.9 * scale, 28, 18), mat);
          mesh.scale.set(1.05, 0.36, 0.92);
        }
        const h = isBlocks ? 0.36 : 0.64 * scale * 0.85;
        const targetY = totalH + h / 2;
        totalH += isBlocks ? 0.36 : h * 0.82;
        mesh.position.set((Math.random() - 0.5) * 0.08, targetY + 2.2, (Math.random() - 0.5) * 0.08);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        stackGroup.add(mesh);
        clickTargets.push(mesh);
        items.push({mesh, targetY, velY: 0});

        playStoneTap(mutedRef.current, 0.7 + idx * 0.08);
        setCount(idx + 1);
        onScoreRef.current(idx + 1, 'higher');
        setResultText(
          isBlocks
            ? `Đã xếp ${idx + 1}/12 khối gỗ cân bằng.`
            : `Đã xếp ${idx + 1}/12 viên sỏi zen êm đềm.`,
        );
      };

      const clearStack = () => {
        while (stackGroup.children.length > 0) {
          const ch = stackGroup.children.pop() as THREE.Mesh;
          ch.geometry.dispose();
          (ch.material as THREE.Material).dispose();
        }
        items.length = 0;
        clickTargets.length = 0;
        clickTargets.push(tray);
        totalH = 0.24;
        playSound('click', mutedRef.current);
        setCount(0);
        setResultText('Đã dọn sạch khay. Chạm để bắt đầu xếp lại!');
      };

      clickTargets.push(tray);
      actionRef.current = addItem;
      resetRef.current = clearStack;
      onPointerClick = addItem;

      // Start with 2 grounded pieces
      addItem();
      addItem();

      animUpdate = (dt, elapsed) => {
        items.forEach((it) => {
          if (it.mesh.position.y > it.targetY) {
            it.velY -= 14 * dt;
            it.mesh.position.y = Math.max(it.targetY, it.mesh.position.y + it.velY * dt);
          }
        });
        stackGroup.rotation.z = Math.sin(elapsed * 1.4) * Math.min(0.035, items.length * 0.0025);
      };
    }

    // ========================================================
    // MODE: BOWL / CRYSTAL / WOOD (3D Singing Bowl & Bells)
    // ========================================================
    else if (config.mode === 'bowl') {
      const isCrystal = config.variant === 'crystal';
      const isBells = config.variant === 'bells';
      const isWood = config.variant === 'wood';

      const cushion = new THREE.Mesh(
        new THREE.TorusGeometry(isBells ? 1.55 : 0.92, 0.24, 18, 40),
        new THREE.MeshStandardMaterial({color: isCrystal || isBells ? 0x3b4d70 : 0xa33224, roughness: 0.9}),
      );
      cushion.rotation.x = Math.PI / 2;
      cushion.position.y = 0.22;
      cushion.castShadow = true;
      cushion.receiveShadow = true;
      scene.add(cushion);
      scene.add(createContactShadow(isBells ? 2.8 : 2.2, 0.26));

      let instrument: THREE.Object3D;
      if (isWood) {
        instrument = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.SphereGeometry(1.15, 32, 22),
          new THREE.MeshStandardMaterial({
            map: makeWoodTexture('#b07243', '#6e3f1c', renderer),
            roughness: 0.55,
          }),
        );
        body.scale.set(1.15, 0.72, 1.0);
        body.position.y = 0.95;
        body.castShadow = true;
        instrument.add(body);
        const slot = new THREE.Mesh(
          new THREE.BoxGeometry(1.85, 0.14, 0.95),
          new THREE.MeshBasicMaterial({color: 0x26140a}),
        );
        slot.position.set(0.35, 0.88, 0.55);
        instrument.add(slot);
        scene.add(instrument);
        clickTargets.push(body);
      } else if (isBells) {
        instrument = new THREE.Group();
        const bellMat = new THREE.MeshPhysicalMaterial({
          color: 0xc8e4ff,
          roughness: 0.06,
          metalness: 0.12,
          clearcoat: 1,
          transparent: true,
          opacity: 0.82,
        });
        [[-1.1, 0.65, 523], [0, 0.88, 659], [1.1, 0.58, 784]].forEach(([x, hScale, freq]) => {
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.48, 1.1 * hScale, 32, 1, true), bellMat);
          b.material.side = THREE.DoubleSide;
          b.position.set(x, 0.85 + hScale * 0.35, 0);
          b.userData.bellFreq = freq;
          b.castShadow = true;
          instrument.add(b);
          clickTargets.push(b);
        });
        scene.add(instrument);
      } else {
        const bowlPts = [
          new THREE.Vector2(0.01, 0.0),
          new THREE.Vector2(0.75, 0.0),
          new THREE.Vector2(1.18, 0.35),
          new THREE.Vector2(1.36, 0.92),
          new THREE.Vector2(1.32, 1.32),
          new THREE.Vector2(1.22, 1.32),
          new THREE.Vector2(1.18, 0.9),
          new THREE.Vector2(0.95, 0.35),
          new THREE.Vector2(0.01, 0.14),
        ];
        const mat = isCrystal
          ? new THREE.MeshPhysicalMaterial({
              color: 0xdbe8ff,
              roughness: 0.08,
              metalness: 0.05,
              clearcoat: 1,
              transparent: true,
              opacity: 0.78,
            })
          : new THREE.MeshStandardMaterial({color: 0xc9963b, roughness: 0.28, metalness: 0.88});
        const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 48), mat);
        bowl.position.y = 0.32;
        bowl.castShadow = true;
        bowl.receiveShadow = true;
        scene.add(bowl);
        instrument = bowl;
        clickTargets.push(bowl);
      }

      // Mallet
      const malletGroup = new THREE.Group();
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.11, 1.8, 16),
        new THREE.MeshStandardMaterial({color: 0x6b472a, roughness: 0.65}),
      );
      stick.rotation.z = 0.45;
      stick.position.set(isBells ? 2.1 : 1.65, 1.6, 0);
      stick.castShadow = true;
      malletGroup.add(stick);
      scene.add(malletGroup);

      // Expanding resonance ring
      const ringMat = new THREE.MeshBasicMaterial({
        color: isCrystal || isBells ? 0x99ccff : 0xf2cf7e,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const resRing = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.44, 48), ringMat);
      resRing.rotation.x = -Math.PI / 2;
      resRing.position.y = 1.62;
      scene.add(resRing);

      let vibe = 0;
      let malletSwing = 0;
      let ringT = 1;

      const strike = (obj?: THREE.Object3D) => {
        markStart();
        vibe = 1;
        malletSwing = 1;
        ringT = 0;
        const bellFreq = typeof obj?.userData?.bellFreq === 'number' ? obj.userData.bellFreq : 587;
        if (isWood) playWoodblock(mutedRef.current, 0.92 + Math.random() * 0.2);
        else if (isBells) playSingingBowl(mutedRef.current, bellFreq);
        else if (isCrystal) playSingingBowl(mutedRef.current, 528 + Math.random() * 140);
        else playSingingBowl(mutedRef.current, 216 + Math.random() * 60);
        setCount((c) => {
          const next = c + 1;
          onScoreRef.current(next, 'higher');
          return next;
        });
        setResultText(
          isWood
            ? 'Cốc… âm mõ gỗ trầm ấm lan tỏa.'
            : isBells
              ? `Leng keng… chuông pha lê ngân ở tần số ${bellFreq}Hz.`
              : isCrystal
                ? 'Kính… thanh âm pha lê ngân trong trẻo.'
                : 'Ngân… chuông bát đồng rung vang dịu êm.',
        );
      };

      actionRef.current = () => strike();
      resetRef.current = () => strike();
      onPointerClick = (obj) => strike(obj);

      animUpdate = (dt, elapsed) => {
        vibe = THREE.MathUtils.damp(vibe, 0, 2.2, dt);
        malletSwing = THREE.MathUtils.damp(malletSwing, 0, 6.5, dt);
        instrument.scale.set(1 + Math.sin(elapsed * 42) * vibe * 0.025, 1, 1 - Math.sin(elapsed * 42) * vibe * 0.025);
        malletGroup.rotation.z = malletSwing * 0.28;
        if (ringT < 1) {
          ringT = Math.min(1, ringT + dt * 0.75);
          resRing.scale.setScalar(1 + ringT * 1.4);
          ringMat.opacity = (1 - ringT) * 0.7;
        } else {
          ringMat.opacity = 0;
        }
      };
    }

    // ========================================================
    // MODE: JELLY / MARSHMALLOW / CLOUD (3D Squishy Physics)
    // ========================================================
    else if (config.mode === 'jelly') {
      const isMarsh = config.variant === 'marshmallow';
      const isCloud = config.variant === 'cloud';
      const isSlime = config.variant === 'slime';
      const isBounce = config.variant === 'bounce';
      const isDrip = config.variant === 'drip';
      const isAltColor = config.variant === 'color';

      const dish = new THREE.Mesh(
        new THREE.CylinderGeometry(2.05, 1.55, 0.22, 48),
        new THREE.MeshStandardMaterial({color: 0xfaf8f3, roughness: 0.2, metalness: 0.05}),
      );
      dish.position.y = 0.11;
      dish.receiveShadow = true;
      scene.add(dish);
      scene.add(createContactShadow(2.2, 0.22));

      const baseColor = isMarsh
        ? 0xfaf0e8
        : isCloud
          ? 0xeef5fc
          : isSlime
            ? 0x5ec9a7
            : isBounce
              ? 0x4f8cb5
              : isDrip
                ? 0xb586d6
                : isAltColor
                  ? 0xf2a55c
                  : 0xf27d8b;

      const jellyMat = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        roughness: isMarsh || isCloud ? 0.52 : isBounce ? 0.34 : 0.12,
        clearcoat: isMarsh || isCloud ? 0.1 : 1.0,
        transparent: !isMarsh && !isCloud && !isBounce,
        opacity: isMarsh || isCloud || isBounce ? 1 : 0.86,
      });

      const blobGroup = new THREE.Group();
      blobGroup.position.y = 0.22;
      scene.add(blobGroup);

      if (isCloud) {
        const puffs: Array<[number, number, number, number]> = [
          [0, 0.7, 0, 0.82],
          [-0.68, 0.58, 0.1, 0.6],
          [0.68, 0.58, -0.05, 0.62],
          [0.25, 1.08, 0.12, 0.52],
          [-0.25, 1.02, -0.1, 0.5],
        ];
        puffs.forEach(([x, y, z, r]) => {
          const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), jellyMat);
          m.position.set(x, y, z);
          m.castShadow = true;
          blobGroup.add(m);
          clickTargets.push(m);
        });
      } else if (isMarsh) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.02, 1.35, 36), jellyMat);
        m.position.y = 0.68;
        m.castShadow = true;
        blobGroup.add(m);
        clickTargets.push(m);
      } else if (isBounce) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.95, 32, 24), jellyMat);
        m.position.y = 0.95;
        m.castShadow = true;
        blobGroup.add(m);
        clickTargets.push(m);
      } else if (isSlime) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1.15, 32, 24), jellyMat);
        m.scale.set(1.22, 0.58, 1.15);
        m.position.y = 0.56;
        m.castShadow = true;
        blobGroup.add(m);
        clickTargets.push(m);
      } else if (isDrip) {
        const dome = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.45, 32), jellyMat);
        dome.position.y = 0.72;
        dome.castShadow = true;
        blobGroup.add(dome);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), jellyMat);
        cap.position.y = 1.2;
        blobGroup.add(cap);
        clickTargets.push(dome, cap);
      } else {
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 1.75, 12, 12, 12), jellyMat);
        m.position.y = 0.68;
        m.castShadow = true;
        blobGroup.add(m);
        clickTargets.push(m);
      }

      let sy = 1;
      let vy = 0;
      let hopY = 0;
      let hopV = 0;

      const squish = () => {
        markStart();
        sy = isSlime ? 1.55 : isBounce ? 0.65 : 0.54;
        vy = isSlime ? -4.2 : 5.4;
        if (isBounce) hopV = 6.2;
        playSquish(mutedRef.current, true);
        setCount((c) => {
          const next = c + 1;
          onScoreRef.current(next, 'higher');
          return next;
        });
        setResultText(
          isSlime
            ? 'Kéo giãn slime dẻo quánh thật êm!'
            : isBounce
              ? 'Tưng tưng! Quả bóng cao su nảy cực đã.'
              : isDrip
                ? 'Khối thạch mọng nước rung rinh nhẹ nhàng.'
                : 'Bóp êm ru! Khối 3D đang rung đàn hồi.',
        );
      };

      actionRef.current = squish;
      resetRef.current = () => {
        const palette = [0xf27d8b, 0x8cb5a4, 0xf2cf7e, 0xa892d6, 0x7fb5e0, 0x5ec9a7];
        jellyMat.color.setHex(palette[Math.floor(Math.random() * palette.length)]);
        squish();
      };
      onPointerClick = squish;

      animUpdate = (dt) => {
        const force = (1 - sy) * 140 - vy * 6.5;
        vy += force * dt;
        sy = THREE.MathUtils.clamp(sy + vy * dt, 0.45, 1.65);
        const sxz = 1 / Math.sqrt(sy);
        blobGroup.scale.set(sxz, sy, sxz);
        if (isBounce) {
          hopV -= 15 * dt;
          hopY += hopV * dt;
          if (hopY <= 0) {
            hopY = 0;
            hopV = Math.abs(hopV) > 1.4 ? Math.abs(hopV) * 0.45 : 0;
          }
          blobGroup.position.y = 0.22 + hopY;
        }
      };
    }

    // ========================================================
    // MODE: SOAP / SAND / FOAM / CHALK (3D Cutting Board)
    // ========================================================
    else {
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 0.24, 2.7),
        new THREE.MeshStandardMaterial({
          map: makeWoodTexture('#b88e5e', '#7c5934', renderer),
          roughness: 0.72,
        }),
      );
      board.position.y = 0.12;
      board.receiveShadow = true;
      scene.add(board);
      scene.add(createContactShadow(2.9, 0.26));

      const slabColors =
        config.variant === 'sand'
          ? [0xd9b382, 0xc99c67, 0xe6c89e]
          : config.variant === 'foam'
            ? [0xf2cf7e, 0x8cb5a4, 0xf28b73]
            : config.variant === 'chalk'
              ? [0xf4f2ee, 0xe4dcf4, 0xcfece2]
              : config.variant === 'mint'
                ? [0x7eb8a1, 0xa4d1be, 0x5c947f]
                : config.variant === 'carve'
                  ? [0xe69f92, 0xf2c6be, 0xd98070]
                  : config.variant === 'grid'
                    ? [0x2c3a4b, 0xfaf8f3]
                    : [0xc7b8e6, 0xa392c7, 0xe4dcf4];

      const sliceCount = 8;
      const slices: Array<{mesh: THREE.Mesh; cut: boolean; fallAmt: number}> = [];
      let nextIdx = 0;

      const buildLoaf = () => {
        while (slices.length > 0) {
          const s = slices.pop()!;
          scene.remove(s.mesh);
          s.mesh.geometry.dispose();
        }
        clickTargets.length = 0;
        clickTargets.push(board);
        for (let i = 0; i < sliceCount; i++) {
          const m = new THREE.Mesh(
            new THREE.BoxGeometry(0.32, 1.05, 1.55),
            new THREE.MeshStandardMaterial({
              color: slabColors[i % slabColors.length],
              roughness: config.variant === 'chalk' || config.variant === 'sand' ? 0.92 : 0.45,
            }),
          );
          m.position.set(-1.35 + i * 0.34, 0.76, 0);
          m.castShadow = true;
          m.receiveShadow = true;
          scene.add(m);
          clickTargets.push(m);
          slices.push({mesh: m, cut: false, fallAmt: 0});
        }
        nextIdx = 0;
      };
      buildLoaf();

      // Knife group
      const knifeGroup = new THREE.Group();
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.42, 2.15),
        new THREE.MeshStandardMaterial({color: 0xe6ecf2, roughness: 0.16, metalness: 0.95}),
      );
      blade.position.y = 0;
      blade.castShadow = true;
      knifeGroup.add(blade);
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.2, 0.95),
        new THREE.MeshStandardMaterial({color: 0x3f2e21, roughness: 0.6}),
      );
      handle.position.set(0, 0.1, 1.45);
      knifeGroup.add(handle);
      knifeGroup.position.set(-1.35 + 0.17, 2.1, 0);
      scene.add(knifeGroup);

      let knifeDip = 0;

      const doSlice = () => {
        markStart();
        if (nextIdx >= sliceCount) {
          buildLoaf();
          playSound('click', mutedRef.current);
          setResultText('Đã bày lại khối mới trên thớt. Cắt tiếp nào!');
          return;
        }
        const s = slices[nextIdx];
        s.cut = true;
        nextIdx += 1;
        knifeDip = 1;
        playSoapSlice(mutedRef.current);
        setCount((c) => {
          const next = c + 1;
          onScoreRef.current(next, 'higher');
          return next;
        });
        setResultText(`Đã cắt ${nextIdx}/${sliceCount} lát gọn gàng.`);
      };

      actionRef.current = doSlice;
      resetRef.current = () => {
        buildLoaf();
        playSound('click', mutedRef.current);
        setResultText('Đã đặt khối mới lên thớt.');
      };
      onPointerClick = doSlice;

      animUpdate = (dt) => {
        knifeDip = THREE.MathUtils.damp(knifeDip, 0, 8, dt);
        const kx = -1.35 + Math.min(sliceCount - 1, nextIdx) * 0.34 - 0.16;
        knifeGroup.position.x = THREE.MathUtils.damp(knifeGroup.position.x, kx, 10, dt);
        knifeGroup.position.y = THREE.MathUtils.lerp(2.05, 0.68, knifeDip);
        slices.forEach((s) => {
          if (s.cut) {
            s.fallAmt = THREE.MathUtils.damp(s.fallAmt, 1, 5.5, dt);
            s.mesh.rotation.z = s.fallAmt * 1.42;
            s.mesh.position.x -= dt * (1 - s.fallAmt) * 0.9;
            s.mesh.position.y = THREE.MathUtils.lerp(0.76, 0.4, s.fallAmt);
          }
        });
      };
    }

    // ========================================================
    // Shared pointer raycasting & render loop
    // ========================================================
    let downX = 0;
    let downY = 0;
    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return; // dragged to orbit
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickTargets, false);
      if (hits.length > 0) {
        onPointerClick(hits[0].object);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        studio.resize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    ro.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      controls.update();
      animUpdate(dt, elapsed);
      renderer.render(scene, camera);
      frameId = scheduleNext(tick);
    };
    frameId = scheduleNext(tick);

    return () => {
      disposed = true;
      timers.forEach((id) => window.clearTimeout(id));
      cancelFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      studio.dispose();
    };
  }, [config.mode, config.variant]);

  const primaryLabel: Record<string, string> = {
    box: 'Mở ngẫu nhiên',
    dice: 'Tung xúc xắc',
    coin: 'Tung đồng xu',
    egg: 'Tách / Đổi trứng',
    planet: 'Tạo hành tinh mới',
    cube: 'Xoay khối 3D',
    hat: 'Rút phép thuật',
    wheel: 'Quay vòng quay',
    bottle: 'Xoay chai',
    arrow: 'Quay mũi tên',
    pebble: 'Thả thêm sỏi',
    blocks: 'Xếp thêm khối',
    bowl: config.variant === 'wood' ? 'Gõ mõ gỗ' : 'Gõ chuông vang',
    jelly: 'Bóp đàn hồi',
    soap: 'Cắt một lát',
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-ink-muted">
        <span>{config.label || 'Chế độ 3D'} · Kéo chuột xoay góc nhìn</span>
        <span>
          Lượt tương tác: <strong className="text-ink">{count}</strong>
        </span>
      </div>

      <div
        ref={mountRef}
        className="w-full aspect-[16/10] min-h-[280px] sm:min-h-[340px] rounded-xl overflow-hidden border border-hairline bg-surface-muted select-none cursor-grab active:cursor-grabbing"
      />

      <p className="text-sm text-ink text-center font-medium min-h-[1.4rem]">{resultText}</p>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {config.mode === 'dice' && config.variant !== 'symbol' && (
          <div className="flex items-center gap-1 mr-1">
            {[1, 2, 3].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setDiceQty(q);
                  actionRef.current?.();
                }}
                className={`px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  diceQty === q
                    ? 'bg-ink text-surface border-ink'
                    : 'bg-surface text-ink border-hairline hover:bg-surface-muted'
                }`}
              >
                {q} viên
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => actionRef.current?.()}
          className="px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer transition-colors"
        >
          {primaryLabel[config.mode] || 'Tương tác 3D'}
        </button>

        {(config.mode === 'box' ||
          config.mode === 'pebble' ||
          config.mode === 'blocks' ||
          config.mode === 'soap' ||
          config.mode === 'jelly') && (
          <button
            type="button"
            onClick={() => resetRef.current?.()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-ink text-sm font-medium cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {config.mode === 'jelly' ? 'Đổi màu' : 'Làm mới'}
          </button>
        )}
      </div>
    </div>
  );
}
