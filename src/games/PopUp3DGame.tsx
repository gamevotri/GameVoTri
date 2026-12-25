import {useCallback, useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../lib/sound';
import {createStudioScene} from '../lib/threeSetup';
import type {GameState, MiniGameProps} from '../types';

const POPUP_TITLES = [
  'Bạn trúng cái nịt!',
  'Pin còn 1%!',
  'Họp gấp ngay bây giờ',
  'Đừng nhấn nút X!',
  'Update 99% rồi...',
  'Quảng cáo không tắt được',
  'Ai đó đang gõ...',
  'Trà sữa giảm giá!',
  'Lỗi 404: Không có lương',
  'Bạn ngủ quên chưa?',
];

const MAX_POPUPS = 9;

interface PopupEntry {
  id: number;
  group: THREE.Group;
  closeMesh: THREE.Mesh;
  targetScale: number;
  currentScale: number;
  createdAt: number;
}

function makePopupTexture(title: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 190;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#faf8f3';
  ctx.fillRect(0, 0, 320, 190);

  // Title bar
  ctx.fillStyle = '#2c3a4b';
  ctx.fillRect(0, 0, 320, 44);

  // Little close button visual hint (top right)
  ctx.fillStyle = '#e04626';
  ctx.fillRect(274, 8, 34, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('×', 291, 22);

  // Title text
  ctx.fillStyle = '#1a1917';
  ctx.font = '700 22px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 160, 108);

  // Fake OK button
  ctx.fillStyle = '#ece9e1';
  ctx.fillRect(108, 138, 104, 30);
  ctx.strokeStyle = '#1a1917';
  ctx.lineWidth = 2;
  ctx.strokeRect(108, 138, 104, 30);
  ctx.fillStyle = '#1a1917';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('Bỏ qua', 160, 154);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function PopUp3DGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [closedCount, setClosedCount] = useState(0);
  const [openCount, setOpenCount] = useState(0);

  const gameStateRef = useRef<GameState>('TITLE_MENU');
  const closedRef = useRef(0);
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const apiRef = useRef<{start: () => void; clearAll: () => void} | null>(null);

  gameStateRef.current = gameState;
  closedRef.current = closedCount;
  mutedRef.current = muted;
  onScoreRef.current = onScore;

  const handleStart = useCallback(() => {
    setClosedCount(0);
    setOpenCount(0);
    setGameState('PLAYING');
    gameStateRef.current = 'PLAYING';
    onPlayStart();
    playSound('click', mutedRef.current);
    apiRef.current?.start();
  }, [onPlayStart]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0xe6e4dc,
      fogNear: 12,
      fogFar: 28,
      cameraPos: [0, 0.2, 6.2],
      fov: 45,
      shadowSize: 6,
    });
    const {scene, camera, renderer} = studio;

    // Subtle floating grid desk behind windows
    const deskBg = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 12),
      new THREE.MeshStandardMaterial({color: 0xdedbd1, roughness: 0.9}),
    );
    deskBg.position.z = -1.8;
    deskBg.receiveShadow = true;
    scene.add(deskBg);

    const popups: PopupEntry[] = [];
    let nextId = 1;
    let spawnTimer = 0;

    const bodyGeo = new THREE.BoxGeometry(1.9, 1.12, 0.08);
    const frameMat = new THREE.MeshStandardMaterial({color: 0x1a1917, roughness: 0.45, metalness: 0.1});
    const closeGeo = new THREE.BoxGeometry(0.42, 0.34, 0.14);
    const closeMat = new THREE.MeshBasicMaterial({color: 0xe04626, transparent: true, opacity: 0.01});

    const removePopup = (entry: PopupEntry) => {
      scene.remove(entry.group);
      const faceMesh = entry.group.children.find((ch) => (ch as THREE.Mesh).material && ch.userData.isFace) as THREE.Mesh | undefined;
      if (faceMesh) {
        const m = faceMesh.material as THREE.MeshBasicMaterial;
        m.map?.dispose();
        m.dispose();
        faceMesh.geometry.dispose();
      }
    };

    const clearAll = () => {
      while (popups.length > 0) {
        const p = popups.pop()!;
        removePopup(p);
      }
      setOpenCount(0);
    };

    const spawnPopup = () => {
      const title = POPUP_TITLES[Math.floor(Math.random() * POPUP_TITLES.length)];
      const tex = makePopupTexture(title);

      const group = new THREE.Group();
      const box = new THREE.Mesh(bodyGeo, frameMat);
      box.castShadow = true;
      group.add(box);

      const faceMat = new THREE.MeshBasicMaterial({map: tex});
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.06), faceMat);
      face.position.z = 0.044;
      face.userData.isFace = true;
      group.add(face);

      // Generous invisible hit proxy on the X button (and also allow clicking the window)
      const closeMesh = new THREE.Mesh(closeGeo, closeMat);
      closeMesh.position.set(0.76, 0.38, 0.06);
      closeMesh.userData.popupId = nextId;
      group.add(closeMesh);

      const zLayer = Math.min(1.4, -0.4 + popups.length * 0.16);
      group.position.set(
        (Math.random() - 0.5) * 4.4,
        (Math.random() - 0.5) * 2.2,
        zLayer,
      );
      group.rotation.set((Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.06);
      group.scale.setScalar(0.01);

      scene.add(group);
      popups.push({
        id: nextId++,
        group,
        closeMesh,
        targetScale: 1,
        currentScale: 0.01,
        createdAt: performance.now(),
      });
      setOpenCount(popups.length);
      playSound('pop', mutedRef.current);

      if (popups.length >= MAX_POPUPS) {
        gameStateRef.current = 'GAME_OVER';
        setGameState('GAME_OVER');
        onScoreRef.current(closedRef.current, 'higher');
        playSound('error', mutedRef.current);
      }
    };

    apiRef.current = {
      start: () => {
        clearAll();
        spawnTimer = 0.2;
        spawnPopup();
        spawnPopup();
      },
      clearAll,
    };

    // Raycast click to close X
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      if (gameStateRef.current !== 'PLAYING') return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const targets = popups.map((p) => p.closeMesh);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.popupId as number;
        const idx = popups.findIndex((p) => p.id === hitId);
        if (idx >= 0) {
          const [removed] = popups.splice(idx, 1);
          removePopup(removed);
          setOpenCount(popups.length);
          setClosedCount((c) => c + 1);
          playSound('combo', mutedRef.current);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    let lastTime = performance.now();
    let frameId = 0;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (gameStateRef.current === 'PLAYING') {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnPopup();
          const pace = Math.max(0.62, 1.48 - closedRef.current * 0.025);
          spawnTimer = pace;
        }
      }

      for (const p of popups) {
        p.currentScale = THREE.MathUtils.damp(p.currentScale, p.targetScale, 12, dt);
        p.group.scale.setScalar(p.currentScale);
      }

      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };
    frameId = studio.scheduleNext(tick);

    const onResize = () => {
      studio.resize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      studio.cancelFrame(frameId);
      clearAll();
      bodyGeo.dispose();
      closeGeo.dispose();
      studio.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-[64vh] min-h-[420px] rounded-xl overflow-hidden border border-hairline bg-[#e6e4dc] select-none">
      <div ref={mountRef} className="w-full h-full cursor-pointer" />

      {gameState === 'PLAYING' && (
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-[#faf8f3]/95 border border-hairline font-mono tabular-nums text-ink">
            Đã đóng: <strong>{closedCount}</strong>
          </div>
          <div
            className={`px-3 py-1.5 rounded-lg border font-mono tabular-nums ${
              openCount >= MAX_POPUPS - 2
                ? 'bg-[#fdece8] border-accent text-accent font-semibold'
                : 'bg-[#faf8f3]/95 border-hairline text-ink'
            }`}
          >
            Đang mở: {openCount}/{MAX_POPUPS}
          </div>
        </div>
      )}

      {gameState === 'TITLE_MENU' && (
        <div className="absolute inset-0 bg-[#f6f4ef]/90 flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl font-bold text-ink mb-2">Pop Up 3D</h3>
          <p className="text-sm text-ink-muted max-w-md mb-6 leading-relaxed">
            Hàng loạt cửa sổ thông báo 3D vô tri liên tục bật lên. Hãy nhấn đúng nút <strong>× đỏ</strong> ở góc phải để đóng hết trước khi tràn màn hình ({MAX_POPUPS} cửa sổ)!
          </p>
          <button
            type="button"
            onClick={handleStart}
            className="px-7 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
          >
            Bắt đầu đóng
          </button>
          {highScore !== undefined && highScore > 0 && (
            <p className="mt-5 text-sm text-ink-muted tabular-nums">
              Kỷ lục: <strong className="font-mono text-ink">{highScore} cửa sổ</strong>
            </p>
          )}
        </div>
      )}

      {gameState === 'GAME_OVER' && (
        <div className="absolute inset-0 bg-[#f6f4ef]/92 flex flex-col items-center justify-center p-6 text-center animate-pop-in">
          <p className="text-sm text-ink-muted mb-1">Quảng cáo tràn màn hình rồi!</p>
          <p className="font-mono text-5xl font-semibold text-ink tabular-nums mb-5">
            {closedCount}
          </p>
          <button
            type="button"
            onClick={handleStart}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Chơi lại
          </button>
        </div>
      )}
    </div>
  );
}
