import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Minus, Plus, Power} from 'lucide-react';
import {playSound} from '../lib/sound';
import {createStudioScene} from '../lib/threeSetup';
import type {MiniGameProps} from '../types';

type AcMode = 'cool' | 'fan' | 'dry' | 'heat';

const MODE_LABELS: Record<AcMode, string> = {
  cool: 'Làm lạnh',
  fan: 'Quạt gió',
  dry: 'Hút ẩm',
  heat: 'Sưởi ấm',
};

const _dummy = new THREE.Object3D();

function getMoodText(power: boolean, temp: number, mode: AcMode): string {
  if (!power) return 'Điều hòa đang tắt. Tiết kiệm điện tối đa.';
  if (mode === 'heat') return 'Chế độ ấm áp cho ngày trở gió.';
  if (mode === 'fan') return 'Chỉ thổi gió nhẹ nhàng, ví tiền an toàn.';
  if (mode === 'dry') return 'Đang hút ẩm, trời nồm hết sợ rồi.';
  if (temp <= 17) return 'Sắp thành Bắc Cực! Tiền điện đang kêu cứu.';
  if (temp <= 21) return 'Lạnh tê người, nhớ kéo chăn ngang cổ.';
  if (temp <= 25) return 'Nhiệt độ lý tưởng, dễ ngủ trưa nhất.';
  return 'Mát dịu vừa đủ, thân thiện với hóa đơn.';
}

export function AirConditioner3DGame({muted, onPlayStart, onScore}: MiniGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [power, setPower] = useState(true);
  const [temp, setTemp] = useState(22);
  const [mode, setMode] = useState<AcMode>('cool');
  const [swing, setSwing] = useState(true);
  const [bill, setBill] = useState(0);

  const stateRef = useRef({power, temp, mode, swing});
  stateRef.current = {power, temp, mode, swing};

  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const displayTexRef = useRef<THREE.CanvasTexture | null>(null);
  const startedRef = useRef(false);

  // Redraw LED display canvas texture on state change
  useEffect(() => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#181a1b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (power) {
      ctx.fillStyle =
        mode === 'heat' ? '#ff9f43' : mode === 'cool' ? '#5ed3f3' : mode === 'dry' ? '#7bed9f' : '#e2e8f0';
      ctx.font = '700 44px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${temp}°`, canvas.width / 2, canvas.height / 2 + 2);
    } else {
      ctx.fillStyle = '#383d40';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('OFF', canvas.width / 2, canvas.height / 2);
    }

    if (displayTexRef.current) {
      displayTexRef.current.needsUpdate = true;
    }
  }, [power, temp, mode]);

  // Simulated electricity bill meter
  useEffect(() => {
    if (!power) return;
    const rate =
      mode === 'fan' ? 20 : mode === 'dry' ? 45 : mode === 'heat' ? 85 : Math.max(30, (30 - temp) * 10);
    const timer = window.setInterval(() => {
      setBill((prev) => {
        const next = prev + rate;
        if (Math.floor(next / 1000) > Math.floor(prev / 1000)) {
          onScore(Math.floor(next / 1000), 'higher');
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [power, temp, mode, onScore]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0xe9eef2,
      fogNear: 12,
      fogFar: 28,
      cameraPos: [2.2, 0.8, 6.2],
      fov: 40,
      shadowSize: 6,
    });
    const {scene, camera, renderer, isSoftwareGl} = studio;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.target.set(0, 0.4, 0);
    controls.minDistance = 3.2;
    controls.maxDistance = 10;
    controls.update();

    // Back wall
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 12),
      new THREE.MeshStandardMaterial({color: 0xeceae2, roughness: 0.9, metalness: 0}),
    );
    wall.position.z = -1.2;
    wall.receiveShadow = true;
    scene.add(wall);

    // AC Unit root
    const acRoot = new THREE.Group();
    acRoot.position.set(0, 1.0, -0.62);
    scene.add(acRoot);

    const shellMat = new THREE.MeshStandardMaterial({color: 0xfaf8f4, roughness: 0.25, metalness: 0.05});
    const trimMat = new THREE.MeshStandardMaterial({color: 0xd3d7db, roughness: 0.35, metalness: 0.25});
    const darkVentsMat = new THREE.MeshStandardMaterial({color: 0x2a2f33, roughness: 0.7, metalness: 0.1});

    // Rounded main body via ExtrudeGeometry
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-2.1, -0.52);
    bodyShape.lineTo(2.1, -0.52);
    bodyShape.lineTo(2.1, 0.38);
    bodyShape.quadraticCurveTo(2.1, 0.54, 1.9, 0.54);
    bodyShape.lineTo(-1.9, 0.54);
    bodyShape.quadraticCurveTo(-2.1, 0.54, -2.1, 0.38);
    bodyShape.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.88,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    bodyGeo.translate(0, 0, -0.44);
    const bodyMesh = new THREE.Mesh(bodyGeo, shellMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    acRoot.add(bodyMesh);

    // Decorative front stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.26, 0.04, 0.04), trimMat);
    stripe.position.set(0, -0.18, 0.49);
    acRoot.add(stripe);

    // Top intake grille bars
    const intake = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.03, 0.36), darkVentsMat);
    intake.position.set(0, 0.59, -0.05);
    acRoot.add(intake);

    // Dark recessed outlet vent
    const vent = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.22, 0.14), darkVentsMat);
    vent.position.set(0, -0.42, 0.42);
    acRoot.add(vent);

    // Motorized Swing Louver Flap
    const louverPivot = new THREE.Group();
    louverPivot.position.set(0, -0.34, 0.47);
    acRoot.add(louverPivot);

    const louver = new THREE.Mesh(new THREE.BoxGeometry(3.68, 0.16, 0.03), shellMat);
    louver.position.set(0, -0.08, 0.02);
    louverPivot.add(louver);

    // LED Display Texture
    const displayCanvas = document.createElement('canvas');
    displayCanvas.width = 160;
    displayCanvas.height = 80;
    displayCanvasRef.current = displayCanvas;
    const displayTex = new THREE.CanvasTexture(displayCanvas);
    displayTex.colorSpace = THREE.SRGBColorSpace;
    displayTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    displayTexRef.current = displayTex;

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.34),
      new THREE.MeshBasicMaterial({map: displayTex}),
    );
    screen.position.set(1.22, 0.09, 0.505);
    acRoot.add(screen);

    // Initial LED draw
    const dctx = displayCanvas.getContext('2d')!;
    dctx.fillStyle = '#181a1b';
    dctx.fillRect(0, 0, displayCanvas.width, displayCanvas.height);
    dctx.fillStyle = '#5ed3f3';
    dctx.font = '700 44px "JetBrains Mono", monospace';
    dctx.textAlign = 'center';
    dctx.textBaseline = 'middle';
    dctx.fillText('22°', displayCanvas.width / 2, displayCanvas.height / 2 + 2);
    displayTex.needsUpdate = true;

    // Airflow Mist / Breeze particles
    const count = 48;
    const pGeo = new THREE.SphereGeometry(0.06, 8, 8);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0x99e1f7,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const particles = new THREE.InstancedMesh(pGeo, pMat, count);
    particles.frustumCulled = false;
    const pData = Array.from({length: count}, () => ({
      x: (Math.random() - 0.5) * 3.4,
      y: -0.5 - Math.random() * 2.8,
      z: 0.5 + Math.random() * 1.4,
      speed: 0.9 + Math.random() * 1.1,
      drift: (Math.random() - 0.5) * 0.25,
    }));
    acRoot.add(particles);

    let swingAngle = 0.5;
    let swingDir = 1;
    let lastTime = performance.now();
    let frameId = 0;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const st = stateRef.current;

      // Louver flap animation
      if (!st.power) {
        swingAngle = THREE.MathUtils.damp(swingAngle, 0.04, 4, dt);
      } else if (st.swing) {
        swingAngle += swingDir * dt * 0.7;
        if (swingAngle > 1.05) {
          swingAngle = 1.05;
          swingDir = -1;
        } else if (swingAngle < 0.25) {
          swingAngle = 0.25;
          swingDir = 1;
        }
      } else {
        swingAngle = THREE.MathUtils.damp(swingAngle, 0.65, 5, dt);
      }
      louverPivot.rotation.x = -swingAngle;

      // Room tint subtly responds to temperature
      const bgTarget = !st.power
        ? 0xebe8e0
        : st.mode === 'heat'
          ? 0xf3e8dc
          : st.mode === 'cool' && st.temp <= 19
            ? 0xd9e8f2
            : 0xe7eff4;
      (scene.background as THREE.Color).lerp(new THREE.Color(bgTarget), dt * 2);

      // Mist / airflow particles
      particles.visible = st.power;
      if (st.power) {
        pMat.color.setHex(
          st.mode === 'heat' ? 0xffb36b : st.mode === 'dry' ? 0x8ce0a8 : st.mode === 'fan' ? 0xffffff : 0x7fd4f5,
        );
        const speedMul = st.mode === 'cool' ? Math.max(0.8, (30 - st.temp) * 0.12) : 0.9;
        for (let i = 0; i < count; i++) {
          const p = pData[i];
          p.y -= dt * p.speed * speedMul * 1.45;
          p.z += dt * Math.sin(swingAngle) * p.speed * 0.8;
          p.x += dt * p.drift;
          if (p.y < -3.6) {
            p.x = (Math.random() - 0.5) * 3.4;
            p.y = -0.52;
            p.z = 0.45 + Math.random() * 0.18;
          }
          const fade = Math.max(0.25, 1 + p.y / 3.8);
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.scale.set(fade * 1.4, fade * 2.2, fade * 0.9);
          _dummy.updateMatrix();
          particles.setMatrixAt(i, _dummy.matrix);
        }
        particles.instanceMatrix.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };

    frameId = studio.scheduleNext(tick);

    const onResize = () => {
      studio.resize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      studio.cancelFrame(frameId);
      controls.dispose();
      displayTex.dispose();
      studio.dispose();
    };
  }, []);

  const bumpTemp = (delta: number) => {
    if (!startedRef.current) {
      startedRef.current = true;
      onPlayStart();
    }
    setTemp((prev) => Math.max(16, Math.min(30, prev + delta)));
    playSound('click', muted);
  };

  return (
    <div className="relative w-full h-[64vh] min-h-[420px] rounded-xl overflow-hidden border border-hairline bg-[#e9eef2] select-none">
      <div ref={mountRef} className="w-full h-full" />

      <div className="pointer-events-none absolute top-3 left-3 px-3 py-2 rounded-lg bg-[#faf8f3]/95 border border-hairline text-xs max-w-[230px]">
        <p className="font-semibold text-ink">
          {power ? `${MODE_LABELS[mode]} · ${temp}°C` : 'Đang tắt'}
        </p>
        <p className="text-ink-muted">{getMoodText(power, temp, mode)}</p>
      </div>

      <div className="pointer-events-none absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-[#faf8f3]/95 border border-hairline text-xs font-mono tabular-nums text-ink">
        Tiền điện ảo: {bill.toLocaleString('vi-VN')}đ
      </div>

      {/* Bottom AC remote control dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[95%] flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-xl bg-[#faf8f3]/95 border border-hairline">
        <button
          type="button"
          onClick={() => {
            if (!startedRef.current) {
              startedRef.current = true;
              onPlayStart();
            }
            setPower((p) => !p);
            playSound('pop', muted);
          }}
          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            power ? 'bg-accent text-white' : 'bg-ink text-white'
          }`}
        >
          <Power className="w-3.5 h-3.5" />
          {power ? 'Tắt' : 'Bật'}
        </button>

        <div className="flex items-center gap-1 px-1">
          <button
            type="button"
            disabled={!power}
            onClick={() => bumpTemp(-1)}
            aria-label="Giảm nhiệt độ"
            className="w-7 h-7 rounded-md border border-hairline bg-surface flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-sm font-semibold w-10 text-center tabular-nums text-ink">
            {temp}°C
          </span>
          <button
            type="button"
            disabled={!power}
            onClick={() => bumpTemp(1)}
            aria-label="Tăng nhiệt độ"
            className="w-7 h-7 rounded-md border border-hairline bg-surface flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {(Object.keys(MODE_LABELS) as AcMode[]).map((m) => (
          <button
            key={m}
            type="button"
            disabled={!power}
            onClick={() => {
              setMode(m);
              playSound('click', muted);
            }}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-40 whitespace-nowrap ${
              mode === m && power ? 'bg-ink text-white' : 'text-ink hover:bg-surface-muted'
            }`}
          >
            {MODE_LABELS[m]}
          </button>
        ))}

        <button
          type="button"
          disabled={!power}
          onClick={() => {
            setSwing((s) => !s);
            playSound('click', muted);
          }}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border border-hairline cursor-pointer disabled:opacity-40 whitespace-nowrap ${
            swing && power ? 'bg-sage text-white border-sage' : 'bg-surface text-ink'
          }`}
        >
          Đảo gió
        </button>
      </div>
    </div>
  );
}
