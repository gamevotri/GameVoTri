import {useCallback, useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {ChevronDown, ChevronUp, Clock, FastForward, Gamepad2, Pause, Play, RotateCcw, Shuffle} from 'lucide-react';
import {playSound} from '../lib/sound';
import {createContactShadow, createStudioScene} from '../lib/threeSetup';
import type {MiniGameProps} from '../types';

type Face = 'U' | 'D' | 'F' | 'B' | 'L' | 'R';
const FACE_KEYS: Face[] = ['U', 'D', 'F', 'B', 'L', 'R'];

const STICKER_HEX: Record<Face, number> = {
  R: 0xe04626, // +X (Red)
  L: 0xed8936, // -X (Orange)
  U: 0xfaf8f3, // +Y (White)
  D: 0xf2c14e, // -Y (Yellow)
  F: 0x2d8a5e, // +Z (Green)
  B: 0x2563eb, // -Z (Blue)
};

interface MoveDef {
  axis: 'x' | 'y' | 'z';
  layer: number; // -1, 0, or 1
  angle: number; // radians
}

function getMoveDef(face: Face, prime: boolean): MoveDef {
  const dir = prime ? -1 : 1;
  switch (face) {
    case 'R':
      return {axis: 'x', layer: 1, angle: (-Math.PI / 2) * dir};
    case 'L':
      return {axis: 'x', layer: -1, angle: (Math.PI / 2) * dir};
    case 'U':
      return {axis: 'y', layer: 1, angle: (-Math.PI / 2) * dir};
    case 'D':
      return {axis: 'y', layer: -1, angle: (Math.PI / 2) * dir};
    case 'F':
      return {axis: 'z', layer: 1, angle: (-Math.PI / 2) * dir};
    case 'B':
      return {axis: 'z', layer: -1, angle: (Math.PI / 2) * dir};
  }
}

interface ActiveTurn {
  pivot: THREE.Group;
  axis: 'x' | 'y' | 'z';
  targetAngle: number;
  currentAngle: number;
  cubies: THREE.Group[];
}

// Pre-allocated scratch math objects (zero GC in render/pointer loops)
const _tmpV = new THREE.Vector3();
const _tmpQ = new THREE.Quaternion();
const _tmpN = new THREE.Vector3();
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _axisVec = new THREE.Vector3();
const _dragDir = new THREE.Vector3();
const _rotVec = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _spherical = new THREE.Spherical();

const COUNTDOWN_LIMIT_MS = 120_000; // 2 minutes challenge

function formatTimerMs(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalTenths = Math.floor(clamped / 100);
  const tenths = totalTenths % 10;
  const totalSec = Math.floor(totalTenths / 10);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60);
  return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}.${tenths}`;
}

export function RubiksCubeGame({muted, onScore, onPlayStart}: MiniGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [moves, setMoves] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [timerMode, setTimerMode] = useState<'stopwatch' | 'countdown'>('stopwatch');
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [solvedNow, setSolvedNow] = useState(false);
  const [autoSolving, setAutoSolving] = useState(false);
  const [autoSolvedNow, setAutoSolvedNow] = useState(false);
  const [bestTimeMs, setBestTimeMs] = useState<number | null>(() => {
    try {
      const raw = window.localStorage.getItem('rubik_best_ms');
      return raw ? Number(raw) : null;
    } catch {
      return null;
    }
  });
  const [panelCollapsed, setPanelCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );
  const [showJoystick, setShowJoystick] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  });
  const [joyKnob, setJoyKnob] = useState<{x: number; y: number}>({x: 0, y: 0});

  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const movesRef = useRef(0);
  const startedRef = useRef(false);
  const runningRef = useRef(false);
  const pausedRef = useRef(false);
  const solvedRef = useRef(false);
  const timedOutRef = useRef(false);
  const timerModeRef = useRef(timerMode);
  const elapsedMsRef = useRef(0);
  const joyInputRef = useRef<{x: number; y: number}>({x: 0, y: 0});
  const joyPointerIdRef = useRef<number | null>(null);

  mutedRef.current = muted;
  onScoreRef.current = onScore;
  movesRef.current = moves;
  runningRef.current = running;
  pausedRef.current = paused;
  solvedRef.current = solvedNow;
  timedOutRef.current = timedOut;
  timerModeRef.current = timerMode;

  const apiRef = useRef<{
    enqueueMove: (def: MoveDef) => void;
    scramble: () => void;
    reset: () => void;
    resetCamera: () => void;
    autoSolve: () => void;
  } | null>(null);

  const registerInteractionMove = useCallback(() => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    if (timedOutRef.current) {
      elapsedMsRef.current = 0;
      setElapsedMs(0);
      setTimedOut(false);
    }
    if (!runningRef.current && !solvedRef.current) {
      runningRef.current = true;
      setRunning(true);
      setPaused(false);
    } else if (pausedRef.current) {
      setPaused(false);
    }
    setSolvedNow(false);
    setAutoSolvedNow(false);
    setMoves((m) => m + 1);
    playSound('click', mutedRef.current);
  }, [onPlayStart]);

  const registerMoveRef = useRef(registerInteractionMove);
  registerMoveRef.current = registerInteractionMove;

  // High-precision game clock (100ms readout)
  useEffect(() => {
    if (!running || paused || solvedNow || timedOut) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      elapsedMsRef.current += delta;
      const cur = elapsedMsRef.current;
      setElapsedMs(cur);
      if (timerModeRef.current === 'countdown' && cur >= COUNTDOWN_LIMIT_MS) {
        elapsedMsRef.current = COUNTDOWN_LIMIT_MS;
        setElapsedMs(COUNTDOWN_LIMIT_MS);
        setRunning(false);
        setTimedOut(true);
        playSound('error', mutedRef.current);
      }
    }, 80);
    return () => window.clearInterval(timer);
  }, [running, paused, solvedNow, timedOut]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0xeef0ec,
      fogNear: 12,
      fogFar: 28,
      cameraPos: [4.6, 3.6, 5.2],
      fov: 38,
      shadowSize: 4,
    });
    const {scene, camera, renderer, isSoftwareGl} = studio;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 4.5;
    controls.maxDistance = 12;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI - 0.14;
    // Desktop: right-click drag orbits camera; left-click is reserved for dragging cube slices.
    // Touch: 1-finger touches cube slices; camera rotates via the on-screen joystick (2-finger pinch zooms).
    controls.mouseButtons = {
      LEFT: null as unknown as THREE.MOUSE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.touches = {
      ONE: null as unknown as THREE.TOUCH,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    controls.update();

    const shadow = createContactShadow(2.2, 0.22);
    shadow.position.y = -2.1;
    scene.add(shadow);

    const cubeRoot = new THREE.Group();
    scene.add(cubeRoot);

    const bodyGeo = new THREE.BoxGeometry(0.94, 0.94, 0.94);
    const bodyMat = new THREE.MeshStandardMaterial({color: 0x1d1d1b, roughness: 0.42, metalness: 0.1});
    const stickerGeo = new THREE.PlaneGeometry(0.8, 0.8);

    const stickerMats: Record<Face, THREE.MeshStandardMaterial> = {
      R: new THREE.MeshStandardMaterial({color: STICKER_HEX.R, roughness: 0.18, metalness: 0.05}),
      L: new THREE.MeshStandardMaterial({color: STICKER_HEX.L, roughness: 0.18, metalness: 0.05}),
      U: new THREE.MeshStandardMaterial({color: STICKER_HEX.U, roughness: 0.18, metalness: 0.05}),
      D: new THREE.MeshStandardMaterial({color: STICKER_HEX.D, roughness: 0.18, metalness: 0.05}),
      F: new THREE.MeshStandardMaterial({color: STICKER_HEX.F, roughness: 0.18, metalness: 0.05}),
      B: new THREE.MeshStandardMaterial({color: STICKER_HEX.B, roughness: 0.18, metalness: 0.05}),
    };

    // Hover highlight overlay (never mutated per sticker material, works on every color)
    const hoverGroup = new THREE.Group();
    hoverGroup.visible = false;
    const hoverFillGeo = new THREE.PlaneGeometry(0.82, 0.82);
    const hoverFillMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const hoverFill = new THREE.Mesh(hoverFillGeo, hoverFillMat);
    hoverGroup.add(hoverFill);

    const edgePlane = new THREE.PlaneGeometry(0.83, 0.83);
    const hoverEdgeGeo = new THREE.EdgesGeometry(edgePlane);
    edgePlane.dispose();
    const hoverEdgeMat = new THREE.LineBasicMaterial({color: 0x1a1917});
    const hoverEdge = new THREE.LineSegments(hoverEdgeGeo, hoverEdgeMat);
    hoverEdge.position.z = 0.002;
    hoverGroup.add(hoverEdge);
    scene.add(hoverGroup);

    const cubies: THREE.Group[] = [];
    const stickerMeshes: THREE.Mesh[] = [];

    const buildCubies = () => {
      for (const old of cubies) cubeRoot.remove(old);
      cubies.length = 0;
      stickerMeshes.length = 0;
      hoverGroup.visible = false;

      for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
          for (let z = -1; z <= 1; z++) {
            const g = new THREE.Group();
            g.position.set(x, y, z);

            const body = new THREE.Mesh(bodyGeo, bodyMat);
            body.castShadow = true;
            body.receiveShadow = true;
            g.add(body);

            const addSticker = (faceKey: Face, pos: [number, number, number], rot: [number, number, number]) => {
              const s = new THREE.Mesh(stickerGeo, stickerMats[faceKey]);
              s.position.set(pos[0], pos[1], pos[2]);
              s.rotation.set(rot[0], rot[1], rot[2]);
              s.userData.colorKey = faceKey;
              g.add(s);
              stickerMeshes.push(s);
            };

            if (x === 1) addSticker('R', [0.475, 0, 0], [0, Math.PI / 2, 0]);
            if (x === -1) addSticker('L', [-0.475, 0, 0], [0, -Math.PI / 2, 0]);
            if (y === 1) addSticker('U', [0, 0.475, 0], [-Math.PI / 2, 0, 0]);
            if (y === -1) addSticker('D', [0, -0.475, 0], [Math.PI / 2, 0, 0]);
            if (z === 1) addSticker('F', [0, 0, 0.475], [0, 0, 0]);
            if (z === -1) addSticker('B', [0, 0, -0.475], [0, Math.PI, 0]);

            cubeRoot.add(g);
            cubies.push(g);
          }
        }
      }
    };

    const snapCubie = (g: THREE.Group) => {
      g.position.x = Math.round(g.position.x);
      g.position.y = Math.round(g.position.y);
      g.position.z = Math.round(g.position.z);
    };

    // Visual-truth solved check: all 6 faces have 9 matching sticker colors (works with middle slices too)
    const checkSolved = (): boolean => {
      cubeRoot.updateMatrixWorld(true);
      const buckets: Record<string, Set<Face>> = {
        px: new Set(),
        nx: new Set(),
        py: new Set(),
        ny: new Set(),
        pz: new Set(),
        nz: new Set(),
      };
      const counts: Record<string, number> = {px: 0, nx: 0, py: 0, ny: 0, pz: 0, nz: 0};

      for (const s of stickerMeshes) {
        s.getWorldQuaternion(_tmpQ);
        _tmpN.set(0, 0, 1).applyQuaternion(_tmpQ);
        let key = 'px';
        if (Math.abs(_tmpN.x) > 0.6) key = _tmpN.x > 0 ? 'px' : 'nx';
        else if (Math.abs(_tmpN.y) > 0.6) key = _tmpN.y > 0 ? 'py' : 'ny';
        else key = _tmpN.z > 0 ? 'pz' : 'nz';

        counts[key] += 1;
        buckets[key].add(s.userData.colorKey as Face);
      }

      for (const k of Object.keys(buckets)) {
        if (counts[k] !== 9 || buckets[k].size !== 1) return false;
      }
      return true;
    };

    const moveHistory: MoveDef[] = [];
    const autoQueue: MoveDef[] = [];
    let isAutoSolving = false;

    const normalizeAngle = (a: number) => {
      let deg = Math.round((a * 180) / Math.PI) % 360;
      if (deg > 180) deg -= 360;
      if (deg <= -180) deg += 360;
      return (deg * Math.PI) / 180;
    };

    const recordMove = (def: MoveDef) => {
      const top = moveHistory[moveHistory.length - 1];
      if (top && top.axis === def.axis && top.layer === def.layer) {
        const combined = normalizeAngle(top.angle + def.angle);
        if (Math.abs(combined) < 0.01) {
          moveHistory.pop();
        } else {
          top.angle = combined;
        }
        return;
      }
      moveHistory.push({axis: def.axis, layer: def.layer, angle: normalizeAngle(def.angle)});
    };

    const applyInstantMove = (face: Face, prime: boolean) => {
      const def = getMoveDef(face, prime);
      recordMove(def);
      const pivot = new THREE.Group();
      cubeRoot.add(pivot);
      const selected = cubies.filter((c) => Math.round(c.position[def.axis]) === def.layer);
      for (const c of selected) pivot.attach(c);
      pivot.rotation[def.axis] = def.angle;
      pivot.updateMatrixWorld(true);
      for (const c of selected) {
        cubeRoot.attach(c);
        snapCubie(c);
      }
      cubeRoot.remove(pivot);
    };

    const doScramble = () => {
      buildCubies();
      moveHistory.length = 0;
      autoQueue.length = 0;
      isAutoSolving = false;
      setAutoSolving(false);
      let lastFace: Face | null = null;
      for (let i = 0; i < 16; i++) {
        const pool = FACE_KEYS.filter((f) => f !== lastFace);
        const f = pool[Math.floor(Math.random() * pool.length)];
        lastFace = f;
        applyInstantMove(f, Math.random() < 0.5);
      }
    };

    doScramble();

    const queue: MoveDef[] = [];
    let activeTurn: ActiveTurn | null = null;

    const beginNextTurn = () => {
      if (activeTurn) return;
      if (isAutoSolving) {
        if (autoQueue.length === 0) {
          isAutoSolving = false;
          setAutoSolving(false);
          return;
        }
        const def = autoQueue.shift()!;
        moveHistory.pop();
        const pivot = new THREE.Group();
        cubeRoot.add(pivot);
        const selected = cubies.filter((c) => Math.round(c.position[def.axis]) === def.layer);
        for (const c of selected) pivot.attach(c);
        activeTurn = {
          pivot,
          axis: def.axis,
          targetAngle: def.angle,
          currentAngle: 0,
          cubies: selected,
        };
        hoverGroup.visible = false;
        return;
      }

      if (queue.length === 0) return;
      const def = queue.shift()!;
      recordMove(def);
      const pivot = new THREE.Group();
      cubeRoot.add(pivot);
      const selected = cubies.filter((c) => Math.round(c.position[def.axis]) === def.layer);
      for (const c of selected) pivot.attach(c);
      activeTurn = {
        pivot,
        axis: def.axis,
        targetAngle: def.angle,
        currentAngle: 0,
        cubies: selected,
      };
      hoverGroup.visible = false;
    };

    apiRef.current = {
      enqueueMove: (def: MoveDef) => {
        if (isAutoSolving) {
          isAutoSolving = false;
          autoQueue.length = 0;
          setAutoSolving(false);
        }
        if (queue.length < 4) queue.push(def);
        beginNextTurn();
      },
      scramble: () => {
        queue.length = 0;
        autoQueue.length = 0;
        isAutoSolving = false;
        setAutoSolving(false);
        if (activeTurn) {
          for (const c of activeTurn.cubies) {
            cubeRoot.attach(c);
            snapCubie(c);
          }
          cubeRoot.remove(activeTurn.pivot);
          activeTurn = null;
        }
        doScramble();
      },
      reset: () => {
        queue.length = 0;
        autoQueue.length = 0;
        moveHistory.length = 0;
        isAutoSolving = false;
        setAutoSolving(false);
        if (activeTurn) {
          cubeRoot.remove(activeTurn.pivot);
          activeTurn = null;
        }
        buildCubies();
      },
      resetCamera: () => {
        camera.position.set(4.6, 3.6, 5.2);
        controls.target.set(0, 0, 0);
        controls.update();
      },
      autoSolve: () => {
        if (isAutoSolving) {
          isAutoSolving = false;
          autoQueue.length = 0;
          setAutoSolving(false);
          return;
        }
        if (checkSolved() || moveHistory.length === 0) return;
        queue.length = 0;
        autoQueue.length = 0;
        for (let i = moveHistory.length - 1; i >= 0; i--) {
          const m = moveHistory[i];
          if (Math.abs(Math.abs(m.angle) - Math.PI) < 0.05) {
            autoQueue.push({axis: m.axis, layer: m.layer, angle: Math.PI / 2});
            autoQueue.push({axis: m.axis, layer: m.layer, angle: Math.PI / 2});
            // Balance the 2 half-steps in moveHistory so pop() aligns 1-to-1
            moveHistory.splice(i, 1, {axis: m.axis, layer: m.layer, angle: -Math.PI / 2}, {axis: m.axis, layer: m.layer, angle: -Math.PI / 2});
          } else {
            autoQueue.push({axis: m.axis, layer: m.layer, angle: -m.angle});
          }
        }
        isAutoSolving = true;
        setAutoSolving(true);
        beginNextTurn();
      },
    };

    // Raycasting for desktop hover highlight & direct slice dragging
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let hoveredSticker: THREE.Mesh | null = null;
    let rightDragging = false;
    let lastHoverCheck = 0;

    interface DragState {
      active: boolean;
      pointerId: number;
      cubie: THREE.Group;
      normal: THREE.Vector3;
      hitWorld: THREE.Vector3;
      startX: number;
      startY: number;
    }
    let dragState: DragState | null = null;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return rect;
    };

    const syncHoverVisual = (sticker: THREE.Mesh | null) => {
      hoveredSticker = sticker;
      if (!sticker || activeTurn || rightDragging) {
        hoverGroup.visible = false;
        renderer.domElement.style.cursor = rightDragging ? 'grabbing' : 'default';
        return;
      }
      sticker.getWorldPosition(_tmpV);
      sticker.getWorldQuaternion(_tmpQ);
      _tmpN.set(0, 0, 1).applyQuaternion(_tmpQ);
      hoverGroup.position.copy(_tmpV).addScaledVector(_tmpN, 0.008);
      hoverGroup.quaternion.copy(_tmpQ);
      hoverGroup.visible = true;
      renderer.domElement.style.cursor = 'pointer';
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2) {
        rightDragging = true;
        hoverGroup.visible = false;
        renderer.domElement.style.cursor = 'grabbing';
        return;
      }
      if (e.button !== 0 && e.pointerType !== 'touch') return;
      if (activeTurn) return;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(stickerMeshes, false);
      if (hits.length > 0) {
        const hit = hits[0];
        const sticker = hit.object as THREE.Mesh;
        const cubie = sticker.parent as THREE.Group;
        sticker.getWorldQuaternion(_tmpQ);
        const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(_tmpQ);
        // Snap normal strictly to principal cube axis
        if (Math.abs(normal.x) > 0.6) normal.set(Math.sign(normal.x), 0, 0);
        else if (Math.abs(normal.y) > 0.6) normal.set(0, Math.sign(normal.y), 0);
        else normal.set(0, 0, Math.sign(normal.z));

        syncHoverVisual(sticker);
        dragState = {
          active: true,
          pointerId: e.pointerId,
          cubie,
          normal,
          hitWorld: hit.point.clone(),
          startX: e.clientX,
          startY: e.clientY,
        };
        try {
          renderer.domElement.setPointerCapture(e.pointerId);
        } catch {
          // ignore if synthetic pointer
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (rightDragging) return;

      if (dragState && dragState.active && e.pointerId === dragState.pointerId) {
        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;
        if (Math.hypot(dx, dy) < 15) return;

        const rect = renderer.domElement.getBoundingClientRect();
        const candidateAxes: Array<'x' | 'y' | 'z'> = [];
        if (Math.abs(dragState.normal.x) < 0.5) candidateAxes.push('x');
        if (Math.abs(dragState.normal.y) < 0.5) candidateAxes.push('y');
        if (Math.abs(dragState.normal.z) < 0.5) candidateAxes.push('z');

        let bestAxis: 'x' | 'y' | 'z' = candidateAxes[0];
        let bestDot = 0;

        _p0.copy(dragState.hitWorld).project(camera);
        for (const ax of candidateAxes) {
          _axisVec.set(ax === 'x' ? 1 : 0, ax === 'y' ? 1 : 0, ax === 'z' ? 1 : 0);
          _p1.copy(dragState.hitWorld).add(_axisVec).project(camera);
          const sx = (_p1.x - _p0.x) * (rect.width * 0.5);
          const sy = -(_p1.y - _p0.y) * (rect.height * 0.5);
          const len = Math.hypot(sx, sy);
          if (len < 1e-4) continue;
          const dot = (dx * sx + dy * sy) / len;
          if (Math.abs(dot) > Math.abs(bestDot)) {
            bestDot = dot;
            bestAxis = ax;
          }
        }

        if (Math.abs(bestDot) > 1) {
          const sign = bestDot >= 0 ? 1 : -1;
          _dragDir.set(
            bestAxis === 'x' ? sign : 0,
            bestAxis === 'y' ? sign : 0,
            bestAxis === 'z' ? sign : 0,
          );
          _rotVec.crossVectors(dragState.normal, _dragDir);

          let rotAxis: 'x' | 'y' | 'z' = 'y';
          let rotSign = 1;
          if (Math.abs(_rotVec.x) > 0.5) {
            rotAxis = 'x';
            rotSign = Math.sign(_rotVec.x);
          } else if (Math.abs(_rotVec.y) > 0.5) {
            rotAxis = 'y';
            rotSign = Math.sign(_rotVec.y);
          } else {
            rotAxis = 'z';
            rotSign = Math.sign(_rotVec.z);
          }

          const layer = Math.round(dragState.cubie.position[rotAxis]);
          dragState.active = false;
          registerMoveRef.current();
          apiRef.current?.enqueueMove({
            axis: rotAxis,
            layer,
            angle: rotSign * (Math.PI / 2),
          });
        }
        return;
      }

      // Desktop hover highlight (throttled ~30fps)
      if (e.pointerType !== 'touch') {
        const now = performance.now();
        if (now - lastHoverCheck < 28) return;
        lastHoverCheck = now;
        updateNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(stickerMeshes, false);
        syncHoverVisual(hits.length > 0 ? (hits[0].object as THREE.Mesh) : null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 2) {
        rightDragging = false;
        renderer.domElement.style.cursor = 'default';
      }
      if (dragState && e.pointerId === dragState.pointerId) {
        dragState = null;
        try {
          if (renderer.domElement.hasPointerCapture(e.pointerId)) {
            renderer.domElement.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
      }
    };

    const onPointerLeave = () => {
      rightDragging = false;
      syncHoverVisual(null);
    };

    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvasEl.addEventListener('pointerleave', onPointerLeave);

    let lastTime = performance.now();
    let frameId = 0;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Apply mobile camera joystick orbit
      const jx = joyInputRef.current.x;
      const jy = joyInputRef.current.y;
      if (Math.abs(jx) > 0.02 || Math.abs(jy) > 0.02) {
        _camOffset.copy(camera.position).sub(controls.target);
        _spherical.setFromVector3(_camOffset);
        _spherical.theta -= jx * 2.5 * dt;
        _spherical.phi = THREE.MathUtils.clamp(_spherical.phi + jy * 2.1 * dt, 0.16, Math.PI - 0.16);
        _camOffset.setFromSpherical(_spherical);
        camera.position.copy(controls.target).add(_camOffset);
        camera.lookAt(controls.target);
      }

      if (activeTurn) {
        const speed = isAutoSolving ? 16.5 : 12.5;
        const remain = activeTurn.targetAngle - activeTurn.currentAngle;
        const step = Math.sign(remain) * Math.min(Math.abs(remain), speed * dt);
        activeTurn.currentAngle += step;
        activeTurn.pivot.rotation[activeTurn.axis] = activeTurn.currentAngle;

        if (Math.abs(activeTurn.targetAngle - activeTurn.currentAngle) < 0.005) {
          activeTurn.pivot.rotation[activeTurn.axis] = activeTurn.targetAngle;
          activeTurn.pivot.updateMatrixWorld(true);
          for (const c of activeTurn.cubies) {
            cubeRoot.attach(c);
            snapCubie(c);
          }
          cubeRoot.remove(activeTurn.pivot);
          activeTurn = null;

          if (checkSolved()) {
            const wasAuto = isAutoSolving;
            isAutoSolving = false;
            autoQueue.length = 0;
            moveHistory.length = 0;
            setAutoSolving(false);
            setRunning(false);
            if (wasAuto) {
              setAutoSolvedNow(true);
              setSolvedNow(false);
              playSound('win', mutedRef.current);
            } else {
              setSolvedNow(true);
              setAutoSolvedNow(false);
              const solveMs = elapsedMsRef.current;
              setBestTimeMs((prev) => {
                const nextBest = prev === null || (solveMs > 0 && solveMs < prev) ? solveMs : prev;
                try {
                  if (nextBest !== null) window.localStorage.setItem('rubik_best_ms', String(Math.round(nextBest)));
                } catch {
                  // ignore storage errors
                }
                return nextBest;
              });
              onScoreRef.current(movesRef.current, 'lower');
              playSound('win', mutedRef.current);
            }
          } else {
            if (isAutoSolving) playSound('tick', mutedRef.current);
            beginNextTurn();
          }
        }
      } else if (hoveredSticker && !rightDragging) {
        syncHoverVisual(hoveredSticker);
      }

      controls.update();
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
      window.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerleave', onPointerLeave);
      studio.cancelFrame(frameId);
      controls.dispose();
      bodyGeo.dispose();
      stickerGeo.dispose();
      hoverFillGeo.dispose();
      hoverFillMat.dispose();
      hoverEdgeGeo.dispose();
      hoverEdgeMat.dispose();
      studio.dispose();
    };
  }, []);

  const handleTurn = useCallback(
    (face: Face, prime: boolean) => {
      registerInteractionMove();
      apiRef.current?.enqueueMove(getMoveDef(face, prime));
    },
    [registerInteractionMove],
  );

  // Desktop keyboard shortcuts (U D F B L R, hold Shift for prime ')
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const upper = e.key.toUpperCase();
      if (FACE_KEYS.includes(upper as Face)) {
        e.preventDefault();
        handleTurn(upper as Face, e.shiftKey);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTurn]);

  const handleScramble = () => {
    elapsedMsRef.current = 0;
    setMoves(0);
    setElapsedMs(0);
    setRunning(false);
    setPaused(false);
    setTimedOut(false);
    setSolvedNow(false);
    setAutoSolvedNow(false);
    onPlayStart();
    playSound('pop', muted);
    apiRef.current?.scramble();
  };

  const handleReset = () => {
    elapsedMsRef.current = 0;
    setMoves(0);
    setElapsedMs(0);
    setRunning(false);
    setPaused(false);
    setTimedOut(false);
    setSolvedNow(false);
    setAutoSolvedNow(false);
    playSound('click', muted);
    apiRef.current?.reset();
  };

  const handleAutoSolve = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    setRunning(false);
    setPaused(false);
    setTimedOut(false);
    setAutoSolvedNow(false);
    apiRef.current?.autoSolve();
  };

  const switchTimerMode = (mode: 'stopwatch' | 'countdown') => {
    setTimerMode(mode);
    elapsedMsRef.current = 0;
    setElapsedMs(0);
    setRunning(false);
    setPaused(false);
    setTimedOut(false);
  };

  const updateJoystick = (clientX: number, clientY: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = 28;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joyInputRef.current = {x: dx / maxR, y: dy / maxR};
    setJoyKnob({x: dx, y: dy});
  };

  const displayTimeMs = timerMode === 'stopwatch' ? elapsedMs : Math.max(0, COUNTDOWN_LIMIT_MS - elapsedMs);

  return (
    <div
      className="relative w-full h-[68vh] min-h-[470px] rounded-xl overflow-hidden border border-hairline bg-[#eef0ec] select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div ref={mountRef} className="w-full h-full touch-none" />

      {/* Top HUD bar (flex-between prevents overlap on narrow mobile viewports) */}
      <div className="pointer-events-none absolute top-2.5 inset-x-2.5 flex flex-wrap items-start justify-between gap-2 z-10">
        {/* Left: moves & best solve time */}
        <div className="pointer-events-auto px-2.5 py-1.5 rounded-lg bg-[#faf8f3]/95 border border-hairline text-xs tabular-nums text-ink">
          Bước: <strong className="font-mono">{moves}</strong>
          {bestTimeMs !== null && bestTimeMs > 0 && (
            <span className="hidden sm:inline">
              <span aria-hidden="true"> · </span>
              Tốt nhất: <strong className="font-mono text-sage">{formatTimerMs(bestTimeMs)}</strong>
            </span>
          )}
        </div>

        {/* Center: Dedicated Rubik Speed Timer */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#faf8f3]/95 border border-hairline shadow-xs">
          <Clock className="w-3.5 h-3.5 text-accent shrink-0" />
          <span
            className={`font-mono text-sm sm:text-base font-bold tabular-nums ${
              timedOut
                ? 'text-accent'
                : solvedNow
                  ? 'text-sage'
                  : timerMode === 'countdown' && displayTimeMs < 15_000
                    ? 'text-accent'
                    : 'text-ink'
            }`}
          >
            {formatTimerMs(displayTimeMs)}
          </span>
          {running && !solvedNow && !timedOut && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Tiếp tục đồng hồ' : 'Tạm dừng đồng hồ'}
              className="p-1 rounded hover:bg-surface-muted text-ink-muted hover:text-ink cursor-pointer"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          )}
          <div className="inline-flex rounded bg-surface-muted p-0.5 border border-hairline">
            <button
              type="button"
              onClick={() => switchTimerMode('stopwatch')}
              className={`px-1.5 sm:px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer whitespace-nowrap ${
                timerMode === 'stopwatch' ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Đếm lên
            </button>
            <button
              type="button"
              onClick={() => switchTimerMode('countdown')}
              className={`px-1.5 sm:px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer whitespace-nowrap ${
                timerMode === 'countdown' ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              2 phút
            </button>
          </div>
        </div>

        {/* Right: Controls hint & joystick toggle */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <span className="pointer-events-none hidden lg:inline-block px-2.5 py-1.5 rounded-lg bg-[#faf8f3]/95 border border-hairline text-[11px] text-ink-muted">
            Kéo ô xoay mặt · Chuột phải xoay góc
          </span>
          <button
            type="button"
            onClick={() => setShowJoystick((v) => !v)}
            title="Bật/tắt cần joystick xoay camera"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
              showJoystick
                ? 'bg-ink text-cream border-ink'
                : 'bg-[#faf8f3]/95 border-hairline text-ink hover:bg-surface-muted'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Joystick</span>
          </button>
        </div>
      </div>

      {solvedNow && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-sage text-white text-sm font-semibold animate-pop-in whitespace-nowrap">
          Giải xong Rubik trong {formatTimerMs(elapsedMs)} ({moves} bước)!
        </div>
      )}

      {autoSolvedNow && !solvedNow && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-ink text-cream text-sm font-semibold animate-pop-in whitespace-nowrap">
          Đã tự động giải xong khối Rubik!
        </div>
      )}

      {timedOut && !solvedNow && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-accent text-white text-sm font-semibold animate-pop-in whitespace-nowrap">
          Hết 2 phút! Nhấn Xáo trộn hoặc xoay tiếp để thử lại.
        </div>
      )}

      {/* Virtual Camera Orbit Joystick (ideal for touch/mobile to avoid mis-tapping tiles) */}
      {showJoystick && (
        <div className="absolute right-3 bottom-16 sm:bottom-20 flex flex-col items-center gap-1 z-10">
          <div
            role="slider"
            aria-label="Joystick xoay góc nhìn Rubik"
            aria-valuetext={`${Math.round(joyKnob.x)}, ${Math.round(joyKnob.y)}`}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              joyPointerIdRef.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              updateJoystick(e.clientX, e.clientY, e.currentTarget);
            }}
            onPointerMove={(e) => {
              if (joyPointerIdRef.current !== e.pointerId) return;
              updateJoystick(e.clientX, e.clientY, e.currentTarget);
            }}
            onPointerUp={(e) => {
              if (joyPointerIdRef.current !== e.pointerId) return;
              joyPointerIdRef.current = null;
              joyInputRef.current = {x: 0, y: 0};
              setJoyKnob({x: 0, y: 0});
            }}
            onPointerCancel={() => {
              joyPointerIdRef.current = null;
              joyInputRef.current = {x: 0, y: 0};
              setJoyKnob({x: 0, y: 0});
            }}
            className="relative w-22 h-22 rounded-full bg-[#faf8f3]/90 border-2 border-ink/25 shadow-sm touch-none flex items-center justify-center cursor-grab active:cursor-grabbing"
          >
            <div className="absolute inset-3 rounded-full border border-dashed border-ink/15 pointer-events-none" />
            <div
              style={{
                transform: `translate3d(${joyKnob.x}px, ${joyKnob.y}px, 0)`,
              }}
              className="w-9 h-9 rounded-full bg-accent border-2 border-white shadow-sm pointer-events-none"
            />
          </div>
          <span className="text-[10px] font-medium text-ink-muted bg-[#faf8f3]/90 px-2 py-0.5 rounded border border-hairline">
            Xoay cam
          </span>
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[96%] flex flex-col items-center gap-1.5 p-2 rounded-xl bg-[#faf8f3]/95 border border-hairline shadow-xs z-10">
        {!panelCollapsed && (
          <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5">
            {FACE_KEYS.map((face) => (
              <button
                key={face}
                type="button"
                onClick={() => handleTurn(face, false)}
                className="w-9 h-8 rounded-md bg-surface border border-hairline hover:bg-surface-muted font-mono text-xs font-bold text-ink cursor-pointer"
              >
                {face}
              </button>
            ))}
            <div className="w-px h-5 bg-hairline mx-0.5 hidden sm:block" />
            {FACE_KEYS.map((face) => (
              <button
                key={`${face}-p`}
                type="button"
                onClick={() => handleTurn(face, true)}
                className="w-9 h-8 rounded-md bg-surface-muted border border-hairline hover:bg-hairline font-mono text-xs font-bold text-ink cursor-pointer"
              >
                {face}&apos;
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => setPanelCollapsed((c) => !c)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface-muted border border-hairline hover:bg-hairline text-ink text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            {panelCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {panelCollapsed ? 'Mở nút xoay' : 'Thu gọn'}
          </button>
          <button
            type="button"
            onClick={handleAutoSolve}
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-md border text-xs font-semibold cursor-pointer whitespace-nowrap ${
              autoSolving
                ? 'bg-ink text-cream border-ink'
                : 'bg-[#2d6a54] hover:bg-[#235442] text-white border-[#2d6a54]'
            }`}
          >
            <FastForward className="w-3.5 h-3.5" />
            {autoSolving ? 'Dừng giải' : 'Tự giải'}
          </button>
          <button
            type="button"
            onClick={handleScramble}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Xáo trộn
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-surface border border-hairline hover:bg-surface-muted text-ink text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Xếp sẵn
          </button>
          <button
            type="button"
            onClick={() => apiRef.current?.resetCamera()}
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface border border-hairline hover:bg-surface-muted text-ink-muted hover:text-ink text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            Góc chuẩn
          </button>
        </div>
      </div>
    </div>
  );
}
