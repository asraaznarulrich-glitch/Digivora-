import * as THREE from 'three';

export interface ProceduralTextures {
  grass: THREE.CanvasTexture;
  parkLawn: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  crosswalk: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  plazaStone: THREE.CanvasTexture;
  windowGlass: THREE.CanvasTexture;
  windowGlassEmissive: THREE.CanvasTexture;
  windowWarm: THREE.CanvasTexture;
  windowWarmEmissive: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  rippleRing: THREE.CanvasTexture;
  plotGrid: THREE.CanvasTexture;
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
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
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
  gCtx.fillStyle = '#4c7c4e';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    gCtx.fillStyle = i % 3 === 0 ? '#5b8f5a' : i % 2 === 0 ? '#416d43' : '#659864';
    gCtx.fillRect(x, y, 3, 3);
  }
  const grass = finalizeTexture(gCan, aniso, 32, 32);

  // 2. Manicured Park Mowing-Stripe Lawn
  const [pkCan, pkCtx] = makeCanvas(256, 256);
  for (let x = 0; x < 256; x += 32) {
    pkCtx.fillStyle = (x / 32) % 2 === 0 ? '#579455' : '#4d854b';
    pkCtx.fillRect(x, 0, 32, 256);
  }
  for (let i = 0; i < 800; i++) {
    pkCtx.fillStyle = 'rgba(255,255,255,0.04)';
    pkCtx.fillRect((i * 47) % 256, (i * 83) % 256, 2, 2);
  }
  const parkLawn = finalizeTexture(pkCan, aniso, 2, 2);

  // 3. Detailed Asphalt Road Strip with Dashed Lane Markings & Edge Lines
  const [aCan, aCtx] = makeCanvas(256, 256);
  aCtx.fillStyle = '#243040';
  aCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    aCtx.fillStyle = i % 2 === 0 ? '#2b394c' : '#1d2735';
    aCtx.fillRect(x, y, 2, 2);
  }
  // Crisp white shoulder edge lines
  aCtx.fillStyle = 'rgba(241, 245, 249, 0.55)';
  aCtx.fillRect(14, 0, 5, 256);
  aCtx.fillRect(237, 0, 5, 256);
  // Warm gold dashed center line
  aCtx.fillStyle = 'rgba(245, 196, 81, 0.9)';
  for (let y = 10; y < 256; y += 64) {
    aCtx.fillRect(123, y, 10, 36);
  }
  const asphalt = finalizeTexture(aCan, aniso, 1, 9);

  // 4. Zebra Crosswalk Pad
  const [cwCan, cwCtx] = makeCanvas(256, 128);
  cwCtx.fillStyle = '#243040';
  cwCtx.fillRect(0, 0, 256, 128);
  cwCtx.fillStyle = '#e2e8f0';
  for (let x = 22; x < 236; x += 36) {
    cwCtx.fillRect(x, 18, 20, 92);
  }
  const crosswalk = finalizeTexture(cwCan, aniso, 1, 1);
  crosswalk.wrapS = THREE.ClampToEdgeWrapping;
  crosswalk.wrapT = THREE.ClampToEdgeWrapping;

  // 5. Travertine Sidewalk Pavers with Expansion Joints
  const [sCan, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#d6dce4';
  sCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      sCtx.fillStyle = (row + col) % 2 === 0 ? '#dce1e8' : '#cfd6df';
      sCtx.fillRect(col * 64 + 2, row * 64 + 2, 60, 60);
    }
  }
  sCtx.strokeStyle = 'rgba(100, 116, 139, 0.32)';
  sCtx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    sCtx.beginPath();
    sCtx.moveTo(i, 0);
    sCtx.lineTo(i, 256);
    sCtx.stroke();
    sCtx.beginPath();
    sCtx.moveTo(0, i);
    sCtx.lineTo(256, i);
    sCtx.stroke();
  }
  const sidewalk = finalizeTexture(sCan, aniso, 14, 14);

  // 6. Central Plaza Radial Mosaic Stone
  const [pCan, pCtx] = makeCanvas(512, 512);
  pCtx.fillStyle = '#ebe8e1';
  pCtx.fillRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 256;
  pCtx.strokeStyle = '#94a3b8';
  pCtx.lineWidth = 3;
  [92, 148, 204, 246].forEach((r) => {
    pCtx.beginPath();
    pCtx.arc(cx, cy, r, 0, Math.PI * 2);
    pCtx.stroke();
  });
  pCtx.strokeStyle = '#d4af37';
  pCtx.lineWidth = 6;
  pCtx.beginPath();
  pCtx.arc(cx, cy, 176, 0, Math.PI * 2);
  pCtx.stroke();
  pCtx.strokeStyle = 'rgba(100, 116, 139, 0.32)';
  pCtx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    pCtx.beginPath();
    pCtx.moveTo(cx + Math.cos(a) * 92, cy + Math.sin(a) * 92);
    pCtx.lineTo(cx + Math.cos(a) * 246, cy + Math.sin(a) * 246);
    pCtx.stroke();
  }
  const plazaStone = finalizeTexture(pCan, aniso, 1, 1);
  plazaStone.wrapS = THREE.ClampToEdgeWrapping;
  plazaStone.wrapT = THREE.ClampToEdgeWrapping;

  // 7. Modern Glass Curtain Wall + Night Emissive Map
  const [wgCan, wgCtx] = makeCanvas(256, 256);
  const [wgeCan, wgeCtx] = makeCanvas(256, 256);
  wgCtx.fillStyle = '#152740';
  wgCtx.fillRect(0, 0, 256, 256);
  wgeCtx.fillStyle = '#000000';
  wgeCtx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 6; col++) {
      const x = 10 + col * 40;
      const y = 8 + row * 31;
      const lit = (row * 7 + col * 3) % 3 !== 0;
      wgCtx.fillStyle = lit ? '#6ea4d8' : '#2c4c73';
      wgCtx.fillRect(x, y, 30, 22);
      wgCtx.fillStyle = 'rgba(255,255,255,0.22)';
      wgCtx.fillRect(x, y, 30, 5);

      if (lit) {
        wgeCtx.fillStyle = (row + col) % 2 === 0 ? '#fde68a' : '#bae6fd';
        wgeCtx.fillRect(x, y, 30, 22);
      }
    }
  }
  const windowGlass = finalizeTexture(wgCan, aniso, 1, 1);
  const windowGlassEmissive = finalizeTexture(wgeCan, aniso, 1, 1);

  // 8. Warm Residential / Boutique Facade + Night Emissive Map
  const [wwCan, wwCtx] = makeCanvas(256, 256);
  const [wweCan, wweCtx] = makeCanvas(256, 256);
  wwCtx.fillStyle = '#eae3d7';
  wwCtx.fillRect(0, 0, 256, 256);
  wweCtx.fillStyle = '#000000';
  wweCtx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 18 + col * 58;
      const y = 14 + row * 40;
      wwCtx.fillStyle = '#1e293b';
      wwCtx.fillRect(x - 2, y - 2, 38, 28);
      const warm = (row + col * 2) % 4 !== 0;
      wwCtx.fillStyle = warm ? '#9fc5e8' : '#4a6b8c';
      wwCtx.fillRect(x, y, 34, 24);
      if (warm) {
        wweCtx.fillStyle = '#fef08a';
        wweCtx.fillRect(x, y, 34, 24);
      }
    }
  }
  const windowWarm = finalizeTexture(wwCan, aniso, 1, 1);
  const windowWarmEmissive = finalizeTexture(wweCan, aniso, 1, 1);

  // 9. Soft Radial Contact Shadow
  const [cCan, cCtx] = makeCanvas(128, 128);
  const grad = cCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(8, 18, 33, 0.48)');
  grad.addColorStop(0.62, 'rgba(8, 18, 33, 0.2)');
  grad.addColorStop(1, 'rgba(8, 18, 33, 0)');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(cCan);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  // 10. Golden Collection Ripple Ring
  const [rCan, rCtx] = makeCanvas(128, 128);
  const rGrad = rCtx.createRadialGradient(64, 64, 28, 64, 64, 60);
  rGrad.addColorStop(0, 'rgba(245, 196, 81, 0)');
  rGrad.addColorStop(0.65, 'rgba(245, 196, 81, 0.85)');
  rGrad.addColorStop(0.85, 'rgba(254, 240, 138, 0.95)');
  rGrad.addColorStop(1, 'rgba(245, 196, 81, 0)');
  rCtx.fillStyle = rGrad;
  rCtx.fillRect(0, 0, 128, 128);
  const rippleRing = new THREE.CanvasTexture(rCan);
  rippleRing.colorSpace = THREE.SRGBColorSpace;
  rippleRing.needsUpdate = true;

  // 11. Plot Construction Snap Grid Overlay
  const [pgCan, pgCtx] = makeCanvas(256, 256);
  pgCtx.clearRect(0, 0, 256, 256);
  pgCtx.fillStyle = 'rgba(16, 185, 129, 0.06)';
  pgCtx.fillRect(0, 0, 256, 256);
  pgCtx.strokeStyle = 'rgba(245, 196, 81, 0.55)';
  pgCtx.lineWidth = 4;
  pgCtx.strokeRect(2, 2, 252, 252);
  pgCtx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  pgCtx.lineWidth = 2;
  pgCtx.beginPath();
  pgCtx.moveTo(128, 0);
  pgCtx.lineTo(128, 256);
  pgCtx.moveTo(0, 128);
  pgCtx.lineTo(256, 128);
  pgCtx.stroke();
  pgCtx.fillStyle = 'rgba(245, 196, 81, 0.85)';
  pgCtx.fillRect(123, 123, 10, 10);
  const plotGrid = finalizeTexture(pgCan, aniso, 6, 6);

  return {
    grass,
    parkLawn,
    asphalt,
    crosswalk,
    sidewalk,
    plazaStone,
    windowGlass,
    windowGlassEmissive,
    windowWarm,
    windowWarmEmissive,
    contactShadow,
    rippleRing,
    plotGrid,
    dispose: () => {
      grass.dispose();
      parkLawn.dispose();
      asphalt.dispose();
      crosswalk.dispose();
      sidewalk.dispose();
      plazaStone.dispose();
      windowGlass.dispose();
      windowGlassEmissive.dispose();
      windowWarm.dispose();
      windowWarmEmissive.dispose();
      contactShadow.dispose();
      rippleRing.dispose();
      plotGrid.dispose();
    },
  };
}
