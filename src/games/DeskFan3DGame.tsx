import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {playSound} from '../lib/sound';
import {createContactShadow, createStudioScene} from '../lib/threeSetup';
import type {MiniGameProps} from '../types';

const SPEED_LEVELS = [
  {level: 0, label: 'Tắt', rpm: 0, note: 'Phòng đang hơi oi đấy...'},
  {level: 1, label: 'Số 1', rpm: 4.5, note: 'Gió hiu hiu, ngủ trưa hết sẩy.'},
  {level: 2, label: 'Số 2', rpm: 9.5, note: 'Mát rượi, giấy bay nhẹ trên bàn.'},
  {level: 3, label: 'Số 3', rpm: 16.5, note: 'Mạnh như gió biển giữa mùa hè.'},
  {level: 4, label: 'Bão', rpm: 28, note: 'Coi chừng bay luôn bộ tóc mái!'},
];

const _dummy = new THREE.Object3D();

export function DeskFan3DGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [speedLevel, setSpeedLevel] = useState(1);
  const [oscillate, setOscillate] = useState(true);
  const [secondsOn, setSecondsOn] = useState(0);

  const speedRef = useRef(speedLevel);
  const oscRef = useRef(oscillate);
  const mutedRef = useRef(muted);
  const startedRef = useRef(false);

  speedRef.current = speedLevel;
  oscRef.current = oscillate;
  mutedRef.current = muted;

  // Fan noise synthesizer (gentle filtered noise scaled by speed)
  const noiseRef = useRef<{ctx: AudioContext; gain: GainNode; filter: BiquadFilterNode} | null>(null);

  useEffect(() => {
    const ctrl = noiseRef.current;
    if (!ctrl) return;
    const targetGain = muted || speedLevel === 0 ? 0.0001 : 0.014 + speedLevel * 0.016;
    const targetFreq = 180 + speedLevel * 120;
    ctrl.gain.gain.setTargetAtTime(targetGain, ctrl.ctx.currentTime, 0.15);
    ctrl.filter.frequency.setTargetAtTime(targetFreq, ctrl.ctx.currentTime, 0.15);
  }, [speedLevel, muted]);

  const ensureFanAudio = () => {
    if (noiseRef.current || typeof window === 'undefined') return;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtor) return;
      const ctx = new AudioCtor();
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
        data[i] *= 2.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 320;
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      noiseRef.current = {ctx, gain, filter};
    } catch {
      // Ignore audio failures
    }
  };

  useEffect(() => {
    return () => {
      if (noiseRef.current) {
        noiseRef.current.ctx.close().catch(() => {});
        noiseRef.current = null;
      }
    };
  }, []);

  // Track cool-down timer score
  useEffect(() => {
    if (speedLevel === 0) return;
    const timer = window.setInterval(() => {
      setSecondsOn((s) => {
        const next = s + 1;
        if (next % 10 === 0) onScore(next, 'higher');
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [speedLevel, onScore]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0xebe8e0,
      fogNear: 10,
      fogFar: 26,
      cameraPos: [1.9, 2.35, 5.2],
      fov: 40,
      shadowSize: 4,
    });
    const {scene, camera, renderer, isSoftwareGl} = studio;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.target.set(0, 1.35, 0);
    controls.minDistance = 2.6;
    controls.maxDistance = 9;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    // Tabletop surface
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(9, 48),
      new THREE.MeshStandardMaterial({color: 0xe3dfd5, roughness: 0.92, metalness: 0}),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    scene.add(createContactShadow(1.65, 0.28));

    // Materials
    const creamMat = new THREE.MeshStandardMaterial({color: 0xf6f3eb, roughness: 0.35, metalness: 0.05});
    const sageMat = new THREE.MeshStandardMaterial({color: 0x2d6a54, roughness: 0.4, metalness: 0.1});
    const coralMat = new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.35, metalness: 0.05});
    const chromeMat = new THREE.MeshStandardMaterial({color: 0xd6dbe0, roughness: 0.16, metalness: 0.92});
    const darkMat = new THREE.MeshStandardMaterial({color: 0x262624, roughness: 0.55, metalness: 0.2});

    // Fan root (grounded at y = 0)
    const fanRoot = new THREE.Group();
    scene.add(fanRoot);

    // Weighted base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.16, 40), creamMat);
    base.position.y = 0.08;
    base.castShadow = true;
    base.receiveShadow = true;
    fanRoot.add(base);

    const baseTrim = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.03, 12, 40), sageMat);
    baseTrim.rotation.x = Math.PI / 2;
    baseTrim.position.y = 0.16;
    fanRoot.add(baseTrim);

    // Control buttons on front of base
    const btnMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const btn = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.08, 0.18),
        i === 0 ? coralMat : i === 4 ? darkMat : creamMat,
      );
      btn.position.set(-0.34 + i * 0.17, 0.2, 0.62);
      btn.castShadow = true;
      fanRoot.add(btn);
      btnMeshes.push(btn);
    }

    // Neck pole
    const lowerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.68, 24), creamMat);
    lowerStem.position.set(0, 0.5, -0.18);
    lowerStem.castShadow = true;
    fanRoot.add(lowerStem);

    const chromePole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 20), chromeMat);
    chromePole.position.set(0, 1.12, -0.18);
    chromePole.castShadow = true;
    fanRoot.add(chromePole);

    // Oscillating head pivot
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.52, -0.18);
    fanRoot.add(headPivot);

    // Motor housing
    const motorBody = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.62, 28), sageMat);
    motorBody.rotation.x = Math.PI / 2;
    motorBody.position.set(0, 0, -0.05);
    motorBody.castShadow = true;
    headPivot.add(motorBody);

    const motorCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), creamMat);
    motorCap.scale.set(1, 1, 0.7);
    motorCap.position.set(0, 0, -0.36);
    headPivot.add(motorCap);

    // Oscillation knob on top of motor
    const oscKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.18, 12), coralMat);
    oscKnob.position.set(0, 0.26, -0.16);
    headPivot.add(oscKnob);

    // Rotor (spinning blades)
    const rotor = new THREE.Group();
    rotor.position.set(0, 0, 0.36);
    headPivot.add(rotor);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.18, 24), creamMat);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);

    const hubCap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), coralMat);
    hubCap.scale.set(1, 1, 0.45);
    hubCap.position.z = 0.08;
    rotor.add(hubCap);

    // 4 sculpted fan blades
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.quadraticCurveTo(0.24, 0.12, 0.28, 0.56);
    bladeShape.quadraticCurveTo(0.26, 0.86, 0.04, 0.9);
    bladeShape.quadraticCurveTo(-0.22, 0.86, -0.18, 0.48);
    bladeShape.quadraticCurveTo(-0.14, 0.16, 0, 0);

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x8cb5a4,
      roughness: 0.28,
      metalness: 0.05,
    });

    for (let i = 0; i < 4; i++) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.z = (i * Math.PI) / 2;
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.set(0, 0.1, -0.02);
      blade.rotation.y = 0.34; // aerodynamic pitch angle
      blade.castShadow = true;
      bladeWrap.add(blade);
      rotor.add(bladeWrap);
    }

    // Wire Safety Cage
    const cageGroup = new THREE.Group();
    cageGroup.position.set(0, 0, 0.36);
    headPivot.add(cageGroup);

    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.032, 12, 48), chromeMat);
    cageGroup.add(outerRim);

    const frontRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.015, 8, 40), chromeMat);
    frontRing1.position.z = 0.16;
    cageGroup.add(frontRing1);

    const frontRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.015, 8, 32), chromeMat);
    frontRing2.position.z = 0.22;
    cageGroup.add(frontRing2);

    const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 24), sageMat);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.z = 0.23;
    cageGroup.add(emblem);

    // Radial cage spokes via InstancedMesh
    const spokeGeo = new THREE.CylinderGeometry(0.01, 0.01, 1.12, 6);
    spokeGeo.translate(0, 0.56, 0);
    const spokes = new THREE.InstancedMesh(spokeGeo, chromeMat, 16);
    for (let i = 0; i < 16; i++) {
      _dummy.position.set(0, 0, 0.22);
      _dummy.rotation.set(0.18, 0, (i * Math.PI * 2) / 16);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      spokes.setMatrixAt(i, _dummy.matrix);
    }
    spokes.computeBoundingSphere();
    cageGroup.add(spokes);

    // Wind particle ribbons streaming forward
    const windCount = 26;
    const windGeo = new THREE.BoxGeometry(0.03, 0.03, 0.55);
    const windMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    const windMesh = new THREE.InstancedMesh(windGeo, windMat, windCount);
    const windData = Array.from({length: windCount}, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 0.22 + Math.random() * 0.78,
      z: 0.5 + Math.random() * 3.4,
      speedMul: 0.7 + Math.random() * 0.65,
    }));
    windMesh.frustumCulled = false;
    headPivot.add(windMesh);

    // Animation loop
    let currentRpm = 0;
    let oscAngle = 0;
    let oscDir = 1;
    let lastTime = performance.now();
    let frameId = 0;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const targetInfo = SPEED_LEVELS[speedRef.current];
      currentRpm = THREE.MathUtils.damp(currentRpm, targetInfo.rpm, 2.2, dt);
      rotor.rotation.z -= currentRpm * dt;

      // Highlight pressed button on base
      btnMeshes.forEach((btn, idx) => {
        const targetY = idx === speedRef.current ? 0.165 : 0.205;
        btn.position.y = THREE.MathUtils.damp(btn.position.y, targetY, 10, dt);
      });

      // Oscillation head swing
      if (oscRef.current && currentRpm > 0.6) {
        oscAngle += oscDir * dt * 0.65;
        if (oscAngle > 0.62) {
          oscAngle = 0.62;
          oscDir = -1;
        } else if (oscAngle < -0.62) {
          oscAngle = -0.62;
          oscDir = 1;
        }
      }
      headPivot.rotation.y = THREE.MathUtils.damp(headPivot.rotation.y, oscAngle, 4, dt);
      oscKnob.position.y = THREE.MathUtils.damp(oscKnob.position.y, oscRef.current ? 0.23 : 0.29, 10, dt);

      // Wind particles
      const showWind = currentRpm > 0.8;
      windMesh.visible = showWind;
      if (showWind) {
        windMat.opacity = Math.min(0.65, (currentRpm / 24) * 0.65);
        for (let i = 0; i < windCount; i++) {
          const wd = windData[i];
          wd.z += dt * (currentRpm * 0.36) * wd.speedMul;
          if (wd.z > 4.2) {
            wd.z = 0.55;
            wd.radius = 0.2 + Math.random() * 0.8;
            wd.angle = Math.random() * Math.PI * 2;
          }
          _dummy.position.set(
            Math.cos(wd.angle) * wd.radius * (1 + wd.z * 0.08),
            Math.sin(wd.angle) * wd.radius * (1 + wd.z * 0.08),
            wd.z,
          );
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(1, 1, 0.7 + currentRpm * 0.05);
          _dummy.updateMatrix();
          windMesh.setMatrixAt(i, _dummy.matrix);
        }
        windMesh.instanceMatrix.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };

    frameId = studio.scheduleNext(tick);

    const onResize = () => {
      if (!container) return;
      studio.resize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      studio.cancelFrame(frameId);
      controls.dispose();
      studio.dispose();
    };
  }, []);

  const handleSpeed = (level: number) => {
    ensureFanAudio();
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    setSpeedLevel(level);
    playSound(level === 4 ? 'combo' : 'click', mutedRef.current);
  };

  const info = SPEED_LEVELS[speedLevel];

  return (
    <div className="relative w-full h-[64vh] min-h-[420px] rounded-xl overflow-hidden border border-hairline bg-[#ebe8e0] select-none">
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal top-left readout */}
      <div className="pointer-events-none absolute top-3 left-3 px-3 py-2 rounded-lg bg-[#faf8f3]/95 border border-hairline text-xs">
        <p className="font-semibold text-ink">{info.label} · {oscillate ? 'Đang đảo gió' : 'Đứng yên'}</p>
        <p className="text-ink-muted">{info.note}</p>
      </div>

      {secondsOn > 0 && (
        <div className="pointer-events-none absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-[#faf8f3]/95 border border-hairline text-xs font-mono tabular-nums text-ink">
          Đã hóng gió: {secondsOn}s
        </div>
      )}

      {/* Bottom control dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[95%] flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-xl bg-[#faf8f3]/95 border border-hairline">
        {SPEED_LEVELS.map((lv) => (
          <button
            key={lv.level}
            type="button"
            onClick={() => handleSpeed(lv.level)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              speedLevel === lv.level
                ? 'bg-accent text-white'
                : 'text-ink hover:bg-surface-muted'
            }`}
          >
            {lv.label}
          </button>
        ))}
        <div className="w-px h-5 bg-hairline mx-0.5 hidden sm:block" />
        <button
          type="button"
          onClick={() => {
            setOscillate((o) => !o);
            playSound('click', muted);
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
            oscillate
              ? 'bg-ink text-white border-ink'
              : 'bg-surface text-ink border-hairline hover:bg-surface-muted'
          }`}
        >
          {oscillate ? 'Đang xoay cổ' : 'Đứng yên'}
        </button>
      </div>
    </div>
  );
}
