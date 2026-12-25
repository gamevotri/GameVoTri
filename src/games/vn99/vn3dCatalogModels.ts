import * as THREE from 'three';

function mat(color: number, roughness = 0.55, metalness = 0.05, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});
}

function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
): THREE.Mesh {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function buildDuck3D(color = 0xfacc15): THREE.Group {
  const g = new THREE.Group();
  const bodyM = mat(color, 0.35, 0.05);
  const beakM = mat(0xf97316, 0.65, 0.02);
  const eyeM = mat(0x141414, 0.15, 0.1);
  const body = addPart(g, new THREE.SphereGeometry(0.46, 20, 16), bodyM, [0, 0.42, 0]);
  body.scale.set(1.25, 0.85, 0.95);
  addPart(g, new THREE.SphereGeometry(0.3, 18, 14), bodyM, [0.38, 0.8, 0]);
  const beak = addPart(g, new THREE.ConeGeometry(0.14, 0.34, 12), beakM, [0.68, 0.77, 0], [0, 0, -Math.PI / 2]);
  beak.scale.set(0.65, 1, 1.3);
  for (const s of [-1, 1]) {
    addPart(g, new THREE.SphereGeometry(0.05, 10, 10), eyeM, [0.54, 0.88, s * 0.18]);
    const wing = addPart(g, new THREE.SphereGeometry(0.24, 14, 12), mat(0xfde047, 0.45), [0, 0.46, s * 0.42]);
    wing.scale.set(1.2, 0.55, 0.35);
  }
  return g;
}

export function buildChicken3D(): THREE.Group {
  const g = buildDuck3D(0xfef08a);
  const combM = mat(0xdc2626, 0.55, 0.02);
  for (let i = 0; i < 3; i++) {
    addPart(g, new THREE.SphereGeometry(0.09 - i * 0.015, 12, 10), combM, [0.28 + i * 0.1, 1.12, 0]);
  }
  addPart(g, new THREE.SphereGeometry(0.08, 10, 10), combM, [0.58, 0.63, 0]);
  return g;
}

export function buildCatRider3D(): THREE.Group {
  const g = new THREE.Group();
  const furM = mat(0xf59e0b, 0.78, 0.02);
  const creamM = mat(0xfef3c7, 0.8, 0.02);
  const darkM = mat(0x1e293b, 0.25, 0.1);
  const fishM = mat(0x38bdf8, 0.3, 0.35);
  const body = addPart(g, new THREE.CapsuleGeometry(0.28, 0.42, 8, 16), furM, [0, 0.46, 0], [0, 0, Math.PI / 2]);
  body.scale.set(1, 1, 0.9);
  addPart(g, new THREE.SphereGeometry(0.28, 18, 14), furM, [0.36, 0.76, 0]);
  addPart(g, new THREE.SphereGeometry(0.14, 12, 10), creamM, [0.52, 0.69, 0]);
  for (const s of [-1, 1]) {
    addPart(g, new THREE.ConeGeometry(0.1, 0.22, 6), furM, [0.32, 1.03, s * 0.16]);
    addPart(g, new THREE.SphereGeometry(0.04, 10, 10), darkM, [0.56, 0.82, s * 0.11]);
  }
  // Stolen fish in mouth
  const fish = addPart(g, new THREE.SphereGeometry(0.12, 12, 10), fishM, [0.68, 0.66, 0.1]);
  fish.scale.set(1.5, 0.75, 0.45);
  addPart(g, new THREE.CylinderGeometry(0.045, 0.045, 0.45, 10), furM, [-0.45, 0.65, 0], [0, 0, -0.7]);
  return g;
}

export function buildYellowDog3D(): THREE.Group {
  const g = new THREE.Group();
  const furM = mat(0xd97706, 0.78, 0.02);
  const collarM = mat(0xdc2626, 0.4, 0.15);
  const noseM = mat(0x141414, 0.2, 0.1);
  addPart(g, new THREE.CapsuleGeometry(0.28, 0.5, 8, 14), furM, [0, 0.5, 0], [0, 0, Math.PI / 2]);
  addPart(g, new THREE.SphereGeometry(0.26, 16, 14), furM, [0.42, 0.78, 0]);
  addPart(g, new THREE.TorusGeometry(0.21, 0.045, 10, 20), collarM, [0.28, 0.64, 0], [0, Math.PI / 2, 0.35]);
  addPart(g, new THREE.SphereGeometry(0.06, 10, 10), noseM, [0.68, 0.78, 0]);
  for (const s of [-1, 1]) {
    addPart(g, new THREE.BoxGeometry(0.1, 0.22, 0.08), furM, [0.35, 0.96, s * 0.18], [s * 0.25, 0, -0.2]);
    addPart(g, new THREE.CylinderGeometry(0.07, 0.06, 0.34, 10), furM, [-0.2, 0.17, s * 0.16]);
    addPart(g, new THREE.CylinderGeometry(0.07, 0.06, 0.34, 10), furM, [0.22, 0.17, s * 0.16]);
  }
  return g;
}

export function buildDino3D(): THREE.Group {
  const g = new THREE.Group();
  const skinM = mat(0x475569, 0.65, 0.05);
  const bellyM = mat(0xcbd5e1, 0.75, 0.02);
  const eyeM = mat(0xfef08a, 0.2, 0.1);
  addPart(g, new THREE.BoxGeometry(0.55, 0.52, 0.42), skinM, [0, 0.56, 0]);
  addPart(g, new THREE.BoxGeometry(0.5, 0.34, 0.38), skinM, [0.24, 0.98, 0]);
  addPart(g, new THREE.BoxGeometry(0.28, 0.18, 0.34), bellyM, [0.34, 0.82, 0]);
  addPart(g, new THREE.ConeGeometry(0.18, 0.65, 10), skinM, [-0.46, 0.45, 0], [0, 0, 1.3]);
  for (const s of [-1, 1]) {
    addPart(g, new THREE.BoxGeometry(0.16, 0.32, 0.14), skinM, [s * 0.08, 0.16, s * 0.15]);
    addPart(g, new THREE.SphereGeometry(0.045, 8, 8), eyeM, [0.32, 1.04, s * 0.19]);
  }
  return g;
}

export function buildScooter3D(): THREE.Group {
  const g = new THREE.Group();
  const bodyM = mat(0xea580c, 0.3, 0.45);
  const darkM = mat(0x1e293b, 0.7, 0.1);
  const chromeM = mat(0xe2e8f0, 0.2, 0.85);
  const headM = mat(0xfef08a, 0.2, 0.1, {emissive: 0xfef08a, emissiveIntensity: 0.4});
  addPart(g, new THREE.BoxGeometry(0.95, 0.24, 0.38), bodyM, [-0.05, 0.42, 0]);
  addPart(g, new THREE.BoxGeometry(0.22, 0.62, 0.3), bodyM, [0.38, 0.62, 0], [0, 0, 0.25]);
  addPart(g, new THREE.CylinderGeometry(0.04, 0.04, 0.52, 10), chromeM, [0.32, 0.94, 0], [Math.PI / 2, 0, 0]);
  addPart(g, new THREE.SphereGeometry(0.1, 12, 10), headM, [0.5, 0.78, 0]);
  addPart(g, new THREE.BoxGeometry(0.45, 0.12, 0.34), darkM, [-0.25, 0.58, 0]);
  for (const x of [-0.36, 0.42]) {
    addPart(g, new THREE.TorusGeometry(0.18, 0.07, 10, 18), darkM, [x, 0.22, 0]);
    addPart(g, new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12), chromeM, [x, 0.22, 0], [Math.PI / 2, 0, 0]);
  }
  return g;
}

export function buildBicycle3D(): THREE.Group {
  const g = new THREE.Group();
  const frameM = mat(0x0284c7, 0.28, 0.6);
  const tireM = mat(0x1e293b, 0.8, 0.05);
  const seatM = mat(0x451a03, 0.7, 0.05);
  for (const x of [-0.46, 0.46]) {
    addPart(g, new THREE.TorusGeometry(0.28, 0.045, 10, 24), tireM, [x, 0.3, 0]);
  }
  addPart(g, new THREE.CylinderGeometry(0.03, 0.03, 0.65, 8), frameM, [0, 0.52, 0], [0, 0, 1.35]);
  addPart(g, new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8), frameM, [-0.18, 0.5, 0], [0, 0, 0.3]);
  addPart(g, new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8), frameM, [0.34, 0.56, 0], [0, 0, 0.25]);
  addPart(g, new THREE.BoxGeometry(0.22, 0.07, 0.14), seatM, [-0.26, 0.82, 0]);
  addPart(g, new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8), seatM, [0.26, 0.86, 0], [Math.PI / 2, 0, 0]);
  return g;
}

export function buildOfficeChair3D(): THREE.Group {
  const g = new THREE.Group();
  const fabricM = mat(0x4f46e5, 0.72, 0.05);
  const metalM = mat(0xcbd5e1, 0.25, 0.8);
  const wheelM = mat(0x141414, 0.8, 0.1);
  addPart(g, new THREE.BoxGeometry(0.56, 0.12, 0.52), fabricM, [0, 0.48, 0]);
  addPart(g, new THREE.BoxGeometry(0.12, 0.62, 0.48), fabricM, [-0.24, 0.82, 0], [0, 0, 0.1]);
  addPart(g, new THREE.CylinderGeometry(0.05, 0.05, 0.34, 12), metalM, [0, 0.26, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    addPart(g, new THREE.BoxGeometry(0.45, 0.04, 0.06), metalM, [Math.cos(a) * 0.16, 0.1, Math.sin(a) * 0.16], [0, -a, 0]);
    addPart(g, new THREE.SphereGeometry(0.06, 10, 10), wheelM, [Math.cos(a) * 0.34, 0.06, Math.sin(a) * 0.34]);
  }
  return g;
}

export function buildBobaCup3D(): THREE.Group {
  const g = new THREE.Group();
  const cupM = mat(0xfef3c7, 0.32, 0.05);
  const teaM = mat(0xb45309, 0.45, 0.05);
  const lidM = mat(0xffffff, 0.25, 0.1);
  const strawM = mat(0x10b981, 0.3, 0.1);
  const pearlM = mat(0x1c1917, 0.2, 0.1);
  addPart(g, new THREE.CylinderGeometry(0.32, 0.24, 0.72, 18), cupM, [0, 0.38, 0]);
  addPart(g, new THREE.CylinderGeometry(0.31, 0.25, 0.45, 16), teaM, [0, 0.35, 0]);
  addPart(g, new THREE.SphereGeometry(0.32, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM, [0, 0.72, 0]);
  addPart(g, new THREE.CylinderGeometry(0.035, 0.035, 0.55, 10), strawM, [0.06, 0.96, 0], [0, 0, -0.15]);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    addPart(g, new THREE.SphereGeometry(0.06, 8, 8), pearlM, [Math.cos(a) * 0.14, 0.12, Math.sin(a) * 0.14]);
  }
  return g;
}

export function buildIcedTea3D(): THREE.Group {
  const g = new THREE.Group();
  const glassM = mat(0xe0f2fe, 0.18, 0.15, {transparent: true, opacity: 0.72});
  const teaM = mat(0xd97706, 0.25, 0.05);
  const iceM = mat(0xffffff, 0.15, 0.1);
  addPart(g, new THREE.CylinderGeometry(0.32, 0.24, 0.78, 18), glassM, [0, 0.4, 0]);
  addPart(g, new THREE.CylinderGeometry(0.28, 0.22, 0.6, 16), teaM, [0, 0.34, 0]);
  addPart(g, new THREE.BoxGeometry(0.18, 0.18, 0.18), iceM, [-0.08, 0.58, 0.05], [0.3, 0.4, 0.2]);
  addPart(g, new THREE.BoxGeometry(0.16, 0.16, 0.16), iceM, [0.1, 0.62, -0.06], [-0.2, 0.5, 0.4]);
  addPart(g, new THREE.CylinderGeometry(0.025, 0.025, 0.65, 8), mat(0x0284c7, 0.3), [0.12, 0.72, 0], [0, 0, -0.22]);
  return g;
}

export function buildSugarcaneCup3D(): THREE.Group {
  const g = buildIcedTea3D();
  const caneM = mat(0x65a30d, 0.55, 0.04);
  addPart(g, new THREE.CylinderGeometry(0.29, 0.23, 0.62, 16), mat(0xa3e635, 0.35), [0, 0.35, 0]);
  addPart(g, new THREE.CylinderGeometry(0.08, 0.08, 0.85, 10), caneM, [-0.45, 0.45, 0], [0, 0, 0.25]);
  return g;
}

export function buildPaperFan3D(): THREE.Group {
  const g = new THREE.Group();
  const fanM = mat(0x0ea5e9, 0.65, 0.05, {side: THREE.DoubleSide});
  const ribM = mat(0x92400e, 0.6, 0.05);
  addPart(g, new THREE.CircleGeometry(0.62, 18, Math.PI * 0.15, Math.PI * 0.7), fanM, [0, 0.25, 0]);
  addPart(g, new THREE.CylinderGeometry(0.04, 0.04, 0.5, 10), ribM, [0, 0.05, 0.02]);
  for (let i = -2; i <= 2; i++) {
    addPart(g, new THREE.BoxGeometry(0.03, 0.64, 0.02), ribM, [Math.sin(i * 0.35) * 0.26, 0.42, 0.015], [0, 0, -i * 0.35]);
  }
  return g;
}

export function buildHeartGem3D(): THREE.Group {
  const g = new THREE.Group();
  const m = mat(0xe11d48, 0.22, 0.18, {emissive: 0x881337, emissiveIntensity: 0.25});
  const core = addPart(g, new THREE.OctahedronGeometry(0.45, 1), m, [0, 0.45, 0]);
  core.scale.set(1.1, 1.0, 0.55);
  addPart(g, new THREE.SphereGeometry(0.26, 16, 14), m, [-0.2, 0.66, 0]);
  addPart(g, new THREE.SphereGeometry(0.26, 16, 14), m, [0.2, 0.66, 0]);
  return g;
}

export function buildClayPot3D(): THREE.Group {
  const g = new THREE.Group();
  const clayM = mat(0x9a3412, 0.82, 0.04);
  const brothM = mat(0xd97706, 0.25, 0.1);
  const rimM = mat(0x7c2d12, 0.7, 0.05);
  addPart(g, new THREE.CylinderGeometry(0.46, 0.36, 0.42, 20), clayM, [0, 0.22, 0]);
  addPart(g, new THREE.TorusGeometry(0.44, 0.05, 10, 22), rimM, [0, 0.43, 0], [Math.PI / 2, 0, 0]);
  addPart(g, new THREE.CylinderGeometry(0.4, 0.4, 0.05, 18), brothM, [0, 0.39, 0]);
  addPart(g, new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12), mat(0xb45309, 0.4), [0.1, 0.43, 0.04]);
  return g;
}

export function buildSheep3D(): THREE.Group {
  const g = new THREE.Group();
  const woolM = mat(0xf8fafc, 0.88, 0.0);
  const faceM = mat(0x1e293b, 0.6, 0.05);
  addPart(g, new THREE.SphereGeometry(0.36, 16, 14), woolM, [0, 0.46, 0]);
  addPart(g, new THREE.SphereGeometry(0.26, 14, 12), woolM, [-0.22, 0.48, 0.14]);
  addPart(g, new THREE.SphereGeometry(0.26, 14, 12), woolM, [0.16, 0.5, -0.14]);
  addPart(g, new THREE.SphereGeometry(0.2, 14, 12), faceM, [0.36, 0.56, 0]);
  for (const x of [-0.16, 0.16]) for (const z of [-0.14, 0.14]) {
    addPart(g, new THREE.CylinderGeometry(0.05, 0.04, 0.28, 8), faceM, [x, 0.16, z]);
  }
  return g;
}

export function buildApricotBlossom3D(): THREE.Group {
  const g = new THREE.Group();
  const petalM = mat(0xfacc15, 0.45, 0.04);
  const coreM = mat(0xea580c, 0.55, 0.05);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const p = addPart(g, new THREE.SphereGeometry(0.18, 12, 10), petalM, [Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0]);
    p.scale.set(1, 1, 0.35);
  }
  addPart(g, new THREE.SphereGeometry(0.1, 12, 10), coreM, [0, 0, 0.06]);
  return g;
}

export function buildBalloon3D(color = 0xec4899): THREE.Group {
  const g = new THREE.Group();
  const b = addPart(g, new THREE.SphereGeometry(0.32, 18, 14), mat(color, 0.22, 0.08), [0, 0.42, 0]);
  b.scale.set(0.92, 1.15, 0.92);
  addPart(g, new THREE.CylinderGeometry(0.012, 0.012, 0.4, 6), mat(0xffffff, 0.7), [0, 0.06, 0]);
  return g;
}

export function buildWeedTuft3D(): THREE.Group {
  const g = new THREE.Group();
  const leafM = mat(0x16a34a, 0.72, 0.02);
  for (let i = -2; i <= 2; i++) {
    addPart(g, new THREE.ConeGeometry(0.07, 0.48, 8), leafM, [i * 0.07, 0.24, (i % 2) * 0.06], [0, i * 0.5, i * 0.22]);
  }
  return g;
}

export function buildFirefly3D(): THREE.Group {
  const g = new THREE.Group();
  addPart(g, new THREE.SphereGeometry(0.18, 14, 12), mat(0xfacc15, 0.2, 0.05, {emissive: 0xfacc15, emissiveIntensity: 0.9}), [0, 0.22, 0]);
  for (const s of [-1, 1]) {
    const wing = addPart(g, new THREE.SphereGeometry(0.14, 10, 8), mat(0xe0f2fe, 0.2, 0.1, {transparent: true, opacity: 0.75}), [0, 0.34, s * 0.16]);
    wing.scale.set(1.3, 0.2, 0.6);
  }
  return g;
}

export function buildTruck3D(color = 0xef4444): THREE.Group {
  const g = new THREE.Group();
  const cargoM = mat(color, 0.45, 0.2);
  const cabM = mat(0xf8fafc, 0.3, 0.25);
  const wheelM = mat(0x141414, 0.85, 0.05);
  addPart(g, new THREE.BoxGeometry(0.85, 0.62, 0.76), cargoM, [0, 0.52, -0.22]);
  addPart(g, new THREE.BoxGeometry(0.78, 0.46, 0.46), cabM, [0, 0.44, 0.42]);
  addPart(g, new THREE.BoxGeometry(0.68, 0.18, 0.05), mat(0x38bdf8, 0.15, 0.4), [0, 0.52, 0.65]);
  for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.38]) {
    addPart(g, new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), wheelM, [x, 0.16, z], [0, 0, Math.PI / 2]);
  }
  return g;
}

export function buildBus3D(): THREE.Group {
  const g = new THREE.Group();
  const busM = mat(0x0284c7, 0.35, 0.25);
  const roofM = mat(0xf8fafc, 0.4, 0.1);
  const winM = mat(0xbae6fd, 0.15, 0.4);
  const wheelM = mat(0x141414, 0.85, 0.05);
  addPart(g, new THREE.BoxGeometry(1.5, 0.68, 0.64), busM, [0, 0.48, 0]);
  addPart(g, new THREE.BoxGeometry(1.42, 0.08, 0.6), roofM, [0, 0.84, 0]);
  addPart(g, new THREE.BoxGeometry(1.22, 0.24, 0.66), winM, [0, 0.58, 0]);
  for (const x of [-0.48, 0.48]) for (const z of [-0.32, 0.32]) {
    addPart(g, new THREE.CylinderGeometry(0.15, 0.15, 0.1, 12), wheelM, [x, 0.15, z], [Math.PI / 2, 0, 0]);
  }
  return g;
}

export function buildLightningBolt3D(): THREE.Group {
  const g = new THREE.Group();
  const boltM = mat(0xfacc15, 0.2, 0.25, {emissive: 0xfacc15, emissiveIntensity: 0.45});
  addPart(g, new THREE.ConeGeometry(0.22, 0.5, 6), boltM, [0, 0.62, 0], [0, 0, -0.3]);
  addPart(g, new THREE.ConeGeometry(0.2, 0.5, 6), boltM, [0.06, 0.28, 0], [0, 0, Math.PI - 0.3]);
  return g;
}

export function buildSandal3D(): THREE.Group {
  const g = new THREE.Group();
  const soleM = mat(0xfacc15, 0.72, 0.02);
  const strapM = mat(0xeab308, 0.65, 0.04);
  const dotM = mat(0xca8a04, 0.8, 0.02);
  const sole = addPart(g, new THREE.CylinderGeometry(0.24, 0.22, 0.1, 18), soleM, [0, 0.08, 0]);
  sole.scale.set(1.85, 1, 0.95);
  addPart(g, new THREE.TorusGeometry(0.19, 0.045, 10, 18, Math.PI), strapM, [0.08, 0.12, 0], [0, Math.PI / 2, 0]);
  for (const dx of [-0.15, 0.05, 0.22]) {
    addPart(g, new THREE.CylinderGeometry(0.03, 0.03, 0.11, 8), dotM, [dx, 0.08, 0]);
  }
  return g;
}

export function buildAlarmClock3D(): THREE.Group {
  const g = new THREE.Group();
  const bodyM = mat(0xdc2626, 0.28, 0.35);
  const faceM = mat(0xffffff, 0.3, 0.05);
  const bellM = mat(0xfbbf24, 0.2, 0.85);
  addPart(g, new THREE.CylinderGeometry(0.42, 0.42, 0.24, 24), bodyM, [0, 0.48, 0], [Math.PI / 2, 0, 0]);
  addPart(g, new THREE.CylinderGeometry(0.35, 0.35, 0.26, 20), faceM, [0, 0.48, 0], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    addPart(g, new THREE.SphereGeometry(0.14, 14, 10), bellM, [s * 0.32, 0.88, 0]);
    addPart(g, new THREE.CylinderGeometry(0.04, 0.04, 0.18, 8), bellM, [s * 0.24, 0.09, 0], [0, 0, s * 0.3]);
  }
  return g;
}

export function buildBanhMi3D(): THREE.Group {
  const g = new THREE.Group();
  const crustM = mat(0xd97706, 0.78, 0.02);
  const herbM = mat(0x22c55e, 0.75, 0.02);
  const body = addPart(g, new THREE.CapsuleGeometry(0.18, 0.56, 8, 16), crustM, [0, 0.22, 0], [0, 0, Math.PI / 2]);
  body.scale.set(1, 1, 0.8);
  addPart(g, new THREE.BoxGeometry(0.48, 0.06, 0.16), herbM, [0, 0.26, 0.08]);
  return g;
}

export function buildCoconut3D(): THREE.Group {
  const g = new THREE.Group();
  addPart(g, new THREE.SphereGeometry(0.32, 18, 14), mat(0x16a34a, 0.65, 0.02), [0, 0.32, 0]);
  addPart(g, new THREE.ConeGeometry(0.12, 0.14, 8), mat(0x15803d, 0.75, 0.02), [0, 0.62, 0]);
  return g;
}

export function buildBanhChung3D(): THREE.Group {
  const g = new THREE.Group();
  const leafM = mat(0x15803d, 0.7, 0.03);
  const tieM = mat(0xfef3c7, 0.8, 0.02);
  addPart(g, new THREE.BoxGeometry(0.65, 0.26, 0.65), leafM, [0, 0.22, 0]);
  addPart(g, new THREE.BoxGeometry(0.68, 0.28, 0.05), tieM, [0, 0.22, 0]);
  addPart(g, new THREE.BoxGeometry(0.05, 0.28, 0.68), tieM, [0, 0.22, 0]);
  return g;
}

export function buildEnvelope3D(isBad = false): THREE.Group {
  const g = new THREE.Group();
  const m = mat(isBad ? 0xf8fafc : 0xdc2626, 0.55, 0.05);
  const trim = mat(isBad ? 0x64748b : 0xfacc15, 0.25, 0.6);
  addPart(g, new THREE.BoxGeometry(0.46, 0.64, 0.08), m, [0, 0.35, 0]);
  addPart(g, new THREE.TorusGeometry(0.1, 0.025, 8, 18), trim, [0, 0.38, 0.05]);
  return g;
}

export function buildBasket3D(): THREE.Group {
  const g = new THREE.Group();
  const wickerM = mat(0xb45309, 0.82, 0.02);
  const rimM = mat(0x78350f, 0.7, 0.04);
  addPart(g, new THREE.CylinderGeometry(0.55, 0.38, 0.38, 18), wickerM, [0, 0.2, 0]);
  addPart(g, new THREE.TorusGeometry(0.55, 0.055, 10, 22), rimM, [0, 0.4, 0], [Math.PI / 2, 0, 0]);
  return g;
}

export function buildCar3D(color = 0x2563eb): THREE.Group {
  const g = new THREE.Group();
  const bodyM = mat(color, 0.25, 0.45);
  const glassM = mat(0xbae6fd, 0.12, 0.4);
  const wheelM = mat(0x141414, 0.85, 0.05);
  addPart(g, new THREE.BoxGeometry(0.75, 0.26, 1.1), bodyM, [0, 0.26, 0]);
  addPart(g, new THREE.BoxGeometry(0.62, 0.22, 0.56), glassM, [0, 0.48, -0.05]);
  for (const x of [-0.38, 0.38]) for (const z of [-0.34, 0.34]) {
    addPart(g, new THREE.CylinderGeometry(0.13, 0.13, 0.1, 12), wheelM, [x, 0.13, z], [0, 0, Math.PI / 2]);
  }
  return g;
}

export function buildTrashBin3D(): THREE.Group {
  const g = new THREE.Group();
  const binM = mat(0x475569, 0.42, 0.55);
  const rimM = mat(0x94a3b8, 0.25, 0.75);
  addPart(g, new THREE.CylinderGeometry(0.6, 0.44, 0.95, 16, 1, true), binM, [0, 0.48, 0]);
  addPart(g, new THREE.CylinderGeometry(0.44, 0.44, 0.06, 16), binM, [0, 0.03, 0]);
  addPart(g, new THREE.TorusGeometry(0.6, 0.045, 10, 24), rimM, [0, 0.95, 0], [Math.PI / 2, 0, 0]);
  return g;
}

export function buildOfficeStamp3D(): THREE.Group {
  const g = new THREE.Group();
  const handleM = mat(0x78350f, 0.5, 0.05);
  const rubberM = mat(0xb91c1c, 0.75, 0.02);
  addPart(g, new THREE.BoxGeometry(0.75, 0.16, 0.42), rubberM, [0, 0.08, 0]);
  addPart(g, new THREE.BoxGeometry(0.78, 0.1, 0.45), mat(0x1e293b, 0.4, 0.2), [0, 0.2, 0]);
  addPart(g, new THREE.CylinderGeometry(0.1, 0.14, 0.42, 14), handleM, [0, 0.46, 0]);
  addPart(g, new THREE.SphereGeometry(0.16, 14, 12), handleM, [0, 0.72, 0]);
  return g;
}

export function buildSodaBottle3D(): THREE.Group {
  const g = new THREE.Group();
  const bottleM = mat(0xef4444, 0.2, 0.15, {transparent: true, opacity: 0.85});
  const labelM = mat(0xffffff, 0.4, 0.05);
  const capM = mat(0x141414, 0.45, 0.1);
  addPart(g, new THREE.CylinderGeometry(0.24, 0.24, 0.8, 18), bottleM, [0, 0.4, 0]);
  addPart(g, new THREE.CylinderGeometry(0.245, 0.245, 0.28, 18), labelM, [0, 0.44, 0]);
  addPart(g, new THREE.ConeGeometry(0.24, 0.35, 18), bottleM, [0, 0.96, 0]);
  addPart(g, new THREE.CylinderGeometry(0.08, 0.08, 0.12, 14), capM, [0, 1.15, 0]);
  return g;
}

export function buildComTamPlate3D(): THREE.Group {
  const g = new THREE.Group();
  const plateM = mat(0xf8fafc, 0.2, 0.1);
  const riceM = mat(0xffffff, 0.85, 0.0);
  const porkM = mat(0xb45309, 0.65, 0.05);
  addPart(g, new THREE.CylinderGeometry(0.55, 0.35, 0.12, 20), plateM, [0, 0.06, 0]);
  addPart(g, new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), riceM, [-0.1, 0.1, 0]);
  addPart(g, new THREE.BoxGeometry(0.28, 0.08, 0.22), porkM, [0.16, 0.13, 0.05]);
  return g;
}

export function buildObstacle3D(kind: 'pothole' | 'cactus' | 'barrier' | 'broom' | 'fence' | 'puddle'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'cactus') {
    const cM = mat(0x16a34a, 0.72, 0.02);
    addPart(g, new THREE.CylinderGeometry(0.14, 0.16, 0.9, 12), cM, [0, 0.45, 0]);
    addPart(g, new THREE.CylinderGeometry(0.09, 0.09, 0.36, 10), cM, [0.2, 0.56, 0], [0, 0, -0.6]);
    addPart(g, new THREE.CylinderGeometry(0.09, 0.09, 0.32, 10), cM, [-0.2, 0.48, 0], [0, 0, 0.65]);
  } else if (kind === 'barrier') {
    addPart(g, new THREE.BoxGeometry(0.14, 0.75, 0.65), mat(0xf97316, 0.45), [0, 0.38, 0]);
    addPart(g, new THREE.BoxGeometry(0.16, 0.18, 0.68), mat(0xf8fafc, 0.4), [0, 0.55, 0]);
  } else if (kind === 'broom') {
    addPart(g, new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), mat(0x92400e, 0.65), [0, 0.52, 0], [0, 0, 0.25]);
    addPart(g, new THREE.ConeGeometry(0.24, 0.35, 10), mat(0xeab308, 0.85), [-0.1, 0.18, 0]);
  } else if (kind === 'fence') {
    const bM = mat(0x65a30d, 0.62);
    addPart(g, new THREE.CylinderGeometry(0.07, 0.07, 0.82, 10), bM, [0, 0.41, -0.22]);
    addPart(g, new THREE.CylinderGeometry(0.07, 0.07, 0.82, 10), bM, [0, 0.41, 0.22]);
    addPart(g, new THREE.CylinderGeometry(0.06, 0.06, 0.72, 10), bM, [0, 0.56, 0], [Math.PI / 2, 0, 0]);
  } else if (kind === 'puddle') {
    addPart(g, new THREE.CylinderGeometry(0.45, 0.48, 0.06, 18), mat(0x38bdf8, 0.12, 0.2), [0, 0.04, 0]);
  } else {
    // pothole / cone
    addPart(g, new THREE.CylinderGeometry(0.42, 0.46, 0.08, 16), mat(0x1e293b, 0.9), [0, 0.04, 0]);
    addPart(g, new THREE.ConeGeometry(0.16, 0.55, 12), mat(0xef4444, 0.45), [0, 0.3, 0]);
  }
  return g;
}

export function buildFrog3D(): THREE.Group {
  const g = new THREE.Group();
  const greenM = mat(0x16a34a, 0.42, 0.04);
  const eyeM = mat(0xffffff, 0.2);
  const pupilM = mat(0x141414, 0.15);
  const body = addPart(g, new THREE.SphereGeometry(0.34, 16, 14), greenM, [0, 0.24, 0]);
  body.scale.set(1.1, 0.75, 1.15);
  for (const s of [-1, 1]) {
    addPart(g, new THREE.SphereGeometry(0.1, 10, 10), eyeM, [s * 0.16, 0.46, 0.22]);
    addPart(g, new THREE.SphereGeometry(0.05, 8, 8), pupilM, [s * 0.16, 0.48, 0.3]);
  }
  return g;
}

export function buildCow3D(): THREE.Group {
  const g = new THREE.Group();
  const whiteM = mat(0xf8fafc, 0.72, 0.02);
  const spotM = mat(0x1e293b, 0.75, 0.02);
  const noseM = mat(0xfda4af, 0.65, 0.02);
  addPart(g, new THREE.BoxGeometry(1.1, 0.65, 0.62), whiteM, [0, 0.62, 0]);
  addPart(g, new THREE.SphereGeometry(0.22, 12, 10), spotM, [0.1, 0.72, 0.24]);
  addPart(g, new THREE.BoxGeometry(0.45, 0.42, 0.44), whiteM, [0.68, 0.78, 0]);
  addPart(g, new THREE.BoxGeometry(0.22, 0.24, 0.38), noseM, [0.88, 0.68, 0]);
  for (const x of [-0.38, 0.38]) for (const z of [-0.2, 0.2]) {
    addPart(g, new THREE.CylinderGeometry(0.08, 0.07, 0.4, 10), whiteM, [x, 0.2, z]);
  }
  return g;
}

export function buildRunnerPerson3D(shirtHex = 0x2563eb): THREE.Group {
  const g = new THREE.Group();
  const skinM = mat(0xfdba74, 0.65, 0.02);
  const shirtM = mat(shirtHex, 0.7, 0.04);
  const pantsM = mat(0x1e293b, 0.75, 0.04);
  addPart(g, new THREE.SphereGeometry(0.22, 16, 14), skinM, [0, 1.05, 0]);
  addPart(g, new THREE.BoxGeometry(0.44, 0.48, 0.26), shirtM, [0, 0.64, 0]);
  for (const s of [-1, 1]) {
    addPart(g, new THREE.CylinderGeometry(0.07, 0.06, 0.4, 10), pantsM, [s * 0.11, 0.22, 0]);
  }
  return g;
}

export function buildFish3D(): THREE.Group {
  const g = new THREE.Group();
  const bodyM = mat(0x0ea5e9, 0.25, 0.25);
  const finM = mat(0xf97316, 0.45, 0.1);
  const body = addPart(g, new THREE.SphereGeometry(0.32, 16, 12), bodyM, [0, 0.32, 0]);
  body.scale.set(1.5, 0.9, 0.55);
  addPart(g, new THREE.ConeGeometry(0.22, 0.32, 8), finM, [-0.52, 0.32, 0], [0, 0, -Math.PI / 2]);
  return g;
}

export function buildRpsHand3D(choice: 'rock' | 'scissors' | 'paper'): THREE.Group {
  const g = new THREE.Group();
  const skinM = mat(0xfbbf24, 0.42, 0.08);
  const cuffM = mat(0x1e293b, 0.6, 0.1);
  addPart(g, new THREE.CylinderGeometry(0.22, 0.22, 0.25, 14), cuffM, [0, 0.12, 0]);
  if (choice === 'rock') {
    addPart(g, new THREE.DodecahedronGeometry(0.42, 0), skinM, [0, 0.58, 0]);
  } else if (choice === 'paper') {
    addPart(g, new THREE.BoxGeometry(0.68, 0.78, 0.14), skinM, [0, 0.64, 0]);
    for (let i = -1; i <= 1; i++) {
      addPart(g, new THREE.CylinderGeometry(0.06, 0.06, 0.35, 10), skinM, [i * 0.18, 1.12, 0]);
    }
  } else {
    addPart(g, new THREE.BoxGeometry(0.42, 0.42, 0.24), skinM, [0, 0.48, 0]);
    addPart(g, new THREE.CylinderGeometry(0.075, 0.075, 0.55, 10), skinM, [-0.12, 0.92, 0], [0, 0, 0.22]);
    addPart(g, new THREE.CylinderGeometry(0.075, 0.075, 0.55, 10), skinM, [0.12, 0.92, 0], [0, 0, -0.22]);
  }
  return g;
}

export function buildPest3D(kind: 'roach' | 'fly' | 'mosquito'): THREE.Group {
  const g = new THREE.Group();
  const color = kind === 'roach' ? 0x7c2d12 : kind === 'fly' ? 0x1e293b : 0x475569;
  const bodyM = mat(color, 0.35, 0.2);
  const wingM = mat(0xe2e8f0, 0.2, 0.1, {transparent: true, opacity: 0.7});
  const body = addPart(g, new THREE.SphereGeometry(0.24, 14, 12), bodyM, [0, 0.25, 0]);
  body.scale.set(1.6, 0.65, 0.9);
  for (const s of [-1, 1]) {
    const w = addPart(g, new THREE.SphereGeometry(0.18, 10, 8), wingM, [0.05, 0.38, s * 0.22], [0, s * 0.4, 0]);
    w.scale.set(1.4, 0.15, 0.7);
  }
  return g;
}

export function buildNoodleBowl3D(): THREE.Group {
  const g = new THREE.Group();
  const bowlM = mat(0xffffff, 0.22, 0.1);
  const soupM = mat(0xd97706, 0.2, 0.1);
  const beefM = mat(0x7c2d12, 0.7, 0.02);
  addPart(g, new THREE.CylinderGeometry(0.75, 0.45, 0.48, 24), bowlM, [0, 0.24, 0]);
  addPart(g, new THREE.CylinderGeometry(0.68, 0.68, 0.06, 22), soupM, [0, 0.45, 0]);
  addPart(g, new THREE.BoxGeometry(0.32, 0.08, 0.22), beefM, [-0.15, 0.49, 0.05]);
  addPart(g, new THREE.SphereGeometry(0.14, 10, 10), mat(0x16a34a, 0.7), [0.22, 0.5, -0.1]);
  return g;
}

export function buildShoppingCart3D(): THREE.Group {
  const g = new THREE.Group();
  const chromeM = mat(0x94a3b8, 0.22, 0.85);
  const handleM = mat(0xee4d2d, 0.4, 0.1);
  const wheelM = mat(0x141414, 0.8, 0.1);
  addPart(g, new THREE.BoxGeometry(0.95, 0.55, 0.68), chromeM, [0, 0.6, 0]);
  addPart(g, new THREE.BoxGeometry(0.86, 0.48, 0.58), handleM, [0, 0.65, 0]);
  addPart(g, new THREE.CylinderGeometry(0.035, 0.035, 0.72, 10), handleM, [-0.52, 0.96, 0], [Math.PI / 2, 0, 0]);
  for (const x of [-0.36, 0.36]) for (const z of [-0.26, 0.26]) {
    addPart(g, new THREE.SphereGeometry(0.1, 10, 10), wheelM, [x, 0.12, z]);
  }
  return g;
}
