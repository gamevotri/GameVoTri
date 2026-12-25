import * as THREE from 'three';
import {
  buildCharacter,
  buildPalmTree,
  buildPineTree,
  buildTank,
  makeCheckeredTexture,
  makeWaterTexture,
} from '../multiplayer3d/models';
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
 * 6. SPRINT: Chạy Tiếp Sức 4 Làn 3D (4-Lane Hurdle Sprint)
 * ======================================================= */
export function buildPartySprintGame(ctx: PartyBuildCtx): PartyInstance {
  const {scene, camera, renderer, playerCount, playFx} = ctx;
  setSky(scene, 0x90cce9, 30, 102);

  const trackLen = 100;
  const laneW = 2.6;
  const trackW = laneW * playerCount + 0.8;

  const track = new THREE.Mesh(
    new THREE.PlaneGeometry(trackW, trackLen + 26),
    new THREE.MeshStandardMaterial({color: 0xc85838, roughness: 0.82}),
  );
  track.rotation.x = -Math.PI / 2;
  track.position.set(0, 0, trackLen / 2 - 4);
  track.receiveShadow = true;
  scene.add(track);

  // Lane divider lines
  const lineMat = new THREE.MeshBasicMaterial({color: 0xf6f2e8});
  for (let i = 0; i <= playerCount; i++) {
    const lx = (i - playerCount / 2) * laneW;
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.14, trackLen + 26), lineMat);
    ln.rotation.x = -Math.PI / 2;
    ln.position.set(lx, 0.02, trackLen / 2 - 4);
    scene.add(ln);
  }

  const field = new THREE.Mesh(
    new THREE.PlaneGeometry(110, trackLen + 90),
    new THREE.MeshStandardMaterial({color: 0x6ea85c, roughness: 0.92}),
  );
  field.rotation.x = -Math.PI / 2;
  field.position.set(0, -0.04, trackLen / 2);
  scene.add(field);

  for (let z = 6; z < trackLen + 10; z += 16) {
    const tL = buildPineTree(0.9 + ((z * 7) % 4) * 0.08);
    tL.position.set(-trackW / 2 - 3.8, 0, z);
    const tR = buildPineTree(0.9 + ((z * 11) % 4) * 0.08);
    tR.position.set(trackW / 2 + 3.8, 0, z);
    scene.add(tL, tR);
  }

  // Finish arch
  const archZ = 95;
  const postMat = new THREE.MeshStandardMaterial({color: 0x2c3a4b, roughness: 0.4, metalness: 0.5});
  const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.6, 10), postMat);
  pL.position.set(-trackW / 2 - 0.3, 2.3, archZ);
  const pR = pL.clone();
  pR.position.x = trackW / 2 + 0.3;
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(trackW + 1.0, 0.95, 0.18),
    new THREE.MeshStandardMaterial({map: makeCheckeredTexture(renderer), roughness: 0.5}),
  );
  banner.position.set(0, 4.1, archZ);
  scene.add(pL, pR, banner);

  // Lane X positions ordered screen-left (+X) to screen-right (-X)
  const laneX = Array.from({length: playerCount}, (_, i) => ((playerCount - 1) / 2 - i) * laneW);

  const hurdles: {z: number; lane: number}[] = [];
  const coins: {mesh: THREE.Mesh; z: number; lane: number; taken: boolean}[] = [];
  const woodMat = new THREE.MeshStandardMaterial({color: 0xf4f0e8, roughness: 0.5});
  const stripeMat = new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.45});
  const coinMat = new THREE.MeshStandardMaterial({color: 0xf5b932, roughness: 0.22, metalness: 0.8});

  for (let z = 14; z < archZ - 6; z += 14) {
    for (let lane = 0; lane < playerCount; lane++) {
      const hg = new THREE.Group();
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), woodMat);
      legL.position.set(-0.78, 0.45, 0);
      const legR = legL.clone();
      legR.position.x = 0.78;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.26, 0.12), stripeMat);
      bar.position.set(0, 0.82, 0);
      hg.add(legL, legR, bar);
      hg.position.set(laneX[lane], 0, z);
      scene.add(hg);
      hurdles.push({z, lane});

      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 12), coinMat);
      coin.rotation.x = Math.PI / 2;
      coin.position.set(laneX[lane], 1.45, z + 5);
      scene.add(coin);
      coins.push({mesh: coin, z: z + 5, lane, taken: false});
    }
  }

  const rigs = Array.from({length: playerCount}, (_, i) => {
    const pal = PLAYER_PALETTES[i];
    const rig = buildCharacter(pal.hex, pal.acc, 0.96);
    scene.add(rig.group);
    return rig;
  });

  const pz = new Array(playerCount).fill(0);
  const vz = new Array(playerCount).fill(4);
  const py = new Array(playerCount).fill(0);
  const vy = new Array(playerCount).fill(0);
  const stun = new Array(playerCount).fill(0);
  const coinCnt = new Array(playerCount).fill(0);
  const botJumpCd = new Array(playerCount).fill(0);
  let winner: string | null = null;

  const reset = () => {
    pz.fill(0); vz.fill(4); py.fill(0); vy.fill(0); stun.fill(0); coinCnt.fill(0); botJumpCd.fill(0);
    winner = null;
    coins.forEach((c) => { c.taken = false; c.mesh.visible = true; });
  };
  reset();

  return {
    reset,
    update(dt, elapsed, input: PartyInput) {
      if (!winner) {
        for (let i = 0; i < playerCount; i++) {
          if (i < input.humanCount) {
            const k = input.keys[i];
            if (k.up || k.right || input.taps[i]) vz[i] = Math.min(13.8, vz[i] + (input.taps[i] ? 3.2 : 12 * dt));
            if ((input.actTaps[i] || k.act) && py[i] <= 0.01) { vy[i] = 8.4; playFx('jump'); }
          } else {
            botJumpCd[i] -= dt;
            const targetSpd = 9.4 + (i % 3) * 0.65;
            vz[i] = Math.min(targetSpd, vz[i] + 9.5 * dt);
            if (botJumpCd[i] <= 0) {
              const nearH = hurdles.find((h) => h.lane === i && h.z - pz[i] > 0.6 && h.z - pz[i] < 2.2);
              if (nearH && py[i] <= 0.01) { vy[i] = 8.2; botJumpCd[i] = 0.55; }
            }
          }

          vz[i] = Math.max(stun[i] > 0 ? 1.6 : 3.4, vz[i] - 4.0 * dt);
          if (stun[i] > 0) stun[i] -= dt;
          pz[i] += vz[i] * dt;
          vy[i] -= 21 * dt;
          py[i] += vy[i] * dt;
          if (py[i] < 0) { py[i] = 0; vy[i] = 0; }

          for (const h of hurdles) {
            if (h.lane === i && Math.abs(pz[i] - h.z) < 0.42 && py[i] < 0.7 && stun[i] <= 0) {
              vz[i] = 2.0;
              stun[i] = 0.55;
              if (i < input.humanCount) playFx('miss');
            }
          }
        }

        for (const c of coins) {
          c.mesh.rotation.z = elapsed * 2.8;
          if (c.taken) continue;
          const i = c.lane;
          if (Math.abs(pz[i] - c.z) < 0.9 && Math.abs(py[i] - 0.8) < 1.2) {
            c.taken = true;
            c.mesh.visible = false;
            coinCnt[i]++;
            vz[i] = Math.min(14.5, vz[i] + 1.4);
            if (i < input.humanCount) playFx('coin');
          }
        }

        const finisher = pz.findIndex((z) => z >= archZ);
        if (finisher >= 0) {
          winner = `${formatPartyLabel(finisher, input.humanCount)} về đích trước!`;
          playFx('win');
        }
      }

      for (let i = 0; i < playerCount; i++) {
        rigs[i].group.position.set(laneX[i], py[i], pz[i]);
        animateRun(rigs[i], elapsed * vz[i] * 1.15, Math.min(1, vz[i] / 9));
      }

      const leadZ = Math.max(...pz);
      camera.position.set(0, 7.2, leadZ - 12.2);
      camera.lookAt(0, 1.0, leadZ + 6.5);

      const dists = pz.map((z) => Math.min(archZ, Math.round(z)));
      return {
        scores: [...coinCnt],
        labels: dists.map((d, i) => formatPartyLabel(i, input.humanCount, `${d}m`)),
        unit: 'xu',
        status: winner ?? 'Đua 4 làn tới vạch đích 95m!',
        winner,
        rankings: winner ? buildRankings(dists, input.humanCount) : undefined,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 7. METEOR: Né Mưa Thiên Thạch 3D (Meteor Shower Dodge)
 * ======================================================= */
export function buildMeteorGame(ctx: PartyBuildCtx): PartyInstance {
  const {scene, camera, playerCount, playFx} = ctx;
  setSky(scene, 0x3b4d66, 26, 86);

  const arenaR = 7.6;
  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR + 0.5, 1.0, 36),
    new THREE.MeshStandardMaterial({color: 0xd9cebe, roughness: 0.82}),
  );
  island.position.y = -0.5;
  island.receiveShadow = true;
  scene.add(island);

  // Subtle rim ring + craters for visual depth
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(arenaR + 0.05, 0.24, 10, 48),
    new THREE.MeshStandardMaterial({color: 0x8f8274, roughness: 0.88}),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.02;
  scene.add(rim);

  const craterMat = new THREE.MeshStandardMaterial({color: 0xbcb09f, roughness: 0.92});
  [[-2.2, -1.8, 1.0], [2.8, 1.5, 0.85], [-1.0, 3.2, 0.7], [1.9, -3.1, 0.75]].forEach(([cx, cz, cr]) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(cr, cr * 1.08, 0.05, 18), craterMat);
    c.position.set(cx, 0.01, cz);
    c.receiveShadow = true;
    scene.add(c);
  });

  // Twilight star field
  const starPos = new Float32Array(45 * 3);
  for (let i = 0; i < 45; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 44;
    starPos[i * 3 + 1] = 6 + Math.random() * 14;
    starPos[i * 3 + 2] = -26 - Math.random() * 12;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({color: 0xfef3c7, size: 0.28, sizeAttenuation: true})));

  interface Meteor {
    rock: THREE.Mesh;
    ring: THREE.Mesh;
    x: number;
    z: number;
    y: number;
    timer: number;
    active: boolean;
  }
  const meteors: Meteor[] = [];
  const rockMat = new THREE.MeshStandardMaterial({color: 0x4f4642, emissive: 0x9a3412, emissiveIntensity: 0.5, roughness: 0.78});
  const warnMat = new THREE.MeshBasicMaterial({color: 0xe04626, transparent: true, opacity: 0.78, side: THREE.DoubleSide});
  for (let i = 0; i < 6; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 1), rockMat);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.35, 24), warnMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    rock.visible = false;
    ring.visible = false;
    scene.add(rock, ring);
    meteors.push({rock, ring, x: 0, z: 0, y: 16, timer: 0, active: false});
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
  const alive = new Array(playerCount).fill(true);
  const scores = new Array(playerCount).fill(0);
  let spawnTimer = 0.5;
  let pause = 0;
  let winner: string | null = null;
  let msg = '';

  const resetRound = () => {
    const spots = spawnCircle(playerCount, 3.8);
    for (let i = 0; i < playerCount; i++) {
      px[i] = spots[i][0];
      pz[i] = spots[i][1];
      cd[i] = 0;
      alive[i] = true;
      rigs[i].group.visible = true;
    }
    meteors.forEach((m) => { m.active = false; m.rock.visible = false; m.ring.visible = false; });
    // Pre-spawn two warning meteors away from player start positions for immediate visual cue
    const seeds: [number, number, number][] = [[0, 0, 1.85], [0, -5.2, 2.25]];
    seeds.forEach(([sx, sz, st], idx) => {
      const m = meteors[idx];
      if (!m) return;
      m.x = sx;
      m.z = sz;
      m.y = (st / 1.25) * 14;
      m.timer = st;
      m.active = true;
      m.ring.position.set(sx, 0.04, sz);
      m.rock.position.set(sx, Math.min(11, m.y), sz);
      m.ring.visible = true;
      m.rock.visible = true;
    });
    spawnTimer = 0.7;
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
          spawnTimer -= dt;
          if (spawnTimer <= 0) {
            const slot = meteors.find((m) => !m.active);
            if (slot) {
              const a = Math.random() * Math.PI * 2;
              const r = Math.random() * (arenaR - 1.4);
              slot.x = Math.cos(a) * r;
              slot.z = Math.sin(a) * r;
              slot.y = 14;
              slot.timer = 1.25;
              slot.active = true;
              slot.ring.position.set(slot.x, 0.04, slot.z);
              slot.rock.position.set(slot.x, slot.y, slot.z);
              slot.ring.visible = true;
              slot.rock.visible = true;
            }
            spawnTimer = 0.55;
          }

          for (const m of meteors) {
            if (!m.active) continue;
            m.timer -= dt;
            m.y = Math.max(0.5, (m.timer / 1.25) * 14);
            m.rock.position.set(m.x, m.y, m.z);
            m.rock.rotation.x += 3 * dt;
            m.ring.scale.setScalar(0.85 + Math.sin(elapsed * 20) * 0.14);
            if (m.timer <= 0) {
              m.active = false;
              m.rock.visible = false;
              m.ring.visible = false;
              playFx('pop');
              for (let i = 0; i < playerCount; i++) {
                if (alive[i] && Math.hypot(px[i] - m.x, pz[i] - m.z) < 1.55) {
                  alive[i] = false;
                  rigs[i].group.visible = false;
                  playFx('miss');
                }
              }
            }
          }

          for (let i = 0; i < playerCount; i++) {
            if (!alive[i]) continue;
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
              for (const m of meteors) {
                if (!m.active) continue;
                const dx = px[i] - m.x, dz = pz[i] - m.z;
                const d = Math.hypot(dx, dz) || 1;
                if (d < 2.6) { mx += dx / d; mz += dz / d; }
              }
              if (Math.hypot(px[i], pz[i]) > arenaR - 1.8) { mx -= px[i] * 0.25; mz -= pz[i] * 0.25; }
            }
            const mag = Math.hypot(mx, mz) || 1;
            const spd = dash && cd[i] <= 0 ? 15.5 : 6.8;
            if (dash && cd[i] <= 0) { cd[i] = 1.0; playFx('jump'); }
            if (mx || mz) {
              px[i] += (mx / mag) * spd * dt;
              pz[i] += (mz / mag) * spd * dt;
              rigs[i].group.rotation.y = Math.atan2(mx, mz);
            }
            const r = Math.hypot(px[i], pz[i]);
            if (r > arenaR - 0.85) { px[i] = (px[i] / r) * (arenaR - 0.85); pz[i] = (pz[i] / r) * (arenaR - 0.85); }
            animateRun(rigs[i], elapsed * 10, mx || mz ? 0.85 : 0.1);
          }

          const survivors = alive.map((a, idx) => (a ? idx : -1)).filter((x) => x >= 0);
          if (survivors.length <= 1) {
            const w = survivors[0] ?? 0;
            scores[w]++;
            if (scores[w] >= 3) {
              winner = `${formatPartyLabel(w, input.humanCount)} né giỏi nhất!`;
              playFx('win');
            } else {
              msg = `${formatPartyLabel(w, input.humanCount)} thắng hiệp!`;
              pause = 1.0;
              playFx('coin');
            }
          }
        }
      }

      for (let i = 0; i < playerCount; i++) rigs[i].group.position.set(px[i], 0, pz[i]);
      camera.position.set(0, 12.6, 13.8);
      camera.lookAt(0, 0, 0);

      return {
        scores: [...scores],
        labels: scores.map((_, i) => formatPartyLabel(i, input.humanCount, !alive[i] ? '✗' : '')),
        alive: [...alive],
        unit: 'hiệp',
        status: winner ?? (msg || 'Tránh xa vòng cảnh báo đỏ trên mặt đất!'),
        winner,
        rankings: winner ? buildRankings(scores, input.humanCount) : undefined,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 8. COIN 4P: Đua Vơ Vàng 4P 3D (Treasure Island Frenzy)
 * ======================================================= */
export function buildPartyCoinGame(ctx: PartyBuildCtx): PartyInstance {
  const {scene, camera, renderer, playerCount, playFx} = ctx;
  setSky(scene, 0x99d1ec, 28, 86);

  const waterTex = makeWaterTexture(renderer, '#2294b0', '#89e2f2');
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.MeshStandardMaterial({map: waterTex, roughness: 0.62, metalness: 0}),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.35;
  scene.add(sea);

  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(9.2, 10.2, 0.9, 32),
    new THREE.MeshStandardMaterial({color: 0xe6cb94, roughness: 0.85}),
  );
  island.position.y = -0.45;
  island.receiveShadow = true;
  scene.add(island);

  const turf = new THREE.Mesh(
    new THREE.CylinderGeometry(7.3, 7.6, 0.14, 28),
    new THREE.MeshStandardMaterial({color: 0x6ea858, roughness: 0.9}),
  );
  turf.position.y = 0.02;
  turf.receiveShadow = true;
  scene.add(turf);

  [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
    const p = buildPalmTree(0.95);
    p.position.set(Math.cos(a) * 7.8, 0, Math.sin(a) * 7.8);
    scene.add(p);
  });

  const goldMat = new THREE.MeshStandardMaterial({color: 0xf7be2e, roughness: 0.22, metalness: 0.8});
  const gemMat = new THREE.MeshStandardMaterial({color: 0xe0466e, emissive: 0xb0284c, emissiveIntensity: 0.28, roughness: 0.18, metalness: 0.35});
  const chestMat = new THREE.MeshStandardMaterial({color: 0x8b5a2b, roughness: 0.65, metalness: 0.25});

  const items = Array.from({length: 14}, (_, i) => {
    const isChest = i === 0;
    const isGem = !isChest && i % 4 === 0;
    const mesh = new THREE.Mesh(
      isChest ? new THREE.BoxGeometry(0.85, 0.65, 0.65) : isGem ? new THREE.OctahedronGeometry(0.45, 0) : new THREE.CylinderGeometry(0.36, 0.36, 0.12, 12),
      isChest ? chestMat : isGem ? gemMat : goldMat,
    );
    if (!isGem && !isChest) mesh.rotation.x = Math.PI / 2;
    scene.add(mesh);
    return {mesh, x: 0, z: 0, pts: isChest ? 5 : isGem ? 3 : 1};
  });

  const respawn = (it: {mesh: THREE.Mesh; x: number; z: number}) => {
    const a = Math.random() * Math.PI * 2;
    const r = 1.0 + Math.random() * 5.8;
    it.x = Math.cos(a) * r;
    it.z = Math.sin(a) * r;
    it.mesh.position.set(it.x, 0.62, it.z);
  };

  const rigs = Array.from({length: playerCount}, (_, i) => {
    const pal = PLAYER_PALETTES[i];
    const rig = buildCharacter(pal.hex, pal.acc, 0.96);
    scene.add(rig.group);
    return rig;
  });

  const px = new Array(playerCount).fill(0);
  const pz = new Array(playerCount).fill(0);
  const scores = new Array(playerCount).fill(0);
  let timer = 50;
  let winner: string | null = null;

  const reset = () => {
    const spots = spawnCircle(playerCount, 4.4);
    for (let i = 0; i < playerCount; i++) {
      px[i] = spots[i][0];
      pz[i] = spots[i][1];
      scores[i] = 0;
    }
    items.forEach(respawn);
    timer = 50;
    winner = null;
  };
  reset();

  return {
    reset,
    update(dt, elapsed, input: PartyInput) {
      waterTex.offset.x = elapsed * 0.04;
      if (!winner) {
        timer = Math.max(0, timer - dt);
        for (let i = 0; i < playerCount; i++) {
          let mx = 0, mz = 0, boost = false;
          if (i < input.humanCount) {
            const k = input.keys[i];
            if (k.left) mx -= 1;
            if (k.right) mx += 1;
            if (k.up) mz -= 1;
            if (k.down) mz += 1;
            boost = k.act;
          } else {
            const target = items.reduce((b, it) => {
              const d = Math.hypot(it.x - px[i], it.z - pz[i]) / it.pts;
              const bd = Math.hypot(b.x - px[i], b.z - pz[i]) / b.pts;
              return d < bd ? it : b;
            }, items[0]);
            mx = target.x - px[i];
            mz = target.z - pz[i];
          }
          const mag = Math.hypot(mx, mz) || 1;
          const spd = boost ? 10.2 : 6.4;
          if (mx || mz) {
            px[i] += (mx / mag) * spd * dt;
            pz[i] += (mz / mag) * spd * dt;
            rigs[i].group.rotation.y = Math.atan2(mx, mz);
          }
          const r = Math.hypot(px[i], pz[i]);
          if (r > 8.0) { px[i] = (px[i] / r) * 8.0; pz[i] = (pz[i] / r) * 8.0; }
          animateRun(rigs[i], elapsed * 10, mx || mz ? 0.85 : 0.1);
        }

        for (const it of items) {
          it.mesh.rotation.y = elapsed * 2.6;
          for (let i = 0; i < playerCount; i++) {
            if (Math.hypot(px[i] - it.x, pz[i] - it.z) < 1.1) {
              scores[i] += it.pts;
              if (i < input.humanCount) playFx('coin');
              respawn(it);
              break;
            }
          }
        }

        if (timer <= 0) {
          const rankings = buildRankings(scores, input.humanCount);
          winner = `${rankings[0].name} giàu nhất đảo!`;
          playFx('win');
        }
      }

      for (let i = 0; i < playerCount; i++) rigs[i].group.position.set(px[i], 0.08, pz[i]);
      camera.position.set(0, 13.0, 13.4);
      camera.lookAt(0, 0, 0);

      return {
        scores: [...scores],
        labels: scores.map((_, i) => formatPartyLabel(i, input.humanCount)),
        unit: 'điểm',
        timer: Math.ceil(timer),
        status: winner ?? 'Xu vàng +1, hồng ngọc +3, rương báu +5!',
        winner,
        rankings: winner ? buildRankings(scores, input.humanCount) : undefined,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 9. HEX: Sàn Đá Sụp 4P 3D (Collapsing Tile Party)
 * ======================================================= */
export function buildPartyHexGame(ctx: PartyBuildCtx): PartyInstance {
  const {scene, camera, renderer, playerCount, playFx} = ctx;
  setSky(scene, 0x9cd2eb, 26, 82);

  const waterTex = makeWaterTexture(renderer, '#1c85a3', '#7ad8f0');
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({map: waterTex, roughness: 0.64, metalness: 0}),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -2.4;
  scene.add(sea);

  const size = 8;
  const step = 1.65;
  interface Tile { mesh: THREE.Mesh; x: number; z: number; state: number; timer: number; }
  const tiles: Tile[] = [];
  for (let gx = 0; gx < size; gx++) {
    for (let gz = 0; gz < size; gz++) {
      const mat = new THREE.MeshStandardMaterial({color: (gx + gz) % 2 === 0 ? 0xcfd6cc : 0xbec8ba, roughness: 0.72});
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.52, 1.58), mat);
      const x = (gx - (size - 1) / 2) * step;
      const z = (gz - (size - 1) / 2) * step;
      mesh.position.set(x, -0.26, z);
      mesh.receiveShadow = true;
      scene.add(mesh);
      tiles.push({mesh, x, z, state: 0, timer: 0});
    }
  }

  const rigs = Array.from({length: playerCount}, (_, i) => {
    const pal = PLAYER_PALETTES[i];
    const rig = buildCharacter(pal.hex, pal.acc, 0.92);
    scene.add(rig.group);
    return rig;
  });

  const px = new Array(playerCount).fill(0);
  const py = new Array(playerCount).fill(0);
  const vy = new Array(playerCount).fill(0);
  const pz = new Array(playerCount).fill(0);
  const alive = new Array(playerCount).fill(true);
  const scores = new Array(playerCount).fill(0);
  let pause = 0;
  let winner: string | null = null;
  let msg = '';

  const findTile = (x: number, z: number) =>
    tiles.find((t) => t.state < 2 && Math.abs(t.x - x) < 0.88 && Math.abs(t.z - z) < 0.88);

  const resetRound = () => {
    const cornerTiles = [
      [-4.125, -4.125],
      [4.125, -4.125],
      [-4.125, 4.125],
      [4.125, 4.125],
      [0.825, -4.125],
      [-0.825, 4.125],
    ];
    for (let i = 0; i < playerCount; i++) {
      px[i] = cornerTiles[i % cornerTiles.length][0];
      pz[i] = cornerTiles[i % cornerTiles.length][1];
      py[i] = 0;
      vy[i] = 0;
      alive[i] = true;
      rigs[i].group.visible = true;
    }
    tiles.forEach((t, i) => {
      t.state = 0;
      t.timer = 0;
      t.mesh.position.y = -0.26;
      (t.mesh.material as THREE.MeshStandardMaterial).color.setHex((Math.floor(i / size) + (i % size)) % 2 === 0 ? 0xcfd6cc : 0xbec8ba);
    });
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
      waterTex.offset.x = elapsed * 0.04;
      if (!winner) {
        if (pause > 0) {
          pause -= dt;
          if (pause <= 0) resetRound();
        } else {
          for (let i = 0; i < playerCount; i++) {
            if (!alive[i]) continue;
            let mx = 0, mz = 0, jump = false;
            if (i < input.humanCount) {
              const k = input.keys[i];
              if (k.left) mx -= 1;
              if (k.right) mx += 1;
              if (k.up) mz -= 1;
              if (k.down) mz += 1;
              jump = input.actTaps[i] || k.act;
            } else {
              const safe = tiles.filter((t) => t.state === 0);
              if (safe.length > 0) {
                const tgt = safe.reduce((b, t) =>
                  Math.hypot(t.x - px[i], t.z - pz[i]) < Math.hypot(b.x - px[i], b.z - pz[i]) ? t : b, safe[0]);
                const d = Math.hypot(tgt.x - px[i], tgt.z - pz[i]) || 1;
                if (d > 0.35) { mx = (tgt.x - px[i]) / d; mz = (tgt.z - pz[i]) / d; }
              }
            }
            const spd = i < input.humanCount ? 5.9 : 4.8;
            px[i] += mx * spd * dt;
            pz[i] += mz * spd * dt;
            if (jump && Math.abs(py[i]) < 0.05) { vy[i] = 7.4; playFx('jump'); }

            const t = findTile(px[i], pz[i]);
            vy[i] -= 20 * dt;
            py[i] += vy[i] * dt;
            if (t && py[i] <= 0 && vy[i] <= 0 && py[i] > -0.6) {
              py[i] = 0;
              vy[i] = 0;
              if (t.state === 0) { t.state = 1; t.timer = 0.65; }
            }
            if (py[i] < -2.3) {
              alive[i] = false;
              rigs[i].group.visible = false;
              playFx('miss');
            }
            if (mx || mz) rigs[i].group.rotation.y = Math.atan2(mx, mz);
            animateRun(rigs[i], elapsed * 10, mx || mz ? 0.8 : 0.1);
          }

          for (const t of tiles) {
            if (t.state === 1) {
              t.timer -= dt;
              (t.mesh.material as THREE.MeshStandardMaterial).color.setHex(0xe07856);
              t.mesh.position.y = -0.26 + Math.sin(elapsed * 45) * 0.05;
              if (t.timer <= 0) { t.state = 2; }
            } else if (t.state === 2) {
              t.mesh.position.y -= 9 * dt;
            }
          }

          const survivors = alive.map((a, idx) => (a ? idx : -1)).filter((x) => x >= 0);
          if (survivors.length <= 1) {
            const w = survivors[0] ?? 0;
            scores[w]++;
            if (scores[w] >= 3) {
              winner = `${formatPartyLabel(w, input.humanCount)} sống sót cuối cùng!`;
              playFx('win');
            } else {
              msg = `${formatPartyLabel(w, input.humanCount)} thắng hiệp!`;
              pause = 0.95;
              playFx('coin');
            }
          }
        }
      }

      for (let i = 0; i < playerCount; i++) rigs[i].group.position.set(px[i], py[i], pz[i]);
      camera.position.set(0, 14.5, 12.6);
      camera.lookAt(0, -0.4, 0);

      return {
        scores: [...scores],
        labels: scores.map((_, i) => formatPartyLabel(i, input.humanCount, !alive[i] ? '✗' : '')),
        alive: [...alive],
        unit: 'hiệp',
        status: winner ?? (msg || 'Ô đá rung đỏ sẽ rơi sau 0.65s!'),
        winner,
        rankings: winner ? buildRankings(scores, input.humanCount) : undefined,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 10. CANNON: Đấu Pháo Đảo Cát 4P 3D (4-Corner Tank Duel)
 * ======================================================= */
export function buildPartyCannonGame(ctx: PartyBuildCtx): PartyInstance {
  const {scene, camera, playerCount, playFx} = ctx;
  setSky(scene, 0xe8cfb0, 28, 86);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 70),
    new THREE.MeshStandardMaterial({color: 0xd9b37c, roughness: 0.92}),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const halfW = 9.4, halfH = 7.2;
  const wallMat = new THREE.MeshStandardMaterial({color: 0xb07c52, roughness: 0.85});
  const addWall = (x: number, z: number, w: number, h: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, h), wallMat);
    m.position.set(x, 0.57, z);
    m.castShadow = true;
    scene.add(m);
  };
  addWall(0, -halfH, halfW * 2 + 0.6, 0.6);
  addWall(0, halfH, halfW * 2 + 0.6, 0.6);
  addWall(-halfW, 0, 0.6, halfH * 2);
  addWall(halfW, 0, 0.6, halfH * 2);
  addWall(0, 0, 2.0, 2.0);

  const tanks = Array.from({length: playerCount}, (_, i) => {
    const pal = PLAYER_PALETTES[i];
    const t = buildTank(pal.hex, pal.acc);
    scene.add(t.group);
    return t;
  });

  interface Bullet { mesh: THREE.Mesh; x: number; z: number; vx: number; vz: number; owner: number; bounces: number; life: number; }
  const bullets: Bullet[] = [];
  const bGeo = new THREE.SphereGeometry(0.22, 10, 10);
  const bMat = new THREE.MeshStandardMaterial({color: 0x2a2926, roughness: 0.3, metalness: 0.6});

  const px = new Array(playerCount).fill(0);
  const pz = new Array(playerCount).fill(0);
  const ang = new Array(playerCount).fill(0);
  const cd = new Array(playerCount).fill(0);
  const scores = new Array(playerCount).fill(0);
  let winner: string | null = null;

  const fire = (owner: number) => {
    const mesh = new THREE.Mesh(bGeo, bMat);
    const sx = px[owner] + Math.sin(ang[owner]) * 1.15;
    const sz = pz[owner] + Math.cos(ang[owner]) * 1.15;
    mesh.position.set(sx, 0.65, sz);
    scene.add(mesh);
    bullets.push({mesh, x: sx, z: sz, vx: Math.sin(ang[owner]) * 12, vz: Math.cos(ang[owner]) * 12, owner, bounces: 0, life: 3.0});
    if (owner < 4) playFx('pop');
  };

  const reset = () => {
    const corners: [number, number, number][] = [
      [-6.5, -4.4, Math.PI * 0.25],
      [6.5, -4.4, -Math.PI * 0.25],
      [-6.5, 4.4, Math.PI * 0.75],
      [6.5, 4.4, -Math.PI * 0.75],
      [0, -4.8, 0],
      [0, 4.8, Math.PI],
    ];
    for (let i = 0; i < playerCount; i++) {
      px[i] = corners[i % corners.length][0];
      pz[i] = corners[i % corners.length][1];
      ang[i] = corners[i % corners.length][2];
      cd[i] = 0.4;
      scores[i] = 0;
    }
    while (bullets.length) scene.remove(bullets.pop()!.mesh);
    winner = null;
  };
  reset();

  const clampCenter = (x: number, z: number, prevX: number, prevZ: number, pad: number): [number, number] => {
    if (Math.abs(x) < 1.0 + pad && Math.abs(z) < 1.0 + pad) {
      if (Math.abs(prevX) >= 1.0 + pad) return [Math.sign(prevX) * (1.0 + pad), z];
      return [x, Math.sign(prevZ || 1) * (1.0 + pad)];
    }
    return [x, z];
  };

  return {
    reset,
    update(dt, elapsed, input: PartyInput) {
      if (!winner) {
        for (let i = 0; i < playerCount; i++) {
          if (cd[i] > 0) cd[i] -= dt;
          const prevX = px[i], prevZ = pz[i];
          if (i < input.humanCount) {
            const k = input.keys[i];
            if (k.left) ang[i] += 2.6 * dt;
            if (k.right) ang[i] -= 2.6 * dt;
            const m = (k.up ? 1 : 0) - (k.down ? 1 : 0);
            px[i] = Math.max(-halfW + 1.1, Math.min(halfW - 1.1, px[i] + Math.sin(ang[i]) * m * 5.2 * dt));
            pz[i] = Math.max(-halfH + 1.1, Math.min(halfH - 1.1, pz[i] + Math.cos(ang[i]) * m * 5.2 * dt));
            if ((input.actTaps[i] || k.act) && cd[i] <= 0) { fire(i); cd[i] = 0.72; }
          } else {
            const tgt = (i + 1 + Math.floor(elapsed / 4)) % playerCount;
            const aim = Math.atan2(px[tgt] - px[i], pz[tgt] - pz[i]);
            let diff = aim - ang[i];
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            ang[i] += Math.max(-2.1, Math.min(2.1, diff)) * dt;
            if (Math.abs(diff) < 0.25 && cd[i] <= 0) { fire(i); cd[i] = 1.65; }
          }
          [px[i], pz[i]] = clampCenter(px[i], pz[i], prevX, prevZ, 0.85);
        }

        for (let bi = bullets.length - 1; bi >= 0; bi--) {
          const b = bullets[bi];
          const prevBx = b.x, prevBz = b.z;
          b.x += b.vx * dt;
          b.z += b.vz * dt;
          b.life -= dt;
          if (Math.abs(b.x) > halfW - 0.5) { b.vx = -b.vx; b.bounces++; b.x = Math.sign(b.x) * (halfW - 0.5); }
          if (Math.abs(b.z) > halfH - 0.5) { b.vz = -b.vz; b.bounces++; b.z = Math.sign(b.z) * (halfH - 0.5); }
          if (Math.abs(b.x) < 1.18 && Math.abs(b.z) < 1.18) {
            if (Math.abs(prevBx) >= 1.18) { b.vx = -b.vx; b.x = Math.sign(prevBx) * 1.18; }
            else { b.vz = -b.vz; b.z = Math.sign(prevBz || 1) * 1.18; }
            b.bounces++;
          }
          b.mesh.position.set(b.x, 0.65, b.z);

          let hit = false;
          for (let i = 0; i < playerCount; i++) {
            if (i === b.owner) continue;
            if (Math.hypot(b.x - px[i], b.z - pz[i]) < 1.0) {
              scores[b.owner]++;
              playFx(b.owner < input.humanCount ? 'coin' : 'miss');
              scene.remove(b.mesh);
              bullets.splice(bi, 1);
              hit = true;
              if (scores[b.owner] >= 6) {
                winner = `${formatPartyLabel(b.owner, input.humanCount)} vô địch đấu tăng!`;
                playFx('win');
              }
              break;
            }
          }
          if (!hit && (b.life <= 0 || b.bounces > 2)) {
            scene.remove(b.mesh);
            bullets.splice(bi, 1);
          }
        }
      }

      for (let i = 0; i < playerCount; i++) {
        tanks[i].group.position.set(px[i], 0, pz[i]);
        tanks[i].group.rotation.y = ang[i];
      }
      camera.position.set(0, 16.5, 13.0);
      camera.lookAt(0, 0, 0);

      return {
        scores: [...scores],
        labels: scores.map((_, i) => formatPartyLabel(i, input.humanCount)),
        unit: 'điểm',
        status: winner ?? 'Bắn đạn nảy tường, trúng 6 phát trước thắng!',
        winner,
        rankings: winner ? buildRankings(scores, input.humanCount) : undefined,
        finished: Boolean(winner),
      };
    },
  };
}
