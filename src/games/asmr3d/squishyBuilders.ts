import * as THREE from 'three';
import {playPopIt, playSquish} from '../../lib/asmrAudio';
import {createContactShadow} from '../../lib/threeSetup';
import {
  makeLinenTexture,
  makeMarshmallowLabelTexture,
  makePowderTexture,
  makeRubberDimpleTexture,
  makeWoodTexture,
} from './textures';
import type {Asmr3DCtx, Asmr3DInstance} from './types';

function addTableBase(scene: THREE.Scene, renderer: THREE.WebGLRenderer, color = '#f3ece0', line = '#e3d7c4') {
  const tex = makeLinenTexture(renderer, color, line);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.MeshStandardMaterial({map: tex, roughness: 0.92}),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  scene.add(floor);
}

/* =========================================================
 * 1. MARSHMALLOW BAG (m-257): 14 plump pieces inside a bag!
 * ======================================================= */
export function buildMarshmallowBagScene(ctx: Asmr3DCtx): Asmr3DInstance {
  const {scene, camera, renderer, getMuted, bumpScore, setStatus, clickTargets} = ctx;
  scene.background = new THREE.Color(0xf6ede6);
  scene.fog = new THREE.Fog(0xf6ede6, 11, 26);
  camera.position.set(0, 3.1, 6.2);
  camera.lookAt(0, 1.05, 0);

  const woodTex = makeWoodTexture(renderer, '#cfa67a', '#a87d52', 2, 2).tex;
  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 28),
    new THREE.MeshStandardMaterial({map: woodTex, roughness: 0.78}),
  );
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  scene.add(table);

  // Cute pastel gingham placemat under the bag
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.04, 3.8),
    new THREE.MeshStandardMaterial({map: makeLinenTexture(renderer, '#fff6f8', '#f2cad4'), roughness: 0.92}),
  );
  mat.position.y = 0.02;
  mat.receiveShadow = true;
  scene.add(mat);
  scene.add(createContactShadow(2.2, 0.25));

  // Translucent crinkly pouch group
  const bagGroup = new THREE.Group();
  bagGroup.position.set(0, 0.05, 0);
  scene.add(bagGroup);

  const bagW = 2.85;
  const bagD = 1.65;
  const bagH = 2.75;

  // Back & sides translucent bag shell (depthWrite: false so marshmallows inside pop cleanly!)
  const bagFilmMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0,
    transparent: true,
    opacity: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const bagBody = new THREE.Mesh(new THREE.BoxGeometry(bagW, bagH, bagD, 8, 8, 4), bagFilmMat);
  bagBody.position.y = bagH / 2 + 0.06;
  bagBody.renderOrder = 3;
  bagGroup.add(bagBody);

  // Subtle rose-white seam edges along the bag silhouette
  const edgeMat = new THREE.LineBasicMaterial({color: 0xcfaab4, transparent: true, opacity: 0.9});
  const bagEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(bagW + 0.02, bagH + 0.02, bagD + 0.02)), edgeMat);
  bagEdges.position.y = bagH / 2 + 0.06;
  bagGroup.add(bagEdges);

  // Crimped sealed top strip (zigzag accordion top!)
  const crimpMat = new THREE.MeshStandardMaterial({color: 0xf4ced8, roughness: 0.35, transparent: true, opacity: 0.9});
  const topSeal = new THREE.Mesh(new THREE.BoxGeometry(bagW + 0.12, 0.34, 0.12), crimpMat);
  topSeal.position.set(0, bagH + 0.26, 0);
  bagGroup.add(topSeal);

  // Pastel pink ribbon twist-tie near top neck
  const tie = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.065, 10, 24),
    new THREE.MeshStandardMaterial({color: 0xd9577a, roughness: 0.38}),
  );
  tie.rotation.x = Math.PI / 2;
  tie.scale.set(2.9, 0.52, 1);
  tie.position.set(0, bagH + 0.04, 0);
  bagGroup.add(tie);

  // Bow loops on the front of the tie
  const bowMat = new THREE.MeshStandardMaterial({color: 0xe66588, roughness: 0.35});
  const bowL = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16), bowMat);
  bowL.position.set(-0.2, bagH + 0.06, 0.28);
  bowL.rotation.z = 0.25;
  const bowR = bowL.clone();
  bowR.position.x = 0.2;
  bowR.rotation.z = -0.25;
  bagGroup.add(bowL, bowR);

  // Printed bakery label sticker on the lower front of the bag
  const labelTex = makeMarshmallowLabelTexture(renderer);
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.86),
    new THREE.MeshStandardMaterial({map: labelTex, roughness: 0.65}),
  );
  label.position.set(0, 0.82, bagD / 2 + 0.03);
  label.renderOrder = 4;
  bagGroup.add(label);

  // Pillowy bevelled marshmallow shape via LatheGeometry
  const prof: THREE.Vector2[] = [];
  const rad = 0.34;
  const halfH = 0.28;
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const ang = t * Math.PI - Math.PI / 2; // -pi/2 .. +pi/2
    const r = Math.max(0.005, Math.pow(Math.cos(ang), 0.32) * rad);
    const y = Math.sin(ang) * halfH;
    prof.push(new THREE.Vector2(r, y));
  }
  const marshGeo = new THREE.LatheGeometry(prof, 18);

  const marshColors = [
    '#fffaf6',
    '#ffd9e3',
    '#fff1cf',
    '#d9f2e7',
    '#ffe6ea',
    '#f6f2eb',
  ];
  const marshMats = marshColors.map(
    (c) => new THREE.MeshStandardMaterial({map: makePowderTexture(renderer, c), roughness: 0.62, metalness: 0}),
  );

  interface MarshPiece {
    mesh: THREE.Mesh;
    home: THREE.Vector3;
    pouredPos: THREE.Vector3;
    rot: THREE.Euler;
    sy: number;
    vy: number;
    hop: number;
    hopV: number;
  }

  // 14 marshmallows packed nicely inside the bag across 3 tiers
  const packedSpots: Array<[number, number, number]> = [
    // Bottom tier (6)
    [-0.86, 0.38, -0.34], [0, 0.38, -0.36], [0.86, 0.38, -0.32],
    [-0.82, 0.38, 0.34], [0.04, 0.38, 0.36], [0.88, 0.38, 0.32],
    // Middle tier (5)
    [-0.92, 1.02, -0.14], [-0.26, 1.06, 0.22], [0.36, 1.04, -0.22],
    [0.92, 1.02, 0.16], [-0.05, 1.38, 0.02],
    // Top tier (3 peeking right below the tie!)
    [-0.68, 1.78, 0.06], [0.08, 1.92, -0.14], [0.72, 1.78, 0.14],
  ];

  const pieces: MarshPiece[] = [];
  packedSpots.forEach(([x, y, z], i) => {
    const mesh = new THREE.Mesh(marshGeo, marshMats[i % marshMats.length]);
    const rot = new THREE.Euler((i * 0.43) % 0.7 - 0.35, (i * 1.1) % 3, ((i * 0.59) % 0.6) - 0.3);
    mesh.position.set(x, y, z);
    mesh.rotation.copy(rot);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.marshIndex = i;
    bagGroup.add(mesh);
    clickTargets.push(mesh);

    // Neat scattered spot on the linen mat if user pours the bag out!
    const ringA = (i / packedSpots.length) * Math.PI * 2;
    const ringR = i < 6 ? 0.85 : 1.78;
    const pouredPos = new THREE.Vector3(Math.cos(ringA) * ringR * 1.25, 0.32 + (i % 2) * 0.05, Math.sin(ringA) * ringR * 0.78);
    pieces.push({mesh, home: new THREE.Vector3(x, y, z), pouredPos, rot, sy: 1, vy: 0, hop: 0, hopV: 0});
  });

  // Floating powdered sugar puff particles
  const puffCount = 24;
  const puffs = Array.from({length: puffCount}, () => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0}),
    );
    scene.add(m);
    return {mesh: m, vel: new THREE.Vector3(), life: 0};
  });
  let puffIdx = 0;

  const spawnSugar = (origin: THREE.Vector3) => {
    for (let k = 0; k < 5; k++) {
      const p = puffs[puffIdx % puffCount];
      puffIdx++;
      p.mesh.position.copy(origin);
      p.vel.set((Math.random() - 0.5) * 1.8, 1.4 + Math.random() * 1.5, (Math.random() - 0.5) * 1.8);
      p.life = 0.75;
    }
  };

  let poured = false;
  let bagSquash = 1;
  let bagSquashV = 0;
  let bagTilt = 0;
  let bagTiltV = 0;
  let shakeTime = 0;

  const squishPiece = (idx: number) => {
    const p = pieces[idx];
    if (!p) return;
    p.sy = 0.42;
    p.vy = 7.4;
    p.hopV = 2.6 + Math.random() * 1.4;
    // Also ripple nearby marshmallows inside the bag!
    pieces.forEach((other, j) => {
      if (j !== idx && other.mesh.position.distanceTo(p.mesh.position) < 1.15) {
        other.sy = Math.min(other.sy, 0.76);
        other.vy += 2.6;
        other.hopV = Math.max(other.hopV, 1.25);
      }
    });
    bagSquash = 0.92;
    bagSquashV = 2.4;
    bagTiltV += (p.mesh.position.x >= 0 ? -1 : 1) * 0.9;
    spawnSugar(p.mesh.position.clone().add(bagGroup.position));
    playSquish(getMuted(), true);
    bumpScore();
    setStatus(
      poured
        ? `Chạm viên kẹo #${idx + 1} mềm mịn — đường bột bay lấp lánh!`
        : `Ấn lún viên marshmallow #${idx + 1} trong túi 14 viên!`,
    );
  };

  const squeezeWholeBag = () => {
    pieces.forEach((p, i) => {
      p.sy = 0.52 + (i % 3) * 0.06;
      p.vy = 6.2 + Math.random() * 2;
      p.hopV = 2.0 + Math.random() * 2.0;
    });
    bagSquash = 0.82;
    bagSquashV = 5.2;
    shakeTime = 0.45;
    spawnSugar(new THREE.Vector3(0, 1.4, 0.4));
    playSquish(getMuted(), true);
    bumpScore();
    setStatus(poured ? 'Nảy cả 14 viên kẹo bông trên bàn!' : 'Bóp cả túi marshmallow — mềm tưng tưng!');
  };

  const togglePour = () => {
    poured = !poured;
    bagBody.visible = !poured;
    bagEdges.visible = !poured;
    topSeal.visible = !poured;
    tie.visible = !poured;
    bowL.visible = !poured;
    bowR.visible = !poured;
    label.visible = !poured;
    pieces.forEach((p) => {
      p.hopV = 4.2 + Math.random() * 2.2;
      p.sy = 0.72;
    });
    playPopIt(getMuted(), !poured);
    setStatus(poured ? 'Đã đổ 14 viên marshmallow ra khăn bàn — chạm từng viên!' : 'Đã xếp gọn cả 14 viên vào túi kẹo mới!');
  };

  // Click target fallback: bag itself also triggers a squeeze
  bagBody.userData.isBag = true;
  clickTargets.push(bagBody);

  return {
    primaryAction: squeezeWholeBag,
    secondaryAction: togglePour,
    primaryLabel: 'Bóp cả túi',
    secondaryLabel: 'Đổ ra / Gom túi',
    initialStatus: 'Chạm từng viên marshmallow trong túi 14 viên hoặc bóp cả túi!',
    onPointerDown(hit) {
      if (!hit) {
        squeezeWholeBag();
        return;
      }
      const idx = hit.object.userData.marshIndex;
      if (typeof idx === 'number') {
        squishPiece(idx);
      } else {
        squeezeWholeBag();
      }
    },
    update(dt, elapsed, pointerNdc) {
      // Gentle studio camera micro-parallax
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerNdc.x * 0.65, 3.2, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 3.1 + pointerNdc.y * 0.35, 3.2, dt);
      camera.lookAt(0, poured ? 0.5 : 1.25, 0);

      // Bag spring squash & tilt
      bagSquashV += ((1 - bagSquash) * 140 - bagSquashV * 8) * dt;
      bagSquash = THREE.MathUtils.clamp(bagSquash + bagSquashV * dt, 0.76, 1.18);
      bagTiltV += ((0 - bagTilt) * 90 - bagTiltV * 6) * dt;
      bagTilt += bagTiltV * dt;
      if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
      const sxz = 1 / Math.sqrt(bagSquash);
      bagGroup.scale.set(poured ? 1 : sxz, poured ? 1 : bagSquash, poured ? 1 : sxz);
      bagGroup.rotation.z = poured ? 0 : bagTilt + Math.sin(elapsed * 32) * shakeTime * 0.08;

      // Per-marshmallow spring physics & smooth morph between bagged vs poured positions
      pieces.forEach((p, i) => {
        p.vy += ((1 - p.sy) * 150 - p.vy * 7.5) * dt;
        p.sy = THREE.MathUtils.clamp(p.sy + p.vy * dt, 0.38, 1.48);
        const psxz = 1 / Math.sqrt(p.sy);
        p.mesh.scale.set(psxz, p.sy, psxz);

        p.hopV -= 18 * dt;
        p.hop += p.hopV * dt;
        if (p.hop < 0) {
          p.hop = 0;
          p.hopV = Math.abs(p.hopV) > 0.9 ? Math.abs(p.hopV) * 0.38 : 0;
        }

        const target = poured ? p.pouredPos : p.home;
        p.mesh.position.x = THREE.MathUtils.damp(p.mesh.position.x, target.x, 7.5, dt);
        p.mesh.position.z = THREE.MathUtils.damp(p.mesh.position.z, target.z, 7.5, dt);
        const baseTargetY = target.y + Math.sin(elapsed * 1.6 + i) * 0.008;
        p.mesh.position.y = THREE.MathUtils.damp(p.mesh.position.y, baseTargetY + p.hop, 14, dt);
      });

      // Sugar particles
      for (const p of puffs) {
        if (p.life <= 0) continue;
        p.life -= dt;
        p.vel.y -= 4.2 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, p.life * 0.9);
      }
    },
  };
}

/* =========================================================
 * 2. SQUISH POP (m-251 & squishy-asmr): 6 Pastel Mochi Tray
 * ======================================================= */
export function buildMochiTrayScene(ctx: Asmr3DCtx): Asmr3DInstance {
  const {scene, camera, renderer, getMuted, bumpScore, setStatus, clickTargets} = ctx;
  scene.background = new THREE.Color(0xf7efe9);
  scene.fog = new THREE.Fog(0xf7efe9, 12, 26);
  camera.position.set(0, 4.1, 5.2);
  camera.lookAt(0, 0.35, 0);

  addTableBase(scene, renderer, '#f6efe4', '#e5d8c8');

  // Wooden bento serving tray with raised lip
  const wood = makeWoodTexture(renderer, '#b88c5e', '#865f38').tex;
  const trayMat = new THREE.MeshStandardMaterial({map: wood, roughness: 0.72});
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.18, 3.45), trayMat);
  base.position.y = 0.09;
  base.receiveShadow = true;
  scene.add(base);

  const lipMat = new THREE.MeshStandardMaterial({map: wood, roughness: 0.65});
  const addLip = (x: number, z: number, w: number, d: number) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.34, d), lipMat);
    l.position.set(x, 0.24, z);
    l.castShadow = true;
    scene.add(l);
  };
  addLip(0, -1.66, 5.1, 0.14);
  addLip(0, 1.66, 5.1, 0.14);
  addLip(-2.48, 0, 0.14, 3.45);
  addLip(2.48, 0, 0.14, 3.45);
  scene.add(createContactShadow(2.7, 0.24));

  // Decorative tiny wooden pick beside tray
  const pick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1.6, 8),
    new THREE.MeshStandardMaterial({color: 0xd9b382, roughness: 0.65}),
  );
  pick.rotation.z = Math.PI / 2;
  pick.rotation.y = 0.25;
  pick.position.set(0.2, 0.06, 2.15);
  scene.add(pick);

  const mochiData = [
    {name: 'Dâu hồng', color: '#f7b8c6', cap: '#e65a7b'},
    {name: 'Matcha', color: '#b4d6ab', cap: '#5a8f4f'},
    {name: 'Xoài vàng', color: '#fce097', cap: '#e3a129'},
    {name: 'Khoai môn', color: '#d7c2eb', cap: '#8e6ab0'},
    {name: 'Sữa dừa', color: '#fbf8f3', cap: '#f2c8d0'},
    {name: 'Đào cam', color: '#f9cab0', cap: '#e07a52'},
  ];

  const mochis: Array<{group: THREE.Group; sy: number; vy: number; name: string}> = [];
  const geo = new THREE.SphereGeometry(0.68, 28, 20);
  const faceMat = new THREE.MeshBasicMaterial({color: 0x3b2f2f});

  mochiData.forEach((m, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const group = new THREE.Group();
    group.position.set((col - 1) * 1.48, 0.18, (row - 0.5) * 1.42);
    scene.add(group);

    // Paper cupcake liner cup underneath each mochi
    const liner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.58, 0.16, 18),
      new THREE.MeshStandardMaterial({color: 0xfffaf3, roughness: 0.92}),
    );
    liner.position.y = 0.08;
    group.add(liner);

    // Plump soft mochi pillow
    const body = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({map: makePowderTexture(renderer, m.color), roughness: 0.56}),
    );
    body.scale.set(1.02, 0.72, 1.02);
    body.position.y = 0.44;
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData.mochiIdx = i;
    group.add(body);
    clickTargets.push(body);

    // Tiny fruit / cream topping dot
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 10),
      new THREE.MeshStandardMaterial({color: m.cap, roughness: 0.25}),
    );
    dot.scale.set(1, 0.72, 1);
    dot.position.set(0, 0.91, 0);
    group.add(dot);

    // Cute sleepy eyes
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), faceMat);
    eL.position.set(-0.19, 0.54, 0.62);
    const eR = eL.clone();
    eR.position.x = 0.19;
    group.add(eL, eR);

    mochis.push({group, sy: 1, vy: 0, name: m.name});
  });

  const squishOne = (idx: number) => {
    const m = mochis[idx];
    if (!m) return;
    m.sy = 0.42;
    m.vy = 6.8;
    playSquish(getMuted(), true);
    bumpScore();
    setStatus(`Bóp viên mochi ${m.name} siêu dẻo!`);
  };

  const squishAll = () => {
    mochis.forEach((m, i) => {
      m.sy = 0.46 + (i % 2) * 0.08;
      m.vy = 6.4 + Math.random() * 1.6;
    });
    playSquish(getMuted(), true);
    bumpScore();
    setStatus('Nắm trọn khay 6 viên mochi mềm mịn!');
  };

  return {
    primaryAction: squishAll,
    secondaryAction: () => {
      mochis.forEach((m, i) => { m.vy = 5.5 + i * 0.6; });
      playPopIt(getMuted(), false);
      setStatus('Rung lắc từng viên mochi theo sóng!');
    },
    primaryLabel: 'Nắm cả khay',
    secondaryLabel: 'Lắc sóng',
    initialStatus: 'Chạm từng viên mochi để nắn bóp mềm mại!',
    onPointerDown(hit) {
      const idx = hit?.object.userData.mochiIdx;
      if (typeof idx === 'number') squishOne(idx);
      else squishAll();
    },
    update(dt, elapsed, pointerNdc) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerNdc.x * 0.55, 3, dt);
      camera.lookAt(0, 0.35, 0);
      mochis.forEach((m, i) => {
        m.vy += ((1 - m.sy) * 140 - m.vy * 6.8) * dt;
        m.sy = THREE.MathUtils.clamp(m.sy + m.vy * dt, 0.36, 1.45);
        const sxz = 1 / Math.sqrt(m.sy);
        m.group.scale.set(sxz, m.sy, sxz);
        m.group.rotation.z = Math.sin(elapsed * 1.8 + i) * 0.015;
      });
    },
  };
}

/* =========================================================
 * 3. JELLY PRESS (m-252): Scalloped Caramel Flan Pudding!
 * ======================================================= */
export function buildFlanJellyScene(ctx: Asmr3DCtx): Asmr3DInstance {
  const {scene, camera, renderer, getMuted, bumpScore, setStatus, clickTargets} = ctx;
  scene.background = new THREE.Color(0xf7efe4);
  scene.fog = new THREE.Fog(0xf7efe4, 12, 26);
  camera.position.set(0, 2.75, 5.2);
  camera.lookAt(0, 0.85, 0);

  addTableBase(scene, renderer, '#f4ece0', '#e0d3c0');

  // Porcelain plate with gold rim
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 1.5, 0.22, 48),
    new THREE.MeshStandardMaterial({color: 0xfefcf8, roughness: 0.16, metalness: 0.06}),
  );
  plate.position.y = 0.11;
  plate.receiveShadow = true;
  scene.add(plate);

  const goldRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.12, 0.045, 10, 48),
    new THREE.MeshStandardMaterial({color: 0xd9a84a, roughness: 0.22, metalness: 0.88}),
  );
  goldRim.rotation.x = Math.PI / 2;
  goldRim.position.y = 0.21;
  scene.add(goldRim);

  // Silver dessert spoon on the side of the saucer
  const spoonMat = new THREE.MeshStandardMaterial({color: 0xd4d8de, roughness: 0.18, metalness: 0.92});
  const handle = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.12), spoonMat);
  handle.position.set(1.55, 0.24, 1.15);
  handle.rotation.y = 0.52;
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), spoonMat);
  bowl.scale.set(1.2, 0.3, 0.85);
  bowl.position.set(0.95, 0.24, 1.48);
  bowl.rotation.y = 0.52;
  scene.add(handle, bowl);
  scene.add(createContactShadow(2.2, 0.26));

  // Pudding group
  const flanGroup = new THREE.Group();
  flanGroup.position.y = 0.22;
  scene.add(flanGroup);

  const flanProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(1.38, 0),
    new THREE.Vector2(1.32, 0.22),
    new THREE.Vector2(1.18, 0.72),
    new THREE.Vector2(1.02, 1.16),
    new THREE.Vector2(0.88, 1.24),
    new THREE.Vector2(0.01, 1.24),
  ];
  const flanGeo = new THREE.LatheGeometry(flanProfile, 40);
  const flanMat = new THREE.MeshPhysicalMaterial({
    color: 0xf9d16c,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.92,
  });
  const flanBody = new THREE.Mesh(flanGeo, flanMat);
  flanBody.castShadow = true;
  flanBody.receiveShadow = true;
  flanGroup.add(flanBody);
  clickTargets.push(flanBody);

  // Glossy amber caramel cap + 5 drips
  const caramelMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f3e12,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.94,
  });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.05, 0.18, 36), caramelMat);
  cap.position.y = 1.2;
  flanGroup.add(cap);
  clickTargets.push(cap);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const drop = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.25 + (i % 2) * 0.2, 6, 12), caramelMat);
    drop.position.set(Math.cos(a) * 1.05, 0.98 - (i % 2) * 0.1, Math.sin(a) * 1.05);
    flanGroup.add(drop);
  }

  // Cherry & mint leaf on top
  const cherry = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 18, 14),
    new THREE.MeshPhysicalMaterial({color: 0xd92638, roughness: 0.1, clearcoat: 1.0}),
  );
  cherry.position.set(0, 1.48, 0);
  cherry.castShadow = true;
  const leaf = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.42, 6),
    new THREE.MeshStandardMaterial({color: 0x4e9451, roughness: 0.55}),
  );
  leaf.rotation.set(0.3, 0.5, -1.1);
  leaf.position.set(0.24, 1.38, 0.08);
  flanGroup.add(cherry, leaf);

  let sy = 1, vy = 0, wobbleX = 0, wobbleZ = 0, wobbleV = 0;
  const flavors = [
    {flan: 0xf9d16c, cap: 0x8f3e12, label: 'Bánh flan caramel'},
    {flan: 0xf49ab0, cap: 0xc22b52, label: 'Thạch dâu sữa'},
    {flan: 0x9cd4a4, cap: 0x3b6e44, label: 'Pudding matcha'},
    {flan: 0xcab0e8, cap: 0x6f439e, label: 'Jelly việt quất'},
  ];
  let flavorIdx = 0;

  const jiggle = (dirX = 0.6) => {
    sy = 0.58;
    vy = 6.2;
    wobbleV = 4.6 * (dirX >= 0 ? 1 : -1);
    playSquish(getMuted(), 'slime');
    bumpScore();
    setStatus(`${flavors[flavorIdx].label} rung rinh béo ngậy!`);
  };

  return {
    primaryAction: () => jiggle(Math.random() - 0.5),
    secondaryAction: () => {
      flavorIdx = (flavorIdx + 1) % flavors.length;
      flanMat.color.setHex(flavors[flavorIdx].flan);
      caramelMat.color.setHex(flavors[flavorIdx].cap);
      jiggle(1);
    },
    primaryLabel: 'Gõ rung thạch',
    secondaryLabel: 'Đổi vị pudding',
    initialStatus: 'Chạm bánh flan caramel để ngắm nó rung lắc đàn hồi!',
    onPointerDown(hit) {
      jiggle(hit ? hit.point.x : 0.4);
    },
    update(dt, elapsed, pointerNdc) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerNdc.x * 0.5, 3, dt);
      camera.lookAt(0, 0.85, 0);
      vy += ((1 - sy) * 140 - vy * 5.2) * dt;
      sy = THREE.MathUtils.clamp(sy + vy * dt, 0.48, 1.48);
      const sxz = 1 / Math.sqrt(sy);
      flanGroup.scale.set(sxz, sy, sxz);

      wobbleV += ((0 - wobbleX) * 85 - wobbleV * 3.8) * dt;
      wobbleX += wobbleV * dt;
      wobbleZ = Math.sin(elapsed * 2.2) * 0.015;
      flanGroup.rotation.set(wobbleZ, 0, wobbleX * 0.24);
    },
  };
}

/* =========================================================
 * 4. SLIME STRETCH (m-253): Floam Beads & Mason Jar Slime!
 * ======================================================= */
export function buildSlimeStretchScene(ctx: Asmr3DCtx): Asmr3DInstance {
  const {scene, camera, renderer, getMuted, bumpScore, setStatus, clickTargets} = ctx;
  scene.background = new THREE.Color(0xeaf4f0);
  scene.fog = new THREE.Fog(0xeaf4f0, 12, 26);
  camera.position.set(0, 2.8, 5.5);
  camera.lookAt(0, 0.9, 0);

  addTableBase(scene, renderer, '#eff5f2', '#d2e3dc');

  // Glass mason jar sitting behind-left for context
  const jarGroup = new THREE.Group();
  jarGroup.position.set(-1.95, 0, -1.05);
  scene.add(jarGroup);
  const jarMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfd9d8,
    roughness: 0.08,
    transparent: true,
    opacity: 0.36,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 1.45, 24), jarMat);
  jar.position.y = 0.72;
  const jarRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.045, 10, 24),
    new THREE.MeshStandardMaterial({color: 0x9ab5b3, roughness: 0.25, metalness: 0.4}),
  );
  jarRim.rotation.x = Math.PI / 2;
  jarRim.position.y = 1.44;
  const jarEdges = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.64, 0.48, 24),
    new THREE.MeshStandardMaterial({color: 0x58c9a9, roughness: 0.2, transparent: true, opacity: 0.52}),
  );
  jarEdges.position.y = 0.28;
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 0.22, 24),
    new THREE.MeshStandardMaterial({color: 0xd9a84a, roughness: 0.25, metalness: 0.8}),
  );
  lid.position.set(-0.35, 0.11, 1.32);
  jarGroup.add(jarEdges, jar, jarRim, lid);

  scene.add(createContactShadow(2.1, 0.24));

  const slimeGroup = new THREE.Group();
  slimeGroup.position.y = 0.02;
  scene.add(slimeGroup);

  const slimeColors = [0x58c9a9, 0xf29cb8, 0x99b8eb, 0xb89be6];
  let colorIdx = 0;

  const slimeMat = new THREE.MeshPhysicalMaterial({
    color: slimeColors[0],
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.82,
  });

  // Wide glossy slime puddle base + elastic stretching spire
  const puddle = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 20), slimeMat);
  puddle.scale.set(1.12, 0.36, 1.02);
  puddle.position.y = 0.38;
  puddle.castShadow = true;
  slimeGroup.add(puddle);

  const spire = new THREE.Mesh(new THREE.SphereGeometry(0.84, 28, 22), slimeMat);
  spire.scale.set(1.15, 0.82, 1.15);
  spire.position.y = 0.74;
  spire.castShadow = true;
  slimeGroup.add(spire);
  clickTargets.push(puddle, spire);

  // 22 colorful floam foam beads popping right along the glossy slime surface!
  const beadCols = [0xfff2a8, 0xff9ec2, 0xffffff, 0x96e0ff, 0xf7b281];
  const beads: Array<{mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; factor: number}> = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const r = 0.32 + (i % 3) * 0.42;
    const bx = Math.cos(a) * r;
    const bz = Math.sin(a) * r * 0.9;
    const by = r < 0.65 ? 1.12 : r < 1.05 ? 0.84 : 0.68;
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.095 + (i % 2) * 0.025, 10, 10),
      new THREE.MeshStandardMaterial({color: beadCols[i % beadCols.length], roughness: 0.65}),
    );
    bead.position.set(bx, by, bz);
    slimeGroup.add(bead);
    beads.push({mesh: bead, baseX: bx, baseY: by, baseZ: bz, factor: Math.max(0.18, 1.15 - r)});
  }

  let stretchTarget = 0;
  let stretch = 0;
  let stretchV = 0;
  let pullX = 0;
  let dragging = false;

  const pullUp = (amt = 1.65, x = 0) => {
    stretchTarget = Math.min(2.2, amt);
    pullX = THREE.MathUtils.clamp(x, -1.2, 1.2);
    playSquish(getMuted(), 'slime');
    bumpScore();
    setStatus('Slime floam kéo giãn óng ánh — thả tay để đàn hồi!');
  };

  return {
    primaryAction: () => {
      pullUp(1.9, (Math.random() - 0.5) * 0.6);
      window.setTimeout(() => { stretchTarget = 0; }, 320);
    },
    secondaryAction: () => {
      colorIdx = (colorIdx + 1) % slimeColors.length;
      slimeMat.color.setHex(slimeColors[colorIdx]);
      pullUp(1.3, 0);
      window.setTimeout(() => { stretchTarget = 0; }, 220);
      setStatus('Đã đổi màu hũ slime floam mới!');
    },
    primaryLabel: 'Kéo giãn slime',
    secondaryLabel: 'Đổi hũ màu',
    initialStatus: 'Nhấn giữ và kéo lên để kéo giãn sợi slime hạt xốp!',
    onPointerDown(_, ndc) {
      dragging = true;
      pullUp(0.75 + Math.max(0, ndc.y) * 1.4, ndc.x * 1.2);
    },
    onPointerMove(_, ndc, isDown) {
      if (!isDown && !dragging) return;
      stretchTarget = THREE.MathUtils.clamp(0.85 + ndc.y * 1.5, 0.2, 2.35);
      pullX = THREE.MathUtils.clamp(ndc.x * 1.4, -1.3, 1.3);
    },
    onPointerUp() {
      dragging = false;
      stretchTarget = 0;
      pullX = 0;
    },
    update(dt, _elapsed, pointerNdc) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerNdc.x * 0.45, 3, dt);
      camera.lookAt(0, 0.95, 0);

      stretchV += ((stretchTarget - stretch) * 110 - stretchV * 7.2) * dt;
      stretch = Math.max(-0.25, stretch + stretchV * dt);

      spire.position.y = 0.78 + stretch * 0.92;
      spire.position.x = THREE.MathUtils.damp(spire.position.x, pullX * 0.45, 8, dt);
      spire.scale.set(
        Math.max(0.42, 1.0 - stretch * 0.24),
        1.0 + Math.max(0, stretch * 0.85),
        Math.max(0.42, 1.0 - stretch * 0.24),
      );
      puddle.scale.set(1.15 - stretch * 0.08, Math.max(0.24, 0.34 - stretch * 0.04), 1.05 - stretch * 0.08);

      beads.forEach((b) => {
        b.mesh.position.set(
          b.baseX * (1 - stretch * 0.14 * b.factor) + spire.position.x * b.factor * 0.3,
          b.baseY + stretch * b.factor * 0.95,
          b.baseZ * (1 - stretch * 0.14 * b.factor),
        );
      });
    },
  };
}

/* =========================================================
 * 5. RUBBER BOUNCE (m-258): Grip-dimpled Ball + Target Dish
 * ======================================================= */
export function buildBounceBallScene(ctx: Asmr3DCtx): Asmr3DInstance {
  const {scene, camera, renderer, getMuted, bumpScore, setStatus, clickTargets} = ctx;
  scene.background = new THREE.Color(0xeaf0f5);
  scene.fog = new THREE.Fog(0xeaf0f5, 12, 26);
  camera.position.set(0, 2.8, 5.8);
  camera.lookAt(0, 1.15, 0);

  addTableBase(scene, renderer, '#eef2f6', '#d8e2eb');

  const dish = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 1.75, 0.24, 48),
    new THREE.MeshStandardMaterial({color: 0xfaf8f3, roughness: 0.22}),
  );
  dish.position.y = 0.12;
  dish.receiveShadow = true;
  scene.add(dish);

  // Target concentric ring on the dish
  [1.45, 0.85].forEach((r, idx) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.08, r, 40),
      new THREE.MeshBasicMaterial({color: idx === 0 ? 0x3f7da6 : 0xe04626, transparent: true, opacity: 0.45}),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.25;
    scene.add(ring);
  });
  scene.add(createContactShadow(2.2, 0.24));

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 32, 24),
    new THREE.MeshStandardMaterial({
      map: makeRubberDimpleTexture(renderer),
      roughness: 0.36,
      metalness: 0.04,
    }),
  );
  ball.position.y = 1.16;
  ball.castShadow = true;
  scene.add(ball);
  clickTargets.push(ball, dish);

  // Expanding bounce impact ring
  const ripMat = new THREE.MeshBasicMaterial({color: 0x3f7da6, transparent: true, opacity: 0, side: THREE.DoubleSide});
  const rip = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.92, 32), ripMat);
  rip.rotation.x = -Math.PI / 2;
  rip.position.y = 0.26;
  scene.add(rip);

  let y = 0, vy = 0, sy = 1, svy = 0, spin = 0, ripT = 1;

  const bounce = () => {
    vy = 7.4;
    sy = 0.62;
    svy = 5.5;
    spin = 5.2;
    ripT = 0;
    playPopIt(getMuted(), true);
    bumpScore();
    setStatus('Tưng tưng! Quả bóng cao su gai nảy giòn rụm!');
  };

  return {
    primaryAction: bounce,
    secondaryAction: () => {
      vy = 10.2;
      spin = 9.0;
      ripT = 0;
      playPopIt(getMuted(), false);
      bumpScore();
      setStatus('Tung siêu cao — ngắm bóng nảy đàn hồi!');
    },
    primaryLabel: 'Đập bóng',
    secondaryLabel: 'Ném siêu cao',
    initialStatus: 'Chạm quả bóng cao su để đập nảy trên đĩa sứ!',
    onPointerDown: bounce,
    update(dt, _elapsed, pointerNdc) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerNdc.x * 0.5, 3, dt);
      camera.lookAt(0, 1.15, 0);

      vy -= 18 * dt;
      y += vy * dt;
      if (y <= 0) {
        y = 0;
        if (Math.abs(vy) > 1.2) {
          vy = Math.abs(vy) * 0.56;
          sy = 0.68;
          svy = 3.2;
          ripT = 0;
          playPopIt(getMuted(), true);
        } else {
          vy = 0;
        }
      }

      svy += ((1 - sy) * 160 - svy * 8.5) * dt;
      sy = THREE.MathUtils.clamp(sy + svy * dt, 0.54, 1.38);
      const sxz = 1 / Math.sqrt(sy);
      ball.scale.set(sxz, sy, sxz);
      ball.position.y = 0.24 + 0.92 * sy + y;

      spin = THREE.MathUtils.damp(spin, 0, 2.1, dt);
      ball.rotation.x += spin * dt;
      ball.rotation.y += spin * 0.5 * dt;

      if (ripT < 1) {
        ripT = Math.min(1, ripT + dt * 2.2);
        rip.scale.setScalar(1 + ripT * 1.4);
        ripMat.opacity = (1 - ripT) * 0.55;
      } else {
        ripMat.opacity = 0;
      }
    },
  };
}

/* =========================================================
 * 6. PUFFY CLOUDS (m-259): Sky Diorama w/ Rainbow & Face!
 * ======================================================= */
export function buildPuffyCloudScene(ctx: Asmr3DCtx): Asmr3DInstance {
  const {scene, camera, getMuted, bumpScore, setStatus, clickTargets} = ctx;
  scene.background = new THREE.Color(0xcde6f7);
  scene.fog = new THREE.Fog(0xcde6f7, 13, 30);
  camera.position.set(0, 2.1, 6.2);
  camera.lookAt(0, 1.2, 0);

  // Pastel rainbow arch behind the cloud!
  const rainbowCols = [0xf28b82, 0xfbbc04, 0xa8dab5, 0x8ab4f8, 0xc58af9];
  rainbowCols.forEach((col, i) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(2.85 - i * 0.16, 0.085, 10, 48, Math.PI),
      new THREE.MeshBasicMaterial({color: col}),
    );
    arc.position.set(0, 0.35, -1.65);
    scene.add(arc);
  });

  // Main cute cloud group
  const cloudGroup = new THREE.Group();
  cloudGroup.position.set(0, 1.25, 0);
  scene.add(cloudGroup);

  const cloudMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.72});
  const puffSpecs: Array<[number, number, number, number]> = [
    [0, 0.0, 0, 0.92],
    [-0.88, -0.15, 0.08, 0.72],
    [0.88, -0.15, -0.05, 0.72],
    [-0.45, 0.56, 0.1, 0.62],
    [0.45, 0.54, -0.08, 0.64],
    [-1.42, -0.32, 0, 0.45],
    [1.42, -0.32, 0, 0.45],
  ];
  const puffs = puffSpecs.map(([x, y, z, r], i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), cloudMat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.userData.puffIdx = i;
    cloudGroup.add(m);
    clickTargets.push(m);
    return {mesh: m, sy: 1, vy: 0};
  });

  // Sleepy cute eyes & rosy cheeks
  const eyeMat = new THREE.MeshBasicMaterial({color: 0x3b4856});
  const eL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.05), eyeMat);
  eL.position.set(-0.34, 0.12, 0.88);
  const eR = eL.clone();
  eR.position.x = 0.34;
  const cheekMat = new THREE.MeshBasicMaterial({color: 0xf9a8b8, transparent: true, opacity: 0.75});
  const cL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), cheekMat);
  cL.scale.set(1.2, 0.65, 0.4);
  cL.position.set(-0.56, -0.06, 0.82);
  const cR = cL.clone();
  cR.position.x = 0.56;
  cloudGroup.add(eL, eR, cL, cR);

  // Orbiting little golden stars
  const starMat = new THREE.MeshStandardMaterial({color: 0xf7c948, emissive: 0xe6a820, emissiveIntensity: 0.25, roughness: 0.25});
  const stars = Array.from({length: 5}, (_, i) => {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), starMat);
    s.userData.a = (i / 5) * Math.PI * 2;
    scene.add(s);
    return s;
  });

  let mainSy = 1, mainVy = 0;

  const poke = (idx?: number) => {
    mainSy = 0.78;
    mainVy = 4.6;
    if (typeof idx === 'number' && puffs[idx]) {
      puffs[idx].sy = 0.55;
      puffs[idx].vy = 6.8;
    } else {
      puffs.forEach((p, i) => { p.sy = 0.68 + (i % 2) * 0.1; p.vy = 5.4; });
    }
    playSquish(getMuted(), true);
    bumpScore();
    setStatus('Bồng bềnh! Đám mây bông phồng lên êm ru!');
  };

  return {
    primaryAction: () => poke(),
    secondaryAction: () => {
      puffs.forEach((p) => { p.vy = 8.2; });
      playSquish(getMuted(), true);
      bumpScore();
      setStatus('Thổi gió nhẹ — mây và sao bay bồng bềnh!');
    },
    primaryLabel: 'Chạm đám mây',
    secondaryLabel: 'Thổi gió bồng bềnh',
    initialStatus: 'Chạm vào từng cụm mây bông trắng mềm giữa cầu vồng!',
    onPointerDown: (hit) => poke(hit?.object.userData.puffIdx),
    update(dt, elapsed, pointerNdc) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerNdc.x * 0.6, 3, dt);
      camera.lookAt(0, 1.25, 0);

      mainVy += ((1 - mainSy) * 110 - mainVy * 6.0) * dt;
      mainSy = THREE.MathUtils.clamp(mainSy + mainVy * dt, 0.72, 1.3);
      cloudGroup.scale.set(1 / Math.sqrt(mainSy), mainSy, 1 / Math.sqrt(mainSy));
      cloudGroup.position.y = 1.28 + Math.sin(elapsed * 1.4) * 0.14;

      puffs.forEach((p) => {
        p.vy += ((1 - p.sy) * 130 - p.vy * 6.5) * dt;
        p.sy = THREE.MathUtils.clamp(p.sy + p.vy * dt, 0.5, 1.42);
        p.mesh.scale.set(1 / Math.sqrt(p.sy), p.sy, 1 / Math.sqrt(p.sy));
      });

      stars.forEach((s, i) => {
        const a = (s.userData.a as number) + elapsed * 0.55;
        s.position.set(Math.cos(a) * 2.55, 1.55 + Math.sin(a * 2 + i) * 0.48, Math.sin(a) * 1.2);
        s.rotation.y = elapsed * 1.8 + i;
      });
    },
  };
}

/* =========================================================
 * 7. JELLY DRIP (m-260): Two-tier Berry Honey Drip Cake!
 * ======================================================= */
export function buildJellyDripScene(ctx: Asmr3DCtx): Asmr3DInstance {
  const {scene, camera, renderer, getMuted, bumpScore, setStatus, clickTargets} = ctx;
  scene.background = new THREE.Color(0xf4ebf4);
  scene.fog = new THREE.Fog(0xf4ebf4, 12, 26);
  camera.position.set(0, 2.75, 5.4);
  camera.lookAt(0, 1.0, 0);

  addTableBase(scene, renderer, '#f5edf4', '#e0d2e2');

  // Ceramic pedestal stand
  const standMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.18, metalness: 0.05});
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.0, 0.45, 28), standMat);
  foot.position.y = 0.22;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.75, 0.18, 40), standMat);
  top.position.y = 0.52;
  top.receiveShadow = true;
  scene.add(foot, top);
  scene.add(createContactShadow(1.6, 0.25));

  const cakeGroup = new THREE.Group();
  cakeGroup.position.y = 0.61;
  scene.add(cakeGroup);

  const jellyMat = new THREE.MeshPhysicalMaterial({
    color: 0xc091de,
    roughness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  const dripMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7b8c9,
    roughness: 0.08,
    clearcoat: 1.0,
  });

  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.42, 0.92, 36), jellyMat);
  tier1.position.y = 0.46;
  tier1.castShadow = true;
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.95, 0.68, 32), jellyMat);
  tier2.position.y = 1.24;
  tier2.castShadow = true;
  const syrupCap = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.88, 0.14, 32), dripMat);
  syrupCap.position.y = 1.56;
  cakeGroup.add(tier1, tier2, syrupCap);
  clickTargets.push(tier1, tier2, syrupCap);

  // 7 glossy cascading syrup drips around both tiers
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const len = 0.22 + (i % 3) * 0.16;
    const d = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, len, 6, 10), dripMat);
    d.position.set(Math.cos(a) * 0.88, 1.4 - len * 0.5, Math.sin(a) * 0.88);
    cakeGroup.add(d);
  }
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.56, 0.06, 36), dripMat);
  pool.position.y = 0.03;
  cakeGroup.add(pool);

  // Falling pearl droplets
  const pearls = Array.from({length: 6}, (_, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), dripMat);
    const a = (i / 6) * Math.PI * 2;
    m.position.set(Math.cos(a) * 1.15, 0.9, Math.sin(a) * 1.15);
    cakeGroup.add(m);
    return {mesh: m, a, y: 0.9 - (i % 3) * 0.25, spd: 0.45 + (i % 3) * 0.18};
  });

  let sy = 1, vy = 0, sw = 0, swv = 0;
  const palettes = [
    [0xc091de, 0xf7b8c9],
    [0x72c2a8, 0xfff3d1],
    [0xf29f6d, 0xfff0e6],
  ];
  let palIdx = 0;

  const wobble = () => {
    sy = 0.68;
    vy = 5.8;
    swv = 4.2;
    playSquish(getMuted(), 'slime');
    bumpScore();
    setStatus('Rung rinh! Lớp thạch mọng nước trượt siro ngọt lịm!');
  };

  return {
    primaryAction: wobble,
    secondaryAction: () => {
      palIdx = (palIdx + 1) % palettes.length;
      jellyMat.color.setHex(palettes[palIdx][0]);
      dripMat.color.setHex(palettes[palIdx][1]);
      wobble();
      setStatus('Đã đổi hương vị bánh thạch mới!');
    },
    primaryLabel: 'Rung tháp thạch',
    secondaryLabel: 'Đổi vị siro',
    initialStatus: 'Chạm tháp thạch 2 tầng để ngắm siro chảy óng ánh!',
    onPointerDown: wobble,
    update(dt, _elapsed, pointerNdc) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerNdc.x * 0.5, 3, dt);
      camera.lookAt(0, 1.0, 0);

      vy += ((1 - sy) * 130 - vy * 5.2) * dt;
      sy = THREE.MathUtils.clamp(sy + vy * dt, 0.58, 1.4);
      cakeGroup.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));

      swv += ((0 - sw) * 90 - swv * 4.0) * dt;
      sw += swv * dt;
      tier2.rotation.z = sw * 0.16;
      syrupCap.rotation.z = sw * 0.16;

      pearls.forEach((p) => {
        p.y -= p.spd * dt;
        if (p.y < 0.08) p.y = 0.96;
        p.mesh.position.set(Math.cos(p.a) * 1.38, p.y, Math.sin(p.a) * 1.38);
      });
    },
  };
}
