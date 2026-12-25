import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowUp, RotateCcw} from 'lucide-react';
import * as THREE from 'three';
import {playSound} from '../lib/sound';
import {ShakeController} from '../lib/gameFx';
import {createContactShadow, createSandTexture, createStudioScene} from '../lib/threeSetup';
import type {GameState, MiniGameProps} from '../types';

const STAGE_NAMES = ['Sa mạc trưa nắng', 'Hẻm núi hoàng hôn', 'Đêm sa mạc trăng sáng'];
const _bgColor = new THREE.Color();
const _targetBg = new THREE.Color();

interface Obst3D {
  group: THREE.Group;
  kind: 'cactus-s' | 'cactus-l' | 'bird';
  x: number;
  y: number;
  w: number;
  h: number;
  active: boolean;
}

interface Gem3D {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  active: boolean;
}

export function DinoRun3DGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [stage, setStage] = useState(1);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const onPlayStartRef = useRef(onPlayStart);
  onPlayStartRef.current = onPlayStart;

  const gameStateRef = useRef<GameState>('TITLE_MENU');
  const actionsRef = useRef<{
    jump: () => void;
    duck: (val: boolean) => void;
    start: () => void;
  } | null>(null);

  const jump = useCallback(() => actionsRef.current?.jump(), []);
  const setDuck = useCallback((val: boolean) => actionsRef.current?.duck(val), []);
  const start = useCallback(() => actionsRef.current?.start(), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        actionsRef.current?.jump();
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        actionsRef.current?.duck(true);
      } else if (e.key.toLowerCase() === 'r' && gameStateRef.current !== 'TITLE_MENU') {
        e.preventDefault();
        actionsRef.current?.start();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        actionsRef.current?.duck(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0x8cc9e8,
      fogNear: 20,
      fogFar: 52,
      cameraPos: [-1.4, 2.75, 9.2],
      fov: 42,
      shadowSize: 10,
    });
    const {scene, camera, renderer, scheduleNext, cancelFrame} = studio;
    camera.lookAt(0.9, 1.0, 0);

    // Desert sky sun disc for warm horizon depth
    const sunGeo = new THREE.SphereGeometry(1.35, 16, 12);
    const sunMat = new THREE.MeshBasicMaterial({color: 0xffe49e});
    const sunDisc = new THREE.Mesh(sunGeo, sunMat);
    sunDisc.position.set(11.5, 5.2, -19);
    scene.add(sunDisc);

    // Desert highway & textured sand ground
    const sandTex = createSandTexture(renderer);
    const sandMat = new THREE.MeshStandardMaterial({map: sandTex, roughness: 0.94});
    const sandFloor = new THREE.Mesh(new THREE.BoxGeometry(56, 0.4, 30), sandMat);
    sandFloor.position.set(0, -0.2, -4);
    sandFloor.receiveShadow = true;
    scene.add(sandFloor);

    const trackMat = new THREE.MeshStandardMaterial({color: 0xb88b54, roughness: 0.9});
    const track = new THREE.Mesh(new THREE.BoxGeometry(52, 0.08, 2.5), trackMat);
    track.position.set(0, 0.02, 0);
    track.receiveShadow = true;
    scene.add(track);

    const curbMat = new THREE.MeshStandardMaterial({color: 0x8c5e34, roughness: 0.9});
    const curbGeo = new THREE.BoxGeometry(52, 0.12, 0.18);
    const curbFront = new THREE.Mesh(curbGeo, curbMat);
    curbFront.position.set(0, 0.04, 1.32);
    scene.add(curbFront);
    const curbBack = new THREE.Mesh(curbGeo, curbMat);
    curbBack.position.set(0, 0.04, -1.32);
    scene.add(curbBack);

    // Scrolling desert rocks & distant terracotta mesas
    const pebbleGeo = new THREE.DodecahedronGeometry(0.18, 0);
    const pebbleMat = new THREE.MeshStandardMaterial({color: 0x73563a, roughness: 0.9});
    const pebbles: THREE.Mesh[] = [];
    for (let i = 0; i < 16; i++) {
      const p = new THREE.Mesh(pebbleGeo, pebbleMat);
      p.position.set(-10 + i * 1.9, 0.1, i % 2 === 0 ? 1.7 : -1.78);
      p.scale.setScalar(0.65 + (i % 3) * 0.35);
      scene.add(p);
      pebbles.push(p);
    }

    const mesaMat = new THREE.MeshStandardMaterial({color: 0xb86d48, roughness: 0.94});
    const mesaGeo = new THREE.CylinderGeometry(1.4, 2.5, 2.9, 6);
    const mesas: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(mesaGeo, mesaMat);
      m.position.set(-4 + i * 9.0, 1.25, -11.5 - (i % 2) * 3.0);
      m.scale.set(1.35, 0.85 + (i % 3) * 0.4, 1.1);
      scene.add(m);
      mesas.push(m);
    }

    // Contact shadow under Dino
    const dinoShadow = createContactShadow(0.95, 0.38);
    dinoShadow.position.set(-3.4, 0.07, 0);
    scene.add(dinoShadow);

    // Composite Multi-Part 3D T-Rex (11 components)
    const dinoGroup = new THREE.Group();
    const dinoDarkMat = new THREE.MeshStandardMaterial({color: 0x1f4038, roughness: 0.58});
    const dinoBellyMat = new THREE.MeshStandardMaterial({color: 0x4f786c, roughness: 0.62});
    const dinoEyeMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.2});
    const dinoPupilMat = new THREE.MeshStandardMaterial({color: 0x111317, roughness: 0.15});

    const dinoBodyPivot = new THREE.Group();
    dinoGroup.add(dinoBodyPivot);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.52), dinoDarkMat);
    torso.position.set(0, 0.72, 0);
    torso.castShadow = true;
    dinoBodyPivot.add(torso);

    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.54), dinoBellyMat);
    belly.position.set(0.08, 0.66, 0);
    dinoBodyPivot.add(belly);

    const headGroup = new THREE.Group();
    headGroup.position.set(0.32, 1.24, 0);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.42, 0.44), dinoDarkMat);
    skull.position.set(0.14, 0.04, 0);
    skull.castShadow = true;
    headGroup.add(skull);

    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.36), dinoBellyMat);
    jaw.position.set(0.16, -0.18, 0);
    headGroup.add(jaw);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), dinoEyeMat);
    eye.position.set(0.24, 0.12, 0.22);
    headGroup.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), dinoPupilMat);
    pupil.position.set(0.27, 0.12, 0.27);
    headGroup.add(pupil);
    dinoBodyPivot.add(headGroup);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.24, 0.26), dinoDarkMat);
    tail.position.set(-0.56, 0.62, 0);
    tail.rotation.z = 0.25;
    tail.castShadow = true;
    dinoBodyPivot.add(tail);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.12), dinoDarkMat);
    arm.position.set(0.42, 0.74, 0.24);
    dinoBodyPivot.add(arm);

    const legGeo = new THREE.BoxGeometry(0.2, 0.44, 0.16);
    const leftLeg = new THREE.Mesh(legGeo, dinoDarkMat);
    leftLeg.position.set(-0.08, 0.22, 0.16);
    leftLeg.castShadow = true;
    dinoGroup.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, dinoDarkMat);
    rightLeg.position.set(0.12, 0.22, -0.16);
    rightLeg.castShadow = true;
    dinoGroup.add(rightLeg);

    dinoGroup.position.set(-3.4, 0.05, 0);
    scene.add(dinoGroup);

    // Cactus & Pterodactyl helper builders
    const cactusMat = new THREE.MeshStandardMaterial({color: 0x1e5c45, roughness: 0.68});
    const buildCactus = (tall: boolean) => {
      const g = new THREE.Group();
      const h = tall ? 1.25 : 0.88;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, h, 10), cactusMat);
      trunk.position.y = h / 2;
      trunk.castShadow = true;
      g.add(trunk);

      const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, h * 0.46, 8), cactusMat);
      armL.position.set(0, h * 0.56, -0.24);
      armL.rotation.x = 0.28;
      armL.castShadow = true;
      g.add(armL);

      const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, h * 0.4, 8), cactusMat);
      armR.position.set(0, h * 0.48, 0.24);
      armR.rotation.x = -0.28;
      armR.castShadow = true;
      g.add(armR);
      return g;
    };

    const birdMat = new THREE.MeshStandardMaterial({color: 0x4b5563, roughness: 0.48});
    const birdBeakMat = new THREE.MeshStandardMaterial({color: 0xd99b26, roughness: 0.4});
    const buildPtero = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.2, 0.24), birdMat);
      body.castShadow = true;
      g.add(body);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 8), birdBeakMat);
      beak.rotation.z = Math.PI / 2;
      beak.position.set(-0.46, 0.02, 0);
      g.add(beak);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.72), birdMat);
      wingL.position.set(0, 0.08, 0.4);
      wingL.name = 'wingL';
      g.add(wingL);
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.72), birdMat);
      wingR.position.set(0, 0.08, -0.4);
      wingR.name = 'wingR';
      g.add(wingR);
      return g;
    };

    const obstPool: Obst3D[] = [
      {group: buildCactus(false), kind: 'cactus-s', x: 16, y: 0.05, w: 0.46, h: 0.88, active: false},
      {group: buildCactus(true), kind: 'cactus-l', x: 16, y: 0.05, w: 0.52, h: 1.25, active: false},
      {group: buildCactus(false), kind: 'cactus-s', x: 16, y: 0.05, w: 0.46, h: 0.88, active: false},
      {group: buildCactus(true), kind: 'cactus-l', x: 16, y: 0.05, w: 0.52, h: 1.25, active: false},
      {group: buildPtero(), kind: 'bird', x: 16, y: 1.25, w: 0.75, h: 0.36, active: false},
      {group: buildPtero(), kind: 'bird', x: 16, y: 1.25, w: 0.75, h: 0.36, active: false},
    ];
    for (const o of obstPool) {
      o.group.visible = false;
      scene.add(o.group);
    }

    // Collectible amber gems
    const gemGeo = new THREE.OctahedronGeometry(0.24, 0);
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.45,
      metalness: 0.55,
      roughness: 0.18,
    });
    const gems: Gem3D[] = [];
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(gemGeo, gemMat);
      m.visible = false;
      m.castShadow = true;
      scene.add(m);
      gems.push({mesh: m, x: 0, y: 0, active: false});
    }

    // Simulation state
    let dinoY = 0.05;
    let dinoVy = 0;
    let ducking = false;
    let jumpBuffer = 0;
    let landSquash = 0;
    let curScore = 0;
    let curStage = 1;
    let speed = 7.6;
    let spawnTimer = 1.1;

    const resetAndStart = () => {
      dinoY = 0.05;
      dinoVy = 0;
      ducking = false;
      jumpBuffer = 0;
      landSquash = 0;
      curScore = 0;
      curStage = 1;
      speed = 7.6;
      spawnTimer = 0.9;
      setScore(0);
      setStage(1);
      for (const o of obstPool) {
        o.active = false;
        o.group.visible = false;
      }
      for (const g of gems) {
        g.active = false;
        g.mesh.visible = false;
      }
      gameStateRef.current = 'PLAYING';
      setGameState('PLAYING');
      onPlayStartRef.current();
      playSound('click', mutedRef.current);
    };

    actionsRef.current = {
      jump: () => {
        if (gameStateRef.current !== 'PLAYING') {
          resetAndStart();
          return;
        }
        jumpBuffer = 0.14;
      },
      duck: (val) => {
        ducking = val;
        if (val && dinoY > 0.08) dinoVy -= 5.8;
      },
      start: resetAndStart,
    };

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) studio.resize(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(container);

    let lastNow = performance.now();
    let elapsed = 0;
    const shake = new ShakeController(0.3, 2.8);
    let frameId = 0;
    let disposed = false;
    let hudScoreLast = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      elapsed += dt;
      shake.update(dt, elapsed);
      landSquash = Math.max(0, landSquash - dt * 5.2);
      jumpBuffer = Math.max(0, jumpBuffer - dt);

      const targetBg = curStage === 1 ? 0x8cc9e8 : curStage === 2 ? 0xeb9e6b : 0x162033;
      _targetBg.setHex(targetBg);
      if (scene.background instanceof THREE.Color) {
        _bgColor.copy(scene.background).lerp(_targetBg, 1 - Math.exp(-3 * dt));
        scene.background.copy(_bgColor);
        if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(_bgColor);
      }

      const activeSpeed = gameStateRef.current === 'PLAYING' ? speed : 2.2;
      for (const p of pebbles) {
        p.position.x -= activeSpeed * dt;
        if (p.position.x < -12) p.position.x += 16 * 1.9;
      }
      for (const m of mesas) {
        m.position.x -= activeSpeed * 0.25 * dt;
        if (m.position.x < -16) m.position.x += 5 * 9.0;
      }

      if (gameStateRef.current === 'PLAYING') {
        speed = Math.min(16.5, 7.6 + curScore * 0.012);
        curScore += 14 * (speed / 7.6) * dt;
        const intScore = Math.floor(curScore);
        if (intScore !== hudScoreLast) {
          hudScoreLast = intScore;
          setScore(intScore);
          const nextStage = intScore >= 350 ? 3 : intScore >= 150 ? 2 : 1;
          if (nextStage !== curStage) {
            curStage = nextStage;
            setStage(nextStage);
            playSound('win', mutedRef.current);
          }
        }

        // Input-buffered jump & landing squash
        if (jumpBuffer > 0 && dinoY <= 0.08) {
          dinoVy = 11.6;
          jumpBuffer = 0;
          landSquash = -0.35;
          playSound('jump', mutedRef.current);
        }
        const wasAirborne = dinoY > 0.08;
        dinoVy -= 29.5 * dt;
        dinoY += dinoVy * dt;
        if (dinoY <= 0.05) {
          dinoY = 0.05;
          if (wasAirborne && dinoVy < -4) {
            landSquash = 0.55;
            playSound('land', mutedRef.current);
          }
          dinoVy = 0;
        }
        dinoGroup.position.y = dinoY;
        const sqY = 1 - landSquash * 0.22;
        const sqX = 1 + landSquash * 0.14;
        dinoGroup.scale.set(sqX, sqY, sqX);

        // Running leg animation & crouch stance
        const isGrounded = dinoY <= 0.08;
        const crouchTarget = ducking && isGrounded ? -0.34 : 0;
        dinoBodyPivot.position.y = THREE.MathUtils.damp(dinoBodyPivot.position.y, crouchTarget, 18, dt);
        dinoBodyPivot.rotation.z = THREE.MathUtils.damp(
          dinoBodyPivot.rotation.z,
          ducking && isGrounded ? -0.28 : 0,
          18,
          dt,
        );
        if (isGrounded) {
          const swing = Math.sin(elapsed * speed * 2.2) * 0.55;
          leftLeg.rotation.z = swing;
          rightLeg.rotation.z = -swing;
        } else {
          leftLeg.rotation.z = 0.22;
          rightLeg.rotation.z = -0.18;
        }
        dinoShadow.scale.setScalar(Math.max(0.45, 1 - (dinoY - 0.05) * 0.2));

        // Spawn obstacles
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const allowBird = curScore >= 90;
          const wantBird = allowBird && Math.random() < 0.3;
          const candidate = obstPool.find((o) => !o.active && (wantBird ? o.kind === 'bird' : o.kind !== 'bird'));
          if (candidate) {
            candidate.active = true;
            candidate.x = 14;
            candidate.y =
              candidate.kind === 'bird' ? (Math.random() < 0.5 ? 1.05 : 1.75) : 0.05;
            candidate.group.position.set(candidate.x, candidate.y, 0);
            candidate.group.visible = true;

            // Occasional amber gem above cactus or along low lane
            if (Math.random() < 0.42) {
              const g = gems.find((item) => !item.active);
              if (g) {
                g.active = true;
                g.x = candidate.kind === 'bird' ? 16.5 : 14;
                g.y = candidate.kind === 'bird' ? 0.65 : 2.1;
                g.mesh.position.set(g.x, g.y, 0);
                g.mesh.visible = true;
              }
            }
          }
          spawnTimer = Math.max(0.68, 1.55 - (speed - 7.6) * 0.07 + Math.random() * 0.45);
        }

        // Dino hitbox
        const dinoTop = dinoY + (ducking && isGrounded ? 0.96 : 1.48);
        const dinoBot = dinoY + 0.05;

        for (const o of obstPool) {
          if (!o.active) continue;
          o.x -= (o.kind === 'bird' ? speed * 1.12 : speed) * dt;
          o.group.position.x = o.x;
          if (o.kind === 'bird') {
            const wL = o.group.getObjectByName('wingL');
            const wR = o.group.getObjectByName('wingR');
            const flap = Math.sin(elapsed * 14) * 0.45;
            if (wL) wL.rotation.x = flap;
            if (wR) wR.rotation.x = -flap;
          }

          const hitX = Math.abs(o.x - -3.4) < o.w * 0.5 + 0.3;
          const obsBot = o.kind === 'bird' ? o.y - 0.16 : 0.05;
          const obsTop = o.kind === 'bird' ? o.y + 0.16 : o.h;
          const hitY = dinoBot < obsTop && dinoTop > obsBot;

          if (hitX && hitY) {
            gameStateRef.current = 'GAME_OVER';
            setGameState('GAME_OVER');
            shake.add(0.9);
            const finalS = Math.floor(curScore);
            setScore(finalS);
            onScoreRef.current(finalS, 'higher');
            playSound('impact', mutedRef.current);
            playSound('error', mutedRef.current);
            break;
          }
          if (o.x < -12) {
            o.active = false;
            o.group.visible = false;
          }
        }

        for (const g of gems) {
          if (!g.active) continue;
          g.x -= speed * dt;
          g.mesh.position.set(g.x, g.y + Math.sin(elapsed * 5) * 0.12, 0);
          g.mesh.rotation.y = elapsed * 3;
          if (Math.abs(g.x - -3.4) < 0.65 && g.y > dinoBot - 0.2 && g.y < dinoTop + 0.3) {
            g.active = false;
            g.mesh.visible = false;
            shake.add(0.18);
            curScore += 25;
            setScore(Math.floor(curScore));
            playSound('coin', mutedRef.current);
          } else if (g.x < -12) {
            g.active = false;
            g.mesh.visible = false;
          }
        }
      }

      // Dynamic FOV speed kick + camera shake
      const targetFov = gameStateRef.current === 'PLAYING' ? 42 + Math.max(0, speed - 7.6) * 0.55 : 42;
      if (Math.abs(camera.fov - targetFov) > 0.08) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 4, dt);
        camera.updateProjectionMatrix();
      }
      camera.position.set(-1.4 + shake.offsetX, 2.75 + shake.offsetY, 9.2);
      camera.lookAt(0.9, 1.0, 0);

      renderer.render(scene, camera);
      frameId = scheduleNext(tick);
    };
    frameId = scheduleNext(tick);

    return () => {
      disposed = true;
      cancelFrame(frameId);
      ro.disconnect();
      actionsRef.current = null;
      sunGeo.dispose();
      sunMat.dispose();
      sandTex.dispose();
      sandMat.dispose();
      trackMat.dispose();
      curbGeo.dispose();
      curbMat.dispose();
      pebbleGeo.dispose();
      pebbleMat.dispose();
      mesaGeo.dispose();
      mesaMat.dispose();
      dinoDarkMat.dispose();
      dinoBellyMat.dispose();
      dinoEyeMat.dispose();
      dinoPupilMat.dispose();
      legGeo.dispose();
      cactusMat.dispose();
      birdMat.dispose();
      birdBeakMat.dispose();
      gemGeo.dispose();
      gemMat.dispose();
      studio.dispose();
    };
  }, []);

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-3 select-none" data-game-state={gameState}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-ink-muted">
        <span>
          Chặng <strong className="text-ink">{stage}</strong> · {STAGE_NAMES[stage - 1]}
        </span>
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

      <div className="relative w-full aspect-[16/9] min-h-[250px] sm:min-h-[310px] rounded-xl overflow-hidden border border-hairline bg-surface-muted">
        <div
          ref={mountRef}
          onPointerDown={jump}
          className="w-full h-full touch-none cursor-pointer"
        />

        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-ink/30 flex flex-col items-center justify-center p-4 text-center">
            <div className="bg-surface border border-hairline rounded-xl px-6 py-5 shadow-md max-w-xs w-full">
              <h3 className="font-display font-bold text-xl text-ink mb-1">Khủng Long 3D</h3>
              <p className="text-xs text-ink-muted mb-4">
                Nhảy qua xương rồng, cúi tránh thằn lằn bay và nhặt đá hổ phách (+25 điểm) qua 3 chặng sa mạc.
              </p>
              <button
                type="button"
                data-start="true"
                onClick={start}
                className="w-full px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
              >
                Chạy ngay
              </button>
            </div>
          </div>
        )}

        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-ink/35 flex flex-col items-center justify-center p-4 text-center animate-pop-in">
            <div className="bg-surface border border-hairline rounded-xl px-6 py-5 shadow-md max-w-xs w-full">
              <p className="text-xs text-ink-muted mb-1">Đâm chướng ngại ở Chặng {stage}</p>
              <p className="font-mono text-4xl font-bold text-ink tabular-nums mb-4">{score}</p>
              <button
                type="button"
                data-start="true"
                onClick={start}
                className="inline-flex items-center justify-center gap-2 w-full px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Chạy lại
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onPointerDown={() => setDuck(true)}
          onPointerUp={() => setDuck(false)}
          onPointerLeave={() => setDuck(false)}
          onPointerCancel={() => setDuck(false)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-surface border border-hairline active:bg-surface-muted text-sm font-medium text-ink cursor-pointer"
        >
          <ArrowDown className="w-4 h-4" />
          Giữ để cúi
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            jump();
          }}
          className="inline-flex items-center gap-1.5 px-7 py-2.5 rounded-lg bg-ink text-white active:opacity-85 text-sm font-semibold cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
          Nhảy (Space)
        </button>
      </div>
    </div>
  );
}
