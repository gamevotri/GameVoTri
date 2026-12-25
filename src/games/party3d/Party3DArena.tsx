import {useCallback, useEffect, useRef, useState} from 'react';
import {RotateCcw, Users} from 'lucide-react';
import type {Party4PMode} from '../../data/party4P3D';
import {playSound} from '../../lib/sound';
import {createStudioScene} from '../../lib/threeSetup';
import type {MiniGameProps} from '../../types';
import {
  buildBomberGame,
  buildBoulderGame,
  buildCrownGame,
  buildPaintGame,
  buildPartySumoGame,
} from './gamesA';
import {
  buildMeteorGame,
  buildPartyCannonGame,
  buildPartyCoinGame,
  buildPartyHexGame,
  buildPartySprintGame,
} from './gamesB';
import {makeEmptyKeys, PLAYER_PALETTES} from './types';
import type {PartyBuildCtx, PartyInstance, PartyKeys, PartySnapshot} from './types';

interface Party3DArenaProps extends MiniGameProps {
  mode: Party4PMode;
  playerCount?: number;
  initialHumanCount?: number;
  playerNames?: string[];
  onTournamentFinish?: (rankingsIndices: number[]) => void;
}

const MODE_ACT_LABELS: Record<Party4PMode, string> = {
  bomber: 'Lao',
  sumo: 'Húc',
  crown: 'Lao',
  boulder: 'Nhảy',
  paint: 'Lao',
  sprint: 'Nhảy',
  meteor: 'Lao',
  coin: 'Lao',
  hex: 'Nhảy',
  cannon: 'Bắn',
};

function createPartyGame(mode: Party4PMode, ctx: PartyBuildCtx): PartyInstance {
  switch (mode) {
    case 'bomber': return buildBomberGame(ctx);
    case 'sumo': return buildPartySumoGame(ctx);
    case 'crown': return buildCrownGame(ctx);
    case 'boulder': return buildBoulderGame(ctx);
    case 'paint': return buildPaintGame(ctx);
    case 'sprint': return buildPartySprintGame(ctx);
    case 'meteor': return buildMeteorGame(ctx);
    case 'coin': return buildPartyCoinGame(ctx);
    case 'hex': return buildPartyHexGame(ctx);
    case 'cannon': return buildPartyCannonGame(ctx);
  }
}

export function Party3DArena({
  mode,
  muted,
  onScore,
  onPlayStart,
  playerCount = 4,
  initialHumanCount,
  playerNames,
  onTournamentFinish,
}: Party3DArenaProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<PartyInstance | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;
  const onPlayStartRef = useRef(onPlayStart);
  onPlayStartRef.current = onPlayStart;
  const onTournamentFinishRef = useRef(onTournamentFinish);
  onTournamentFinishRef.current = onTournamentFinish;
  const playerNamesRef = useRef(playerNames);
  playerNamesRef.current = playerNames;

  const [humanCount, setHumanCount] = useState(
    () => Math.max(1, Math.min(playerCount, initialHumanCount ?? 1)),
  );
  const humanCountRef = useRef(humanCount);
  humanCountRef.current = humanCount;

  const keysRef = useRef<PartyKeys[]>(Array.from({length: 6}, makeEmptyKeys));
  const tapsRef = useRef<boolean[]>(new Array(6).fill(false));
  const actTapsRef = useRef<boolean[]>(new Array(6).fill(false));
  const startedRef = useRef(false);
  const scoredRef = useRef(false);

  const [snap, setSnap] = useState<PartySnapshot>(() => ({
    scores: new Array(playerCount).fill(0),
    labels: Array.from({length: playerCount}, (_, i) => {
      if (playerNames?.[i]) return playerNames[i];
      const p = PLAYER_PALETTES[i];
      return i < (initialHumanCount ?? 1) ? `${p.short} (${p.name})` : `B${i + 1} (${p.name})`;
    }),
    unit: '',
    status: 'Sẵn sàng',
    winner: null,
  }));

  useEffect(() => {
    const keys = keysRef.current;
    const taps = tapsRef.current;
    const acts = actTapsRef.current;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      const rep = e.repeat;

      // P1: WASD + Space / E
      if (code === 'KeyW') { if (!rep) taps[0] = true; keys[0].up = true; }
      else if (code === 'KeyS') keys[0].down = true;
      else if (code === 'KeyA') keys[0].left = true;
      else if (code === 'KeyD') { if (!rep) taps[0] = true; keys[0].right = true; }
      else if (code === 'Space' || code === 'KeyE') {
        if (!rep) { taps[0] = true; acts[0] = true; }
        keys[0].act = true;
      }
      // P2: Arrows + Enter / Slash
      else if (code === 'ArrowUp') { if (!rep) taps[1] = true; keys[1].up = true; }
      else if (code === 'ArrowDown') keys[1].down = true;
      else if (code === 'ArrowLeft') keys[1].left = true;
      else if (code === 'ArrowRight') { if (!rep) taps[1] = true; keys[1].right = true; }
      else if (code === 'Enter' || code === 'Slash') {
        if (!rep) { taps[1] = true; acts[1] = true; }
        keys[1].act = true;
      }
      // P3: IJKL + U / O
      else if (code === 'KeyI') { if (!rep) taps[2] = true; keys[2].up = true; }
      else if (code === 'KeyK') keys[2].down = true;
      else if (code === 'KeyJ') keys[2].left = true;
      else if (code === 'KeyL') { if (!rep) taps[2] = true; keys[2].right = true; }
      else if (code === 'KeyU' || code === 'KeyO') {
        if (!rep) { taps[2] = true; acts[2] = true; }
        keys[2].act = true;
      }
      // P4: TFGH + R / Y
      else if (code === 'KeyT') { if (!rep) taps[3] = true; keys[3].up = true; }
      else if (code === 'KeyG') keys[3].down = true;
      else if (code === 'KeyF') keys[3].left = true;
      else if (code === 'KeyH') { if (!rep) taps[3] = true; keys[3].right = true; }
      else if (code === 'KeyR' || code === 'KeyY') {
        if (!rep) { taps[3] = true; acts[3] = true; }
        keys[3].act = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW') keys[0].up = false;
      else if (code === 'KeyS') keys[0].down = false;
      else if (code === 'KeyA') keys[0].left = false;
      else if (code === 'KeyD') keys[0].right = false;
      else if (code === 'Space' || code === 'KeyE') keys[0].act = false;
      else if (code === 'ArrowUp') keys[1].up = false;
      else if (code === 'ArrowDown') keys[1].down = false;
      else if (code === 'ArrowLeft') keys[1].left = false;
      else if (code === 'ArrowRight') keys[1].right = false;
      else if (code === 'Enter' || code === 'Slash') keys[1].act = false;
      else if (code === 'KeyI') keys[2].up = false;
      else if (code === 'KeyK') keys[2].down = false;
      else if (code === 'KeyJ') keys[2].left = false;
      else if (code === 'KeyL') keys[2].right = false;
      else if (code === 'KeyU' || code === 'KeyO') keys[2].act = false;
      else if (code === 'KeyT') keys[3].up = false;
      else if (code === 'KeyG') keys[3].down = false;
      else if (code === 'KeyF') keys[3].left = false;
      else if (code === 'KeyH') keys[3].right = false;
      else if (code === 'KeyR' || code === 'KeyY') keys[3].act = false;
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
    setSnap((prev) => ({
      ...prev,
      scores: new Array(playerCount).fill(0),
      winner: null,
      rankings: undefined,
      finished: false,
    }));
  }, [playerCount]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStartRef.current();
    }
    scoredRef.current = false;

    const studio = createStudioScene(el, {
      bgHex: mode === 'meteor' ? 0x3b4d66 : 0x99d1ec,
      fogNear: 26,
      fogFar: 94,
      cameraPos: [0, 12, 14],
      fov: 46,
      shadowSize: 15,
    });

    const playFx = (name: 'tap' | 'pop' | 'coin' | 'win' | 'miss' | 'jump') => {
      if (name === 'tap') playSound('click', mutedRef.current);
      else if (name === 'miss') playSound('error', mutedRef.current);
      else playSound(name, mutedRef.current);
    };

    const game = createPartyGame(mode, {
      scene: studio.scene,
      camera: studio.camera,
      renderer: studio.renderer,
      playerCount,
      playFx,
    });
    instanceRef.current = game;

    const applyResponsiveFov = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      const aspect = w / h;
      const targetFov = aspect < 1.15 ? Math.min(72, 46 / Math.max(0.66, aspect)) : 46;
      if (Math.abs(studio.camera.fov - targetFov) > 0.2) {
        studio.camera.fov = targetFov;
        studio.camera.updateProjectionMatrix();
      }
    };
    applyResponsiveFov();

    const ro = new ResizeObserver(() => {
      studio.resize(el.clientWidth, el.clientHeight);
      applyResponsiveFov();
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

      const nextSnap = game.update(dt, elapsed, {
        keys: keysRef.current,
        taps: tapsRef.current,
        actTaps: actTapsRef.current,
        humanCount: humanCountRef.current,
        playerCount,
      });
      tapsRef.current.fill(false);
      actTapsRef.current.fill(false);

      if (nextSnap.finished && !scoredRef.current) {
        scoredRef.current = true;
        onScoreRef.current(Math.max(...nextSnap.scores, 1), 'higher');
        if (onTournamentFinishRef.current) {
          const ordered =
            nextSnap.rankings && nextSnap.rankings.length > 0
              ? nextSnap.rankings.map((r) => r.idx)
              : nextSnap.scores
                  .map((score, idx) => ({score, idx}))
                  .sort((a, b) => b.score - a.score)
                  .map((entry) => entry.idx);
          onTournamentFinishRef.current(ordered);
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

    const firstSnap = game.update(0.016, 0, {
      keys: keysRef.current,
      taps: tapsRef.current,
      actTaps: actTapsRef.current,
      humanCount: humanCountRef.current,
      playerCount,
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
  }, [mode, playerCount]);

  const actLabel = MODE_ACT_LABELS[mode];
  const counts = [1, 2, 3, 4].filter((n) => n <= playerCount);

  return (
    <div className="w-full flex flex-col gap-3">
      {/* Compact Score & Player Count Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {snap.scores.map((sc, i) => {
            const pal = PLAYER_PALETTES[i];
            const alive = snap.alive ? snap.alive[i] : true;
            const displayLabel = playerNames?.[i] || snap.labels[i];
            return (
              <span
                key={i}
                style={{color: pal.css}}
                className={`font-bold tabular-nums ${alive ? '' : 'opacity-45 line-through'}`}
              >
                {displayLabel}: {sc}
                {snap.unit ? ` ${snap.unit}` : ''}
              </span>
            );
          })}
          {snap.timer !== undefined && (
            <span className="px-2 py-0.5 rounded bg-surface-muted border border-hairline text-ink font-semibold tabular-nums">
              {snap.timer}s
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 font-sans">
          <Users className="w-3.5 h-3.5 text-ink-muted mr-0.5" />
          {counts.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setHumanCount(n);
                handleReset();
              }}
              className={`px-2 py-1 rounded-md border text-xs font-semibold cursor-pointer ${
                humanCount === n
                  ? 'border-ink bg-ink text-white'
                  : 'border-hairline bg-surface hover:bg-surface-muted text-ink'
              }`}
            >
              {n}P
            </button>
          ))}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-hairline bg-surface hover:bg-surface-muted text-ink font-semibold cursor-pointer ml-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Đấu lại
          </button>
        </div>
      </div>

      {/* 3D Viewport */}
      <div
        className="relative w-full h-[54vh] min-h-[360px] max-h-[560px] rounded-xl overflow-hidden border border-hairline"
        style={{backgroundColor: mode === 'meteor' ? '#3b4d66' : '#99d1ec'}}
      >
        <div ref={mountRef} className="w-full h-full" />

        {snap.winner && (
          <div className="absolute inset-0 bg-ink/45 flex items-center justify-center p-4">
            <div className="bg-surface border border-hairline rounded-2xl px-6 py-5 text-center shadow-lg max-w-sm w-full">
              <p className="font-display text-xl font-bold text-ink mb-3">{snap.winner}</p>
              {snap.rankings && (
                <div className="flex flex-col gap-1.5 mb-4 text-left text-xs font-mono">
                  {snap.rankings.map((r, pos) => (
                    <div
                      key={r.idx}
                      className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-surface-muted border border-hairline"
                    >
                      <span style={{color: PLAYER_PALETTES[r.idx].css}} className="font-bold">
                        #{pos + 1} · {playerNamesRef.current?.[r.idx] || r.name}
                      </span>
                      <span className="text-ink font-semibold tabular-nums">
                        {r.score} {snap.unit}
                      </span>
                    </div>
                  ))}
                </div>
              )}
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

      {/* Compact Control Strip for P1–P4 */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({length: playerCount}, (_, i) => {
            const pal = PLAYER_PALETTES[i];
            const isHuman = i < humanCount;
            return (
              <div key={i} className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!isHuman}
                  onPointerDown={() => {
                    tapsRef.current[i] = true;
                    actTapsRef.current[i] = true;
                  }}
                  style={{borderColor: pal.css, color: pal.css}}
                  className={`px-2.5 py-1 rounded-lg border-2 bg-surface font-semibold ${
                    isHuman ? 'hover:bg-surface-muted cursor-pointer active:scale-95' : 'opacity-40 cursor-not-allowed'
                  }`}
                >
                  {isHuman ? `${pal.short}: ${actLabel}` : `Bot ${i + 1}`}
                </button>
                {isHuman && (
                  <span className="hidden lg:inline text-ink-muted">
                    {pal.keysHint} · {pal.actKeyHint}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <span className="text-ink-muted font-medium hidden md:inline">{snap.status}</span>
      </div>
    </div>
  );
}
