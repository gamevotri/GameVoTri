import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw, Users} from 'lucide-react';
import type {Mp3DMode} from '../../data/multiplayer3D';
import {playSound} from '../../lib/sound';
import {createStudioScene} from '../../lib/threeSetup';
import type {MiniGameProps} from '../../types';
import {
  buildBoatGame,
  buildFishGame,
  buildKartGame,
  buildRunGame,
  buildSoccerGame,
  buildSumoGame,
} from './gamesA';
import {
  buildCoinGame,
  buildJumpGame,
  buildSkiGame,
  buildTankGame,
  buildTugGame,
  buildVolcanoGame,
} from './gamesB';
import type {Mp3DBuildCtx, Mp3DInstance, Mp3DSnapshot, PlayerKeys} from './types';

interface Multiplayer3DArenaProps extends MiniGameProps {
  mode: Mp3DMode;
  defaultVsBot?: boolean;
  playerLabels?: [string, string];
  onTournamentFinish?: (winnerSlot: 0 | 1 | 'draw') => void;
}

const MODE_LABELS: Record<Mp3DMode, {p1Hint: string; p2Hint: string; actLabel: string}> = {
  run: {p1Hint: 'W/D chạy · Space nhảy', p2Hint: '↑/→ chạy · Enter nhảy', actLabel: 'Nhảy'},
  fish: {p1Hint: 'WASD rê phao · Space giật', p2Hint: '↑↓←→ rê phao · Enter giật', actLabel: 'Giật cần'},
  boat: {p1Hint: 'A/D lái · W chèo vọt', p2Hint: '←/→ lái · ↑ chèo vọt', actLabel: 'Chèo vọt'},
  kart: {p1Hint: 'WASD lái xe', p2Hint: '↑↓←→ lái xe', actLabel: 'Ga'},
  sumo: {p1Hint: 'WASD đẩy · Space húc', p2Hint: '↑↓←→ đẩy · Enter húc', actLabel: 'Húc'},
  soccer: {p1Hint: 'WASD chạy · Space sút', p2Hint: '↑↓←→ chạy · Enter sút', actLabel: 'Sút'},
  tug: {p1Hint: 'Nhấn nhanh F / Space', p2Hint: 'Nhấn nhanh L / Enter', actLabel: 'Kéo!'},
  ski: {p1Hint: 'A/D lượn · Space lao', p2Hint: '←/→ lượn · Enter lao', actLabel: 'Tăng tốc'},
  coin: {p1Hint: 'WASD chạy · Space lao', p2Hint: '↑↓←→ chạy · Enter lao', actLabel: 'Lao'},
  volcano: {p1Hint: 'WASD chạy · Space nhảy', p2Hint: '↑↓←→ chạy · Enter nhảy', actLabel: 'Nhảy'},
  tank: {p1Hint: 'WASD lái · Space bắn', p2Hint: '↑↓←→ lái · Enter bắn', actLabel: 'Bắn'},
  jump: {p1Hint: 'A/D · W/Space nhảy', p2Hint: '←/→ · ↑/Enter nhảy', actLabel: 'Nhảy'},
};

function createModeGame(mode: Mp3DMode, ctx: Mp3DBuildCtx): Mp3DInstance {
  switch (mode) {
    case 'run': return buildRunGame(ctx);
    case 'fish': return buildFishGame(ctx);
    case 'boat': return buildBoatGame(ctx);
    case 'kart': return buildKartGame(ctx);
    case 'sumo': return buildSumoGame(ctx);
    case 'soccer': return buildSoccerGame(ctx);
    case 'tug': return buildTugGame(ctx);
    case 'ski': return buildSkiGame(ctx);
    case 'coin': return buildCoinGame(ctx);
    case 'volcano': return buildVolcanoGame(ctx);
    case 'tank': return buildTankGame(ctx);
    case 'jump': return buildJumpGame(ctx);
  }
}

export function Multiplayer3DArena({
  mode,
  muted,
  onScore,
  onPlayStart,
  defaultVsBot = true,
  playerLabels,
  onTournamentFinish,
}: Multiplayer3DArenaProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<Mp3DInstance | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const vsBotRef = useRef(defaultVsBot);
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const onPlayStartRef = useRef(onPlayStart);
  onPlayStartRef.current = onPlayStart;
  const onTournamentFinishRef = useRef(onTournamentFinish);
  onTournamentFinishRef.current = onTournamentFinish;

  const p1TapRef = useRef(false);
  const p2TapRef = useRef(false);
  const p1ActTapRef = useRef(false);
  const p2ActTapRef = useRef(false);
  const startedRef = useRef(false);
  const scoredRef = useRef(false);

  const keysRef = useRef<{p1: PlayerKeys; p2: PlayerKeys}>({
    p1: {up: false, down: false, left: false, right: false, act: false},
    p2: {up: false, down: false, left: false, right: false, act: false},
  });

  const [vsBot, setVsBot] = useState(defaultVsBot);
  vsBotRef.current = vsBot;

  const [snap, setSnap] = useState<Mp3DSnapshot>({
    s1: 0,
    s2: 0,
    unit: '',
    label1: playerLabels?.[0] || 'P1 (Xanh)',
    label2: defaultVsBot ? 'Bot (Đỏ)' : playerLabels?.[1] || 'P2 (Đỏ)',
    status: 'Sẵn sàng',
    winner: null,
  });

  useEffect(() => {
    const k = keysRef.current;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const code = e.code;
      const prevent = [
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
      ].includes(code);
      if (prevent) e.preventDefault();

      if (code === 'KeyW') {
        if (!e.repeat) p1TapRef.current = true;
        k.p1.up = true;
      } else if (code === 'KeyS') k.p1.down = true;
      else if (code === 'KeyA') k.p1.left = true;
      else if (code === 'KeyD') {
        if (!e.repeat) p1TapRef.current = true;
        k.p1.right = true;
      } else if (code === 'KeyF' || code === 'Space') {
        if (!e.repeat) { p1TapRef.current = true; p1ActTapRef.current = true; }
        k.p1.act = true;
      } else if (code === 'ArrowUp') {
        if (!e.repeat) p2TapRef.current = true;
        k.p2.up = true;
      } else if (code === 'ArrowDown') k.p2.down = true;
      else if (code === 'ArrowLeft') k.p2.left = true;
      else if (code === 'ArrowRight') {
        if (!e.repeat) p2TapRef.current = true;
        k.p2.right = true;
      } else if (code === 'KeyL' || code === 'Enter') {
        if (!e.repeat) { p2TapRef.current = true; p2ActTapRef.current = true; }
        k.p2.act = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW') k.p1.up = false;
      else if (code === 'KeyS') k.p1.down = false;
      else if (code === 'KeyA') k.p1.left = false;
      else if (code === 'KeyD') k.p1.right = false;
      else if (code === 'KeyF' || code === 'Space') k.p1.act = false;
      else if (code === 'ArrowUp') k.p2.up = false;
      else if (code === 'ArrowDown') k.p2.down = false;
      else if (code === 'ArrowLeft') k.p2.left = false;
      else if (code === 'ArrowRight') k.p2.right = false;
      else if (code === 'KeyL' || code === 'Enter') k.p2.act = false;
    };
    window.addEventListener('keydown', onKeyDown, {passive: false});
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const handleReset = useCallback(() => {
    scoredRef.current = false;
    instanceRef.current?.reset();
    setSnap((prev) => ({...prev, s1: 0, s2: 0, winner: null, finished: false}));
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }
    scoredRef.current = false;

    const studio = createStudioScene(el, {
      bgHex: 0x99d1ec,
      fogNear: 24,
      fogFar: 90,
      cameraPos: [0, 8, 12],
      fov: 46,
      shadowSize: 12,
    });

    const playFx = (name: 'tap' | 'pop' | 'coin' | 'win' | 'miss' | 'jump') => {
      if (name === 'tap') playSound('click', mutedRef.current);
      else if (name === 'miss') playSound('error', mutedRef.current);
      else playSound(name, mutedRef.current);
    };

    const game = createModeGame(mode, {
      scene: studio.scene,
      camera: studio.camera,
      renderer: studio.renderer,
      playFx,
    });
    instanceRef.current = game;

    const ro = new ResizeObserver(() => {
      studio.resize(el.clientWidth, el.clientHeight);
    });
    ro.observe(el);

    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let hudTimer = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const cur = keysRef.current;
      const nextSnap = game.update(dt, elapsed, {
        p1: cur.p1,
        p2: cur.p2,
        p1Tap: p1TapRef.current,
        p2Tap: p2TapRef.current,
        p1ActTap: p1ActTapRef.current,
        p2ActTap: p2ActTapRef.current,
        vsBot: vsBotRef.current,
      });
      p1TapRef.current = false;
      p2TapRef.current = false;
      p1ActTapRef.current = false;
      p2ActTapRef.current = false;

      if (nextSnap.finished && !scoredRef.current) {
        scoredRef.current = true;
        onScoreRef.current(Math.max(nextSnap.s1, nextSnap.s2, 1), 'higher');
        if (onTournamentFinishRef.current) {
          const w = nextSnap.winner || '';
          const slot: 0 | 1 | 'draw' = w.includes('Hòa')
            ? 'draw'
            : w.startsWith('P1')
              ? 0
              : w.startsWith('P2') || w.startsWith('Bot')
                ? 1
                : nextSnap.s1 > nextSnap.s2
                  ? 0
                  : nextSnap.s2 > nextSnap.s1
                    ? 1
                    : 'draw';
          onTournamentFinishRef.current(slot);
        }
      }

      hudTimer += dt;
      if (hudTimer >= 0.1 || nextSnap.finished) {
        hudTimer = 0;
        setSnap(nextSnap);
      }

      studio.renderer.render(studio.scene, studio.camera);
      frameId = studio.scheduleNext(tick);
    };

    const cur0 = keysRef.current;
    const firstSnap = game.update(0.016, 0, {
      p1: cur0.p1,
      p2: cur0.p2,
      p1Tap: false,
      p2Tap: false,
      p1ActTap: false,
      p2ActTap: false,
      vsBot: vsBotRef.current,
    });
    setSnap(firstSnap);
    studio.renderer.render(studio.scene, studio.camera);
    frameId = studio.scheduleNext(tick);

    return () => {
      disposed = true;
      ro.disconnect();
      studio.cancelFrame(frameId);
      instanceRef.current = null;
      studio.dispose();
    };
  }, [mode, keysRef]);

  const info = MODE_LABELS[mode];

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Compact Score & Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-3">
          <span className="font-bold text-[#2c6fa8]">
            {playerLabels?.[0] || snap.label1}: {snap.s1}
            {snap.unit ? ` ${snap.unit}` : ''}
          </span>
          {snap.timer !== undefined && (
            <span className="px-2 py-0.5 rounded bg-surface-muted border border-hairline text-ink font-semibold tabular-nums">
              {snap.timer}s
            </span>
          )}
          <span className="font-bold text-[#e04626]">
            {vsBot ? snap.label2 : playerLabels?.[1] || snap.label2}: {snap.s2}
            {snap.unit ? ` ${snap.unit}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-2 font-sans">
          <button
            type="button"
            onClick={() => {
              setVsBot((prev) => !prev);
              handleReset();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-hairline bg-surface hover:bg-surface-muted text-ink font-semibold cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            {vsBot ? '1P vs Bot' : '2P Chung máy'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-hairline bg-surface hover:bg-surface-muted text-ink font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Đấu lại
          </button>
        </div>
      </div>

      {/* 3D Viewport */}
      <div className="relative w-full h-[54vh] min-h-[360px] max-h-[560px] rounded-xl overflow-hidden border border-hairline bg-[#99d1ec]">
        <div ref={mountRef} className="w-full h-full" />

        {snap.winner && (
          <div className="absolute inset-0 bg-ink/40 flex items-center justify-center p-4">
            <div className="bg-surface border border-hairline rounded-2xl px-6 py-5 text-center shadow-lg max-w-xs w-full">
              <p className="font-display text-xl font-bold text-ink mb-2">{snap.winner}</p>
              <p className="text-xs font-mono text-ink-muted mb-4">
                {playerLabels?.[0] || 'P1'}: {snap.s1} — {vsBot ? 'Bot' : playerLabels?.[1] || 'P2'}: {snap.s2}
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="w-full px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
              >
                Chơi lại ngay
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Compact Control Strip & Touch Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => { p1TapRef.current = true; p1ActTapRef.current = true; }}
            className="px-3 py-1.5 rounded-lg border-2 border-[#2c6fa8] bg-surface hover:bg-surface-muted font-semibold text-[#2c6fa8] cursor-pointer active:scale-95"
          >
            {playerLabels?.[0] || 'P1'}: {info.actLabel}
          </button>
          <span className="hidden sm:inline text-ink-muted">{info.p1Hint}</span>
        </div>
        <span className="text-ink-muted font-medium hidden md:inline">{snap.status}</span>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline text-ink-muted">{info.p2Hint}</span>
          <button
            type="button"
            disabled={vsBot}
            onPointerDown={() => { p2TapRef.current = true; p2ActTapRef.current = true; }}
            className={`px-3 py-1.5 rounded-lg border-2 border-[#e04626] bg-surface font-semibold text-[#e04626] ${
              vsBot ? 'opacity-45 cursor-not-allowed' : 'hover:bg-surface-muted cursor-pointer active:scale-95'
            }`}
          >
            {vsBot ? 'Bot AI' : `${playerLabels?.[1] || 'P2'}: ${info.actLabel}`}
          </button>
        </div>
      </div>
    </div>
  );
}
