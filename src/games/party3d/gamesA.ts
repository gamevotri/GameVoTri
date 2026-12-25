import * as THREE from 'three';
import {buildCharacter, buildCloud, buildPineTree} from '../multiplayer3d/models';
import {animateRun} from '../multiplayer3d/types';
import {
  buildRankings,
  formatPartyLabel,
  PLAYER_PALETTES,
  setSky,
} from './types';
import type {PartyBuildCtx, PartyInput, PartyInstance} from './types';

function spawnCircle(n: number, radius: number): [number, number][] {
  return Array.from({length: n}, (_, i) => {
    const a = (i / n) * Math.PI * 2 + Math.PI * 0.75;
    return [Math.cos(a) * radius, Math.sin(a) * radius];
  });
}

/* =========================================================
 * 1. BOMBER: Chuyền Bom Nổ Chậm 3D (Hot Potato Tag)
 * ======================================================= */
export function buildBomberGame(ctx: PartyBuildCtx): PartyInstance {
  const {scene, camera, playerCount, playFx} = ctx;
  setSky(scene, 0x99d1ec, 28, 86);

  const arenaR = 7.8;
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR + 0.6, 1.2, 36),
    new THREE.MeshStandardMaterial({color: 0xe3e8dd, roughness: 0.8}),
  );
  floor.position.y = -0.6;
  floor.receiveShadow = true;
  scene.add(floor);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(arenaR - 0.15, 0.22, 10, 48),
    new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.55}),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.08;
  scene.add(rim);

  for (let i = 0; i < 6; i++) {
    const cl = buildCloud(1.6 + (i % 2) * 0.4);
    cl.position.set(-14 + i * 5.6, -2.5 - (i % 2) * 1.6, -12 + (i % 3) * 10);
    scene.add(cl);
  }

  // Shared bomb mesh floating over holder's head
  const bomb = new THREE.Group();
  const bombBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 16, 14),
    new THREE.MeshStandardMaterial({color: 0x262423, roughness: 0.35, metalness: 0.4}),
  );
  const sparkMat = new THREE.MeshStandardMaterial({
    color: 0xffb703,
    emissive: 0xe04626,
    emissiveIntensity: 0.9,
  });
  const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), sparkMat);
  spark.position.set(0.18, 0.58, 0);
  bomb.add(bombBody, spark);
  scene.add(bomb);

  const rigs = Array.from({length: playerCount}, (_, i) => {
    const pal = PLAYER_PALETTES[i];
    const rig = buildCharacter(pal.hex, pal.acc, 0.98);
    scene.add(rig.group);
    return rig;
  });

  const px = new Array(playerCount).fill(0);
  const pz = new Array(playerCount).fill(0);
  const vx = new Array(playerCount).fill(0);
  const vz = new Array(playerCount).fill(0);
  const cd = new Array(playerCount).fill(0);
  const alive = new Array(playerCount).fill(true);
  const scores = new Array(playerCount).fill(0);
  let holder = 0;
  let passCd = 0;
  let fuse = 12;
  let roundPause = 0;
  let winner: string | null = null;
  let roundWinnerMsg = '';

  const resetRound = () => {
    const spots = spawnCircle(playerCount, 4.4);
    for (let i = 0; i < playerCount; i++) {
      px[i] = spots[i][0];
      pz[i] = spots[i][1];
      vx[i] = 0;
      vz[i] = 0;
      cd[i] = 0;
      alive[i] = true;
      rigs[i].group.visible = true;
    }
    holder = Math.floor(Math.random() * playerCount);
    fuse = 11;
    passCd = 0.6;
    roundPause = 0;
    roundWinnerMsg = '';
    bomb.visible = true;
  };

  const reset = () => {
    scores.fill(0);
    winner = null;
    resetRound();
  };
  reset();

  return {
    reset,
    update(dt, elapsed, input: PartyInput) {
      if (!winner) {
        if (roundPause > 0) {
          roundPause -= dt;
          if (roundPause <= 0) resetRound();
        } else {
          fuse -= dt;
          if (passCd > 0) passCd -= dt;

          for (let i = 0; i < playerCount; i++) {
            if (!alive[i]) continue;
            if (cd[i] > 0) cd[i] -= dt;
            let mx = 0, mz = 0;
            let dash = false;

            if (i < input.humanCount) {
              const k = input.keys[i];
              if (k.left) mx -= 1;
              if (k.right) mx += 1;
              if (k.up) mz -= 1;
              if (k.down) mz += 1;
              dash = input.actTaps[i];
            } else {
              // Bot AI: if holding bomb, chase nearest alive; else flee holder
              if (i === holder) {
                let best = -1, bestD = 999;
                for (let j = 0; j < playerCount; j++) {
                  if (j === i || !alive[j]) continue;
                  const d = Math.hypot(px[j] - px[i], pz[j] - pz[i]);
                  if (d < bestD) { bestD = d; best = j; }
                }
                if (best >= 0) {
                  mx = (px[best] - px[i]) / (bestD || 1);
                  mz = (pz[best] - pz[i]) / (bestD || 1);
                  if (bestD < 3.4 && cd[i] <= 0) dash = true;
                }
              } else {
                const dx = px[i] - px[holder], dz = pz[i] - pz[holder];
                const d = Math.hypot(dx, dz) || 1;
                mx = dx / d;
                mz = dz / d;
                if (Math.hypot(px[i], pz[i]) > arenaR - 1.8) {
                  mx -= px[i] * 0.28;
                  mz -= pz[i] * 0.28;
                }
              }
            }

            const mag = Math.hypot(mx, mz) || 1;
            const speed = i === holder ? 7.6 : 6.4;
            if (mx || mz) {
              vx[i] += (mx / mag) * speed * 5.2 * dt;
              vz[i] += (mz / mag) * speed * 5.2 * dt;
              rigs[i].group.rotation.y = Math.atan2(mx, mz);
            }
            if (dash && cd[i] <= 0 && (mx || mz)) {
              vx[i] += (mx / mag) * 11;
              vz[i] += (mz / mag) * 11;
              cd[i] = 1.1;
              playFx('jump');
            }
            vx[i] *= Math.pow(0.08, dt);
            vz[i] *= Math.pow(0.08, dt);
            px[i] += vx[i] * dt;
            pz[i] += vz[i] * dt;
            const r = Math.hypot(px[i], pz[i]);
            if (r > arenaR - 0.85) {
              px[i] = (px[i] / r) * (arenaR - 0.85);
              pz[i] = (pz[i] / r) * (arenaR - 0.85);
            }
            animateRun(rigs[i], elapsed * 11, Math.min(0.9, Math.hypot(vx[i], vz[i]) / 6));
          }

          // Bomb pass on collision
          if (passCd <= 0 && alive[holder]) {
            for (let j = 0; j < playerCount; j++) {
              if (j === holder || !alive[j]) continue;
              if (Math.hypot(px[j] - px[holder], pz[j] - pz[holder]) < 1.25) {
                holder = j;
                passCd = 0.65;
                playFx('pop');
                break;
              }
            }
          }

          if (fuse <= 0) {
            alive[holder] = false;
            rigs[holder].group.visible = false;
            playFx('miss');
            const survivors = alive.map((a, idx) => (a ? idx : -1)).filter((x) => x >= 0);
            if (survivors.length <= 1) {
              const winIdx = survivors[0] ?? 0;
              scores[winIdx]++;
              bomb.visible = false;
              if (scores[winIdx] >= 3) {
                winner = `${formatPartyLabel(winIdx, input.humanCount)} vô địch!`;
                playFx('win');
              } else {
                roundWinnerMsg = `${formatPartyLabel(winIdx, input.humanCount)} thắng hiệp!`;
                roundPause = 1.1;
                playFx('coin');
              }
            } else {
              holder = survivors[Math.floor(Math.random() * survivors.length)];
              fuse = 8.5;
              passCd = 0.6;
            }
          }
        }
      }

      for (let i = 0; i < playerCount; i++) {
        rigs[i].group.position.set(px[i], 0, pz[i]);
      }
      if (alive[holder]) {
        const pulse = 1 + Math.sin(elapsed * (fuse < 3.5 ? 24 : 10)) * 0.14;
        bomb.position.set(px[holder], 2.05, pz[holder]);
        bomb.scale.setScalar(pulse);
        (bombBody.material as THREE.MeshStandardMaterial).emissive.setHex(fuse < 3.5 ? 0xe04626 : 0x000000);
        (bombBody.material as THREE.MeshStandardMaterial).emissiveIntensity = fuse < 3.5 ? 0.55 : 0;
      }

      camera.position.set(0, 12.2, 13.8);
      camera.lookAt(0, 0, 0);

      return {
        scores: [...scores],
        labels: scores.map((_, i) => formatPartyLabel(i, input.humanCount, !alive[i] ? '✗' : i === holder ? '💣' : '')),
        alive: [...alive],
        unit: 'hiệp',
        timer: Math.max(0, Math.ceil(fuse)),
        status: winner ?? (roundWinnerMsg || 'Chạm đối thủ để chuyền bom trước khi nổ!'),
        winner,
        rankings: winner ? buildRankings(scores, input.humanCount) : undefined,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 2. SUMO 4P: Đại Chiến Sumo 4P 3D (Sky Ring Brawl)
 * ======================================================= */
export function buildPartySumoGame(ctx: PartyBuildCtx): PartyInstance {
  const {scene, camera, playerCount, playFx} = ctx;
  setSky(scene, 0x9bd2ec, 24, 78);

  const arenaR = 7.4;
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR - 0.9, 1.5, 36),
    new THREE.MeshStandardMaterial({color: 0xd9b37c, roughness: 0.78}),
  );
  ring.position.y = -0.75;
  ring.receiveShadow = true;
  scene.add(ring);

  const rope = new THREE.Mesh(
    new THREE.TorusGeometry(arenaR - 0.25, 0.18, 10, 48),
    new THREE.MeshStandardMaterial({color: 0xc93a24, roughness: 0.65}),
  );
  rope.rotation.x = Math.PI / 2;
  rope.position.y = 0.08;
  scene.add(rope);

  for (let i = 0; i < 6; i++) {
    const cl = buildCloud(1.6 + (i % 2) * 0.4);
    cl.position.set(-15 + i * 6, -3.2 - (i % 2) * 1.4, -11 + (i % 3) * 10);
    scene.add(cl);
  }

  const rigs = Array.from({length: playerCount}, (_, i) => {
    const pal = PLAYER_PALETTES[i];
    const rig = buildCharacter(pal.hex, pal.acc, 1.08, true);
    scene.add(rig.group);
    return rig;
  });

  const px = new Array(playerCount).fill(0);
  const py = new Array(playerCount).fill(0);
  const pz = new Array(playerCount).fill(0);
  const vx = new Array(playerCount).fill(0);
  const vz = new Array(playerCount).fill(0);
  const cd = new Array(playerCount).fill(0);
  const alive = new Array(playerCount).fill(true);
  const scores = new Array(playerCount).fill(0);
  let pause = 0;
  let winner: string | null = null;
  let msg = '';

  const resetRound = () => {
    const spots = spawnCircle(playerCount, 3.8);
    for (let i = 0; i < playerCount; i++) {
      px[i] = spots[i][0];
      py[i] = 0;
      pz[i] = spots[i][1];
      vx[i] = 0;
      vz[i] = 0;
      cd[i] = 0;
      alive[i] = true;
    }
    pause = 0;
    msg = '';
  };

  const reset = () => {
    scores.fill(0);
    winner = null;
    resetRound();
  };
  reset();

  return {
    reset,
    update(dt, elapsed, input: PartyInput) {
      if (!winner) {
        if (pause > 0) {
          pause -= dt;
          if (pause <= 0) resetRound();
        } else {
          for (let i = 0; i < playerCount; i++) {
            if (!alive[i]) { py[i] -= 14 * dt; continue; }
            if (cd[i] > 0) cd[i] -= dt;
            let mx = 0, mz = 0, dash = false;
            if (i < input.humanCount) {
              const k = input.keys[i];
              if (k.left) mx -= 1;
              if (k.right) mx += 1;
              if (k.up) mz -= 1;
              if (k.down) mz += 1;
              dash = input.actTaps[i];
            } else {
              let best = -1, bestD = 999;
              for (let j = 0; j < playerCount; j++) {
                if (j === i || !alive[j]) continue;
                const d = Math.hypot(px[j] - px[i], pz[j] - pz[i]);
                if (d < bestD) { bestD = d; best = j; }
              }
              if (best >= 0) {
                mx = (px[best] - px[i]) / (bestD || 1);
                mz = (pz[best] - pz[i]) / (bestD || 1);
                if (Math.hypot(px[i], pz[i]) > arenaR - 1.5) {
                  mx -= px[i] * 0.45;
                  mz -= pz[i] * 0.45;
                }
                if (bestD < 3.6 && cd[i] <= 0) dash = true;
              }
            }
            const mag = Math.hypot(mx, mz) || 1;
            if (mx || mz) {
              vx[i] += (mx / mag) * 16.5 * dt;
              vz[i] += (mz / mag) * 16.5 * dt;
              rigs[i].group.rotation.y = Math.atan2(mx, mz);
            }
            if (dash && cd[i] <= 0 && (mx || mz)) {
              vx[i] += (mx / mag) * 12;
              vz[i] += (mz / mag) * 12;
              cd[i] = 1.05;
              playFx('jump');
            }
            vx[i] *= Math.pow(0.24, dt);
            vz[i] *= Math.pow(0.24, dt);
            px[i] += vx[i] * dt;
            pz[i] += vz[i] * dt;
          }

          // Pairwise elastic sumo bumps
          for (let i = 0; i < playerCount; i++) {
            if (!alive[i]) continue;
            for (let j = i + 1; j < playerCount; j++) {
              if (!alive[j]) continue;
              const dx = px[j] - px[i], dz = pz[j] - pz[i];
              const dist = Math.hypot(dx, dz);
              if (dist < 1.38 && dist > 0.001) {
                const nx = dx / dist, nz = dz / dist;
                const ov = (1.38 - dist) * 0.5;
                px[i] -= nx * ov; pz[i] -= nz * ov;
                px[j] += nx * ov; pz[j] += nz * ov;
                const rel = (vx[i] - vx[j]) * nx + (vz[i] - vz[j]) * nz;
                if (rel > 0) {
                  const imp = Math.max(4.8, rel * 1.45);
                  vx[i] -= nx * imp; vz[i] -= nz * imp;
                  vx[j] += nx * imp; vz[j] += nz * imp;
                  playFx('pop');
                }
              }
            }
          }

          for (let i = 0; i < playerCount; i++) {
            if (alive[i] && Math.hypot(px[i], pz[i]) > arenaR + 0.35) {
              alive[i] = false;
              playFx('miss');
            }
          }
          const survivors = alive.map((a, idx) => (a ? idx : -1)).filter((x) => x >= 0);
          if (survivors.length <= 1) {
            const w = survivors[0] ?? 0;
            scores[w]++;
            if (scores[w] >= 3) {
              winner = `${formatPartyLabel(w, input.humanCount)} vô địch Sumo!`;
              playFx('win');
            } else {
              msg = `${formatPartyLabel(w, input.humanCount)} thắng hiệp!`;
              pause = 0.95;
              playFx('coin');
            }
          }
        }
      }

      for (let i = 0; i < playerCount; i++) {
        if (!alive[i] && py[i] > -12) py[i] -= 13 * dt;
        rigs[i].group.position.set(px[i], py[i], pz[i]);
        animateRun(rigs[i], elapsed * 8.5, Math.min(0.85, Math.hypot(vx[i], vz[i]) / 6));
      }

      camera.position.set(0, 11.4, 14.2);
      camera.lookAt(0, 0.2, 0);

      return {
        scores: [...scores],
        labels: scores.map((_, i) => formatPartyLabel(i, input.humanCount, !alive[i] ? '✗' : '')),
        alive: [...alive],
        unit: 'hiệp',
        status: winner ?? (msg || 'Húc đối thủ khỏi vòng (3 hiệp)!'),
        winner,
        rankings: winner ? buildRankings(scores, input.humanCount) : undefined,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 3. CROWN: Tranh Vương Miện 3D (Crown Tag Arena)
 * ======================================================= */
export function buildCrownGame(ctx: PartyBuildCtx): PartyInstance {
  const {scene, camera, playerCount, playFx} = ctx;
  setSky(scene, 0x99d1ec, 28, 86);

  const arena = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 9.0, 1.0, 32),
    new THREE.MeshStandardMaterial({color: 0x6ba65a, roughness: 0.88}),
  );
  arena.position.y = -0.5;
  arena.receiveShadow = true;
  scene.add(arena);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const t = buildPineTree(0.9);
    t.position.set(Math.cos(a) * 9.8, -0.2, Math.sin(a) * 9.8);
    scene.add(t);
  }

  const crown = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.52, 0),
    new THREE.MeshStandardMaterial({color: 0xf7be2e, emissive: 0xd99b26, emissiveIntensity: 0.45, roughness: 0.18, metalness: 0.85}),
  );
  scene.add(crown);

  const rigs = Array.from({length: playerCount}, (_, i) => {
    const pal = PLAYER_PALETTES[i];
    const rig = buildCharacter(pal.hex, pal.acc, 0.96);
    scene.add(rig.group);
    return rig;
  });

  const px = new Array(playerCount).fill(0);
  const pz = new Array(playerCount).fill(0);
  const cd = new Array(playerCount).fill(0);
  const pts = new Array(playerCount).fill(0);
  let crownOwner = -1;
  let stealCd = 0;
  let timer = 50;
  let winner: string | null = null;

  const reset = () => {
    const spots = spawnCircle(playerCount, 5.2);
    for (let i = 0; i < playerCount; i++) {
      px[i] = spots[i][0];
      pz[i] = spots[i][1];
      cd[i] = 0;
      pts[i] = 0;
    }
    crownOwner = -1;
    stealCd = 0;
    timer = 50;
    winner = null;
  };
  reset();

  return {
    reset,
    update(dt, elapsed, input: PartyInput) {
      if (!winner) {
        timer = Math.max(0, timer - dt);
        if (stealCd > 0) stealCd -= dt;
        if (crownOwner >= 0) pts[crownOwner] += dt * 2.0;

        for (let i = 0; i < playerCount; i++) {
          if (cd[i] > 0) cd[i] -= dt;
          let mx = 0, mz = 0, dash = false;
          if (i < input.humanCount) {
            const k = input.keys[i];
            if (k.left) mx -= 1;
            if (k.right) mx += 1;
            if (k.up) mz -= 1;
            if (k.down) mz += 1;
            dash = input.actTaps[i];
          } else {
            if (crownOwner === i) {
              // Flee center / closest rival
              const cx = -px[i] * 0.15, cz = -pz[i] * 0.15;
              let fx = cx, fz = cz;
              for (let j = 0; j < playerCount; j++) {
                if (j === i) continue;
                const dx = px[i] - px[j], dz = pz[i] - pz[j];
                const d = Math.hypot(dx, dz) || 1;
                if (d < 5) { fx += dx / d; fz += dz / d; }
              }
              mx = fx; mz = fz;
            } else {
              const tx = crownOwner >= 0 ? px[crownOwner] : 0;
              const tz = crownOwner >= 0 ? pz[crownOwner] : 0;
              mx = tx - px[i]; mz = tz - pz[i];
            }
          }

          const mag = Math.hypot(mx, mz) || 1;
          const spd = (crownOwner === i ? 5.9 : 6.7) * (dash && cd[i] <= 0 ? 2.4 : 1);
          if (dash && cd[i] <= 0) { cd[i] = 1.1; playFx('jump'); }
          if (mx || mz) {
            px[i] += (mx / mag) * spd * dt;
            pz[i] += (mz / mag) * spd * dt;
            rigs[i].group.rotation.y = Math.atan2(mx, mz);
          }
          const r = Math.hypot(px[i], pz[i]);
          if (r > 7.6) { px[i] = (px[i] / r) * 7.6; pz[i] = (pz[i] / r) * 7.6; }

          if (crownOwner === -1 && Math.hypot(px[i], pz[i]) < 1.2) {
            crownOwner = i;
            stealCd = 0.7;
            playFx('coin');
          } else if (crownOwner >= 0 && crownOwner !== i && stealCd <= 0 && Math.hypot(px[i] - px[crownOwner], pz[i] - pz[crownOwner]) < 1.2) {
            crownOwner = i;
            stealCd = 0.75;
            playFx('pop');
          }
          animateRun(rigs[i], elapsed * 10, mx || mz ? 0.85 : 0.1);
        }

        if (timer <= 0) {
          const rounded = pts.map((p) => Math.round(p));
          const rankings = buildRankings(rounded, input.humanCount);
          winner = `${rankings[0].name} giữ vương miện!`;
          playFx('win');
        }
      }

      for (let i = 0; i < playerCount; i++) rigs[i].group.position.set(px[i], 0, pz[i]);
      if (crownOwner >= 0) {
        crown.position.set(px[crownOwner], 2.15 + Math.sin(elapsed * 6) * 0.1, pz[crownOwner]);
      } else {
        crown.position.set(0, 1.15 + Math.sin(elapsed * 4) * 0.16, 0);
      }
      crown.rotation.y = elapsed * 3.0;

      camera.position.set(0, 12.6, 13.8);
      camera.lookAt(0, 0, 0);

      const rounded = pts.map((p) => Math.round(p));
      return {
        scores: rounded,
        labels: rounded.map((_, i) => formatPartyLabel(i, input.humanCount, i === crownOwner ? '👑' : '')),
        unit: 'điểm',
        timer: Math.ceil(timer),
        status: winner ?? 'Cướp và giữ vương miện lâu nhất!',
        winner,
        rankings: winner ? buildRankings(rounded, input.humanCount) : undefined,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 4. BOULDER: Né Đá Lăn Hẻm Núi 3D (Rolling Boulder Dodge)
 * ======================================================= */
export function buildBoulderGame(ctx: PartyBuildCtx): PartyInstance {
  const {scene, camera, playerCount, playFx} = ctx;
  setSky(scene, 0xe8cfb0, 28, 92);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 48),
    new THREE.MeshStandardMaterial({color: 0xc9a070, roughness: 0.9}),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, 10);
  ground.receiveShadow = true;
  scene.add(ground);

  const wallMat = new THREE.MeshStandardMaterial({color: 0x9b6b43, roughness: 0.85});
  [-8.3, 8.3].forEach((x) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.2, 48), wallMat);
    w.position.set(x, 1.1, 10);
    scene.add(w);
  });

  const boulders: {mesh: THREE.Mesh; x: number; z: number; vz: number; r: number}[] = [];
  const bMat = new THREE.MeshStandardMaterial({color: 0x5c5752, roughness: 0.88});
  for (let i = 0; i < 6; i++) {
    const r = 0.78 + (i % 2) * 0.25;
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), bMat);
    m.castShadow = true;
    scene.add(m);
    boulders.push({mesh: m, x: 0, z: 24 + i * 7, vz: 8.5 + (i % 3) * 1.4, r});
  }

  const rigs = Array.from({length: playerCount}, (_, i) => {
    const pal = PLAYER_PALETTES[i];
    const rig = buildCharacter(pal.hex, pal.acc, 0.95);
    scene.add(rig.group);
    return rig;
  });

  const px = new Array(playerCount).fill(0);
  const py = new Array(playerCount).fill(0);
  const vy = new Array(playerCount).fill(0);
  const pz = new Array(playerCount).fill(-4);
  const alive = new Array(playerCount).fill(true);
  const scores = new Array(playerCount).fill(0);
  let winner: string | null = null;
  let survivedSec = 0;

  const reset = () => {
    for (let i = 0; i < playerCount; i++) {
      px[i] = ((playerCount - 1) / 2 - i) * 3.1;
      py[i] = 0;
      vy[i] = 0;
      pz[i] = -3.8;
      alive[i] = true;
      scores[i] = 0;
      rigs[i].group.visible = true;
    }
    boulders.forEach((b, i) => {
      b.x = -6 + Math.random() * 12;
      b.z = 16 + i * 6.5;
      b.vz = 8.4 + Math.random() * 2.5;
    });
    survivedSec = 0;
    winner = null;
  };
  reset();

  return {
    reset,
    update(dt, elapsed, input: PartyInput) {
      if (!winner) {
        survivedSec += dt;
        for (const b of boulders) {
          b.z -= (b.vz + Math.min(5, survivedSec * 0.14)) * dt;
          b.mesh.rotation.x -= b.vz * dt * 0.9;
          if (b.z < -10) {
            b.z = 26 + Math.random() * 8;
            b.x = -6.2 + Math.random() * 12.4;
          }
          b.mesh.position.set(b.x, b.r, b.z);
        }

        for (let i = 0; i < playerCount; i++) {
          if (!alive[i]) continue;
          scores[i] = Math.floor(survivedSec * 10);
          let mx = 0, mz = 0, jump = false;
          if (i < input.humanCount) {
            const k = input.keys[i];
            if (k.left) mx += 1;
            if (k.right) mx -= 1;
            if (k.up) mz += 1;
            if (k.down) mz -= 1;
            jump = input.actTaps[i] || k.act;
          } else {
            const near = boulders.find((b) => b.z > pz[i] - 0.5 && b.z - pz[i] < 6.5 && Math.abs(b.x - px[i]) < b.r + 1.0);
            if (near) {
              mx = px[i] >= near.x ? 1 : -1;
              if (near.z - pz[i] < 2.2) jump = true;
            }
          }
          px[i] = Math.max(-7.0, Math.min(7.0, px[i] + mx * 7.2 * dt));
          pz[i] = Math.max(-6.5, Math.min(2.5, pz[i] + mz * 5.2 * dt));
          if (jump && py[i] <= 0.02) { vy[i] = 9.2; playFx('jump'); }
          vy[i] -= 23 * dt;
          py[i] += vy[i] * dt;
          if (py[i] < 0) { py[i] = 0; vy[i] = 0; }

          for (const b of boulders) {
            if (Math.hypot(px[i] - b.x, pz[i] - b.z) < b.r + 0.45 && py[i] < b.r * 1.45) {
              alive[i] = false;
              rigs[i].group.visible = false;
              playFx('miss');
              break;
            }
          }
          animateRun(rigs[i], elapsed * 9, mx || mz ? 0.8 : 0.25);
        }

        const survivors = alive.map((a, idx) => (a ? idx : -1)).filter((x) => x >= 0);
        if (survivors.length <= 1) {
          const w = survivors[0] ?? 0;
          scores[w] += 100;
          winner = `${formatPartyLabel(w, input.humanCount)} trụ lại cuối cùng!`;
          playFx('win');
        }
      }

      for (let i = 0; i < playerCount; i++) {
        rigs[i].group.position.set(px[i], py[i], pz[i]);
      }
      camera.position.set(0, 9.6, -12.6);
      camera.lookAt(0, 0.4, 6);

      return {
        scores: [...scores],
        labels: scores.map((_, i) => formatPartyLabel(i, input.humanCount, !alive[i] ? '✗' : '')),
        alive: [...alive],
        unit: 'điểm',
        status: winner ?? 'Lách ngang hoặc nhảy qua tảng đá lăn!',
        winner,
        rankings: winner ? buildRankings(scores, input.humanCount) : undefined,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 5. PAINT: Sơn Màu Sân Đấu 3D (Turf Paint Clash)
 * ======================================================= */
export function buildPaintGame(ctx: PartyBuildCtx): PartyInstance {
  const {scene, camera, playerCount, playFx} = ctx;
  setSky(scene, 0xa8d6f0, 26, 86);

  const gridN = 8;
  const step = 1.6;
  interface PaintTile { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; owner: number; x: number; z: number; }
  const tiles: PaintTile[] = [];
  for (let gx = 0; gx < gridN; gx++) {
    for (let gz = 0; gz < gridN; gz++) {
      const mat = new THREE.MeshStandardMaterial({color: 0xeae8e1, roughness: 0.68});
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.4, 1.52), mat);
      const x = (gx - (gridN - 1) / 2) * step;
      const z = (gz - (gridN - 1) / 2) * step;
      mesh.position.set(x, -0.2, z);
      mesh.receiveShadow = true;
      scene.add(mesh);
      tiles.push({mesh, mat, owner: -1, x, z});
    }
  }

  const rigs = Array.from({length: playerCount}, (_, i) => {
    const pal = PLAYER_PALETTES[i];
    const rig = buildCharacter(pal.hex, pal.acc, 0.96);
    scene.add(rig.group);
    return rig;
  });

  const px = new Array(playerCount).fill(0);
  const pz = new Array(playerCount).fill(0);
  const cd = new Array(playerCount).fill(0);
  const counts = new Array(playerCount).fill(0);
  let timer = 45;
  let winner: string | null = null;

  const paintAt = (idx: number, x: number, z: number) => {
    for (const t of tiles) {
      if (Math.abs(t.x - x) < 0.85 && Math.abs(t.z - z) < 0.85) {
        if (t.owner !== idx) {
          if (t.owner >= 0) counts[t.owner]--;
          t.owner = idx;
          counts[idx]++;
          t.mat.color.setHex(PLAYER_PALETTES[idx].acc);
          if (idx === 0) playFx('tap');
        }
        break;
      }
    }
  };

  const reset = () => {
    tiles.forEach((t) => {
      t.owner = -1;
      t.mat.color.setHex(0xeae8e1);
    });
    counts.fill(0);
    const spots = spawnCircle(playerCount, 4.2);
    for (let i = 0; i < playerCount; i++) {
      px[i] = spots[i][0];
      pz[i] = spots[i][1];
      cd[i] = 0;
      paintAt(i, px[i], pz[i]);
    }
    timer = 45;
    winner = null;
  };
  reset();

  return {
    reset,
    update(dt, elapsed, input: PartyInput) {
      if (!winner) {
        timer = Math.max(0, timer - dt);
        for (let i = 0; i < playerCount; i++) {
          if (cd[i] > 0) cd[i] -= dt;
          let mx = 0, mz = 0, dash = false;
          if (i < input.humanCount) {
            const k = input.keys[i];
            if (k.left) mx -= 1;
            if (k.right) mx += 1;
            if (k.up) mz -= 1;
            if (k.down) mz += 1;
            dash = input.actTaps[i];
          } else {
            // Bot steers toward closest unowned tile
            let best: PaintTile | null = null, bestD = 999;
            for (const t of tiles) {
              if (t.owner === i) continue;
              const d = Math.hypot(t.x - px[i], t.z - pz[i]);
              if (d < bestD) { bestD = d; best = t; }
            }
            if (best) {
              mx = best.x - px[i];
              mz = best.z - pz[i];
            }
          }
          const mag = Math.hypot(mx, mz) || 1;
          const spd = dash && cd[i] <= 0 ? 15 : 6.6;
          if (dash && cd[i] <= 0) { cd[i] = 1.1; playFx('jump'); }
          if (mx || mz) {
            px[i] = Math.max(-5.6, Math.min(5.6, px[i] + (mx / mag) * spd * dt));
            pz[i] = Math.max(-5.6, Math.min(5.6, pz[i] + (mz / mag) * spd * dt));
            rigs[i].group.rotation.y = Math.atan2(mx, mz);
          }
          paintAt(i, px[i], pz[i]);
          animateRun(rigs[i], elapsed * 10, mx || mz ? 0.85 : 0.1);
        }

        if (timer <= 0) {
          const rankings = buildRankings(counts, input.humanCount);
          winner = `${rankings[0].name} sơn nhiều ô nhất!`;
          playFx('win');
        }
      }

      for (let i = 0; i < playerCount; i++) rigs[i].group.position.set(px[i], 0, pz[i]);
      camera.position.set(0, 14.5, 11.4);
      camera.lookAt(0, 0, 0);

      return {
        scores: [...counts],
        labels: counts.map((_, i) => formatPartyLabel(i, input.humanCount)),
        unit: 'ô',
        timer: Math.ceil(timer),
        status: winner ?? 'Chạy thật nhanh để phủ kín sàn màu của bạn!',
        winner,
        rankings: winner ? buildRankings(counts, input.humanCount) : undefined,
        finished: Boolean(winner),
      };
    },
  };
}
