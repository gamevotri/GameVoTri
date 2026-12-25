import {useCallback, useEffect, useRef, useState} from 'react';
import {Music, Music2, Play, RotateCcw, Trophy, Zap} from 'lucide-react';
import {playSound} from '../../lib/sound';
import type {MiniGameProps} from '../../types';
import {
  RACE_2D_SPEED_PX_PER_SEC,
  RACE_2D_START_X,
  RACE_EVENT_INTERVAL_SEC,
  RACE_MAX_DURATION_SEC,
  clampDurationSeconds,
  computeExpectedRaceEvents,
  computePackCohesionFactor,
  computePackMedianProgress,
  computeRaceBoostCount,
  computeRaceCameraX,
  computeRaceTrackDistance,
  computeRaceTrackLength,
  computeRequiredFinishers,
  createBoostPads,
  createRaceTwistEvent,
  getBoostShapeMeta,
  selectDropOffRacers,
  type BoostShape,
  type RaceEventKind,
} from './eduToolsLogic';
import {RosterEditor} from './RosterEditor';
import {loadClassroomRoster, saveClassroomRoster} from './rosterStorage';
import {Classroom3DRaceStage} from './Classroom3DRaceStage';
import {raceMusic} from './raceAudio';

export type ClassroomRaceMode = 'duck' | 'turtle' | 'balloon' | 'spaceship';

interface ClassroomRaceGameProps extends MiniGameProps {
  mode: ClassroomRaceMode;
}

interface RacerEntity {
  name: string;
  color: string;
  accent: string;
  worldDist: number;
  progress: number;
  burstFactor: number;
  burstTimer: number;
  wobblePhase: number;
  eliminated: boolean;
  elimOrder: number;
  droppedOff: boolean;
  leaving: boolean;
  leaveTimer: number;
  leaveVy: number;
  leaveOffsetY: number;
  leaveOffsetX: number;
  finished: boolean;
  finishRank: number;
  coastOffset: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  effectKind: RaceEventKind | 'pullback' | null;
  effectLabel: string;
  effectTimer: number;
  effectMult: number;
  pendingPullbackChance: number;
  pendingPullbackMult: number;
  pullbackTimer: number;
  shielded?: boolean;
  poppedAt?: number;
}

interface BoostPad2D {
  progress: number;
  lane: number;
  shape: BoostShape;
  used: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface ActiveBanner {
  text: string;
  kind: RaceEventKind | 'shield' | 'final';
  ttl: number;
}

interface AimingState {
  active: boolean;
  shooterIdx: number;
  targetIdx: number;
  candidateOrder: number[];
  elapsed: number;
  duration: number;
  currentX: number;
  currentY: number;
  displayIdx: number;
  locked: boolean;
}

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

const QUICK_DURATIONS = [10, 25, 60, 180, 900];

export function ClassroomRaceGame({mode, muted, onScore, onPlayStart}: ClassroomRaceGameProps) {
  const isTrack = mode === 'duck' || mode === 'turtle';

  const [students, setStudents] = useState<string[]>(() => loadClassroomRoster());
  const [durationSec, setDurationSec] = useState<number>(12);
  const [pickCount, setPickCount] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [dropOffEnabled, setDropOffEnabled] = useState<boolean>(true);

  const [runTrigger3D, setRunTrigger3D] = useState(0);
  const [resetTrigger3D, setResetTrigger3D] = useState(0);
  const [boostTrigger3D, setBoostTrigger3D] = useState(0);
  const [removeWinner, setRemoveWinner] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'running' | 'finished'>('idle');
  const [winner, setWinner] = useState<string | null>(null);
  const [standings, setStandings] = useState<string[]>([]);
  const [droppedSummary, setDroppedSummary] = useState<string[]>([]);
  const [activeCountState, setActiveCountState] = useState<number>(0);
  const [droppedCountState, setDroppedCountState] = useState<number>(0);
  const [roundCount, setRoundCount] = useState(0);
  const [eventBanner, setEventBanner] = useState<string | null>(null);
  const [eventFeed, setEventFeed] = useState<string[]>([]);
  const [finishProgressNames, setFinishProgressNames] = useState<string[]>([]);
  const [requiredFinishState, setRequiredFinishState] = useState<number>(3);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const racersRef = useRef<RacerEntity[]>([]);
  const boostPadsRef = useRef<BoostPad2D[]>([]);
  const finishedOrderRef = useRef<string[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const phaseRef = useRef<'idle' | 'running' | 'finished'>('idle');
  const elapsedRef = useRef(0);
  const cameraXRef = useRef(0);
  const trackLenRef = useRef(computeRaceTrackLength(12, 760));
  const nextTwistAtRef = useRef(1.1);
  const finalStretchTriggeredRef = useRef(false);
  const dropStage1DoneRef = useRef(false);
  const dropStage2DoneRef = useRef(false);
  const activeBannerRef = useRef<ActiveBanner | null>(null);
  const nextPopAtRef = useRef(0);
  const shieldUsedRef = useRef(false);
  const aimingRef = useRef<AimingState | null>(null);
  const laserFlashRef = useRef<{
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    ttl: number;
    blocked?: boolean;
  } | null>(null);
  const rafRef = useRef<number | null>(null);
  const startedBeforeRef = useRef(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const musicEnabledRef = useRef(musicEnabled);
  musicEnabledRef.current = musicEnabled;
  const durationRef = useRef(durationSec);
  durationRef.current = durationSec;
  const pickCountRef = useRef(pickCount);
  pickCountRef.current = pickCount;
  const dropOffRef = useRef(dropOffEnabled);
  dropOffRef.current = dropOffEnabled;

  // Always race the entire class simultaneously in a single race
  const currentRoster = students;

  const pushBanner = useCallback((text: string | null) => {
    setEventBanner(text);
    if (text) {
      setEventFeed((prev) => (prev[0] === text ? prev : [text, ...prev].slice(0, 3)));
    }
  }, []);

  const handleActiveCountChange = useCallback((active: number, dropped: number) => {
    setActiveCountState(active);
    setDroppedCountState(dropped);
  }, []);

  const handleFinishProgress = useCallback((names: string[], req: number) => {
    setFinishProgressNames(names);
    setRequiredFinishState(req);
  }, []);

  const handleFinalStretch = useCallback(() => {
    if (musicEnabledRef.current && !mutedRef.current) {
      raceMusic.setIntensity('final');
    }
  }, []);

  // Keep race BGM synced with mute/toggle/phase/unmount
  useEffect(() => {
    if (phase === 'running' && musicEnabled && !muted) {
      raceMusic.start(finalStretchTriggeredRef.current ? 'final' : 'normal');
    } else {
      raceMusic.stop();
    }
  }, [phase, musicEnabled, muted]);

  useEffect(() => {
    return () => {
      raceMusic.stop();
    };
  }, []);

  const updateStudents = useCallback((next: string[]) => {
    setStudents(next);
    saveClassroomRoster(next);
  }, []);

  const buildRacers = useCallback((list: string[]) => {
    const W = 760;
    const H = 440;
    const count = Math.max(1, list.length);
    return list.map((name, i) => {
      const palette = RACER_COLORS[i % RACER_COLORS.length];
      return {
        name,
        color: palette.color,
        accent: palette.accent,
        worldDist: 0,
        progress: 0,
        burstFactor: 1,
        burstTimer: 0.25 + Math.random() * 0.4,
        wobblePhase: Math.random() * Math.PI * 2,
        eliminated: false,
        elimOrder: 0,
        droppedOff: false,
        leaving: false,
        leaveTimer: 0,
        leaveVy: i < count / 2 ? -1 : 1,
        leaveOffsetY: 0,
        leaveOffsetX: 0,
        finished: false,
        finishRank: 0,
        coastOffset: 0,
        x: 70 + ((i * 113) % (W - 140)),
        y: 75 + ((i * 79) % (H - 145)),
        vx: (Math.random() > 0.5 ? 1 : -1) * (42 + Math.random() * 48),
        vy: (Math.random() > 0.5 ? 1 : -1) * (28 + Math.random() * 34),
        effectKind: null,
        effectLabel: '',
        effectTimer: 0,
        effectMult: 1,
        pendingPullbackChance: 0,
        pendingPullbackMult: 1,
        pullbackTimer: 0,
        shielded: false,
      };
    });
  }, []);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 18) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const spd = 60 + Math.random() * 140;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        color,
        size: 3 + Math.random() * 4,
      });
    }
  }, []);

  useEffect(() => {
    if (phase === 'idle') {
      racersRef.current = buildRacers(currentRoster);
      boostPadsRef.current = isTrack
        ? createBoostPads(currentRoster.length, computeRaceBoostCount(durationSec))
        : [];
      finishedOrderRef.current = [];
      setFinishProgressNames([]);
      setRequiredFinishState(computeRequiredFinishers(currentRoster.length, pickCount));
      setActiveCountState(currentRoster.length);
      setDroppedCountState(0);
      cameraXRef.current = 0;
      trackLenRef.current = computeRaceTrackLength(durationSec, 760);
    }
  }, [currentRoster, phase, durationSec, isTrack, pickCount, buildRacers]);

  const finishRace = useCallback(
    (winnerName: string, rankedNames: string[], droppedNames: string[] = []) => {
      raceMusic.stop();
      phaseRef.current = 'finished';
      setPhase('finished');
      setWinner(winnerName);
      setStandings(rankedNames);
      setDroppedSummary(droppedNames);
      activeBannerRef.current = null;
      setEventBanner(null);

      const nextRounds = roundCount + 1;
      setRoundCount(nextRounds);
      onScore(nextRounds, 'higher');
      playSound('win', mutedRef.current);
      spawnBurst(380, 180, '#f5b82e', 34);
      spawnBurst(260, 210, '#e04626', 24);
      spawnBurst(500, 210, '#5ba4cf', 24);
    },
    [onScore, roundCount, spawnBurst],
  );

  const beginHeat = useCallback(
    (rosterForHeat: string[]) => {
      if (!startedBeforeRef.current) {
        startedBeforeRef.current = true;
        onPlayStart();
      }
      const safeDur = clampDurationSeconds(durationRef.current, 5, RACE_MAX_DURATION_SEC);
      trackLenRef.current = computeRaceTrackLength(safeDur, 760);
      cameraXRef.current = 0;
      racersRef.current = buildRacers(rosterForHeat);
      boostPadsRef.current = isTrack
        ? createBoostPads(rosterForHeat.length, computeRaceBoostCount(safeDur))
        : [];
      finishedOrderRef.current = [];
      setFinishProgressNames([]);
      setRequiredFinishState(computeRequiredFinishers(rosterForHeat.length, pickCountRef.current));
      particlesRef.current = [];
      elapsedRef.current = 0;
      laserFlashRef.current = null;
      aimingRef.current = null;
      activeBannerRef.current = null;
      setEventBanner(null);
      setEventFeed([]);
      setDroppedSummary([]);
      setActiveCountState(rosterForHeat.length);
      setDroppedCountState(0);
      finalStretchTriggeredRef.current = false;
      dropStage1DoneRef.current = false;
      dropStage2DoneRef.current = false;
      shieldUsedRef.current = false;
      nextTwistAtRef.current = 1.0 + Math.random() * 0.45;
      const total = rosterForHeat.length;
      const elimInterval = Math.max(0.75, (safeDur * 0.88) / Math.max(1, total - 1));
      nextPopAtRef.current = Math.min(0.9, elimInterval * 0.45);
      phaseRef.current = 'running';
      setPhase('running');
      setWinner(null);
      setStandings([]);
      setRunTrigger3D((n) => n + 1);
      playSound('click', mutedRef.current);
      if (musicEnabledRef.current && !mutedRef.current) {
        raceMusic.start('normal');
      }
    },
    [onPlayStart, buildRacers, isTrack],
  );

  const startRace = useCallback(() => {
    if (students.length < 2) return;

    let activeList = students;
    if (phaseRef.current === 'finished' && removeWinner && winner && students.length > 2) {
      const pickedBatch = standings.length > 0 ? standings.slice(0, pickCount) : [winner];
      const remainingList = students.filter((s) => !pickedBatch.includes(s));
      if (remainingList.length >= 2) {
        activeList = remainingList;
        updateStudents(activeList);
      } else {
        activeList = students.filter((s) => s !== winner);
        updateStudents(activeList);
      }
    }

    beginHeat(activeList);
  }, [students, removeWinner, winner, standings, pickCount, updateStudents, beginHeat]);

  const resetRace = useCallback(() => {
    raceMusic.stop();
    phaseRef.current = 'idle';
    setPhase('idle');
    setWinner(null);
    setStandings([]);
    setDroppedSummary([]);
    activeBannerRef.current = null;
    aimingRef.current = null;
    setEventBanner(null);
    setEventFeed([]);
    finishedOrderRef.current = [];
    setFinishProgressNames([]);
    cameraXRef.current = 0;
    trackLenRef.current = computeRaceTrackLength(durationRef.current, 760);
    racersRef.current = buildRacers(students);
    setActiveCountState(students.length);
    setDroppedCountState(0);
    particlesRef.current = [];
    setResetTrigger3D((n) => n + 1);
  }, [students, buildRacers]);

  const apply2DTwist = useCallback(
    (kind: RaceEventKind) => {
      const racers = racersRef.current;
      const twist = createRaceTwistEvent(racers, kind);
      if (!twist) return;

      if (twist.affectsAll) {
        racers.forEach((r) => {
          if (r.droppedOff || r.finished) return;
          r.effectKind = twist.kind;
          r.effectLabel = twist.label;
          r.effectTimer = twist.durationSec;
          r.effectMult = twist.speedMultiplier;
          r.pendingPullbackChance = twist.pullbackChance;
          r.pendingPullbackMult = twist.pullbackMultiplier;
        });
      } else if (twist.affectsLeaders) {
        const sorted = [...racers]
          .filter((r) => !r.droppedOff && !r.finished)
          .sort((a, b) => b.worldDist - a.worldDist);
        sorted.slice(0, Math.min(3, sorted.length)).forEach((r) => {
          r.effectKind = twist.kind;
          r.effectLabel = twist.label;
          r.effectTimer = twist.durationSec;
          r.effectMult = twist.speedMultiplier;
        });
      } else if (twist.kind === 'swap' && twist.secondaryName) {
        const a = racers.find((r) => r.name === twist.targetName && !r.droppedOff && !r.finished);
        const b = racers.find((r) => r.name === twist.secondaryName && !r.droppedOff && !r.finished);
        if (a && b) {
          const raceDist = Math.max(1, trackLenRef.current - RACE_2D_START_X);
          const tmpD = a.worldDist;
          a.worldDist = b.worldDist;
          b.worldDist = tmpD;
          a.progress = a.worldDist / raceDist;
          b.progress = b.worldDist / raceDist;
          a.effectKind = 'swap';
          a.effectLabel = 'Đổi chỗ!';
          a.effectTimer = twist.durationSec;
          a.pendingPullbackChance = twist.pullbackChance;
          a.pendingPullbackMult = twist.pullbackMultiplier;
          b.effectKind = 'swap';
          b.effectLabel = 'Đổi chỗ!';
          b.effectTimer = twist.durationSec;
        }
      } else {
        const target = racers.find((r) => r.name === twist.targetName && !r.droppedOff && !r.finished);
        if (target) {
          target.effectKind = twist.kind;
          target.effectLabel = twist.label;
          target.effectTimer = twist.durationSec;
          target.effectMult = twist.speedMultiplier;
          target.pendingPullbackChance = twist.pullbackChance;
          target.pendingPullbackMult = twist.pullbackMultiplier;
        }
      }

      activeBannerRef.current = {text: twist.banner, kind: twist.kind, ttl: 2.5};
      pushBanner(twist.banner);
      playSound(
        kind === 'stumble' || kind === 'sleepy' || kind === 'whirlpool' || kind === 'tornado' || kind === 'meteor'
          ? 'bonk'
          : kind === 'boost' || kind === 'rainbow_portal' || kind === 'ufo' || kind === 'cloud_carry'
            ? 'whoosh'
            : 'coin',
        mutedRef.current,
      );
    },
    [pushBanner],
  );

  const handleManualBoost = useCallback(() => {
    if (phaseRef.current !== 'running' || !isTrack) return;
    if (viewMode === '3d') {
      setBoostTrigger3D((n) => n + 1);
    } else {
      apply2DTwist('boost');
    }
  }, [isTrack, viewMode, apply2DTwist]);

  useEffect(() => {
    if (viewMode !== '2d') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTime = performance.now();

    const trigger2DDropOff = (fraction: number, keepMin: number) => {
      const racers = racersRef.current;
      const names = selectDropOffRacers(racers, keepMin, fraction);
      if (names.length === 0) return;
      names.forEach((name) => {
        const t = racers.find((r) => r.name === name);
        if (!t || t.droppedOff) return;
        t.droppedOff = true;
        t.leaving = true;
        t.leaveTimer = 1.5;
        t.effectKind = 'dropoff';
        t.effectLabel = 'Rời đàn!';
        t.effectTimer = 1.5;
      });
      const active = racers.filter((r) => !r.droppedOff).length;
      setActiveCountState(active);
      setDroppedCountState(racers.length - active);
      const banner = `Tách đàn! ${names.length} bạn (${names.slice(0, 2).join(', ')}${names.length > 2 ? '…' : ''}) rời đường đua!`;
      activeBannerRef.current = {text: banner, kind: 'dropoff', ttl: 2.8};
      pushBanner(banner);
      playSound('error', mutedRef.current);
    };

    const drawScene = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      const W = canvas.width;
      const H = canvas.height;
      const racers = racersRef.current;
      const trackLen = trackLenRef.current;
      const startWorldX = 86;

      if (activeBannerRef.current) {
        activeBannerRef.current.ttl -= dt;
        if (activeBannerRef.current.ttl <= 0) {
          activeBannerRef.current = null;
          setEventBanner(null);
        }
      }

      if (phaseRef.current === 'running') {
        elapsedRef.current += dt;
        const targetDur = clampDurationSeconds(durationRef.current, 5, RACE_MAX_DURATION_SEC);

        if (isTrack) {
          const raceDist = Math.max(1, trackLen - startWorldX);
          const activeRacers = racers.filter((r) => !r.droppedOff);
          const unfinishedRacers = activeRacers.filter((r) => !r.finished);
          const leaderDist = Math.max(...activeRacers.map((x) => x.worldDist), 0);
          const leaderProg = Math.min(1, leaderDist / raceDist);
          const medianProg = computePackMedianProgress(racers);
          const medianDist = medianProg * raceDist;
          const requiredCount = computeRequiredFinishers(activeRacers.length, pickCountRef.current);
          const keepMin = Math.max(requiredCount, pickCountRef.current + 1);

          // Timed off-screen drop-off checkpoints (only before anyone finishes)
          if (dropOffRef.current && finishedOrderRef.current.length === 0) {
            if (!dropStage1DoneRef.current && leaderProg >= 0.34) {
              dropStage1DoneRef.current = true;
              trigger2DDropOff(0.24, keepMin);
            } else if (
              !dropStage2DoneRef.current &&
              unfinishedRacers.length >= keepMin + 2 &&
              leaderProg >= 0.62
            ) {
              dropStage2DoneRef.current = true;
              trigger2DDropOff(0.25, keepMin);
            }
          }

          // Constant per-second rhythm of weird & exciting events
          if (
            unfinishedRacers.length >= 2 &&
            raceDist - leaderDist > RACE_2D_SPEED_PX_PER_SEC * 1.2 &&
            elapsedRef.current >= nextTwistAtRef.current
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
            apply2DTwist(kind);
            nextTwistAtRef.current = elapsedRef.current + RACE_EVENT_INTERVAL_SEC + Math.random() * 0.45;
          }

          const finalStretchThreshold = Math.max(0.65, Math.min(0.94, 1 - 3.5 / targetDur));
          if (leaderProg >= finalStretchThreshold && !finalStretchTriggeredRef.current) {
            finalStretchTriggeredRef.current = true;
            if (musicEnabledRef.current && !mutedRef.current) {
              raceMusic.setIntensity('final');
            }
            const sorted = [...unfinishedRacers].sort((a, b) => b.worldDist - a.worldDist);
            for (const c of sorted.slice(1, Math.min(4, sorted.length))) {
              c.effectKind = 'comeback';
              c.effectLabel = 'Nước rút!';
              c.effectTimer = 1.6;
              c.effectMult = 1.85;
              c.pendingPullbackChance = 0.25;
              c.pendingPullbackMult = 0.88;
            }
            const banner = 'Chặng cuối! Vạch đích đã hiện ra — nhạc tăng tốc!';
            activeBannerRef.current = {text: banner, kind: 'final', ttl: 2.3};
            pushBanner(banner);
            playSound('whoosh', mutedRef.current);
          }

          for (let idx = 0; idx < racers.length; idx++) {
            const r = racers[idx];
            if (r.droppedOff) {
              if (r.leaving) {
                r.leaveTimer -= dt;
                r.leaveOffsetX -= dt * 230;
                r.leaveOffsetY += r.leaveVy * dt * 150;
                if (r.leaveTimer <= 0) r.leaving = false;
              }
              continue;
            }

            if (r.finished) {
              r.wobblePhase += dt * 11;
              r.coastOffset = Math.min(54, r.coastOffset + dt * 50);
              continue;
            }

            r.wobblePhase += dt * (mode === 'duck' ? 13.5 : 9.5) * (r.effectMult > 1.2 ? 1.65 : 1);
            r.burstTimer -= dt;
            if (r.burstTimer <= 0) {
              r.burstTimer = 0.24 + Math.random() * 0.36;
              r.burstFactor =
                mode === 'turtle' && Math.random() < 0.14 ? 0.45 : 0.62 + Math.random() * 0.95;
            }

            if (r.effectTimer > 0) {
              r.effectTimer -= dt;
              if (r.effectTimer <= 0) {
                if (r.pendingPullbackChance > 0 && Math.random() < r.pendingPullbackChance) {
                  r.pullbackTimer = 1.65;
                  r.effectKind = 'pullback';
                  r.effectLabel = 'Về đàn';
                  r.effectMult = r.pendingPullbackMult;
                } else {
                  r.effectKind = null;
                  r.effectLabel = '';
                  r.effectMult = 1;
                }
                r.pendingPullbackChance = 0;
              }
            } else if (r.pullbackTimer > 0) {
              r.pullbackTimer -= dt;
              const leadOverMedian = r.worldDist - medianDist;
              if (leadOverMedian > 22) {
                r.worldDist -= Math.min(420 * dt, leadOverMedian * dt * 2.8);
              } else {
                // Rejoined the pack cleanly
                r.pullbackTimer = 0;
              }
              if (r.pullbackTimer <= 0) {
                r.effectKind = null;
                r.effectLabel = '';
                r.effectMult = 1;
              }
            }

            // Distinct boost pad collisions with constant physical radius (28px)
            for (const pad of boostPadsRef.current) {
              const padDist = pad.progress * raceDist;
              if (!pad.used && pad.lane === idx && Math.abs(r.worldDist - padDist) < 28) {
                pad.used = true;
                const meta = getBoostShapeMeta(pad.shape);
                r.effectKind = 'boost';
                r.effectLabel = meta.label;
                r.effectTimer = meta.durationSec;
                r.effectMult = meta.mult;
                r.pendingPullbackChance = 0.9;
                r.pendingPullbackMult = 0.48;
                const worldX = startWorldX + r.worldDist;
                spawnBurst(worldX - cameraXRef.current, 88 + idx * 32, meta.color, 20);
                const msg = `${r.name} nhặt ${meta.label} bứt tốc thoáng qua!`;
                activeBannerRef.current = {text: msg, kind: 'boost', ttl: 1.9};
                pushBanner(msg);
                playSound('whoosh', mutedRef.current);
              }
            }

            // Constant-speed physics with strong pack cohesion so temporary visuals return to the pack!
            const packFactor = computePackCohesionFactor(
              r.worldDist - medianDist,
              leaderProg,
              145,
              115,
            );
            const pxSpeed = RACE_2D_SPEED_PX_PER_SEC * r.burstFactor * packFactor * r.effectMult;
            r.worldDist = Math.max(0, Math.min(raceDist, r.worldDist + pxSpeed * dt));
            r.progress = r.worldDist / raceDist;

            if (r.worldDist >= raceDist && !r.finished) {
              r.finished = true;
              r.finishRank = finishedOrderRef.current.length + 1;
              finishedOrderRef.current.push(r.name);
              setFinishProgressNames([...finishedOrderRef.current]);
              setRequiredFinishState(requiredCount);
              const msg =
                finishedOrderRef.current.length < requiredCount
                  ? `#${r.finishRank} ${r.name} đã về đích! Đợi thêm ${requiredCount - finishedOrderRef.current.length} bạn...`
                  : `#${r.finishRank} ${r.name} cán đích — Đủ bảng xếp hạng!`;
              activeBannerRef.current = {text: msg, kind: 'final', ttl: 2.2};
              pushBanner(msg);
              playSound('coin', mutedRef.current, 1.15);
            }
          }

          const focusDist =
            unfinishedRacers.length > 0 && finishedOrderRef.current.length > 0
              ? Math.max(...unfinishedRacers.map((x) => x.worldDist), raceDist - 420)
              : Math.max(...activeRacers.map((x) => x.worldDist), 0);
          const leaderWorldX = startWorldX + focusDist;
          const targetCamX = computeRaceCameraX(leaderWorldX, trackLen, W);
          cameraXRef.current += (targetCamX - cameraXRef.current) * Math.min(1, dt * 6);

          const updatedRequired = computeRequiredFinishers(
            racers.filter((r) => !r.droppedOff).length,
            pickCountRef.current,
          );
          const allActiveFinished = racers.filter((r) => !r.droppedOff && !r.finished).length === 0;
          if (finishedOrderRef.current.length >= updatedRequired || allActiveFinished) {
            const remainingRanked = [...racers]
              .filter((r) => !r.droppedOff && !r.finished)
              .sort((a, b) => b.worldDist - a.worldDist)
              .map((x) => x.name);
            const rankedActive = [...finishedOrderRef.current, ...remainingRanked];
            const droppedNames = racers.filter((r) => r.droppedOff).map((r) => r.name);
            finishRace(rankedActive[0], rankedActive, droppedNames);
          }
        } else {
          // Balloon pop & Spaceship shootdown (unchanged aiming reticle choreography)
          for (const r of racers) {
            if (r.eliminated) continue;
            r.wobblePhase += dt * 4.5;
            r.x += r.vx * dt;
            r.y += r.vy * dt;
            const padX = 52;
            const padY = 62;
            if (r.x < padX) { r.x = padX; r.vx = Math.abs(r.vx); }
            else if (r.x > W - padX) { r.x = W - padX; r.vx = -Math.abs(r.vx); }
            if (r.y < padY) { r.y = padY; r.vy = Math.abs(r.vy); }
            else if (r.y > H - padY) { r.y = H - padY; r.vy = -Math.abs(r.vy); }
            if (r.effectTimer > 0) {
              r.effectTimer -= dt;
              if (r.effectTimer <= 0) r.shielded = false;
            }
          }

          if (laserFlashRef.current) {
            laserFlashRef.current.ttl -= dt;
            if (laserFlashRef.current.ttl <= 0) laserFlashRef.current = null;
          }

          const alive = racers.filter((r) => !r.eliminated);
          const remainingTime = Math.max(0.9, targetDur - elapsedRef.current);
          const interval = Math.max(0.75, remainingTime / Math.max(1, alive.length - 1));

          if (alive.length > 1 && !aimingRef.current && elapsedRef.current >= nextPopAtRef.current) {
            const victim = alive[Math.floor(Math.random() * alive.length)];
            const targetIdx = racers.indexOf(victim);
            const shooterCandidates = alive.filter((a) => a !== victim);
            const shooter =
              shooterCandidates[Math.floor(Math.random() * shooterCandidates.length)] ?? victim;
            const shooterIdx = racers.indexOf(shooter);
            const fakeOuts = shooterCandidates
              .filter((r) => r !== shooter && r !== victim)
              .sort(() => Math.random() - 0.5)
              .slice(0, Math.min(3, Math.max(1, alive.length - 2)))
              .map((r) => racers.indexOf(r));
            const candidateOrder = [...fakeOuts, targetIdx];
            const firstCandidate = racers[candidateOrder[0]] ?? victim;
            const aimDur = Math.max(0.55, Math.min(1.45, interval * 0.72));
            aimingRef.current = {
              active: true,
              shooterIdx,
              targetIdx,
              candidateOrder,
              elapsed: 0,
              duration: aimDur,
              currentX: firstCandidate.x,
              currentY: firstCandidate.y,
              displayIdx: candidateOrder[0],
              locked: false,
            };
          }

          const aim = aimingRef.current;
          if (aim && aim.active) {
            aim.elapsed += dt;
            const progress = Math.min(1, aim.elapsed / aim.duration);
            const steps = aim.candidateOrder.length;
            const sweepPhase = Math.min(0.72, 0.45 + steps * 0.06);
            let candIdx = aim.targetIdx;
            if (progress < sweepPhase && steps > 1) {
              const slot = Math.min(steps - 2, Math.floor((progress / sweepPhase) * (steps - 1)));
              candIdx = aim.candidateOrder[slot];
              aim.locked = false;
            } else {
              candIdx = aim.targetIdx;
              if (!aim.locked) {
                aim.locked = true;
                playSound('tick', mutedRef.current, 1.35);
              }
            }
            aim.displayIdx = candIdx;
            const candRacer = racers[candIdx];
            if (candRacer) {
              const lerpRate = Math.min(1, dt * (aim.locked ? 18 : 11));
              aim.currentX += (candRacer.x - aim.currentX) * lerpRate;
              aim.currentY += (candRacer.y - aim.currentY) * lerpRate;
            }
            if (progress >= 1) {
              const victim = racers[aim.targetIdx];
              const shooter = racers[aim.shooterIdx] ?? victim;
              aimingRef.current = null;
              if (victim && !victim.eliminated) {
                if (
                  alive.length >= 3 &&
                  alive.length <= Math.ceil(racers.length * 0.55) &&
                  !shieldUsedRef.current &&
                  Math.random() < 0.65
                ) {
                  shieldUsedRef.current = true;
                  victim.shielded = true;
                  victim.effectTimer = 2.6;
                  if (mode === 'spaceship') {
                    laserFlashRef.current = {
                      fromX: shooter.x, fromY: shooter.y, toX: victim.x, toY: victim.y, ttl: 0.34, blocked: true,
                    };
                  }
                  const banner = `Lật ngược thế cờ! ${victim.name} chặn đứng phát bắn!`;
                  activeBannerRef.current = {text: banner, kind: 'shield', ttl: 2.5};
                  pushBanner(banner);
                  spawnBurst(victim.x, victim.y, '#38bdf8', 24);
                  playSound('coin', mutedRef.current);
                  nextPopAtRef.current = elapsedRef.current + Math.max(0.35, interval * 0.28);
                } else {
                  victim.eliminated = true;
                  victim.elimOrder = racers.length - alive.length + 1;
                  victim.poppedAt = elapsedRef.current;
                  if (mode === 'spaceship') {
                    laserFlashRef.current = {
                      fromX: shooter.x, fromY: shooter.y, toX: victim.x, toY: victim.y, ttl: 0.32,
                    };
                    playSound('impact', mutedRef.current);
                  } else {
                    playSound('pop', mutedRef.current);
                  }
                  spawnBurst(victim.x, victim.y, victim.color, 22);
                  const remaining = racers.filter((r) => !r.eliminated);
                  setActiveCountState(remaining.length);
                  setDroppedCountState(racers.length - remaining.length);
                  if (remaining.length === 1) {
                    const champ = remaining[0];
                    const ranked = [
                      champ.name,
                      ...racers
                        .filter((r) => r.eliminated)
                        .sort((a, b) => b.elimOrder - a.elimOrder)
                        .map((r) => r.name),
                    ];
                    finishRace(champ.name, ranked, []);
                  } else {
                    const nextRemTime = Math.max(0.8, targetDur - elapsedRef.current);
                    const nextInt = Math.max(0.6, nextRemTime / Math.max(1, remaining.length - 1));
                    nextPopAtRef.current = elapsedRef.current + Math.max(0.25, nextInt * 0.32);
                  }
                }
              }
            }
          }
        }
      } else if (phaseRef.current === 'idle') {
        for (const r of racers) r.wobblePhase += dt * 3;
      }

      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        if (p.life >= p.maxLife) particlesRef.current.splice(i, 1);
      }

      ctx.clearRect(0, 0, W, H);
      if (mode === 'duck') {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, '#bfe7f6');
        grad.addColorStop(1, '#7bc4e2');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#8cc084';
        ctx.fillRect(0, 0, W, 38);
        ctx.fillStyle = '#73a96b';
        ctx.fillRect(0, H - 20, W, 20);
      } else if (mode === 'turtle') {
        ctx.fillStyle = '#7bc4e2';
        ctx.fillRect(0, 0, W, 42);
        ctx.fillStyle = '#e7f4f9';
        ctx.fillRect(0, 36, W, 8);
        ctx.fillStyle = '#f3dfba';
        ctx.fillRect(0, 44, W, H - 44);
      } else if (mode === 'balloon') {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, '#f4ecfb');
        grad.addColorStop(1, '#e6f2fa');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.fillStyle = '#171923';
        ctx.fillRect(0, 0, W, H);
        for (let s = 0; s < 48; s++) {
          const sx = (s * 97 + 19) % W;
          const sy = (s * 61 + 37) % H;
          const tw = 0.4 + 0.6 * Math.abs(Math.sin(now * 0.002 + s));
          ctx.fillStyle = `rgba(255,255,255,${tw.toFixed(2)})`;
          ctx.fillRect(sx, sy, (s % 2) + 1.5, (s % 2) + 1.5);
        }
      }

      if (isTrack) {
        const camX = cameraXRef.current;
        const laneTop = 50;
        const laneBottom = H - 26;
        const count = Math.max(1, racers.length);
        const laneH = (laneBottom - laneTop) / count;
        const finishScreenX = trackLen - camX;

        const propStep = 190;
        const firstProp = Math.floor(camX / propStep) * propStep;
        for (let wx = firstProp; wx < camX + W + propStep; wx += propStep) {
          const sx = wx - camX;
          if (mode === 'duck') {
            ctx.fillStyle = '#5c9354';
            ctx.beginPath();
            ctx.arc(sx, 20, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(sx - 18, laneTop + 34);
            ctx.lineTo(sx + 18, laneTop + 34);
            ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(176,133,76,0.28)';
            ctx.beginPath();
            ctx.arc(sx + 20, H - 10, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(sx + 80, laneTop + 14, 7, 4, 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Milestones
        const milestones = [
          {frac: 0.25, label: '25%'},
          {frac: 0.5, label: '50% — GIỮA CHẶNG'},
          {frac: 0.75, label: '75% — SẮP VỀ ĐÍCH'},
        ];
        ctx.font = '700 10px "JetBrains Mono", monospace';
        for (const m of milestones) {
          const mWorldX = startWorldX + m.frac * (trackLen - startWorldX);
          const msx = mWorldX - camX;
          if (msx < -60 || msx > W + 60) continue;
          ctx.strokeStyle = mode === 'duck' ? 'rgba(255,255,255,0.55)' : 'rgba(120,84,38,0.35)';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(msx, laneTop);
          ctx.lineTo(msx, laneBottom);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#1a1917';
          const tw = ctx.measureText(m.label).width;
          ctx.beginPath();
          ctx.roundRect(msx - tw / 2 - 6, laneTop - 22, tw + 12, 16, 4);
          ctx.fill();
          ctx.fillStyle = '#faf8f3';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(m.label, msx, laneTop - 14);
          ctx.textAlign = 'left';
        }

        // 4 distinct boost pad shapes painted on lanes
        for (const pad of boostPadsRef.current) {
          if (pad.used) continue;
          const pWorldX = startWorldX + pad.progress * (trackLen - startWorldX);
          const psx = pWorldX - camX;
          if (psx < -40 || psx > W + 40) continue;
          const pcy = laneTop + laneH * pad.lane + laneH / 2;
          const pulse = 0.85 + Math.sin(now * 0.011 + pad.lane) * 0.15;
          const meta = getBoostShapeMeta(pad.shape);

          ctx.save();
          ctx.translate(psx, pcy);
          ctx.scale(pulse, pulse);

          if (pad.shape === 'rocket') {
            // Rocket flame dart shape pointing right
            ctx.fillStyle = '#ea580c';
            ctx.strokeStyle = '#7c2d12';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(19, 0);
            ctx.lineTo(-10, -10);
            ctx.lineTo(-4, 0);
            ctx.lineTo(-10, 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(-6, 0);
            ctx.lineTo(-18, -5);
            ctx.lineTo(-15, 0);
            ctx.lineTo(-18, 5);
            ctx.closePath();
            ctx.fill();
          } else if (pad.shape === 'star') {
            // 5-point spinning golden star boost
            ctx.rotate(now * 0.004 + pad.lane);
            ctx.fillStyle = '#fbbf24';
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            for (let k = 0; k < 10; k++) {
              const ang = (k * Math.PI) / 5 - Math.PI / 2;
              const rad = k % 2 === 0 ? 15 : 7;
              if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
              else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else if (pad.shape === 'wave') {
            // Twin cyan hydro-wave rings/chevrons
            ctx.fillStyle = 'rgba(6, 182, 212, 0.25)';
            ctx.strokeStyle = '#0284c7';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(0, 0, 18, 11, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 2.5;
            for (const dx of [-5, 4]) {
              ctx.beginPath();
              ctx.moveTo(dx - 4, -6);
              ctx.lineTo(dx + 3, 0);
              ctx.lineTo(dx - 4, 6);
              ctx.stroke();
            }
          } else {
            // Classic yellow lightning bolt badge
            ctx.fillStyle = 'rgba(250, 204, 21, 0.3)';
            ctx.strokeStyle = meta.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#854d0e';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(3, -12);
            ctx.lineTo(-7, 2);
            ctx.lineTo(0, 2);
            ctx.lineTo(-3, 12);
            ctx.lineTo(7, -2);
            ctx.lineTo(0, -2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        const startScreenX = startWorldX - camX;
        if (startScreenX > -20 && startScreenX < W) {
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fillRect(startScreenX - 2, laneTop, 4, laneBottom - laneTop);
        }

        if (finishScreenX <= W + 24 && finishScreenX >= -30) {
          for (let row = 0; row < 20; row++) {
            const fy = laneTop + row * ((laneBottom - laneTop) / 20);
            const fh = (laneBottom - laneTop) / 20;
            ctx.fillStyle = row % 2 === 0 ? '#1a1917' : '#ffffff';
            ctx.fillRect(finishScreenX, fy, 11, fh);
            ctx.fillStyle = row % 2 === 0 ? '#ffffff' : '#1a1917';
            ctx.fillRect(finishScreenX + 11, fy, 11, fh);
          }
          ctx.fillStyle = '#e04626';
          ctx.beginPath();
          ctx.roundRect(finishScreenX - 18, laneTop - 24, 58, 18, 5);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 10px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('ĐÍCH', finishScreenX + 11, laneTop - 15);
          ctx.textAlign = 'left';
        }

        racers.forEach((r, idx) => {
          const cy = laneTop + laneH * idx + laneH / 2;
          if (idx > 0) {
            ctx.strokeStyle = mode === 'duck' ? 'rgba(255,255,255,0.42)' : 'rgba(130,96,50,0.22)';
            ctx.setLineDash([8, 8]);
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, laneTop + laneH * idx);
            ctx.lineTo(Math.min(W, finishScreenX - 4), laneTop + laneH * idx);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          if (r.droppedOff && !r.leaving) return;

          const worldX = startWorldX + r.worldDist + (r.finished ? r.coastOffset : 0);
          const rx = worldX - camX + r.leaveOffsetX;
          const isUfo = r.effectTimer > 0 && r.effectKind === 'ufo';
          const isCloud = r.effectTimer > 0 && r.effectKind === 'cloud_carry';
          const isTornado = r.effectTimer > 0 && r.effectKind === 'tornado';
          const isRainbow = r.effectTimer > 0 && r.effectKind === 'rainbow_portal';
          const isMeteor = r.effectTimer > 0 && r.effectKind === 'meteor';
          const liftY = isUfo ? -18 : isCloud ? -20 : isRainbow ? -10 : isMeteor ? -Math.abs(Math.sin(now * 0.02)) * 12 : 0;
          const ry = cy + r.leaveOffsetY + liftY;
          const clampedX = r.leaving ? rx : Math.max(26, rx);
          const bob = Math.sin(r.wobblePhase) * (r.finished ? 4.5 : 2.5);
          const scale = Math.min(1, Math.max(0.3, laneH / 40));

          ctx.save();
          if (r.leaving) {
            ctx.globalAlpha = Math.max(0, r.leaveTimer / 1.5);
          }

          // Weird spectacle effects in 2D: UFO tractor beam, fluffy cloud scoop, tornado funnel, rainbow trail
          if (isUfo) {
            ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
            ctx.beginPath();
            ctx.moveTo(clampedX - 8, ry - 44);
            ctx.lineTo(clampedX + 8, ry - 44);
            ctx.lineTo(clampedX + 26, ry + 20);
            ctx.lineTo(clampedX - 26, ry + 20);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.ellipse(clampedX, ry - 44, 22, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(clampedX, ry - 47, 9, Math.PI, 0);
            ctx.fill();
          } else if (isCloud) {
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.5;
            for (const [cx, cr] of [[-12, 10], [0, 12], [12, 10]]) {
              ctx.beginPath();
              ctx.arc(clampedX + cx, ry + 13, cr, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
          } else if (isTornado) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
            ctx.lineWidth = 2.5;
            for (let k = 0; k < 3; k++) {
              ctx.beginPath();
              ctx.ellipse(clampedX, ry - 6 + k * 9, 10 + (2 - k) * 6, 4, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else if (isRainbow) {
            const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6'];
            colors.forEach((col, ci) => {
              ctx.strokeStyle = col;
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(clampedX - 18, ry - 8 + ci * 4);
              ctx.lineTo(clampedX - 66, ry - 8 + ci * 4);
              ctx.stroke();
            });
          } else if (
            r.effectTimer > 0 &&
            (r.effectKind === 'boost' || r.effectKind === 'comeback' || r.effectKind === 'surge')
          ) {
            ctx.strokeStyle = r.effectKind === 'boost' ? '#f59e0b' : '#e04626';
            ctx.lineWidth = 2.8;
            for (let sl = 0; sl < 3; sl++) {
              ctx.beginPath();
              ctx.moveTo(clampedX - 24 - sl * 8, ry - 8 + sl * 8);
              ctx.lineTo(clampedX - 48 - sl * 10, ry - 8 + sl * 8);
              ctx.stroke();
            }
          }

          ctx.save();
          ctx.translate(clampedX, ry + bob);
          if (isTornado) ctx.rotate(Math.sin(now * 0.03) * 0.45);
          ctx.scale(scale, scale);

          if (mode === 'duck') {
            ctx.strokeStyle = 'rgba(255,255,255,0.7)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-24, 12);
            ctx.quadraticCurveTo(-34, 8, -42, 14);
            ctx.stroke();
            ctx.fillStyle = r.color;
            ctx.strokeStyle = '#1a1917';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(0, 4, 20, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = r.accent;
            ctx.beginPath();
            ctx.ellipse(-4, 4, 9, 5, -0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = r.color;
            ctx.beginPath();
            ctx.arc(13, -9, 9.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#e04626';
            ctx.beginPath();
            ctx.moveTo(21, -10);
            ctx.lineTo(31, -7);
            ctx.lineTo(21, -4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#1a1917';
            ctx.beginPath();
            ctx.arc(16, -11, 2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const flap = Math.sin(r.wobblePhase * 1.4) * 4;
            ctx.fillStyle = '#6ec49c';
            ctx.strokeStyle = '#1a1917';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(-11, 10 + flap * 0.4, 6, 4.5, 0.3, 0, Math.PI * 2);
            ctx.ellipse(11, 10 - flap * 0.4, 6, 4.5, -0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(21, 0, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#1a1917';
            ctx.beginPath();
            ctx.arc(24, -2, 1.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = r.color;
            ctx.beginPath();
            ctx.arc(0, 4, 18, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = r.accent;
            ctx.beginPath();
            ctx.arc(0, -4, 6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Name pill + status badge scaled cleanly for simultaneous large packs
          const pillFont = Math.max(8, Math.min(11.5, laneH * 0.42));
          const pillH = Math.max(13, Math.min(20, laneH * 0.72));
          ctx.font = `700 ${pillFont.toFixed(1)}px "Be Vietnam Pro", sans-serif`;
          const shortName = r.name.length > 13 ? `${r.name.slice(0, 12)}…` : r.name;
          const tw = ctx.measureText(shortName).width;
          const padX = Math.max(4, Math.min(6, pillH * 0.3));
          const pillX = Math.max(8, clampedX - 30 * scale - tw - padX * 2);
          ctx.fillStyle =
            r.effectKind === 'boost'
              ? '#fef3c7'
              : r.effectKind === 'comeback'
                ? '#fdece8'
                : r.effectKind === 'pullback'
                  ? '#e2e8f0'
                  : 'rgba(255,255,255,0.94)';
          ctx.strokeStyle =
            r.effectKind === 'boost'
              ? '#d97706'
              : r.effectKind === 'comeback'
                ? '#e04626'
                : '#1a1917';
          ctx.lineWidth = r.effectTimer > 0 || r.pullbackTimer > 0 ? 2 : 1.4;
          ctx.beginPath();
          ctx.roundRect(pillX, ry - pillH / 2, tw + padX * 2, pillH, Math.min(6, pillH * 0.35));
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#1a1917';
          ctx.textBaseline = 'middle';
          ctx.fillText(shortName, pillX + padX, ry + 0.5);

          if (r.finished) {
            const label = `Đích #${r.finishRank}`;
            ctx.font = '800 10px "Be Vietnam Pro", sans-serif';
            const etw = ctx.measureText(label).width;
            ctx.fillStyle = '#0f766e';
            ctx.beginPath();
            ctx.roundRect(clampedX + 24 * scale, ry - 9, etw + 10, 18, 5);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillText(label, clampedX + 24 * scale + 5, ry);
          } else if ((r.effectTimer > 0 || r.pullbackTimer > 0) && r.effectLabel) {
            ctx.font = '700 10px "Be Vietnam Pro", sans-serif';
            const etw = ctx.measureText(r.effectLabel).width;
            ctx.fillStyle =
              r.effectKind === 'boost'
                ? '#d97706'
                : r.effectKind === 'ufo'
                  ? '#16a34a'
                  : r.effectKind === 'cloud_carry'
                    ? '#0284c7'
                    : r.effectKind === 'rainbow_portal'
                      ? '#9333ea'
                      : r.effectKind === 'pullback' || r.effectKind === 'stumble' || r.effectKind === 'sleepy'
                        ? '#475569'
                        : '#e04626';
            ctx.beginPath();
            ctx.roundRect(clampedX + 26 * scale, ry - 9, etw + 10, 18, 5);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.fillText(r.effectLabel, clampedX + 26 * scale + 5, ry);
          }

          ctx.restore();
        });

        // Mini progress bar
        const barX = 18;
        const barY = 10;
        const barW = W - 36;
        const barH = 14;
        ctx.fillStyle = 'rgba(26,25,23,0.72)';
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, barH, 7);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(barX + barW - 4, barY + 2, 2, barH - 4);
        for (const r of racers) {
          if (r.droppedOff) continue;
          const dx = barX + 6 + r.progress * (barW - 14);
          ctx.fillStyle = r.color;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(dx, barY + barH / 2, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else {
        // Balloon pop or Spaceship shootdown drawing
        if (laserFlashRef.current) {
          const lf = laserFlashRef.current;
          ctx.save();
          ctx.strokeStyle = lf.blocked ? '#38bdf8' : '#ffdf6b';
          ctx.lineWidth = 6;
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.moveTo(lf.fromX, lf.fromY);
          ctx.lineTo(lf.toX, lf.toY);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = lf.blocked ? '#e0f2fe' : '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(lf.fromX, lf.fromY);
          ctx.lineTo(lf.toX, lf.toY);
          ctx.stroke();
          ctx.restore();
        }

        const activeAim = aimingRef.current;
        if (activeAim && activeAim.active && mode === 'spaceship') {
          const shooter = racers[activeAim.shooterIdx];
          if (shooter && !shooter.eliminated) {
            ctx.save();
            ctx.strokeStyle = activeAim.locked ? 'rgba(239,68,68,0.85)' : 'rgba(245,184,46,0.68)';
            ctx.lineWidth = activeAim.locked ? 2.4 : 1.8;
            ctx.setLineDash([7, 6]);
            ctx.beginPath();
            ctx.moveTo(shooter.x, shooter.y);
            ctx.lineTo(activeAim.currentX, activeAim.currentY);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        }

        for (const r of racers) {
          if (r.eliminated) continue;
          const bob = Math.sin(r.wobblePhase) * 4;
          ctx.save();
          ctx.translate(r.x, r.y + bob);
          if (r.shielded) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(0, 0, 36, 0, Math.PI * 2);
            ctx.stroke();
          }
          if (mode === 'balloon') {
            ctx.strokeStyle = '#1a1917';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(0, 26);
            ctx.quadraticCurveTo(-5, 40, 4, 52);
            ctx.stroke();
            ctx.fillStyle = r.color;
            ctx.strokeStyle = '#1a1917';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(0, 0, 25, 30, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.beginPath();
            ctx.ellipse(-8, -11, 5, 9, -0.35, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const angle = Math.atan2(r.vy, r.vx) + Math.PI / 2;
            ctx.rotate(angle);
            ctx.fillStyle = '#f5b82e';
            ctx.beginPath();
            ctx.moveTo(-6, 18);
            ctx.lineTo(0, 30 + Math.random() * 6);
            ctx.lineTo(6, 18);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = r.color;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, -22);
            ctx.lineTo(15, 16);
            ctx.lineTo(0, 10);
            ctx.lineTo(-15, 16);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, -2, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.rotate(-angle);
          }
          ctx.restore();

          ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
          const lbl = r.name.length > 13 ? `${r.name.slice(0, 12)}…` : r.name;
          const tw = ctx.measureText(lbl).width;
          ctx.fillStyle = mode === 'spaceship' ? 'rgba(255,255,255,0.94)' : 'rgba(26,25,23,0.88)';
          ctx.beginPath();
          ctx.roundRect(r.x - tw / 2 - 7, r.y + bob + 26, tw + 14, 20, 6);
          ctx.fill();
          ctx.fillStyle = mode === 'spaceship' ? '#1a1917' : '#ffffff';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(lbl, r.x, r.y + bob + 36);
          ctx.textAlign = 'left';
        }

        if (activeAim && activeAim.active) {
          const ax = activeAim.currentX;
          const ay = activeAim.currentY;
          const pulse = Math.sin(now * 0.02) * 3;
          const baseRadius = activeAim.locked ? 31 + pulse * 0.6 : 44 + pulse;
          const reticleColor = activeAim.locked ? '#ef4444' : mode === 'spaceship' ? '#f5b82e' : '#e04626';
          ctx.save();
          ctx.translate(ax, ay);
          if (mode === 'spaceship') {
            ctx.rotate(activeAim.locked ? Math.PI / 4 : now * 0.004);
            ctx.strokeStyle = reticleColor;
            ctx.lineWidth = activeAim.locked ? 3.2 : 2.6;
            const br = baseRadius;
            const corner = 11;
            for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
              ctx.beginPath();
              ctx.moveTo(sx * br, sy * (br - corner));
              ctx.lineTo(sx * br, sy * br);
              ctx.lineTo(sx * (br - corner), sy * br);
              ctx.stroke();
            }
          } else {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = reticleColor;
            ctx.lineWidth = activeAim.locked ? 3.2 : 2.6;
            ctx.beginPath();
            ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      for (const p of particlesRef.current) {
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafRef.current = requestAnimationFrame(drawScene);
    };

    rafRef.current = requestAnimationFrame(drawScene);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [mode, viewMode, isTrack, finishRace, spawnBurst, apply2DTwist, pushBanner]);

  const titleByMode: Record<ClassroomRaceMode, {action: string; unit: string}> = {
    duck: {action: 'Bắt đầu đua vịt', unit: 'vịt'},
    turtle: {action: 'Bắt đầu đua rùa', unit: 'rùa'},
    balloon: {action: 'Thả & nổ bóng chọn tên', unit: 'bóng'},
    spaceship: {action: 'Phóng tàu vũ trụ', unit: 'phi thuyền'},
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
      <div className="lg:col-span-8 flex flex-col gap-3">
        {/* Controls strip */}
        <div className="flex flex-col gap-2.5 rounded-xl border border-hairline bg-surface px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={startRace}
                disabled={phase === 'running' || students.length < 2}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{phase === 'running' ? 'Đang diễn ra...' : titleByMode[mode].action}</span>
              </button>

              {isTrack && phase === 'running' && (
                <button
                  type="button"
                  onClick={handleManualBoost}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer shadow-xs transition-colors"
                >
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  <span>Thả Boost</span>
                </button>
              )}

              <button
                type="button"
                onClick={resetRace}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-hairline bg-surface-muted hover:bg-hairline text-xs font-medium text-ink cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại</span>
              </button>

              <button
                type="button"
                onClick={() => setMusicEnabled((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  musicEnabled && !muted
                    ? 'border-accent bg-teal-50 text-accent'
                    : 'border-hairline bg-surface-muted text-ink-muted hover:text-ink'
                }`}
                title="Bật/tắt nhạc nền cuộc đua"
              >
                {musicEnabled && !muted ? <Music2 className="w-3.5 h-3.5" /> : <Music className="w-3.5 h-3.5" />}
                <span>Nhạc nền</span>
              </button>

              <div className="inline-flex rounded-lg border border-hairline bg-surface-muted p-0.5 text-xs">
                {(['3d', '2d'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={phase === 'running'}
                    onClick={() => {
                      resetRace();
                      setViewMode(m);
                    }}
                    className={`px-2.5 py-1 rounded-md font-semibold uppercase cursor-pointer disabled:opacity-50 ${
                      viewMode === m ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
              <div className="flex items-center gap-1.5">
                <label htmlFor="race-pick-count" className="text-ink-muted whitespace-nowrap">
                  Số lượng chọn:
                </label>
                {[1, 2, 3, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={phase === 'running'}
                    onClick={() => setPickCount(n)}
                    className={`px-2 py-0.5 rounded font-medium cursor-pointer ${
                      pickCount === n ? 'bg-ink text-white' : 'bg-surface-muted text-ink-muted hover:text-ink'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <input
                  id="race-pick-count"
                  type="number"
                  min={1}
                  max={Math.max(1, students.length - 1)}
                  value={pickCount}
                  disabled={phase === 'running'}
                  aria-label="Tùy chỉnh số lượng chọn"
                  onChange={(e) =>
                    setPickCount(
                      Math.max(1, Math.min(Math.max(1, students.length - 1), Number(e.target.value) || 1)),
                    )
                  }
                  className="w-12 rounded-md border border-hairline bg-paper px-1.5 py-0.5 font-mono text-center font-semibold text-ink"
                />
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="race-duration-input" className="text-ink-muted whitespace-nowrap">
                  Thời gian (giây):
                </label>
                <input
                  id="race-duration-input"
                  type="number"
                  min={5}
                  max={RACE_MAX_DURATION_SEC}
                  value={durationSec}
                  disabled={phase === 'running'}
                  onChange={(e) =>
                    setDurationSec(
                      clampDurationSeconds(Number(e.target.value) || 10, 5, RACE_MAX_DURATION_SEC),
                    )
                  }
                  className="w-20 rounded-md border border-hairline bg-paper px-2 py-1 font-mono text-center font-semibold text-ink"
                />
                {durationSec >= 60 && (
                  <span className="text-[11px] text-ink-muted tabular-nums whitespace-nowrap">
                    ({Math.floor(durationSec / 60)}p
                    {durationSec % 60 > 0 ? ` ${Math.round(durationSec % 60)}s` : ''})
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <input
              type="range"
              min={5}
              max={RACE_MAX_DURATION_SEC}
              value={durationSec}
              disabled={phase === 'running'}
              aria-label="Điều chỉnh thời gian đua"
              onChange={(e) => setDurationSec(Number(e.target.value))}
              className="flex-1 min-w-[120px] accent-accent cursor-pointer"
            />
            <div className="flex items-center gap-1">
              {QUICK_DURATIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  disabled={phase === 'running'}
                  onClick={() => setDurationSec(sec)}
                  className={`px-2 py-0.5 rounded font-medium cursor-pointer whitespace-nowrap ${
                    durationSec === sec
                      ? 'bg-ink text-white'
                      : 'bg-surface-muted text-ink-muted hover:text-ink'
                  }`}
                >
                  {sec >= 60 ? `${sec / 60}p` : `${sec}s`}
                </button>
              ))}
            </div>
            {isTrack && (
              <div className="flex flex-wrap items-center gap-3 pl-2 border-l border-hairline">
                <label className="inline-flex items-center gap-1.5 text-ink-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dropOffEnabled}
                    disabled={phase === 'running'}
                    onChange={(e) => setDropOffEnabled(e.target.checked)}
                    className="accent-accent"
                  />
                  <span>Tách đàn giữa chặng</span>
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Canvas arena */}
        <div className="relative rounded-2xl overflow-hidden border border-hairline bg-surface shadow-xs">
          {viewMode === '3d' ? (
            <Classroom3DRaceStage
              mode={mode}
              students={currentRoster}
              durationSec={durationSec}
              pickCount={pickCount}
              dropOffEnabled={dropOffEnabled}
              runTrigger={runTrigger3D}
              resetTrigger={resetTrigger3D}
              boostTrigger={boostTrigger3D}
              muted={muted}
              onEventBanner={pushBanner}
              onActiveCountChange={handleActiveCountChange}
              onFinishProgress={handleFinishProgress}
              onFinalStretch={handleFinalStretch}
              onFinish={finishRace}
            />
          ) : (
            <canvas
              ref={canvasRef}
              width={760}
              height={440}
              data-testid={`classroom-race-canvas-${mode}`}
              data-phase={phase}
              className="w-full h-auto block"
            />
          )}

          {eventBanner && phase === 'running' && (
            <div
              data-testid="race-twist-banner"
              className="pointer-events-none absolute top-9 left-1/2 -translate-x-1/2 max-w-[92%] px-4 py-1.5 rounded-lg bg-ink/88 text-white text-xs sm:text-sm font-semibold shadow-lg text-center animate-pop-in"
            >
              {eventBanner}
            </div>
          )}

          {isTrack && phase === 'running' && finishProgressNames.length > 0 && (
            <div
              data-testid="race-finish-progress"
              className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[94%] flex flex-wrap items-center justify-center gap-1.5 rounded-xl bg-paper/95 border border-accent/50 px-3 py-1.5 text-xs shadow-lg"
            >
              <span className="font-bold text-accent">
                Đã về đích {finishProgressNames.length}/{requiredFinishState}:
              </span>
              {finishProgressNames.map((n, i) => (
                <span key={`${n}-${i}`} className="px-1.5 py-0.5 rounded bg-surface-muted font-semibold text-ink">
                  #{i + 1} {n}
                </span>
              ))}
            </div>
          )}

          {phase === 'finished' && winner && (() => {
            const effectiveCount = Math.min(Math.max(1, pickCount), standings.length || 1);
            const pickedWinners = standings.length > 0 ? standings.slice(0, effectiveCount) : [winner];

            return (
              <div className="absolute inset-0 bg-ink/55 flex items-center justify-center p-4">
                <div className="bg-paper border border-hairline rounded-2xl p-6 max-w-md w-full text-center shadow-xl animate-pop-in">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-100 text-accent mb-3">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <p className="text-xs uppercase tracking-wider font-semibold text-ink-muted mb-1">
                    {effectiveCount === 1
                      ? 'Quán quân được chọn'
                      : `Top ${effectiveCount} được chọn`}
                  </p>
                  {effectiveCount === 1 ? (
                    <h3 className="font-display text-3xl font-bold text-ink mb-3">{winner}</h3>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center gap-2 my-3">
                      {pickedWinners.map((name, idx) => (
                        <span
                          key={`${name}-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-1.5 text-sm font-bold text-ink"
                        >
                          <span className="font-mono text-xs text-accent">#{idx + 1}</span>
                          <span>{name}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  {droppedSummary.length > 0 && (
                    <p className="text-[11px] text-ink-muted mb-2">
                      Đã tách đàn rời cuộc đua ({droppedSummary.length}):{' '}
                      {droppedSummary.slice(0, 5).join(', ')}
                      {droppedSummary.length > 5 ? '…' : ''}
                    </p>
                  )}
                  {standings.length > effectiveCount && (
                    <p className="text-xs text-ink-muted mb-4">
                      Xếp hạng chặng: {standings.slice(0, Math.min(5, standings.length)).join(' · ')}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={startRace}
                    className="w-full py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-semibold text-sm cursor-pointer transition-colors"
                  >
                    {removeWinner && students.length > 2
                      ? effectiveCount > 1
                        ? `Đấu tiếp (ẩn ${effectiveCount} bạn)`
                        : `Đấu tiếp (ẩn ${winner})`
                      : 'Chơi lượt mới'}
                  </button>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Status & live recent events strip */}
        <div className="flex flex-col gap-1.5 text-xs text-ink-muted px-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Còn trên đường đua:{' '}
              <strong className="text-ink">{activeCountState || currentRoster.length}</strong> /{' '}
              {currentRoster.length} {titleByMode[mode].unit}
              {droppedCountState > 0 && (
                <span className="ml-1.5 text-rose-600 font-semibold">
                  (đã tách rời: {droppedCountState})
                </span>
              )}
              {isTrack && (
                <>
                  {' '}
                  · Đường đua dài{' '}
                  <strong className="text-ink">
                    {Math.round(computeRaceTrackDistance(durationSec) / 10)}m
                  </strong>{' '}
                  · <strong className="text-ink">{computeRaceBoostCount(durationSec)}</strong> boost
                  · ~<strong className="text-ink">{computeExpectedRaceEvents(durationSec)}</strong> sự kiện
                </>
              )}
            </span>
            <span>Số lượt đã tổ chức: {roundCount}</span>
          </div>
          {eventFeed.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {eventFeed.map((ev, idx) => (
                <span
                  key={`${ev}-${idx}`}
                  className={`px-2 py-0.5 rounded-md border text-[11px] ${
                    idx === 0
                      ? 'bg-surface border-accent/40 text-ink font-medium'
                      : 'bg-surface-muted border-hairline text-ink-muted'
                  }`}
                >
                  {ev}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-4">
        <RosterEditor
          students={students}
          onChangeStudents={updateStudents}
          disabled={phase === 'running'}
          removeWinnerAfterRound={removeWinner}
          onToggleRemoveWinner={setRemoveWinner}
        />
      </div>
    </div>
  );
}
