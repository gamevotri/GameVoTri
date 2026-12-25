import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import * as THREE from 'three';
import {playSound} from '../lib/sound';
import {HitstopController, ShakeController} from '../lib/gameFx';
import {createStudioScene, createWoodTexture} from '../lib/threeSetup';
import type {GameState, MiniGameProps} from '../types';

interface Pipe3D {
  group: THREE.Group;
  x: number;
  baseGapY: number;
  gapY: number;
  gapH: number;
  passed: boolean;
  phase: number;
  active: boolean;
}

interface Coin3D {
  mesh: THREE.Group;
  x: number;
  y: number;
  active: boolean;
}

const BIOME_NAMES = ['Cánh đồng nắng', 'Hoàng hôn rực rỡ', 'Đêm sao lung linh'];

const _bgColor = new THREE.Color();
const _targetBg = new THREE.Color();

export function FlappyBird3DGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const onPlayStartRef = useRef(onPlayStart);
  onPlayStartRef.current = onPlayStart;

  const gameStateRef = useRef<GameState>('TITLE_MENU');
  const simActionsRef = useRef<{
    flap: () => void;
    resetAndStart: () => void;
  } | null>(null);

  const triggerFlap = useCallback(() => {
    simActionsRef.current?.flap();
  }, []);

  const triggerStart = useCallback(() => {
    simActionsRef.current?.resetAndStart();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (gameStateRef.current === 'PLAYING') {
          simActionsRef.current?.flap();
        } else {
          simActionsRef.current?.resetAndStart();
        }
      } else if (e.key.toLowerCase() === 'r' && gameStateRef.current !== 'TITLE_MENU') {
        e.preventDefault();
        simActionsRef.current?.resetAndStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0x8cc9e8,
      fogNear: 18,
      fogFar: 42,
      cameraPos: [0, 0.7, 9.8],
      fov: 44,
      shadowSize: 9,
    });
    const {scene, camera, renderer, scheduleNext, cancelFrame} = studio;
    camera.lookAt(0.8, 0.3, 0);

    // Ground meadow + scrolling soil strip
    const groundMat = new THREE.MeshStandardMaterial({color: 0x4f944e, roughness: 0.9});
    const ground = new THREE.Mesh(new THREE.BoxGeometry(36, 1.8, 8), groundMat);
    ground.position.set(0, -4.3, 0);
    ground.receiveShadow = true;
    scene.add(ground);

    const dirtStripMat = new THREE.MeshStandardMaterial({color: 0xa27343, roughness: 0.9});
    const dirtStrip = new THREE.Mesh(new THREE.BoxGeometry(36, 0.28, 3.2), dirtStripMat);
    dirtStrip.position.set(0, -3.32, 0.2);
    dirtStrip.receiveShadow = true;
    scene.add(dirtStrip);

    // Fence posts scrolling for speed sensation
    const woodTex = createWoodTexture(renderer, '#b58457', '#7a5230');
    const postGeo = new THREE.BoxGeometry(0.16, 0.58, 0.16);
    const postMat = new THREE.MeshStandardMaterial({map: woodTex, roughness: 0.72});
    const fencePosts: THREE.Mesh[] = [];
    for (let i = 0; i < 14; i++) {
      const p = new THREE.Mesh(postGeo, postMat);
      p.position.set(-10 + i * 1.6, -3.02, -0.8);
      p.castShadow = true;
      scene.add(p);
      fencePosts.push(p);
    }

    // Background puffy 3D clouds
    const cloudMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.92});
    const puffGeo = new THREE.SphereGeometry(0.55, 10, 8);
    const clouds: THREE.Group[] = [];
    for (let i = 0; i < 8; i++) {
      const cg = new THREE.Group();
      for (let k = -1; k <= 1; k++) {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set(k * 0.45, k === 0 ? 0.16 : 0, 0);
        puff.scale.setScalar(k === 0 ? 1.15 : 0.82);
        cg.add(puff);
      }
      cg.position.set(-8 + i * 2.8, 1.5 + (i % 3) * 0.85, -3.5 - (i % 2) * 1.5);
      scene.add(cg);
      clouds.push(cg);
    }

    // Twinkling stars (Level 3)
    const starGeo = new THREE.SphereGeometry(0.06, 6, 6);
    const starMat = new THREE.MeshBasicMaterial({color: 0xfef08a, transparent: true, opacity: 0});
    const stars: THREE.Mesh[] = [];
    for (let i = 0; i < 24; i++) {
      const st = new THREE.Mesh(starGeo, starMat);
      st.position.set((Math.random() - 0.5) * 20, -0.5 + Math.random() * 4.8, -5.5);
      scene.add(st);
      stars.push(st);
    }

    // Multi-part 3D Bird (8 components)
    const bird = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({color: 0xf5a623, roughness: 0.34, metalness: 0.08});
    const bellyMat = new THREE.MeshStandardMaterial({color: 0xfde8b2, roughness: 0.45});
    const wingMat = new THREE.MeshStandardMaterial({color: 0xd98218, roughness: 0.38});
    const beakMat = new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.35});
    const eyeWhiteMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.2});
    const pupilMat = new THREE.MeshStandardMaterial({color: 0x16181c, roughness: 0.15});

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), bodyMat);
    torso.scale.set(1.12, 0.95, 0.95);
    torso.castShadow = true;
    bird.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), bellyMat);
    belly.position.set(0.08, -0.09, 0);
    bird.add(belly);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 10), beakMat);
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(0.46, -0.02, 0);
    beak.castShadow = true;
    bird.add(beak);

    const eyeGeo = new THREE.SphereGeometry(0.1, 10, 8);
    const pupilGeo = new THREE.SphereGeometry(0.055, 8, 8);
    for (const sz of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
      eye.position.set(0.2, 0.12, sz);
      bird.add(eye);
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(0.27, 0.12, sz * 1.15);
      bird.add(pupil);
    }

    const wingGeo = new THREE.BoxGeometry(0.3, 0.08, 0.28);
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.set(-0.04, 0.04, 0.34);
    leftWing.castShadow = true;
    bird.add(leftWing);

    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.position.set(-0.04, 0.04, -0.34);
    rightWing.castShadow = true;
    bird.add(rightWing);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.22), beakMat);
    tail.position.set(-0.4, 0.05, 0);
    tail.rotation.z = 0.28;
    bird.add(tail);

    bird.position.set(-2.2, 0.3, 0);
    scene.add(bird);

    // Pipe pool (7 pairs)
    const pipeBodyMat = new THREE.MeshStandardMaterial({color: 0x2d6a54, roughness: 0.35, metalness: 0.12});
    const pipeRimMat = new THREE.MeshStandardMaterial({color: 0x3f8f71, roughness: 0.28, metalness: 0.18});
    const shaftGeo = new THREE.CylinderGeometry(0.46, 0.46, 7.5, 20);
    const collarGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.34, 20);

    const pipes: Pipe3D[] = [];
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      const topShaft = new THREE.Mesh(shaftGeo, pipeBodyMat);
      topShaft.position.y = 3.75;
      topShaft.castShadow = true;
      const topCollar = new THREE.Mesh(collarGeo, pipeRimMat);
      topCollar.position.y = 0.17;
      topCollar.castShadow = true;

      const botShaft = new THREE.Mesh(shaftGeo, pipeBodyMat);
      botShaft.position.y = -3.75;
      botShaft.castShadow = true;
      const botCollar = new THREE.Mesh(collarGeo, pipeRimMat);
      botCollar.position.y = -0.17;
      botCollar.castShadow = true;

      const topGroup = new THREE.Group();
      topGroup.add(topShaft, topCollar);
      topGroup.name = 'top';
      const botGroup = new THREE.Group();
      botGroup.add(botShaft, botCollar);
      botGroup.name = 'bot';

      g.add(topGroup, botGroup);
      g.visible = false;
      scene.add(g);
      pipes.push({
        group: g,
        x: 10,
        baseGapY: 0,
        gapY: 0,
        gapH: 2.35,
        passed: false,
        phase: Math.random() * Math.PI * 2,
        active: false,
      });
    }

    // Collectible bonus coins pool
    const coinGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 18);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xf5b314,
      emissive: new THREE.Color(0xd99b26),
      emissiveIntensity: 0.35,
      metalness: 0.65,
      roughness: 0.2,
    });
    const coinRingGeo = new THREE.TorusGeometry(0.18, 0.03, 8, 18);
    const coins: Coin3D[] = [];
    for (let i = 0; i < 4; i++) {
      const cg = new THREE.Group();
      cg.add(new THREE.Mesh(coinGeo, coinMat), new THREE.Mesh(coinRingGeo, coinMat));
      cg.visible = false;
      scene.add(cg);
      coins.push({mesh: cg, x: 0, y: 0, active: false});
    }

    // Feather puff particles
    const puffPGeo = new THREE.SphereGeometry(0.08, 8, 6);
    const puffPMat = new THREE.MeshBasicMaterial({color: 0xfef3c7, transparent: true, opacity: 0.8});
    const puffs: Array<{mesh: THREE.Mesh; vx: number; vy: number; life: number}> = [];
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(puffPGeo, puffPMat);
      m.visible = false;
      scene.add(m);
      puffs.push({mesh: m, vx: 0, vy: 0, life: 0});
    }

    const spawnPuffs = (x: number, y: number, count = 4) => {
      let n = 0;
      for (const p of puffs) {
        if (p.life <= 0) {
          p.mesh.position.set(x - 0.15, y - 0.15, (Math.random() - 0.5) * 0.2);
          p.vx = -1.6 - Math.random() * 1.2;
          p.vy = -0.8 + Math.random() * 1.2;
          p.life = 0.35;
          p.mesh.scale.setScalar(1);
          p.mesh.visible = true;
          n++;
          if (n >= count) break;
        }
      }
    };

    // Simulation state
    let birdY = 0.4;
    let birdVy = 0;
    let curScore = 0;
    let curLevel = 1;
    let wingPhase = 0;

    const positionPipe = (p: Pipe3D, x: number, lvl: number) => {
      p.x = x;
      p.gapH = Math.max(1.95, 2.42 - (lvl - 1) * 0.16);
      p.baseGapY = THREE.MathUtils.clamp((Math.random() - 0.5) * 2.5, -1.25, 1.45);
      p.gapY = p.baseGapY;
      p.passed = false;
      p.active = true;
      p.group.visible = true;
      p.group.position.x = p.x;
      const top = p.group.getObjectByName('top')!;
      const bot = p.group.getObjectByName('bot')!;
      top.position.y = p.gapY + p.gapH / 2;
      bot.position.y = p.gapY - p.gapH / 2;
    };

    const spawnCoinAt = (x: number, y: number) => {
      const c = coins.find((item) => !item.active);
      if (!c) return;
      c.active = true;
      c.x = x;
      c.y = y;
      c.mesh.position.set(x, y, 0);
      c.mesh.visible = true;
    };

    const resetSim = (startPlaying: boolean) => {
      birdY = 0.4;
      birdVy = startPlaying ? 4.4 : 0;
      curScore = 0;
      curLevel = 1;
      setScore(0);
      setLevel(1);
      for (const p of pipes) {
        p.active = false;
        p.group.visible = false;
      }
      for (const c of coins) {
        c.active = false;
        c.mesh.visible = false;
      }
      if (startPlaying) {
        positionPipe(pipes[0], 5.6, 1);
        positionPipe(pipes[1], 10.0, 1);
        positionPipe(pipes[2], 14.4, 1);
        spawnCoinAt(7.8, (Math.random() - 0.5) * 1.4);
        gameStateRef.current = 'PLAYING';
        setGameState('PLAYING');
        onPlayStartRef.current();
        playSound('pop', mutedRef.current);
        spawnPuffs(-2.2, birdY, 5);
      } else {
        gameStateRef.current = 'TITLE_MENU';
        setGameState('TITLE_MENU');
      }
    };

    simActionsRef.current = {
      flap: () => {
        if (gameStateRef.current !== 'PLAYING') {
          resetSim(true);
          return;
        }
        birdVy = 6.2;
        wingPhase = Math.PI;
        spawnPuffs(-2.2, birdY, 4);
        playSound('tick', mutedRef.current);
      },
      resetAndStart: () => resetSim(true),
    };

    const onPointerDown = (e: PointerEvent) => {
      e.preventDefault();
      simActionsRef.current?.flap();
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) studio.resize(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(container);

    let lastNow = performance.now();
    let elapsed = 0;
    const shake = new ShakeController(0.32, 2.8);
    const hitstop = new HitstopController();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      elapsed += dt;
      shake.update(dt, elapsed);
      const simActive = hitstop.tick(dt);

      // Biome sky + lighting adaptation per level
      const targetHex = curLevel === 1 ? 0x8cc9e8 : curLevel === 2 ? 0xf0a870 : 0x16213e;
      _targetBg.setHex(targetHex);
      if (scene.background instanceof THREE.Color) {
        _bgColor.copy(scene.background).lerp(_targetBg, 1 - Math.exp(-3 * dt));
        scene.background.copy(_bgColor);
        if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(_bgColor);
      }
      starMat.opacity = THREE.MathUtils.damp(starMat.opacity, curLevel >= 3 ? 0.9 : 0, 3, dt);

      const scrollSpeed =
        gameStateRef.current === 'PLAYING' ? 3.5 + Math.min(2.6, (curLevel - 1) * 0.75) : 1.4;

      for (const p of fencePosts) {
        p.position.x -= scrollSpeed * dt;
        if (p.position.x < -11.5) p.position.x += 14 * 1.6;
      }
      for (const cg of clouds) {
        cg.position.x -= scrollSpeed * 0.25 * dt;
        if (cg.position.x < -11.5) cg.position.x += 22.4;
      }

      for (const p of puffs) {
        if (p.life > 0) {
          p.life -= dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.scale.setScalar(Math.max(0.01, p.life / 0.35));
          if (p.life <= 0) p.mesh.visible = false;
        }
      }

      if (gameStateRef.current === 'TITLE_MENU') {
        birdY = 0.4 + Math.sin(elapsed * 3.5) * 0.24;
        bird.position.set(-2.2, birdY, 0);
        bird.rotation.z = Math.cos(elapsed * 3.5) * 0.12;
        const w = Math.sin(elapsed * 12) * 0.45;
        leftWing.rotation.x = w;
        rightWing.rotation.x = -w;
      } else if (gameStateRef.current === 'PLAYING' && simActive) {
        birdVy -= 15.8 * dt;
        birdY += birdVy * dt;
        bird.position.set(-2.2, birdY, 0);
        bird.rotation.z = THREE.MathUtils.clamp(birdVy * 0.09, -0.75, 0.52);

        wingPhase = Math.max(0, wingPhase - dt * 10);
        const flapAmt = Math.sin(elapsed * 16) * 0.32 + Math.sin(wingPhase) * 0.55;
        leftWing.rotation.x = flapAmt;
        rightWing.rotation.x = -flapAmt;

        // Spawn/recycle pipes
        let maxPipeX = -99;
        for (const p of pipes) {
          if (p.active && p.x > maxPipeX) maxPipeX = p.x;
        }
        for (const p of pipes) {
          if (!p.active && maxPipeX < 9.8) {
            const nextX = maxPipeX + 4.4;
            positionPipe(p, nextX, curLevel);
            if (Math.random() < 0.55) spawnCoinAt(nextX - 2.2, (Math.random() - 0.5) * 1.6);
            maxPipeX = nextX;
          }
        }

        // Update active pipes & check collisions
        for (const p of pipes) {
          if (!p.active) continue;
          p.x -= scrollSpeed * dt;
          if (curLevel >= 2) {
            p.gapY = p.baseGapY + Math.sin(elapsed * 1.8 + p.phase) * (curLevel >= 3 ? 0.55 : 0.35);
            const top = p.group.getObjectByName('top')!;
            const bot = p.group.getObjectByName('bot')!;
            top.position.y = p.gapY + p.gapH / 2;
            bot.position.y = p.gapY - p.gapH / 2;
          }
          p.group.position.x = p.x;

          if (!p.passed && p.x < -2.2 - 0.45) {
            p.passed = true;
            curScore += 1;
            const nextLevel = curScore >= 18 ? 3 : curScore >= 8 ? 2 : 1;
            if (nextLevel !== curLevel) {
              curLevel = nextLevel;
              setLevel(nextLevel);
              playSound('win', mutedRef.current);
            } else {
              playSound('eat', mutedRef.current);
            }
            setScore(curScore);
            onScoreRef.current(curScore, 'higher');
          }

          // Pipe cylinder collision check
          if (Math.abs(p.x - -2.2) < 0.72) {
            const topLimit = p.gapY + p.gapH / 2 - 0.28;
            const botLimit = p.gapY - p.gapH / 2 + 0.28;
            if (birdY > topLimit || birdY < botLimit) {
              gameStateRef.current = 'GAME_OVER';
              setGameState('GAME_OVER');
              shake.add(0.9);
              hitstop.trigger(0.06);
              spawnPuffs(-2.2, birdY, 8);
              onScoreRef.current(curScore, 'higher');
              playSound('impact', mutedRef.current);
              playSound('error', mutedRef.current);
              break;
            }
          }

          if (p.x < -10.5) {
            p.active = false;
            p.group.visible = false;
          }
        }

        // Update collectible coins
        for (const c of coins) {
          if (!c.active) continue;
          c.x -= scrollSpeed * dt;
          c.mesh.position.set(c.x, c.y + Math.sin(elapsed * 4) * 0.12, 0);
          c.mesh.rotation.y = elapsed * 3.5;
          if (Math.hypot(c.x - -2.2, c.mesh.position.y - birdY) < 0.62) {
            c.active = false;
            c.mesh.visible = false;
            spawnPuffs(c.x, c.mesh.position.y, 7);
            shake.add(0.16);
            curScore += 2;
            const nextLevel = curScore >= 18 ? 3 : curScore >= 8 ? 2 : 1;
            if (nextLevel !== curLevel) {
              curLevel = nextLevel;
              setLevel(nextLevel);
            }
            setScore(curScore);
            onScoreRef.current(curScore, 'higher');
            playSound('coin', mutedRef.current);
          } else if (c.x < -10) {
            c.active = false;
            c.mesh.visible = false;
          }
        }

        // Ground or ceiling crash
        if (birdY < -2.92 || birdY > 3.65) {
          gameStateRef.current = 'GAME_OVER';
          setGameState('GAME_OVER');
          shake.add(0.85);
          spawnPuffs(-2.2, birdY, 8);
          onScoreRef.current(curScore, 'higher');
          playSound('impact', mutedRef.current);
          playSound('error', mutedRef.current);
        }
      }

      camera.position.set(shake.offsetX, 0.7 + shake.offsetY, 9.8);
      camera.lookAt(0.8, 0.3, 0);
      renderer.render(scene, camera);
      frameId = scheduleNext(tick);
    };
    frameId = scheduleNext(tick);

    return () => {
      disposed = true;
      cancelFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      simActionsRef.current = null;
      woodTex.dispose();
      groundMat.dispose();
      dirtStripMat.dispose();
      postGeo.dispose();
      postMat.dispose();
      puffGeo.dispose();
      cloudMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      eyeGeo.dispose();
      pupilGeo.dispose();
      wingGeo.dispose();
      bodyMat.dispose();
      bellyMat.dispose();
      wingMat.dispose();
      beakMat.dispose();
      eyeWhiteMat.dispose();
      pupilMat.dispose();
      shaftGeo.dispose();
      collarGeo.dispose();
      pipeBodyMat.dispose();
      pipeRimMat.dispose();
      coinGeo.dispose();
      coinRingGeo.dispose();
      coinMat.dispose();
      puffPGeo.dispose();
      puffPMat.dispose();
      studio.dispose();
    };
  }, []);

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-3 select-none" data-game-state={gameState}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-ink-muted">
        <div className="flex items-center gap-3 tabular-nums">
          <span>
            Cấp <strong className="text-ink">{level}</strong> · {BIOME_NAMES[level - 1]}
          </span>
        </div>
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
      </div>

      <div className="relative w-full aspect-[16/10] min-h-[280px] sm:min-h-[340px] rounded-xl overflow-hidden border border-hairline bg-surface-muted">
        <div ref={mountRef} className="w-full h-full touch-none cursor-pointer" />

        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-ink/30 flex flex-col items-center justify-center p-4 text-center">
            <div className="bg-surface border border-hairline rounded-xl px-6 py-5 shadow-md max-w-xs w-full">
              <h3 className="font-display font-bold text-xl text-ink mb-1">Chim Nhảy Ống 3D</h3>
              <p className="text-xs text-ink-muted mb-4">
                Vượt qua ống xanh, ăn xu vàng (+2 điểm) và mở khóa 3 bối cảnh ngày, hoàng hôn, đêm sao.
              </p>
              <button
                type="button"
                data-start="true"
                onClick={triggerStart}
                className="w-full px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
              >
                Bay ngay
              </button>
            </div>
          </div>
        )}

        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-ink/35 flex flex-col items-center justify-center p-4 text-center animate-pop-in">
            <div className="bg-surface border border-hairline rounded-xl px-6 py-5 shadow-md max-w-xs w-full">
              <p className="text-xs text-ink-muted mb-1">Chạm chướng ngại ở Cấp {level}</p>
              <p className="font-mono text-4xl font-bold text-ink tabular-nums mb-4">{score}</p>
              <button
                type="button"
                data-start="true"
                onClick={triggerStart}
                className="inline-flex items-center justify-center gap-2 w-full px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Bay lại
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            triggerFlap();
          }}
          className="px-8 py-2.5 rounded-lg bg-ink hover:opacity-90 text-white text-sm font-semibold cursor-pointer"
        >
          Vỗ cánh (Space / Chạm)
        </button>
      </div>
    </div>
  );
}
