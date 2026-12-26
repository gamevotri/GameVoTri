import {useEffect, useRef, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import * as THREE from 'three';
import {playSound} from '../../lib/sound';
import {playBoxTear, playReveal, playSingingBowl, playSquish, playWoodblock} from '../../lib/asmrAudio';
import {createContactShadow, createStudioScene} from '../../lib/threeSetup';
import type {MiniGameProps} from '../../types';
import {
  buildCat3D,
  buildDicePair3D,
  buildGoldenBell3D,
  buildLightSwitch3D,
  buildOngDia3D,
  buildPhone3D,
  buildPig3D,
  buildRedButton3D,
  buildRubberChicken3D,
  buildRubberFace3D,
  buildSoapBar3D,
  buildSpinnerNeon3D,
  buildSprayNozzle3D,
  buildToiletRoll3D,
} from './vn3dModels';

interface Vn3DGameProps extends MiniGameProps {
  gameId: string;
}

const PIG_TOOLS = [
  {id: 'jet', label: 'Vòi tia thẳng', power: 0.56, radius: 0.62, kind: 'water' as const},
  {id: 'fan', label: 'Vòi quạt rộng', power: 0.34, radius: 1.05, kind: 'water' as const},
  {id: 'soap', label: 'Xà phòng tạo bọt', power: 0.2, radius: 1.28, kind: 'soap' as const},
] as const;

const SMASH_TOOLS = [
  {id: 'sandal', label: 'Dép tổ ong', size: 1.0},
  {id: 'hammer', label: 'Búa tạ', size: 1.45},
  {id: 'brick', label: 'Cục gạch', size: 1.85},
] as const;

const TAUNT_LINES = [
  'Đã bảo ĐỪNG BẤM mà!',
  'Sao vẫn cố tình bấm thế?!',
  'Nút né sang bên này rồi!',
  'Càng bấm càng bé lại đó!',
  'Bấm nữa là giận thật nha!',
  'Thôi thua bạn luôn rồi!',
];

const BLESSINGS = [
  'Tiền vào như nước!',
  'Hết deadline sớm!',
  'Trà sữa miễn phí cả tuần!',
  'Ngủ ngon tới sáng!',
  'May mắn nhân đôi!',
  'Sếp duyệt tăng lương!',
];

interface CatParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  kind: 'emoji' | 'fur';
  text?: string;
  color?: string;
}

export function Vn3DGames({gameId, muted, onScore, onPlayStart}: Vn3DGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const startedRef = useRef(false);
  const actionRef = useRef<(arg?: string) => void>(() => {});
  const rotateRef = useRef<(delta: number) => void>(() => {});
  const sprayHoldRef = useRef<(holding: boolean) => void>(() => {});

  const [primaryValue, setPrimaryValue] = useState(0);
  const [secondaryText, setSecondaryText] = useState('');
  const [nozzle, setNozzle] = useState<'jet' | 'fan' | 'soap'>(() =>
    gameId === 'vn-24-spa-heo-sach-bong' ? 'soap' : 'jet',
  );
  const [faceStyle, setFaceStyle] = useState<'chibi' | 'uncle' | 'robot'>('chibi');
  const [cornerMode, setCornerMode] = useState<'mo' | 'keycap' | 'bubble'>('mo');
  const [smashTool, setSmashTool] = useState<'sandal' | 'hammer' | 'brick'>('sandal');
  const [catMood, setCatMood] = useState<'happy' | 'purr' | 'angry'>('happy');
  const [lightOn, setLightOn] = useState(true);
  const [resetTick, setResetTick] = useState(0);
  const [triggerHeld, setTriggerHeld] = useState(false);

  // Cat petting overlay state (hand emoji tracking + fur shedding + love/angry emojis)
  const [catHand, setCatHand] = useState<{x: number; y: number; active: boolean; hard: boolean}>({
    x: 52,
    y: 44,
    active: false,
    hard: false,
  });
  const [catParticles, setCatParticles] = useState<CatParticle[]>([]);
  const catHandRef = useRef(catHand);
  catHandRef.current = catHand;
  const lastMovePetRef = useRef<{t: number; x: number; y: number}>({t: 0, x: 50, y: 50});
  const particleIdRef = useRef(1);

  const nozzleRef = useRef(nozzle);
  nozzleRef.current = nozzle;
  const toolRef = useRef(smashTool);
  toolRef.current = smashTool;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onScoreRef = useRef(onScore);
  onScoreRef.current = onScore;

  const markStarted = () => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
  };

  useEffect(() => {
    setPrimaryValue(0);
    setSecondaryText('');
    setCatMood('happy');
    setLightOn(true);
    setTriggerHeld(false);
    setCatParticles([]);
    setNozzle(gameId === 'vn-24-spa-heo-sach-bong' ? 'soap' : 'jet');
  }, [gameId, resetTick]);

  // Animate & expire floating cat fur / love / angry emoji particles
  useEffect(() => {
    if (gameId !== 'vn-06-vuot-ve-hoang-thuong') return;
    const id = window.setInterval(() => {
      setCatParticles((prev) => {
        if (prev.length === 0) return prev;
        return prev
          .map((p) => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            vy: p.kind === 'fur' ? p.vy + 0.25 : p.vy * 0.96,
            rot: p.rot + (p.kind === 'fur' ? 8 : 1.5),
          }))
          .filter((p) => p.y > -12 && p.y < 112);
      });
    }, 55);
    return () => window.clearInterval(id);
  }, [gameId]);

  const spawnCatFx = (xPct: number, yPct: number, mode: 'love' | 'angry') => {
    const emojis = mode === 'angry' ? ['😾', '💢', '⚡', '😤'] : ['😻', '💕', '❤️', '✨'];
    const emojiCount = mode === 'angry' ? 2 : 2;
    const furCount = mode === 'angry' ? 5 : 3;
    const created: CatParticle[] = [];
    for (let i = 0; i < emojiCount; i++) {
      created.push({
        id: particleIdRef.current++,
        x: Math.max(12, Math.min(88, xPct + (Math.random() - 0.5) * 14)),
        y: Math.max(14, Math.min(82, yPct - 4 + (Math.random() - 0.5) * 8)),
        vx: (Math.random() - 0.5) * 1.4,
        vy: -1.7 - Math.random() * 1.1,
        rot: (Math.random() - 0.5) * 20,
        kind: 'emoji',
        text: emojis[Math.floor(Math.random() * emojis.length)],
      });
    }
    for (let i = 0; i < furCount; i++) {
      created.push({
        id: particleIdRef.current++,
        x: Math.max(10, Math.min(90, xPct + (Math.random() - 0.5) * 16)),
        y: Math.max(14, Math.min(85, yPct + (Math.random() - 0.5) * 10)),
        vx: (Math.random() - 0.5) * (mode === 'angry' ? 3.2 : 1.8),
        vy: mode === 'angry' ? -1.4 - Math.random() * 1.2 : 0.4 + Math.random() * 0.9,
        rot: Math.random() * 360,
        kind: 'fur',
        color: i % 3 === 0 ? '#FEF3C7' : '#F4A261',
      });
    }
    setCatParticles((prev) => [...prev.slice(-26), ...created]);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const bgHex =
      gameId === 'vn-05-fidget-spinner-neon'
        ? 0x0f172a
        : gameId === 'vn-32-cong-tac-anh-sang'
          ? 0xfef9e7
          : gameId === 'vn-31-tieng-chuong-binh-yen'
            ? 0xf3ece0
            : 0xefeae0;

    const studio = createStudioScene(container, {
      bgHex,
      cameraPos:
        gameId === 'vn-02-xit-rua-heo-bun' || gameId === 'vn-24-spa-heo-sach-bong'
          ? [0, 2.5, 6.4]
          : gameId === 'vn-39-xuc-xac-van-may'
            ? [0, 4.4, 5.2]
            : [0, 2.2, 6.0],
      fov: 42,
    });
    const {scene, camera, renderer} = studio;

    const shadow = createContactShadow(2.2, 0.25);
    scene.add(shadow);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    // Shared drag rotation state for rotatable objects
    let targetRotY = 0;
    let currentRotY = 0;
    let isDragging = false;
    let downX = 0;
    let lastX = 0;

    let animImpulse = 0;
    let scoreAcc = 0;
    let cleanupExtra = () => {};

    // ---------------- BUILD GAME-SPECIFIC COMPOSITE 3D SCENE ----------------
    if (gameId === 'vn-02-xit-rua-heo-bun' || gameId === 'vn-24-spa-heo-sach-bong') {
      const rig = buildPig3D(true);
      scene.add(rig.group);
      targetRotY = 0.28;

      const nozzleRig = buildSprayNozzle3D();
      nozzleRig.group.position.set(1.65, 1.32, 3.35);
      scene.add(nozzleRig.group);

      const soapBar = buildSoapBar3D();
      soapBar.visible = false;
      scene.add(soapBar);

      // Surface aim reticle ring & 3D water jet beam
      const aimRingMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      });
      const aimRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 10, 28), aimRingMat);
      aimRing.position.set(0.1, 1.4, 1.05);
      scene.add(aimRing);

      const jetMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.7,
      });
      const jetBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.085, 1, 10), jetMat);
      jetBeam.visible = false;
      scene.add(jetBeam);

      const bubbleMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.14,
        transparent: true,
        opacity: 0.82,
      });
      const dropMat = new THREE.MeshBasicMaterial({color: 0xbae6fd, transparent: true, opacity: 0.85});
      const bubbles: Array<{mesh: THREE.Mesh; vy: number; vx: number; vz: number}> = [];
      const clingingPuffs: THREE.Mesh[] = [];
      const sprayDrops: Array<{mesh: THREE.Mesh; life: number; vx: number; vy: number; vz: number}> = [];

      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      const aimPoint = new THREE.Vector3(-0.1, 1.44, 0.96);
      const aimNormal = new THREE.Vector3(0, 0.1, 1);
      const tipWorld = new THREE.Vector3();
      const mudWorld = new THREE.Vector3();
      const localScratch = new THREE.Vector3();
      const upVec = new THREE.Vector3(0, 1, 0);
      const beamDir = new THREE.Vector3();

      let uiHold = false;
      let pointerHold = false;
      let sprayCooldown = 0;
      let pulseSprayTimer = 0;
      let lastPointerOnPig = false;

      const initialTotalDirt = Math.max(
        0.001,
        rig.mudMeshes.reduce((s, m) => s + Number(m.userData.dirt ?? 0), 0),
      );

      const updateCleanPct = (lastCleanLabel?: string) => {
        if (rig.mudMeshes.length === 0) return;
        const remaining = rig.mudMeshes.reduce((s, m) => s + Number(m.userData.dirt ?? 0), 0);
        const pct = Math.max(0, Math.min(100, Math.round((1 - remaining / initialTotalDirt) * 100)));
        setPrimaryValue(pct);
        onScoreRef.current(pct, 'higher');
        if (pct >= 100) {
          setSecondaryText('Chú heo hồng hào sạch bóng rồi!');
        } else if (lastCleanLabel) {
          setSecondaryText(lastCleanLabel);
        } else {
          setSecondaryText('Rê chuột ngắm vòi nút & giữ cò để rửa đúng chỗ bẩn (nhớ xoay 4 mặt)');
        }
      };

      const applyLocalizedSpray = () => {
        markStarted();
        const cfg = PIG_TOOLS.find((n) => n.id === nozzleRef.current) || PIG_TOOLS[0];
        let touched = 0;
        let hitKindLabel = '';

        for (const m of rig.mudMeshes) {
          const dirt = Number(m.userData.dirt ?? 0);
          if (dirt <= 0) continue;
          m.getWorldPosition(mudWorld);
          const dist = mudWorld.distanceTo(aimPoint);
          if (dist <= cfg.radius) {
            const falloff = Math.max(0.32, 1 - dist / (cfg.radius * 1.12));
            if (cfg.kind === 'soap') {
              m.userData.soapBoost = 1;
              const next = Math.max(0, dirt - cfg.power * falloff);
              m.userData.dirt = next;
              const [sx, sy, sz] = (m.userData.origScale as [number, number, number]) || [0.4, 0.3, 0.2];
              const k = 0.25 + 0.75 * next;
              m.scale.set(sx * k, sy * k, sz * k);
              (m.material as THREE.MeshStandardMaterial).opacity = Math.max(0, next * 0.96);
              m.visible = next > 0.04;
            } else {
              const hasSoap = Number(m.userData.soapBoost ?? 0) > 0;
              const isStubborn = Boolean(m.userData.stubborn);
              let mult = 0;
              if (isStubborn) {
                mult = hasSoap ? 2.3 : 0.0; // stubborn mud only cleans when soap is combined with water!
              } else {
                mult = hasSoap ? 2.0 : 0.4;
              }
              const next = Math.max(0, dirt - cfg.power * falloff * mult);
              m.userData.dirt = next;
              const [sx, sy, sz] = (m.userData.origScale as [number, number, number]) || [0.4, 0.3, 0.2];
              const k = 0.22 + 0.78 * next;
              m.scale.set(sx * k, sy * k, sz * k);
              (m.material as THREE.MeshStandardMaterial).opacity = Math.max(0, next * 0.96);
              m.visible = next > 0.04;
              hitKindLabel = String(m.userData.kindLabel || 'mảng bẩn');
              if (isStubborn && !hasSoap) {
                hitKindLabel = `${hitKindLabel} (Cần bôi xà phòng kết hợp nước!)`;
              }
            }
            touched++;
          }
        }

        if (cfg.kind === 'soap') {
          // Stick local white soap puffs onto the pig body at exact hit point
          for (let i = 0; i < 3; i++) {
            localScratch.copy(aimPoint);
            rig.group.worldToLocal(localScratch);
            localScratch.x += (Math.random() - 0.5) * 0.36;
            localScratch.y += (Math.random() - 0.5) * 0.28;
            localScratch.z += (Math.random() - 0.5) * 0.24;
            const puff = new THREE.Mesh(
              new THREE.SphereGeometry(0.11 + Math.random() * 0.09, 10, 8),
              bubbleMat,
            );
            puff.position.copy(localScratch);
            rig.foamGroup.add(puff);
            clingingPuffs.push(puff);
            if (clingingPuffs.length > 44) {
              const old = clingingPuffs.shift();
              if (old) rig.foamGroup.remove(old);
            }
          }
          playSquish(mutedRef.current);
          updateCleanPct(
            touched > 0
              ? `Đang thoa xà phòng làm mềm ${hitKindLabel} tại điểm ngắm`
              : 'Đã tạo bọt xà phòng tại vùng này — dùng vòi nước để xịt trôi!',
          );
        } else {
          // Burst clinging soap puffs near water stream into floating foam bubbles
          for (let i = clingingPuffs.length - 1; i >= 0; i--) {
            const puff = clingingPuffs[i];
            puff.getWorldPosition(mudWorld);
            if (mudWorld.distanceTo(aimPoint) <= cfg.radius * 1.15) {
              rig.foamGroup.remove(puff);
              clingingPuffs.splice(i, 1);
              const fb = new THREE.Mesh(new THREE.SphereGeometry(0.1 + Math.random() * 0.08, 8, 8), bubbleMat);
              fb.position.copy(aimPoint);
              scene.add(fb);
              bubbles.push({
                mesh: fb,
                vy: 1.0 + Math.random() * 0.8,
                vx: (Math.random() - 0.5) * 1.2,
                vz: (Math.random() - 0.5) * 1.2,
              });
            }
          }
          // Water droplets flying off the impact zone
          for (let i = 0; i < 4; i++) {
            const d = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), dropMat);
            d.position.copy(aimPoint);
            scene.add(d);
            sprayDrops.push({
              mesh: d,
              life: 0.28 + Math.random() * 0.14,
              vx: (Math.random() - 0.5) * 2.2,
              vy: 0.7 + Math.random() * 1.4,
              vz: (Math.random() - 0.5) * 2.0,
            });
          }
          playSound('click', mutedRef.current);
          updateCleanPct(
            touched > 0
              ? `Đang xịt rửa ${hitKindLabel} ngay tại tia vòi!`
              : 'Vùng này sạch rồi — di vòi tới vết bùn khác hoặc xoay mặt heo!',
          );
        }

        animImpulse = 1;
      };

      actionRef.current = () => {
        pulseSprayTimer = 0.24;
        applyLocalizedSpray();
      };
      sprayHoldRef.current = (holding: boolean) => {
        uiHold = holding;
        setTriggerHeld(holding);
        if (holding) applyLocalizedSpray();
      };
      rotateRef.current = (d) => {
        targetRotY += d;
      };

      const raycastPigAtClient = (clientX: number, clientY: number): boolean => {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;
        ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObjects(rig.hitMeshes, false);
        if (hits.length > 0) {
          aimPoint.copy(hits[0].point);
          if (hits[0].face) {
            aimNormal.copy(hits[0].face.normal).transformDirection(hits[0].object.matrixWorld);
          }
          return true;
        }
        return false;
      };

      const onPigPointerDown = (e: PointerEvent) => {
        isDragging = false;
        pointerHold = false;
        downX = e.clientX;
        lastX = e.clientX;
        if (raycastPigAtClient(e.clientX, e.clientY)) {
          lastPointerOnPig = true;
          pointerHold = true;
          setTriggerHeld(true);
          applyLocalizedSpray();
        } else {
          lastPointerOnPig = false;
          isDragging = true;
        }
      };

      const onPigPointerMove = (e: PointerEvent) => {
        if (isDragging) {
          const dx = e.clientX - lastX;
          lastX = e.clientX;
          if (Math.abs(dx) > 1) targetRotY += dx * 0.015;
          return;
        }
        const hit = raycastPigAtClient(e.clientX, e.clientY);
        if (hit) lastPointerOnPig = true;
      };

      const onPigPointerUp = () => {
        isDragging = false;
        pointerHold = false;
        setTriggerHeld(false);
      };

      renderer.domElement.addEventListener('pointerdown', onPigPointerDown);
      window.addEventListener('pointermove', onPigPointerMove);
      window.addEventListener('pointerup', onPigPointerUp);
      cleanupExtra = () => {
        renderer.domElement.removeEventListener('pointerdown', onPigPointerDown);
        window.removeEventListener('pointermove', onPigPointerMove);
        window.removeEventListener('pointerup', onPigPointerUp);
      };

      updateCleanPct();

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        currentRotY += (targetRotY - currentRotY) * Math.min(1, dt * 8);
        rig.group.rotation.y = currentRotY;
        rig.headGroup.rotation.z = Math.sin(clock.elapsedTime * 2.2) * 0.04 + animImpulse * 0.1;
        rig.tailGroup.rotation.x = Math.sin(clock.elapsedTime * 5) * 0.2;
        animImpulse = Math.max(0, animImpulse - dt * 3.5);

        const cfg = PIG_TOOLS.find((n) => n.id === nozzleRef.current) || PIG_TOOLS[0];
        const spraying = uiHold || pointerHold || pulseSprayTimer > 0;
        if (pulseSprayTimer > 0) pulseSprayTimer = Math.max(0, pulseSprayTimer - dt);

        if ((uiHold || pointerHold) && !lastPointerOnPig && uiHold) {
          // Gentle auto-aim sweep across front face if user holds HUD trigger without touching pig
          aimPoint.set(Math.sin(clock.elapsedTime * 2.2) * 0.85, 1.42 + Math.cos(clock.elapsedTime * 3.1) * 0.35, 0.96);
        }
        if (uiHold || pointerHold) {
          sprayCooldown -= dt;
          if (sprayCooldown <= 0) {
            sprayCooldown = 0.14;
            applyLocalizedSpray();
          }
        }

        // Update 3D Nozzle Gun aiming, trigger depression, and soap bar position
        nozzleRig.group.lookAt(aimPoint);
        nozzleRig.triggerMesh.position.z = spraying ? 0.09 : 0.02;
        nozzleRig.triggerMat.emissive.setHex(spraying ? 0xf59e0b : 0x000000);
        nozzleRig.triggerMat.emissiveIntensity = spraying ? 0.65 : 0;
        nozzleRig.tipMat.color.setHex(cfg.id === 'soap' ? 0xf472b6 : cfg.id === 'fan' ? 0x06b6d4 : 0x0284c7);

        soapBar.visible = cfg.kind === 'soap';
        if (soapBar.visible) {
          soapBar.position.copy(aimPoint).addScaledVector(aimNormal, 0.32);
          soapBar.rotation.y = clock.elapsedTime * 2.4;
          soapBar.rotation.z = spraying ? Math.sin(clock.elapsedTime * 18) * 0.25 : 0;
        }

        // Position Aim Ring on pig surface
        aimRing.position.copy(aimPoint).addScaledVector(aimNormal, 0.06);
        aimRing.lookAt(aimPoint.clone().add(aimNormal));
        const ringScale = cfg.radius * 0.56 + (spraying ? Math.sin(clock.elapsedTime * 22) * 0.04 : 0);
        aimRing.scale.setScalar(ringScale);
        aimRingMat.color.setHex(cfg.kind === 'soap' ? 0xf472b6 : cfg.id === 'fan' ? 0x22d3ee : 0x38bdf8);

        // Update 3D spray stream cylinder from tipMesh to aimPoint
        if (spraying && cfg.kind === 'water') {
          nozzleRig.tipMesh.getWorldPosition(tipWorld);
          beamDir.subVectors(aimPoint, tipWorld);
          const len = Math.max(0.1, beamDir.length());
          jetBeam.visible = true;
          jetBeam.position.copy(tipWorld).addScaledVector(beamDir, 0.5);
          jetBeam.quaternion.setFromUnitVectors(upVec, beamDir.normalize());
          const radiusScale = cfg.id === 'fan' ? 1.85 : 0.9;
          jetBeam.scale.set(radiusScale, len, radiusScale);
          jetMat.opacity = 0.55 + Math.sin(clock.elapsedTime * 35) * 0.15;
        } else {
          jetBeam.visible = false;
        }

        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          b.mesh.position.x += b.vx * dt;
          b.mesh.position.y += b.vy * dt;
          b.mesh.position.z += b.vz * dt;
          b.mesh.scale.multiplyScalar(0.96);
          if (b.mesh.position.y > 4.2 || b.mesh.scale.x < 0.08) {
            scene.remove(b.mesh);
            bubbles.splice(i, 1);
          }
        }
        for (let i = sprayDrops.length - 1; i >= 0; i--) {
          const d = sprayDrops[i];
          d.life -= dt;
          d.mesh.position.x += d.vx * dt;
          d.mesh.position.y += d.vy * dt;
          d.mesh.position.z += d.vz * dt;
          d.vy -= 5.5 * dt;
          if (d.life <= 0) {
            scene.remove(d.mesh);
            sprayDrops.splice(i, 1);
          }
        }

        camera.lookAt(0, 1.35, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    } else if (gameId === 'vn-03-cuon-giay-vo-tan') {
      const rig = buildToiletRoll3D();
      scene.add(rig.group);
      let pulled = 0;
      let spinVel = 0;

      actionRef.current = () => {
        markStarted();
        if (pulled >= 100) return;
        const gain = 2.4 + Math.random() * 1.4;
        pulled = Math.min(100, pulled + gain);
        spinVel = 12;
        const frac = 1 - pulled / 100;
        const r = 0.43 + frac * 0.69;
        rig.paperMesh.scale.set(1, r / 1.12, r / 1.12);
        rig.paperMesh.visible = pulled < 99.5;
        rig.sheetMesh.position.y = 1.3 - (animImpulse * 0.35);
        animImpulse = 1;
        setPrimaryValue(Math.round(pulled));
        onScoreRef.current(Math.round(pulled), 'higher');
        setSecondaryText(pulled >= 100 ? 'Tới lõi giấy bìa rồi! Hoàn thành 100m!' : `Còn ${(100 - pulled).toFixed(1)}m nữa tới lõi`);
        playBoxTear(mutedRef.current);
      };
      setSecondaryText('Kéo liên tục để xả hết cuộn 100m');

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        rig.paperMesh.rotation.x += spinVel * dt;
        spinVel *= Math.pow(0.18, dt);
        animImpulse = Math.max(0, animImpulse - dt * 5);
        rig.sheetMesh.position.y = 1.3 - animImpulse * 0.35;
        camera.lookAt(0, 1.85, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    } else if (gameId === 'vn-05-fidget-spinner-neon') {
      const rig = buildSpinnerNeon3D();
      scene.add(rig.group);
      let omega = 1.8;
      let peakRpm = 0;

      actionRef.current = () => {
        markStarted();
        omega = Math.min(125, omega + 14);
        playSound('tick', mutedRef.current);
      };
      setSecondaryText('Nhấn Quay liên tục để chạm 1.000 RPM!');

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        rig.rotor.rotation.y += omega * dt;
        omega *= Math.pow(0.84, dt);
        const rpm = Math.round((omega * 60) / (Math.PI * 2));
        if (rpm > peakRpm) {
          peakRpm = rpm;
          onScoreRef.current(peakRpm, 'higher');
        }
        setPrimaryValue(rpm);
        setSecondaryText(rpm >= 1000 ? 'Đỉnh cao! Vượt 1.000 vòng/phút!' : `Kỷ lục lượt này: ${peakRpm} RPM`);
        const hue = (clock.elapsedTime * (0.2 + omega * 0.015)) % 1;
        rig.neonMats.forEach((m, i) => {
          m.emissive.setHSL((hue + i * 0.33) % 1, 0.95, 0.55);
          m.color.setHSL((hue + i * 0.33) % 1, 0.9, 0.65);
          m.emissiveIntensity = 0.55 + Math.min(1.8, omega * 0.02);
        });
        camera.lookAt(0, 1.65, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    } else if (gameId === 'vn-06-vuot-ve-hoang-thuong') {
      const rig = buildCat3D();
      scene.add(rig.group);
      let anger = 0;
      let lastPet = 0;
      let purrShake = 0;

      actionRef.current = (kind) => {
        markStarted();
        const now = performance.now();
        const fast = (kind !== 'gentle' && now - lastPet < 140) || kind === 'hard';
        lastPet = now;
        const hx = catHandRef.current.x;
        const hy = catHandRef.current.y;
        if (fast) {
          anger = Math.min(100, anger + 28);
          setCatMood('angry');
          scoreAcc = Math.max(0, scoreAcc - 2);
          setSecondaryText('Quá mạnh rồi! Hoàng thượng nổi quạu rụng cả lông!');
          playSound('error', mutedRef.current);
          spawnCatFx(hx, hy, 'angry');
          setCatHand((prev) => ({...prev, active: true, hard: true}));
        } else {
          anger = Math.max(0, anger - 16);
          const nextMood = anger > 50 ? 'angry' : anger > 15 ? 'happy' : 'purr';
          setCatMood(nextMood);
          scoreAcc += 2;
          setSecondaryText(anger <= 15 ? 'Grừ grừ... Hoàng thượng mê tít, rụng lông tơ!' : 'Nhẹ nhàng thôi nha!');
          playSquish(mutedRef.current);
          spawnCatFx(hx, hy, nextMood === 'angry' ? 'angry' : 'love');
          purrShake = 1;
          setCatHand((prev) => ({...prev, active: true, hard: false}));
        }
        setPrimaryValue(scoreAcc);
        onScoreRef.current(scoreAcc, 'higher');
        animImpulse = 1;
      };
      setSecondaryText('Di tay hoặc chạm nhẹ lên người mèo để vuốt ve!');

      const updateCatHandPos = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return null;
        const x = Math.max(6, Math.min(94, ((clientX - rect.left) / rect.width) * 100));
        const y = Math.max(8, Math.min(92, ((clientY - rect.top) / rect.height) * 100));
        return {x, y};
      };

      const onCatMove = (e: PointerEvent) => {
        const p = updateCatHandPos(e.clientX, e.clientY);
        if (!p) return;
        setCatHand((prev) => ({...prev, x: p.x, y: p.y, active: true}));
        const now = performance.now();
        const prevPet = lastMovePetRef.current;
        const dist = Math.hypot(p.x - prevPet.x, p.y - prevPet.y);
        // Only trigger petting when moving gently over the center cat area
        const onCatArea = p.x >= 26 && p.x <= 74 && p.y >= 16 && p.y <= 88;
        if (onCatArea && dist > 9 && now - prevPet.t > 210) {
          const speed = dist / Math.max(1, now - prevPet.t);
          lastMovePetRef.current = {t: now, x: p.x, y: p.y};
          actionRef.current(speed > 0.32 ? 'hard' : 'gentle');
        }
      };

      const onCatDown = (e: PointerEvent) => {
        const p = updateCatHandPos(e.clientX, e.clientY);
        if (p) {
          setCatHand({x: p.x, y: p.y, active: true, hard: false});
          lastMovePetRef.current = {t: performance.now(), x: p.x, y: p.y};
          actionRef.current('gentle');
        }
      };

      const onCatLeave = () => {
        setCatHand((prev) => ({...prev, active: false, hard: false}));
      };

      renderer.domElement.addEventListener('pointermove', onCatMove);
      renderer.domElement.addEventListener('pointerdown', onCatDown);
      renderer.domElement.addEventListener('pointerleave', onCatLeave);
      cleanupExtra = () => {
        renderer.domElement.removeEventListener('pointermove', onCatMove);
        renderer.domElement.removeEventListener('pointerdown', onCatDown);
        renderer.domElement.removeEventListener('pointerleave', onCatLeave);
      };

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        anger = Math.max(0, anger - dt * 10);
        rig.tailGroup.rotation.z = Math.sin(clock.elapsedTime * (anger > 55 ? 9 : 2.5)) * (anger > 55 ? 0.55 : 0.22);
        rig.headGroup.rotation.x = Math.sin(clock.elapsedTime * 3) * 0.05 + animImpulse * (anger > 55 ? -0.18 : 0.14);
        // Subtle purring / angry vibration
        if (purrShake > 0) {
          purrShake = Math.max(0, purrShake - dt * 2.4);
          rig.group.position.x = Math.sin(clock.elapsedTime * 42) * purrShake * 0.028;
        } else {
          rig.group.position.x = 0;
        }
        rig.bodyMat.color.setHex(anger > 55 ? 0xe05d44 : 0xf4a261);
        animImpulse = Math.max(0, animImpulse - dt * 4);
        camera.lookAt(0, 1.45, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    } else if (gameId === 'vn-07-mat-cao-su-bien-hinh') {
      const rig = buildRubberFace3D(faceStyle);
      scene.add(rig.group);
      let stretchX = 1;
      let stretchY = 1;
      let nosePull = 0;

      actionRef.current = (kind) => {
        markStarted();
        scoreAcc += 1;
        setPrimaryValue(scoreAcc);
        onScoreRef.current(scoreAcc, 'higher');
        if (kind === 'nose') {
          nosePull = 0.85;
          setSecondaryText('Búng mũi boing boing!');
        } else if (kind === 'pinch') {
          stretchX = 1.42;
          stretchY = 0.78;
          setSecondaryText('Véo má siêu dẻo!');
        } else {
          stretchX = 0.76;
          stretchY = 1.38;
          setSecondaryText('Kéo dài mặt hài hước!');
        }
        playSquish(mutedRef.current);
      };
      setSecondaryText('Chọn kiểu mặt rồi kéo/véo/búng mũi');

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        stretchX += (1 - stretchX) * Math.min(1, dt * 8);
        stretchY += (1 - stretchY) * Math.min(1, dt * 8);
        nosePull *= Math.pow(0.08, dt);
        rig.head.scale.set(stretchX, stretchY, 1);
        rig.cheekL.position.x = -0.62 * stretchX;
        rig.cheekR.position.x = 0.62 * stretchX;
        rig.nose.position.z = 1.05 + nosePull;
        rig.nose.scale.setScalar(1 + nosePull * 0.45);
        rig.browL.rotation.z = (stretchY - 1) * 0.7;
        rig.browR.rotation.z = -(stretchY - 1) * 0.7;
        camera.lookAt(0, 1.55, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    } else if (gameId === 'vn-09-goc-nho-xa-stress') {
      // 3 modes: mo (wooden fish), keycap, bubble
      const toyGroup = new THREE.Group();
      scene.add(toyGroup);
      let pressMesh: THREE.Object3D;
      if (cornerMode === 'mo') {
        const woodMat = new THREE.MeshStandardMaterial({color: 0x8b4513, roughness: 0.42, metalness: 0.08});
        const mo = new THREE.Mesh(new THREE.SphereGeometry(1.1, 28, 22), woodMat);
        mo.scale.set(1.2, 0.85, 1.05);
        mo.position.y = 1.1;
        mo.castShadow = true;
        toyGroup.add(mo);
        const slot = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.14, 0.4),
          new THREE.MeshStandardMaterial({color: 0x2a1405, roughness: 0.9}),
        );
        slot.position.set(0, 1.02, 0.92);
        toyGroup.add(slot);
        pressMesh = mo;
      } else if (cornerMode === 'keycap') {
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.6, 2.2),
          new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.4, metalness: 0.5}),
        );
        base.position.y = 0.3;
        toyGroup.add(base);
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(1.6, 0.9, 1.6),
          new THREE.MeshStandardMaterial({color: 0xe04626, roughness: 0.28}),
        );
        cap.position.y = 1.05;
        cap.castShadow = true;
        toyGroup.add(cap);
        pressMesh = cap;
      } else {
        const sheet = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 0.14, 2.2),
          new THREE.MeshStandardMaterial({color: 0xcbd5e1, roughness: 0.3, transparent: true, opacity: 0.65}),
        );
        sheet.position.y = 0.7;
        toyGroup.add(sheet);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 24, 18),
          new THREE.MeshStandardMaterial({color: 0x38bdf8, roughness: 0.12, transparent: true, opacity: 0.72}),
        );
        dome.scale.set(1, 0.68, 1);
        dome.position.y = 0.98;
        toyGroup.add(dome);
        pressMesh = dome;
      }

      actionRef.current = () => {
        markStarted();
        scoreAcc += 1;
        setPrimaryValue(scoreAcc);
        onScoreRef.current(scoreAcc, 'higher');
        animImpulse = 1;
        if (cornerMode === 'mo') {
          playWoodblock(mutedRef.current);
          setSecondaryText(`Công đức +${scoreAcc}`);
        } else if (cornerMode === 'keycap') {
          playSound('click', mutedRef.current);
          setSecondaryText(`Lạch cạch siêu đã! (${scoreAcc})`);
        } else {
          playSquish(mutedRef.current);
          setSecondaryText(`Bụp! Đã bóp ${scoreAcc} bong bóng`);
        }
      };

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        animImpulse = Math.max(0, animImpulse - dt * 6);
        if (cornerMode === 'keycap') {
          pressMesh.position.y = 1.05 - animImpulse * 0.38;
        } else {
          pressMesh.scale.set(
            (cornerMode === 'mo' ? 1.2 : 1) + animImpulse * 0.12,
            (cornerMode === 'mo' ? 0.85 : 0.68) - animImpulse * 0.14,
            (cornerMode === 'mo' ? 1.05 : 1) + animImpulse * 0.1,
          );
        }
        camera.lookAt(0, 1.0, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    } else if (gameId === 'vn-11-pha-man-hinh-ao') {
      const rig = buildPhone3D(renderer);
      scene.add(rig.group);

      const drawBaseScreen = () => {
        const ctx = rig.screenCtx;
        const grad = ctx.createLinearGradient(0, 0, 256, 512);
        grad.addColorStop(0, '#38bdf8');
        grad.addColorStop(1, '#1e3a8a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 512);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 48px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('09:41', 128, 120);
        ctx.font = '18px sans-serif';
        ctx.fillText('Thứ Hai — Hết Deadline', 128, 152);
        rig.screenTex.needsUpdate = true;
      };
      drawBaseScreen();

      actionRef.current = () => {
        markStarted();
        scoreAcc += 1;
        setPrimaryValue(scoreAcc);
        onScoreRef.current(scoreAcc, 'higher');
        const cfg = SMASH_TOOLS.find((t) => t.id === toolRef.current) || SMASH_TOOLS[0];
        const ctx = rig.screenCtx;
        const cx = 40 + Math.random() * 176;
        const cy = 60 + Math.random() * 390;
        const branches = Math.round(5 + cfg.size * 3);
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        for (let i = 0; i < branches; i++) {
          const ang = (i / branches) * Math.PI * 2 + Math.random() * 0.4;
          const len = (24 + Math.random() * 48) * cfg.size;
          ctx.lineWidth = 1.4 + Math.random() * 1.4;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang) * len * 0.5, cy + Math.sin(ang) * len * 0.5);
          ctx.lineTo(cx + Math.cos(ang + 0.15) * len, cy + Math.sin(ang + 0.15) * len);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(15,23,42,0.72)';
        ctx.beginPath();
        ctx.arc(cx, cy, 4 * cfg.size, 0, Math.PI * 2);
        ctx.fill();
        rig.screenTex.needsUpdate = true;
        animImpulse = 1;
        setSecondaryText(`Đập bằng ${cfg.label}! (${scoreAcc} vết nứt)`);
        playBoxTear(mutedRef.current);
      };
      setSecondaryText('Chọn công cụ rồi chạm lên màn hình điện thoại 3D');

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        animImpulse = Math.max(0, animImpulse - dt * 5);
        rig.group.position.x = Math.sin(clock.elapsedTime * 55) * animImpulse * 0.14;
        rig.group.rotation.z = Math.cos(clock.elapsedTime * 48) * animImpulse * 0.05;
        camera.lookAt(0, 1.75, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    } else if (gameId === 'vn-17-dung-bam-nut-do') {
      const rig = buildRedButton3D();
      scene.add(rig.group);
      let tx = 0;
      let tz = 0;
      let btnScale = 1;

      actionRef.current = () => {
        markStarted();
        scoreAcc += 1;
        setPrimaryValue(scoreAcc);
        onScoreRef.current(scoreAcc, 'higher');
        tx = (Math.random() - 0.5) * 3.2;
        tz = (Math.random() - 0.5) * 1.4;
        btnScale = Math.max(0.58, 1 - (scoreAcc % 8) * 0.05);
        animImpulse = 1;
        setSecondaryText(TAUNT_LINES[scoreAcc % TAUNT_LINES.length]);
        playSound('bonk', mutedRef.current);
      };
      setSecondaryText('Đừng có bấm nút đỏ này nha...');

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        rig.group.position.x += (tx - rig.group.position.x) * Math.min(1, dt * 8);
        rig.group.position.z += (tz - rig.group.position.z) * Math.min(1, dt * 8);
        rig.group.scale.setScalar(rig.group.scale.x + (btnScale - rig.group.scale.x) * Math.min(1, dt * 7));
        animImpulse = Math.max(0, animImpulse - dt * 6);
        rig.plunger.position.y = 0.9 - animImpulse * 0.25;
        camera.lookAt(0, 0.7, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    } else if (gameId === 'vn-23-xoa-bung-ong-dia') {
      const rig = buildOngDia3D();
      scene.add(rig.group);
      const coinMat = new THREE.MeshStandardMaterial({color: 0xfbbf24, roughness: 0.2, metalness: 0.9});
      const coins: Array<{mesh: THREE.Mesh; vy: number; vx: number}> = [];

      actionRef.current = () => {
        markStarted();
        scoreAcc += 1;
        setPrimaryValue(scoreAcc);
        onScoreRef.current(scoreAcc, 'higher');
        animImpulse = 1;
        setSecondaryText(BLESSINGS[scoreAcc % BLESSINGS.length]);
        const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16), coinMat);
        coin.rotation.x = Math.PI / 2;
        coin.position.set((Math.random() - 0.5) * 0.7, 1.35, 1.25);
        scene.add(coin);
        coins.push({mesh: coin, vy: 2.2 + Math.random() * 1.1, vx: (Math.random() - 0.5) * 1.8});
        playSound('coin', mutedRef.current);
      };
      setSecondaryText('Vuốt hoặc chạm bụng ông Địa để cầu tài lộc!');

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        animImpulse = Math.max(0, animImpulse - dt * 4);
        rig.belly.scale.set(1.02 + animImpulse * 0.12, 0.92 + animImpulse * 0.06, 0.95 + animImpulse * 0.12);
        rig.head.rotation.z = Math.sin(clock.elapsedTime * 2.5) * 0.08 + animImpulse * 0.1;
        for (let i = coins.length - 1; i >= 0; i--) {
          coins[i].mesh.position.y += coins[i].vy * dt;
          coins[i].mesh.position.x += coins[i].vx * dt;
          coins[i].mesh.rotation.y += dt * 7;
          coins[i].vy -= 4.2 * dt;
          if (coins[i].mesh.position.y < -0.5) {
            scene.remove(coins[i].mesh);
            coins.splice(i, 1);
          }
        }
        camera.lookAt(0, 1.45, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    } else if (gameId === 'vn-31-tieng-chuong-binh-yen') {
      const rig = buildGoldenBell3D();
      scene.add(rig.group);
      let swing = 0;

      actionRef.current = () => {
        markStarted();
        scoreAcc += 1;
        setPrimaryValue(scoreAcc);
        onScoreRef.current(scoreAcc, 'higher');
        swing = 0.55;
        animImpulse = 1;
        setSecondaryText('Boong... tâm hồn thư thái');
        playSingingBowl(mutedRef.current);
      };
      setSecondaryText('Chạm chuông vàng 3D để nghe tiếng ngân');

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        swing *= Math.pow(0.45, dt);
        animImpulse = Math.max(0, animImpulse - dt * 3);
        rig.bellGroup.rotation.z = Math.sin(clock.elapsedTime * 9) * swing * 0.45;
        rig.striker.position.x = 1.25 - animImpulse * 0.48;
        camera.lookAt(0, 1.65, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    } else if (gameId === 'vn-32-cong-tac-anh-sang') {
      const rig = buildLightSwitch3D();
      scene.add(rig.group);
      let on = true;

      actionRef.current = () => {
        markStarted();
        on = !on;
        setLightOn(on);
        scoreAcc += 1;
        setPrimaryValue(scoreAcc);
        onScoreRef.current(scoreAcc, 'higher');
        rig.rocker.rotation.x = on ? -0.22 : 0.22;
        rig.ledMat.color.setHex(on ? 0x22c55e : 0x475569);
        rig.ledMat.emissive.setHex(on ? 0x22c55e : 0x000000);
        scene.background = new THREE.Color(on ? 0xfef9e7 : 0x0f172a);
        scene.fog = new THREE.Fog(on ? 0xfef9e7 : 0x0f172a, 12, 28);
        setSecondaryText(on ? 'Đèn đang BẬT' : 'Đèn đang TẮT');
        playSound('tick', mutedRef.current);
      };
      setSecondaryText('Đèn đang BẬT — nhấn để bật/tắt');

      const tick = () => {
        if (disposed) return;
        camera.lookAt(0, 1.6, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    } else if (gameId === 'vn-33-ga-cao-su-vui-nhon') {
      const rig = buildRubberChicken3D();
      scene.add(rig.group);

      actionRef.current = () => {
        markStarted();
        scoreAcc += 1;
        setPrimaryValue(scoreAcc);
        onScoreRef.current(scoreAcc, 'higher');
        animImpulse = 1;
        setSecondaryText('Éc éc éc!!!');
        playReveal(mutedRef.current, 'rare');
      };
      setSecondaryText('Bóp chú gà cao su vàng 3D để nghe tiếng éc!');

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        animImpulse = Math.max(0, animImpulse - dt * 3.8);
        rig.body.scale.set(1 + animImpulse * 0.2, 1 - animImpulse * 0.14, 1 + animImpulse * 0.16);
        rig.beakTop.rotation.x = Math.PI / 2 - 0.15 - animImpulse * 0.45;
        rig.beakBot.rotation.x = Math.PI / 2 + 0.18 + animImpulse * 0.45;
        camera.lookAt(0, 1.75, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    } else {
      // vn-39-xuc-xac-van-may
      const rig = buildDicePair3D(renderer);
      scene.add(rig.group);
      let rollTimer = 0;

      actionRef.current = () => {
        markStarted();
        rollTimer = 0.68;
        const a = 1 + Math.floor(Math.random() * 6);
        const b = 1 + Math.floor(Math.random() * 6);
        const sum = a + b;
        setPrimaryValue(sum);
        onScoreRef.current(sum, 'higher');
        setSecondaryText(`Xúc xắc: ${a} + ${b} = ${sum}`);
        playSound('tick', mutedRef.current);
      };
      setSecondaryText('Nhấn Lắc Xúc Xắc để thử vận may');

      const tick = () => {
        if (disposed) return;
        const dt = Math.min(clock.getDelta(), 0.05);
        if (rollTimer > 0) {
          rollTimer = Math.max(0, rollTimer - dt);
          rig.dieA.rotation.x += dt * 16;
          rig.dieA.rotation.z += dt * 12;
          rig.dieB.rotation.x -= dt * 14;
          rig.dieB.rotation.y += dt * 15;
          rig.dieA.position.y = 0.62 + Math.sin((rollTimer / 0.68) * Math.PI) * 1.45;
          rig.dieB.position.y = 0.62 + Math.sin((rollTimer / 0.68) * Math.PI) * 1.65;
        }
        camera.lookAt(0, 0.5, 0);
        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };
      frameId = studio.scheduleNext(tick);
    }

    const usesCustomPointer =
      gameId === 'vn-02-xit-rua-heo-bun' ||
      gameId === 'vn-24-spa-heo-sach-bong' ||
      gameId === 'vn-06-vuot-ve-hoang-thuong';

    const onPointerDown = (e: PointerEvent) => {
      if (usesCustomPointer) return;
      isDragging = true;
      downX = e.clientX;
      lastX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (usesCustomPointer || !isDragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      if (Math.abs(dx) > 1) {
        targetRotY += dx * 0.015;
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (usesCustomPointer || !isDragging) return;
      isDragging = false;
      if (Math.abs(e.clientX - downX) < 6) {
        actionRef.current();
      }
    };

    const el = renderer.domElement;
    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) studio.resize(rect.width, rect.height);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      studio.cancelFrame(frameId);
      ro.disconnect();
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      cleanupExtra();
      studio.dispose();
    };
  }, [gameId, faceStyle, cornerMode, resetTick]);

  const primaryLabel =
    gameId === 'vn-02-xit-rua-heo-bun' || gameId === 'vn-24-spa-heo-sach-bong'
      ? `Sạch: ${primaryValue}%`
      : gameId === 'vn-03-cuon-giay-vo-tan'
        ? `${primaryValue} / 100m`
        : gameId === 'vn-05-fidget-spinner-neon'
          ? `${primaryValue} RPM`
          : gameId === 'vn-39-xuc-xac-van-may'
            ? `Tổng: ${primaryValue}`
            : `Điểm: ${primaryValue}`;

  const isPigGame = gameId === 'vn-02-xit-rua-heo-bun' || gameId === 'vn-24-spa-heo-sach-bong';
  const isCatGame = gameId === 'vn-06-vuot-ve-hoang-thuong';

  const petZone = (x: number, y: number, kind: 'gentle' | 'hard') => {
    setCatHand({x, y, active: true, hard: kind === 'hard'});
    actionRef.current(kind);
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-3">
      {/* Top status & mode controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-surface border border-hairline">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono font-bold text-sm text-ink tabular-nums" data-testid="vn3d-primary">
            {primaryLabel}
          </span>
          {isCatGame && (
            <span
              data-mood={catMood}
              className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                catMood === 'angry'
                  ? 'bg-rose-100 text-rose-700'
                  : catMood === 'purr'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-800'
              }`}
            >
              {catMood === 'angry' ? 'Đang giận 😾' : catMood === 'purr' ? 'Đang gừ gừ 😻' : 'Thư giãn 😊'}
            </span>
          )}
          {gameId === 'vn-32-cong-tac-anh-sang' && (
            <span className="text-xs font-semibold text-ink-muted">{lightOn ? 'Đèn BẬT' : 'Đèn TẮT'}</span>
          )}
          {secondaryText && (
            <span className="text-xs text-ink-muted truncate max-w-xs sm:max-w-md">{secondaryText}</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setResetTick((v) => v + 1)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-hairline bg-surface-muted hover:bg-hairline text-xs font-medium text-ink cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Làm lại</span>
        </button>
      </div>

      {/* 3D WebGL viewport (empty mountRef isolated from sibling React overlay) */}
      <div className="relative w-full h-[380px] sm:h-[440px] rounded-2xl border border-hairline overflow-hidden select-none bg-[#efeae0]">
        <div
          ref={mountRef}
          data-testid="vn3d-canvas-host"
          className={`w-full h-full ${isCatGame ? 'cursor-none' : 'cursor-crosshair'}`}
        />

        {/* Interactive hand emoji + fur shedding + love/angry emoji particles for Cat Petting */}
        {isCatGame && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" data-testid="cat-fx-overlay">
            {catParticles.map((p) =>
              p.kind === 'emoji' ? (
                <span
                  key={p.id}
                  style={{
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    transform: `translate(-50%, -50%) rotate(${p.rot}deg)`,
                  }}
                  className="absolute text-2xl sm:text-3xl drop-shadow-sm select-none"
                >
                  {p.text}
                </span>
              ) : (
                <svg
                  key={p.id}
                  viewBox="0 0 24 12"
                  style={{
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    transform: `translate(-50%, -50%) rotate(${p.rot}deg)`,
                  }}
                  className="absolute w-5 h-3 opacity-85"
                  aria-hidden="true"
                >
                  <path
                    d="M2 9 Q12 1 22 7"
                    fill="none"
                    stroke={p.color ?? '#F4A261'}
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </svg>
              ),
            )}
            <div
              data-testid="cat-hand-emoji"
              style={{
                left: `${catHand.x}%`,
                top: `${catHand.y}%`,
                transform: `translate(-50%, -50%) scale(${catHand.active ? 1.15 : 0.95}) rotate(${catHand.hard ? -20 : catHand.active ? 8 : 0}deg)`,
              }}
              className="absolute transition-transform duration-100 text-3xl sm:text-4xl drop-shadow-md select-none"
            >
              {catHand.hard ? '👆' : catHand.active ? '🤚' : '👋'}
            </div>
          </div>
        )}
      </div>

      {/* Context-sensitive toolbars */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {isPigGame && (
          <>
            <button
              type="button"
              onClick={() => rotateRef.current(-Math.PI / 2)}
              className="px-3 py-2 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink cursor-pointer"
            >
              ↺ Xoay trái
            </button>
            <button
              type="button"
              onPointerDown={() => sprayHoldRef.current(true)}
              onPointerUp={() => sprayHoldRef.current(false)}
              onPointerLeave={() => sprayHoldRef.current(false)}
              onClick={() => actionRef.current()}
              className={`px-5 py-2 rounded-lg text-white text-sm font-semibold cursor-pointer transition ${
                triggerHeld
                  ? 'bg-amber-600 scale-95'
                  : nozzle === 'soap'
                    ? 'bg-pink-600 hover:bg-pink-700'
                    : 'bg-accent hover:bg-accent-hover'
              }`}
            >
              {triggerHeld
                ? nozzle === 'soap'
                  ? 'Đang chà xà phòng...'
                  : 'Đang bóp cò xịt...'
                : nozzle === 'soap'
                  ? 'Giữ nút chà xà phòng'
                  : 'Giữ nút vòi xịt'}
            </button>
            <button
              type="button"
              onClick={() => rotateRef.current(Math.PI / 2)}
              className="px-3 py-2 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink cursor-pointer"
            >
              Xoay phải ↻
            </button>
            <div className="flex flex-wrap items-center gap-1.5 ml-1">
              {PIG_TOOLS.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setNozzle(n.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    nozzle === n.id
                      ? n.id === 'soap'
                        ? 'bg-pink-600 text-white'
                        : 'bg-ink text-white'
                      : 'bg-surface border border-hairline text-ink-muted hover:text-ink'
                  }`}
                >
                  {n.label}
                </button>
              ))}
            </div>
          </>
        )}

        {gameId === 'vn-07-mat-cao-su-bien-hinh' && (
          <>
            {(['chibi', 'uncle', 'robot'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFaceStyle(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  faceStyle === st ? 'bg-ink text-white' : 'bg-surface border border-hairline text-ink-muted'
                }`}
              >
                {st === 'chibi' ? 'Mặt Chibi' : st === 'uncle' ? 'Mặt Chú Tư' : 'Mặt Robot'}
              </button>
            ))}
            <button
              type="button"
              onClick={() => actionRef.current('pinch')}
              className="px-4 py-2 rounded-lg bg-accent text-white text-xs font-semibold cursor-pointer"
            >
              Véo má
            </button>
            <button
              type="button"
              onClick={() => actionRef.current('nose')}
              className="px-4 py-2 rounded-lg bg-ink text-white text-xs font-semibold cursor-pointer"
            >
              Búng mũi
            </button>
            <button
              type="button"
              onClick={() => actionRef.current('stretch')}
              className="px-4 py-2 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink cursor-pointer"
            >
              Kéo dài mặt
            </button>
          </>
        )}

        {gameId === 'vn-09-goc-nho-xa-stress' && (
          <>
            {(
              [
                ['mo', 'Gõ mõ'],
                ['keycap', 'Phím cơ'],
                ['bubble', 'Bóp bong bóng'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setCornerMode(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  cornerMode === k ? 'bg-ink text-white' : 'bg-surface border border-hairline text-ink-muted'
                }`}
              >
                {lbl}
              </button>
            ))}
            <button
              type="button"
              onClick={() => actionRef.current()}
              className="px-5 py-2 rounded-lg bg-accent text-white text-sm font-semibold cursor-pointer"
            >
              Tương tác
            </button>
          </>
        )}

        {gameId === 'vn-11-pha-man-hinh-ao' && (
          <>
            {SMASH_TOOLS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSmashTool(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  smashTool === t.id ? 'bg-ink text-white' : 'bg-surface border border-hairline text-ink-muted'
                }`}
              >
                {t.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => actionRef.current()}
              className="px-5 py-2 rounded-lg bg-accent text-white text-sm font-semibold cursor-pointer"
            >
              Đập màn hình!
            </button>
          </>
        )}

        {isCatGame && (
          <>
            <button
              type="button"
              onClick={() => petZone(50, 34, 'gentle')}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              🤚 Xoa đầu nhẹ
            </button>
            <button
              type="button"
              onClick={() => petZone(50, 52, 'gentle')}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              👋 Gãi cằm gừ gừ
            </button>
            <button
              type="button"
              onClick={() => petZone(50, 66, 'hard')}
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              👆 Chọc mạnh tay
            </button>
          </>
        )}

        {!isPigGame &&
          !isCatGame &&
          gameId !== 'vn-07-mat-cao-su-bien-hinh' &&
          gameId !== 'vn-09-goc-nho-xa-stress' &&
          gameId !== 'vn-11-pha-man-hinh-ao' && (
            <button
              type="button"
              onClick={() => actionRef.current()}
              className="px-6 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold cursor-pointer"
            >
              {gameId === 'vn-03-cuon-giay-vo-tan'
                ? 'Kéo giấy xuống!'
                : gameId === 'vn-05-fidget-spinner-neon'
                  ? 'Quay tăng tốc!'
                  : gameId === 'vn-17-dung-bam-nut-do'
                    ? 'Thử bấm nút!'
                    : gameId === 'vn-23-xoa-bung-ong-dia'
                      ? 'Xoa bụng xin lộc!'
                      : gameId === 'vn-31-tieng-chuong-binh-yen'
                        ? 'Gõ chuông vàng'
                        : gameId === 'vn-32-cong-tac-anh-sang'
                          ? 'Bật / Tắt công tắc'
                          : gameId === 'vn-33-ga-cao-su-vui-nhon'
                            ? 'Bóp gà cao su!'
                            : 'Lắc xúc xắc!'}
            </button>
          )}
      </div>
    </div>
  );
}
