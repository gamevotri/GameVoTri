import * as THREE from 'three';

/** Procedural water ripple texture (sRGB) */
export function makeWaterTexture(renderer: THREE.WebGLRenderer, tint = '#2e8fa8', highlight = '#7fd4e6'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = highlight;
  for (let i = 0; i < 28; i++) {
    ctx.globalAlpha = 0.14 + (i % 4) * 0.05;
    ctx.lineWidth = 2 + (i % 2);
    const y = (i / 28) * 256;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      ctx.lineTo(x, y + Math.sin(x * 0.05 + i * 1.1) * 5);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/** Procedural stadium running track texture */
export function makeTrackTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c85838';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,200,0.09)' : 'rgba(90,26,14,0.12)';
    ctx.fillRect((i * 53) % 256, (i * 97) % 256, 3, 3);
  }
  ctx.fillStyle = '#f6f2e8';
  ctx.fillRect(0, 0, 6, 256);
  ctx.fillRect(125, 0, 6, 256);
  ctx.fillRect(250, 0, 6, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 12);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/** Procedural striped soccer pitch texture */
export function makePitchTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#4d9652' : '#438949';
    ctx.fillRect((i * 512) / stripes, 0, 512 / stripes, 256);
  }
  ctx.strokeStyle = 'rgba(250,248,242,0.88)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.beginPath();
  ctx.moveTo(256, 10);
  ctx.lineTo(256, 246);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 128, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(10, 74, 62, 108);
  ctx.strokeRect(440, 74, 62, 108);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/** Procedural asphalt circuit texture */
export function makeAsphaltTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#474c54';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect((i * 61) % 256, (i * 89) % 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/** Procedural checkered finish banner texture */
export function makeCheckeredTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const sz = 16;
  for (let y = 0; y < 64 / sz; y++) {
    for (let x = 0; x < 256 / sz; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#1e1d1a' : '#f7f4ec';
      ctx.fillRect(x * sz, y * sz, sz, sz);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export interface CharacterRig {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  body: THREE.Group;
}

/** Composite 10-part stylized character pivoted at bottom-center (y = 0 at shoes). */
export function buildCharacter(jerseyHex: number, accentHex: number, scale = 1, chunky = false): CharacterRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const skinMat = new THREE.MeshStandardMaterial({color: 0xf4cfa8, roughness: 0.62, metalness: 0.02});
  const jerseyMat = new THREE.MeshStandardMaterial({color: jerseyHex, roughness: 0.55, metalness: 0.05});
  const accentMat = new THREE.MeshStandardMaterial({color: accentHex, roughness: 0.42, metalness: 0.12});
  const shoeMat = new THREE.MeshStandardMaterial({color: 0x26282e, roughness: 0.72, metalness: 0.08});
  const eyeMat = new THREE.MeshStandardMaterial({color: 0x1a1917, roughness: 0.25, metalness: 0.2});
  const shortsMat = new THREE.MeshStandardMaterial({color: 0xf5f0e6, roughness: 0.78, metalness: 0.02});

  const wMul = chunky ? 1.42 : 1;

  // Legs
  const buildLeg = (xOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.44, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * wMul, 0.1 * wMul, 0.36, 10), shortsMat);
    thigh.position.y = -0.16;
    thigh.castShadow = true;
    leg.add(thigh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22 * wMul, 0.12, 0.34), shoeMat);
    shoe.position.set(0, -0.38, 0.06);
    shoe.castShadow = true;
    leg.add(shoe);
    return leg;
  };
  const leftLeg = buildLeg(-0.16 * wMul);
  const rightLeg = buildLeg(0.16 * wMul);
  body.add(leftLeg, rightLeg);

  // Torso (jersey + belt/sash)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * wMul, 0.25 * wMul, 0.58, 12), jerseyMat);
  torso.position.y = 0.72;
  torso.castShadow = true;
  body.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * wMul, 0.26 * wMul, 0.12, 12), accentMat);
  belt.position.y = 0.48;
  body.add(belt);

  // Backpack / number plate accent
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32 * wMul, 0.34, 0.14), accentMat);
  pack.position.set(0, 0.75, -0.26 * wMul);
  pack.castShadow = true;
  body.add(pack);

  // Head + visor cap + eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), skinMat);
  head.position.y = 1.24;
  head.castShadow = true;
  body.add(head);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    jerseyMat,
  );
  cap.position.y = 1.27;
  cap.castShadow = true;
  body.add(cap);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.04, 14, 1, false, -0.9, 1.8), accentMat);
  brim.position.set(0, 1.31, 0.1);
  body.add(brim);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
  eyeL.position.set(-0.085, 1.22, 0.22);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.085;
  body.add(eyeL, eyeR);

  // Arms
  const buildArm = (xOff: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOff, 0.94, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * wMul, 0.075 * wMul, 0.36, 10), jerseyMat);
    sleeve.position.y = -0.18;
    sleeve.castShadow = true;
    arm.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085 * wMul, 10, 10), skinMat);
    hand.position.y = -0.38;
    arm.add(hand);
    return arm;
  };
  const leftArm = buildArm(-0.34 * wMul);
  const rightArm = buildArm(0.34 * wMul);
  body.add(leftArm, rightArm);

  group.scale.setScalar(scale);
  return {group, leftArm, rightArm, leftLeg, rightLeg, body};
}

/** Composite kayak / boat with hull, cockpit, bench, paddle & flag. */
export function buildBoat(hullHex: number, trimHex: number): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({color: hullHex, roughness: 0.36, metalness: 0.08});
  const trimMat = new THREE.MeshStandardMaterial({color: trimHex, roughness: 0.45, metalness: 0.15});
  const woodMat = new THREE.MeshStandardMaterial({color: 0x8b5a34, roughness: 0.78, metalness: 0.02});

  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 2.1), hullMat);
  hull.position.y = 0.17;
  hull.castShadow = true;
  g.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.67, 0.95, 4), hullMat);
  bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
  bow.scale.set(1, 1, 0.5);
  bow.position.set(0, 0.18, 1.52);
  bow.castShadow = true;
  g.add(bow);

  const stern = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.65, 4), trimMat);
  stern.rotation.set(-Math.PI / 2, Math.PI / 4, 0);
  stern.scale.set(1, 1, 0.5);
  stern.position.set(0, 0.18, -1.36);
  g.add(stern);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.08, 2.08), trimMat);
  stripe.position.y = 0.28;
  g.add(stripe);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.42), woodMat);
  seat.position.set(0, 0.34, -0.15);
  g.add(seat);

  const oarShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 6), woodMat);
  oarShaft.rotation.z = Math.PI / 2;
  oarShaft.position.set(0, 0.46, 0.18);
  g.add(oarShaft);

  const paddleL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.16), trimMat);
  paddleL.position.set(-0.98, 0.46, 0.18);
  const paddleR = paddleL.clone();
  paddleR.position.x = 0.98;
  g.add(paddleL, paddleR);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6), trimMat);
  pole.position.set(0, 0.72, -0.92);
  g.add(pole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.03), hullMat);
  flag.position.set(0.2, 1.0, -0.92);
  g.add(flag);

  return g;
}

/** Composite mini-kart with chassis, seat, spoiler, 4 wheels & driver helmet. */
export function buildKart(bodyHex: number, trimHex: number): {group: THREE.Group; wheels: THREE.Mesh[]} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({color: bodyHex, roughness: 0.32, metalness: 0.28});
  const trimMat = new THREE.MeshStandardMaterial({color: trimHex, roughness: 0.35, metalness: 0.3});
  const tireMat = new THREE.MeshStandardMaterial({color: 0x222326, roughness: 0.85, metalness: 0.05});
  const rimMat = new THREE.MeshStandardMaterial({color: 0xdedad2, roughness: 0.25, metalness: 0.72});
  const lightMat = new THREE.MeshStandardMaterial({color: 0xfff3c4, emissive: 0xffd275, emissiveIntensity: 0.45, roughness: 0.2});

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 1.85), bodyMat);
  base.position.y = 0.28;
  base.castShadow = true;
  group.add(base);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 0.62), trimMat);
  nose.position.set(0, 0.26, 0.96);
  group.add(nose);

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.72), new THREE.MeshStandardMaterial({color: 0x2b2d34, roughness: 0.7}));
  cockpit.position.set(0, 0.46, -0.08);
  group.add(cockpit);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), trimMat);
  helmet.position.set(0, 0.78, -0.05);
  helmet.castShadow = true;
  group.add(helmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.14), new THREE.MeshStandardMaterial({color: 0x1a2634, roughness: 0.12, metalness: 0.8}));
  visor.position.set(0, 0.78, 0.18);
  group.add(visor);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.34), trimMat);
  wing.position.set(0, 0.74, -0.88);
  wing.castShadow = true;
  group.add(wing);

  const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.12), bodyMat);
  strutL.position.set(-0.36, 0.56, -0.86);
  const strutR = strutL.clone();
  strutR.position.x = 0.36;
  group.add(strutL, strutR);

  const lampL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 10), lightMat);
  lampL.rotation.x = Math.PI / 2;
  lampL.position.set(-0.3, 0.32, 1.28);
  const lampR = lampL.clone();
  lampR.position.x = 0.3;
  group.add(lampL, lampR);

  const wheels: THREE.Mesh[] = [];
  const wheelCoords: [number, number, number][] = [
    [-0.64, 0.24, 0.62],
    [0.64, 0.24, 0.62],
    [-0.68, 0.27, -0.58],
    [0.68, 0.27, -0.58],
  ];
  for (const [wx, wy, wz] of wheelCoords) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wy, wy, 0.22, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(wy * 0.45, wy * 0.45, 0.24, 10), rimMat);
    tire.add(hub);
    group.add(tire);
    wheels.push(tire);
  }
  return {group, wheels};
}

/** Composite toy tank with treads, sloped hull, rotating turret, barrel & hatch. */
export function buildTank(hullHex: number, turretHex: number): {group: THREE.Group; turret: THREE.Group} {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({color: hullHex, roughness: 0.48, metalness: 0.2});
  const turretMat = new THREE.MeshStandardMaterial({color: turretHex, roughness: 0.42, metalness: 0.28});
  const treadMat = new THREE.MeshStandardMaterial({color: 0x2a2926, roughness: 0.88, metalness: 0.08});

  const treadL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 1.56), treadMat);
  treadL.position.set(-0.56, 0.19, 0);
  treadL.castShadow = true;
  const treadR = treadL.clone();
  treadR.position.x = 0.56;
  group.add(treadL, treadR);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.42, 1.38), hullMat);
  hull.position.set(0, 0.34, 0);
  hull.castShadow = true;
  group.add(hull);

  const turret = new THREE.Group();
  turret.position.set(0, 0.62, -0.04);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.34, 10), turretMat);
  head.castShadow = true;
  turret.add(head);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 1.05, 10), treadMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.04, 0.68);
  barrel.castShadow = true;
  turret.add(barrel);
  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10), hullMat);
  hatch.position.set(0, 0.2, -0.08);
  turret.add(hatch);
  group.add(turret);

  return {group, turret};
}

/** Composite swimming 3D fish. */
export function buildFish(bodyHex: number, finHex: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({color: bodyHex, roughness: 0.32, metalness: 0.24});
  const finMat = new THREE.MeshStandardMaterial({color: finHex, roughness: 0.45, metalness: 0.15});
  const eyeMat = new THREE.MeshStandardMaterial({color: 0x111111, roughness: 0.2});

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), bodyMat);
  body.scale.set(0.55, 0.78, 1.45);
  g.add(body);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.44, 4), finMat);
  tail.rotation.x = -Math.PI / 2;
  tail.scale.set(0.2, 1, 1);
  tail.position.z = -0.58;
  g.add(tail);

  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 4), finMat);
  dorsal.scale.set(0.2, 1, 1.2);
  dorsal.position.set(0, 0.3, -0.05);
  g.add(dorsal);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
  eyeL.position.set(0.12, 0.08, 0.32);
  const eyeR = eyeL.clone();
  eyeR.position.x = -0.12;
  g.add(eyeL, eyeR);

  g.scale.setScalar(scale);
  return g;
}

/** Composite pine tree with trunk and 3 layered cones. */
export function buildPineTree(scale = 1, snowy = false): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 1.0, 8),
    new THREE.MeshStandardMaterial({color: 0x6b472a, roughness: 0.88}),
  );
  trunk.position.y = 0.5;
  trunk.castShadow = true;
  g.add(trunk);

  const leafCol = snowy ? 0x3a6f5e : 0x377048;
  const leafMat = new THREE.MeshStandardMaterial({color: leafCol, roughness: 0.76});
  const snowMat = new THREE.MeshStandardMaterial({color: 0xf1f5f8, roughness: 0.65});

  [
    {r: 1.05, h: 1.4, y: 1.45},
    {r: 0.82, h: 1.25, y: 2.25},
    {r: 0.55, h: 1.1, y: 2.95},
  ].forEach((tier) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 8), leafMat);
    cone.position.y = tier.y;
    cone.castShadow = true;
    g.add(cone);
    if (snowy) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(tier.r * 0.62, tier.h * 0.45, 8), snowMat);
      cap.position.y = tier.y + tier.h * 0.28;
      g.add(cap);
    }
  });
  g.scale.setScalar(scale);
  return g;
}

/** Composite tropical palm tree. */
export function buildPalmTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({color: 0x9b7048, roughness: 0.85});
  const frondMat = new THREE.MeshStandardMaterial({color: 0x458f48, roughness: 0.68});
  const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 2.4, 8), trunkMat);
  seg.position.y = 1.2;
  seg.rotation.z = 0.08;
  seg.castShadow = true;
  g.add(seg);

  for (let i = 0; i < 6; i++) {
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 1.5), frondMat);
    const ang = (i / 6) * Math.PI * 2;
    frond.position.set(Math.sin(ang) * 0.55 - 0.1, 2.38, Math.cos(ang) * 0.55);
    frond.rotation.y = ang;
    frond.rotation.x = 0.35;
    frond.castShadow = true;
    g.add(frond);
  }
  g.scale.setScalar(scale);
  return g;
}

/** Composite fluffy sky cloud. */
export function buildCloud(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.9, metalness: 0});
  [
    {x: 0, y: 0, r: 0.9},
    {x: -0.75, y: -0.18, r: 0.68},
    {x: 0.78, y: -0.2, r: 0.64},
    {x: 0.25, y: 0.32, r: 0.58},
  ].forEach((p) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(p.r, 12, 10), mat);
    s.position.set(p.x, p.y, 0);
    s.scale.y = 0.65;
    g.add(s);
  });
  g.scale.setScalar(scale);
  return g;
}
