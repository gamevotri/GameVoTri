import {useEffect, useRef} from 'react';
import * as THREE from 'three';
import {createSandTexture, createStudioScene} from '../../lib/threeSetup';
import {playSound} from '../../lib/sound';
import {
  buildBalloon3D,
  buildCloud,
  buildDuck3D,
  buildPalmTree,
  buildPineTree,
  buildStarfighter3D,
  buildTurtle3D,
  makeCheckeredTexture,
  makeWaterTexture,
} from './classroom3dModels';
import {
  RACE_3D_SPEED_UNITS_PER_SEC,
  RACE_EVENT_INTERVAL_SEC,
  RACE_MAX_DURATION_SEC,
  clampDurationSeconds,
  computePackCohesionFactor,
  computePackMedianProgress,
  computeRace3DWorldLength,
  computeRaceBoostCount,
  computeRequiredFinishers,
  createBoostPads,
  createRaceTwistEvent,
  getBoostShapeMeta,
  selectDropOffRacers,
  type BoostShape,
  type RaceEventKind,
} from './eduToolsLogic';
import type {ClassroomRaceMode} from './ClassroomRaceGame';

const RACER_COLORS = [
  {color: '#f5b82e', accent: '#e04626'},
  {color: '#5ba4cf', accent: '#1f5a82'},
  {color: '#e87a64', accent: '#b8321b'},
  {color: '#6ec49c', accent: '#236b4a'},
  {color: '#a389d4', accent: '#5b3c94'},
  {color: '#f49ac1', accent: '#ad356b'},
  {color: '#56c2c2', accent: '#1b6f6f'},
  {color: '#f29f4b', accent: '#9e510b'},
];

const _proj = new THREE.Vector3();

interface Classroom3DRaceStageProps {
  mode: ClassroomRaceMode;
  students: string[];
  durationSec: number;
  pickCount: number;
  dropOffEnabled: boolean;
  runTrigger: number;
  resetTrigger: number;
  boostTrigger: number;
  muted: boolean;
  onEventBanner: (text: string | null) => void;
  onActiveCountChange: (activeCount: number, droppedCount: number) => void;
  onFinishProgress?: (finishedNames: string[], requiredCount: number) => void;
  onFinalStretch: () => void;
  onFinish: (winnerName: string, ranked: string[], droppedNames: string[]) => void;
}

export function Classroom3DRaceStage({
  mode,
  students,
  durationSec,
  pickCount,
  dropOffEnabled,
  runTrigger,
  resetTrigger,
  boostTrigger,
  muted,
  onEventBanner,
  onActiveCountChange,
  onFinishProgress,
  onFinalStretch,
  onFinish,
}: Classroom3DRaceStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelsRef = useRef<HTMLDivElement | null>(null);
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const minimapDotsRef = useRef<HTMLDivElement | null>(null);

  const studentsRef = useRef(students);
  const durationRef = useRef(durationSec);
  const pickCountRef = useRef(pickCount);
  const dropOffRef = useRef(dropOffEnabled);
  const mutedRef = useRef(muted);
  const onBannerRef = useRef(onEventBanner);
  const onActiveRef = useRef(onActiveCountChange);
  const onFinishProgressRef = useRef(onFinishProgress);
  const onFinalRef = useRef(onFinalStretch);
  const onFinishRef = useRef(onFinish);
  const startFnRef = useRef<(() => void) | null>(null);
  const resetFnRef = useRef<(() => void) | null>(null);
  const boostFnRef = useRef<(() => void) | null>(null);
  const syncDurationFnRef = useRef<((dur: number) => void) | null>(null);
  const lastRunRef = useRef(runTrigger);
  const lastResetRef = useRef(resetTrigger);
  const lastBoostRef = useRef(boostTrigger);

  studentsRef.current = students;
  durationRef.current = durationSec;
  pickCountRef.current = pickCount;
  dropOffRef.current = dropOffEnabled;
  mutedRef.current = muted;
  onBannerRef.current = onEventBanner;
  onActiveRef.current = onActiveCountChange;
  onFinishProgressRef.current = onFinishProgress;
  onFinalRef.current = onFinalStretch;
  onFinishRef.current = onFinish;

  useEffect(() => {
    syncDurationFnRef.current?.(durationSec);
  }, [durationSec]);

  useEffect(() => {
    if (runTrigger !== lastRunRef.current) {
      lastRunRef.current = runTrigger;
      startFnRef.current?.();
    }
  }, [runTrigger]);

  useEffect(() => {
    if (resetTrigger !== lastResetRef.current) {
      lastResetRef.current = resetTrigger;
      resetFnRef.current?.();
    }
  }, [resetTrigger]);

  useEffect(() => {
    if (boostTrigger !== lastBoostRef.current) {
      lastBoostRef.current = boostTrigger;
      boostFnRef.current?.();
    }
  }, [boostTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSpace = mode === 'spaceship';
    const isTrack = mode === 'duck' || mode === 'turtle';

    const studio = createStudioScene(container, {
      bgHex:
        mode === 'duck'
          ? 0xaeddf2
          : mode === 'turtle'
            ? 0xf2e3c6
            : mode === 'balloon'
              ? 0xf0eaf8
              : 0x111622,
      fogNear: isTrack ? 22 : 16,
      fogFar: isTrack ? 68 : 42,
      cameraPos: isTrack ? [2.2, 7.5, 13.0] : [0, 1.4, 11.2],
      fov: 42,
      shadowSize: 12,
    });
    const {scene, camera, renderer} = studio;

    let worldLen = isTrack ? computeRace3DWorldLength(durationRef.current) : 12;
    let waterTex: THREE.CanvasTexture | null = null;
    let sandTex: THREE.CanvasTexture | null = null;
    const trackEnvRoot = new THREE.Group();
    scene.add(trackEnvRoot);

    if (mode === 'duck') {
      waterTex = makeWaterTexture(renderer, '#369dc2', '#90e3f4');
    } else if (mode === 'turtle') {
      sandTex = createSandTexture(renderer);
      waterTex = makeWaterTexture(renderer, '#45a8cc', '#b8eef9');
    } else if (mode === 'balloon') {
      for (let i = 0; i < 4; i++) {
        const cloud = buildCloud(0.95 - (i % 2) * 0.2);
        cloud.position.set(-7 + i * 5, 3.2 - (i % 2) * 1.4, -7 - (i % 2) * 2);
        scene.add(cloud);
      }
    } else {
      const starGeo = new THREE.BufferGeometry();
      const count = 180;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 36;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
        positions[i * 3 + 2] = -6 - Math.random() * 14;
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const stars = new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({color: 0xffffff, size: 0.14}),
      );
      scene.add(stars);
    }

    const rebuildTrackEnvironment = (len: number) => {
      if (!isTrack) return;
      while (trackEnvRoot.children.length > 0) trackEnvRoot.remove(trackEnvRoot.children[0]);
      const fullLen = len + 56;

      if (mode === 'duck' && waterTex) {
        waterTex.repeat.set(Math.max(8, Math.round(fullLen / 7)), 4);
        const river = new THREE.Mesh(
          new THREE.PlaneGeometry(fullLen, 16),
          new THREE.MeshStandardMaterial({map: waterTex, roughness: 0.25, metalness: 0.1}),
        );
        river.rotation.x = -Math.PI / 2;
        river.position.set(len / 2 + 4, 0, 0);
        river.receiveShadow = true;
        trackEnvRoot.add(river);

        const bank = new THREE.Mesh(
          new THREE.BoxGeometry(fullLen, 0.9, 6),
          new THREE.MeshStandardMaterial({color: 0x7cb56b, roughness: 0.85}),
        );
        bank.position.set(len / 2 + 4, 0.1, -8.5);
        trackEnvRoot.add(bank);

        const treeStep = Math.max(9, Math.ceil((len + 14) / 60));
        for (let x = 2; x < len + 18; x += treeStep) {
          const tree = buildPineTree(0.75 + (x % 3) * 0.12);
          tree.position.set(x, 0.5, -7.2);
          trackEnvRoot.add(tree);
        }
      } else if (mode === 'turtle' && sandTex && waterTex) {
        sandTex.repeat.set(Math.max(8, Math.round(fullLen / 7.5)), 4);
        const beach = new THREE.Mesh(
          new THREE.PlaneGeometry(fullLen, 16),
          new THREE.MeshStandardMaterial({map: sandTex, roughness: 0.92}),
        );
        beach.rotation.x = -Math.PI / 2;
        beach.position.set(len / 2 + 4, 0, 0);
        beach.receiveShadow = true;
        trackEnvRoot.add(beach);

        waterTex.repeat.set(Math.max(8, Math.round(fullLen / 7)), 2);
        const sea = new THREE.Mesh(
          new THREE.PlaneGeometry(fullLen, 8),
          new THREE.MeshStandardMaterial({map: waterTex, roughness: 0.25}),
        );
        sea.rotation.x = -Math.PI / 2;
        sea.position.set(len / 2 + 4, 0.02, -9.5);
        trackEnvRoot.add(sea);

        const palmStep = Math.max(10, Math.ceil((len + 14) / 52));
        for (let x = 3; x < len + 18; x += palmStep) {
          const palm = buildPalmTree(0.85);
          palm.position.set(x, 0, -6.2);
          trackEnvRoot.add(palm);
        }
      }

      const finishGroup = new THREE.Group();
      const checkTex = makeCheckeredTexture(renderer);
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 1.4, 12),
        new THREE.MeshStandardMaterial({map: checkTex, roughness: 0.4}),
      );
      banner.position.y = 3.2;
      finishGroup.add(banner);
      const postMat = new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.4});
      for (const sz of [-5.8, 5.8]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.2, 10), postMat);
        post.position.set(0, 2.1, sz);
        finishGroup.add(post);
      }
      const lineStrip = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 12),
        new THREE.MeshBasicMaterial({map: checkTex}),
      );
      lineStrip.rotation.x = -Math.PI / 2;
      lineStrip.position.y = 0.03;
      finishGroup.add(lineStrip);
      finishGroup.position.set(len, 0, 0);
      trackEnvRoot.add(finishGroup);
    };

    rebuildTrackEnvironment(worldLen);

    interface BoostPad3D {
      progress: number;
      lane: number;
      shape: BoostShape;
      used: boolean;
      mesh: THREE.Group;
    }

    interface Racer3D {
      name: string;
      color: string;
      group: THREE.Group;
      labelEl: HTMLDivElement;
      dotEl: HTMLDivElement | null;
      boostRingMesh?: THREE.Mesh;
      ufoGroup?: THREE.Group;
      cloudCarryMesh?: THREE.Group;
      worldX: number;
      progress: number;
      laneZ: number;
      burstFactor: number;
      burstTimer: number;
      wobble: number;
      effectTimer: number;
      effectMult: number;
      effectLabel: string;
      effectKind: RaceEventKind | 'pullback' | null;
      pendingPullbackChance: number;
      pendingPullbackMult: number;
      pullbackTimer: number;
      droppedOff: boolean;
      leaving: boolean;
      leaveTimer: number;
      leaveDirZ: number;
      finished: boolean;
      finishRank: number;
      coastOffset: number;
      x: number;
      y: number;
      vx: number;
      vy: number;
      eliminated: boolean;
      elimOrder: number;
      shielded: boolean;
      shieldMesh?: THREE.Mesh;
    }

    const racers: Racer3D[] = [];
    const boostPads: BoostPad3D[] = [];
    const finishedOrder: string[] = [];
    const racersRoot = new THREE.Group();
    const padsRoot = new THREE.Group();
    scene.add(padsRoot);
    scene.add(racersRoot);

    const buildBoostPads = (laneCount: number) => {
      while (padsRoot.children.length > 0) padsRoot.remove(padsRoot.children[0]);
      boostPads.length = 0;
      if (!isTrack) return;
      const padCount = Math.min(180, computeRaceBoostCount(durationRef.current));
      const specs = createBoostPads(laneCount, padCount);
      specs.forEach((sp) => {
        const g = new THREE.Group();
        const meta = getBoostShapeMeta(sp.shape);

        if (sp.shape === 'rocket') {
          // Pointed horizontal rocket cone pointing toward +X with rear fin glow
          const nose = new THREE.Mesh(
            new THREE.ConeGeometry(0.32, 0.92, 12),
            new THREE.MeshStandardMaterial({
              color: 0xea580c,
              emissive: 0xc2410c,
              emissiveIntensity: 0.65,
              roughness: 0.22,
            }),
          );
          nose.rotation.z = -Math.PI / 2;
          nose.position.y = 0.34;
          g.add(nose);
          const plume = new THREE.Mesh(
            new THREE.ConeGeometry(0.22, 0.45, 8),
            new THREE.MeshBasicMaterial({color: 0xfde047, transparent: true, opacity: 0.85}),
          );
          plume.rotation.z = Math.PI / 2;
          plume.position.set(-0.58, 0.34, 0);
          g.add(plume);
        } else if (sp.shape === 'star') {
          // Floating spinning golden-magenta double octahedron star crystal
          const s1 = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.42, 0),
            new THREE.MeshStandardMaterial({
              color: 0xfbbf24,
              emissive: 0xd97706,
              emissiveIntensity: 0.72,
              metalness: 0.55,
              roughness: 0.18,
            }),
          );
          s1.position.y = 0.45;
          g.add(s1);
          const halo = new THREE.Mesh(
            new THREE.TorusGeometry(0.56, 0.05, 8, 20),
            new THREE.MeshBasicMaterial({color: 0xfef08a, transparent: true, opacity: 0.78}),
          );
          halo.rotation.x = Math.PI / 2;
          halo.position.y = 0.1;
          g.add(halo);
        } else if (sp.shape === 'wave') {
          // Twin concentric cyan wave hydro rings
          for (const rad of [0.38, 0.62]) {
            const wRing = new THREE.Mesh(
              new THREE.TorusGeometry(rad, 0.075, 10, 22),
              new THREE.MeshStandardMaterial({
                color: 0x06b6d4,
                emissive: 0x0284c7,
                emissiveIntensity: 0.68,
                roughness: 0.2,
              }),
            );
            wRing.rotation.x = Math.PI / 2;
            wRing.position.y = rad === 0.38 ? 0.22 : 0.08;
            g.add(wRing);
          }
        } else {
          // Lightning diamond bolt prism + bright yellow chevron base
          const bolt = new THREE.Mesh(
            new THREE.BoxGeometry(0.28, 0.78, 0.16),
            new THREE.MeshStandardMaterial({
              color: 0xfacc15,
              emissive: 0xeab308,
              emissiveIntensity: 0.8,
              roughness: 0.2,
            }),
          );
          bolt.rotation.z = -0.35;
          bolt.position.y = 0.42;
          g.add(bolt);
          const disc = new THREE.Mesh(
            new THREE.CylinderGeometry(0.5, 0.5, 0.08, 14),
            new THREE.MeshBasicMaterial({color: meta.color, transparent: true, opacity: 0.42}),
          );
          disc.position.y = 0.04;
          g.add(disc);
        }

        const laneZ = -5.6 + (sp.lane + 0.5) * (11.2 / Math.max(1, laneCount));
        g.position.set(sp.progress * worldLen, 0.06, laneZ);
        padsRoot.add(g);
        boostPads.push({...sp, mesh: g});
      });
    };

    const buildAllRacers = (list: string[]) => {
      while (racersRoot.children.length > 0) racersRoot.remove(racersRoot.children[0]);
      if (labelsRef.current) labelsRef.current.innerHTML = '';
      if (minimapDotsRef.current) minimapDotsRef.current.innerHTML = '';
      racers.length = 0;

      const count = Math.max(1, list.length);
      list.forEach((name, idx) => {
        const pal = RACER_COLORS[idx % RACER_COLORS.length];
        const grp =
          mode === 'duck'
            ? buildDuck3D(pal.color, pal.accent, Math.max(0.36, Math.min(0.95, 5.5 / count)))
            : mode === 'turtle'
              ? buildTurtle3D(pal.color, pal.accent, Math.max(0.38, Math.min(0.98, 5.5 / count)))
              : mode === 'balloon'
                ? buildBalloon3D(pal.color, 0.92)
                : buildStarfighter3D(pal.color, pal.accent, 0.72);

        if (isSpace) {
          grp.rotation.x = Math.PI / 2;
        }

        let boostRingMesh: THREE.Mesh | undefined;
        let ufoGroup: THREE.Group | undefined;
        let cloudCarryMesh: THREE.Group | undefined;
        if (isTrack) {
          boostRingMesh = new THREE.Mesh(
            new THREE.TorusGeometry(0.75, 0.07, 8, 24),
            new THREE.MeshBasicMaterial({color: 0xf59e0b, transparent: true, opacity: 0.9}),
          );
          boostRingMesh.rotation.x = Math.PI / 2;
          boostRingMesh.position.y = 0.14;
          boostRingMesh.visible = false;
          grp.add(boostRingMesh);

          // Glowing UFO saucer + tractor beam cone attached to racer (shown only during 'ufo' event)
          ufoGroup = new THREE.Group();
          const saucer = new THREE.Mesh(
            new THREE.CylinderGeometry(0.5, 0.85, 0.24, 16),
            new THREE.MeshStandardMaterial({color: 0x94a3b8, metalness: 0.65, roughness: 0.22}),
          );
          saucer.position.y = 1.95;
          ufoGroup.add(saucer);
          const dome = new THREE.Mesh(
            new THREE.SphereGeometry(0.38, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
            new THREE.MeshBasicMaterial({color: 0x38bdf8, transparent: true, opacity: 0.88}),
          );
          dome.position.y = 2.02;
          ufoGroup.add(dome);
          const beam = new THREE.Mesh(
            new THREE.ConeGeometry(0.88, 2.3, 14, 1, true),
            new THREE.MeshBasicMaterial({
              color: 0x4ade80,
              transparent: true,
              opacity: 0.34,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          );
          beam.position.y = 0.9;
          ufoGroup.add(beam);
          ufoGroup.visible = false;
          grp.add(ufoGroup);

          // Fluffy cloud scoop carrying the racer (shown only during 'cloud_carry' event)
          cloudCarryMesh = buildCloud(0.55);
          cloudCarryMesh.position.y = -0.35;
          cloudCarryMesh.visible = false;
          grp.add(cloudCarryMesh);
        }

        let shieldMesh: THREE.Mesh | undefined;
        if (!isTrack) {
          shieldMesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.95, 16, 12),
            new THREE.MeshBasicMaterial({color: 0x38bdf8, transparent: true, opacity: 0.32, wireframe: true}),
          );
          shieldMesh.visible = false;
          grp.add(shieldMesh);
        }

        const laneZ = isTrack ? -5.6 + (idx + 0.5) * (11.2 / count) : 0;
        const startX = isTrack ? 0 : -5.4 + ((idx * 2.1) % 10.8);
        const startY = isTrack ? 0 : -2.1 + ((idx * 1.3) % 4.2);
        grp.position.set(startX, startY, laneZ);
        racersRoot.add(grp);

        const compactLabel = count > 10;
        const el = document.createElement('div');
        el.className =
          'absolute -translate-y-1/2 rounded leading-tight font-bold border whitespace-nowrap shadow-xs ' +
          (compactLabel ? 'px-1 py-0 text-[8.5px] ' : 'px-1.5 py-[1px] text-[9.5px] ') +
          (isTrack ? '-translate-x-full ' : '-translate-x-1/2 ') +
          (isSpace
            ? 'bg-white/95 text-[#1a1917] border-[#1a1917]/30'
            : 'bg-white/92 text-[#1a1917] border-[#1a1917]/40');
        el.textContent = name.length > 12 ? `${name.slice(0, 11)}…` : name;
        labelsRef.current?.appendChild(el);

        let dotEl: HTMLDivElement | null = null;
        if (isTrack && minimapDotsRef.current) {
          dotEl = document.createElement('div');
          dotEl.className = 'absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border border-white transition-opacity';
          dotEl.style.backgroundColor = pal.color;
          dotEl.style.left = '2%';
          minimapDotsRef.current.appendChild(dotEl);
        }

        racers.push({
          name,
          color: pal.color,
          group: grp,
          labelEl: el,
          dotEl,
          boostRingMesh,
          ufoGroup,
          cloudCarryMesh,
          worldX: 0,
          progress: 0,
          laneZ,
          burstFactor: 1,
          burstTimer: 0.25 + Math.random() * 0.4,
          wobble: Math.random() * Math.PI * 2,
          effectTimer: 0,
          effectMult: 1,
          effectLabel: '',
          effectKind: null,
          pendingPullbackChance: 0,
          pendingPullbackMult: 1,
          pullbackTimer: 0,
          droppedOff: false,
          leaving: false,
          leaveTimer: 0,
          leaveDirZ: laneZ >= 0 ? 1 : -1,
          finished: false,
          finishRank: 0,
          coastOffset: 0,
          x: startX,
          y: startY,
          vx: (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random() * 1.2),
          vy: (Math.random() > 0.5 ? 1 : -1) * (0.7 + Math.random() * 0.9),
          eliminated: false,
          elimOrder: 0,
          shielded: false,
          shieldMesh,
        });
      });

      finishedOrder.length = 0;
      onFinishProgressRef.current?.([], computeRequiredFinishers(count, pickCountRef.current));
      buildBoostPads(count);
      onActiveRef.current(count, 0);
    };

    buildAllRacers(studentsRef.current);

    let phase: 'idle' | 'running' | 'finished' = 'idle';
    let elapsed = 0;
    let camX = 3.5;
    let nextTwistAt = 2.0;
    let finalBurstDone = false;
    let dropStage1Done = false;
    let dropStage2Done = false;
    let shieldUsed = false;
    let nextAimAt = 0.6;
    let bannerTtl = 0;
    let activeAim: {
      shooterIdx: number;
      targetIdx: number;
      cands: number[];
      elapsed: number;
      dur: number;
      locked: boolean;
      curX: number;
      curY: number;
    } | null = null;

    const triggerDropOff = (fraction: number, keepMin: number) => {
      const names = selectDropOffRacers(racers, keepMin, fraction);
      if (names.length === 0) return false;
      names.forEach((name) => {
        const target = racers.find((r) => r.name === name);
        if (!target || target.droppedOff) return;
        target.droppedOff = true;
        target.leaving = true;
        target.leaveTimer = 1.6;
        target.effectKind = 'dropoff';
        target.effectLabel = 'Rời đàn!';
        target.effectTimer = 1.6;
        if (target.dotEl) target.dotEl.style.opacity = '0.18';
      });
      const activeCount = racers.filter((r) => !r.droppedOff).length;
      const droppedCount = racers.length - activeCount;
      onActiveRef.current(activeCount, droppedCount);
      bannerTtl = 2.8;
      onBannerRef.current(
        `Tách đàn! ${names.length} bạn (${names.slice(0, 2).join(', ')}${names.length > 2 ? '…' : ''}) rời khỏi đường đua!`,
      );
      playSound('error', mutedRef.current);
      return true;
    };

    const applyTwistEvent = (kind: RaceEventKind) => {
      const twist = createRaceTwistEvent(racers, kind);
      if (!twist) return;
      if (twist.affectsAll) {
        racers.forEach((r) => {
          if (r.droppedOff || r.finished) return;
          r.effectTimer = twist.durationSec;
          r.effectMult = twist.speedMultiplier;
          r.effectLabel = twist.label;
          r.effectKind = twist.kind;
          r.pendingPullbackChance = twist.pullbackChance;
          r.pendingPullbackMult = twist.pullbackMultiplier;
        });
      } else if (twist.affectsLeaders) {
        const sorted = [...racers]
          .filter((r) => !r.droppedOff && !r.finished)
          .sort((a, b) => b.worldX - a.worldX);
        sorted.slice(0, Math.min(3, sorted.length)).forEach((r) => {
          r.effectTimer = twist.durationSec;
          r.effectMult = twist.speedMultiplier;
          r.effectLabel = twist.label;
          r.effectKind = twist.kind;
        });
      } else if (twist.kind === 'swap' && twist.secondaryName) {
        const a = racers.find((r) => r.name === twist.targetName && !r.droppedOff && !r.finished);
        const b = racers.find((r) => r.name === twist.secondaryName && !r.droppedOff && !r.finished);
        if (a && b) {
          const tmpX = a.worldX;
          a.worldX = b.worldX;
          b.worldX = tmpX;
          a.progress = a.worldX / worldLen;
          b.progress = b.worldX / worldLen;
          a.effectTimer = twist.durationSec;
          a.effectLabel = 'Đổi chỗ!';
          a.effectKind = 'swap';
          a.pendingPullbackChance = twist.pullbackChance;
          a.pendingPullbackMult = twist.pullbackMultiplier;
          b.effectTimer = twist.durationSec;
          b.effectLabel = 'Đổi chỗ!';
          b.effectKind = 'swap';
        }
      } else {
        const target = racers.find((r) => r.name === twist.targetName && !r.droppedOff && !r.finished);
        if (target) {
          target.effectTimer = twist.durationSec;
          target.effectMult = twist.speedMultiplier;
          target.effectLabel = twist.label;
          target.effectKind = twist.kind;
          target.pendingPullbackChance = twist.pullbackChance;
          target.pendingPullbackMult = twist.pullbackMultiplier;
        }
      }
      bannerTtl = 2.5;
      onBannerRef.current(twist.banner);
      playSound(
        kind === 'stumble' || kind === 'sleepy' || kind === 'whirlpool' || kind === 'tornado' || kind === 'meteor'
          ? 'bonk'
          : kind === 'boost' || kind === 'rainbow_portal' || kind === 'ufo' || kind === 'cloud_carry'
            ? 'whoosh'
            : 'coin',
        mutedRef.current,
      );
    };

    boostFnRef.current = () => {
      if (phase !== 'running' || !isTrack) return;
      applyTwistEvent('boost');
    };

    const resetState = () => {
      phase = 'idle';
      elapsed = 0;
      camX = 3.5;
      finalBurstDone = false;
      dropStage1Done = false;
      dropStage2Done = false;
      shieldUsed = false;
      activeAim = null;
      bannerTtl = 0;
      onBannerRef.current(null);
      if (reticleRef.current) reticleRef.current.style.display = 'none';
      if (isTrack) {
        worldLen = computeRace3DWorldLength(durationRef.current);
        rebuildTrackEnvironment(worldLen);
      }
      buildAllRacers(studentsRef.current);
      if (isTrack) {
        camera.position.set(2.2, 7.5, 13.0);
        camera.lookAt(4.2, 0.25, 0);
      }
    };

    syncDurationFnRef.current = (newDur: number) => {
      if (!isTrack || phase !== 'idle') return;
      worldLen = computeRace3DWorldLength(newDur);
      rebuildTrackEnvironment(worldLen);
      buildBoostPads(Math.max(1, racers.length));
    };

    startFnRef.current = () => {
      if (isTrack) {
        worldLen = computeRace3DWorldLength(durationRef.current);
        rebuildTrackEnvironment(worldLen);
      }
      buildAllRacers(studentsRef.current);
      phase = 'running';
      elapsed = 0;
      camX = 3.5;
      finalBurstDone = false;
      dropStage1Done = false;
      dropStage2Done = false;
      shieldUsed = false;
      activeAim = null;
      nextTwistAt = 1.0 + Math.random() * 0.45;
      nextAimAt = 0.65;
      playSound('click', mutedRef.current);
    };
    resetFnRef.current = resetState;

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
      const width = container.clientWidth;
      const height = container.clientHeight;
      const targetDur = clampDurationSeconds(durationRef.current, 5, RACE_MAX_DURATION_SEC);

      if (waterTex) waterTex.offset.x += dt * (phase === 'running' ? 0.22 : 0.06);

      // Animate distinct boost pad shapes
      for (const pad of boostPads) {
        if (pad.shape === 'rocket') {
          pad.mesh.position.y = 0.1 + Math.sin(clock.elapsedTime * 6 + pad.lane) * 0.06;
        } else {
          pad.mesh.rotation.y += dt * (pad.shape === 'star' ? 3.8 : 2.6);
        }
        pad.mesh.visible = !pad.used;
      }

      if (bannerTtl > 0) {
        bannerTtl -= dt;
        if (bannerTtl <= 0) onBannerRef.current(null);
      }

      if (phase === 'running') {
        elapsed += dt;

        if (isTrack) {
          const activeRacers = racers.filter((r) => !r.droppedOff);
          const unfinishedRacers = activeRacers.filter((r) => !r.finished);
          const leaderWorldX = Math.max(...activeRacers.map((r) => r.worldX), 0);
          const leaderProg = Math.min(1, leaderWorldX / Math.max(1, worldLen));
          const medianProg = computePackMedianProgress(racers);
          const medianWorldX = medianProg * worldLen;
          const requiredCount = computeRequiredFinishers(activeRacers.length, pickCountRef.current);
          const keepMin = Math.max(requiredCount, pickCountRef.current + 1);

          // Timed off-screen drop-off checkpoints (only while enough racers remain unfinished)
          if (dropOffRef.current && finishedOrder.length === 0) {
            if (!dropStage1Done && leaderProg >= 0.34) {
              dropStage1Done = true;
              triggerDropOff(0.24, keepMin);
            } else if (
              !dropStage2Done &&
              unfinishedRacers.length >= keepMin + 2 &&
              leaderProg >= 0.62
            ) {
              dropStage2Done = true;
              triggerDropOff(0.25, keepMin);
            }
          }

          // Constant per-second rhythm of weird & thrilling events (more duration => proportionally more events!)
          if (
            unfinishedRacers.length >= 2 &&
            worldLen - leaderWorldX > RACE_3D_SPEED_UNITS_PER_SEC * 1.2 &&
            elapsed >= nextTwistAt
          ) {
            const roll = Math.random();
            const kind: RaceEventKind =
              roll < 0.14
                ? 'boost'
                : roll < 0.27
                  ? 'ufo'
                  : roll < 0.40
                    ? 'cloud_carry'
                    : roll < 0.51
                      ? 'rainbow_portal'
                      : roll < 0.60
                        ? 'tornado'
                        : roll < 0.68
                          ? 'meteor'
                          : roll < 0.77
                            ? 'comeback'
                            : roll < 0.84
                              ? 'surge'
                              : roll < 0.90
                                ? 'swap'
                                : roll < 0.95
                                  ? 'whirlpool'
                                  : 'tailwind';
            applyTwistEvent(kind);
            nextTwistAt = elapsed + RACE_EVENT_INTERVAL_SEC + Math.random() * 0.45;
          }

          // Final stretch kicks in ~3.5s before finish line regardless of total duration
          const finalStretchThreshold = Math.max(0.65, Math.min(0.94, 1 - 3.5 / targetDur));
          if (leaderProg >= finalStretchThreshold && !finalBurstDone) {
            finalBurstDone = true;
            onFinalRef.current();
            const sorted = [...unfinishedRacers].sort((a, b) => b.worldX - a.worldX);
            for (const ch of sorted.slice(1, 4)) {
              ch.effectTimer = 1.05;
              ch.effectMult = 1.38;
              ch.effectLabel = 'Nước rút!';
              ch.effectKind = 'comeback';
              ch.pendingPullbackChance = 0.6;
              ch.pendingPullbackMult = 0.7;
            }
            bannerTtl = 2.3;
            onBannerRef.current('Chặng cuối! Vạch đích 3D đã hiện ra — nhạc tăng tốc!');
            playSound('whoosh', mutedRef.current);
          }

          for (let idx = 0; idx < racers.length; idx++) {
            const r = racers[idx];
            if (r.droppedOff) {
              if (r.leaving) {
                r.leaveTimer -= dt;
                r.group.position.z += r.leaveDirZ * dt * 5.2;
                r.group.position.x -= dt * 4.5;
                r.group.scale.multiplyScalar(Math.max(0.84, 1 - dt * 0.95));
                if (r.leaveTimer <= 0) {
                  r.leaving = false;
                  r.group.visible = false;
                  r.labelEl.style.display = 'none';
                }
              }
              continue;
            }

            if (r.finished) {
              r.wobble += dt * 11;
              r.coastOffset = Math.min(2.6, r.coastOffset + dt * 2.1);
              r.group.position.x = worldLen + r.coastOffset;
              r.group.position.y = Math.abs(Math.sin(r.wobble)) * 0.22;
              r.group.rotation.z = 0;
              r.group.rotation.y = 0;
              if (r.boostRingMesh) r.boostRingMesh.visible = false;
              if (r.ufoGroup) r.ufoGroup.visible = false;
              if (r.cloudCarryMesh) r.cloudCarryMesh.visible = false;
              if (r.dotEl) r.dotEl.style.left = '98%';
              continue;
            }

            r.wobble += dt * (mode === 'duck' ? 13 : 9.5) * (r.effectMult > 1.15 ? 1.65 : 1);
            r.burstTimer -= dt;
            if (r.burstTimer <= 0) {
              r.burstTimer = 0.24 + Math.random() * 0.36;
              r.burstFactor =
                mode === 'turtle' && Math.random() < 0.14 ? 0.45 : 0.62 + Math.random() * 0.95;
            }

            // Expire temporary boost/comeback/weird events & roll high-probability pullback back into the pack!
            if (r.effectTimer > 0) {
              r.effectTimer -= dt;
              if (r.effectTimer <= 0) {
                if (r.pendingPullbackChance > 0 && Math.random() < r.pendingPullbackChance) {
                  r.pullbackTimer = 1.65;
                  r.effectMult = r.pendingPullbackMult;
                  r.effectLabel = 'Về đàn';
                  r.effectKind = 'pullback';
                } else {
                  r.effectMult = 1;
                  r.effectLabel = '';
                  r.effectKind = null;
                }
                r.pendingPullbackChance = 0;
              }
            } else if (r.pullbackTimer > 0) {
              r.pullbackTimer -= dt;
              const leadOverMedian = r.worldX - medianWorldX;
              if (leadOverMedian > 0.4) {
                r.worldX -= Math.min(6.8 * dt, leadOverMedian * dt * 2.8);
              } else {
                // Rejoined the pack cleanly
                r.pullbackTimer = 0;
              }
              if (r.pullbackTimer <= 0) {
                r.effectMult = 1;
                r.effectLabel = '';
                r.effectKind = null;
              }
            }

            // Distinct boost pad collision using constant physical radius (0.72 units)
            for (const pad of boostPads) {
              const padX = pad.progress * worldLen;
              if (!pad.used && pad.lane === idx && Math.abs(r.worldX - padX) < 0.72) {
                pad.used = true;
                pad.mesh.visible = false;
                const meta = getBoostShapeMeta(pad.shape);
                r.effectTimer = meta.durationSec;
                r.effectMult = meta.mult;
                r.effectLabel = meta.label;
                r.effectKind = 'boost';
                r.pendingPullbackChance = 0.9;
                r.pendingPullbackMult = 0.48;
                if (r.boostRingMesh) {
                  (r.boostRingMesh.material as THREE.MeshBasicMaterial).color.set(meta.color);
                }
                bannerTtl = 1.8;
                onBannerRef.current(`${r.name} nhặt ${meta.label} bứt tốc thoáng qua!`);
                playSound('whoosh', mutedRef.current);
              }
            }

            // Constant-speed physics with strong pack cohesion so temporary visuals return to the pack!
            const packFactor = computePackCohesionFactor(
              r.worldX - medianWorldX,
              leaderProg,
              2.3,
              1.8,
            );
            const speedUnits = RACE_3D_SPEED_UNITS_PER_SEC * r.burstFactor * packFactor * r.effectMult;
            r.worldX = Math.max(0, Math.min(worldLen, r.worldX + speedUnits * dt));
            r.progress = r.worldX / Math.max(1, worldLen);

            // Weird event visual effects (UFO beam, floating cloud, tornado spin, rainbow arc, meteor hop)
            const isUfo = r.effectTimer > 0 && r.effectKind === 'ufo';
            const isCloud = r.effectTimer > 0 && r.effectKind === 'cloud_carry';
            const isTornado = r.effectTimer > 0 && r.effectKind === 'tornado';
            const isRainbow = r.effectTimer > 0 && r.effectKind === 'rainbow_portal';
            const isMeteor = r.effectTimer > 0 && r.effectKind === 'meteor';

            let liftY = mode === 'duck' ? Math.sin(r.wobble) * 0.11 : Math.abs(Math.sin(r.wobble)) * 0.08;
            if (isUfo) {
              liftY = 0.72 + Math.sin(elapsed * 8 + idx) * 0.16;
              r.group.rotation.y += dt * 7;
            } else if (isCloud) {
              liftY = 0.9 + Math.sin(elapsed * 6 + idx) * 0.12;
              r.group.rotation.y = 0;
            } else if (isTornado) {
              liftY = 0.35 + Math.abs(Math.sin(elapsed * 14 + idx)) * 0.25;
              r.group.rotation.y += dt * 15;
            } else if (isRainbow) {
              liftY = 0.32 + Math.sin(elapsed * 10) * 0.18;
              r.group.rotation.y = 0;
            } else if (isMeteor) {
              liftY = Math.abs(Math.sin(elapsed * 18)) * 0.35;
              r.group.rotation.y = 0;
            } else {
              r.group.rotation.y = 0;
            }

            r.group.position.x = r.worldX;
            r.group.position.y = liftY;
            r.group.rotation.z = mode === 'duck' ? Math.sin(r.wobble * 0.7) * 0.12 : 0;

            if (r.boostRingMesh) {
              const showRing =
                r.effectTimer > 0 &&
                (r.effectKind === 'boost' ||
                  r.effectKind === 'comeback' ||
                  isRainbow ||
                  isTornado ||
                  isMeteor);
              r.boostRingMesh.visible = showRing;
              if (showRing) {
                const mat = r.boostRingMesh.material as THREE.MeshBasicMaterial;
                if (isRainbow) mat.color.setHSL((elapsed * 2.5) % 1, 0.95, 0.58);
                else if (isTornado) mat.color.set('#38bdf8');
                else if (isMeteor) mat.color.set('#ef4444');
                r.boostRingMesh.scale.setScalar(1 + Math.sin(elapsed * 22) * 0.22);
              }
            }
            if (r.ufoGroup) {
              r.ufoGroup.visible = isUfo;
              if (isUfo) r.ufoGroup.rotation.y = elapsed * 5;
            }
            if (r.cloudCarryMesh) {
              r.cloudCarryMesh.visible = isCloud;
            }
            if (r.dotEl) r.dotEl.style.left = `${2 + r.progress * 96}%`;

            if (r.worldX >= worldLen && !r.finished) {
              r.finished = true;
              r.finishRank = finishedOrder.length + 1;
              finishedOrder.push(r.name);
              onFinishProgressRef.current?.([...finishedOrder], requiredCount);
              bannerTtl = 2.2;
              onBannerRef.current(
                finishedOrder.length < requiredCount
                  ? `#${r.finishRank} ${r.name} đã về đích! Đợi thêm ${requiredCount - finishedOrder.length} bạn cho bảng xếp hạng...`
                  : `#${r.finishRank} ${r.name} cán đích — Đủ bảng xếp hạng!`,
              );
              playSound('coin', mutedRef.current, 1.15);
            }
          }

          // Smooth camera follows the remaining pack so viewers can cheer #2/#3/#4 crossing the line!
          const focusX =
            unfinishedRacers.length > 0 && finishedOrder.length > 0
              ? Math.max(...unfinishedRacers.map((r) => r.worldX), worldLen - 8)
              : Math.max(...activeRacers.map((r) => r.worldX), 0);
          camX = THREE.MathUtils.damp(
            camX,
            Math.max(3.0, Math.min(worldLen - 2.5, focusX + 1.4)),
            5,
            dt,
          );
          camera.position.set(camX - 1.4, 7.5, 13.0);
          camera.lookAt(camX + 1.6, 0.25, 0);

          // Show win screen ONLY once enough racers have crossed the finish line!
          const updatedRequired = computeRequiredFinishers(
            racers.filter((r) => !r.droppedOff).length,
            pickCountRef.current,
          );
          const allActiveFinished = racers.filter((r) => !r.droppedOff && !r.finished).length === 0;
          if (finishedOrder.length >= updatedRequired || allActiveFinished) {
            phase = 'finished';
            const remainingRanked = [...racers]
              .filter((r) => !r.droppedOff && !r.finished)
              .sort((a, b) => b.worldX - a.worldX)
              .map((r) => r.name);
            const rankedActive = [...finishedOrder, ...remainingRanked];
            const droppedNames = racers.filter((r) => r.droppedOff).map((r) => r.name);
            onFinishRef.current(rankedActive[0], rankedActive, droppedNames);
          }
        } else {
          // Balloon pop / Starfighter shootdown with aiming reticle
          for (const r of racers) {
            if (r.eliminated) {
              r.group.visible = false;
              r.labelEl.style.display = 'none';
              continue;
            }
            r.wobble += dt * 3.5;
            r.x += r.vx * dt;
            r.y += r.vy * dt;
            if (r.x < -5.8) { r.x = -5.8; r.vx = Math.abs(r.vx); }
            if (r.x > 5.8) { r.x = 5.8; r.vx = -Math.abs(r.vx); }
            if (r.y < -2.2) { r.y = -2.2; r.vy = Math.abs(r.vy); }
            if (r.y > 2.6) { r.y = 2.6; r.vy = -Math.abs(r.vy); }
            r.group.position.set(r.x, r.y + Math.sin(r.wobble) * 0.14, 0);
            if (isSpace) {
              r.group.rotation.z = Math.atan2(r.vy, r.vx) - Math.PI / 2;
            }
            if (r.shieldMesh) r.shieldMesh.visible = r.shielded;
          }

          const alive = racers.filter((r) => !r.eliminated);
          const remTime = Math.max(0.9, targetDur - elapsed);
          const interval = Math.max(0.75, remTime / Math.max(1, alive.length - 1));

          if (alive.length > 1 && !activeAim && elapsed >= nextAimAt) {
            const victim = alive[Math.floor(Math.random() * alive.length)];
            const tIdx = racers.indexOf(victim);
            const others = alive.filter((a) => a !== victim);
            const shooter = others[Math.floor(Math.random() * others.length)] ?? victim;
            const fake = others.filter((o) => o !== shooter).slice(0, 2).map((o) => racers.indexOf(o));
            activeAim = {
              shooterIdx: racers.indexOf(shooter),
              targetIdx: tIdx,
              cands: [...fake, tIdx],
              elapsed: 0,
              dur: Math.max(0.55, Math.min(1.4, interval * 0.72)),
              locked: false,
              curX: victim.x,
              curY: victim.y,
            };
          }

          if (activeAim) {
            activeAim.elapsed += dt;
            const p = Math.min(1, activeAim.elapsed / activeAim.dur);
            const steps = activeAim.cands.length;
            const candIdx =
              p < 0.68 && steps > 1
                ? activeAim.cands[Math.min(steps - 2, Math.floor((p / 0.68) * (steps - 1)))]
                : activeAim.targetIdx;
            if (p >= 0.68 && !activeAim.locked) {
              activeAim.locked = true;
              playSound('tick', mutedRef.current, 1.35);
            }
            const cand = racers[candIdx];
            if (cand) {
              activeAim.curX = THREE.MathUtils.damp(activeAim.curX, cand.x, activeAim.locked ? 18 : 11, dt);
              activeAim.curY = THREE.MathUtils.damp(activeAim.curY, cand.y, activeAim.locked ? 18 : 11, dt);
            }

            if (reticleRef.current) {
              _proj.set(activeAim.curX, activeAim.curY, 0);
              _proj.project(camera);
              const rx = (_proj.x * 0.5 + 0.5) * width;
              const ry = (-_proj.y * 0.5 + 0.5) * height;
              reticleRef.current.style.display = 'flex';
              reticleRef.current.style.left = `${rx}px`;
              reticleRef.current.style.top = `${ry}px`;
              reticleRef.current.style.borderColor = activeAim.locked ? '#ef4444' : '#f5b82e';
              reticleRef.current.textContent = activeAim.locked ? 'KHÓA!' : '';
            }

            if (p >= 1) {
              const victim = racers[activeAim.targetIdx];
              activeAim = null;
              if (reticleRef.current) reticleRef.current.style.display = 'none';

              if (victim && !victim.eliminated) {
                if (
                  alive.length >= 3 &&
                  alive.length <= Math.ceil(racers.length * 0.55) &&
                  !shieldUsed &&
                  Math.random() < 0.65
                ) {
                  shieldUsed = true;
                  victim.shielded = true;
                  bannerTtl = 2.4;
                  onBannerRef.current(`Lật ngược thế cờ! ${victim.name} chặn đứng phát bắn!`);
                  playSound('coin', mutedRef.current);
                  nextAimAt = elapsed + Math.max(0.35, interval * 0.3);
                } else {
                  victim.eliminated = true;
                  victim.elimOrder = racers.length - alive.length + 1;
                  victim.group.visible = false;
                  victim.labelEl.style.display = 'none';
                  playSound(isSpace ? 'impact' : 'pop', mutedRef.current);

                  const left = racers.filter((r) => !r.eliminated);
                  onActiveRef.current(left.length, racers.length - left.length);
                  if (left.length === 1) {
                    phase = 'finished';
                    const champ = left[0];
                    const ranked = [
                      champ.name,
                      ...racers
                        .filter((r) => r.eliminated)
                        .sort((a, b) => b.elimOrder - a.elimOrder)
                        .map((r) => r.name),
                    ];
                    onFinishRef.current(champ.name, ranked, []);
                  } else {
                    const nextRem = Math.max(0.8, targetDur - elapsed);
                    const nextInt = Math.max(0.6, nextRem / Math.max(1, left.length - 1));
                    nextAimAt = elapsed + Math.max(0.25, nextInt * 0.32);
                  }
                }
              }
            }
          }
        }
      } else {
        for (const r of racers) {
          if (r.eliminated || (r.droppedOff && !r.leaving)) continue;
          r.wobble += dt * 3;
          if (!isTrack) {
            r.group.position.y = r.y + Math.sin(r.wobble) * 0.14;
          } else {
            r.group.position.y = Math.sin(r.wobble) * 0.06;
          }
        }
        if (isTrack && phase === 'idle') {
          camera.position.set(2.2, 7.5, 13.0);
          camera.lookAt(4.2, 0.25, 0);
        }
      }

      renderer.render(scene, camera);

      for (const r of racers) {
        if (r.eliminated || (r.droppedOff && !r.leaving)) continue;
        _proj.set(
          r.group.position.x + (isTrack ? -0.78 : 0),
          r.group.position.y + (isTrack ? 0.45 : 0.95),
          r.group.position.z,
        );
        _proj.project(camera);
        if (_proj.z < 1) {
          const sx = (_proj.x * 0.5 + 0.5) * width;
          const sy = (-_proj.y * 0.5 + 0.5) * height;
          r.labelEl.style.left = `${sx}px`;
          r.labelEl.style.top = `${sy}px`;
          r.labelEl.style.display = 'block';
          if (r.leaving) {
            r.labelEl.style.opacity = `${Math.max(0, r.leaveTimer / 1.6)}`;
          } else {
            r.labelEl.style.opacity = '1';
          }
          if (r.finished) {
            r.labelEl.textContent = `Đích #${r.finishRank} · ${r.name.slice(0, 10)}`;
          } else if ((r.effectTimer > 0 || r.pullbackTimer > 0) && r.effectLabel) {
            r.labelEl.textContent = `${r.name.slice(0, 9)} · ${r.effectLabel}`;
          } else {
            r.labelEl.textContent = r.name.length > 12 ? `${r.name.slice(0, 11)}…` : r.name;
          }
        } else {
          r.labelEl.style.display = 'none';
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
  }, [mode]);

  const isTrack = mode === 'duck' || mode === 'turtle';

  return (
    <div className="relative w-full h-[380px] sm:h-[440px] lg:h-[520px] xl:h-[560px] rounded-2xl overflow-hidden border border-hairline bg-surface shadow-xs">
      <div ref={mountRef} data-testid={`race-3d-canvas-${mode}`} className="w-full h-full" />
      <div ref={labelsRef} className="pointer-events-none absolute inset-0 overflow-hidden" />
      <div
        ref={reticleRef}
        style={{display: 'none'}}
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border-[3px] items-center justify-center text-[10px] font-mono font-extrabold text-white bg-black/25 shadow-md"
      />
      {isTrack && (
        <div className="pointer-events-none absolute top-2.5 left-4 right-4 h-3.5 rounded-full bg-[#1a1917]/75 overflow-hidden">
          <div ref={minimapDotsRef} className="relative w-full h-full" />
          <div className="absolute right-1 top-0.5 bottom-0.5 w-0.5 bg-white/60" />
        </div>
      )}
    </div>
  );
}
