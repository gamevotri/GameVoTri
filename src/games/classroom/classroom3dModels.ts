import * as THREE from 'three';
import {
  buildCloud,
  buildFish,
  buildPalmTree,
  buildPineTree,
  makeCheckeredTexture,
  makeWaterTexture,
} from '../multiplayer3d/models';

export {
  buildCloud,
  buildFish,
  buildPalmTree,
  buildPineTree,
  makeCheckeredTexture,
  makeWaterTexture,
};

/** Composite 3D Starfighter reused from ArcadePhysics3D.tsx blueprint. */
export function buildStarfighter3D(
  hullHex: number | string,
  accentHex: number | string,
  scale = 1,
): THREE.Group {
  const ship = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: hullHex,
    roughness: 0.25,
    metalness: 0.45,
  });
  const accentWingMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.28,
    metalness: 0.25,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.85,
    roughness: 0.15,
  });

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 6), hullMat);
  nose.rotation.x = -Math.PI / 2;
  nose.castShadow = true;
  ship.add(nose);

  const deltaWing = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.62), accentWingMat);
  deltaWing.position.set(0, -0.02, 0.25);
  deltaWing.castShadow = true;
  ship.add(deltaWing);

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), cyanGlowMat);
  cockpit.scale.set(0.85, 0.7, 1.5);
  cockpit.position.set(0, 0.15, 0.05);
  ship.add(cockpit);

  for (const sx of [-0.45, 0.45]) {
    const thruster = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 10), cyanGlowMat);
    thruster.rotation.x = Math.PI / 2;
    thruster.position.set(sx, 0, 0.72);
    ship.add(thruster);
  }

  ship.scale.setScalar(scale);
  return ship;
}

/** Composite 7-part rubber duck facing +X for side-scrolling 3D classroom races. */
export function buildDuck3D(
  bodyHex: number | string,
  wingHex: number | string,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyHex,
    roughness: 0.34,
    metalness: 0.04,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: wingHex,
    roughness: 0.42,
    metalness: 0.06,
  });
  const beakMat = new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.38});
  const eyeMat = new THREE.MeshStandardMaterial({color: 0x1a1917, roughness: 0.2});

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), bodyMat);
  body.scale.set(1.25, 0.76, 0.88);
  body.position.set(0, 0.34, 0);
  body.castShadow = true;
  g.add(body);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 8), bodyMat);
  tail.rotation.z = 0.75;
  tail.position.set(-0.56, 0.56, 0);
  g.add(tail);

  for (const sz of [-0.34, 0.34]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), wingMat);
    wing.scale.set(1.2, 0.58, 0.42);
    wing.position.set(-0.04, 0.42, sz);
    wing.castShadow = true;
    g.add(wing);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), bodyMat);
  head.position.set(0.38, 0.72, 0);
  head.castShadow = true;
  g.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 8), beakMat);
  beak.rotation.z = -Math.PI / 2;
  beak.scale.set(0.55, 1, 1.35);
  beak.position.set(0.7, 0.68, 0);
  g.add(beak);

  for (const sz of [-0.14, 0.14]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
    eye.position.set(0.56, 0.78, sz);
    g.add(eye);
  }

  g.scale.setScalar(scale);
  return g;
}

/** Composite 8-part beach turtle facing +X for side-scrolling 3D classroom races. */
export function buildTurtle3D(
  shellHex: number | string,
  accentHex: number | string,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({
    color: shellHex,
    roughness: 0.48,
    metalness: 0.08,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.62,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({color: 0x6ec49c, roughness: 0.68});
  const eyeMat = new THREE.MeshStandardMaterial({color: 0x1a1917, roughness: 0.2});

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.12, 16), rimMat);
  rim.position.y = 0.2;
  rim.scale.set(1.18, 1, 0.92);
  rim.castShadow = true;
  g.add(rim);

  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    shellMat,
  );
  shell.scale.set(1.15, 0.85, 0.88);
  shell.position.y = 0.22;
  shell.castShadow = true;
  g.add(shell);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), skinMat);
  head.position.set(0.62, 0.24, 0);
  head.castShadow = true;
  g.add(head);

  for (const sz of [-0.09, 0.09]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eye.position.set(0.75, 0.28, sz);
    g.add(eye);
  }

  const legCoords: [number, number][] = [
    [0.26, -0.38],
    [0.26, 0.38],
    [-0.28, -0.36],
    [-0.28, 0.36],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.22), skinMat);
    leg.position.set(lx, 0.09, lz);
    leg.castShadow = true;
    g.add(leg);
  }

  g.scale.setScalar(scale);
  return g;
}

/** Composite 3D glossy balloon with tie knot and string. */
export function buildBalloon3D(colorHex: number | string, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const stringMat = new THREE.MeshStandardMaterial({color: 0xe5e0d5, roughness: 0.9});

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 16), bodyMat);
  bulb.scale.set(0.92, 1.12, 0.92);
  bulb.position.y = 0.25;
  bulb.castShadow = true;
  g.add(bulb);

  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 8), bodyMat);
  knot.position.y = -0.32;
  g.add(knot);

  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.95, 6), stringMat);
  string.position.y = -0.82;
  g.add(string);

  g.scale.setScalar(scale);
  return g;
}

function getLabelContrast(hex: string): string {
  const darkSet = new Set(['#2c3a4b', '#e04626', '#2d6a54', '#4f86b5', '#5d9c89', '#7b61a8']);
  return darkSet.has(hex.toLowerCase()) ? '#faf8f3' : '#1a1917';
}

/** Procedural sRGB CanvasTexture for the 3D spinning wheel face with student names. */
export function makeNameWheelTexture(
  labels: ReadonlyArray<string>,
  colors: ReadonlyArray<string>,
  highlightNames: ReadonlyArray<string>,
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.48;
  const count = Math.max(1, labels.length);
  const step = (Math.PI * 2) / count;

  ctx.clearRect(0, 0, size, size);
  labels.forEach((rawLabel, i) => {
    const a0 = -Math.PI / 2 + i * step;
    const a1 = a0 + step;
    const baseHex = colors[i % colors.length];
    const isHit = highlightNames.includes(rawLabel);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a0, a1);
    ctx.closePath();
    ctx.fillStyle = isHit ? '#f5b82e' : baseHex;
    ctx.fill();
    ctx.strokeStyle = '#1a1917';
    ctx.lineWidth = count > 18 ? 4 : 6;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a0 + step / 2);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isHit ? '#1a1917' : getLabelContrast(baseHex);
    const fontSize = count > 18 ? 28 : count > 12 ? 34 : 40;
    ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    const short = rawLabel.length > 13 ? `${rawLabel.slice(0, 12)}…` : rawLabel;
    ctx.fillText(short, r - 48, 0);
    ctx.restore();
  });

  // Subtle decorative inner dashed ring
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.145, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/** Procedural nameplate texture for 3D Plinko bottom slots. */
export function makeBinLabelTexture(
  label: string,
  bgHex: string,
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#1a1917';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 118);

  ctx.fillStyle = getLabelContrast(bgHex);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 36px "Plus Jakarta Sans", sans-serif';
  const short = label.length > 10 ? `${label.slice(0, 9)}…` : label;
  ctx.fillText(short, 128, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}
