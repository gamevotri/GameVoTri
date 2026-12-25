import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export interface StudioContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  scheduleNext: (cb: () => void) => number;
  cancelFrame: (id: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export function createStudioScene(
  container: HTMLElement,
  options: {
    bgHex?: number;
    fogNear?: number;
    fogFar?: number;
    cameraPos?: [number, number, number];
    fov?: number;
    shadowSize?: number;
  } = {},
): StudioContext {
  const {
    bgHex = 0xefeae0,
    fogNear = 12,
    fogFar = 28,
    cameraPos = [0, 2.2, 6.2],
    fov = 42,
    shadowSize = 6,
  } = options;

  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(container.clientWidth, 300);
  const height = Math.max(container.clientHeight, 260);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.Fog(bgHex, fogNear, fogFar);

  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 100);
  camera.position.set(cameraPos[0], cameraPos[1], cameraPos[2]);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: isSoftwareGl,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  // Procedural studio reflections via RoomEnvironment (tempered so diffuse colors stay rich)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();

  // Warm key + cool hemisphere + gentle rim
  const hemi = new THREE.HemisphereLight(0xcfe2f5, 0x8d7658, 0.58);
  hemi.position.set(0, 10, 0);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff0d4, 1.25);
  keyLight.position.set(4.5, 7, 5.5);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -shadowSize;
  keyLight.shadow.camera.right = shadowSize;
  keyLight.shadow.camera.top = shadowSize;
  keyLight.shadow.camera.bottom = -shadowSize;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 22;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 3;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xb8d4f0, 0.42);
  rimLight.position.set(-4, 3.5, -5);
  scene.add(rimLight);

  const onContextLost = (e: Event) => {
    e.preventDefault();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

  if (!isSoftwareGl) {
    try {
      renderer.compile(scene, camera);
    } catch {
      // Safe fallback if browser defers shader compilation
    }
  }

  let activeTimerId = 0;

  const scheduleNext = (cb: () => void): number => {
    if (!isSoftwareGl) {
      return window.requestAnimationFrame(cb);
    }
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      activeTimerId = window.setTimeout(cb, 80);
      return activeTimerId;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        activeTimerId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        activeTimerId = window.setTimeout(cb, 80);
      }
    };
    activeTimerId = window.setTimeout(poll, 5);
    return activeTimerId;
  };

  const cancelFrame = (id: number) => {
    window.cancelAnimationFrame(id);
    window.clearTimeout(id);
    window.clearTimeout(activeTimerId);
  };

  const resize = (w: number, h: number) => {
    const safeW = Math.max(w, 200);
    const safeH = Math.max(h, 200);
    camera.aspect = safeW / safeH;
    camera.updateProjectionMatrix();
    renderer.setSize(safeW, safeH);
  };

  const dispose = () => {
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost, false);
    envTex.dispose();
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if ((m as THREE.MeshStandardMaterial).map) {
            (m as THREE.MeshStandardMaterial).map?.dispose();
          }
          m.dispose();
        }
      }
    });
    renderer.dispose();
    if (renderer.domElement.parentElement === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {scene, camera, renderer, isSoftwareGl, scheduleNext, cancelFrame, resize, dispose};
}

export function createContactShadow(radius = 2.1, opacity = 0.28): THREE.Mesh {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(26,25,23,${opacity})`);
  grad.addColorStop(0.55, `rgba(26,25,23,${opacity * 0.4})`);
  grad.addColorStop(1, 'rgba(26,25,23,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.01;
  return mesh;
}

/** Procedural wood-grain CanvasTexture with SRGB color space and crisp anisotropy. */
export function createWoodTexture(
  renderer: THREE.WebGLRenderer,
  baseHex = '#7a4f30',
  grainHex = '#59361d',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 42; i++) {
    ctx.globalAlpha = 0.16 + (i % 4) * 0.05;
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    const y0 = (i / 42) * 256;
    ctx.moveTo(0, y0);
    for (let x = 0; x <= 256; x += 32) {
      ctx.lineTo(x, y0 + Math.sin(x * 0.04 + i * 0.7) * 4);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/** Procedural desert sand dune & pebble micro-relief CanvasTexture. */
export function createSandTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d4b483';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = 'rgba(148, 106, 56, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 256; x += 32) {
      ctx.lineTo(x, y + Math.sin((x + y * 2) * 0.045) * 4);
    }
    ctx.lineTo(256, y + 6);
    ctx.lineTo(0, y + 6);
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(98, 66, 36, 0.28)' : 'rgba(246, 226, 184, 0.28)';
    ctx.fillRect((i * 73) % 256, (i * 137) % 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 4);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/** Procedural checkered grass garden board texture with soft blade grain. */
export function createGrassCheckerTexture(
  renderer: THREE.WebGLRenderer,
  grid: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cellPx = size / grid;
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#c4dfb5' : '#aed09c';
      ctx.fillRect(x * cellPx, y * cellPx, cellPx, cellPx);
      // Subtle blade texture specks
      ctx.fillStyle = (x + y) % 2 === 0 ? 'rgba(56,102,48,0.12)' : 'rgba(255,255,255,0.14)';
      const bx = x * cellPx;
      const by = y * cellPx;
      for (let s = 0; s < 5; s++) {
        ctx.fillRect(
          bx + ((s * 17 + x * 11 + y * 7) % (cellPx - 3)),
          by + ((s * 23 + y * 13) % (cellPx - 5)),
          2,
          4,
        );
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

