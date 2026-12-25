import * as THREE from 'three';
import {
  buildCharacter,
  buildCloud,
  buildPalmTree,
  buildPineTree,
  buildTank,
  makeCheckeredTexture,
  makeWaterTexture,
} from './models';
import {animateRun, P1_ACC, P1_HEX, P2_ACC, P2_HEX} from './types';
import type {Mp3DBuildCtx, Mp3DInput, Mp3DInstance} from './types';

function setSky(scene: THREE.Scene, bgHex: number, near = 24, far = 80) {
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.Fog(bgHex, near, far);
}

/* =========================================================
 * 7. TUG: Kéo Co Sức Mạnh 3D (Festival Tug of War)
 * ======================================================= */
export function buildTugGame(ctx: Mp3DBuildCtx): Mp3DInstance {
  const {scene, camera, playFx} = ctx;
  setSky(scene, 0x9cd1ea, 24, 72);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 60),
    new THREE.MeshStandardMaterial({color: 0x71ab5d, roughness: 0.9}),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Chalk center line & zone markers
  const lineMat = new THREE.MeshBasicMaterial({color: 0xfaf8f2});
  [0, -3.4, 3.4].forEach((x, i) => {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(i === 0 ? 0.22 : 0.14, 7.5), lineMat);
    ln.rotation.x = -Math.PI / 2;
    ln.position.set(x, 0.02, 0);
    scene.add(ln);
  });
  for (let i = -3; i <= 3; i++) {
    const t = buildPineTree(0.9 + (Math.abs(i) % 2) * 0.2);
    t.position.set(i * 4.5, 0, -9 - (Math.abs(i) % 2) * 2);
    scene.add(t);
  }

  // Rope & red ribbon
  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 13, 10),
    new THREE.MeshStandardMaterial({color: 0xc29a5b, roughness: 0.85}),
  );
  rope.rotation.z = Math.PI / 2;
  rope.position.y = 0.85;
  scene.add(rope);

  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.65, 0.18),
    new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.45}),
  );
  ribbon.position.set(0, 0.65, 0);
  scene.add(ribbon);

  const p1 = buildCharacter(P1_HEX, P1_ACC, 1.15);
  const p2 = buildCharacter(P2_HEX, P2_ACC, 1.15);
  p1.group.rotation.y = Math.PI / 2;
  p2.group.rotation.y = -Math.PI / 2;
  scene.add(p1.group, p2.group);

  let ropeX = 0, vel = 0, s1 = 0, s2 = 0, pause = 0, botTick = 0;
  let winner: string | null = null;

  const resetRound = () => { ropeX = 0; vel = 0; pause = 0; };
  const reset = () => { s1 = 0; s2 = 0; winner = null; resetRound(); };
  reset();

  return {
    reset,
    update(dt, elapsed, input: Mp3DInput) {
      if (!winner) {
        if (pause > 0) {
          pause -= dt;
          if (pause <= 0) resetRound();
        } else {
          if (input.p1ActTap || input.p1Tap) { vel -= 2.4; playFx('tap'); }
          if (input.vsBot) {
            botTick -= dt;
            if (botTick <= 0) {
              vel += 1.65;
              botTick = 0.24 + Math.random() * 0.1;
            }
          } else if (input.p2ActTap || input.p2Tap) {
            vel += 2.4; playFx('tap');
          }

          vel *= Math.pow(0.14, dt);
          ropeX += vel * dt;

          if (ropeX <= -3.4) {
            s1++; playFx('coin');
            if (s1 >= 3) { winner = 'P1 (Xanh) vô địch kéo co!'; playFx('win'); }
            else pause = 0.85;
          } else if (ropeX >= 3.4) {
            s2++; playFx('miss');
            if (s2 >= 3) { winner = `${input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)'} vô địch kéo co!`; playFx('win'); }
            else pause = 0.85;
          }
        }
      }

      rope.position.x = ropeX;
      ribbon.position.x = ropeX;
      ribbon.rotation.z = Math.sin(elapsed * 8) * 0.12;
      p1.group.position.set(ropeX - 3.6, 0, 0);
      p2.group.position.set(ropeX + 3.6, 0, 0);
      p1.body.rotation.z = 0.24;
      p2.body.rotation.z = -0.24;
      animateRun(p1, elapsed * 6, 0.35 + Math.min(0.6, Math.abs(vel) * 0.2));
      animateRun(p2, elapsed * 6 + 1, 0.35 + Math.min(0.6, Math.abs(vel) * 0.2));

      camera.position.set(0, 4.4, 11.4);
      camera.lookAt(0, 0.85, 0);

      return {
        s1,
        s2,
        unit: 'hiệp',
        label1: 'P1 (Xanh)',
        label2: input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)',
        status: winner ?? 'Nhấn nhanh Space/F vs Enter/L để kéo!',
        winner,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 8. SKI: Trượt Tuyết Slalom 3D (Alpine Ski Race)
 * ======================================================= */
export function buildSkiGame(ctx: Mp3DBuildCtx): Mp3DInstance {
  const {scene, camera, renderer, playFx} = ctx;
  setSky(scene, 0xbfe2f5, 26, 92);

  const courseLen = 155;
  const slope = new THREE.Mesh(
    new THREE.PlaneGeometry(18, courseLen + 40),
    new THREE.MeshStandardMaterial({color: 0xf4f8fc, roughness: 0.72}),
  );
  slope.rotation.x = -Math.PI / 2;
  slope.position.set(0, 0, courseLen / 2);
  slope.receiveShadow = true;
  scene.add(slope);

  const snowSide = new THREE.Mesh(
    new THREE.PlaneGeometry(90, courseLen + 60),
    new THREE.MeshStandardMaterial({color: 0xdceaf2, roughness: 0.82}),
  );
  snowSide.rotation.x = -Math.PI / 2;
  snowSide.position.set(0, -0.05, courseLen / 2);
  scene.add(snowSide);

  for (let z = 6; z < courseLen + 10; z += 11) {
    const tL = buildPineTree(0.95 + (z % 3) * 0.14, true);
    tL.position.set(-10.5 - (z % 3), 0, z);
    const tR = buildPineTree(0.95 + (z % 4) * 0.12, true);
    tR.position.set(10.5 + (z % 3), 0, z);
    scene.add(tL, tR);
  }

  // Finish arch
  const finishZ = 140;
  const arch = new THREE.Mesh(
    new THREE.BoxGeometry(16, 1.0, 0.2),
    new THREE.MeshStandardMaterial({map: makeCheckeredTexture(renderer), roughness: 0.5}),
  );
  arch.position.set(0, 3.8, finishZ);
  scene.add(arch);

  const gates: {x: number; z: number; hit1: boolean; hit2: boolean}[] = [];
  const pRed = new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.4});
  const pBlue = new THREE.MeshStandardMaterial({color: 0x2c6fa8, roughness: 0.4});
  let gateIdx = 0;
  for (let z = 16; z < finishZ - 10; z += 14) {
    const gx = ((z * 19) % 8) - 4;
    const gL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.4, 8), gateIdx % 2 === 0 ? pRed : pBlue);
    gL.position.set(gx - 2.3, 1.2, z);
    const gR = gL.clone();
    gR.position.x = gx + 2.3;
    scene.add(gL, gR);
    gates.push({x: gx, z, hit1: false, hit2: false});
    gateIdx++;
  }

  const p1 = buildCharacter(P1_HEX, P1_ACC, 1.0);
  const p2 = buildCharacter(P2_HEX, P2_ACC, 1.0);
  scene.add(p1.group, p2.group);

  // Attach skis
  const skiMat1 = new THREE.MeshStandardMaterial({color: P1_HEX, roughness: 0.3, metalness: 0.2});
  const skiMat2 = new THREE.MeshStandardMaterial({color: P2_HEX, roughness: 0.3, metalness: 0.2});
  [-0.2, 0.2].forEach((sx) => {
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 1.65), skiMat1);
    s1.position.set(sx, 0.03, 0.1);
    p1.group.add(s1);
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 1.65), skiMat2);
    s2.position.set(sx, 0.03, 0.1);
    p2.group.add(s2);
  });

  let x1 = 2.2, z1 = 0, v1 = 9, g1 = 0;
  let x2 = -2.2, z2 = 0, v2 = 9, g2 = 0;
  let winner: string | null = null;

  const reset = () => {
    x1 = 2.2; z1 = 0; v1 = 9; g1 = 0;
    x2 = -2.2; z2 = 0; v2 = 9; g2 = 0;
    winner = null;
    gates.forEach((g) => { g.hit1 = false; g.hit2 = false; });
  };
  reset();

  return {
    reset,
    update(dt, _elapsed, input: Mp3DInput) {
      if (!winner) {
        const steer = 8.4;
        let d1 = 0, d2 = 0;
        if (input.p1.left) d1 = 1;
        if (input.p1.right) d1 = -1;
        x1 = Math.max(-7.5, Math.min(7.5, x1 + d1 * steer * dt));
        v1 = Math.max(9.5, Math.min(18.5, v1 + (input.p1.act ? 5 : -1.8) * dt));

        if (input.vsBot) {
          const next = gates.find((g) => g.z > z2 - 0.5);
          if (next) d2 = Math.sign(next.x - x2) * (Math.abs(next.x - x2) > 0.35 ? 0.72 : 0);
          x2 = Math.max(-7.5, Math.min(7.5, x2 + d2 * steer * dt));
          v2 = Math.max(9.5, Math.min(14.5, v2 - 0.8 * dt));
        } else {
          if (input.p2.left) d2 = 1;
          if (input.p2.right) d2 = -1;
          x2 = Math.max(-7.5, Math.min(7.5, x2 + d2 * steer * dt));
          v2 = Math.max(9.5, Math.min(18.5, v2 + (input.p2.act ? 5 : -1.8) * dt));
        }

        z1 += v1 * dt;
        z2 += v2 * dt;
        p1.group.rotation.z = d1 * 0.2;
        p2.group.rotation.z = d2 * 0.2;

        for (const g of gates) {
          if (!g.hit1 && z1 >= g.z && Math.abs(x1 - g.x) < 2.3) { g.hit1 = true; g1++; v1 = Math.min(19, v1 + 2.8); playFx('coin'); }
          if (!g.hit2 && z2 >= g.z && Math.abs(x2 - g.x) < 2.3) { g.hit2 = true; g2++; v2 = Math.min(18, v2 + 2.2); }
        }

        if (z1 >= finishZ) { winner = 'P1 (Xanh) về đích trước!'; playFx('win'); }
        else if (z2 >= finishZ) { winner = `${input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)'} về đích trước!`; playFx('win'); }
      }

      p1.group.position.set(x1, 0, z1);
      p2.group.position.set(x2, 0, z2);
      const lead = Math.max(z1, z2);
      camera.position.set(0, 7.6, lead - 11.2);
      camera.lookAt(0, 0.5, lead + 9);

      return {
        s1: g1,
        s2: g2,
        unit: 'cổng',
        label1: `P1 ${Math.min(finishZ, Math.round(z1))}m`,
        label2: `${input.vsBot ? 'Bot' : 'P2'} ${Math.min(finishZ, Math.round(z2))}m`,
        status: winner ?? 'Lượn qua cổng cờ tăng tốc!',
        winner,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 9. COIN: Săn Xu Đảo Ngọc 3D (Treasure Island Dash)
 * ======================================================= */
export function buildCoinGame(ctx: Mp3DBuildCtx): Mp3DInstance {
  const {scene, camera, renderer, playFx} = ctx;
  setSky(scene, 0x99d1ec, 24, 78);

  const waterTex = makeWaterTexture(renderer, '#2294b0', '#89e2f2');
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.MeshStandardMaterial({map: waterTex, roughness: 0.62, metalness: 0}),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.35;
  scene.add(sea);

  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(8.6, 9.6, 0.9, 28),
    new THREE.MeshStandardMaterial({color: 0xe6cb94, roughness: 0.85}),
  );
  island.position.y = -0.45;
  island.receiveShadow = true;
  scene.add(island);

  const turf = new THREE.Mesh(
    new THREE.CylinderGeometry(6.8, 7.1, 0.14, 24),
    new THREE.MeshStandardMaterial({color: 0x6ea858, roughness: 0.9}),
  );
  turf.position.y = 0.02;
  turf.receiveShadow = true;
  scene.add(turf);

  [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
    const p = buildPalmTree(0.95);
    p.position.set(Math.cos(a) * 7.2, 0, Math.sin(a) * 7.2);
    scene.add(p);
  });

  const goldMat = new THREE.MeshStandardMaterial({color: 0xf7be2e, roughness: 0.22, metalness: 0.82});
  const gemMat = new THREE.MeshStandardMaterial({color: 0xe0466e, emissive: 0xb0284c, emissiveIntensity: 0.28, roughness: 0.18, metalness: 0.35});

  const coins = Array.from({length: 10}, (_, i) => {
    const isGem = i % 4 === 0;
    const mesh = new THREE.Mesh(
      isGem ? new THREE.OctahedronGeometry(0.45, 0) : new THREE.CylinderGeometry(0.38, 0.38, 0.12, 14),
      isGem ? gemMat : goldMat,
    );
    if (!isGem) mesh.rotation.x = Math.PI / 2;
    scene.add(mesh);
    return {mesh, x: 0, z: 0, pts: isGem ? 3 : 1};
  });

  const respawnCoin = (c: {mesh: THREE.Mesh; x: number; z: number}) => {
    const a = Math.random() * Math.PI * 2;
    const r = 1.2 + Math.random() * 5.2;
    c.x = Math.cos(a) * r;
    c.z = Math.sin(a) * r;
    c.mesh.position.set(c.x, 0.65, c.z);
  };

  const p1 = buildCharacter(P1_HEX, P1_ACC, 1.0);
  const p2 = buildCharacter(P2_HEX, P2_ACC, 1.0);
  scene.add(p1.group, p2.group);

  let x1 = -3, z1 = 0, x2 = 3, z2 = 0, s1 = 0, s2 = 0, timer = 60;
  let winner: string | null = null;

  const reset = () => {
    x1 = -3; z1 = 0; x2 = 3; z2 = 0; s1 = 0; s2 = 0; timer = 60; winner = null;
    coins.forEach(respawnCoin);
  };
  reset();

  return {
    reset,
    update(dt, elapsed, input: Mp3DInput) {
      waterTex.offset.x = elapsed * 0.04;
      if (!winner) {
        timer = Math.max(0, timer - dt);
        const spd1 = input.p1.act ? 10.5 : 7.0;
        const spd2 = input.p2.act ? 10.5 : 7.0;
        let mx1 = 0, mz1 = 0;
        if (input.p1.left) mx1 -= 1;
        if (input.p1.right) mx1 += 1;
        if (input.p1.up) mz1 -= 1;
        if (input.p1.down) mz1 += 1;
        x1 += mx1 * spd1 * dt; z1 += mz1 * spd1 * dt;

        let mx2 = 0, mz2 = 0;
        if (input.vsBot) {
          const target = coins.reduce((b, c) => {
            const d = Math.hypot(c.x - x2, c.z - z2) / c.pts;
            const bd = Math.hypot(b.x - x2, b.z - z2) / b.pts;
            return d < bd ? c : b;
          }, coins[0]);
          const dx = target.x - x2, dz = target.z - z2, d = Math.hypot(dx, dz) || 1;
          mx2 = dx / d; mz2 = dz / d;
          x2 += mx2 * 5.8 * dt; z2 += mz2 * 5.8 * dt;
        } else {
          if (input.p2.left) mx2 -= 1;
          if (input.p2.right) mx2 += 1;
          if (input.p2.up) mz2 -= 1;
          if (input.p2.down) mz2 += 1;
          x2 += mx2 * spd2 * dt; z2 += mz2 * spd2 * dt;
        }

        const clampR = (x: number, z: number): [number, number] => {
          const r = Math.hypot(x, z);
          return r > 7.4 ? [(x / r) * 7.4, (z / r) * 7.4] : [x, z];
        };
        [x1, z1] = clampR(x1, z1);
        [x2, z2] = clampR(x2, z2);

        for (const c of coins) {
          c.mesh.rotation.y = elapsed * 2.8;
          if (Math.hypot(x1 - c.x, z1 - c.z) < 1.05) { s1 += c.pts; playFx('coin'); respawnCoin(c); }
          else if (Math.hypot(x2 - c.x, z2 - c.z) < 1.05) { s2 += c.pts; respawnCoin(c); }
        }

        if (mx1 || mz1) p1.group.rotation.y = Math.atan2(mx1, mz1);
        if (mx2 || mz2) p2.group.rotation.y = Math.atan2(mx2, mz2);
        animateRun(p1, elapsed * 10, mx1 || mz1 ? 0.85 : 0.1);
        animateRun(p2, elapsed * 10, mx2 || mz2 ? 0.85 : 0.1);

        if (timer <= 0) {
          winner = s1 > s2 ? 'P1 (Xanh) giàu nhất đảo!' : s2 > s1 ? `${input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)'} giàu nhất đảo!` : 'Hòa nhau!';
          playFx('win');
        }
      }

      p1.group.position.set(x1, 0.08, z1);
      p2.group.position.set(x2, 0.08, z2);
      camera.position.set(0, 12.2, 12.6);
      camera.lookAt(0, 0, 0);

      return {
        s1,
        s2,
        unit: 'điểm',
        label1: 'P1 (Xanh)',
        label2: input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)',
        timer: Math.ceil(timer),
        status: winner ?? 'Nhặt xu vàng (+1) & hồng ngọc (+3)!',
        winner,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 10. VOLCANO: Sống Sót Đảo Đá 3D (Falling Stone Tiles)
 * ======================================================= */
export function buildVolcanoGame(ctx: Mp3DBuildCtx): Mp3DInstance {
  const {scene, camera, renderer, playFx} = ctx;
  setSky(scene, 0x9cd2eb, 22, 68);

  const waterTex = makeWaterTexture(renderer, '#1c85a3', '#7ad8f0');
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshStandardMaterial({map: waterTex, roughness: 0.64, metalness: 0}),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -2.2;
  scene.add(sea);

  interface Tile { mesh: THREE.Mesh; x: number; z: number; state: number; timer: number; }
  const tiles: Tile[] = [];
  const size = 6;
  const step = 1.85;
  for (let gx = 0; gx < size; gx++) {
    for (let gz = 0; gz < size; gz++) {
      const mat = new THREE.MeshStandardMaterial({color: (gx + gz) % 2 === 0 ? 0xcfd6cc : 0xbec8ba, roughness: 0.72});
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 1.8), mat);
      const x = (gx - (size - 1) / 2) * step;
      const z = (gz - (size - 1) / 2) * step;
      mesh.position.set(x, -0.28, z);
      mesh.receiveShadow = true;
      scene.add(mesh);
      tiles.push({mesh, x, z, state: 0, timer: 0});
    }
  }

  const p1 = buildCharacter(P1_HEX, P1_ACC, 0.95);
  const p2 = buildCharacter(P2_HEX, P2_ACC, 0.95);
  scene.add(p1.group, p2.group);

  let x1 = -2.775, y1 = 0, vy1 = 0, z1 = -0.925;
  let x2 = 2.775, y2 = 0, vy2 = 0, z2 = 0.925;
  let s1 = 0, s2 = 0, pause = 0;
  let winner: string | null = null;

  const resetRound = () => {
    x1 = -2.775; y1 = 0; vy1 = 0; z1 = -0.925;
    x2 = 2.775; y2 = 0; vy2 = 0; z2 = 0.925;
    pause = 0;
    tiles.forEach((t, i) => {
      t.state = 0; t.timer = 0;
      t.mesh.position.y = -0.28;
      (t.mesh.material as THREE.MeshStandardMaterial).color.setHex((Math.floor(i / size) + (i % size)) % 2 === 0 ? 0xcfd6cc : 0xbec8ba);
    });
  };
  const reset = () => { s1 = 0; s2 = 0; winner = null; resetRound(); };
  reset();

  const findTile = (x: number, z: number) =>
    tiles.find((t) => t.state < 2 && Math.abs(t.x - x) < 0.98 && Math.abs(t.z - z) < 0.98);

  return {
    reset,
    update(dt, elapsed, input: Mp3DInput) {
      waterTex.offset.x = elapsed * 0.04;
      if (!winner) {
        if (pause > 0) {
          pause -= dt;
          if (pause <= 0) resetRound();
        } else {
          const spd = 5.8;
          let mx1 = 0, mz1 = 0;
          if (input.p1.left) mx1 -= 1;
          if (input.p1.right) mx1 += 1;
          if (input.p1.up) mz1 -= 1;
          if (input.p1.down) mz1 += 1;
          x1 += mx1 * spd * dt; z1 += mz1 * spd * dt;
          if ((input.p1ActTap || input.p1.act) && Math.abs(y1) < 0.05) { vy1 = 7.4; playFx('jump'); }

          let mx2 = 0, mz2 = 0;
          if (input.vsBot) {
            const safe = tiles.filter((t) => t.state === 0);
            if (safe.length > 0) {
              const tgt = safe.reduce((b, t) =>
                Math.hypot(t.x - x2, t.z - z2) < Math.hypot(b.x - x2, b.z - z2) ? t : b, safe[0]);
              const dx = tgt.x - x2, dz = tgt.z - z2, d = Math.hypot(dx, dz) || 1;
              if (d > 0.35) { mx2 = dx / d; mz2 = dz / d; }
            }
            x2 += mx2 * 4.7 * dt; z2 += mz2 * 4.7 * dt;
          } else {
            if (input.p2.left) mx2 -= 1;
            if (input.p2.right) mx2 += 1;
            if (input.p2.up) mz2 -= 1;
            if (input.p2.down) mz2 += 1;
            x2 += mx2 * spd * dt; z2 += mz2 * spd * dt;
            if ((input.p2ActTap || input.p2.act) && Math.abs(y2) < 0.05) { vy2 = 7.4; playFx('jump'); }
          }

          // Vertical physics
          const t1 = findTile(x1, z1);
          const t2 = findTile(x2, z2);
          vy1 -= 20 * dt; y1 += vy1 * dt;
          vy2 -= 20 * dt; y2 += vy2 * dt;
          if (t1 && y1 <= 0 && vy1 <= 0 && y1 > -0.6) { y1 = 0; vy1 = 0; if (t1.state === 0) { t1.state = 1; t1.timer = 0.65; } }
          if (t2 && y2 <= 0 && vy2 <= 0 && y2 > -0.6) { y2 = 0; vy2 = 0; if (t2.state === 0) { t2.state = 1; t2.timer = 0.65; } }

          // Animate collapsing tiles
          for (const t of tiles) {
            if (t.state === 1) {
              t.timer -= dt;
              (t.mesh.material as THREE.MeshStandardMaterial).color.setHex(0xe07856);
              t.mesh.position.y = -0.28 + Math.sin(elapsed * 45) * 0.06;
              if (t.timer <= 0) { t.state = 2; playFx('tap'); }
            } else if (t.state === 2) {
              t.mesh.position.y -= 9 * dt;
            }
          }

          if (y1 < -2.2) {
            s2++; playFx('miss');
            if (s2 >= 3) { winner = `${input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)'} sống sót cuối cùng!`; playFx('win'); }
            else pause = 0.7;
          } else if (y2 < -2.2) {
            s1++; playFx('coin');
            if (s1 >= 3) { winner = 'P1 (Xanh) sống sót cuối cùng!'; playFx('win'); }
            else pause = 0.7;
          }

          animateRun(p1, elapsed * 10, mx1 || mz1 ? 0.8 : 0.1);
          animateRun(p2, elapsed * 10, mx2 || mz2 ? 0.8 : 0.1);
        }
      }

      p1.group.position.set(x1, y1, z1);
      p2.group.position.set(x2, y2, z2);
      camera.position.set(0, 12.2, 11.4);
      camera.lookAt(0, -0.5, 0);

      return {
        s1,
        s2,
        unit: 'hiệp',
        label1: 'P1 (Xanh)',
        label2: input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)',
        status: winner ?? 'Ô đá sẽ sụp sau khi giẫm — giữ vững!',
        winner,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 11. TANK: Đấu Tăng Đồi Cát 3D (Desert Tank Duel)
 * ======================================================= */
export function buildTankGame(ctx: Mp3DBuildCtx): Mp3DInstance {
  const {scene, camera, playFx} = ctx;
  setSky(scene, 0xe8cfb0, 26, 76);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 70),
    new THREE.MeshStandardMaterial({color: 0xd9b37c, roughness: 0.92}),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const halfW = 8.4, halfH = 6.2;
  const wallMat = new THREE.MeshStandardMaterial({color: 0xb07c52, roughness: 0.85});
  const addWall = (x: number, z: number, w: number, h: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, h), wallMat);
    m.position.set(x, 0.55, z);
    m.castShadow = true;
    scene.add(m);
  };
  addWall(0, -halfH, halfW * 2 + 0.6, 0.6);
  addWall(0, halfH, halfW * 2 + 0.6, 0.6);
  addWall(-halfW, 0, 0.6, halfH * 2);
  addWall(halfW, 0, 0.6, halfH * 2);
  // Center sandstone cover
  addWall(0, 0, 1.8, 3.0);

  const t1 = buildTank(P1_HEX, P1_ACC);
  const t2 = buildTank(P2_HEX, P2_ACC);
  scene.add(t1.group, t2.group);

  interface Bullet { mesh: THREE.Mesh; x: number; z: number; vx: number; vz: number; owner: 1 | 2; bounces: number; life: number; }
  const bullets: Bullet[] = [];
  const bGeo = new THREE.SphereGeometry(0.22, 10, 10);
  const bMat = new THREE.MeshStandardMaterial({color: 0x2a2926, roughness: 0.3, metalness: 0.6});

  let x1 = -5.5, z1 = 0, a1 = Math.PI / 2;
  let x2 = 5.5, z2 = 0, a2 = -Math.PI / 2;
  let s1 = 0, s2 = 0, cd1 = 0, cd2 = 0;
  let winner: string | null = null;

  const fire = (owner: 1 | 2, x: number, z: number, ang: number) => {
    const mesh = new THREE.Mesh(bGeo, bMat);
    mesh.position.set(x + Math.sin(ang) * 1.15, 0.65, z + Math.cos(ang) * 1.15);
    scene.add(mesh);
    bullets.push({mesh, x: mesh.position.x, z: mesh.position.z, vx: Math.sin(ang) * 12, vz: Math.cos(ang) * 12, owner, bounces: 0, life: 3.2});
    playFx('pop');
  };

  const reset = () => {
    x1 = -5.5; z1 = 0; a1 = Math.PI / 2;
    x2 = 5.5; z2 = 0; a2 = -Math.PI / 2;
    s1 = 0; s2 = 0; cd1 = 0; cd2 = 0; winner = null;
    while (bullets.length) {
      const b = bullets.pop()!;
      scene.remove(b.mesh);
    }
  };
  reset();

  return {
    reset,
    update(dt, _elapsed, input: Mp3DInput) {
      if (!winner) {
        if (cd1 > 0) cd1 -= dt;
        if (cd2 > 0) cd2 -= dt;

        const clampCover = (x: number, z: number, prevX: number, prevZ: number, pad: number): [number, number] => {
          if (Math.abs(x) < 0.9 + pad && Math.abs(z) < 1.5 + pad) {
            if (Math.abs(prevX) >= 0.9 + pad) return [Math.sign(prevX) * (0.9 + pad), z];
            return [x, Math.sign(prevZ || 1) * (1.5 + pad)];
          }
          return [x, z];
        };

        const px1 = x1, pz1 = z1;
        if (input.p1.left) a1 += 2.6 * dt;
        if (input.p1.right) a1 -= 2.6 * dt;
        const m1 = (input.p1.up ? 1 : 0) - (input.p1.down ? 1 : 0);
        x1 = Math.max(-halfW + 1.1, Math.min(halfW - 1.1, x1 + Math.sin(a1) * m1 * 5.2 * dt));
        z1 = Math.max(-halfH + 1.1, Math.min(halfH - 1.1, z1 + Math.cos(a1) * m1 * 5.2 * dt));
        [x1, z1] = clampCover(x1, z1, px1, pz1, 0.85);
        if ((input.p1ActTap || input.p1.act) && cd1 <= 0) { fire(1, x1, z1, a1); cd1 = 0.7; }

        if (input.vsBot) {
          const aim = Math.atan2(x1 - x2, z1 - z2);
          let diff = aim - a2;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          a2 += Math.max(-2.2, Math.min(2.2, diff)) * dt;
          z2 = Math.max(-halfH + 1.1, Math.min(halfH - 1.1, z2 + Math.sin(_elapsed * 1.4) * 3.0 * dt));
          if (Math.abs(diff) < 0.28 && cd2 <= 0) { fire(2, x2, z2, a2); cd2 = 1.4; }
        } else {
          const px2 = x2, pz2 = z2;
          if (input.p2.left) a2 += 2.6 * dt;
          if (input.p2.right) a2 -= 2.6 * dt;
          const m2 = (input.p2.up ? 1 : 0) - (input.p2.down ? 1 : 0);
          x2 = Math.max(-halfW + 1.1, Math.min(halfW - 1.1, x2 + Math.sin(a2) * m2 * 5.2 * dt));
          z2 = Math.max(-halfH + 1.1, Math.min(halfH - 1.1, z2 + Math.cos(a2) * m2 * 5.2 * dt));
          [x2, z2] = clampCover(x2, z2, px2, pz2, 0.85);
          if ((input.p2ActTap || input.p2.act) && cd2 <= 0) { fire(2, x2, z2, a2); cd2 = 0.7; }
        }

        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i];
          const prevBx = b.x, prevBz = b.z;
          b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
          if (Math.abs(b.x) > halfW - 0.5) { b.vx = -b.vx; b.bounces++; b.x = Math.sign(b.x) * (halfW - 0.5); }
          if (Math.abs(b.z) > halfH - 0.5) { b.vz = -b.vz; b.bounces++; b.z = Math.sign(b.z) * (halfH - 0.5); }
          if (Math.abs(b.x) < 1.08 && Math.abs(b.z) < 1.68) {
            if (Math.abs(prevBx) >= 1.08) { b.vx = -b.vx; b.x = Math.sign(prevBx) * 1.08; }
            else { b.vz = -b.vz; b.z = Math.sign(prevBz || 1) * 1.68; }
            b.bounces++;
          }
          b.mesh.position.set(b.x, 0.65, b.z);

          if (b.owner === 1 && Math.hypot(b.x - x2, b.z - z2) < 1.05) {
            s1++; scene.remove(b.mesh); bullets.splice(i, 1); playFx('coin');
            if (s1 >= 5) { winner = 'P1 (Xanh) bắn hạ đối thủ!'; playFx('win'); }
            continue;
          }
          if (b.owner === 2 && Math.hypot(b.x - x1, b.z - z1) < 1.05) {
            s2++; scene.remove(b.mesh); bullets.splice(i, 1); playFx('miss');
            if (s2 >= 5) { winner = `${input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)'} bắn hạ đối thủ!`; playFx('win'); }
            continue;
          }
          if (b.life <= 0 || b.bounces > 2) { scene.remove(b.mesh); bullets.splice(i, 1); }
        }
      }

      t1.group.position.set(x1, 0, z1); t1.group.rotation.y = a1;
      t2.group.position.set(x2, 0, z2); t2.group.rotation.y = a2;
      camera.position.set(0, 14.5, 11.2);
      camera.lookAt(0, 0, 0);

      return {
        s1,
        s2,
        unit: 'trúng',
        label1: 'P1 (Xanh)',
        label2: input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)',
        status: winner ?? 'Bắn đạn nảy tường, trúng 5 phát thắng!',
        winner,
        finished: Boolean(winner),
      };
    },
  };
}

/* =========================================================
 * 12. JUMP: Nhảy Bục Trên Mây 3D (Sky Platform Climb)
 * ======================================================= */
export function buildJumpGame(ctx: Mp3DBuildCtx): Mp3DInstance {
  const {scene, camera, playFx} = ctx;
  setSky(scene, 0xa8d6f0, 26, 80);

  const stepsCount = 16;
  const platMat1 = new THREE.MeshStandardMaterial({color: 0xeaf0e6, roughness: 0.72});
  const platMat2 = new THREE.MeshStandardMaterial({color: 0xd9e4eb, roughness: 0.72});
  const plats: {x: number; y: number; w: number}[] = [];

  for (let i = 0; i < stepsCount; i++) {
    const px = i === 0 ? 0 : i === stepsCount - 1 ? 0 : Math.sin(i * 1.45) * 3.8;
    const py = i * 1.65;
    const w = i === 0 || i === stepsCount - 1 ? 7.6 : 3.2;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.45, 2.8), i % 2 === 0 ? platMat1 : platMat2);
    m.position.set(px, py - 0.22, 0);
    m.receiveShadow = true;
    scene.add(m);
    plats.push({x: px, y: py, w});
  }

  // Crown on top platform
  const crown = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.65, 0),
    new THREE.MeshStandardMaterial({color: 0xf7be2e, emissive: 0xd99b26, emissiveIntensity: 0.4, roughness: 0.18, metalness: 0.85}),
  );
  crown.position.set(0, (stepsCount - 1) * 1.65 + 1.15, 0);
  scene.add(crown);

  for (let i = 0; i < 6; i++) {
    const cl = buildCloud(1.5 + (i % 2) * 0.4);
    cl.position.set((i % 2 === 0 ? -9 : 9), i * 4.5 + 1, -6);
    scene.add(cl);
  }

  const p1 = buildCharacter(P1_HEX, P1_ACC, 0.9);
  const p2 = buildCharacter(P2_HEX, P2_ACC, 0.9);
  scene.add(p1.group, p2.group);

  let x1 = -1.6, y1 = 0, vy1 = 0, best1 = 0;
  let x2 = 1.6, y2 = 0, vy2 = 0, best2 = 0;
  let winner: string | null = null;
  let botJumpCd = 0;

  const reset = () => {
    x1 = -1.6; y1 = 0; vy1 = 0; best1 = 0;
    x2 = 1.6; y2 = 0; vy2 = 0; best2 = 0;
    winner = null; botJumpCd = 0;
  };
  reset();

  const stepPhysics = (x: number, y: number, vy: number, mx: number, wantJump: boolean, dt: number) => {
    const nx = Math.max(-7, Math.min(7, x + mx * 6.4 * dt));
    let nvy = vy - 22 * dt;
    let ny = y + nvy * dt;
    let onGround = false;
    let platIdx = -1;
    for (let i = 0; i < plats.length; i++) {
      const p = plats[i];
      if (nvy <= 0 && y >= p.y - 0.15 && ny <= p.y && Math.abs(nx - p.x) <= p.w / 2 + 0.35) {
        ny = p.y; nvy = 0; onGround = true; platIdx = i; break;
      }
    }
    if (ny < 0) { ny = 0; nvy = 0; onGround = true; platIdx = 0; }
    let jumped = false;
    if (wantJump && onGround) { nvy = 9.9; onGround = false; jumped = true; }
    return {x: nx, y: ny, vy: nvy, platIdx, jumped};
  };

  return {
    reset,
    update(dt, elapsed, input: Mp3DInput) {
      crown.rotation.y = elapsed * 2.4;
      if (!winner) {
        const mx1 = (input.p1.right ? 1 : 0) - (input.p1.left ? 1 : 0);
        const r1 = stepPhysics(x1, y1, vy1, mx1, input.p1.up || input.p1ActTap || input.p1.act, dt);
        if (r1.jumped) playFx('jump');
        x1 = r1.x; y1 = r1.y; vy1 = r1.vy;
        if (r1.platIdx > best1) { best1 = r1.platIdx; playFx('tap'); }

        let mx2 = 0, j2 = false;
        if (input.vsBot) {
          botJumpCd -= dt;
          const nextIdx = Math.min(stepsCount - 1, Math.floor(y2 / 1.65) + 1);
          const tgt = plats[nextIdx];
          mx2 = Math.sign(tgt.x - x2) * (Math.abs(tgt.x - x2) > 0.45 ? 0.72 : 0);
          if (botJumpCd <= 0 && Math.abs(tgt.x - x2) < 2.2) { j2 = true; botJumpCd = 0.65; }
        } else {
          mx2 = (input.p2.right ? 1 : 0) - (input.p2.left ? 1 : 0);
          j2 = input.p2.up || input.p2ActTap || input.p2.act;
        }
        const r2 = stepPhysics(x2, y2, vy2, mx2, j2, dt);
        x2 = r2.x; y2 = r2.y; vy2 = r2.vy;
        if (r2.platIdx > best2) best2 = r2.platIdx;

        if (best1 >= stepsCount - 1) { winner = 'P1 (Xanh) chạm vương miện!'; playFx('win'); }
        else if (best2 >= stepsCount - 1) { winner = `${input.vsBot ? 'Bot (Đỏ)' : 'P2 (Đỏ)'} chạm vương miện!`; playFx('win'); }

        animateRun(p1, elapsed * 10, mx1 ? 0.75 : 0.1);
        animateRun(p2, elapsed * 10, mx2 ? 0.75 : 0.1);
      }

      p1.group.position.set(x1, y1, -0.55);
      p2.group.position.set(x2, y2, 0.55);
      const camY = Math.max(4.5, Math.max(y1, y2) + 2.6);
      camera.position.set(0, camY, 13.5);
      camera.lookAt(0, camY - 1.2, 0);

      return {
        s1: best1,
        s2: best2,
        unit: 'bậc',
        label1: `P1 Bậc ${best1}/${stepsCount - 1}`,
        label2: `${input.vsBot ? 'Bot' : 'P2'} Bậc ${best2}/${stepsCount - 1}`,
        status: winner ?? 'Leo lên vương miện đỉnh mây!',
        winner,
        finished: Boolean(winner),
      };
    },
  };
}
