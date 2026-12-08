import * as THREE from 'three';

export interface ProceduralTextures {
  grass: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  plazaStone: THREE.CanvasTexture;
  windowGlass: THREE.CanvasTexture;
  windowWarm: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Lush Meadow Grass Tile
  const [gCan, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#4e7d4f';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    gCtx.fillStyle = i % 3 === 0 ? '#5a8b59' : i % 2 === 0 ? '#447145' : '#639562';
    gCtx.fillRect(x, y, 3, 3);
  }
  const grass = finalizeTexture(gCan, aniso, 28, 28);

  // 2. Asphalt Road Strip (with crisp dashed center line & edge stripes)
  const [aCan, aCtx] = makeCanvas(256, 256);
  aCtx.fillStyle = '#253142';
  aCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    aCtx.fillStyle = i % 2 === 0 ? '#2b394d' : '#1f2938';
    aCtx.fillRect(x, y, 2, 2);
  }
  // Subtle shoulder lines
  aCtx.fillStyle = 'rgba(226, 232, 240, 0.35)';
  aCtx.fillRect(10, 0, 4, 256);
  aCtx.fillRect(242, 0, 4, 256);
  // Gold-tinted dashed center divider
  aCtx.fillStyle = 'rgba(245, 196, 81, 0.85)';
  for (let y = 12; y < 256; y += 64) {
    aCtx.fillRect(124, y, 8, 36);
  }
  const asphalt = finalizeTexture(aCan, aniso, 1, 8);

  // 3. Travertine Sidewalk Pavers
  const [sCan, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#cfd6df';
  sCtx.fillRect(0, 0, 256, 256);
  sCtx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
  sCtx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 64) {
    sCtx.beginPath();
    sCtx.moveTo(x, 0);
    sCtx.lineTo(x, 256);
    sCtx.stroke();
  }
  for (let y = 0; y <= 256; y += 64) {
    sCtx.beginPath();
    sCtx.moveTo(0, y);
    sCtx.lineTo(256, y);
    sCtx.stroke();
  }
  const sidewalk = finalizeTexture(sCan, aniso, 10, 10);

  // 4. Central Plaza Radial Paver Texture
  const [pCan, pCtx] = makeCanvas(512, 512);
  pCtx.fillStyle = '#e5e7eb';
  pCtx.fillRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 256;
  // Concentric rings
  pCtx.strokeStyle = '#94a3b8';
  pCtx.lineWidth = 3;
  [90, 150, 210, 246].forEach((r) => {
    pCtx.beginPath();
    pCtx.arc(cx, cy, r, 0, Math.PI * 2);
    pCtx.stroke();
  });
  // Gold inlay ring
  pCtx.strokeStyle = '#d4af37';
  pCtx.lineWidth = 5;
  pCtx.beginPath();
  pCtx.arc(cx, cy, 180, 0, Math.PI * 2);
  pCtx.stroke();
  // Radial spokes
  pCtx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
  pCtx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    pCtx.beginPath();
    pCtx.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90);
    pCtx.lineTo(cx + Math.cos(a) * 246, cy + Math.sin(a) * 246);
    pCtx.stroke();
  }
  const plazaStone = finalizeTexture(pCan, aniso, 1, 1);
  plazaStone.wrapS = THREE.ClampToEdgeWrapping;
  plazaStone.wrapT = THREE.ClampToEdgeWrapping;

  // 5. Modern Glass Curtain Wall Facade (Office / Hotel)
  const [wgCan, wgCtx] = makeCanvas(256, 256);
  wgCtx.fillStyle = '#182b45';
  wgCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 6; col++) {
      const x = 10 + col * 40;
      const y = 8 + row * 31;
      const lit = (row * 7 + col * 3) % 5 === 0;
      wgCtx.fillStyle = lit ? '#fde68a' : '#386292';
      wgCtx.fillRect(x, y, 30, 22);
      wgCtx.fillStyle = 'rgba(255,255,255,0.16)';
      wgCtx.fillRect(x, y, 30, 5);
    }
  }
  const windowGlass = finalizeTexture(wgCan, aniso, 1, 1);

  // 6. Warm Residential / Boutique Facade
  const [wwCan, wwCtx] = makeCanvas(256, 256);
  wwCtx.fillStyle = '#e7dfd3';
  wwCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 18 + col * 58;
      const y = 14 + row * 40;
      wwCtx.fillStyle = '#1e293b';
      wwCtx.fillRect(x - 2, y - 2, 38, 28);
      const warm = (row + col * 2) % 3 !== 0;
      wwCtx.fillStyle = warm ? '#fef08a' : '#6488b3';
      wwCtx.fillRect(x, y, 34, 24);
    }
  }
  const windowWarm = finalizeTexture(wwCan, aniso, 1, 1);

  // 7. Soft Radial Contact Shadow
  const [cCan, cCtx] = makeCanvas(128, 128);
  const grad = cCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(8, 18, 33, 0.45)');
  grad.addColorStop(0.65, 'rgba(8, 18, 33, 0.18)');
  grad.addColorStop(1, 'rgba(8, 18, 33, 0)');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(cCan);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  return {
    grass,
    asphalt,
    sidewalk,
    plazaStone,
    windowGlass,
    windowWarm,
    contactShadow,
    dispose: () => {
      grass.dispose();
      asphalt.dispose();
      sidewalk.dispose();
      plazaStone.dispose();
      windowGlass.dispose();
      windowWarm.dispose();
      contactShadow.dispose();
    },
  };
}
