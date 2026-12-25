import {useCallback, useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowUp, RotateCcw} from 'lucide-react';
import {playSound} from '../lib/sound';
import {
  clampDt,
  HitstopController,
  lerpColorHex,
  ParticlePool,
  setupHiDpiCanvas,
  ShakeController,
} from '../lib/gameFx';
import type {GameState, MiniGameProps} from '../types';

const WIDTH = 680;
const HEIGHT = 260;
const GROUND_Y = 212;
const DINO_X = 76;

interface Obstacle {
  x: number;
  kind: 'cactus-s' | 'cactus-l' | 'cactus-group' | 'bird';
  y: number;
  w: number;
  h: number;
}

interface Pickup {
  x: number;
  y: number;
  kind: 'gem' | 'shield';
  taken: boolean;
}

const STARS = Array.from({length: 26}, (_, i) => ({
  x: (i * 89 + 23) % WIDTH,
  y: (i * 47 + 11) % 130,
  r: 0.9 + (i % 3) * 0.45,
}));

export function DinoRunGame({muted, highScore, onScore, onPlayStart}: MiniGameProps) {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [hasShield, setHasShield] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mutedRef = useRef(muted);
  const onScoreRef = useRef(onScore);
  const onPlayStartRef = useRef(onPlayStart);
  mutedRef.current = muted;
  onScoreRef.current = onScore;
  onPlayStartRef.current = onPlayStart;

  const stateRef = useRef({
    dinoY: GROUND_Y,
    dinoVy: 0,
    scaleX: 1,
    scaleY: 1,
    ducking: false,
    jumpHeld: false,
    jumpBuffer: 0,
    wasGrounded: true,
    hasShield: false,
    invulnTimer: 0,
    obstacles: [] as Obstacle[],
    pickups: [] as Pickup[],
    score: 0,
    lastMilestone: 0,
    speed: 340,
    elapsed: 0,
    scroll: 0,
    dustTimer: 0,
    spawnTimer: 1.0,
    phase: 'TITLE_MENU' as GameState,
    particles: new ParticlePool(72),
    shake: new ShakeController(8, 2.8),
    hitstop: new HitstopController(),
  });

  const resetAndStart = useCallback(() => {
    const st = stateRef.current;
    st.dinoY = GROUND_Y;
    st.dinoVy = 0;
    st.scaleX = 1;
    st.scaleY = 1;
    st.ducking = false;
    st.jumpBuffer = 0;
    st.wasGrounded = true;
    st.hasShield = false;
    st.invulnTimer = 0;
    st.obstacles = [];
    st.pickups = [];
    st.score = 0;
    st.lastMilestone = 0;
    st.speed = 340;
    st.spawnTimer = 0.85;
    st.particles.clear();
    st.shake.reset();
    st.hitstop.reset();
    st.phase = 'PLAYING';
    setScore(0);
    setHasShield(false);
    setGameState('PLAYING');
    onPlayStartRef.current();
    playSound('click', mutedRef.current);
  }, []);

  const triggerJump = useCallback(() => {
    const st = stateRef.current;
    if (st.phase !== 'PLAYING') {
      resetAndStart();
      return;
    }
    st.jumpHeld = true;
    st.jumpBuffer = 0.12; // 120ms input buffer
  }, [resetAndStart]);

  const releaseJump = useCallback(() => {
    const st = stateRef.current;
    st.jumpHeld = false;
    // Variable jump height cut
    if (st.dinoVy < -180) st.dinoVy *= 0.52;
  }, []);

  const setDuck = useCallback((val: boolean) => {
    const st = stateRef.current;
    st.ducking = val;
    if (val && st.dinoY < GROUND_Y - 2) {
      st.dinoVy = Math.max(st.dinoVy, 420); // fast fall slam
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        if (!e.repeat) triggerJump();
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        setDuck(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        releaseJump();
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        setDuck(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerJump, releaseJump, setDuck]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupHiDpiCanvas(canvas, WIDTH, HEIGHT);
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastHudScore = 0;

    const loop = (now: number) => {
      const rawDt = clampDt((now - lastTime) / 1000);
      lastTime = now;
      const st = stateRef.current;
      st.elapsed += rawDt;
      st.shake.update(rawDt, st.elapsed);
      st.particles.update(rawDt);

      const simActive = st.hitstop.tick(rawDt);

      if (simActive) {
        st.scaleX += (1 - st.scaleX) * Math.min(1, rawDt * 14);
        st.scaleY += (1 - st.scaleY) * Math.min(1, rawDt * 14);
        if (st.invulnTimer > 0) st.invulnTimer = Math.max(0, st.invulnTimer - rawDt);

        if (st.phase === 'TITLE_MENU') {
          st.scroll += 120 * rawDt;
        } else if (st.phase === 'PLAYING') {
          st.speed = Math.min(680, 340 + st.score * 0.34);
          st.scroll += st.speed * rawDt;
          st.score += (st.speed / 340) * 12 * rawDt;
          const intScore = Math.floor(st.score);
          if (intScore !== lastHudScore) {
            lastHudScore = intScore;
            setScore(intScore);
            if (intScore > 0 && intScore >= st.lastMilestone + 100) {
              st.lastMilestone = Math.floor(intScore / 100) * 100;
              st.particles.spawnText(DINO_X + 26, st.dinoY - 58, `${st.lastMilestone}m!`, '#d4931d', 18, 0.9);
              playSound('levelup', mutedRef.current);
            }
          }

          // Jump buffer + grounded check
          if (st.jumpBuffer > 0) {
            st.jumpBuffer = Math.max(0, st.jumpBuffer - rawDt);
            if (st.dinoY >= GROUND_Y - 1) {
              st.dinoVy = -590;
              st.scaleX = 0.82;
              st.scaleY = 1.22;
              st.jumpBuffer = 0;
              st.particles.burst(DINO_X + 12, GROUND_Y, ['#d6c3a3', '#b89f7c'], {
                count: 6,
                speed: 95,
                size: 3.8,
                life: 0.32,
                gravity: 220,
              });
              playSound('jump', mutedRef.current);
            }
          }

          // Gravity & landing squash
          st.dinoVy += 1860 * rawDt;
          st.dinoY += st.dinoVy * rawDt;
          const grounded = st.dinoY >= GROUND_Y;
          if (grounded) {
            st.dinoY = GROUND_Y;
            if (!st.wasGrounded) {
              st.scaleX = 1.24;
              st.scaleY = 0.78;
              st.particles.burst(DINO_X + 14, GROUND_Y, ['#d6c3a3', '#a68c65'], {
                count: 7,
                speed: 110,
                size: 4,
                life: 0.34,
                gravity: 240,
              });
              playSound('land', mutedRef.current);
            }
            st.dinoVy = 0;
            st.dustTimer -= rawDt;
            if (st.dustTimer <= 0) {
              st.dustTimer = 0.14;
              st.particles.burst(DINO_X + 4, GROUND_Y - 2, ['#c9b696'], {
                count: 1,
                speed: 35,
                size: 3.2,
                life: 0.28,
                gravity: -20,
              });
            }
          }
          st.wasGrounded = grounded;

          // Spawn obstacles & pickups
          st.spawnTimer -= rawDt;
          if (st.spawnTimer <= 0) {
            const allowBird = st.score > 90;
            const roll = Math.random();
            if (allowBird && roll < 0.26) {
              const birdY = Math.random() < 0.5 ? GROUND_Y - 58 : GROUND_Y - 30;
              st.obstacles.push({x: WIDTH + 16, kind: 'bird', y: birdY, w: 38, h: 24});
              if (Math.random() < 0.55) {
                st.pickups.push({x: WIDTH + 35, y: birdY < GROUND_Y - 40 ? GROUND_Y - 18 : GROUND_Y - 76, kind: 'gem', taken: false});
              }
            } else if (roll < 0.54) {
              st.obstacles.push({x: WIDTH + 16, kind: 'cactus-s', y: GROUND_Y - 34, w: 22, h: 34});
              if (Math.random() < 0.45) {
                st.pickups.push({x: WIDTH + 27, y: GROUND_Y - 82, kind: 'gem', taken: false});
              }
            } else if (roll < 0.8) {
              st.obstacles.push({x: WIDTH + 16, kind: 'cactus-l', y: GROUND_Y - 44, w: 26, h: 44});
            } else {
              st.obstacles.push({x: WIDTH + 16, kind: 'cactus-group', y: GROUND_Y - 38, w: 46, h: 38});
              if (!st.hasShield && Math.random() < 0.35) {
                st.pickups.push({x: WIDTH + 125, y: GROUND_Y - 70, kind: 'shield', taken: false});
              }
            }
            const baseGap = Math.max(0.68, 1.48 - (st.speed - 340) * 0.0019);
            st.spawnTimer = baseGap + Math.random() * 0.42;
          }

          // Hitbox
          const ducked = st.ducking && st.dinoY >= GROUND_Y - 1;
          const dW = ducked ? 40 : 26;
          const dH = ducked ? 24 : 42;
          const dL = DINO_X + 3;
          const dR = DINO_X + dW;
          const dT = st.dinoY - dH;
          const dB = st.dinoY - 2;

          for (const obs of st.obstacles) {
            obs.x -= (obs.kind === 'bird' ? st.speed * 1.12 : st.speed) * rawDt;
            const hitX = dR > obs.x + 4 && dL < obs.x + obs.w - 4;
            const hitY = dB > obs.y + 4 && dT < obs.y + obs.h - 4;
            if (hitX && hitY && st.invulnTimer <= 0) {
              if (st.hasShield) {
                st.hasShield = false;
                st.invulnTimer = 0.85;
                st.hitstop.trigger(0.04);
                st.shake.add(0.65);
                setHasShield(false);
                obs.x = -200;
                st.particles.spawnRing(DINO_X + 18, st.dinoY - 22, '#38bdf8', 46, 0.38);
                st.particles.burst(DINO_X + 18, st.dinoY - 22, ['#7dd3fc', '#e0f2fe'], {
                  count: 14,
                  speed: 190,
                  size: 4.5,
                  life: 0.46,
                  gravity: 220,
                  kind: 'star',
                });
                playSound('shatter', mutedRef.current);
              } else {
                st.phase = 'GAME_OVER';
                st.hitstop.trigger(0.06);
                st.shake.add(0.9);
                st.particles.burst(DINO_X + 18, st.dinoY - 20, ['#e04626', '#2d6a54', '#d4931d'], {
                  count: 16,
                  speed: 220,
                  size: 4.8,
                  life: 0.55,
                  gravity: 400,
                  kind: 'rect',
                });
                const finalScore = Math.floor(st.score);
                setScore(finalScore);
                setGameState('GAME_OVER');
                onScoreRef.current(finalScore, 'higher');
                playSound('impact', mutedRef.current);
                break;
              }
            }
          }
          st.obstacles = st.obstacles.filter((o) => o.x + o.w > -24);

          // Collectibles
          for (const pk of st.pickups) {
            pk.x -= st.speed * rawDt;
            if (!pk.taken && Math.hypot(DINO_X + 18 - pk.x, st.dinoY - dH / 2 - pk.y) < 26) {
              pk.taken = true;
              if (pk.kind === 'shield') {
                st.hasShield = true;
                setHasShield(true);
                st.particles.spawnRing(pk.x, pk.y, '#0ea5e9', 36, 0.4);
                st.particles.spawnText(pk.x, pk.y - 12, 'KHIÊN!', '#0369a1', 15, 0.75);
                playSound('sparkle', mutedRef.current);
              } else {
                st.score += 25;
                setScore(Math.floor(st.score));
                st.particles.spawnRing(pk.x, pk.y, '#f59e0b', 30, 0.35);
                st.particles.burst(pk.x, pk.y, ['#f59e0b', '#fef08a'], {
                  count: 9,
                  speed: 135,
                  size: 4,
                  life: 0.42,
                  gravity: 160,
                  kind: 'star',
                });
                st.particles.spawnText(pk.x, pk.y - 10, '+25', '#b45309', 16, 0.7);
                playSound('coin', mutedRef.current);
              }
            }
          }
          st.pickups = st.pickups.filter((p) => !p.taken && p.x > -24);
        }
      }

      // Day -> Sunset -> Night sky blend
      const cycle = (st.score % 900) / 300;
      let skyTop = '#f4ebd9';
      let skyBot = '#fbf7ef';
      let nightAmt = 0;
      if (cycle < 1) {
        skyTop = lerpColorHex('#dcebf2', '#f3b788', cycle);
        skyBot = lerpColorHex('#faf6ee', '#f9dfc2', cycle);
      } else if (cycle < 2) {
        const t = cycle - 1;
        skyTop = lerpColorHex('#f3b788', '#1b263b', t);
        skyBot = lerpColorHex('#f9dfc2', '#33415c', t);
        nightAmt = t;
      } else {
        const t = cycle - 2;
        skyTop = lerpColorHex('#1b263b', '#dcebf2', t);
        skyBot = lerpColorHex('#33415c', '#faf6ee', t);
        nightAmt = 1 - t;
      }

      const ink = nightAmt > 0.5 ? '#f1ede4' : '#1a1917';
      ctx.save();
      ctx.translate(st.shake.offsetX, st.shake.offsetY);

      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, skyTop);
      sky.addColorStop(1, skyBot);
      ctx.fillStyle = sky;
      ctx.fillRect(-12, -12, WIDTH + 24, HEIGHT + 24);

      if (nightAmt > 0.1) {
        for (const s of STARS) {
          ctx.fillStyle = `rgba(255, 248, 210, ${nightAmt * (0.5 + 0.5 * Math.sin(st.elapsed * 3 + s.x))})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Sun/Moon
      ctx.fillStyle = nightAmt > 0.5 ? '#f1f5f9' : '#f4c542';
      ctx.beginPath();
      ctx.arc(WIDTH - 105, 58, 20, 0, Math.PI * 2);
      ctx.fill();

      // Parallax desert mesas
      ctx.fillStyle = lerpColorHex('#dfcaa8', '#2a374b', nightAmt);
      for (let i = 0; i < 4; i++) {
        const mx = ((i * 210 - st.scroll * 0.18) % (WIDTH + 220) + (WIDTH + 220)) % (WIDTH + 220) - 90;
        const mh = 36 + (i % 2) * 24;
        ctx.beginPath();
        ctx.moveTo(mx, GROUND_Y);
        ctx.lineTo(mx + 18, GROUND_Y - mh);
        ctx.lineTo(mx + 78, GROUND_Y - mh);
        ctx.lineTo(mx + 98, GROUND_Y);
        ctx.closePath();
        ctx.fill();
      }

      // Midground soft dunes
      ctx.fillStyle = lerpColorHex('#d4b890', '#202b3b', nightAmt);
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= WIDTH; x += 40) {
        const h = 14 + Math.sin((x + st.scroll * 0.35) * 0.015) * 10;
        ctx.lineTo(x, GROUND_Y - h);
      }
      ctx.lineTo(WIDTH, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Ground desert floor
      ctx.fillStyle = lerpColorHex('#e8dac1', '#1a2230', nightAmt);
      ctx.fillRect(-10, GROUND_Y, WIDTH + 20, HEIGHT - GROUND_Y + 12);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-10, GROUND_Y);
      ctx.lineTo(WIDTH + 10, GROUND_Y);
      ctx.stroke();

      // Scrolling pebbles & speed streaks
      ctx.fillStyle = lerpColorHex('#b69d78', '#46566e', nightAmt);
      for (let i = 0; i < 16; i++) {
        const px = ((i * 54 - st.scroll) % WIDTH + WIDTH) % WIDTH;
        ctx.fillRect(px, GROUND_Y + 9 + (i % 3) * 8, i % 2 === 0 ? 14 : 6, 2.5);
      }
      if (st.phase === 'PLAYING' && st.speed > 460) {
        ctx.strokeStyle = nightAmt > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(26,25,23,0.1)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) {
          const lx = ((i * 190 - st.scroll * 1.4) % WIDTH + WIDTH) % WIDTH;
          const ly = 54 + i * 38;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + 42, ly);
          ctx.stroke();
        }
      }

      // Obstacles
      const drawCactus = (x: number, y: number, w: number, h: number) => {
        ctx.fillStyle = nightAmt > 0.5 ? '#5ea385' : '#2d6a54';
        ctx.strokeStyle = '#14241e';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(x + w * 0.3, y, w * 0.4, h, 4);
        ctx.fill();
        ctx.stroke();
        // Left & right arms
        ctx.beginPath();
        ctx.roundRect(x, y + h * 0.25, w * 0.34, 7, 3);
        ctx.roundRect(x, y + h * 0.14, 7, h * 0.24, 3);
        ctx.roundRect(x + w * 0.66, y + h * 0.4, w * 0.34, 7, 3);
        ctx.roundRect(x + w - 7, y + h * 0.22, 7, h * 0.28, 3);
        ctx.fill();
      };
      for (const obs of st.obstacles) {
        if (obs.kind === 'bird') {
          const wingUp = Math.floor(st.elapsed * 9) % 2 === 0;
          ctx.fillStyle = nightAmt > 0.5 ? '#f4c542' : '#2c3a4b';
          ctx.beginPath();
          ctx.ellipse(obs.x + 19, obs.y + 12, 16, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(obs.x + 10, obs.y + 10);
          ctx.lineTo(obs.x + 22, wingUp ? obs.y - 4 : obs.y + 26);
          ctx.lineTo(obs.x + 28, obs.y + 11);
          ctx.closePath();
          ctx.fill();
          // Beak
          ctx.fillStyle = '#e04626';
          ctx.beginPath();
          ctx.moveTo(obs.x + 5, obs.y + 10);
          ctx.lineTo(obs.x - 6, obs.y + 13);
          ctx.lineTo(obs.x + 5, obs.y + 16);
          ctx.closePath();
          ctx.fill();
        } else if (obs.kind === 'cactus-group') {
          drawCactus(obs.x, obs.y + 6, 20, obs.h - 6);
          drawCactus(obs.x + 22, obs.y, 24, obs.h);
        } else {
          drawCactus(obs.x, obs.y, obs.w, obs.h);
        }
      }

      // Pickups (amber gems & shield bubble)
      for (const pk of st.pickups) {
        const bob = Math.sin(st.elapsed * 5 + pk.x * 0.05) * 4;
        ctx.save();
        ctx.translate(pk.x, pk.y + bob);
        if (pk.kind === 'shield') {
          ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.arc(-3, -3, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(9, 0);
          ctx.lineTo(0, 10);
          ctx.lineTo(-9, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(4, 0);
          ctx.lineTo(0, 2);
          ctx.lineTo(-4, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Dino shadow
      const alt = Math.max(0, GROUND_Y - st.dinoY);
      ctx.fillStyle = nightAmt > 0.5 ? 'rgba(0,0,0,0.35)' : 'rgba(26,25,23,0.18)';
      ctx.beginPath();
      ctx.ellipse(DINO_X + 18, GROUND_Y + 3, Math.max(10, 20 - alt * 0.12), 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Expressive animated Dino
      const ducked = st.ducking && st.dinoY >= GROUND_Y - 1;
      const blink = st.invulnTimer > 0 && Math.floor(st.elapsed * 18) % 2 === 0;
      if (!blink) {
        ctx.save();
        ctx.translate(DINO_X + 18, st.dinoY);
        ctx.scale(st.scaleX, st.scaleY);

        ctx.fillStyle = nightAmt > 0.5 ? '#e6e1d6' : '#26302d';
        const legSwing = st.dinoY < GROUND_Y ? 0 : Math.floor(st.elapsed * 14) % 2 === 0 ? 4 : -4;
        if (ducked) {
          // Tail & low body
          ctx.beginPath();
          ctx.roundRect(-24, -22, 46, 16, 6);
          ctx.fill();
          // Snout
          ctx.beginPath();
          ctx.roundRect(12, -26, 20, 14, 5);
          ctx.fill();
          ctx.fillStyle = nightAmt > 0.5 ? '#1b263b' : '#f6f4ef';
          ctx.fillRect(23, -22, 4, 4);
        } else {
          // Tail
          ctx.beginPath();
          ctx.moveTo(-8, -14);
          ctx.lineTo(-24, -24);
          ctx.lineTo(-6, -28);
          ctx.closePath();
          ctx.fill();
          // Torso
          ctx.beginPath();
          ctx.roundRect(-10, -32, 24, 24, 6);
          ctx.fill();
          // Head
          ctx.beginPath();
          ctx.roundRect(-2, -48, 28, 20, 6);
          ctx.fill();
          // Accent belly
          ctx.fillStyle = nightAmt > 0.5 ? '#94a3b8' : '#58786a';
          ctx.beginPath();
          ctx.roundRect(0, -26, 12, 16, 4);
          ctx.fill();
          // Eye
          ctx.fillStyle = nightAmt > 0.5 ? '#1b263b' : '#ffffff';
          ctx.fillRect(14, -43, 4.5, 4.5);
          ctx.fillStyle = '#1a1917';
          if (st.phase === 'GAME_OVER') {
            ctx.fillRect(15, -42, 2.5, 2.5);
          }
          // Tiny arm
          ctx.fillStyle = nightAmt > 0.5 ? '#e6e1d6' : '#26302d';
          ctx.fillRect(13, -24, 8, 4);
        }
        // Legs
        ctx.fillStyle = nightAmt > 0.5 ? '#e6e1d6' : '#26302d';
        ctx.fillRect(-5 + legSwing, -10, 6, 10);
        ctx.fillRect(5 - legSwing, -10, 6, 10);

        // Shield aura bubble
        if (st.hasShield) {
          ctx.strokeStyle = '#38bdf8';
          ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(2, -24, 30, 32, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      st.particles.draw(ctx);

      // In-canvas score counter
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = ink;
      ctx.fillText(String(Math.floor(st.score)).padStart(5, '0'), WIDTH - 18, 30);

      ctx.restore();
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="flex flex-col items-center w-full py-1 select-none" data-game-state={gameState}>
      <div className="w-full max-w-[680px] flex items-center justify-between text-xs text-ink-muted mb-2 tabular-nums">
        <div className="flex items-center gap-3">
          <span>
            Điểm: <strong className="font-mono text-ink text-sm">{score}</strong>
          </span>
          {hasShield && <span className="font-semibold text-[#0284c7]">Đang có khiên</span>}
        </div>
        {highScore !== undefined && highScore > 0 && (
          <span>
            Kỷ lục: <strong className="font-mono text-ink text-sm">{highScore}</strong>
          </span>
        )}
      </div>

      <div className="relative w-full max-w-[680px] rounded-2xl overflow-hidden border-2 border-ink bg-paper shadow-sm">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          onPointerDown={() => triggerJump()}
          onPointerUp={() => releaseJump()}
          className="w-full aspect-[68/26] block cursor-pointer touch-none"
        />

        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-paper/72 flex flex-col items-center justify-center p-4 text-center">
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-1">
              Khủng Long Chrome
            </h3>
            <p className="text-xs sm:text-sm text-ink-muted mb-4">
              Space / ↑ để nhảy (giữ lâu nhảy cao) · ↓ để cúi · Nhặt hổ phách (+25) & khiên xanh.
            </p>
            <button
              type="button"
              data-start="true"
              onClick={resetAndStart}
              className="px-7 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold border-2 border-ink cursor-pointer"
            >
              Chạy ngay
            </button>
          </div>
        )}

        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-paper/86 flex flex-col items-center justify-center p-4 text-center animate-pop-in">
            <p className="text-xs text-ink-muted mb-1">Đâm xương rồng rồi!</p>
            <p className="font-mono text-4xl font-bold text-ink tabular-nums mb-4">{score}</p>
            <button
              type="button"
              data-start="true"
              onClick={resetAndStart}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold border-2 border-ink cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Chạy lại
            </button>
          </div>
        )}
      </div>

      <div className="mt-3.5 flex items-center gap-3">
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
            triggerJump();
          }}
          onPointerUp={() => releaseJump()}
          className="inline-flex items-center gap-1.5 px-7 py-2.5 rounded-lg bg-ink text-white active:opacity-85 text-sm font-semibold cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
          Nhảy
        </button>
      </div>
    </div>
  );
}
