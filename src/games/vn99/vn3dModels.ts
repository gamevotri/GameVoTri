import * as THREE from 'three';

function makeCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export interface PigRig {
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  hitMeshes: THREE.Mesh[];
  mudMeshes: THREE.Mesh[];
  foamGroup: THREE.Group;
  headGroup: THREE.Group;
  tailGroup: THREE.Group;
}

function createMudPatchTexture(variant: 0 | 1 | 2 | 3): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const palettes: Record<0 | 1 | 2 | 3, [string, string, string]> = {
    0: ['#5C3A21', '#3E2412', '#7A5230'], // Cracked clay mud
    1: ['#47311E', '#2A1B0E', '#6B4E31'], // Wet dark mud splatter
    2: ['#4E5A28', '#333D18', '#6B7738'], // Grass & moss grime
    3: ['#3B2D26', '#1F1713', '#5E4B41'], // Oily dark puddle grime
  };
  const [base, dark, light] = palettes[variant];

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Organic multi-tone blotches
  for (let i = 0; i < 42; i++) {
    const x = ((i * 37 + variant * 19) % 108) + 10;
    const y = ((i * 53 + variant * 29) % 108) + 10;
    const r = 6 + ((i * 11) % 14);
    ctx.fillStyle = i % 3 === 0 ? light : dark;
    ctx.globalAlpha = 0.35 + ((i * 7) % 5) * 0.08;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cracks or grit speckles
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = dark;
  ctx.lineWidth = variant === 0 ? 2 : 1.2;
  for (let c = 0; c < 10; c++) {
    const sx = ((c * 29 + 17) % 90) + 18;
    const sy = ((c * 43 + 11) % 90) + 18;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + ((c % 2 ? 1 : -1) * 16), sy + 12);
    ctx.lineTo(sx + ((c % 3 ? -1 : 1) * 10), sy + 24);
    ctx.stroke();
  }

  // Grit & pebble flecks
  ctx.globalAlpha = 0.75;
  for (let p = 0; p < 55; p++) {
    ctx.fillStyle = p % 2 === 0 ? '#1C140D' : '#9C7A54';
    ctx.fillRect(((p * 31) % 120) + 4, ((p * 47) % 120) + 4, 2.5, 2.5);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Composite 3D pig with 4-sided diverse textured mud patches, snout, ears, hooves, curly tail, and soap foam group. */
export function buildPig3D(withInitialMud = true): PigRig {
  const group = new THREE.Group();
  const pinkMat = new THREE.MeshStandardMaterial({color: 0xf9a8b8, roughness: 0.45, metalness: 0.04});
  const darkPinkMat = new THREE.MeshStandardMaterial({color: 0xec7c96, roughness: 0.4, metalness: 0.05});
  const hoofMat = new THREE.MeshStandardMaterial({color: 0x4a3538, roughness: 0.72, metalness: 0.08});
  const eyeMat = new THREE.MeshStandardMaterial({color: 0x1a1917, roughness: 0.14, metalness: 0.15});
  const glintMat = new THREE.MeshBasicMaterial({color: 0xffffff});
  const hitMeshes: THREE.Mesh[] = [];

  // Body (rounded ellipsoid)
  const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(1.18, 28, 22), pinkMat);
  bodyMesh.scale.set(1.22, 0.92, 0.92);
  bodyMesh.position.y = 1.38;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);
  hitMeshes.push(bodyMesh);

  // 4 sturdy legs + hooves grounded at y=0
  const legOffsets: Array<[number, number]> = [
    [-0.78, 0.46],
    [0.78, 0.46],
    [-0.78, -0.46],
    [0.78, -0.46],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.72, 16), pinkMat);
    leg.position.set(lx, 0.56, lz);
    leg.castShadow = true;
    group.add(leg);
    hitMeshes.push(leg);

    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.22, 14), hoofMat);
    hoof.position.set(lx, 0.11, lz);
    hoof.castShadow = true;
    group.add(hoof);
  }

  // Head assembly
  const headGroup = new THREE.Group();
  headGroup.position.set(1.18, 1.56, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.74, 24, 20), pinkMat);
  head.scale.set(1.04, 0.94, 0.98);
  head.castShadow = true;
  headGroup.add(head);
  hitMeshes.push(head);

  // Snout + nostrils
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.3, 20), darkPinkMat);
  snout.rotation.z = -Math.PI / 2;
  snout.position.set(0.68, -0.06, 0);
  snout.castShadow = true;
  headGroup.add(snout);
  hitMeshes.push(snout);

  for (const nz of [-0.1, 0.1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), hoofMat);
    nostril.scale.set(0.5, 1.1, 0.85);
    nostril.position.set(0.82, -0.05, nz);
    headGroup.add(nostril);
  }

  // Eyes + sparkle glints
  for (const ez of [-0.32, 0.32]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), eyeMat);
    eye.position.set(0.56, 0.22, ez);
    headGroup.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), glintMat);
    glint.position.set(0.63, 0.26, ez - Math.sign(ez) * 0.02);
    headGroup.add(glint);
  }

  // Floppy ears
  for (const ez of [-0.46, 0.46]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 12), darkPinkMat);
    ear.position.set(0.18, 0.62, ez);
    ear.rotation.x = Math.sign(ez) * 0.58;
    ear.rotation.z = -0.35;
    ear.castShadow = true;
    headGroup.add(ear);
  }
  group.add(headGroup);

  // Curly tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(-1.38, 1.48, 0);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.24, 0.18, 0.12),
    new THREE.Vector3(-0.36, 0.02, -0.14),
    new THREE.Vector3(-0.48, 0.22, 0.08),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.065, 10, false), darkPinkMat);
  tail.castShadow = true;
  tailGroup.add(tail);
  group.add(tailGroup);

  // 4-sided diverse textured mud & grime patches (clay, wet splatter, grass stain, puddle grime)
  const mudMeshes: THREE.Mesh[] = [];
  if (withInitialMud) {
    const mudTextures = [
      createMudPatchTexture(0),
      createMudPatchTexture(1),
      createMudPatchTexture(2),
      createMudPatchTexture(3),
    ];
    const sideSpecs: Array<{
      pos: [number, number, number];
      scale: [number, number, number];
      rot?: [number, number, number];
      side: number;
      variant: 0 | 1 | 2 | 3;
      kindLabel: string;
    }> = [
      // side 0: left flank (+z)
      {pos: [-0.18, 1.46, 0.99], scale: [0.48, 0.36, 0.16], rot: [0.1, 0.05, 0.2], side: 0, variant: 0, kindLabel: 'bùn khô'},
      {pos: [0.42, 1.18, 0.93], scale: [0.34, 0.25, 0.15], rot: [0.2, 0.25, -0.3], side: 0, variant: 1, kindLabel: 'bùn ướt'},
      {pos: [-0.66, 1.66, 0.82], scale: [0.32, 0.24, 0.15], rot: [-0.15, -0.2, 0.4], side: 0, variant: 2, kindLabel: 'rêu cỏ'},
      {pos: [0.05, 1.92, 0.72], scale: [0.35, 0.18, 0.22], rot: [-0.45, 0, 0.1], side: 0, variant: 3, kindLabel: 'vết lầy'},
      {pos: [0.76, 0.72, 0.48], scale: [0.22, 0.24, 0.18], side: 0, variant: 1, kindLabel: 'bùn chân'},
      // side 1: right flank (-z)
      {pos: [-0.12, 1.4, -0.99], scale: [0.5, 0.36, 0.16], rot: [-0.1, 0.1, -0.2], side: 1, variant: 1, kindLabel: 'bùn ướt'},
      {pos: [0.44, 1.24, -0.93], scale: [0.34, 0.26, 0.15], rot: [-0.2, -0.2, 0.3], side: 1, variant: 2, kindLabel: 'rêu cỏ'},
      {pos: [-0.66, 1.56, -0.82], scale: [0.35, 0.26, 0.15], rot: [0.15, 0.2, -0.4], side: 1, variant: 0, kindLabel: 'bùn khô'},
      {pos: [-0.2, 1.95, -0.68], scale: [0.34, 0.18, 0.22], rot: [0.45, 0, 0], side: 1, variant: 3, kindLabel: 'vết lầy'},
      {pos: [-0.76, 0.7, -0.48], scale: [0.22, 0.24, 0.18], side: 1, variant: 0, kindLabel: 'bùn chân'},
      // side 2: front & head (+x)
      {pos: [1.56, 1.88, 0.26], scale: [0.24, 0.2, 0.22], side: 2, variant: 0, kindLabel: 'bùn trán'},
      {pos: [1.3, 1.18, -0.25], scale: [0.26, 0.2, 0.24], side: 2, variant: 1, kindLabel: 'bùn má'},
      {pos: [0.95, 2.04, -0.18], scale: [0.3, 0.16, 0.26], side: 2, variant: 2, kindLabel: 'rêu gáy'},
      {pos: [1.82, 1.52, 0.04], scale: [0.16, 0.18, 0.22], side: 2, variant: 3, kindLabel: 'vết mõm'},
      // side 3: back & top (-x)
      {pos: [-1.18, 1.62, 0.22], scale: [0.26, 0.3, 0.36], side: 3, variant: 1, kindLabel: 'bùn mông'},
      {pos: [-1.12, 1.22, -0.28], scale: [0.28, 0.24, 0.32], side: 3, variant: 3, kindLabel: 'vết lầy'},
      {pos: [-0.45, 2.25, 0.06], scale: [0.44, 0.16, 0.38], side: 3, variant: 0, kindLabel: 'bùn lưng'},
      {pos: [-0.88, 1.98, 0.32], scale: [0.26, 0.18, 0.24], side: 3, variant: 2, kindLabel: 'rêu lưng'},
    ];

    for (let i = 0; i < sideSpecs.length; i++) {
      const sp = sideSpecs[i];
      const mMat = new THREE.MeshStandardMaterial({
        map: mudTextures[sp.variant],
        roughness: sp.variant === 1 || sp.variant === 3 ? 0.38 : 0.92,
        metalness: sp.variant === 3 ? 0.08 : 0.02,
        transparent: true,
        opacity: 0.95,
      });
      // Slight organic geometry variation per patch
      const geo = i % 2 === 0 ? new THREE.DodecahedronGeometry(1, 1) : new THREE.SphereGeometry(1, 14, 12);
      const m = new THREE.Mesh(geo, mMat);
      m.position.set(...sp.pos);
      m.scale.set(...sp.scale);
      if (sp.rot) m.rotation.set(...sp.rot);
      const isStubborn = sp.variant !== 2;
      m.userData = {
        side: sp.side,
        dirt: 1.2,
        soapBoost: 0,
        stubborn: isStubborn,
        origScale: [...sp.scale],
        kindLabel: sp.kindLabel,
      };
      group.add(m);
      mudMeshes.push(m);
    }
  }

  const foamGroup = new THREE.Group();
  group.add(foamGroup);

  return {group, bodyMesh, hitMeshes, mudMeshes, foamGroup, headGroup, tailGroup};
}

export interface SprayNozzleRig {
  group: THREE.Group;
  triggerMesh: THREE.Mesh;
  tipMesh: THREE.Mesh;
  tipMat: THREE.MeshStandardMaterial;
  triggerMat: THREE.MeshStandardMaterial;
}

/** Composite 3D high-pressure spray nozzle with trigger button ("vòi nút") and swappable tip. */
export function buildSprayNozzle3D(): SprayNozzleRig {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.42, metalness: 0.25});
  const metalMat = new THREE.MeshStandardMaterial({color: 0xd1d5db, roughness: 0.2, metalness: 0.88});
  const tipMat = new THREE.MeshStandardMaterial({color: 0x0284c7, roughness: 0.28, metalness: 0.35});
  const triggerMat = new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.35, metalness: 0.1});

  // Grip handle
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.22), bodyMat);
  grip.position.set(0, -0.24, 0.16);
  grip.rotation.x = 0.26;
  grip.castShadow = true;
  group.add(grip);

  // Trigger button ("nút cò bóp")
  const triggerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.14), triggerMat);
  triggerMesh.position.set(0, -0.14, 0.02);
  triggerMesh.rotation.x = 0.18;
  group.add(triggerMesh);

  // Top thumb valve button
  const thumbBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 14), triggerMat);
  thumbBtn.position.set(0, 0.15, 0.14);
  group.add(thumbBtn);

  // Gun body & chrome barrel
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.48), bodyMat);
  housing.position.set(0, 0.04, 0.04);
  housing.castShadow = true;
  group.add(housing);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.54, 16), metalMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.04, -0.44);
  barrel.castShadow = true;
  group.add(barrel);

  // Swappable nozzle head tip (points toward -Z)
  const tipMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.14, 16), tipMat);
  tipMesh.rotation.x = Math.PI / 2;
  tipMesh.position.set(0, 0.04, -0.74);
  group.add(tipMesh);

  // Flexible hose curve at grip base
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.5, 0.24),
    new THREE.Vector3(0.08, -0.85, 0.5),
    new THREE.Vector3(0.28, -1.15, 0.85),
  ]);
  const hose = new THREE.Mesh(
    new THREE.TubeGeometry(hoseCurve, 12, 0.042, 8, false),
    new THREE.MeshStandardMaterial({color: 0x0ea5e9, roughness: 0.55, metalness: 0.08}),
  );
  group.add(hose);

  return {group, triggerMesh, tipMesh, tipMat, triggerMat};
}

/** Composite 3D pastel soap bar with bubbly crown for Spa/Soap scrubbing mode. */
export function buildSoapBar3D(): THREE.Group {
  const group = new THREE.Group();
  const soapMat = new THREE.MeshStandardMaterial({color: 0xf472b6, roughness: 0.22, metalness: 0.04});
  const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.34, 8, 16), soapMat);
  bar.rotation.z = Math.PI / 2;
  bar.scale.set(1, 0.72, 1.15);
  bar.castShadow = true;
  group.add(bar);

  const sudsMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.2, transparent: true, opacity: 0.88});
  for (const [bx, by, bz, r] of [
    [-0.14, 0.13, 0.06, 0.09],
    [0.05, 0.15, -0.05, 0.11],
    [0.18, 0.12, 0.08, 0.08],
  ] as const) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), sudsMat);
    b.position.set(bx, by, bz);
    group.add(b);
  }
  return group;
}

export interface ToiletRollRig {
  group: THREE.Group;
  paperMesh: THREE.Mesh;
  sheetMesh: THREE.Mesh;
}

/** Composite 3D toilet paper roll mounted on brushed metal bracket with cardboard core. */
export function buildToiletRoll3D(): ToiletRollRig {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({color: 0xc2c8d1, roughness: 0.26, metalness: 0.85});
  const coreMat = new THREE.MeshStandardMaterial({color: 0x9b7653, roughness: 0.88, metalness: 0.02});
  const paperMat = new THREE.MeshStandardMaterial({color: 0xf8f6f0, roughness: 0.86, metalness: 0.0});

  // Wall plate + bracket arms
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 0.16), metalMat);
  backPlate.position.set(0, 2.2, -1.2);
  backPlate.castShadow = true;
  group.add(backPlate);

  for (const sx of [-1.25, 1.25]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 1.35), metalMat);
    arm.position.set(sx, 2.2, -0.58);
    arm.castShadow = true;
    group.add(arm);
  }

  // Axle rod
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.7, 16), metalMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 2.2, 0);
  group.add(rod);

  // Cardboard core
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.18, 28), coreMat);
  core.rotation.z = Math.PI / 2;
  core.position.set(0, 2.2, 0);
  group.add(core);

  // Shrinking paper roll
  const paperMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 2.14, 36), paperMat);
  paperMesh.rotation.z = Math.PI / 2;
  paperMesh.position.set(0, 2.2, 0);
  paperMesh.castShadow = true;
  paperMesh.receiveShadow = true;
  group.add(paperMesh);

  // Trailing hanging sheet
  const sheetMesh = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.8, 0.04), paperMat);
  sheetMesh.position.set(0, 1.3, 1.1);
  sheetMesh.castShadow = true;
  group.add(sheetMesh);

  return {group, paperMesh, sheetMesh};
}

export interface SpinnerRig {
  group: THREE.Group;
  rotor: THREE.Group;
  neonMats: THREE.MeshStandardMaterial[];
}

/** 3-arm metallic beveled Fidget Spinner with glowing neon LED rim rings. */
export function buildSpinnerNeon3D(): SpinnerRig {
  const group = new THREE.Group();
  const rotor = new THREE.Group();
  rotor.position.y = 1.65;
  rotor.rotation.x = Math.PI / 2 - 0.35;
  group.add(rotor);

  const bodyMat = new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.28, metalness: 0.72});
  const chromeMat = new THREE.MeshStandardMaterial({color: 0xe2e8f0, roughness: 0.16, metalness: 0.95});
  const neonMats: THREE.MeshStandardMaterial[] = [];

  // Central hub + bearing cap
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.26, 28), bodyMat);
  hub.castShadow = true;
  rotor.add(hub);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.38, 24), chromeMat);
  rotor.add(cap);

  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.24, 0.52), bodyMat);
    arm.position.set(Math.cos(angle) * 0.74, 0, Math.sin(angle) * 0.74);
    arm.rotation.y = -angle;
    arm.castShadow = true;
    rotor.add(arm);

    const lobe = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.26, 24), bodyMat);
    lobe.position.set(Math.cos(angle) * 1.38, 0, Math.sin(angle) * 1.38);
    lobe.castShadow = true;
    rotor.add(lobe);

    const bearing = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.32, 20), chromeMat);
    bearing.position.set(Math.cos(angle) * 1.38, 0, Math.sin(angle) * 1.38);
    rotor.add(bearing);

    const neonMat = new THREE.MeshStandardMaterial({
      color: i === 0 ? 0x06b6d4 : i === 1 ? 0xec4899 : 0x84cc16,
      emissive: i === 0 ? 0x06b6d4 : i === 1 ? 0xec4899 : 0x84cc16,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    neonMats.push(neonMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 10, 28), neonMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(Math.cos(angle) * 1.38, 0.14, Math.sin(angle) * 1.38);
    rotor.add(ring);
  }

  return {group, rotor, neonMats};
}

export interface CatRig {
  group: THREE.Group;
  headGroup: THREE.Group;
  tailGroup: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  eyeLeft: THREE.Mesh;
  eyeRight: THREE.Mesh;
}

/** Composite sitting 3D cat for Vuốt Ve Hoàng Thượng. */
export function buildCat3D(): CatRig {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({color: 0xf4a261, roughness: 0.68, metalness: 0.02});
  const creamMat = new THREE.MeshStandardMaterial({color: 0xfef3c7, roughness: 0.72});
  const pinkMat = new THREE.MeshStandardMaterial({color: 0xf9a8b8, roughness: 0.5});
  const eyeMat = new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.12, metalness: 0.2});

  // Cushion base
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 1.62, 0.34, 32),
    new THREE.MeshStandardMaterial({color: 0x3f6f62, roughness: 0.88}),
  );
  cushion.position.y = 0.17;
  cushion.receiveShadow = true;
  group.add(cushion);

  // Sitting torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.84, 24, 20), bodyMat);
  torso.scale.set(0.95, 1.15, 0.9);
  torso.position.y = 1.04;
  torso.castShadow = true;
  group.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), creamMat);
  belly.scale.set(0.9, 1.05, 0.45);
  belly.position.set(0, 0.96, 0.52);
  group.add(belly);

  // Paws
  for (const px of [-0.34, 0.34]) {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), creamMat);
    paw.scale.set(1, 0.65, 1.2);
    paw.position.set(px, 0.42, 0.62);
    paw.castShadow = true;
    group.add(paw);
  }

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.02, 0.18);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 20), bodyMat);
  head.scale.set(1.1, 0.95, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  for (const ex of [-0.46, 0.46]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 4), bodyMat);
    ear.position.set(ex, 0.6, 0);
    ear.rotation.z = -Math.sign(ex) * 0.25;
    ear.rotation.y = Math.PI / 4;
    ear.castShadow = true;
    headGroup.add(ear);
    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), pinkMat);
    innerEar.position.set(ex, 0.56, 0.08);
    innerEar.rotation.z = -Math.sign(ex) * 0.25;
    innerEar.rotation.y = Math.PI / 4;
    headGroup.add(innerEar);
  }

  const eyeLeft = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), eyeMat);
  eyeLeft.position.set(-0.26, 0.1, 0.58);
  headGroup.add(eyeLeft);
  const eyeRight = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), eyeMat);
  eyeRight.position.set(0.26, 0.1, 0.58);
  headGroup.add(eyeRight);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.1, 3), pinkMat);
  nose.rotation.x = Math.PI;
  nose.position.set(0, -0.02, 0.66);
  headGroup.add(nose);
  group.add(headGroup);

  // Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0.45, 0.54, -0.58);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.42, 0.34, -0.22),
    new THREE.Vector3(0.55, 0.88, -0.14),
    new THREE.Vector3(0.32, 1.25, 0.12),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 20, 0.11, 10, false), bodyMat);
  tailMesh.castShadow = true;
  tailGroup.add(tailMesh);
  group.add(tailGroup);

  return {group, headGroup, tailGroup, bodyMat, eyeLeft, eyeRight};
}

export interface RubberFaceRig {
  group: THREE.Group;
  nose: THREE.Mesh;
  cheekL: THREE.Mesh;
  cheekR: THREE.Mesh;
  mouth: THREE.Mesh;
  head: THREE.Mesh;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
}

/** Elastic 3D rubber face head supporting 3 distinct styles. */
export function buildRubberFace3D(style: 'chibi' | 'uncle' | 'robot'): RubberFaceRig {
  const group = new THREE.Group();
  const baseColor = style === 'chibi' ? 0xfcd5b5 : style === 'uncle' ? 0xe5b181 : 0x94a3b8;
  const skinMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: style === 'robot' ? 0.3 : 0.44,
    metalness: style === 'robot' ? 0.72 : 0.04,
  });
  const blushMat = new THREE.MeshStandardMaterial({color: style === 'robot' ? 0x38bdf8 : 0xfb7185, roughness: 0.5});
  const noseMat = new THREE.MeshStandardMaterial({color: style === 'robot' ? 0xef4444 : 0xe07a5f, roughness: 0.36});
  const darkMat = new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.25});

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.75, 20), skinMat);
  neck.position.y = 0.38;
  group.add(neck);

  const head = new THREE.Mesh(
    style === 'robot' ? new THREE.BoxGeometry(1.9, 1.9, 1.7) : new THREE.SphereGeometry(1.18, 28, 24),
    skinMat,
  );
  head.position.y = 1.65;
  head.castShadow = true;
  group.add(head);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), noseMat);
  nose.position.set(0, 1.6, 1.05);
  group.add(nose);

  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), blushMat);
  cheekL.scale.set(1.1, 0.78, 0.55);
  cheekL.position.set(-0.62, 1.38, 0.88);
  group.add(cheekL);

  const cheekR = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), blushMat);
  cheekR.scale.set(1.1, 0.78, 0.55);
  cheekR.position.set(0.62, 1.38, 0.88);
  group.add(cheekR);

  for (const ex of [-0.42, 0.42]) {
    const eyeWhite = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 16, 14),
      new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.15}),
    );
    eyeWhite.position.set(ex, 1.95, 0.94);
    group.add(eyeWhite);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), darkMat);
    pupil.position.set(ex, 1.95, 1.1);
    group.add(pupil);
  }

  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.12), darkMat);
  browL.position.set(-0.42, 2.26, 0.96);
  group.add(browL);
  const browR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.12), darkMat);
  browR.position.set(0.42, 2.26, 0.96);
  group.add(browR);

  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.065, 10, 20, Math.PI), darkMat);
  mouth.rotation.z = Math.PI;
  mouth.position.set(0, 1.24, 1.02);
  group.add(mouth);

  // Ears / antennae
  for (const ex of [-1.12, 1.12]) {
    const ear = new THREE.Mesh(
      style === 'robot' ? new THREE.CylinderGeometry(0.08, 0.08, 0.5, 12) : new THREE.SphereGeometry(0.26, 14, 12),
      style === 'robot' ? noseMat : skinMat,
    );
    ear.position.set(ex, 1.68, 0);
    ear.rotation.z = style === 'robot' ? Math.PI / 2 : 0;
    group.add(ear);
  }

  return {group, nose, cheekL, cheekR, mouth, head, browL, browR};
}

export interface PhoneRig {
  group: THREE.Group;
  screenMesh: THREE.Mesh;
  screenCanvas: HTMLCanvasElement;
  screenCtx: CanvasRenderingContext2D;
  screenTex: THREE.CanvasTexture;
}

/** 3D smartphone on angled desk stand with dynamic crackable screen CanvasTexture. */
export function buildPhone3D(renderer: THREE.WebGLRenderer): PhoneRig {
  const group = new THREE.Group();
  const standMat = new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.42, metalness: 0.55});
  const bodyMat = new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.25, metalness: 0.85});

  const standBase = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 1.4), standMat);
  standBase.position.y = 0.07;
  standBase.receiveShadow = true;
  group.add(standBase);

  const standBack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 0.12), standMat);
  standBack.position.set(0, 0.8, -0.35);
  standBack.rotation.x = -0.22;
  group.add(standBack);

  const phone = new THREE.Mesh(new THREE.BoxGeometry(1.76, 3.4, 0.18), bodyMat);
  phone.position.set(0, 1.85, 0.08);
  phone.rotation.x = -0.14;
  phone.castShadow = true;
  group.add(phone);

  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 256;
  screenCanvas.height = 512;
  const screenCtx = screenCanvas.getContext('2d')!;
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 3.16),
    new THREE.MeshStandardMaterial({map: screenTex, roughness: 0.1, metalness: 0.15}),
  );
  screenMesh.position.set(0, 1.85, 0.18);
  screenMesh.rotation.x = -0.14;
  group.add(screenMesh);

  return {group, screenMesh, screenCanvas, screenCtx, screenTex};
}

/** Composite 3D yellow screaming rubber chicken. */
export function buildRubberChicken3D(): {group: THREE.Group; body: THREE.Group; beakTop: THREE.Mesh; beakBot: THREE.Mesh} {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const yellowMat = new THREE.MeshStandardMaterial({color: 0xfacc15, roughness: 0.38, metalness: 0.04});
  const redMat = new THREE.MeshStandardMaterial({color: 0xdc2626, roughness: 0.42});
  const whiteMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.12});
  const blackMat = new THREE.MeshStandardMaterial({color: 0x0f172a, roughness: 0.1});

  // Legs
  for (const lx of [-0.26, 0.26]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.72, 12), redMat);
    leg.position.set(lx, 0.36, 0);
    leg.castShadow = true;
    body.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.42), redMat);
    foot.position.set(lx, 0.04, 0.12);
    body.add(foot);
  }

  // Round torso + stretched neck
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 18), yellowMat);
  torso.scale.set(0.95, 1.18, 0.88);
  torso.position.y = 1.2;
  torso.castShadow = true;
  body.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.9, 16), yellowMat);
  neck.position.y = 2.08;
  neck.castShadow = true;
  body.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 18), yellowMat);
  head.position.y = 2.68;
  head.castShadow = true;
  body.add(head);

  const crest = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), redMat);
  crest.scale.set(0.65, 1.25, 1.5);
  crest.position.set(0, 3.12, -0.04);
  body.add(crest);

  for (const ex of [-0.22, 0.22]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), whiteMat);
    eye.position.set(ex, 2.78, 0.32);
    body.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), blackMat);
    pupil.position.set(ex, 2.78, 0.44);
    body.add(pupil);
  }

  const beakTop = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.46, 10), redMat);
  beakTop.rotation.x = Math.PI / 2 - 0.15;
  beakTop.position.set(0, 2.66, 0.56);
  body.add(beakTop);

  const beakBot = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.4, 10), redMat);
  beakBot.rotation.x = Math.PI / 2 + 0.18;
  beakBot.position.set(0, 2.52, 0.52);
  body.add(beakBot);

  return {group, body, beakTop, beakBot};
}

/** Lathed golden singing bell on wooden stand. */
export function buildGoldenBell3D(): {group: THREE.Group; bellGroup: THREE.Group; striker: THREE.Group} {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({color: 0x6b4226, roughness: 0.78});
  const goldMat = new THREE.MeshStandardMaterial({color: 0xf59e0b, roughness: 0.22, metalness: 0.88});

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, 1.4), woodMat);
  base.position.y = 0.13;
  base.receiveShadow = true;
  group.add(base);

  for (const sx of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 14), woodMat);
    post.position.set(sx, 1.65, 0);
    post.castShadow = true;
    group.add(post);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 0.24), woodMat);
  bar.position.set(0, 3.16, 0);
  bar.castShadow = true;
  group.add(bar);

  const bellGroup = new THREE.Group();
  bellGroup.position.set(0, 2.98, 0);
  const pts = [
    new THREE.Vector2(0.02, 0),
    new THREE.Vector2(0.28, -0.05),
    new THREE.Vector2(0.46, -0.45),
    new THREE.Vector2(0.58, -1.1),
    new THREE.Vector2(0.82, -1.62),
    new THREE.Vector2(0.9, -1.7),
  ];
  const bell = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), goldMat);
  bell.castShadow = true;
  bellGroup.add(bell);
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), goldMat);
  clapper.position.y = -1.65;
  bellGroup.add(clapper);
  group.add(bellGroup);

  const striker = new THREE.Group();
  striker.position.set(1.25, 1.4, 0.55);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 10), woodMat);
  stick.rotation.z = Math.PI / 2;
  stick.position.x = -0.3;
  striker.add(stick);
  const mallet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), new THREE.MeshStandardMaterial({color: 0xd97706, roughness: 0.6}));
  mallet.position.x = -0.88;
  striker.add(mallet);
  group.add(striker);

  return {group, bellGroup, striker};
}

/** Jolly seated 3D Ông Địa figurine radiating golden prosperity when rubbed. */
export function buildOngDia3D(): {group: THREE.Group; belly: THREE.Mesh; head: THREE.Group} {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({color: 0xf59e0b, roughness: 0.28, metalness: 0.72});
  const redMat = new THREE.MeshStandardMaterial({color: 0xdc2626, roughness: 0.45});
  const skinMat = new THREE.MeshStandardMaterial({color: 0xfcd5b5, roughness: 0.42});
  const darkMat = new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.2});

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.65, 0.34, 28), redMat);
  plinth.position.y = 0.17;
  plinth.receiveShadow = true;
  group.add(plinth);

  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.18, 1.15, 24), redMat);
  robe.position.y = 0.88;
  robe.castShadow = true;
  group.add(robe);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.88, 28, 22), skinMat);
  belly.scale.set(1.02, 0.92, 0.95);
  belly.position.set(0, 1.12, 0.4);
  belly.castShadow = true;
  group.add(belly);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.08, 12, 28), goldMat);
  belt.rotation.x = Math.PI / 2 - 0.18;
  belt.position.set(0, 0.82, 0.1);
  group.add(belt);

  const head = new THREE.Group();
  head.position.set(0, 2.15, 0.08);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.66, 24, 20), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const bandana = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.1, 10, 24), goldMat);
  bandana.rotation.x = Math.PI / 2;
  bandana.position.y = 0.26;
  head.add(bandana);

  for (const ex of [-0.24, 0.24]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.08), darkMat);
    eye.position.set(ex, 0.08, 0.6);
    eye.rotation.z = Math.sign(ex) * -0.25;
    head.add(eye);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 18, Math.PI), darkMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.14, 0.6);
  head.add(smile);

  group.add(head);

  // Hand fan
  const fan = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16, 0, Math.PI), goldMat);
  fan.position.set(1.05, 1.38, 0.35);
  fan.rotation.z = -0.35;
  group.add(fan);

  return {group, belly, head};
}

/** Pair of beveled 3D dice with crisp CanvasTexture pips resting inside a wooden felt tray. */
export function buildDicePair3D(renderer: THREE.WebGLRenderer): {
  group: THREE.Group;
  dieA: THREE.Mesh;
  dieB: THREE.Mesh;
} {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({color: 0x6b4226, roughness: 0.72});
  const feltMat = new THREE.MeshStandardMaterial({color: 0x1e5c45, roughness: 0.94});

  const trayFloor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 3.2), feltMat);
  trayFloor.position.y = 0.08;
  trayFloor.receiveShadow = true;
  group.add(trayFloor);

  for (const [bx, bz, bw, bd] of [
    [0, -1.6, 4.64, 0.22],
    [0, 1.6, 4.64, 0.22],
    [-2.2, 0, 0.22, 3.42],
    [2.2, 0, 0.22, 3.42],
  ]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.42, bd), woodMat);
    wall.position.set(bx, 0.21, bz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
  }

  const pipLayouts: Record<number, Array<[number, number]>> = {
    1: [[0.5, 0.5]],
    2: [[0.28, 0.28], [0.72, 0.72]],
    3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
    4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
    5: [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]],
    6: [[0.28, 0.23], [0.72, 0.23], [0.28, 0.5], [0.72, 0.5], [0.28, 0.77], [0.72, 0.77]],
  };
  const faceValues = [3, 4, 1, 6, 2, 5]; // +X, -X, +Y, -Y, +Z, -Z
  const makeDieMaterials = () =>
    faceValues.map(
      (v) =>
        new THREE.MeshStandardMaterial({
          map: makeCanvasTexture(
            128,
            (ctx, s) => {
              ctx.fillStyle = '#faf8f3';
              ctx.fillRect(0, 0, s, s);
              ctx.strokeStyle = 'rgba(26,25,23,0.14)';
              ctx.lineWidth = 6;
              ctx.strokeRect(4, 4, s - 8, s - 8);
              ctx.fillStyle = v === 1 || v === 4 ? '#dc2626' : '#1a1917';
              for (const [px, py] of pipLayouts[v]) {
                ctx.beginPath();
                ctx.arc(px * s, py * s, s * 0.095, 0, Math.PI * 2);
                ctx.fill();
              }
            },
            renderer,
          ),
          roughness: 0.28,
          metalness: 0.05,
        }),
    );

  const geo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
  const dieA = new THREE.Mesh(geo, makeDieMaterials());
  dieA.position.set(-0.9, 0.62, 0);
  dieA.castShadow = true;
  group.add(dieA);

  const dieB = new THREE.Mesh(geo, makeDieMaterials());
  dieB.position.set(0.9, 0.62, 0.15);
  dieB.castShadow = true;
  group.add(dieB);

  return {group, dieA, dieB};
}

/** Chunky wall light switch rocker plate in 3D. */
export function buildLightSwitch3D(): {group: THREE.Group; rocker: THREE.Mesh; ledMat: THREE.MeshStandardMaterial} {
  const group = new THREE.Group();
  const plateMat = new THREE.MeshStandardMaterial({color: 0xf8f6f0, roughness: 0.35, metalness: 0.05});
  const rockerMat = new THREE.MeshStandardMaterial({color: 0xe2dfd7, roughness: 0.28, metalness: 0.08});
  const screwMat = new THREE.MeshStandardMaterial({color: 0x94a3b8, roughness: 0.25, metalness: 0.85});
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 0.9,
  });

  const plate = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.0, 0.28), plateMat);
  plate.position.y = 1.6;
  plate.castShadow = true;
  group.add(plate);

  for (const sy of [0.46, 2.74]) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), screwMat);
    screw.rotation.x = Math.PI / 2;
    screw.position.set(0, sy, 0.15);
    group.add(screw);
  }

  const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.55, 0.34), rockerMat);
  rocker.position.set(0, 1.6, 0.18);
  rocker.rotation.x = -0.22;
  rocker.castShadow = true;
  group.add(rocker);

  const led = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.06), ledMat);
  led.position.set(0, 2.08, 0.34);
  group.add(led);

  return {group, rocker, ledMat};
}

/** Glossy red emergency button that dodges and taunts. */
export function buildRedButton3D(): {group: THREE.Group; plunger: THREE.Mesh} {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({color: 0xfacc15, roughness: 0.42, metalness: 0.15});
  const collarMat = new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.4, metalness: 0.65});
  const redMat = new THREE.MeshStandardMaterial({color: 0xdc2626, roughness: 0.16, metalness: 0.18});

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.56, 1.75), baseMat);
  box.position.y = 0.28;
  box.castShadow = true;
  group.add(box);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.22, 28), collarMat);
  collar.position.y = 0.65;
  group.add(collar);

  const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.68, 0.42, 32), redMat);
  plunger.position.y = 0.9;
  plunger.castShadow = true;
  group.add(plunger);

  return {group, plunger};
}
