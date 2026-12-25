import {useCallback, useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../lib/sound';
import {createContactShadow, createStudioScene} from '../lib/threeSetup';
import type {GameState, MiniGameProps} from '../types';

const MILESTONES: Array<[number, string]> = [
  [0, 'Sẵn sàng chưa? Đừng hỏi bấm để làm gì.'],
  [5, 'Ừ, bấm tiếp đi, chưa có gì đâu.'],
  [15, 'Ngón tay bắt đầu ấm lên rồi đấy.'],
  [30, 'Cái nút này không trả lương đâu nhé.'],
  [50, 'Khoan... bạn rảnh thật sự hả?'],
  [75, 'Cái nút 3D sắp lún xuống bàn luôn rồi.'],
  [100, 'Chúc mừng đạt 100! Vẫn không có quà gì.'],
  [140, 'Ủa sao chưa đi uống nước nữa?'],
  [180, 'Tốc độ xứng đáng giải vô địch vô tri.'],
];

const DODGE_QUOTES = ['Nút chạy rồi!', 'Chậm tí nha!', 'Hụt chưa?', 'Đố bắt được!'];

export function UselessButtonGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<'challenge' | 'zen'>('challenge');
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [count, setCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [comment, setComment] = useState(MILESTONES[0][1]);
  const [recentTimes, setRecentTimes] = useState<number[]>([]);

  const countRef = useRef(0);
  const gameStateRef = useRef<GameState>('TITLE_MENU');
  const modeRef = useRef<'challenge' | 'zen'>('challenge');
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);

  countRef.current = count;
  gameStateRef.current = gameState;
  modeRef.current = mode;
  mutedRef.current = muted;
  onScoreRef.current = onScore;

  const animRef = useRef<{
    pressDepth: number;
    targetX: number;
    targetZ: number;
  }>({pressDepth: 0, targetX: 0, targetZ: 0});

  const getMilestoneComment = (val: number) => {
    let text = MILESTONES[0][1];
    for (const [threshold, message] of MILESTONES) {
      if (val >= threshold) text = message;
    }
    return text;
  };

  const triggerPress = useCallback(() => {
    if (gameStateRef.current !== 'PLAYING') return;
    const nextCount = countRef.current + 1;
    setCount(nextCount);
    animRef.current.pressDepth = 1;

    const now = performance.now();
    setRecentTimes((prev) => [...prev.filter((t) => now - t < 1500), now]);

    playSound(nextCount % 25 === 0 ? 'combo' : 'pop', mutedRef.current);

    if (nextCount > 12 && nextCount % 19 === 0) {
      animRef.current.targetX = (Math.random() - 0.5) * 2.2;
      animRef.current.targetZ = (Math.random() - 0.5) * 1.1;
      setComment(DODGE_QUOTES[Math.floor(Math.random() * DODGE_QUOTES.length)]);
    } else {
      if (nextCount % 19 === 3) {
        animRef.current.targetX = 0;
        animRef.current.targetZ = 0;
      }
      setComment(getMilestoneComment(nextCount));
    }

    if (modeRef.current === 'zen') {
      onScoreRef.current(nextCount, 'higher');
    }
  }, []);

  const triggerPressRef = useRef(triggerPress);
  triggerPressRef.current = triggerPress;

  const startGame = useCallback(
    (selectedMode: 'challenge' | 'zen') => {
      setMode(selectedMode);
      setCount(0);
      setTimeLeft(30);
      animRef.current = {pressDepth: 0, targetX: 0, targetZ: 0};
      setComment(
        selectedMode === 'challenge'
          ? '30 giây bắt đầu! Nhấn vào nút đỏ 3D.'
          : 'Chế độ thư giãn: bấm tới khi chán.',
      );
      setRecentTimes([]);
      setGameState('PLAYING');
      onPlayStart();
      playSound('click', muted);
    },
    [muted, onPlayStart],
  );

  // Timer in challenge mode
  useEffect(() => {
    if (gameState !== 'PLAYING' || mode !== 'challenge') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setGameState('GAME_OVER');
          onScoreRef.current(countRef.current, 'higher');
          playSound('win', mutedRef.current);
          return 0;
        }
        if (prev <= 6) playSound('tick', mutedRef.current);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameState, mode]);

  // Space bar support
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        triggerPress();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, triggerPress]);

  // Three.js 3D arcade button scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0xefeae0,
      fogNear: 12,
      fogFar: 26,
      cameraPos: [0, 3.6, 5.2],
      fov: 38,
      shadowSize: 4,
    });
    const {scene, camera, renderer} = studio;
    camera.lookAt(0, 0.35, 0);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(9, 48),
      new THREE.MeshStandardMaterial({color: 0xe6e1d5, roughness: 0.92}),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const btnGroup = new THREE.Group();
    scene.add(btnGroup);
    btnGroup.add(createContactShadow(1.8, 0.25));

    // Console pedestal box
    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.56, 2.2),
      new THREE.MeshStandardMaterial({color: 0xf6f3eb, roughness: 0.38, metalness: 0.05}),
    );
    pedestal.position.y = 0.28;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    btnGroup.add(pedestal);

    // Charcoal bezel ring
    const bezel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.96, 1.04, 0.18, 40),
      new THREE.MeshStandardMaterial({color: 0x262624, roughness: 0.35, metalness: 0.3}),
    );
    bezel.position.y = 0.62;
    bezel.castShadow = true;
    btnGroup.add(bezel);

    // Glossy coral-red plunger dome
    const plungerGroup = new THREE.Group();
    plungerGroup.position.y = 0.72;
    btnGroup.add(plungerGroup);

    const redMat = new THREE.MeshPhysicalMaterial({
      color: 0xe04626,
      roughness: 0.18,
      metalness: 0.05,
      clearcoat: 0.8,
      clearcoatRoughness: 0.15,
    });
    const plungerCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.8, 0.34, 40), redMat);
    plungerCyl.position.y = 0.17;
    plungerCyl.castShadow = true;
    plungerGroup.add(plungerCyl);

    const plungerTop = new THREE.Mesh(new THREE.SphereGeometry(0.78, 36, 18), redMat);
    plungerTop.scale.set(1, 0.24, 1);
    plungerTop.position.y = 0.33;
    plungerTop.castShadow = true;
    plungerGroup.add(plungerTop);

    // Raycast click on plunger
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      if (gameStateRef.current !== 'PLAYING') return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([plungerCyl, plungerTop, bezel, pedestal], false);
      if (hits.length > 0) {
        triggerPressRef.current();
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    let lastTime = performance.now();
    let frameId = 0;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const anim = animRef.current;
      anim.pressDepth = THREE.MathUtils.damp(anim.pressDepth, 0, 14, dt);
      plungerGroup.position.y = 0.72 - anim.pressDepth * 0.24;

      btnGroup.position.x = THREE.MathUtils.damp(btnGroup.position.x, anim.targetX, 7, dt);
      btnGroup.position.z = THREE.MathUtils.damp(btnGroup.position.z, anim.targetZ, 7, dt);

      // Gentle camera sway when on title menu
      camera.position.x = Math.sin(now * 0.0007) * 0.38;
      camera.lookAt(0, 0.45, 0);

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
      studio.dispose();
    };
  }, []);

  const cps = (recentTimes.length / 1.5).toFixed(1);

  return (
    <div className="relative w-full h-[62vh] min-h-[410px] rounded-xl overflow-hidden border border-hairline bg-[#efeae0] select-none">
      <div ref={mountRef} className="w-full h-full cursor-pointer" />

      {gameState === 'PLAYING' && (
        <>
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between text-xs">
            <div className="px-3 py-1.5 rounded-lg bg-[#faf8f3]/95 border border-hairline font-mono tabular-nums text-ink">
              Bấm: <strong className="text-base">{count.toLocaleString('vi-VN')}</strong> · {cps}/giây
            </div>
            <div
              className={`px-3 py-1.5 rounded-lg border font-mono tabular-nums ${
                mode === 'challenge' && timeLeft <= 5
                  ? 'bg-[#fdece8] border-accent text-accent font-semibold'
                  : 'bg-[#faf8f3]/95 border-hairline text-ink'
              }`}
            >
              {mode === 'challenge' ? `${timeLeft}s` : 'Vô hạn'}
            </div>
          </div>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[92%] flex items-center gap-3 px-4 py-2 rounded-xl bg-[#faf8f3]/95 border border-hairline text-xs sm:text-sm">
            <span className="font-medium text-ink">{comment}</span>
            {mode === 'zen' && (
              <button
                type="button"
                onClick={() => setGameState('TITLE_MENU')}
                className="text-xs underline underline-offset-4 text-ink-muted hover:text-ink cursor-pointer whitespace-nowrap"
              >
                Đổi chế độ
              </button>
            )}
          </div>
        </>
      )}

      {gameState === 'TITLE_MENU' && (
        <div className="absolute inset-0 bg-[#f6f4ef]/82 flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl font-bold text-ink mb-2">Bấm Nút Vô Tri 3D</h3>
          <p className="text-sm text-ink-muted max-w-md mb-6 leading-relaxed">
            Một cái nút đỏ bóng loáng 3D hoàn toàn vô nghĩa. Càng bấm càng cuốn, thỉnh thoảng nó còn tự trượt né tay bạn.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => startGame('challenge')}
              className="px-6 py-3 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer whitespace-nowrap"
            >
              Thử thách 30 giây
            </button>
            <button
              type="button"
              onClick={() => startGame('zen')}
              className="px-6 py-3 rounded-lg bg-surface border border-hairline hover:bg-surface-muted text-ink font-semibold cursor-pointer whitespace-nowrap"
            >
              Chế độ vô hạn
            </button>
          </div>
          {highScore !== undefined && highScore > 0 && (
            <p className="mt-5 text-sm text-ink-muted tabular-nums">
              Kỷ lục: <strong className="font-mono text-ink">{highScore.toLocaleString('vi-VN')} lần</strong>
            </p>
          )}
        </div>
      )}

      {gameState === 'GAME_OVER' && (
        <div className="absolute inset-0 bg-[#f6f4ef]/90 flex flex-col items-center justify-center p-6 text-center animate-pop-in">
          <p className="text-sm text-ink-muted mb-1">Hết giờ 30 giây</p>
          <p className="font-mono text-5xl font-semibold text-ink tabular-nums mb-2">
            {count.toLocaleString('vi-VN')}
          </p>
          <p className="text-sm text-ink-muted mb-6">
            {count >= 120
              ? 'Tay bạn nhanh hơn cả wifi nhà hàng xóm.'
              : count >= 70
                ? 'Rất ra gì đấy, nhưng vẫn hoàn toàn vô tri.'
                : 'Thư giãn nhẹ nhàng thế là vừa đẹp rồi.'}
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => startGame('challenge')}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Chơi lại
            </button>
            <button
              type="button"
              onClick={() => setGameState('TITLE_MENU')}
              className="px-4 py-2.5 rounded-lg bg-surface border border-hairline text-ink text-sm font-medium cursor-pointer"
            >
              Đổi chế độ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
