import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw} from 'lucide-react';
import * as THREE from 'three';
import {playSound} from '../lib/sound';
import {ShakeController} from '../lib/gameFx';
import {createContactShadow, createGrassCheckerTexture, createStudioScene, createWoodTexture} from '../lib/threeSetup';
import type {MiniGameProps} from '../types';

const GRID = 16;
const CELL = 0.56;
const ARENA_SIZE = GRID * CELL;

type Point = {x: number; y: number};
type Dir = {x: number; y: number};
type Status = 'idle' | 'playing' | 'gameover';

function cellToWorld(cx: number, cy: number): [number, number] {
  return [(cx - (GRID - 1) / 2) * CELL, (cy - (GRID - 1) / 2) * CELL];
}

function randomFood(occupied: Point[]): Point {
  const taken = new Set(occupied.map((p) => `${p.x},${p.y}`));
  const candidates: Point[] = [];
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (!taken.has(`${x},${y}`)) candidates.push({x, y});
    }
  }
  if (candidates.length === 0) return {x: 0, y: 0};
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function Snake3DGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [score, setScore] = useState(0);
  const [topView, setTopView] = useState(false);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const onPlayStartRef = useRef(onPlayStart);
  onPlayStartRef.current = onPlayStart;
  const topViewRef = useRef(topView);
  topViewRef.current = topView;

  const statusRef = useRef<Status>('idle');
  const snakeRef = useRef<Point[]>([
    {x: 8, y: 8},
    {x: 7, y: 8},
    {x: 6, y: 8},
  ]);
  const dirRef = useRef<Dir>({x: 1, y: 0});
  const nextDirRef = useRef<Dir>({x: 1, y: 0});
  const foodRef = useRef<Point>({x: 12, y: 8});
  const bonusFoodRef = useRef<(Point & {ttl: number}) | null>(null);
  const scoreRef = useRef(0);
  const stepAccumRef = useRef(0);

  const particleBurstRef = useRef<((wx: number, wz: number, color: number) => void) | null>(null);

  const startGame = useCallback(() => {
    const initial: Point[] = [
      {x: 8, y: 8},
      {x: 7, y: 8},
      {x: 6, y: 8},
    ];
    snakeRef.current = initial;
    dirRef.current = {x: 1, y: 0};
    nextDirRef.current = {x: 1, y: 0};
    foodRef.current = randomFood(initial);
    bonusFoodRef.current = null;
    scoreRef.current = 0;
    stepAccumRef.current = 0;
    setScore(0);
    statusRef.current = 'playing';
    setStatus('playing');
    onPlayStartRef.current();
    playSound('click', mutedRef.current);
  }, []);

  const changeDir = useCallback(
    (d: Dir) => {
      if (statusRef.current === 'idle') {
        startGame();
      }
      if (statusRef.current !== 'playing') return;
      const cur = dirRef.current;
      if (cur.x + d.x === 0 && cur.y + d.y === 0) return;
      nextDirRef.current = d;
    },
    [startGame],
  );

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      if (k === 'arrowup' || k === 'w') changeDir({x: 0, y: -1});
      else if (k === 'arrowdown' || k === 's') changeDir({x: 0, y: 1});
      else if (k === 'arrowleft' || k === 'a') changeDir({x: -1, y: 0});
      else if (k === 'arrowright' || k === 'd') changeDir({x: 1, y: 0});
      else if (k === ' ' && statusRef.current !== 'playing') startGame();
      else if (k === 'r' && statusRef.current !== 'idle') startGame();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [changeDir, startGame]);

  // Three.js 3D Arena
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0xdbe6d5,
      fov: 40,
      cameraPos: [0, 10.8, 9.2],
      shadowSize: 7.5,
    });
    const {scene, camera, renderer, scheduleNext, cancelFrame} = studio;
    camera.lookAt(0, 0, 0.1);

    // Procedural checkered grass board texture & wood grain rails
    const boardTex = createGrassCheckerTexture(renderer, GRID);
    const railTex = createWoodTexture(renderer, '#7a4f30', '#4f2f18');

    const shadowPlane = createContactShadow(ARENA_SIZE * 0.62, 0.24);
    shadowPlane.position.y = -0.14;
    scene.add(shadowPlane);

    const boardGeo = new THREE.BoxGeometry(ARENA_SIZE, 0.24, ARENA_SIZE);
    const boardMat = new THREE.MeshStandardMaterial({
      map: boardTex,
      roughness: 0.85,
      metalness: 0.03,
    });
    const boardMesh = new THREE.Mesh(boardGeo, boardMat);
    boardMesh.position.y = -0.12;
    boardMesh.receiveShadow = true;
    scene.add(boardMesh);

    // Wooden rails framing arena
    const railMat = new THREE.MeshStandardMaterial({
      map: railTex,
      roughness: 0.52,
      metalness: 0.08,
    });
    const railH = 0.36;
    const railT = 0.28;
    const railHGeo = new THREE.BoxGeometry(ARENA_SIZE + railT * 2, railH, railT);
    const railVGeo = new THREE.BoxGeometry(railT, railH, ARENA_SIZE);

    const topRail = new THREE.Mesh(railHGeo, railMat);
    topRail.position.set(0, railH / 2 - 0.1, -ARENA_SIZE / 2 - railT / 2);
    topRail.castShadow = true;
    topRail.receiveShadow = true;
    scene.add(topRail);

    const botRail = new THREE.Mesh(railHGeo, railMat);
    botRail.position.set(0, railH / 2 - 0.1, ARENA_SIZE / 2 + railT / 2);
    botRail.castShadow = true;
    botRail.receiveShadow = true;
    scene.add(botRail);

    const leftRail = new THREE.Mesh(railVGeo, railMat);
    leftRail.position.set(-ARENA_SIZE / 2 - railT / 2, railH / 2 - 0.1, 0);
    leftRail.castShadow = true;
    leftRail.receiveShadow = true;
    scene.add(leftRail);

    const rightRail = new THREE.Mesh(railVGeo, railMat);
    rightRail.position.set(ARENA_SIZE / 2 + railT / 2, railH / 2 - 0.1, 0);
    rightRail.castShadow = true;
    rightRail.receiveShadow = true;
    scene.add(rightRail);

    // Corner brass caps
    const capGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.42, 16);
    const capMat = new THREE.MeshStandardMaterial({color: 0xd99b26, roughness: 0.3, metalness: 0.5});
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(sx * (ARENA_SIZE / 2 + railT / 2), 0.1, sz * (ARENA_SIZE / 2 + railT / 2));
        cap.castShadow = true;
        scene.add(cap);
      }
    }

    // Snake head (composite group) + segment pool
    const snakeHead = new THREE.Group();
    const headMat = new THREE.MeshStandardMaterial({color: 0x1e6049, roughness: 0.26, metalness: 0.1});
    const snoutGeo = new THREE.SphereGeometry(0.27, 18, 14);
    snoutGeo.scale(1.05, 0.85, 1.18);
    const headBody = new THREE.Mesh(snoutGeo, headMat);
    headBody.castShadow = true;
    snakeHead.add(headBody);

    const eyeWhiteMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.2});
    const pupilMat = new THREE.MeshStandardMaterial({color: 0x121417, roughness: 0.15});
    const eyeGeo = new THREE.SphereGeometry(0.072, 12, 10);
    const pupilGeo = new THREE.SphereGeometry(0.04, 10, 8);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
      eye.position.set(side * 0.14, 0.14, 0.13);
      snakeHead.add(eye);
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(side * 0.14, 0.16, 0.18);
      snakeHead.add(pupil);
    }

    const tongueGeo = new THREE.BoxGeometry(0.045, 0.015, 0.18);
    const tongueMat = new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.4});
    const tongue = new THREE.Mesh(tongueGeo, tongueMat);
    tongue.position.set(0, -0.02, 0.34);
    snakeHead.add(tongue);
    snakeHead.position.y = 0.24;
    scene.add(snakeHead);

    const MAX_SEGS = GRID * GRID;
    const segGeo = new THREE.SphereGeometry(0.24, 16, 12);
    const segMatEven = new THREE.MeshStandardMaterial({color: 0x2d7a5e, roughness: 0.32, metalness: 0.08});
    const segMatOdd = new THREE.MeshStandardMaterial({color: 0x3b8e6e, roughness: 0.35, metalness: 0.08});
    const segMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < MAX_SEGS; i++) {
      const m = new THREE.Mesh(segGeo, i % 2 === 0 ? segMatEven : segMatOdd);
      m.castShadow = true;
      m.visible = false;
      scene.add(m);
      segMeshes.push(m);
    }

    // Apples (red & golden)
    const buildApple = (bodyColor: number, metalness: number) => {
      const g = new THREE.Group();
      const sphereGeo = new THREE.SphereGeometry(0.22, 18, 14);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: bodyColor,
        roughness: 0.22,
        metalness,
      });
      const sphere = new THREE.Mesh(sphereGeo, bodyMat);
      sphere.scale.set(1.04, 0.94, 1.04);
      sphere.castShadow = true;
      g.add(sphere);

      const stemGeo = new THREE.CylinderGeometry(0.025, 0.03, 0.13, 8);
      const stem = new THREE.Mesh(stemGeo, railMat);
      stem.position.y = 0.22;
      g.add(stem);

      const leafGeo = new THREE.BoxGeometry(0.14, 0.025, 0.07);
      const leafMat = new THREE.MeshStandardMaterial({color: 0x3f9142, roughness: 0.45});
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(0.08, 0.24, 0);
      leaf.rotation.z = 0.35;
      g.add(leaf);

      return {g, sphereGeo, bodyMat, stemGeo, leafGeo, leafMat};
    };

    const redApple = buildApple(0xe04626, 0.12);
    scene.add(redApple.g);
    const goldApple = buildApple(0xf5b314, 0.55);
    goldApple.g.visible = false;
    scene.add(goldApple.g);

    const haloGeo = new THREE.RingGeometry(0.2, 0.28, 24);
    haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xe04626,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
    });
    const foodHalo = new THREE.Mesh(haloGeo, haloMat);
    foodHalo.position.y = 0.015;
    scene.add(foodHalo);

    const goldHaloMat = new THREE.MeshBasicMaterial({
      color: 0xf5b314,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const goldHalo = new THREE.Mesh(haloGeo, goldHaloMat);
    goldHalo.position.y = 0.018;
    goldHalo.visible = false;
    scene.add(goldHalo);

    // Pooled burst particles
    const burstGeo = new THREE.SphereGeometry(0.065, 8, 8);
    const burstParticles: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      vx: number;
      vy: number;
      vz: number;
      life: number;
    }> = [];
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({color: 0xe04626});
      const mesh = new THREE.Mesh(burstGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      burstParticles.push({mesh, mat, vx: 0, vy: 0, vz: 0, life: 0});
    }

    particleBurstRef.current = (wx: number, wz: number, color: number) => {
      let spawned = 0;
      for (const p of burstParticles) {
        if (p.life <= 0) {
          p.mat.color.setHex(color);
          p.mesh.position.set(wx, 0.28, wz);
          p.mesh.scale.setScalar(1);
          p.mesh.visible = true;
          const a = (spawned / 8) * Math.PI * 2 + Math.random() * 0.4;
          p.vx = Math.cos(a) * (1.8 + Math.random() * 1.4);
          p.vy = 2.6 + Math.random() * 1.8;
          p.vz = Math.sin(a) * (1.8 + Math.random() * 1.4);
          p.life = 0.45;
          spawned++;
          if (spawned >= 8) break;
        }
      }
    };

    // Swipe support on canvas
    let touchStartX = 0;
    let touchStartY = 0;
    const onPointerDown = (e: PointerEvent) => {
      touchStartX = e.clientX;
      touchStartY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - touchStartX;
      const dy = e.clientY - touchStartY;
      if (Math.hypot(dx, dy) < 22) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        changeDir(dx > 0 ? {x: 1, y: 0} : {x: -1, y: 0});
      } else {
        changeDir(dy > 0 ? {x: 0, y: 1} : {x: 0, y: -1});
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) studio.resize(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(container);

    const _targetCam = new THREE.Vector3();
    const _lookTarget = new THREE.Vector3(0, 0, 0.25);

    let lastNow = performance.now();
    let elapsed = 0;
    const shake = new ShakeController(0.32, 2.8);
    let headPop = 0;
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      elapsed += dt;
      shake.update(dt, elapsed);
      headPop = Math.max(0, headPop - dt * 4.5);

      // Grid simulation step
      if (statusRef.current === 'playing') {
        const stepTime = Math.max(0.088, 0.175 - scoreRef.current * 0.0028);
        stepAccumRef.current += dt;
        while (stepAccumRef.current >= stepTime && statusRef.current === 'playing') {
          stepAccumRef.current -= stepTime;
          const dir = nextDirRef.current;
          dirRef.current = dir;
          const snake = snakeRef.current;
          const nextHead = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};

          const hitWall =
            nextHead.x < 0 || nextHead.x >= GRID || nextHead.y < 0 || nextHead.y >= GRID;
          const hitSelf = snake.some((seg) => seg.x === nextHead.x && seg.y === nextHead.y);
          if (hitWall || hitSelf) {
            statusRef.current = 'gameover';
            setStatus('gameover');
            onScoreRef.current(scoreRef.current, 'higher');
            shake.add(0.9);
            playSound('impact', mutedRef.current);
            playSound('error', mutedRef.current);
            break;
          }

          const ateFood = nextHead.x === foodRef.current.x && nextHead.y === foodRef.current.y;
          const ateBonus =
            bonusFoodRef.current !== null &&
            nextHead.x === bonusFoodRef.current.x &&
            nextHead.y === bonusFoodRef.current.y;

          const nextSnake = [nextHead, ...snake];
          if (!ateFood && !ateBonus) nextSnake.pop();
          snakeRef.current = nextSnake;

          if (ateFood) {
            const [fx, fz] = cellToWorld(foodRef.current.x, foodRef.current.y);
            particleBurstRef.current?.(fx, fz, 0xe04626);
            scoreRef.current += 1;
            headPop = 1;
            shake.add(0.18);
            setScore(scoreRef.current);
            onScoreRef.current(scoreRef.current, 'higher');
            playSound('eat', mutedRef.current);
            foodRef.current = randomFood(nextSnake);
            if (!bonusFoodRef.current && scoreRef.current > 0 && scoreRef.current % 5 === 0) {
              bonusFoodRef.current = {...randomFood([...nextSnake, foodRef.current]), ttl: 42};
            }
          }
          if (ateBonus && bonusFoodRef.current) {
            const [bx, bz] = cellToWorld(bonusFoodRef.current.x, bonusFoodRef.current.y);
            particleBurstRef.current?.(bx, bz, 0xf5b314);
            scoreRef.current += 3;
            headPop = 1.3;
            shake.add(0.38);
            setScore(scoreRef.current);
            onScoreRef.current(scoreRef.current, 'higher');
            playSound('coin', mutedRef.current);
            bonusFoodRef.current = null;
          } else if (bonusFoodRef.current) {
            bonusFoodRef.current.ttl -= 1;
            if (bonusFoodRef.current.ttl <= 0) bonusFoodRef.current = null;
          }
        }
      }

      // Smoothly update 3D snake meshes
      const snake = snakeRef.current;
      const [hx, hz] = cellToWorld(snake[0].x, snake[0].y);
      snakeHead.position.x = THREE.MathUtils.damp(snakeHead.position.x, hx, 24, dt);
      snakeHead.position.z = THREE.MathUtils.damp(snakeHead.position.z, hz, 24, dt);
      snakeHead.position.y = 0.24 + Math.sin(elapsed * 8) * 0.02;
      const headScale = 1 + headPop * 0.24;
      snakeHead.scale.set(headScale, 1 - headPop * 0.1, headScale);
      const desiredYaw = Math.atan2(dirRef.current.x, dirRef.current.y);
      snakeHead.rotation.y = desiredYaw;
      tongue.position.z = 0.31 + Math.max(0, Math.sin(elapsed * 12)) * 0.08;

      for (let i = 0; i < MAX_SEGS; i++) {
        const mesh = segMeshes[i];
        const segIdx = i + 1;
        if (segIdx < snake.length) {
          const [sx, sz] = cellToWorld(snake[segIdx].x, snake[segIdx].y);
          if (!mesh.visible) {
            mesh.position.set(sx, 0.21, sz);
            mesh.visible = true;
          } else {
            mesh.position.x = THREE.MathUtils.damp(mesh.position.x, sx, 22, dt);
            mesh.position.z = THREE.MathUtils.damp(mesh.position.z, sz, 22, dt);
          }
          const t = segIdx / Math.max(2, snake.length);
          const taper = THREE.MathUtils.lerp(1.0, 0.62, t);
          mesh.scale.setScalar(taper);
          mesh.position.y = 0.21 * taper;
        } else {
          mesh.visible = false;
        }
      }

      // Food visuals
      const [rx, rz] = cellToWorld(foodRef.current.x, foodRef.current.y);
      redApple.g.position.set(rx, 0.24 + Math.sin(elapsed * 3.8) * 0.06, rz);
      redApple.g.rotation.y = elapsed * 1.4;
      foodHalo.position.set(rx, 0.015, rz);
      const haloScale = 1 + Math.sin(elapsed * 5) * 0.14;
      foodHalo.scale.setScalar(haloScale);

      if (bonusFoodRef.current) {
        const [gx, gz] = cellToWorld(bonusFoodRef.current.x, bonusFoodRef.current.y);
        goldApple.g.visible = true;
        goldApple.g.position.set(gx, 0.28 + Math.sin(elapsed * 5.2) * 0.08, gz);
        goldApple.g.rotation.y = -elapsed * 2.3;
        goldHalo.visible = true;
        goldHalo.position.set(gx, 0.018, gz);
        goldHalo.scale.setScalar(1.1 + Math.sin(elapsed * 7) * 0.2);
      } else {
        goldApple.g.visible = false;
        goldHalo.visible = false;
      }

      // Particles
      for (const p of burstParticles) {
        if (p.life > 0) {
          p.life -= dt;
          p.vy -= 12 * dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
          p.mesh.position.z += p.vz * dt;
          p.mesh.scale.setScalar(Math.max(0.01, p.life / 0.45));
          if (p.life <= 0) p.mesh.visible = false;
        }
      }

      // Camera transition (3D perspective vs tactical top-down)
      if (topViewRef.current) {
        _targetCam.set(0, 14.2, 1.5);
      } else {
        _targetCam.set(hx * 0.12, 10.8, 9.2);
      }
      camera.position.lerp(_targetCam, 1 - Math.exp(-7 * dt));
      camera.position.x += shake.offsetX;
      camera.position.y += shake.offsetY;
      camera.lookAt(_lookTarget);

      renderer.render(scene, camera);
      frameId = scheduleNext(tick);
    };
    frameId = scheduleNext(tick);

    return () => {
      disposed = true;
      cancelFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      particleBurstRef.current = null;
      boardTex.dispose();
      railTex.dispose();
      boardGeo.dispose();
      boardMat.dispose();
      railHGeo.dispose();
      railVGeo.dispose();
      railMat.dispose();
      capGeo.dispose();
      capMat.dispose();
      snoutGeo.dispose();
      headMat.dispose();
      eyeGeo.dispose();
      eyeWhiteMat.dispose();
      pupilGeo.dispose();
      pupilMat.dispose();
      tongueGeo.dispose();
      tongueMat.dispose();
      segGeo.dispose();
      segMatEven.dispose();
      segMatOdd.dispose();
      redApple.sphereGeo.dispose();
      redApple.bodyMat.dispose();
      redApple.stemGeo.dispose();
      redApple.leafGeo.dispose();
      redApple.leafMat.dispose();
      goldApple.sphereGeo.dispose();
      goldApple.bodyMat.dispose();
      goldApple.stemGeo.dispose();
      goldApple.leafGeo.dispose();
      goldApple.leafMat.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      goldHaloMat.dispose();
      burstGeo.dispose();
      for (const p of burstParticles) p.mat.dispose();
      studio.dispose();
    };
  }, [changeDir]);

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-3 select-none" data-game-state={status}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-ink-muted">
        <div className="flex items-center gap-4 tabular-nums">
          <span>
            Điểm: <strong className="text-ink text-sm">{score}</strong>
          </span>
          {highScore !== undefined && highScore > 0 && (
            <span>
              Kỷ lục: <strong className="text-ink">{highScore}</strong>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setTopView((v) => !v)}
          className="px-2.5 py-1 rounded-md border border-hairline bg-surface hover:bg-surface-muted font-sans text-xs font-medium text-ink cursor-pointer"
        >
          {topView ? 'Góc 3D nghiêng' : 'Nhìn từ trên'}
        </button>
      </div>

      <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] min-h-[280px] rounded-xl overflow-hidden border border-hairline bg-surface-muted">
        <div ref={mountRef} className="w-full h-full touch-none" />

        {status !== 'playing' && (
          <div className="absolute inset-0 bg-ink/35 flex flex-col items-center justify-center text-center p-5">
            <div className="bg-surface border border-hairline rounded-xl px-6 py-5 shadow-md max-w-xs w-full">
              <p className="font-display font-bold text-xl text-ink mb-1">
                {status === 'gameover' ? 'Đụng tường hoặc cắn đuôi!' : 'Rắn Săn Mồi 3D'}
              </p>
              <p className="text-xs text-ink-muted mb-4">
                {status === 'gameover'
                  ? `Bạn ghi được ${score} điểm. Táo vàng cộng 3 điểm.`
                  : 'Dùng phím mũi tên / WASD, vuốt màn hình hoặc bấm phím điều hướng.'}
              </p>
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="inline-flex items-center justify-center gap-1.5 w-full px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {status === 'gameover' ? 'Chơi lại' : 'Bắt đầu'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tactile D-Pad for touch & one-handed play */}
      <div className="grid grid-cols-3 gap-2 w-44 mx-auto">
        <div />
        <button
          type="button"
          aria-label="Đi lên"
          onPointerDown={(e) => {
            e.preventDefault();
            changeDir({x: 0, y: -1});
          }}
          className="h-11 rounded-lg bg-surface border border-hairline hover:bg-surface-muted active:bg-hairline flex items-center justify-center text-ink cursor-pointer"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div />
        <button
          type="button"
          aria-label="Sang trái"
          onPointerDown={(e) => {
            e.preventDefault();
            changeDir({x: -1, y: 0});
          }}
          className="h-11 rounded-lg bg-surface border border-hairline hover:bg-surface-muted active:bg-hairline flex items-center justify-center text-ink cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Đi xuống"
          onPointerDown={(e) => {
            e.preventDefault();
            changeDir({x: 0, y: 1});
          }}
          className="h-11 rounded-lg bg-surface border border-hairline hover:bg-surface-muted active:bg-hairline flex items-center justify-center text-ink cursor-pointer"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Sang phải"
          onPointerDown={(e) => {
            e.preventDefault();
            changeDir({x: 1, y: 0});
          }}
          className="h-11 rounded-lg bg-surface border border-hairline hover:bg-surface-muted active:bg-hairline flex items-center justify-center text-ink cursor-pointer"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
