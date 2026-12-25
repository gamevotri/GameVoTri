import * as THREE from 'three';
import {
  playBubblePop,
  playCeramicTap,
  playCorkTap,
  playCrush,
  playGlassTap,
  playSoapSlice,
  playSquish,
  playStoneTap,
  playVelvetBrush,
  playWoodblock,
} from '../../lib/asmrAudio';
import {createContactShadow} from '../../lib/threeSetup';
import {
  makeCorkTexture,
  makeGlassOrCeramicTexture,
  makeLinenTexture,
  makePowderTexture,
  makeSpongeTextures,
  makeStoneTexture,
  makeVelvetTexture,
  makeWoodTexture,
} from './textures';
import type {Asmr3DCtx, Asmr3DInstance, AsmrSwatch} from './types';

function addDesk(scene: THREE.Scene, renderer: THREE.WebGLRenderer, base = '#efe8dc', line = '#dfd3c1') {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.MeshStandardMaterial({map: makeLinenTexture(renderer, base, line), roughness: 0.92}),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  scene.add(floor);
}

/* =========================================================
 * 1. TEXTURE BOARD (m-290 Texture Match & m-299 Soft Tapping)
 *    6 REAL 3D procedural PBR material blocks + wooden mallet!
 * ======================================================= */
export function buildTextureBoardScene(ctx: Asmr3DCtx, isTap: boolean): Asmr3DInstance {
  const {scene, camera, renderer, getMuted, bumpScore, setStatus, setSwatches, setActiveSwatch, clickTargets} = ctx;
  scene.background = new THREE.Color(0xf2ece2);
  scene.fog = new THREE.Fog(0xf2ece2, 13, 28);
  camera.position.set(0, 4.95, 6.15);
  camera.lookAt(0, 0.28, 0);

  addDesk(scene, renderer, '#f3ece0', '#e2d6c3');

  // Wooden sensory sample tray
  const trayWood = makeWoodTexture(renderer, '#b58b60', '#875f39').tex;
  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(6.1, 0.22, 4.05),
    new THREE.MeshStandardMaterial({map: trayWood, roughness: 0.72}),
  );
  tray.position.y = 0.11;
  tray.receiveShadow = true;
  scene.add(tray);

  const lipMat = new THREE.MeshStandardMaterial({map: trayWood, roughness: 0.68});
  const addLip = (x: number, z: number, w: number, d: number) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, d), lipMat);
    l.position.set(x, 0.26, z);
    l.castShadow = true;
    scene.add(l);
  };
  addLip(0, -1.96, 6.1, 0.14);
  addLip(0, 1.96, 6.1, 0.14);
  addLip(-2.98, 0, 0.14, 4.05);
  addLip(2.98, 0, 0.14, 4.05);
  scene.add(createContactShadow(3.15, 0.22));

  // Build all 6 REAL procedural PBR textures & preview dataUrls
  const woodRes = makeWoodTexture(renderer, '#9a6539', '#5a3519');
  const stoneRes = makeStoneTexture(renderer);
  const glazeRes = makeGlassOrCeramicTexture(renderer, isTap);
  const spongeRes = makeSpongeTextures(renderer, '#f2cf66', '#ba861f');
  const velvetRes = makeVelvetTexture(renderer);
  const corkRes = makeCorkTexture(renderer);

  interface SampleSpec {
    id: string;
    label: string;
    desc: string;
    color: string;
    dataUrl: string;
    makeMesh: () => THREE.Group;
    sound: () => void;
  }

  const samples: SampleSpec[] = [
    {
      id: 'wood',
      label: 'Gỗ trầm',
      desc: 'Gõ mõ gỗ óc chó trầm ấm',
      color: '#9a6539',
      dataUrl: woodRes.dataUrl,
      sound: () => playWoodblock(getMuted(), 0.94),
      makeMesh: () => {
        const g = new THREE.Group();
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(1.56, 0.56, 1.48),
          new THREE.MeshStandardMaterial({map: woodRes.tex, roughness: 0.72}),
        );
        block.position.y = 0.28;
        block.castShadow = true;
        block.receiveShadow = true;
        const groove = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.08, 0.18),
          new THREE.MeshStandardMaterial({color: 0x4b2a12, roughness: 0.9}),
        );
        groove.position.y = 0.56;
        g.add(block, groove);
        return g;
      },
    },
    {
      id: 'stone',
      label: 'Đá cuội',
      desc: 'Chạm phiến đá granite mát lạnh',
      color: '#8e8c86',
      dataUrl: stoneRes.dataUrl,
      sound: () => playStoneTap(getMuted(), 1.0),
      makeMesh: () => {
        const g = new THREE.Group();
        const slab = new THREE.Mesh(
          new THREE.CylinderGeometry(0.76, 0.82, 0.44, 24),
          new THREE.MeshStandardMaterial({map: stoneRes.tex, roughness: 0.62, metalness: 0.05}),
        );
        slab.position.y = 0.22;
        slab.castShadow = true;
        slab.receiveShadow = true;
        const topPebble = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 18, 12),
          new THREE.MeshStandardMaterial({map: stoneRes.tex, roughness: 0.36}),
        );
        topPebble.scale.set(1.2, 0.52, 0.95);
        topPebble.position.set(0.12, 0.52, -0.05);
        topPebble.castShadow = true;
        g.add(slab, topPebble);
        return g;
      },
    },
    {
      id: 'glass',
      label: isTap ? 'Gốm sứ' : 'Kính thanh',
      desc: isTap ? 'Tiếng gốm men ngọc thanh vang' : 'Tiếng kính mờ ngân trong trẻo',
      color: isTap ? '#9ec4b8' : '#9ad0e8',
      dataUrl: glazeRes.dataUrl,
      sound: () => (isTap ? playCeramicTap(getMuted()) : playGlassTap(getMuted())),
      makeMesh: () => {
        const g = new THREE.Group();
        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(1.52, 0.38, 1.44),
          new THREE.MeshPhysicalMaterial({
            map: glazeRes.tex,
            roughness: 0.1,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            transparent: !isTap,
            opacity: isTap ? 1 : 0.82,
          }),
        );
        tile.position.y = 0.19;
        tile.castShadow = true;
        const bevel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.62, 0.18, 28),
          new THREE.MeshPhysicalMaterial({
            map: glazeRes.tex,
            roughness: 0.06,
            clearcoat: 1.0,
          }),
        );
        bevel.position.y = 0.46;
        g.add(tile, bevel);
        return g;
      },
    },
    {
      id: 'sponge',
      label: 'Bọt biển',
      desc: 'Ấn bọt biển lỗ xốp mềm mại',
      color: '#f2cf66',
      dataUrl: spongeRes.dataUrl,
      sound: () => playSquish(getMuted(), 'puff'),
      makeMesh: () => {
        const g = new THREE.Group();
        const foam = new THREE.Mesh(
          new THREE.BoxGeometry(1.54, 0.48, 1.44),
          new THREE.MeshStandardMaterial({
            map: spongeRes.tex,
            bumpMap: spongeRes.bump,
            bumpScale: 0.08,
            roughness: 0.94,
          }),
        );
        foam.position.y = 0.24;
        foam.castShadow = true;
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(1.54, 0.14, 1.44),
          new THREE.MeshStandardMaterial({color: 0x4b946a, roughness: 0.95}),
        );
        pad.position.y = 0.54;
        pad.castShadow = true;
        g.add(foam, pad);
        return g;
      },
    },
    {
      id: 'velvet',
      label: 'Vải nhung',
      desc: 'Vuốt đệm nhung đỏ chần bông êm tay',
      color: '#8c3d55',
      dataUrl: velvetRes.dataUrl,
      sound: () => playVelvetBrush(getMuted()),
      makeMesh: () => {
        const g = new THREE.Group();
        const pillow = new THREE.Mesh(
          new THREE.BoxGeometry(1.52, 0.46, 1.42),
          new THREE.MeshPhysicalMaterial({
            map: velvetRes.tex,
            color: 0xc24c71,
            roughness: 0.86,
            sheen: 0.65,
            sheenColor: new THREE.Color(0xf4a8c0),
          }),
        );
        pillow.position.y = 0.23;
        pillow.castShadow = true;
        // Golden tufted center button
        const btn = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 12, 10),
          new THREE.MeshStandardMaterial({color: 0xd9a84a, roughness: 0.25, metalness: 0.78}),
        );
        btn.scale.set(1, 0.5, 1);
        btn.position.y = 0.47;
        g.add(pillow, btn);
        return g;
      },
    },
    {
      id: 'cork',
      label: 'Nút bần',
      desc: 'Gõ khối gỗ bần sần nhẹ xốp ấm',
      color: '#c49664',
      dataUrl: corkRes.dataUrl,
      sound: () => playCorkTap(getMuted()),
      makeMesh: () => {
        const g = new THREE.Group();
        const cork = new THREE.Mesh(
          new THREE.BoxGeometry(1.52, 0.52, 1.44),
          new THREE.MeshStandardMaterial({map: corkRes.tex, roughness: 0.94}),
        );
        cork.position.y = 0.26;
        cork.castShadow = true;
        g.add(cork);
        return g;
      },
    },
  ];

  // Push real procedural swatch previews to the compact bottom bar!
  const swatches: AsmrSwatch[] = samples.map((s) => ({
    id: s.id,
    label: s.label,
    color: s.color,
    dataUrl: s.dataUrl,
  }));
  setSwatches(swatches, samples[0].id);

  const slots: Array<{spec: SampleSpec; group: THREE.Group; press: number; pressV: number; pos: THREE.Vector3}> = [];
  samples.forEach((spec, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const pos = new THREE.Vector3((col - 1) * 1.82, 0.22, (row - 0.5) * 1.72);
    const group = spec.makeMesh();
    group.position.copy(pos);
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.sampleId = spec.id;
        clickTargets.push(child);
      }
    });
    scene.add(group);
    slots.push({spec, group, press: 0, pressV: 0, pos});
  });

  // Animated 3D wooden mallet that flies over & taps the active material!
  const mallet = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 1.65, 10),
    new THREE.MeshStandardMaterial({color: 0xd9b382, roughness: 0.65}),
  );
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0.82, 0, 0);
  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.42, 16),
    new THREE.MeshStandardMaterial({color: 0x6f472b, roughness: 0.45}),
  );
  head.position.set(0, 0, 0);
  mallet.add(handle, head);
  mallet.position.set(0.4, 1.8, 0.5);
  scene.add(mallet);

  // Expanding ripple ring on tap
  const ringMat = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide});
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.56, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.85;
  scene.add(ring);

  let malletTarget = new THREE.Vector3(0, 1.5, 0);
  let malletSwing = 0;
  let ringT = 1;
  let activeIdx = 0;

  const tapSample = (id: string) => {
    const idx = slots.findIndex((s) => s.spec.id === id);
    if (idx < 0) return;
    activeIdx = idx;
    const slot = slots[idx];
    slot.press = 0.16;
    slot.pressV = -0.6;
    malletTarget.set(slot.pos.x, 1.15, slot.pos.z);
    malletSwing = 1;
    ring.position.set(slot.pos.x, 0.84, slot.pos.z);
    ringT = 0;
    slot.spec.sound();
    setActiveSwatch(id);
    bumpScore();
    setStatus(`${slot.spec.label} — ${slot.spec.desc}`);
  };

  return {
    primaryAction: () => tapSample(slots[(activeIdx + 1) % slots.length].spec.id),
    secondaryAction: () => {
      const rand = slots[Math.floor(Math.random() * slots.length)];
      tapSample(rand.spec.id);
    },
    primaryLabel: 'Gõ mẫu tiếp theo',
    secondaryLabel: 'Gõ ngẫu nhiên',
    initialStatus: 'Chạm trực tiếp vào 6 mẫu chất liệu 3D thật hoặc ô texture bên dưới!',
    onSwatchClick: tapSample,
    onPointerDown(hit) {
      const id = hit?.object.userData.sampleId;
      if (typeof id === 'string') tapSample(id);
    },
    update(dt, _elapsed, pointerNdc) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerNdc.x * 0.5, 3, dt);
      camera.lookAt(0, 0.3, 0);

      slots.forEach((s) => {
        s.pressV += ((0 - s.press) * 140 - s.pressV * 10) * dt;
        s.press = THREE.MathUtils.clamp(s.press + s.pressV * dt, -0.04, 0.22);
        s.group.position.y = s.pos.y - s.press;
        s.group.scale.y = 1 - s.press * 0.9;
      });

      mallet.position.lerp(malletTarget, Math.min(1, dt * 14));
      malletSwing = THREE.MathUtils.damp(malletSwing, 0, 7.5, dt);
      mallet.rotation.z = -malletSwing * 0.42 + 0.16;

      if (ringT < 1) {
        ringT = Math.min(1, ringT + dt * 2.2);
        ring.scale.setScalar(0.8 + ringT * 1.15);
        ringMat.opacity = (1 - ringT) * 0.65;
      } else {
        ringMat.opacity = 0;
      }
    },
  };
}

/* =========================================================
 * 2. FOAM SQUEEZE 3D (m-256): Two-Layer Dish Sponge + Suds!
 * ======================================================= */
export function buildFoamSqueezeScene(ctx: Asmr3DCtx): Asmr3DInstance {
  const {scene, camera, renderer, getMuted, bumpScore, setStatus, clickTargets} = ctx;
  scene.background = new THREE.Color(0xf2efe4);
  scene.fog = new THREE.Fog(0xf2efe4, 12, 26);
  camera.position.set(0, 3.0, 5.2);
  camera.lookAt(0, 0.65, 0);

  addDesk(scene, renderer, '#eff3f5', '#d9e5ea');

  // Ceramic soap tray
  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.22, 2.95),
    new THREE.MeshStandardMaterial({color: 0xfbfaf6, roughness: 0.2}),
  );
  tray.position.y = 0.11;
  tray.receiveShadow = true;
  scene.add(tray);
  scene.add(createContactShadow(2.4, 0.24));

  // Two-layer sponge group
  const spongeRes = makeSpongeTextures(renderer, '#f5d162', '#bd881c');
  const spongeGroup = new THREE.Group();
  spongeGroup.position.y = 0.22;
  scene.add(spongeGroup);

  const foamBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.85, 1.85),
    new THREE.MeshStandardMaterial({
      map: spongeRes.tex,
      bumpMap: spongeRes.bump,
      bumpScale: 0.12,
      roughness: 0.94,
    }),
  );
  foamBody.position.y = 0.425;
  foamBody.castShadow = true;

  const scrubTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.24, 1.85),
    new THREE.MeshStandardMaterial({color: 0x459167, roughness: 0.96}),
  );
  scrubTop.position.y = 0.96;
  scrubTop.castShadow = true;
  spongeGroup.add(foamBody, scrubTop);
  clickTargets.push(foamBody, scrubTop);

  // Translucent soapy suds bubbles rising when squeezed!
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f7fc,
    roughness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.65,
  });
  const suds = Array.from({length: 22}, (_, i) => {
    const r = 0.08 + (i % 4) * 0.045;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), bubbleMat);
    const bx = (Math.random() - 0.5) * 2.5;
    const bz = (Math.random() - 0.5) * 1.5;
    m.position.set(bx, 0.35 + Math.random() * 0.4, bz);
    scene.add(m);
    return {mesh: m, bx, bz, y: 0.35, vy: 0, active: false};
  });
  let sudIdx = 0;

  let sy = 1, vy = 0, held = false, tiltZ = 0;

  const releaseSuds = () => {
    for (let k = 0; k < 6; k++) {
      const s = suds[sudIdx % suds.length];
      sudIdx++;
      s.active = true;
      s.y = 0.85;
      s.vy = 1.6 + Math.random() * 1.8;
      s.bx = (Math.random() - 0.5) * 2.4;
      s.bz = (Math.random() - 0.5) * 1.4;
      s.mesh.position.set(s.bx, s.y, s.bz);
    }
  };

  const squeeze = (hitX = 0) => {
    sy = 0.42;
    vy = 1.6;
    tiltZ = THREE.MathUtils.clamp(-hitX * 0.12, -0.22, 0.22);
    releaseSuds();
    playSquish(getMuted(), 'puff');
    bumpScore();
    setStatus('Bóp miếng bọt biển xốp — bọt xà phòng trào ra êm tai!');
  };

  return {
    primaryAction: () => squeeze(0),
    secondaryAction: () => {
      releaseSuds();
      releaseSuds();
      playBubblePop(getMuted(), false);
      setStatus('Xả thêm bọt xà phòng óng ánh!');
    },
    primaryLabel: 'Bóp mạnh',
    secondaryLabel: 'Tạo bọt xà phòng',
    initialStatus: 'Nhấn giữ hoặc chạm miếng bọt biển 2 lớp để bóp lún!',
    onPointerDown(hit) {
      held = true;
      squeeze(hit ? hit.point.x : 0);
    },
    onPointerMove(hit, _, isDown) {
      if (isDown && hit) {
        held = true;
        tiltZ = THREE.MathUtils.clamp(-hit.point.x * 0.14, -0.24, 0.24);
      }
    },
    onPointerUp() {
      held = false;
      tiltZ = 0;
    },
    update(dt, elapsed, pointerNdc) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerNdc.x * 0.5, 3, dt);
      camera.lookAt(0, 0.65, 0);

      // Slow memory-foam rebound when released
      const targetSy = held ? 0.42 : 1.0;
      const stiff = held ? 85 : 22;
      const damp = held ? 11 : 6.2;
      vy += ((targetSy - sy) * stiff - vy * damp) * dt;
      sy = THREE.MathUtils.clamp(sy + vy * dt, 0.36, 1.15);
      const sxz = 1 / Math.sqrt(sy);
      spongeGroup.scale.set(sxz, sy, sxz);
      spongeGroup.rotation.z = THREE.MathUtils.damp(spongeGroup.rotation.z, tiltZ, 8, dt);

      suds.forEach((s, i) => {
        if (!s.active) {
          s.mesh.position.set(s.bx, 0.25 + Math.sin(elapsed * 1.5 + i) * 0.03, s.bz);
          return;
        }
        s.vy = THREE.MathUtils.damp(s.vy, 0.55, 1.4, dt);
        s.y += s.vy * dt;
        s.mesh.position.set(s.bx + Math.sin(elapsed * 2 + i) * 0.18, s.y, s.bz);
        if (s.y > 3.6) {
          s.active = false;
          s.y = 0.25;
        }
      });
    },
  };
}

/* =========================================================
 * 3. BUBBLE WRAP 3D (m-254): 20 Glossy Poppable Air Domes!
 * ======================================================= */
export function buildBubbleWrap3DScene(ctx: Asmr3DCtx): Asmr3DInstance {
  const {scene, camera, renderer, getMuted, bumpScore, setStatus, clickTargets} = ctx;
  scene.background = new THREE.Color(0xe6eff4);
  scene.fog = new THREE.Fog(0xe6eff4, 13, 28);
  camera.position.set(0, 4.9, 4.35);
  camera.lookAt(0, 0.15, 0);

  addDesk(scene, renderer, '#d6c0a2', '#bfa480');

  // Translucent plastic wrap backing sheet
  const sheet = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.06, 4.05),
    new THREE.MeshPhysicalMaterial({color: 0xdff2fa, roughness: 0.25, transparent: true, opacity: 0.72, clearcoat: 0.8}),
  );
  sheet.position.y = 0.03;
  sheet.receiveShadow = true;
  scene.add(sheet);

  const domeGeo = new THREE.SphereGeometry(0.38, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const cols = 5, rows = 4;
  interface Dome {
    mesh: THREE.Mesh;
    popped: boolean;
    sy: number;
    vy: number;
    mat: THREE.MeshPhysicalMaterial;
  }
  const domes: Dome[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0xeaf8ff,
        roughness: 0.06,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.84,
      });
      const mesh = new THREE.Mesh(domeGeo, mat);
      mesh.position.set((c - (cols - 1) / 2) * 0.94, 0.06, (r - (rows - 1) / 2) * 0.9);
      mesh.castShadow = true;
      mesh.userData.domeIdx = idx;
      scene.add(mesh);
      clickTargets.push(mesh);
      domes.push({mesh, popped: false, sy: 1, vy: 0, mat});
    }
  }

  // Pop ripple ring
  const ripMat = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide});
  const rip = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.44, 24), ripMat);
  rip.rotation.x = -Math.PI / 2;
  rip.position.y = 0.14;
  scene.add(rip);
  let ripT = 1;

  const popDome = (idx: number) => {
    const d = domes[idx];
    if (!d || d.popped) return;
    d.popped = true;
    d.sy = 0.16;
    d.mat.opacity = 0.34;
    d.mat.color.setHex(0xb8ccd6);
    rip.position.set(d.mesh.position.x, 0.14, d.mesh.position.z);
    ripT = 0;
    playBubblePop(getMuted(), idx % 5 === 0);
    bumpScore();
    const left = domes.filter((x) => !x.popped).length;
    setStatus(left === 0 ? 'Bóp sạch 20/20 bóng khí! Bấm "Trải tấm mới" nhé.' : `Bụp! Còn ${left}/20 bóng khí chưa nổ.`);
  };

  const resetSheet = () => {
    domes.forEach((d, i) => {
      d.popped = false;
      d.sy = 0.25;
      d.vy = 5.5 + (i % 5) * 0.6;
      d.mat.opacity = 0.84;
      d.mat.color.setHex(0xeaf8ff);
    });
    playSquish(getMuted(), true);
    setStatus('Đã trải tấm xốp nổ mới 20 bóng khí!');
  };

  return {
    primaryAction: () => {
      const next = domes.findIndex((d) => !d.popped);
      if (next >= 0) popDome(next);
      else resetSheet();
    },
    secondaryAction: resetSheet,
    primaryLabel: 'Bóp nổ 1 bóng',
    secondaryLabel: 'Trải tấm mới',
    initialStatus: 'Chạm hoặc vuốt qua tấm bóng khí 3D để bóp nổ giòn rụm!',
    onPointerDown(hit) {
      const idx = hit?.object.userData.domeIdx;
      if (typeof idx === 'number') popDome(idx);
    },
    onPointerMove(hit, _, isDown) {
      if (!isDown || !hit) return;
      const idx = hit.object.userData.domeIdx;
      if (typeof idx === 'number') popDome(idx);
    },
    update(dt, _elapsed, pointerNdc) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerNdc.x * 0.45, 3, dt);
      camera.lookAt(0, 0.15, 0);

      domes.forEach((d) => {
        const tgt = d.popped ? 0.16 : 1.0;
        d.vy += ((tgt - d.sy) * 140 - d.vy * 11) * dt;
        d.sy = THREE.MathUtils.clamp(d.sy + d.vy * dt, 0.14, 1.25);
        d.mesh.scale.y = d.sy;
      });
      if (ripT < 1) {
        ripT = Math.min(1, ripT + dt * 3.0);
        rip.scale.setScalar(0.8 + ripT * 1.1);
        ripMat.opacity = (1 - ripT) * 0.72;
      } else {
        ripMat.opacity = 0;
      }
    },
  };
}

/* =========================================================
 * 4. SOFT CRUSH 3D (m-255): 9 Pastel Sand/Foam Blocks!
 * ======================================================= */
export function buildSoftCrush3DScene(ctx: Asmr3DCtx): Asmr3DInstance {
  const {scene, camera, renderer, getMuted, bumpScore, setStatus, clickTargets} = ctx;
  scene.background = new THREE.Color(0xf2ece2);
  scene.fog = new THREE.Fog(0xf2ece2, 13, 28);
  camera.position.set(0, 4.15, 5.2);
  camera.lookAt(0, 0.35, 0);

  addDesk(scene, renderer, '#f4ede2', '#e2d7c5');

  const woodTex = makeWoodTexture(renderer, '#b58b5f', '#825c36').tex;
  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.22, 4.2),
    new THREE.MeshStandardMaterial({map: woodTex, roughness: 0.74}),
  );
  tray.position.y = 0.11;
  tray.receiveShadow = true;
  scene.add(tray);
  scene.add(createContactShadow(2.8, 0.22));

  const cols = ['#e8a4a6', '#94ccb8', '#f2cf7e', '#99bee0', '#c4aee0', '#f0b895', '#e6b8cf', '#b5d69c', '#d9c4a6'];
  const blockGeo = new THREE.BoxGeometry(1.18, 0.85, 1.02);
  const crumbGeo = new THREE.BoxGeometry(0.24, 0.22, 0.24);

  interface BlockItem {
    mesh: THREE.Mesh;
    crushed: boolean;
    color: string;
    pos: THREE.Vector3;
  }
  const blocks: BlockItem[] = [];
  interface Crumb {
    mesh: THREE.Mesh;
    vel: THREE.Vector3;
    rotV: THREE.Vector3;
  }
  const crumbs: Crumb[] = [];

  cols.forEach((col, i) => {
    const cx = i % 3;
    const cz = Math.floor(i / 3);
    const pos = new THREE.Vector3((cx - 1) * 1.48, 0.65, (cz - 1) * 1.24);
    const mat = new THREE.MeshStandardMaterial({map: makePowderTexture(renderer, col, '#fff7ed'), roughness: 0.9});
    const mesh = new THREE.Mesh(blockGeo, mat);
    mesh.position.copy(pos);
    mesh.castShadow = true;
    mesh.userData.blockIdx = i;
    scene.add(mesh);
    clickTargets.push(mesh);
    blocks.push({mesh, crushed: false, color: col, pos});
  });

  const crushBlock = (idx: number) => {
    const b = blocks[idx];
    if (!b || b.crushed) return;
    b.crushed = true;
    b.mesh.visible = false;
    const crumbMat = new THREE.MeshStandardMaterial({color: b.color, roughness: 0.92});
    for (let k = 0; k < 14; k++) {
      const m = new THREE.Mesh(crumbGeo, crumbMat);
      m.position.set(
        b.pos.x + (Math.random() - 0.5) * 0.85,
        b.pos.y + (Math.random() - 0.3) * 0.5,
        b.pos.z + (Math.random() - 0.5) * 0.7,
      );
      m.castShadow = true;
      scene.add(m);
      crumbs.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 2.8, 1.5 + Math.random() * 2.2, (Math.random() - 0.5) * 2.8),
        rotV: new THREE.Vector3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8),
      });
    }
    playCrush(getMuted());
    bumpScore();
    const left = blocks.filter((x) => !x.crushed).length;
    setStatus(left === 0 ? 'Đã nghiền sạch cả 9 khối! Bấm "Đổ khay mới".' : `Rắc rắc! Còn ${left}/9 khối cát xốp.`);
  };

  const resetAll = () => {
    while (crumbs.length) {
      const c = crumbs.pop()!;
      scene.remove(c.mesh);
    }
    blocks.forEach((b) => {
      b.crushed = false;
      b.mesh.visible = true;
    });
    playSquish(getMuted(), true);
    setStatus('Đã xếp đầy 9 khối pastel mới trên khay gỗ!');
  };

  return {
    primaryAction: () => {
      const order = [7, 6, 8, 4, 3, 5, 1, 0, 2];
      const next = order.find((idx) => !blocks[idx].crushed);
      if (next !== undefined) crushBlock(next);
      else resetAll();
    },
    secondaryAction: resetAll,
    primaryLabel: 'Nghiền khối tiếp',
    secondaryLabel: 'Đổ khay mới',
    initialStatus: 'Chạm từng khối xốp pastel 3D để nghiền vỡ rắc rắc!',
    onPointerDown(hit) {
      const idx = hit?.object.userData.blockIdx;
      if (typeof idx === 'number') crushBlock(idx);
    },
    update(dt, _elapsed, pointerNdc) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerNdc.x * 0.45, 3, dt);
      camera.lookAt(0, 0.35, 0);

      for (const c of crumbs) {
        c.vel.y -= 13.5 * dt;
        c.mesh.position.addScaledVector(c.vel, dt);
        c.mesh.rotation.x += c.rotV.x * dt;
        c.mesh.rotation.y += c.rotV.y * dt;
        if (c.mesh.position.y < 0.33) {
          c.mesh.position.y = 0.33;
          c.vel.y = Math.abs(c.vel.y) > 0.7 ? Math.abs(c.vel.y) * 0.25 : 0;
          c.vel.x *= 0.76;
          c.vel.z *= 0.76;
          c.rotV.multiplyScalar(0.76);
        }
      }
    },
  };
}
