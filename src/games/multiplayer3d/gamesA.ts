import * as THREE from 'three';
import {
  buildBoat,
  buildCharacter,
  buildCloud,
  buildFish,
  buildKart,
  buildPalmTree,
  buildPineTree,
  makeAsphaltTexture,
  makeCheckeredTexture,
  makePitchTexture,
  makeTrackTexture,
  makeWaterTexture,
} from './models';
import {animateRun, P1_ACC, P1_HEX, P2_ACC, P2_HEX} from './types';
import type {Mp3DBuildCtx, Mp3DInput, Mp3DInstance} from './types';

function setSky(scene: THREE.Scene, bgHex: number, near = 24, far = 78) {
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.Fog(bgHex, near, far);
}

/* =========================================================
 * 1. RUN: Đua Chạy Vượt Rào 3D (Stadium Hurdle Sprint)
 * ======================================================= */
export function buildRunGame(ctx: Mp3DBuildCtx): Mp3DInstance {
  const {scene, camera, renderer, playFx} = ctx;
  setSky(scene, 0x90cce9, 28, 95);

  const trackLen = 110;
  const trackTex = makeTrackTexture(renderer);
  const track = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, trackLen + 20),
    new THREE.MeshStandardMaterial({map: trackTex, roughness: 0.78}),
  );
  track.rotation.x = -Math.PI / 2;
  track.position.set(0, 0, trackLen / 2 - 4);
  track.receiveShadow = true;
  scene.add(track);

  const field = new THREE.Mesh(
    new THREE.PlaneGeometry(90, trackLen + 80),
    new THREE.MeshStandardMaterial({color: 0x6ea85c, roughness: 0.9}),
  );
  field.rotation.x = -Math.PI / 2;
  field.position.set(0, -0.04, trackLen / 2);
  field.receiveShadow = true;
  scene.add(field);

  // Side curbs & stadium pines
  const curbMat = new THREE.MeshStandardMaterial({color: 0xf4efe4, roughness: 0.6});
  [-3.8, 3.8].forEach((x) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, trackLen + 20), curbMat);
    c.position.set(x, 0.11, trackLen / 2 - 4);
    scene.add(c);
  });
  for (let z = 4; z < trackLen + 10; z += 14) {
    const tL = buildPineTree(0.85 + ((z * 7) % 5) * 0.08);
    tL.position.set(-8.2 - (z % 3), 0, z);
    const tR = buildPineTree(0.85 + ((z * 11) % 5) * 0.08);
    tR.position.set(8.2 + (z % 3), 0, z);
    scene.add(tL, tR);
  }
  for (let i = 0; i < 6; i++) {
    const cl = buildCloud(1.5 + (i % 3) * 0.35);
    cl.position.set(-14 + (i % 3) * 14, 14 + (i % 2) * 3, 20 + i * 16);
    scene.add(cl);
  }

  // Finish arch
  const archZ = 100;
  const postMat = new THREE.MeshStandardMaterial({color: 0x2c3a4b, roughness: 0.4, metalness: 0.5});
  const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.6, 10), postMat);
  pL.position.set(-3.9, 2.3, archZ);
  const pR = pL.clone();
  pR.position.x = 3.9;
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.9, 0.18),
    new THREE.MeshStandardMaterial({map: makeCheckeredTexture(renderer), roughness: 0.5}),
  );
  banner.position.set(0, 4.1, archZ);
  scene.add(pL, pR, banner);

  // Hurdles & gold coins
  const hurdles: {mesh: THREE.Group; z: number; laneX: number}[] = [];
  const coins: {mesh: THREE.Mesh; z: number; laneX: number; taken: boolean}[] = [];
  const woodMat = new THREE.MeshStandardMaterial({color: 0xf4f0e8, roughness: 0.5});
  const stripeMat = new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.45});
  const coinMat = new THREE.MeshStandardMaterial({color: 0xf5b932, roughness: 0.22, metalness: 0.8});

  for (let z = 14; z < 96; z += 14) {
    [-1.75, 1.75].forEach((laneX) => {
      const hg = new THREE.Group();
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), woodMat);
      legL.position.set(-0.95, 0.47, 0);
      const legR = legL.clone();
      legR.position.x = 0.95;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 0.12), stripeMat);
      bar.position.set(0, 0.86, 0);
      bar.castShadow = true;
      hg.add(legL, legR, bar);
      hg.position.set(laneX, 0, z);
      scene.add(hg);
      hurdles.push({mesh: hg, z, laneX});

      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 14), coinMat);
      coin.rotation.x = Math.PI / 2;
      coin.position.set(laneX, 1.55, z + 5);
      scene.add(coin);
      coins.push({mesh: coin, z: z + 5, laneX, taken: false});
    });
  }

  const p1 = buildCharacter(P1_HEX, P1_ACC, 1.05);
  const p2 = buildCharacter(P2_HEX, P2_ACC, 1.05);
  scene.add(p1.group, p2.group);

  let z1 = 0, z2 = 0, v1 = 0, v2 = 0, y1 = 0, y2 = 0, vy1 = 0, vy2 = 0;
  let c1 = 0, c2 = 0, stun1 = 0, stun2 = 0;
  let winner: string | null = null;
  let botTimer = 0;

  const reset = () => {
    z1 = 0; z2 = 0; v1 = 4; v2 = 4; y1 = 0; y2 = 0; vy1 = 0; vy2 = 0;
    c1 = 0; c2 = 0; stun1 = 0; stun2 = 0; winner = null;
    p1.group.position.set(1.75, 0, 0);
    p2.group.position.set(-1.75, 0, 0);
    coins.forEach((c) => { c.taken = false; c.mesh.visible = true; });
  };
  reset();

  return {
    reset,
    update(dt, elapsed, input: Mp3DInput) {
      if (!winner) {
        if (input.p1.up || input.p1.right || input.p1Tap) v1 = Math.min(13.5, v1 + (input.p1Tap ? 3.2 : 12 * dt));
        if ((input.p1ActTap || input.p1.act) && y1 <= 0.01) { vy1 = 8.4; playFx('jump'); }

        if (input.vsBot) {
          botTimer -= dt;
          v2 = Math.min(10.6, v2 + 10.5 * dt);
          if (botTimer <= 0) {
            const nearH = hurdles.find((h) => h.laneX < 0 && h.z - z2 > 0.6 && h.z - z2 < 2.2);
            if (nearH && y2 <= 0.01) { vy2 = 8.2; botTimer = 0.45; }
          }
        } else {
          if (input.p2.up || input.p2.right || input.p2Tap) v2 = Math.min(13.5, v2 + (input.p2Tap ? 3.2 : 12 * dt));
          if ((input.p2ActTap || input.p2.act) && y2 <= 0.01) { vy2 = 8.4; playFx('jump'); }
        }

        v1 = Math.max(stun1 > 0 ? 1.5 : 3.2, v1 - 4.2 * dt);
        v2 = Math.max(stun2 > 0 ? 1.5 : 3.2, v2 - 4.2 * dt);
        if (stun1 > 0) stun1 -= dt;
        if (stun2 > 0) stun2 -= dt;

        z1 += v1 * dt;
        z2 += v2 * dt;
        vy1 -= 21 * dt; y1 += vy1 * dt; if (y1 < 0) { y1 = 0; vy1 = 0; }
        vy2 -= 21 * dt; y2 += vy2 * dt; if (y2 < 0) { y2 = 0; vy2 = 0; }

        for (const h of hurdles) {
          if (h.laneX > 0 && Math.abs(z1 - h.z) < 0.42 && y1 < 0.72 && stun1 <= 0) {
            v1 = 2.0; stun1 = 0.55; playFx('miss');
          }
          if (h.laneX < 0 && Math.abs(z2 - h.z) < 0.42 && y2 < 0.72 && stun2 <= 0) {
            v2 = 2.0; stun2 = 0.55; playFx('miss');
          }
        }
        for (const c of coins) {
          c.mesh.rotation.z = elapsed * 2.8;
          if (c.taken) continue;
          if (c.laneX > 0 && Math.abs(z1 - c.z) < 0.9 && Math.abs(y1 - 0.8) < 1.2) {
            c.taken = true; c.mesh.visible = false; c1++; v1 = Math.min(14.5, v1 + 1.4); playFx('coin');
          } else if (c.laneX < 0 && Math.abs(z2 - c.z) < 0.9 && Math.abs(y2 - 0.8) < 1.2) {
            c.taken = true; c.mesh.visible = false; c2++; v2 = Math.min(14.5, v2 + 1.4); playFx('coin');
          }
        }

        if (z1 >= archZ) { winner = 'P1 (Xanh) về đích trước!'; playFx('win'); }
        else if (z2 >= archZ) { winner = `${input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)'} về đích trước!`; playFx('win'); }
      }

      p1.group.position.set(1.75, y1, z1);
      p2.group.position.set(-1.75, y2, z2);
      animateRun(p1, elapsed * (v1 * 1.15), Math.min(1, v1 / 9));
      animateRun(p2, elapsed * (v2 * 1.15), Math.min(1, v2 / 9));

      const leadZ = Math.max(z1, z2);
      camera.position.set(0, 6.2, leadZ - 10.5);
      camera.lookAt(0, 1.2, leadZ + 6.5);

      return {
        s1: c1,
        s2: c2,
        unit: 'xu',
        label1: `P1 ${Math.min(100, Math.round(z1))}m`,
        label2: `${input.vsBot ? 'Bot' : 'P2'} ${Math.min(100, Math.round(z2))}m`,
        status: winner ? winner : 'Đua tới vạch 100m!',
        winner,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 2. FISH: Câu Cá Đại Chiến 3D (Lake Fishing Duel)
 * ======================================================= */
export function buildFishGame(ctx: Mp3DBuildCtx): Mp3DInstance {
  const {scene, camera, renderer, playFx} = ctx;
  setSky(scene, 0x9cd2ea, 30, 88);

  const waterTex = makeWaterTexture(renderer, '#2287a3', '#8ae0f2');
  const lake = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 70),
    new THREE.MeshStandardMaterial({map: waterTex, roughness: 0.62, metalness: 0}),
  );
  lake.rotation.x = -Math.PI / 2;
  lake.position.y = -0.15;
  scene.add(lake);

  // Wooden pier
  const pierMat = new THREE.MeshStandardMaterial({color: 0x96673d, roughness: 0.8});
  const pier = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.35, 3.6), pierMat);
  pier.position.set(0, 0.3, -4.6);
  pier.receiveShadow = true;
  scene.add(pier);
  [-4.2, 0, 4.2].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.95, 8), pierMat);
    post.position.set(x, -0.35, -3.1);
    scene.add(post);
  });

  // Distant green island bank (placed cleanly behind all fish & bobbers)
  const bank = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 18, 2.0, 28),
    new THREE.MeshStandardMaterial({color: 0x6ba65c, roughness: 0.9}),
  );
  bank.position.set(0, -0.5, 25);
  scene.add(bank);
  [-8.5, -2.8, 3.2, 8.8].forEach((x, i) => {
    const tree = buildPineTree(0.95 + (i % 2) * 0.25);
    tree.position.set(x, 0.5, 14.5 + (i % 2) * 2.5);
    scene.add(tree);
  });

  // Two anglers + rods + bobbers (camera looks down +Z so +X is screen-left!)
  const a1 = buildCharacter(P1_HEX, P1_ACC, 1.0);
  a1.group.position.set(2.6, 0.48, -3.8);
  const a2 = buildCharacter(P2_HEX, P2_ACC, 1.0);
  a2.group.position.set(-2.6, 0.48, -3.8);
  scene.add(a1.group, a2.group);

  const makeRod = (color: number) => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.045, 3.0, 8),
      new THREE.MeshStandardMaterial({color, roughness: 0.45}),
    );
    pole.position.set(0, 1.5, 0);
    g.add(pole);
    const tip = new THREE.Object3D();
    tip.position.set(0, 3.0, 0);
    g.add(tip);
    g.rotation.x = 0.85;
    g.userData.tip = tip;
    return g;
  };
  const rod1 = makeRod(0x4a3423);
  rod1.position.set(2.2, 1.25, -3.3);
  const rod2 = makeRod(0x4a3423);
  rod2.position.set(-2.2, 1.25, -3.3);
  scene.add(rod1, rod2);

  const makeBobber = (hex: number) => {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshStandardMaterial({color: hex, roughness: 0.3}));
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.44, 20),
      new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.75, side: THREE.DoubleSide}),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.04;
    g.add(top, ring);
    g.userData.ring = ring;
    return g;
  };
  const bob1 = makeBobber(P1_HEX);
  const bob2 = makeBobber(P2_HEX);
  scene.add(bob1, bob2);

  // Fishing lines
  const lineMat = new THREE.LineBasicMaterial({color: 0xf4f4f0});
  const line1 = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), lineMat);
  const line2 = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), lineMat);
  scene.add(line1, line2);

  interface FishObj {
    mesh: THREE.Group;
    x: number;
    z: number;
    vx: number;
    pts: number;
    scale: number;
  }
  const fishes: FishObj[] = [];
  const spawnFish = (i: number): FishObj => {
    const roll = (i * 37) % 10;
    const isKing = roll === 0;
    const isGold = roll >= 1 && roll <= 3;
    const body = isKing ? 0x9b5de5 : isGold ? 0xf5b932 : 0xeb6c44;
    const fin = isKing ? 0xffd166 : isGold ? 0xfff0a5 : 0xf4c29a;
    const sc = isKing ? 1.45 : isGold ? 1.08 : 0.88;
    const mesh = buildFish(body, fin, sc);
    const x = -7 + (i % 5) * 3.4;
    const z = 0.6 + Math.floor(i / 5) * 3.2;
    const vx = (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 0.55);
    mesh.position.set(x, -0.05, z);
    mesh.rotation.y = vx > 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(mesh);
    return {mesh, x, z, vx, pts: isKing ? 5 : isGold ? 3 : 1, scale: sc};
  };
  for (let i = 0; i < 10; i++) fishes.push(spawnFish(i));

  let s1 = 0, s2 = 0, timer = 60;
  let bx1 = -2.4, bz1 = 2.8, bx2 = 2.4, bz2 = 2.8;
  let bite1: FishObj | null = null, bite2: FishObj | null = null;
  let biteTimer1 = 0, biteTimer2 = 0;
  let castCooldown1 = 0, castCooldown2 = 0;
  let winner: string | null = null;

  const reset = () => {
    s1 = 0; s2 = 0; timer = 60; winner = null;
    bx1 = 2.4; bz1 = 2.6; bx2 = -2.4; bz2 = 2.6;
    bite1 = null; bite2 = null; biteTimer1 = 0; biteTimer2 = 0;
    castCooldown1 = 0; castCooldown2 = 0;
  };
  reset();

  return {
    reset,
    update(dt, elapsed, input: Mp3DInput) {
      waterTex.offset.x = elapsed * 0.04;
      waterTex.offset.y = elapsed * 0.025;

      if (!winner) {
        timer = Math.max(0, timer - dt);
        if (castCooldown1 > 0) castCooldown1 -= dt;
        if (castCooldown2 > 0) castCooldown2 -= dt;

        // Move bobbers smoothly (camera faces +Z, so screen-left is +X)
        const bSpd = 5.6;
        if (input.p1.left) bx1 += bSpd * dt;
        if (input.p1.right) bx1 -= bSpd * dt;
        if (input.p1.up) bz1 += bSpd * dt;
        if (input.p1.down) bz1 -= bSpd * dt;
        bx1 = Math.max(-7.5, Math.min(7.5, bx1));
        bz1 = Math.max(-0.5, Math.min(7.8, bz1));

        if (input.vsBot) {
          // Bot steers toward closest high-value fish
          const target = bite2 ?? fishes.reduce((best, f) => {
            const d = Math.hypot(f.x - bx2, f.z - bz2) / f.pts;
            const bd = Math.hypot(best.x - bx2, best.z - bz2) / best.pts;
            return d < bd ? f : best;
          }, fishes[0]);
          const dx = target.x - bx2;
          const dz = target.z - bz2;
          const d = Math.hypot(dx, dz);
          if (d > 0.35 && !bite2) {
            bx2 += (dx / d) * 3.9 * dt;
            bz2 += (dz / d) * 3.9 * dt;
          }
          if (bite2 && biteTimer2 > 0.28) {
            s2 += bite2.pts;
            playFx('coin');
            bite2.x = -8 + Math.random() * 16;
            bite2.z = 0.8 + Math.random() * 6.5;
            bite2 = null;
            biteTimer2 = 0;
            castCooldown2 = 0.45;
          }
        } else {
          if (input.p2.left) bx2 += bSpd * dt;
          if (input.p2.right) bx2 -= bSpd * dt;
          if (input.p2.up) bz2 += bSpd * dt;
          if (input.p2.down) bz2 -= bSpd * dt;
          bx2 = Math.max(-7.5, Math.min(7.5, bx2));
          bz2 = Math.max(-0.5, Math.min(7.8, bz2));
        }

        // Update fish movement & detect bites
        for (const f of fishes) {
          f.x += f.vx * dt;
          if (f.x > 8.5 || f.x < -8.5) {
            f.vx = -f.vx;
            f.mesh.rotation.y = f.vx > 0 ? Math.PI / 2 : -Math.PI / 2;
          }
          f.mesh.position.set(f.x, -0.05 + Math.sin(elapsed * 3.5 + f.z) * 0.05, f.z);

          if (!bite1 && castCooldown1 <= 0 && Math.hypot(f.x - bx1, f.z - bz1) < 1.15) {
            bite1 = f; biteTimer1 = 0; playFx('pop');
          }
          if (!bite2 && castCooldown2 <= 0 && Math.hypot(f.x - bx2, f.z - bz2) < 1.15) {
            bite2 = f; biteTimer2 = 0;
          }
        }

        if (bite1) {
          biteTimer1 += dt;
          if (biteTimer1 > 1.35) { bite1 = null; biteTimer1 = 0; }
        }
        if (bite2) {
          biteTimer2 += dt;
          if (biteTimer2 > 1.35) { bite2 = null; biteTimer2 = 0; }
        }

        if (input.p1ActTap) {
          if (bite1) {
            s1 += bite1.pts; playFx('coin');
            bite1.x = -8 + Math.random() * 16;
            bite1.z = 0.8 + Math.random() * 6.5;
            bite1 = null; castCooldown1 = 0.35;
          } else {
            castCooldown1 = 0.2; playFx('tap');
          }
        }
        if (!input.vsBot && input.p2ActTap) {
          if (bite2) {
            s2 += bite2.pts; playFx('coin');
            bite2.x = -8 + Math.random() * 16;
            bite2.z = 0.8 + Math.random() * 6.5;
            bite2 = null; castCooldown2 = 0.35;
          } else {
            castCooldown2 = 0.2; playFx('tap');
          }
        }

        if (timer <= 0) {
          winner = s1 > s2 ? 'P1 (Xanh) thắng câu cá!' : s2 > s1 ? `${input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)'} thắng câu cá!` : 'Hòa nhau!';
          playFx('win');
        }
      }

      const bobY1 = bite1 ? -0.18 + Math.sin(elapsed * 26) * 0.14 : Math.sin(elapsed * 3) * 0.04;
      const bobY2 = bite2 ? -0.18 + Math.sin(elapsed * 26) * 0.14 : Math.sin(elapsed * 3 + 1.2) * 0.04;
      bob1.position.set(bx1, bobY1, bz1);
      bob2.position.set(bx2, bobY2, bz2);
      const r1 = bob1.userData.ring as THREE.Mesh;
      const r2 = bob2.userData.ring as THREE.Mesh;
      r1.scale.setScalar(bite1 ? 1.3 + Math.sin(elapsed * 18) * 0.5 : 0.85);
      r2.scale.setScalar(bite2 ? 1.3 + Math.sin(elapsed * 18) * 0.5 : 0.85);

      rod1.rotation.x = bite1 ? 0.58 + Math.sin(elapsed * 24) * 0.08 : 0.85;
      rod2.rotation.x = bite2 ? 0.58 + Math.sin(elapsed * 24) * 0.08 : 0.85;
      rod1.updateMatrixWorld(true);
      rod2.updateMatrixWorld(true);
      const t1 = new THREE.Vector3();
      const t2 = new THREE.Vector3();
      (rod1.userData.tip as THREE.Object3D).getWorldPosition(t1);
      (rod2.userData.tip as THREE.Object3D).getWorldPosition(t2);

      const pos1 = line1.geometry.attributes.position as THREE.BufferAttribute;
      pos1.setXYZ(0, t1.x, t1.y, t1.z);
      pos1.setXYZ(1, bx1, bobY1 + 0.12, bz1);
      pos1.needsUpdate = true;
      const pos2 = line2.geometry.attributes.position as THREE.BufferAttribute;
      pos2.setXYZ(0, t2.x, t2.y, t2.z);
      pos2.setXYZ(1, bx2, bobY2 + 0.12, bz2);
      pos2.needsUpdate = true;

      camera.position.set(0, 8.6, -8.8);
      camera.lookAt(0, 0.2, 3.6);

      return {
        s1,
        s2,
        unit: 'điểm',
        label1: bite1 ? 'P1 CÁ CẮN!' : 'P1 (Xanh)',
        label2: bite2 ? `${input.vsBot ? 'Bot' : 'P2'} CÁ CẮN!` : `${input.vsBot ? 'Bot' : 'P2'} (Đỏ)`,
        timer: Math.ceil(timer),
        status: winner ?? (bite1 ? 'Nhấn Space/F giật cần!' : 'Rê phao gần cá & nhấn giật'),
        winner,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 3. BOAT: Đua Thuyền Kayak 3D (River Boat Race)
 * ======================================================= */
export function buildBoatGame(ctx: Mp3DBuildCtx): Mp3DInstance {
  const {scene, camera, renderer, playFx} = ctx;
  setSky(scene, 0x99d0e8, 28, 95);

  const riverLen = 175;
  const waterTex = makeWaterTexture(renderer, '#1f8aa8', '#83dbf0');
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(14, riverLen + 30),
    new THREE.MeshStandardMaterial({map: waterTex, roughness: 0.62, metalness: 0}),
  );
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0, riverLen / 2);
  scene.add(river);

  const bankMat = new THREE.MeshStandardMaterial({color: 0x6ba65a, roughness: 0.88});
  [-22, 22].forEach((x) => {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(30, 1.4, riverLen + 40), bankMat);
    bank.position.set(x, 0.25, riverLen / 2);
    bank.receiveShadow = true;
    scene.add(bank);
  });
  for (let z = 6; z < riverLen + 15; z += 14) {
    const pL = buildPalmTree(0.95);
    pL.position.set(-9.5 - (z % 4), 0.9, z);
    const pR = buildPineTree(0.95);
    pR.position.set(9.5 + (z % 4), 0.9, z);
    scene.add(pL, pR);
  }

  // Finish banner
  const finishZ = 150;
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(14, 1.1, 0.22),
    new THREE.MeshStandardMaterial({map: makeCheckeredTexture(renderer), roughness: 0.5}),
  );
  banner.position.set(0, 3.8, finishZ);
  scene.add(banner);
  [-7, 7].forEach((x) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 4.4, 8), new THREE.MeshStandardMaterial({color: 0x8b5a34}));
    p.position.set(x, 2.2, finishZ);
    scene.add(p);
  });

  // Driftwood logs & boost stars
  const logs: {mesh: THREE.Mesh; x: number; z: number}[] = [];
  const stars: {mesh: THREE.Mesh; x: number; z: number; taken: boolean}[] = [];
  const logMat = new THREE.MeshStandardMaterial({color: 0x7c502b, roughness: 0.85});
  const starMat = new THREE.MeshStandardMaterial({color: 0xf7c331, emissive: 0xd99b26, emissiveIntensity: 0.3, roughness: 0.2, metalness: 0.7});
  for (let z = 18; z < finishZ - 8; z += 11) {
    const lx = ((z * 37) % 10) - 5;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 2.8, 10), logMat);
    log.rotation.z = Math.PI / 2;
    log.position.set(lx, 0.2, z);
    scene.add(log);
    logs.push({mesh: log, x: lx, z});

    const sx = lx > 0 ? lx - 4.2 : lx + 4.2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), starMat);
    star.position.set(Math.max(-5, Math.min(5, sx)), 0.7, z + 5);
    scene.add(star);
    stars.push({mesh: star, x: star.position.x, z: z + 5, taken: false});
  }

  const b1 = buildBoat(P1_HEX, P1_ACC);
  const b2 = buildBoat(P2_HEX, P2_ACC);
  scene.add(b1, b2);

  let x1 = 2.8, z1 = 0, v1 = 6, hitCd1 = 0;
  let x2 = -2.8, z2 = 0, v2 = 6, hitCd2 = 0;
  let winner: string | null = null;

  const reset = () => {
    x1 = 2.8; z1 = 0; v1 = 6; hitCd1 = 0;
    x2 = -2.8; z2 = 0; v2 = 6; hitCd2 = 0;
    winner = null;
    stars.forEach((s) => { s.taken = false; s.mesh.visible = true; });
  };
  reset();

  return {
    reset,
    update(dt, elapsed, input: Mp3DInput) {
      waterTex.offset.y = -elapsed * 0.45;

      if (!winner) {
        if (hitCd1 > 0) hitCd1 -= dt;
        if (hitCd2 > 0) hitCd2 -= dt;
        const steer = 7.2;
        if (input.p1.left) x1 += steer * dt;
        if (input.p1.right) x1 -= steer * dt;
        if (input.p1.up || input.p1.act || input.p1Tap) v1 = Math.min(18, v1 + (input.p1Tap ? 2.5 : 9 * dt));
        v1 = Math.max(7.2, v1 - 3.6 * dt);

        if (input.vsBot) {
          v2 = Math.min(12.2, v2 + 6 * dt);
          const nearLog = logs.find((l) => l.z > z2 && l.z - z2 < 8 && Math.abs(l.x - x2) < 2.2);
          if (nearLog) x2 += (x2 < nearLog.x ? -5.8 : 5.8) * dt;
        } else {
          if (input.p2.left) x2 += steer * dt;
          if (input.p2.right) x2 -= steer * dt;
          if (input.p2.up || input.p2.act || input.p2Tap) v2 = Math.min(18, v2 + (input.p2Tap ? 2.5 : 9 * dt));
          v2 = Math.max(7.2, v2 - 3.6 * dt);
        }

        x1 = Math.max(-5.6, Math.min(5.6, x1));
        x2 = Math.max(-5.6, Math.min(5.6, x2));
        z1 += v1 * dt;
        z2 += v2 * dt;

        for (const l of logs) {
          if (hitCd1 <= 0 && Math.abs(z1 - l.z) < 1.1 && Math.abs(x1 - l.x) < 1.7) { v1 = 3.5; hitCd1 = 0.55; playFx('miss'); }
          if (hitCd2 <= 0 && Math.abs(z2 - l.z) < 1.1 && Math.abs(x2 - l.x) < 1.7) { v2 = 3.5; hitCd2 = 0.55; playFx('miss'); }
        }
        for (const s of stars) {
          s.mesh.rotation.y = elapsed * 2.5;
          if (s.taken) continue;
          if (Math.hypot(x1 - s.x, z1 - s.z) < 1.55) { s.taken = true; s.mesh.visible = false; v1 = 19; playFx('coin'); }
          else if (Math.hypot(x2 - s.x, z2 - s.z) < 1.55) { s.taken = true; s.mesh.visible = false; v2 = 19; playFx('coin'); }
        }

        if (z1 >= finishZ) { winner = 'P1 (Xanh) về đích trước!'; playFx('win'); }
        else if (z2 >= finishZ) { winner = `${input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)'} về đích trước!`; playFx('win'); }
      }

      b1.position.set(x1, Math.sin(elapsed * 4) * 0.08, z1);
      b2.position.set(x2, Math.sin(elapsed * 4 + 1) * 0.08, z2);
      b1.rotation.z = Math.sin(elapsed * 5) * 0.04;
      b2.rotation.z = Math.sin(elapsed * 5 + 1) * 0.04;

      const lead = Math.max(z1, z2);
      camera.position.set(0, 8.2, lead - 12);
      camera.lookAt(0, 0.5, lead + 9);

      return {
        s1: Math.min(finishZ, Math.round(z1)),
        s2: Math.min(finishZ, Math.round(z2)),
        unit: 'm',
        label1: 'P1 (Xanh)',
        label2: input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)',
        status: winner ?? 'Lách khúc gỗ, ăn sao bứt tốc!',
        winner,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 4. KART: Đua Xe Mini Kart 3D (Coastal Oval Circuit)
 * ======================================================= */
export function buildKartGame(ctx: Mp3DBuildCtx): Mp3DInstance {
  const {scene, camera, renderer, playFx} = ctx;
  setSky(scene, 0x98cfeb, 32, 110);

  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({color: 0x67a65c, roughness: 0.9}),
  );
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  scene.add(grass);

  // Outer oval road
  const roadTex = makeAsphaltTexture(renderer);
  const roadOuter = new THREE.Mesh(
    new THREE.RingGeometry(11.5, 19.5, 48),
    new THREE.MeshStandardMaterial({map: roadTex, roughness: 0.8}),
  );
  roadOuter.rotation.x = -Math.PI / 2;
  roadOuter.position.y = 0.03;
  roadOuter.receiveShadow = true;
  scene.add(roadOuter);

  // Red/white curbs
  for (let i = 0; i < 36; i++) {
    const ang = (i / 36) * Math.PI * 2;
    const mat = new THREE.MeshStandardMaterial({color: i % 2 === 0 ? 0xe04626 : 0xf4efe4, roughness: 0.6});
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.9), mat);
    inner.position.set(Math.cos(ang) * 11.2, 0.12, Math.sin(ang) * 11.2);
    const outer = inner.clone();
    outer.position.set(Math.cos(ang) * 19.8, 0.12, Math.sin(ang) * 19.8);
    scene.add(inner, outer);
  }
  // Checkered start line
  const startLine = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 1.8),
    new THREE.MeshStandardMaterial({map: makeCheckeredTexture(renderer), roughness: 0.5}),
  );
  startLine.rotation.x = -Math.PI / 2;
  startLine.position.set(15.5, 0.05, 0);
  scene.add(startLine);

  // Infield palm trees
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = buildPalmTree(1.05);
    p.position.set(Math.cos(a) * 6.5, 0, Math.sin(a) * 6.5);
    scene.add(p);
  }

  // Turbo pads (offset from checkered start line at angle 0)
  const padMat = new THREE.MeshStandardMaterial({color: 0xf7c331, emissive: 0xd98a1c, emissiveIntensity: 0.45});
  const pads = [Math.PI * 0.42, Math.PI * 1.05, Math.PI * 1.65].map((ang) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.8), padMat);
    m.position.set(Math.cos(ang) * 15.5, 0.05, Math.sin(ang) * 15.5);
    m.rotation.y = -ang;
    scene.add(m);
    return {ang};
  });

  const k1 = buildKart(P1_HEX, P1_ACC);
  const k2 = buildKart(P2_HEX, P2_ACC);
  scene.add(k1.group, k2.group);

  let a1 = 0.05, r1 = 14.0, w1 = 0, lap1 = 1, padCd1 = 0;
  let a2 = 0.05, r2 = 17.0, w2 = 0, lap2 = 1;
  let winner: string | null = null;
  const maxLaps = 3;

  const reset = () => {
    a1 = 0; r1 = 14.0; w1 = 0; lap1 = 1; padCd1 = 0;
    a2 = 0; r2 = 17.0; w2 = 0; lap2 = 1;
    winner = null;
  };
  reset();

  return {
    reset,
    update(dt, _elapsed, input: Mp3DInput) {
      if (!winner) {
        if (padCd1 > 0) padCd1 -= dt;
        // P1
        if (input.p1.up || input.p1.act) w1 = Math.min(1.25, w1 + 0.9 * dt);
        else if (input.p1.down) w1 = Math.max(-0.3, w1 - 1.2 * dt);
        else w1 = Math.max(0.28, w1 - 0.55 * dt);
        if (input.p1.left) r1 -= 6.5 * dt;
        if (input.p1.right) r1 += 6.5 * dt;

        // P2 / Bot
        if (input.vsBot) {
          w2 = Math.min(0.82, w2 + 0.65 * dt);
          r2 += Math.sin(a2 * 2) * 0.6 * dt;
        } else {
          if (input.p2.up || input.p2.act) w2 = Math.min(1.25, w2 + 0.9 * dt);
          else if (input.p2.down) w2 = Math.max(-0.3, w2 - 1.2 * dt);
          else w2 = Math.max(0.28, w2 - 0.55 * dt);
          if (input.p2.left) r2 -= 6.5 * dt;
          if (input.p2.right) r2 += 6.5 * dt;
        }

        r1 = Math.max(12.2, Math.min(18.8, r1));
        r2 = Math.max(12.2, Math.min(18.8, r2));

        // Turbo boost pads
        const tau = Math.PI * 2;
        const wa1 = ((a1 % tau) + tau) % tau;
        const wa2 = ((a2 % tau) + tau) % tau;
        for (const p of pads) {
          if (Math.abs(wa1 - p.ang) < 0.14) {
            w1 = Math.max(w1, 1.38);
            if (padCd1 <= 0) { playFx('tap'); padCd1 = 0.6; }
          }
          if (Math.abs(wa2 - p.ang) < 0.14) { w2 = Math.max(w2, 1.38); }
        }

        const prev1 = Math.floor(a1 / (Math.PI * 2));
        const prev2 = Math.floor(a2 / (Math.PI * 2));
        a1 += w1 * dt;
        a2 += w2 * dt;
        if (Math.floor(a1 / (Math.PI * 2)) > prev1) { lap1++; playFx('coin'); }
        if (Math.floor(a2 / (Math.PI * 2)) > prev2) { lap2++; playFx('coin'); }

        if (lap1 > maxLaps) { winner = 'P1 (Xanh) vô địch!'; playFx('win'); }
        else if (lap2 > maxLaps) { winner = `${input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)'} vô địch!`; playFx('win'); }
      }

      k1.group.position.set(Math.cos(a1) * r1, 0, Math.sin(a1) * r1);
      k1.group.rotation.y = -a1 + Math.PI / 2;
      k2.group.position.set(Math.cos(a2) * r2, 0, Math.sin(a2) * r2);
      k2.group.rotation.y = -a2 + Math.PI / 2;
      k1.wheels.forEach((wh) => { wh.rotation.x += w1 * 12 * dt; });
      k2.wheels.forEach((wh) => { wh.rotation.x += w2 * 12 * dt; });

      camera.position.set(0, 26, 29);
      camera.lookAt(0, 0, 0);

      return {
        s1: Math.min(maxLaps, lap1),
        s2: Math.min(maxLaps, lap2),
        unit: 'vòng',
        label1: `P1 Vòng ${Math.min(maxLaps, lap1)}/${maxLaps}`,
        label2: `${input.vsBot ? 'Bot' : 'P2'} Vòng ${Math.min(maxLaps, lap2)}/${maxLaps}`,
        status: winner ?? 'Đua 3 vòng, cán thảm vàng tăng tốc!',
        winner,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 5. SUMO: Đấu Đẩy Sumo 3D (Sky Island Push Duel)
 * ======================================================= */
export function buildSumoGame(ctx: Mp3DBuildCtx): Mp3DInstance {
  const {scene, camera, playFx} = ctx;
  setSky(scene, 0x9cd1ea, 22, 70);

  const arenaR = 6.2;
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(arenaR, arenaR - 0.8, 1.4, 32),
    new THREE.MeshStandardMaterial({color: 0xd9b37c, roughness: 0.78}),
  );
  ring.position.y = -0.7;
  ring.receiveShadow = true;
  scene.add(ring);

  const rope = new THREE.Mesh(
    new THREE.TorusGeometry(arenaR - 0.25, 0.16, 10, 48),
    new THREE.MeshStandardMaterial({color: 0xc93a24, roughness: 0.65}),
  );
  rope.rotation.x = Math.PI / 2;
  rope.position.y = 0.06;
  scene.add(rope);

  for (let i = 0; i < 6; i++) {
    const cl = buildCloud(1.6 + (i % 3) * 0.4);
    cl.position.set(-14 + i * 5.5, -3.5 - (i % 2) * 1.4, -10 + (i % 3) * 10);
    scene.add(cl);
  }

  const p1 = buildCharacter(P1_HEX, P1_ACC, 1.15, true);
  const p2 = buildCharacter(P2_HEX, P2_ACC, 1.15, true);
  scene.add(p1.group, p2.group);

  let x1 = -2.4, z1 = 0, vx1 = 0, vz1 = 0, y1 = 0;
  let x2 = 2.4, z2 = 0, vx2 = 0, vz2 = 0, y2 = 0;
  let s1 = 0, s2 = 0, cd1 = 0, cd2 = 0;
  let winner: string | null = null;
  let roundPause = 0;

  const resetRound = () => {
    x1 = -2.5; z1 = 0; vx1 = 0; vz1 = 0; y1 = 0;
    x2 = 2.5; z2 = 0; vx2 = 0; vz2 = 0; y2 = 0;
    cd1 = 0; cd2 = 0; roundPause = 0;
  };
  const reset = () => { s1 = 0; s2 = 0; winner = null; resetRound(); };
  reset();

  return {
    reset,
    update(dt, elapsed, input: Mp3DInput) {
      if (!winner) {
        if (roundPause > 0) {
          roundPause -= dt;
          if (roundPause <= 0) resetRound();
        } else {
          if (cd1 > 0) cd1 -= dt;
          if (cd2 > 0) cd2 -= dt;
          const acc = 17;
          if (input.p1.left) vx1 -= acc * dt;
          if (input.p1.right) vx1 += acc * dt;
          if (input.p1.up) vz1 -= acc * dt;
          if (input.p1.down) vz1 += acc * dt;
          if (input.p1ActTap && cd1 <= 0) {
            const dx = x2 - x1, dz = z2 - z1, d = Math.hypot(dx, dz) || 1;
            vx1 += (dx / d) * 11; vz1 += (dz / d) * 11; cd1 = 0.9; playFx('jump');
          }

          if (input.vsBot) {
            const dx = x1 - x2, dz = z1 - z2, d = Math.hypot(dx, dz) || 1;
            vx2 += (dx / d) * 12.2 * dt;
            vz2 += (dz / d) * 12.2 * dt;
            if (d < 3.6 && cd2 <= 0) { vx2 += (dx / d) * 9.5; vz2 += (dz / d) * 9.5; cd2 = 1.4; }
          } else {
            if (input.p2.left) vx2 -= acc * dt;
            if (input.p2.right) vx2 += acc * dt;
            if (input.p2.up) vz2 -= acc * dt;
            if (input.p2.down) vz2 += acc * dt;
            if (input.p2ActTap && cd2 <= 0) {
              const dx = x1 - x2, dz = z1 - z2, d = Math.hypot(dx, dz) || 1;
              vx2 += (dx / d) * 11; vz2 += (dz / d) * 11; cd2 = 0.9; playFx('jump');
            }
          }

          vx1 *= Math.pow(0.25, dt); vz1 *= Math.pow(0.25, dt);
          vx2 *= Math.pow(0.25, dt); vz2 *= Math.pow(0.25, dt);
          x1 += vx1 * dt; z1 += vz1 * dt;
          x2 += vx2 * dt; z2 += vz2 * dt;

          // Sumo bump collision
          const dx = x2 - x1, dz = z2 - z1, dist = Math.hypot(dx, dz);
          if (dist < 1.35 && dist > 0.001) {
            const nx = dx / dist, nz = dz / dist;
            const overlap = 1.35 - dist;
            x1 -= nx * overlap * 0.5; z1 -= nz * overlap * 0.5;
            x2 += nx * overlap * 0.5; z2 += nz * overlap * 0.5;
            const rel = (vx1 - vx2) * nx + (vz1 - vz2) * nz;
            if (rel > 0) {
              const imp = Math.max(4.5, rel * 1.4);
              vx1 -= nx * imp; vz1 -= nz * imp;
              vx2 += nx * imp; vz2 += nz * imp;
              playFx('pop');
            }
          }

          if (Math.hypot(x1, z1) > arenaR + 0.35) {
            s2++; playFx('miss');
            if (s2 >= 3) { winner = `${input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)'} vô địch Sumo!`; playFx('win'); }
            else roundPause = 0.75;
          } else if (Math.hypot(x2, z2) > arenaR + 0.35) {
            s1++; playFx('coin');
            if (s1 >= 3) { winner = 'P1 (Xanh) vô địch Sumo!'; playFx('win'); }
            else roundPause = 0.75;
          }
        }
      }

      if (Math.hypot(x1, z1) > arenaR) y1 -= 14 * dt;
      if (Math.hypot(x2, z2) > arenaR) y2 -= 14 * dt;
      p1.group.position.set(x1, y1, z1);
      p2.group.position.set(x2, y2, z2);
      p1.group.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      p2.group.rotation.y = Math.atan2(x1 - x2, z1 - z2);
      animateRun(p1, elapsed * 8, Math.min(0.85, Math.hypot(vx1, vz1) / 6));
      animateRun(p2, elapsed * 8, Math.min(0.85, Math.hypot(vx2, vz2) / 6));

      camera.position.set(0, 9.5, 11.8);
      camera.lookAt(0, 0.2, 0);

      return {
        s1,
        s2,
        unit: 'hiệp',
        label1: 'P1 (Xanh)',
        label2: input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)',
        status: winner ?? 'Đẩy đối thủ khỏi vòng (3 hiệp)!',
        winner,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 6. SOCCER: Đá Bóng Bàn 3D (Turf Soccer 2P)
 * ======================================================= */
export function buildSoccerGame(ctx: Mp3DBuildCtx): Mp3DInstance {
  const {scene, camera, renderer, playFx} = ctx;
  setSky(scene, 0x99d1ec, 28, 85);

  const pitchW = 16, pitchH = 10;
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(pitchW, pitchH),
    new THREE.MeshStandardMaterial({map: makePitchTexture(renderer), roughness: 0.78}),
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.receiveShadow = true;
  scene.add(pitch);

  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 60),
    new THREE.MeshStandardMaterial({color: 0x3b7a42, roughness: 0.92}),
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  scene.add(outerGround);

  // Goals
  const postMat = new THREE.MeshStandardMaterial({color: 0xfaf8f2, roughness: 0.4, metalness: 0.3});
  [-pitchW / 2, pitchW / 2].forEach((gx) => {
    const dir = gx < 0 ? -1 : 1;
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 8), postMat);
    p1.position.set(gx, 1.1, -2.0);
    const p2 = p1.clone();
    p2.position.z = 2.0;
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.1, 8), postMat);
    cross.rotation.x = Math.PI / 2;
    cross.position.set(gx, 2.2, 0);
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.2, 4.0),
      new THREE.MeshStandardMaterial({color: 0xfaf8f2, transparent: true, opacity: 0.22, wireframe: true}),
    );
    back.position.set(gx + dir * 0.55, 1.1, 0);
    scene.add(p1, p2, cross, back);
  });

  // Ball
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 18, 16),
    new THREE.MeshStandardMaterial({color: 0xfaf8f2, roughness: 0.35, metalness: 0.08}),
  );
  ball.castShadow = true;
  scene.add(ball);

  const p1 = buildCharacter(P1_HEX, P1_ACC, 0.95);
  const p2 = buildCharacter(P2_HEX, P2_ACC, 0.95);
  scene.add(p1.group, p2.group);

  let x1 = -4.5, z1 = 0, x2 = 4.5, z2 = 0;
  let bx = 0, bz = 0, bvx = 0, bvz = 0;
  let s1 = 0, s2 = 0, pause = 0, kickSfxCd = 0;
  let winner: string | null = null;

  const resetKickoff = () => {
    x1 = -4.5; z1 = 0; x2 = 4.5; z2 = 0;
    bx = 0; bz = 0; bvx = 0; bvz = 0; pause = 0; kickSfxCd = 0;
  };
  const reset = () => { s1 = 0; s2 = 0; winner = null; resetKickoff(); };
  reset();

  return {
    reset,
    update(dt, elapsed, input: Mp3DInput) {
      if (!winner) {
        if (kickSfxCd > 0) kickSfxCd -= dt;
        if (pause > 0) {
          pause -= dt;
          if (pause <= 0) resetKickoff();
        } else {
          const spd = 7.4;
          let mx1 = 0, mz1 = 0;
          if (input.p1.left) mx1 -= 1;
          if (input.p1.right) mx1 += 1;
          if (input.p1.up) mz1 -= 1;
          if (input.p1.down) mz1 += 1;
          x1 = Math.max(-7.3, Math.min(7.3, x1 + mx1 * spd * dt));
          z1 = Math.max(-4.4, Math.min(4.4, z1 + mz1 * spd * dt));

          let mx2 = 0, mz2 = 0;
          if (input.vsBot) {
            const tx = bx + 0.6;
            const tz = bz;
            mx2 = Math.sign(tx - x2) * (Math.abs(tx - x2) > 0.25 ? 0.78 : 0);
            mz2 = Math.sign(tz - z2) * (Math.abs(tz - z2) > 0.25 ? 0.78 : 0);
          } else {
            if (input.p2.left) mx2 -= 1;
            if (input.p2.right) mx2 += 1;
            if (input.p2.up) mz2 -= 1;
            if (input.p2.down) mz2 += 1;
          }
          x2 = Math.max(-7.3, Math.min(7.3, x2 + mx2 * spd * dt));
          z2 = Math.max(-4.4, Math.min(4.4, z2 + mz2 * spd * dt));

          const kickBall = (px: number, pz: number, power: number) => {
            const dx = bx - px, dz = bz - pz, d = Math.hypot(dx, dz);
            if (d < 1.1 && d > 0.001) {
              bvx = (dx / d) * power;
              bvz = (dz / d) * power;
              if (kickSfxCd <= 0) { playFx('pop'); kickSfxCd = 0.18; }
            }
          };
          kickBall(x1, z1, input.p1.act || input.p1ActTap ? 15.5 : 8.5);
          kickBall(x2, z2, input.p2.act || input.p2ActTap ? 15.5 : 8.5);

          bx += bvx * dt;
          bz += bvz * dt;
          bvx *= Math.pow(0.45, dt);
          bvz *= Math.pow(0.45, dt);

          if (bz > 4.6 || bz < -4.6) { bvz = -bvz * 0.85; bz = Math.max(-4.6, Math.min(4.6, bz)); }
          if (Math.abs(bz) < 2.0) {
            if (bx > pitchW / 2 + 0.3) {
              s1++; playFx('coin');
              if (s1 >= 5) { winner = 'P1 (Xanh) thắng trận!'; playFx('win'); }
              else pause = 0.85;
            } else if (bx < -pitchW / 2 - 0.3) {
              s2++; playFx('coin');
              if (s2 >= 5) { winner = `${input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)'} thắng trận!`; playFx('win'); }
              else pause = 0.85;
            }
          } else if (Math.abs(bx) > pitchW / 2 - 0.4) {
            bvx = -bvx * 0.85;
            bx = Math.max(-pitchW / 2 + 0.4, Math.min(pitchW / 2 - 0.4, bx));
          }

          animateRun(p1, elapsed * 10, mx1 || mz1 ? 0.85 : 0.1);
          animateRun(p2, elapsed * 10, mx2 || mz2 ? 0.85 : 0.1);
        }
      }

      p1.group.position.set(x1, 0, z1);
      p1.group.rotation.y = Math.atan2(bx - x1, bz - z1);
      p2.group.position.set(x2, 0, z2);
      p2.group.rotation.y = Math.atan2(bx - x2, bz - z2);
      ball.position.set(bx, 0.42, bz);
      ball.rotation.z -= bvx * dt * 1.4;
      ball.rotation.x += bvz * dt * 1.4;

      camera.position.set(0, 12.2, 11.4);
      camera.lookAt(0, 0, 0);

      return {
        s1,
        s2,
        unit: 'bàn',
        label1: 'P1 (Xanh)',
        label2: input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)',
        status: winner ?? 'Ai ghi 5 bàn trước thắng!',
        winner,
        finished: Boolean(winner),
      };
    },
  };
}
