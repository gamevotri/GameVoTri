import * as THREE from 'three';

function finishTex(
  canvas: HTMLCanvasElement,
  renderer: THREE.WebGLRenderer,
  repeatX = 1,
  repeatY = 1,
  isData = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isData ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

/** Draw warm walnut / oak wood grain onto a 2D canvas. */
export function drawWoodGrain(ctx: CanvasRenderingContext2D, w: number, h: number, base = '#9a6840', grain = '#5f3a1e') {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 64; i++) {
    const y0 = (i / 64) * h;
    ctx.strokeStyle = grain;
    ctx.globalAlpha = 0.14 + (i % 5) * 0.05;
    ctx.lineWidth = 1.4 + (i % 3) * 0.8;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let x = 0; x <= w; x += 24) {
      ctx.lineTo(x, y0 + Math.sin(x * 0.032 + i * 0.55) * 5.2 + Math.cos(i * 0.3) * 2);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#3b210e';
  ctx.beginPath();
  ctx.ellipse(w * 0.34, h * 0.56, w * 0.09, h * 0.045, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function makeWoodTexture(renderer: THREE.WebGLRenderer, base = '#9a6840', grain = '#5f3a1e', rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  drawWoodGrain(c.getContext('2d')!, 256, 256, base, grain);
  return {tex: finishTex(c, renderer, rx, ry), dataUrl: c.toDataURL()};
}

/** Draw speckled river granite / stone texture onto a 2D canvas. */
export function drawStoneTexture(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#92908a';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 18; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(235,232,226,0.22)' : 'rgba(65,62,58,0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo((i * 47) % w, 0);
    ctx.bezierCurveTo((i * 89) % w, h * 0.3, (i * 23) % w, h * 0.7, (i * 113) % w, h);
    ctx.stroke();
  }
  for (let i = 0; i < 720; i++) {
    const x = (i * 73 + (i % 7) * 19) % w;
    const y = (i * 137 + (i % 5) * 31) % h;
    const r = 1 + (i % 4) * 0.85;
    const shades = ['#62605b', '#b9b5ac', '#7a7770', '#d8d4cc', '#4e4c48'];
    ctx.fillStyle = shades[i % shades.length];
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function makeStoneTexture(renderer: THREE.WebGLRenderer) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  drawStoneTexture(c.getContext('2d')!, 256, 256);
  return {tex: finishTex(c, renderer), dataUrl: c.toDataURL()};
}

/** Draw porous honeycomb sponge texture + optional bump canvas. */
export function drawSpongeTexture(ctx: CanvasRenderingContext2D, w: number, h: number, base = '#f1cc5e', holeDark = '#b8821d') {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 240; i++) {
    const x = (i * 59 + 13) % w;
    const y = (i * 97 + 29) % h;
    const r = i % 7 === 0 ? 8 + (i % 4) : i % 3 === 0 ? 4.8 + (i % 3) : 2.3 + (i % 2);
    ctx.fillStyle = i % 5 === 0 ? '#fce38a' : holeDark;
    ctx.globalAlpha = i % 5 === 0 ? 0.35 : 0.48 + (i % 3) * 0.12;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.78 + (i % 4) * 0.08), (i % 6) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function makeSpongeTextures(renderer: THREE.WebGLRenderer, base = '#f1cc5e', holeDark = '#b8821d') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  drawSpongeTexture(c.getContext('2d')!, 256, 256, base, holeDark);
  const bump = document.createElement('canvas');
  bump.width = 256;
  bump.height = 256;
  drawSpongeTexture(bump.getContext('2d')!, 256, 256, '#d8d8d8', '#2c2c2c');
  return {
    tex: finishTex(c, renderer),
    bump: finishTex(bump, renderer, 1, 1, true),
    dataUrl: c.toDataURL(),
  };
}

/** Draw glazed celadon ceramic crackle or frosted aqua glass ripples. */
export function drawGlazeOrGlass(ctx: CanvasRenderingContext2D, w: number, h: number, isCeramic: boolean) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  if (isCeramic) {
    g.addColorStop(0, '#c8ddd5');
    g.addColorStop(0.5, '#9ec4b8');
    g.addColorStop(1, '#dceae4');
  } else {
    g.addColorStop(0, '#d2eef7');
    g.addColorStop(0.5, '#9ad0e8');
    g.addColorStop(1, '#e6f6fb');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (isCeramic) {
    // Delicate crackle lines
    ctx.strokeStyle = 'rgba(56, 86, 78, 0.25)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 24; i++) {
      const sx = (i * 53) % w;
      const sy = (i * 83) % h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + ((i * 29) % 70) - 35, sy + ((i * 41) % 70) - 35);
      ctx.lineTo(sx + ((i * 67) % 100) - 50, sy + ((i * 17) % 90) - 45);
      ctx.stroke();
    }
  } else {
    // Soft diagonal glass sheen streaks + ripples
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.moveTo(w * 0.1, 0);
    ctx.lineTo(w * 0.3, 0);
    ctx.lineTo(0, h * 0.55);
    ctx.lineTo(0, h * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.52, 0);
    ctx.lineTo(w * 0.62, 0);
    ctx.lineTo(0, h * 0.92);
    ctx.lineTo(0, h * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(w * 0.55, h * 0.55, 22 + i * 24, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export function makeGlassOrCeramicTexture(renderer: THREE.WebGLRenderer, isCeramic: boolean) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  drawGlazeOrGlass(c.getContext('2d')!, 256, 256, isCeramic);
  return {tex: finishTex(c, renderer), dataUrl: c.toDataURL()};
}

/** Draw woven plush velvet cushion texture. */
export function drawVelvetTexture(ctx: CanvasRenderingContext2D, w: number, h: number, base = '#8c3d55') {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,205,218,0.12)' : 'rgba(42,14,24,0.14)';
    ctx.fillRect(0, y, w, 2);
  }
  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = 'rgba(255,220,232,0.08)';
    ctx.fillRect(x, 0, 2, h);
  }
  // Subtle quilted diamond tufting
  ctx.strokeStyle = 'rgba(42, 12, 22, 0.25)';
  ctx.lineWidth = 2;
  for (let i = -w; i < w * 2; i += 48) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i + h, 0); ctx.lineTo(i, h); ctx.stroke();
  }
}

export function makeVelvetTexture(renderer: THREE.WebGLRenderer) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  drawVelvetTexture(c.getContext('2d')!, 256, 256);
  return {tex: finishTex(c, renderer), dataUrl: c.toDataURL()};
}

/** Draw warm speckled cork texture. */
export function drawCorkTexture(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#c49664';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 650; i++) {
    const x = (i * 41) % w;
    const y = (i * 89) % h;
    const rw = 3 + (i % 6);
    const rh = 2 + (i % 4);
    ctx.fillStyle = ['#8c6034', '#d9b386', '#a37141', '#6e4722'][i % 4];
    ctx.globalAlpha = 0.5;
    ctx.fillRect(x, y, rw, rh);
  }
  ctx.globalAlpha = 1;
}

export function makeCorkTexture(renderer: THREE.WebGLRenderer) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  drawCorkTexture(c.getContext('2d')!, 256, 256);
  return {tex: finishTex(c, renderer), dataUrl: c.toDataURL()};
}

/** Cute pastel bakery label printed on the translucent marshmallow bag. */
export function makeMarshmallowLabelTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff9f2';
  ctx.fillRect(0, 0, 512, 256);

  // Scalloped pastel stripe border
  ctx.fillStyle = '#f6c1cc';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillStyle = '#b9e3d4';
  ctx.fillRect(0, 222, 512, 34);

  ctx.strokeStyle = '#c98897';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 46, 476, 164);

  ctx.fillStyle = '#4a3538';
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('MARSHMALLOW', 256, 118);

  ctx.fillStyle = '#c96f82';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('TÚI KẸO MỀM · 14 VIÊN', 256, 160);

  // Cute mini marshmallow icons
  ['#fff5f7', '#ffd6e0', '#d8f3e8', '#fff2c2'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.strokeStyle = '#b08b8f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(172 + i * 44, 174, 30, 22, 7);
    ctx.fill();
    ctx.stroke();
  });

  return finishTex(c, renderer, 1, 1);
}

/** Fine powdery sugar / pastel dusting for marshmallows and kinetic sand. */
export function makePowderTexture(renderer: THREE.WebGLRenderer, baseHex: string, speckHex = '#ffffff'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 3 === 0 ? speckHex : 'rgba(180,150,145,0.18)';
    ctx.globalAlpha = 0.25 + (i % 4) * 0.1;
    ctx.fillRect((i * 37) % 128, (i * 71) % 128, 2, 2);
  }
  ctx.globalAlpha = 1;
  return finishTex(c, renderer);
}

/** Dimpled rubber sports-grip texture for Rubber Bounce 3D. */
export function makeRubberDimpleTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3f7da6';
  ctx.fillRect(0, 0, 256, 256);
  // Cream equatorial stripe
  ctx.fillStyle = '#faf5ea';
  ctx.fillRect(0, 112, 256, 32);
  ctx.fillStyle = '#e04626';
  ctx.fillRect(0, 123, 256, 10);
  // Grip dimples
  for (let y = 10; y < 256; y += 16) {
    if (y > 104 && y < 152) continue;
    for (let x = 8; x < 256; x += 16) {
      ctx.fillStyle = 'rgba(20, 48, 72, 0.34)';
      ctx.beginPath();
      ctx.arc(x + ((y / 16) % 2) * 8, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finishTex(c, renderer);
}

/** Soft woven cafe linen tablemat texture. */
export function makeLinenTexture(renderer: THREE.WebGLRenderer, base = '#f3ece0', line = '#e3d7c4'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 256; i += 8) {
    ctx.globalAlpha = i % 32 === 0 ? 0.55 : 0.25;
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return finishTex(c, renderer, 3, 3);
}
