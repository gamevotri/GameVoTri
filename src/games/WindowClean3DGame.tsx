import {useCallback, useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {RotateCcw} from 'lucide-react';
import {playSound} from '../lib/sound';
import {createStudioScene} from '../lib/threeSetup';
import type {MiniGameProps} from '../types';

const DIRT_SIZE = 256;

function paintDirtyGlass(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, DIRT_SIZE, DIRT_SIZE);
  // Base dusty fog film
  ctx.fillStyle = 'rgba(138, 126, 108, 0.88)';
  ctx.fillRect(0, 0, DIRT_SIZE, DIRT_SIZE);

  // Random mud/rain blotches
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * DIRT_SIZE;
    const y = Math.random() * DIRT_SIZE;
    const r = 10 + Math.random() * 28;
    ctx.fillStyle = `rgba(${102 + Math.floor(Math.random() * 35)}, ${90 + Math.floor(Math.random() * 30)}, ${70 + Math.floor(Math.random() * 25)}, ${0.4 + Math.random() * 0.4})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rain streaks
  for (let i = 0; i < 20; i++) {
    const x = Math.random() * DIRT_SIZE;
    ctx.fillStyle = 'rgba(92, 82, 66, 0.35)';
    ctx.fillRect(x, 0, 2 + Math.random() * 3, DIRT_SIZE);
  }
}

function measureCleanPercent(canvas: HTMLCanvasElement): number {
  const ctx = canvas.getContext('2d')!;
  const data = ctx.getImageData(0, 0, DIRT_SIZE, DIRT_SIZE).data;
  let clearCount = 0;
  const total = DIRT_SIZE * DIRT_SIZE;
  for (let i = 3; i < data.length; i += 16) {
    if (data[i] < 40) clearCount++;
  }
  return Math.min(100, Math.round((clearCount / (total / 4)) * 100));
}

export function WindowClean3DGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [cleanPct, setCleanPct] = useState(0);
  const [windowsDone, setWindowsDone] = useState(0);
  const [tool, setTool] = useState<'sponge' | 'squeegee'>('sponge');
  const [allClean, setAllClean] = useState(false);

  const dirtCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dirtTexRef = useRef<THREE.CanvasTexture | null>(null);
  const toolRef = useRef(tool);
  const mutedRef = useRef(muted);
  const onPlayStartRef = useRef(onPlayStart);
  const onScoreRef = useRef(onScore);
  const doneRef = useRef(false);
  const startedRef = useRef(false);

  toolRef.current = tool;
  mutedRef.current = muted;
  onPlayStartRef.current = onPlayStart;
  onScoreRef.current = onScore;

  const resetWindow = useCallback(() => {
    const canvas = dirtCanvasRef.current;
    if (!canvas) return;
    paintDirtyGlass(canvas);
    if (dirtTexRef.current) dirtTexRef.current.needsUpdate = true;
    doneRef.current = false;
    setCleanPct(0);
    setAllClean(false);
    playSound('click', mutedRef.current);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0xdcecf2,
      fogNear: 18,
      fogFar: 40,
      cameraPos: [0, 0.15, 5.2],
      fov: 42,
      shadowSize: 6,
    });
    const {scene, camera, renderer} = studio;

    // Outdoor sky backdrop behind window
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 512;
    skyCanvas.height = 512;
    const sctx = skyCanvas.getContext('2d')!;
    const grad = sctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#6bb8e8');
    grad.addColorStop(0.55, '#bde3f5');
    grad.addColorStop(1, '#f5ecd7');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 512, 512);
    // Sun
    sctx.fillStyle = '#ffd966';
    sctx.beginPath();
    sctx.arc(385, 118, 46, 0, Math.PI * 2);
    sctx.fill();
    // Fluffy clouds
    sctx.fillStyle = '#ffffff';
    for (const [cx, cy, r] of [[120, 140, 32], [154, 145, 26], [92, 152, 24], [280, 200, 28], [312, 205, 22]]) {
      sctx.beginPath();
      sctx.arc(cx, cy, r, 0, Math.PI * 2);
      sctx.fill();
    }
    // Distant hills
    sctx.fillStyle = '#5c9c78';
    sctx.beginPath();
    sctx.moveTo(0, 512);
    sctx.lineTo(0, 350);
    sctx.quadraticCurveTo(140, 260, 280, 360);
    sctx.quadraticCurveTo(410, 290, 512, 340);
    sctx.lineTo(512, 512);
    sctx.closePath();
    sctx.fill();
    // Cozy tiny distant houses
    sctx.fillStyle = '#e04626';
    sctx.fillRect(150, 336, 26, 22);
    sctx.fillStyle = '#faf8f3';
    sctx.fillRect(184, 342, 22, 16);

    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const viewMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.1, 3.1),
      new THREE.MeshBasicMaterial({map: skyTex}),
    );
    viewMesh.position.z = -0.35;
    scene.add(viewMesh);

    // Dirt / Fog Glass CanvasTexture
    const dirtCanvas = document.createElement('canvas');
    dirtCanvas.width = DIRT_SIZE;
    dirtCanvas.height = DIRT_SIZE;
    paintDirtyGlass(dirtCanvas);
    dirtCanvasRef.current = dirtCanvas;

    const dirtTex = new THREE.CanvasTexture(dirtCanvas);
    dirtTex.colorSpace = THREE.SRGBColorSpace;
    dirtTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    dirtTexRef.current = dirtTex;

    const glassPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 2.8),
      new THREE.MeshStandardMaterial({
        map: dirtTex,
        transparent: true,
        roughness: 0.25,
        metalness: 0.05,
        depthWrite: false,
      }),
    );
    glassPlane.position.z = 0.02;
    scene.add(glassPlane);

    // Subtle glass sheen border
    const frameMat = new THREE.MeshStandardMaterial({color: 0x8b6745, roughness: 0.52, metalness: 0.05});
    const sillMat = new THREE.MeshStandardMaterial({color: 0x6f5136, roughness: 0.58, metalness: 0.05});

    // 4 frame bars + center muntins + deep sill
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.28, 0.42), frameMat);
    topBar.position.set(0, 1.54, 0.05);
    topBar.castShadow = true;
    scene.add(topBar);

    const botBar = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.24, 0.68), sillMat);
    botBar.position.set(0, -1.52, 0.16);
    botBar.receiveShadow = true;
    scene.add(botBar);

    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 0.42), frameMat);
    leftBar.position.set(-2.04, 0, 0.05);
    scene.add(leftBar);

    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 0.42), frameMat);
    rightBar.position.set(2.04, 0, 0.05);
    scene.add(rightBar);

    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.9, 0.2), frameMat);
    vBar.position.set(0, 0, 0.06);
    scene.add(vBar);

    const hBar = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.1, 0.2), frameMat);
    hBar.position.set(0, 0, 0.06);
    scene.add(hBar);

    // 3D Sponge & Squeegee tool cursor
    const spongeGroup = new THREE.Group();
    const spongeBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.36, 0.16),
      new THREE.MeshStandardMaterial({color: 0xf2c14e, roughness: 0.85, metalness: 0}),
    );
    const spongeTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.36, 0.07),
      new THREE.MeshStandardMaterial({color: 0x2d6a54, roughness: 0.9, metalness: 0}),
    );
    spongeTop.position.z = 0.11;
    spongeGroup.add(spongeBody, spongeTop);
    spongeGroup.position.set(0, 0, 0.22);
    spongeGroup.visible = false;
    scene.add(spongeGroup);

    // Surrounding wall frame
    const wallMat = new THREE.MeshStandardMaterial({color: 0xefeae0, roughness: 0.92});
    const wallTop = new THREE.Mesh(new THREE.PlaneGeometry(18, 6), wallMat);
    wallTop.position.set(0, 4.65, -0.05);
    scene.add(wallTop);
    const wallBot = new THREE.Mesh(new THREE.PlaneGeometry(18, 6), wallMat);
    wallBot.position.set(0, -4.6, -0.05);
    scene.add(wallBot);
    const wallL = new THREE.Mesh(new THREE.PlaneGeometry(7, 12), wallMat);
    wallL.position.set(-5.65, 0, -0.05);
    scene.add(wallL);
    const wallR = new THREE.Mesh(new THREE.PlaneGeometry(7, 12), wallMat);
    wallR.position.set(5.65, 0, -0.05);
    scene.add(wallR);

    // Raycasting scrub interaction
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isScrubbing = false;
    let lastSoundTime = 0;
    let lastPctCheck = 0;

    const scrubAtEvent = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(glassPlane);
      if (hits.length === 0) {
        spongeGroup.visible = false;
        return;
      }

      const hit = hits[0];
      spongeGroup.visible = true;
      spongeGroup.position.set(hit.point.x, hit.point.y, 0.22);
      spongeGroup.rotation.z = isScrubbing ? Math.sin(performance.now() * 0.025) * 0.14 : 0;

      if (!isScrubbing || !hit.uv) return;
      if (!startedRef.current) {
        startedRef.current = true;
        onPlayStartRef.current();
      }

      const cx = hit.uv.x * DIRT_SIZE;
      const cy = (1 - hit.uv.y) * DIRT_SIZE;
      const dctx = dirtCanvas.getContext('2d')!;
      dctx.save();
      dctx.globalCompositeOperation = 'destination-out';
      if (toolRef.current === 'squeegee') {
        dctx.fillRect(cx - 32, cy - 12, 64, 24);
      } else {
        const g = dctx.createRadialGradient(cx, cy, 4, cx, cy, 26);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        dctx.fillStyle = g;
        dctx.beginPath();
        dctx.arc(cx, cy, 26, 0, Math.PI * 2);
        dctx.fill();
      }
      dctx.restore();
      dirtTex.needsUpdate = true;

      const now = performance.now();
      if (now - lastSoundTime > 120) {
        lastSoundTime = now;
        playSound('tick', mutedRef.current);
      }
      if (now - lastPctCheck > 180) {
        lastPctCheck = now;
        const pct = measureCleanPercent(dirtCanvas);
        setCleanPct(pct);
        if (pct >= 93 && !doneRef.current) {
          doneRef.current = true;
          dctx.clearRect(0, 0, DIRT_SIZE, DIRT_SIZE);
          dirtTex.needsUpdate = true;
          setCleanPct(100);
          setAllClean(true);
          setWindowsDone((w) => {
            const next = w + 1;
            onScoreRef.current(next, 'higher');
            return next;
          });
          playSound('win', mutedRef.current);
        }
      }
    };

    const onDown = (e: PointerEvent) => {
      isScrubbing = true;
      scrubAtEvent(e.clientX, e.clientY);
    };
    const onMove = (e: PointerEvent) => {
      scrubAtEvent(e.clientX, e.clientY);
    };
    const onUp = () => {
      isScrubbing = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    let frameId = 0;
    const tick = () => {
      // Gentle idle sway for sunlit living feel
      camera.position.x = Math.sin(performance.now() * 0.0005) * 0.14;
      camera.lookAt(0, 0, 0);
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
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      studio.cancelFrame(frameId);
      skyTex.dispose();
      dirtTex.dispose();
      studio.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-[64vh] min-h-[420px] rounded-xl overflow-hidden border border-hairline bg-[#dcecf2] select-none touch-none">
      <div ref={mountRef} className="w-full h-full cursor-none" />

      <div className="pointer-events-none absolute top-3 left-3 px-3 py-2 rounded-lg bg-[#faf8f3]/95 border border-hairline text-xs">
        <p className="font-semibold text-ink tabular-nums">Đã lau sạch: {cleanPct}%</p>
        <p className="text-ink-muted">
          {allClean ? 'Sáng bóng như gương!' : 'Giữ chuột hoặc ngón tay chà lên kính.'}
        </p>
      </div>

      {windowsDone > 0 && (
        <div className="pointer-events-none absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-[#faf8f3]/95 border border-hairline text-xs font-mono tabular-nums text-ink">
          Cửa đã lau: {windowsDone}
        </div>
      )}

      {/* Bottom control dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 p-1.5 rounded-xl bg-[#faf8f3]/95 border border-hairline">
        <button
          type="button"
          onClick={() => setTool('sponge')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
            tool === 'sponge' ? 'bg-accent text-white' : 'text-ink hover:bg-surface-muted'
          }`}
        >
          Miếng bọt biển
        </button>
        <button
          type="button"
          onClick={() => setTool('squeegee')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
            tool === 'squeegee' ? 'bg-accent text-white' : 'text-ink hover:bg-surface-muted'
          }`}
        >
          Cây gạt nước
        </button>
        <button
          type="button"
          onClick={resetWindow}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface border border-hairline text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Cửa bẩn mới
        </button>
      </div>
    </div>
  );
}
