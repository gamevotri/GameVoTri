import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {playWoodblock} from '../lib/asmrAudio';
import {playSound} from '../lib/sound';
import {createContactShadow, createStudioScene} from '../lib/threeSetup';
import type {MiniGameProps} from '../types';

type Player = 1 | 2;
type Grid = Array<Array<Player | 0>>;
type Mode = 'bot' | 'pvp';

const ROWS = 6;
const COLS = 7;
const COL_SPACING = 0.86;
const ROW_SPACING = 0.82;
const BOARD_BASE_Y = 0.72;

function makeGrid(): Grid {
  return Array.from({length: ROWS}, () => Array(COLS).fill(0));
}

function getDropRow(grid: Grid, col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (grid[r][col] === 0) return r;
  }
  return -1;
}

function checkConnectFour(grid: Grid): {winner: Player; cells: Array<[number, number]>} | null {
  const dirs: Array<[number, number]> = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = grid[r][c];
      if (p === 0) continue;
      for (const [dr, dc] of dirs) {
        const cells: Array<[number, number]> = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || grid[nr][nc] !== p) break;
          cells.push([nr, nc]);
        }
        if (cells.length === 4) return {winner: p, cells};
      }
    }
  }
  return null;
}

function pickBotCol(grid: Grid): number {
  const validCols: number[] = [];
  for (let c = 0; c < COLS; c++) {
    if (getDropRow(grid, c) >= 0) validCols.push(c);
  }
  if (validCols.length === 0) return -1;

  for (const player of [2, 1] as const) {
    for (const col of validCols) {
      const r = getDropRow(grid, col);
      const copy = grid.map((row) => [...row]);
      copy[r][col] = player;
      if (checkConnectFour(copy)) return col;
    }
  }

  const scored = validCols.map((col) => ({
    col,
    score: -Math.abs(col - 3) + Math.random() * 1.15,
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored[0].col;
}

function colToX(col: number): number {
  return (col - (COLS - 1) / 2) * COL_SPACING;
}

function rowToY(row: number): number {
  return BOARD_BASE_Y + (ROWS - 1 - row) * ROW_SPACING;
}

interface DiscAnim {
  group: THREE.Group;
  row: number;
  col: number;
  player: Player;
  targetY: number;
  y: number;
  vy: number;
  landed: boolean;
}

interface ConnectFour3DGameProps extends MiniGameProps {
  defaultMode?: Mode;
  playerLabels?: [string, string];
  onTournamentFinish?: (winnerSlot: 0 | 1 | 'draw') => void;
}

export function ConnectFour3DGame({
  muted,
  onScore,
  onPlayStart,
  defaultMode,
  playerLabels,
  onTournamentFinish,
}: ConnectFour3DGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<Mode>(defaultMode ?? 'bot');
  const [grid, setGrid] = useState<Grid>(() => makeGrid());
  const [turn, setTurn] = useState<Player>(1);
  const [hoveredCol, setHoveredCol] = useState<number | null>(3);
  const [result, setResult] = useState<{winner: Player | 'draw'; cells: Array<[number, number]>} | null>(null);
  const [scores, setScores] = useState({1: 0, 2: 0});
  const [thinking, setThinking] = useState(false);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const onPlayStartRef = useRef(onPlayStart);
  onPlayStartRef.current = onPlayStart;
  const onTournamentFinishRef = useRef(onTournamentFinish);
  onTournamentFinishRef.current = onTournamentFinish;

  const modeRef = useRef(mode);
  modeRef.current = mode;
  const gridRef = useRef(grid);
  gridRef.current = grid;
  const turnRef = useRef(turn);
  turnRef.current = turn;
  const resultRef = useRef(result);
  resultRef.current = result;
  const thinkingRef = useRef(thinking);
  thinkingRef.current = thinking;
  const hoveredColRef = useRef<number | null>(hoveredCol);
  hoveredColRef.current = hoveredCol;

  const startedRef = useRef(false);
  const sceneHooksRef = useRef<{
    spawnDisc: (row: number, col: number, player: Player) => void;
    clearDiscs: () => void;
    setWinningCells: (cells: Array<[number, number]>) => void;
  } | null>(null);

  const dropInCol = useCallback((col: number, playerOverride?: Player) => {
    const activeResult = resultRef.current;
    if (activeResult) return;
    if (thinkingRef.current && playerOverride === undefined) return;

    const currentGrid = gridRef.current;
    const player = playerOverride ?? turnRef.current;
    const r = getDropRow(currentGrid, col);
    if (r < 0) return;

    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }

    const next = currentGrid.map((row) => [...row]);
    next[r][col] = player;
    gridRef.current = next;
    setGrid(next);
    sceneHooksRef.current?.spawnDisc(r, col, player);
    playSound('click', mutedRef.current);

    const win = checkConnectFour(next);
    if (win) {
      const nextRes = {winner: win.winner, cells: win.cells};
      resultRef.current = nextRes;
      setResult(nextRes);
      sceneHooksRef.current?.setWinningCells(win.cells);
      setScores((prev) => ({...prev, [win.winner]: prev[win.winner] + 1}));
      if (win.winner === 1) onScoreRef.current(scores[1] + 1, 'higher');
      onTournamentFinishRef.current?.(win.winner === 1 ? 0 : 1);
      playSound('win', mutedRef.current);
      return;
    }

    const full = next[0].every((cell) => cell !== 0);
    if (full) {
      const drawRes = {winner: 'draw' as const, cells: []};
      resultRef.current = drawRes;
      setResult(drawRes);
      onTournamentFinishRef.current?.('draw');
      playSound('error', mutedRef.current);
      return;
    }

    const nextTurn: Player = player === 1 ? 2 : 1;
    turnRef.current = nextTurn;
    setTurn(nextTurn);
  }, []);

  const resetBoard = useCallback((nextMode: Mode = modeRef.current) => {
    modeRef.current = nextMode;
    setMode(nextMode);
    const fresh = makeGrid();
    gridRef.current = fresh;
    setGrid(fresh);
    turnRef.current = 1;
    setTurn(1);
    resultRef.current = null;
    setResult(null);
    thinkingRef.current = false;
    setThinking(false);
    sceneHooksRef.current?.clearDiscs();
    sceneHooksRef.current?.setWinningCells([]);
    startedRef.current = true;
    onPlayStartRef.current();
    playSound('click', mutedRef.current);
  }, []);

  // Bot turn
  useEffect(() => {
    if (mode !== 'bot' || turn !== 2 || result) return;
    thinkingRef.current = true;
    setThinking(true);
    const timer = window.setTimeout(() => {
      const col = pickBotCol(gridRef.current);
      thinkingRef.current = false;
      setThinking(false);
      if (col >= 0) dropInCol(col, 2);
    }, 440);
    return () => {
      window.clearTimeout(timer);
      thinkingRef.current = false;
    };
  }, [mode, turn, result, grid, dropInCol]);

  // 3D Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0xefe9de,
      fov: 38,
      cameraPos: [0, 3.85, 9.6],
      shadowSize: 7.5,
    });
    const {scene, camera, renderer, isSoftwareGl, scheduleNext, cancelFrame} = studio;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 2.55, 0);
    controls.minDistance = 6.2;
    controls.maxDistance = 13.5;
    controls.minPolarAngle = 0.45;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minAzimuthAngle = -0.85;
    controls.maxAzimuthAngle = 0.85;
    controls.update();

    // Ground plane & shadow
    const tableMat = new THREE.MeshStandardMaterial({
      color: 0xe6dfd1,
      roughness: 0.9,
      metalness: 0.02,
    });
    const tableGeo = new THREE.PlaneGeometry(24, 18);
    const table = new THREE.Mesh(tableGeo, tableMat);
    table.rotation.x = -Math.PI / 2;
    table.receiveShadow = true;
    scene.add(table);

    const shadowPlane = createContactShadow(4.4, 0.28);
    shadowPlane.scale.set(1.15, 1, 0.45);
    shadowPlane.position.y = 0.01;
    scene.add(shadowPlane);

    // Materials
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x6b4328,
      roughness: 0.44,
      metalness: 0.06,
    });
    const rackBlueMat = new THREE.MeshStandardMaterial({
      color: 0x1e4c8a,
      roughness: 0.34,
      metalness: 0.14,
    });
    const pocketDarkMat = new THREE.MeshStandardMaterial({
      color: 0x102747,
      roughness: 0.65,
      metalness: 0.1,
    });
    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x2b62aa,
      roughness: 0.28,
      metalness: 0.2,
    });
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xe04626,
      roughness: 0.22,
      metalness: 0.14,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.22,
      metalness: 0.24,
    });
    const redWinMat = new THREE.MeshStandardMaterial({
      color: 0xff5a36,
      emissive: new THREE.Color(0xe04626),
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.2,
    });
    const goldWinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: new THREE.Color(0xeab308),
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.25,
    });
    const previewMat = new THREE.MeshStandardMaterial({
      color: 0xe04626,
      transparent: true,
      opacity: 0.62,
      roughness: 0.25,
      metalness: 0.1,
    });

    const boardWidth = COLS * COL_SPACING + 0.55;
    const boardHeight = ROWS * ROW_SPACING + 0.45;

    const boardGroup = new THREE.Group();
    scene.add(boardGroup);

    // Wooden base legs & feet
    const footGeo = new THREE.BoxGeometry(0.42, 0.16, 1.55);
    const legGeo = new THREE.BoxGeometry(0.32, boardHeight + 0.48, 0.46);
    const baseTrayGeo = new THREE.BoxGeometry(boardWidth + 0.3, 0.26, 0.56);

    for (const side of [-1, 1]) {
      const foot = new THREE.Mesh(footGeo, woodMat);
      foot.position.set(side * (boardWidth / 2 + 0.16), 0.08, 0);
      foot.castShadow = true;
      foot.receiveShadow = true;
      boardGroup.add(foot);

      const leg = new THREE.Mesh(legGeo, woodMat);
      leg.position.set(side * (boardWidth / 2 + 0.16), (boardHeight + 0.48) / 2 + 0.12, 0);
      leg.castShadow = true;
      leg.receiveShadow = true;
      boardGroup.add(leg);
    }

    const baseTray = new THREE.Mesh(baseTrayGeo, woodMat);
    baseTray.position.set(0, 0.16, 0);
    baseTray.castShadow = true;
    baseTray.receiveShadow = true;
    boardGroup.add(baseTray);

    // Rack structure: back & front frames + vertical dividers + top crown
    const backWallGeo = new THREE.BoxGeometry(boardWidth, boardHeight, 0.12);
    const backWall = new THREE.Mesh(backWallGeo, rackBlueMat);
    backWall.position.set(0, BOARD_BASE_Y + (ROWS - 1) * ROW_SPACING * 0.5, -0.18);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    boardGroup.add(backWall);

    const railGeo = new THREE.BoxGeometry(0.11, boardHeight, 0.46);
    for (let c = 0; c <= COLS; c++) {
      const x = (c - COLS / 2) * COL_SPACING;
      const rail = new THREE.Mesh(railGeo, rackBlueMat);
      rail.position.set(x, BOARD_BASE_Y + (ROWS - 1) * ROW_SPACING * 0.5, 0);
      rail.castShadow = true;
      rail.receiveShadow = true;
      boardGroup.add(rail);
    }

    const shelfGeo = new THREE.BoxGeometry(boardWidth, 0.11, 0.44);
    for (let r = 0; r <= ROWS; r++) {
      const y = BOARD_BASE_Y - ROW_SPACING * 0.5 + r * ROW_SPACING;
      const shelf = new THREE.Mesh(shelfGeo, rackBlueMat);
      shelf.position.set(0, y, 0);
      shelf.castShadow = true;
      shelf.receiveShadow = true;
      boardGroup.add(shelf);
    }

    // Top crown bar with slots
    const crownGeo = new THREE.BoxGeometry(boardWidth + 0.12, 0.18, 0.48);
    const crown = new THREE.Mesh(crownGeo, bezelMat);
    crown.position.set(0, BOARD_BASE_Y + (ROWS - 0.5) * ROW_SPACING + 0.1, 0);
    crown.castShadow = true;
    boardGroup.add(crown);

    // 42 cell pocket bezels + dark recess discs
    const pocketGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24);
    pocketGeo.rotateX(Math.PI / 2);
    const bezelGeo = new THREE.TorusGeometry(0.32, 0.048, 10, 28);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = colToX(c);
        const y = rowToY(r);

        const pocket = new THREE.Mesh(pocketGeo, pocketDarkMat);
        pocket.position.set(x, y, -0.11);
        boardGroup.add(pocket);

        const bezelFront = new THREE.Mesh(bezelGeo, bezelMat);
        bezelFront.position.set(x, y, 0.22);
        boardGroup.add(bezelFront);
      }
    }

    // Column highlight strip + invisible hitboxes
    const colHighlightMat = new THREE.MeshBasicMaterial({
      color: 0xeab308,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const colHighlightGeo = new THREE.PlaneGeometry(COL_SPACING * 0.86, boardHeight + 0.8);
    const colHighlight = new THREE.Mesh(colHighlightGeo, colHighlightMat);
    colHighlight.position.set(0, BOARD_BASE_Y + (ROWS - 1) * ROW_SPACING * 0.5 + 0.2, 0.26);
    boardGroup.add(colHighlight);

    const hitGeo = new THREE.BoxGeometry(COL_SPACING * 0.96, boardHeight + 1.4, 0.85);
    const hitMat = new THREE.MeshBasicMaterial({visible: false});
    const colHitMeshes: THREE.Mesh[] = [];
    for (let c = 0; c < COLS; c++) {
      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.position.set(colToX(c), BOARD_BASE_Y + (ROWS - 1) * ROW_SPACING * 0.5 + 0.35, 0);
      hit.userData = {col: c};
      boardGroup.add(hit);
      colHitMeshes.push(hit);
    }

    // Shared disc geometries for spawned discs + preview disc
    const discBodyGeo = new THREE.CylinderGeometry(0.325, 0.325, 0.16, 28);
    discBodyGeo.rotateX(Math.PI / 2);
    const discRimGeo = new THREE.TorusGeometry(0.25, 0.036, 10, 24);

    const buildDiscMesh = (mat: THREE.Material) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(discBodyGeo, mat);
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);

      const rimFront = new THREE.Mesh(discRimGeo, mat);
      rimFront.position.z = 0.078;
      g.add(rimFront);

      const rimBack = new THREE.Mesh(discRimGeo, mat);
      rimBack.position.z = -0.078;
      g.add(rimBack);
      return g;
    };

    const previewDisc = buildDiscMesh(previewMat);
    previewDisc.position.set(colToX(3), rowToY(0) + 0.95, 0.02);
    boardGroup.add(previewDisc);

    const discsGroup = new THREE.Group();
    boardGroup.add(discsGroup);
    const activeDiscs: DiscAnim[] = [];
    let winCellSet = new Set<string>();

    sceneHooksRef.current = {
      spawnDisc: (row, col, player) => {
        const mat = player === 1 ? redMat : goldMat;
        const g = buildDiscMesh(mat);
        const startY = rowToY(0) + 1.05;
        const targetY = rowToY(row);
        g.position.set(colToX(col), startY, 0.02);
        discsGroup.add(g);
        activeDiscs.push({
          group: g,
          row,
          col,
          player,
          targetY,
          y: startY,
          vy: 0,
          landed: false,
        });
      },
      clearDiscs: () => {
        while (discsGroup.children.length > 0) {
          discsGroup.remove(discsGroup.children[0]);
        }
        activeDiscs.length = 0;
        winCellSet = new Set();
      },
      setWinningCells: (cells) => {
        winCellSet = new Set(cells.map(([r, c]) => `${r},${c}`));
        for (const d of activeDiscs) {
          const isWin = winCellSet.has(`${d.row},${d.col}`);
          const mat = isWin
            ? d.player === 1
              ? redWinMat
              : goldWinMat
            : d.player === 1
              ? redMat
              : goldMat;
          d.group.traverse((obj) => {
            if (obj instanceof THREE.Mesh) obj.material = mat;
          });
        }
      },
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const updateHover = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(colHitMeshes, false);
      if (hits.length > 0) {
        const col = hits[0].object.userData.col as number;
        hoveredColRef.current = col;
        setHoveredCol(col);
      } else {
        hoveredColRef.current = null;
        setHoveredCol(null);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updateHover(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(colHitMeshes, false);
      if (hits.length > 0) {
        const col = hits[0].object.userData.col as number;
        hoveredColRef.current = col;
        setHoveredCol(col);
        dropInCol(col);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) studio.resize(entry.contentRect.width, entry.contentRect.height);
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

      // Update falling discs physics
      for (const d of activeDiscs) {
        if (!d.landed) {
          d.vy -= 26 * dt;
          d.y += d.vy * dt;
          if (d.y <= d.targetY) {
            d.y = d.targetY;
            if (Math.abs(d.vy) > 3.2) {
              d.vy = -d.vy * 0.28;
              playWoodblock(mutedRef.current, 1.0 + (ROWS - d.row) * 0.06);
            } else {
              d.vy = 0;
              d.landed = true;
              playWoodblock(mutedRef.current, 1.25);
            }
          }
          d.group.position.y = d.y;
        } else if (winCellSet.has(`${d.row},${d.col}`)) {
          const pulse = 1 + Math.sin(elapsed * 6) * 0.06;
          d.group.scale.set(pulse, pulse, 1.05);
        }
      }

      // Preview hover disc
      const hCol = hoveredColRef.current;
      const canPreview =
        !resultRef.current &&
        !thinkingRef.current &&
        hCol !== null &&
        getDropRow(gridRef.current, hCol) >= 0;
      previewDisc.visible = canPreview;
      colHighlight.visible = canPreview;
      if (canPreview && hCol !== null) {
        const targetX = colToX(hCol);
        previewDisc.position.x = THREE.MathUtils.damp(previewDisc.position.x, targetX, 18, dt);
        previewDisc.position.y = rowToY(0) + 0.96 + Math.sin(elapsed * 4.2) * 0.06;
        previewMat.color.setHex(turnRef.current === 1 ? 0xe04626 : 0xeab308);
        colHighlight.position.x = previewDisc.position.x;
        colHighlightMat.color.setHex(turnRef.current === 1 ? 0xe04626 : 0xeab308);
        colHighlightMat.opacity = 0.08;
      }

      renderer.render(scene, camera);
      frameId = scheduleNext(tick);
    };
    frameId = scheduleNext(tick);

    return () => {
      disposed = true;
      cancelFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      sceneHooksRef.current = null;
      tableGeo.dispose();
      footGeo.dispose();
      legGeo.dispose();
      baseTrayGeo.dispose();
      backWallGeo.dispose();
      railGeo.dispose();
      shelfGeo.dispose();
      crownGeo.dispose();
      pocketGeo.dispose();
      bezelGeo.dispose();
      colHighlightGeo.dispose();
      hitGeo.dispose();
      discBodyGeo.dispose();
      discRimGeo.dispose();
      tableMat.dispose();
      woodMat.dispose();
      rackBlueMat.dispose();
      pocketDarkMat.dispose();
      bezelMat.dispose();
      redMat.dispose();
      goldMat.dispose();
      redWinMat.dispose();
      goldWinMat.dispose();
      previewMat.dispose();
      colHighlightMat.dispose();
      hitMat.dispose();
      studio.dispose();
    };
  }, [dropInCol]);

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-3 select-none">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-ink-muted">
        <div className="inline-flex rounded-lg bg-surface-muted p-0.5 border border-hairline font-sans">
          <button
            type="button"
            onClick={() => resetBoard('bot')}
            className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'bot' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Chơi với máy
          </button>
          <button
            type="button"
            onClick={() => resetBoard('pvp')}
            className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'pvp' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            2 người cùng máy
          </button>
        </div>

        <div className="flex items-center gap-4 tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-ink">
            <span className="w-3 h-3 rounded-full bg-[#e04626] border border-ink" />
            {playerLabels?.[0] || 'Đỏ'}: <strong>{scores[1]}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 text-ink">
            <span className="w-3 h-3 rounded-full bg-[#eab308] border border-ink" />
            {playerLabels?.[1] || 'Vàng'}: <strong>{scores[2]}</strong>
          </span>
        </div>
      </div>

      <div
        ref={mountRef}
        className="w-full aspect-[16/10] min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden border border-hairline bg-surface-muted cursor-pointer touch-none"
      />

      <p className="text-sm text-center font-medium text-ink">
        {result
          ? result.winner === 'draw'
            ? 'Hòa nhau rồi! Bấm Ván mới để đấu tiếp.'
            : result.winner === 1
              ? `${playerLabels?.[0] || 'Quân Đỏ'} nối 4 thành công!`
              : mode === 'bot'
                ? 'Máy (Vàng) thắng ván này!'
                : `${playerLabels?.[1] || 'Quân Vàng'} nối 4 thành công!`
          : thinking
            ? 'Máy đang chọn cột...'
            : `Lượt ${turn === 1 ? playerLabels?.[0] || 'quân Đỏ' : playerLabels?.[1] || 'quân Vàng'} · Chạm trực tiếp cột 3D hoặc bấm số bên dưới`}
      </p>

      {/* Column quick drop buttons for effortless mobile & precision control */}
      <div className="grid grid-cols-7 gap-1.5 max-w-md mx-auto w-full">
        {Array.from({length: COLS}, (_, col) => {
          const full = grid[0][col] !== 0;
          const isHov = hoveredCol === col;
          return (
            <button
              key={col}
              type="button"
              disabled={full || Boolean(result) || thinking}
              onMouseEnter={() => {
                hoveredColRef.current = col;
                setHoveredCol(col);
              }}
              onClick={() => dropInCol(col)}
              className={`py-2 rounded-lg border text-xs font-mono font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default ${
                isHov && !full && !result
                  ? turn === 1
                    ? 'bg-[#e04626] text-white border-[#b93418]'
                    : 'bg-[#eab308] text-ink border-[#b68905]'
                  : 'bg-surface border-hairline text-ink hover:bg-surface-muted'
              }`}
            >
              ↓ {col + 1}
            </button>
          );
        })}
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => resetBoard(mode)}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Ván mới
        </button>
      </div>
    </div>
  );
}
