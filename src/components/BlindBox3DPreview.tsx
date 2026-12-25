import {useEffect, useRef} from 'react';
import * as THREE from 'three';
import {createContactShadow, createStudioScene} from '../lib/threeSetup';

interface BlindBox3DPreviewProps {
  boxColor: string;
  accentColor: string;
  shaking: boolean;
  onClick: () => void;
}

export function BlindBox3DPreview({
  boxColor,
  accentColor,
  shaking,
  onClick,
}: BlindBox3DPreviewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const shakeRef = useRef(shaking);
  const boxColorRef = useRef(boxColor);
  const accentColorRef = useRef(accentColor);
  const matUpdateRef = useRef<(() => void) | null>(null);

  shakeRef.current = shaking;
  boxColorRef.current = boxColor;
  accentColorRef.current = accentColor;

  useEffect(() => {
    matUpdateRef.current?.();
  }, [boxColor, accentColor]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioScene(container, {
      bgHex: 0xf2ede4,
      fogNear: 10,
      fogFar: 24,
      cameraPos: [0, 2.05, 4.4],
      fov: 38,
      shadowSize: 3.5,
    });
    const {scene, camera, renderer, scheduleNext, cancelFrame} = studio;
    camera.lookAt(0, 0.78, 0);

    scene.add(createContactShadow(1.6, 0.28));

    const boxGroup = new THREE.Group();
    boxGroup.position.y = 0.08;
    scene.add(boxGroup);

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: boxColorRef.current,
      roughness: 0.36,
      metalness: 0.06,
      clearcoat: 0.35,
    });
    const accentMat = new THREE.MeshPhysicalMaterial({
      color: accentColorRef.current,
      roughness: 0.28,
      metalness: 0.3,
      clearcoat: 0.55,
    });
    const creamMat = new THREE.MeshStandardMaterial({color: 0xfaf8f3, roughness: 0.5});

    // Procedural front emblem texture
    const makeEmblemTex = (fg: string) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#faf8f3';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#1a1917';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(128, 128, 108, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.font = 'bold 148px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 128, 136);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return tex;
    };

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.38, 1.52), bodyMat);
    body.position.y = 0.69;
    body.castShadow = true;
    body.receiveShadow = true;
    boxGroup.add(body);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.32, 1.6), accentMat);
    lid.position.y = 1.44;
    lid.castShadow = true;
    boxGroup.add(lid);

    // Tear strip band
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 1.62), creamMat);
    strip.position.y = 1.26;
    boxGroup.add(strip);

    // Top pull tab
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.56), creamMat);
    tab.position.y = 1.66;
    boxGroup.add(tab);

    // Question emblem on front & back
    let emblemTex = makeEmblemTex(accentColorRef.current);
    const emblemMat = new THREE.MeshStandardMaterial({
      map: emblemTex,
      roughness: 0.4,
      transparent: false,
    });
    const emblemGeo = new THREE.CircleGeometry(0.38, 32);
    const frontEmblem = new THREE.Mesh(emblemGeo, emblemMat);
    frontEmblem.position.set(0, 0.66, 0.77);
    boxGroup.add(frontEmblem);
    const backEmblem = new THREE.Mesh(emblemGeo, emblemMat);
    backEmblem.position.set(0, 0.66, -0.77);
    backEmblem.rotation.y = Math.PI;
    boxGroup.add(backEmblem);

    matUpdateRef.current = () => {
      bodyMat.color.set(boxColorRef.current);
      accentMat.color.set(accentColorRef.current);
      emblemTex.dispose();
      emblemTex = makeEmblemTex(accentColorRef.current);
      emblemMat.map = emblemTex;
      emblemMat.needsUpdate = true;
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const isShaking = shakeRef.current;
      boxGroup.rotation.y += dt * (isShaking ? 3.8 : 0.65);
      boxGroup.rotation.z = isShaking ? Math.sin(t * 36) * 0.16 : Math.sin(t * 1.4) * 0.02;
      boxGroup.position.y = isShaking ? 0.18 + Math.abs(Math.sin(t * 22)) * 0.28 : 0.08 + Math.sin(t * 2.2) * 0.05;
      lid.position.y = isShaking ? 1.56 : 1.44;
      renderer.render(scene, camera);
      frameId = scheduleNext(tick);
    };
    frameId = scheduleNext(tick);

    return () => {
      disposed = true;
      cancelFrame(frameId);
      emblemTex.dispose();
      studio.dispose();
    };
  }, []);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Mở hộp blind box 3D"
      className="w-full max-w-[260px] h-[200px] rounded-xl overflow-hidden cursor-pointer focus-visible:outline-none border border-hairline bg-[#f2ede4]"
    >
      <div ref={mountRef} className="w-full h-full pointer-events-none" />
    </button>
  );
}
