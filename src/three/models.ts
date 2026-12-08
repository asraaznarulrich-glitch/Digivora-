import * as THREE from 'three';
import { BuildingType } from '../types/game';
import { CityMaterials } from './materials';

/**
 * Lightweight shared geometry cache per scene to minimize draw-overhead
 * and GPU memory footprint on low-end Android devices.
 */
export class CityGeometryCache {
  private cache = new Map<string, THREE.BufferGeometry>();

  public box(w: number, h: number, d: number): THREE.BufferGeometry {
    const key = `b:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`;
    let g = this.cache.get(key);
    if (!g) {
      g = new THREE.BoxGeometry(w, h, d);
      this.cache.set(key, g);
    }
    return g;
  }

  public cyl(rt: number, rb: number, h: number, seg = 10): THREE.BufferGeometry {
    const key = `c:${rt.toFixed(3)}:${rb.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    let g = this.cache.get(key);
    if (!g) {
      g = new THREE.CylinderGeometry(rt, rb, h, seg);
      this.cache.set(key, g);
    }
    return g;
  }

  public cone(r: number, h: number, seg = 8): THREE.BufferGeometry {
    const key = `n:${r.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    let g = this.cache.get(key);
    if (!g) {
      g = new THREE.ConeGeometry(r, h, seg);
      this.cache.set(key, g);
    }
    return g;
  }

  public sphere(r: number, wSeg = 10, hSeg = 8): THREE.BufferGeometry {
    const key = `s:${r.toFixed(3)}:${wSeg}:${hSeg}`;
    let g = this.cache.get(key);
    if (!g) {
      g = new THREE.SphereGeometry(r, wSeg, hSeg);
      this.cache.set(key, g);
    }
    return g;
  }

  public plane(w: number, h: number): THREE.BufferGeometry {
    const key = `p:${w.toFixed(3)}:${h.toFixed(3)}`;
    let g = this.cache.get(key);
    if (!g) {
      g = new THREE.PlaneGeometry(w, h);
      this.cache.set(key, g);
    }
    return g;
  }

  public dispose(): void {
    this.cache.forEach((g) => g.dispose());
    this.cache.clear();
  }
}

function addPart(
  group: THREE.Group,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  group.add(mesh);
  return mesh;
}

function addContactShadow(
  group: THREE.Group,
  geoCache: CityGeometryCache,
  mats: CityMaterials,
  size = 4.6,
): void {
  const shadow = new THREE.Mesh(geoCache.plane(size, size), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  shadow.renderOrder = 1;
  group.add(shadow);
}

/**
 * Enhanced Central City Plaza at (0, 0) with stepped octagonal stone plinth,
 * animated tiered fountain & water plume, gilded clock-spire monument, and 4 lantern pillars.
 */
export function createCentralPlaza(
  geoCache: CityGeometryCache,
  mats: CityMaterials,
): { group: THREE.Group; waterJet: THREE.Mesh; spireOrb: THREE.Mesh } {
  const group = new THREE.Group();
  group.name = 'CentralCityPlaza';

  // Stepped travertine plaza terrace (7.2 x 7.2)
  addPart(group, geoCache.box(7.2, 0.08, 7.2), mats.navyTrim, 0, 0.04, 0, false, true);
  addPart(group, geoCache.box(6.95, 0.14, 6.95), mats.plazaStone, 0, 0.11, 0, false, true);

  // Corner landscaped planter beds
  [
    [-2.5, -2.5],
    [2.5, -2.5],
    [-2.5, 2.5],
    [2.5, 2.5],
  ].forEach(([px, pz]) => {
    addPart(group, geoCache.box(1.1, 0.22, 1.1), mats.creamStucco, px, 0.27, pz);
    addPart(group, geoCache.box(0.85, 0.26, 0.85), mats.parkLawn, px, 0.3, pz, false, true);
  });

  // Outer octagonal fountain basin
  addPart(group, geoCache.cyl(2.1, 2.25, 0.38, 16), mats.creamStucco, 0, 0.37, 0);
  addPart(group, geoCache.cyl(1.86, 1.86, 0.08, 20), mats.fountainWater, 0, 0.51, 0, false, true);

  // Animated water plume ring
  const waterJet = addPart(
    group,
    geoCache.cyl(0.45, 0.95, 0.55, 14),
    mats.fountainWater,
    0,
    0.85,
    0,
    false,
    false,
  );

  // Inner pedestal & upper fountain dish
  addPart(group, geoCache.cyl(0.58, 0.78, 1.0, 12), mats.slateRoof, 0, 0.85, 0);
  addPart(group, geoCache.cyl(1.02, 0.45, 0.26, 16), mats.creamStucco, 0, 1.38, 0);

  // Clock-tower obelisk monument with 4 illuminated clock faces
  addPart(group, geoCache.box(0.74, 1.4, 0.74), mats.navyTrim, 0, 2.15, 0);
  addPart(group, geoCache.box(0.8, 0.12, 0.8), mats.goldMetal, 0, 2.86, 0);
  addPart(group, geoCache.box(0.54, 0.46, 0.78), mats.interiorGlow, 0, 2.45, 0, false, false);
  addPart(group, geoCache.box(0.78, 0.46, 0.54), mats.interiorGlow, 0, 2.45, 0, false, false);
  addPart(group, geoCache.cone(0.42, 0.9, 4), mats.goldMetal, 0, 3.35, 0);
  group.children[group.children.length - 1].rotation.y = Math.PI / 4;

  const spireOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.coinGold);
  spireOrb.position.set(0, 4.02, 0);
  spireOrb.castShadow = true;
  group.add(spireOrb);

  // 4 ornate corner lanterns
  [
    [-2.8, -2.8],
    [2.8, -2.8],
    [-2.8, 2.8],
    [2.8, 2.8],
  ].forEach(([cx, cz]) => {
    addPart(group, geoCache.cyl(0.11, 0.15, 0.95, 8), mats.navyTrim, cx, 0.65, cz);
    addPart(group, geoCache.sphere(0.17, 10, 8), mats.lampBulb, cx, 1.2, cz, false, false);
  });

  return { group, waterJet, spireOrb };
}

/**
 * Interactive buildable plot pad with crisp survey bollards and highlight frame.
 */
export function createPlotPad(
  plotId: string,
  geoCache: CityGeometryCache,
  mats: CityMaterials,
): {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  padMesh: THREE.Mesh;
  borderMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = `Plot_${plotId}`;

  const padMesh = new THREE.Mesh(geoCache.box(4.56, 0.08, 4.56), mats.plotBase);
  padMesh.position.y = 0.04;
  padMesh.receiveShadow = true;
  group.add(padMesh);

  const borderMesh = new THREE.Mesh(geoCache.box(4.74, 0.05, 4.74), mats.navyTrim);
  borderMesh.position.y = 0.025;
  borderMesh.receiveShadow = true;
  group.add(borderMesh);

  // 4 corner gold survey bollards
  const markerGeo = geoCache.box(0.18, 0.22, 0.18);
  [
    [-2.18, -2.18],
    [2.18, -2.18],
    [-2.18, 2.18],
    [2.18, 2.18],
  ].forEach(([mx, mz]) => {
    const m = new THREE.Mesh(markerGeo, mats.goldMetal);
    m.position.set(mx, 0.15, mz);
    m.castShadow = true;
    group.add(m);
  });

  const hitMesh = new THREE.Mesh(
    geoCache.box(4.8, 4.2, 4.8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 2.1;
  hitMesh.layers.set(1);
  hitMesh.userData.plotId = plotId;
  group.add(hitMesh);

  return { group, hitMesh, padMesh, borderMesh };
}

export interface BuildingAnimRefs {
  rotorParts: THREE.Object3D[];
  pulseParts: THREE.Object3D[];
}

/**
 * Generates high-craft 8-12+ part proportioned architectural building models
 * whose massing, upper floors, and luxury accents evolve across upgrade levels 1..5.
 */
export function createBuildingMesh(
  type: BuildingType,
  level: number,
  geoCache: CityGeometryCache,
  mats: CityMaterials,
): { group: THREE.Group; animRefs: BuildingAnimRefs } {
  const group = new THREE.Group();
  group.name = `Building_${type}_Lv${level}`;
  const animRefs: BuildingAnimRefs = { rotorParts: [], pulseParts: [] };

  addContactShadow(group, geoCache, mats, 4.5);
  const lv = Math.max(1, Math.min(5, level));

  switch (type) {
    case 'shop': {
      // Corner Boutique Storefront with upper studio & spinning roof emblem
      addPart(group, geoCache.box(3.8, 0.22, 3.6), mats.sidewalk, 0, 0.11, 0);
      const bodyH = 1.7 + (lv >= 3 ? 0.65 : 0);
      addPart(group, geoCache.box(3.25, bodyH, 2.85), mats.creamStucco, 0, 0.22 + bodyH / 2, -0.15);

      // Warm lit interior storefront recess + glass window
      addPart(group, geoCache.box(2.25, 0.95, 0.14), mats.interiorGlow, 0, 0.82, 1.24, false, false);
      addPart(group, geoCache.box(2.4, 1.02, 0.08), mats.clearGlass, 0, 0.84, 1.31, false, false);

      // Decorative front flower planter boxes
      [-1.25, 1.25].forEach((px) => {
        addPart(group, geoCache.box(0.55, 0.28, 0.42), mats.warmBrick, px, 0.36, 1.52);
        addPart(group, geoCache.box(0.45, 0.18, 0.32), mats.emeraldAccent, px, 0.56, 1.52);
      });

      // Striped navy & gold cantilevered awning
      addPart(group, geoCache.box(3.4, 0.15, 0.88), mats.navyTrim, 0, 1.48, 1.52);
      addPart(group, geoCache.box(3.44, 0.07, 0.12), mats.goldMetal, 0, 1.44, 1.96);

      // Parapet cornice & rooftop HVAC with spinning fan
      const roofY = 0.22 + bodyH;
      addPart(group, geoCache.box(3.4, 0.16, 3.0), mats.slateRoof, 0, roofY + 0.08, -0.15);
      addPart(group, geoCache.box(0.75, 0.34, 0.68), mats.brushedSteel, -0.85, roofY + 0.32, -0.5);
      const fan = addPart(group, geoCache.box(0.46, 0.05, 0.1), mats.navyTrim, -0.85, roofY + 0.52, -0.5, false, false);
      animRefs.rotorParts.push(fan);

      // Rotating boutique rooftop sign/crest (upgrades to gold at lv 2+)
      const sign = addPart(
        group,
        geoCache.box(1.55, 0.42, 0.16),
        lv >= 2 ? mats.goldMetal : mats.terracotta,
        0.55,
        roofY + 0.42,
        0.8,
      );
      if (lv >= 2) animRefs.rotorParts.push(sign);

      // Upper studio loft at level 4+
      if (lv >= 4) {
        addPart(group, geoCache.box(2.7, 0.55, 2.2), mats.warmFacade, 0, roofY + 0.44, -0.2);
        addPart(group, geoCache.box(2.86, 0.12, 2.36), mats.goldMetal, 0, roofY + 0.76, -0.2);
      }
      break;
    }

    case 'residential': {
      // Modern Urban Mid-Rise Apartments with lobby, balconies & rooftop terrace
      const floors = 2 + lv;
      const towerH = floors * 0.76;
      addPart(group, geoCache.box(3.9, 0.24, 3.7), mats.sidewalk, 0, 0.12, 0);

      // Glazed ground lobby podium
      addPart(group, geoCache.box(3.4, 0.85, 3.1), mats.navyTrim, 0, 0.66, 0);
      addPart(group, geoCache.box(1.5, 0.65, 0.15), mats.interiorGlow, 0, 0.62, 1.56, false, false);
      addPart(group, geoCache.box(1.85, 0.11, 0.72), mats.goldMetal, 0, 1.08, 1.78);

      // Main brick/stucco window tower
      addPart(group, geoCache.box(3.2, towerH, 2.9), mats.warmFacade, 0, 1.09 + towerH / 2, 0);

      // Vertical architectural corner pilasters
      [-1.58, 1.58].forEach((px) => {
        addPart(group, geoCache.box(0.22, towerH + 0.1, 2.98), mats.creamStucco, px, 1.09 + towerH / 2, 0);
      });

      // Staggered glass-railed balconies
      for (let f = 0; f < Math.min(floors, 5); f++) {
        const y = 1.48 + f * 0.82;
        const bx = f % 2 === 0 ? -0.78 : 0.78;
        addPart(group, geoCache.box(1.22, 0.11, 0.52), mats.creamStucco, bx, y, 1.58);
        addPart(group, geoCache.box(1.22, 0.24, 0.06), mats.clearGlass, bx, y + 0.17, 1.82, false, false);
      }

      // Roof crown + landscaped garden pergola at lv 3+
      const roofY = 1.09 + towerH;
      addPart(group, geoCache.box(3.38, 0.18, 3.08), mats.slateRoof, 0, roofY + 0.09, 0);
      if (lv >= 3) {
        addPart(group, geoCache.box(2.1, 0.52, 1.85), mats.creamStucco, 0, roofY + 0.44, 0);
        addPart(group, geoCache.box(2.26, 0.12, 2.0), mats.emeraldAccent, 0, roofY + 0.74, 0);
      }
      break;
    }

    case 'restaurant': {
      // Corner Parisian Bistro with outdoor patio umbrellas, chimney & skylight cupola
      addPart(group, geoCache.box(4.2, 0.2, 4.2), mats.plazaStone, 0, 0.1, 0);
      const hallH = 1.9 + (lv >= 4 ? 0.5 : 0);
      addPart(group, geoCache.box(3.2, hallH, 2.55), mats.warmBrick, 0, 0.2 + hallH / 2, -0.45);

      // Warm glowing dining window bays + entrance
      addPart(group, geoCache.box(2.5, 1.15, 0.16), mats.interiorGlow, 0, 0.88, 0.84, false, false);
      addPart(group, geoCache.box(2.6, 1.22, 0.08), mats.clearGlass, 0, 0.9, 0.9, false, false);

      // Terracotta + gold dining awning
      addPart(group, geoCache.box(3.35, 0.15, 1.05), mats.terracotta, 0, 1.56, 1.28);
      addPart(group, geoCache.box(3.4, 0.07, 0.14), mats.goldMetal, 0, 1.51, 1.82);

      // Brick chimney flue
      const roofY = 0.2 + hallH;
      addPart(group, geoCache.box(0.45, 1.2, 0.45), mats.warmBrick, -1.15, roofY + 0.45, -1.15);

      // Pitched slate mansard roof
      const roof = addPart(group, geoCache.cone(2.42, 1.1, 4), mats.slateRoof, 0, roofY + 0.55, -0.45);
      roof.rotation.y = Math.PI / 4;

      // 3 Outdoor café tables + striped bistro umbrellas
      [-1.15, 0, 1.15].forEach((ux, idx) => {
        if (idx === 1 && lv < 2) return; // Center VIP table unlocks at lv 2
        const uz = idx === 1 ? 1.55 : 1.42;
        addPart(group, geoCache.cyl(0.28, 0.28, 0.06, 10), mats.creamStucco, ux, 0.54, uz);
        addPart(group, geoCache.cyl(0.04, 0.04, 1.02, 8), mats.brushedSteel, ux, 0.72, uz);
        addPart(
          group,
          geoCache.cone(0.58, 0.26, 8),
          lv >= 2 && idx !== 1 ? mats.goldMetal : mats.terracotta,
          ux,
          1.28,
          uz,
        );
      });

      // Rooftop lantern cupola at level 3+
      if (lv >= 3) {
        addPart(group, geoCache.cyl(0.36, 0.46, 0.46, 8), mats.goldMetal, 0, roofY + 1.18, -0.45);
      }
      break;
    }

    case 'office': {
      // Contemporary Corporate Skyscraper with setback terrace, fins & rotating beacon spire
      const floors = 3 + lv;
      const towerH = floors * 0.88;
      addPart(group, geoCache.box(4.1, 0.28, 4.1), mats.slateRoof, 0, 0.14, 0);

      // Double-height glass atrium lobby
      addPart(group, geoCache.box(3.55, 1.05, 3.55), mats.clearGlass, 0, 0.8, 0, true, false);
      addPart(group, geoCache.box(2.5, 0.8, 2.5), mats.interiorGlow, 0, 0.72, 0, false, false);
      addPart(group, geoCache.box(3.7, 0.14, 3.7), mats.navyTrim, 0, 1.38, 0);

      // Main curtain-wall corporate tower
      addPart(group, geoCache.box(3.05, towerH, 3.05), mats.glassFacade, 0, 1.45 + towerH / 2, 0);

      // Mid-rise architectural setback band
      const midY = 1.45 + towerH * 0.55;
      addPart(group, geoCache.box(3.26, 0.18, 3.26), mats.brushedSteel, 0, midY, 0);

      // 4 vertical corner fins (gold from lv 3+)
      const finH = towerH + 0.35;
      [
        [-1.52, -1.52],
        [1.52, -1.52],
        [-1.52, 1.52],
        [1.52, 1.52],
      ].forEach(([fx, fz]) => {
        addPart(
          group,
          geoCache.box(0.24, finH, 0.24),
          lv >= 3 ? mats.goldMetal : mats.brushedSteel,
          fx,
          1.45 + towerH / 2,
          fz,
        );
      });

      // Stepped crown penthouse + illuminated mast
      const roofY = 1.45 + towerH;
      addPart(group, geoCache.box(2.25, 0.56, 2.25), mats.navyTrim, 0, roofY + 0.28, 0);
      addPart(group, geoCache.box(1.5, 0.28, 1.5), mats.goldMetal, 0, roofY + 0.7, 0);
      if (lv >= 2) {
        addPart(
          group,
          geoCache.cyl(0.06, 0.14, 1.45 + lv * 0.24, 8),
          mats.goldMetal,
          0,
          roofY + 1.45,
          0,
        );
        const beacon = addPart(
          group,
          geoCache.sphere(0.16, 10, 8),
          mats.lampBulb,
          0,
          roofY + 2.2 + lv * 0.12,
          0,
          false,
          false,
        );
        animRefs.pulseParts.push(beacon);
      }
      break;
    }

    case 'supermarket': {
      // Flagship Urban Supermarket with parking apron, vaulted ribs, solar array & totem pylon
      addPart(group, geoCache.box(4.35, 0.16, 4.35), mats.sidewalk, 0, 0.08, 0);
      const hallH = 1.75 + (lv >= 3 ? 0.35 : 0);
      addPart(group, geoCache.box(3.92, hallH, 3.08), mats.creamStucco, 0, 0.16 + hallH / 2, -0.38);

      // Emerald & gold fascia collar
      addPart(group, geoCache.box(4.0, 0.34, 3.16), mats.emeraldAccent, 0, 0.16 + hallH - 0.18, -0.38);
      addPart(group, geoCache.box(4.04, 0.08, 3.2), mats.goldMetal, 0, 0.16 + hallH + 0.03, -0.38);

      // Projecting glass entrance vestibule
      addPart(group, geoCache.box(2.15, 1.22, 0.72), mats.clearGlass, 0, 0.77, 1.42, true, false);
      addPart(group, geoCache.box(1.85, 0.95, 0.15), mats.interiorGlow, 0, 0.68, 1.18, false, false);
      addPart(group, geoCache.box(2.45, 0.14, 0.98), mats.goldMetal, 0, 1.44, 1.48);

      // 3 parallel vaulted roof ribs + spinning HVAC rotor
      const roofY = 0.16 + hallH;
      [-1.12, 0, 1.12].forEach((rx) => {
        addPart(group, geoCache.box(0.76, 0.36, 2.75), mats.slateRoof, rx, roofY + 0.18, -0.38);
      });
      const fan = addPart(group, geoCache.box(0.55, 0.06, 0.12), mats.navyTrim, 0, roofY + 0.42, -0.9, false, false);
      animRefs.rotorParts.push(fan);

      // Rooftop solar panel array at level 2+
      if (lv >= 2) {
        [-1.0, 1.0].forEach((sx) => {
          const panel = addPart(
            group,
            geoCache.box(1.12, 0.08, 1.25),
            mats.skyBlueAccent,
            sx,
            roofY + 0.46,
            -0.38,
          );
          panel.rotation.x = 0.22;
        });
      }

      // Tall illuminated pylon totem sign at front left
      addPart(group, geoCache.box(0.32, 2.1, 0.32), mats.navyTrim, -1.72, 1.16, 1.72);
      addPart(group, geoCache.box(0.62, 0.46, 0.2), mats.goldMetal, -1.72, 2.08, 1.72);
      break;
    }

    case 'hotel': {
      // Flagship Grand Hotel Resort with porte-cochère, Art-Deco pilasters, infinity pool & crown
      const floors = 4 + lv;
      const towerH = floors * 0.92;
      addPart(group, geoCache.box(4.35, 0.22, 4.35), mats.plazaStone, 0, 0.11, 0);

      // Porte-cochère arrival canopy with gold pillars
      addPart(group, geoCache.box(2.45, 0.16, 1.32), mats.navyTrim, 0, 1.28, 1.56);
      addPart(group, geoCache.box(2.52, 0.08, 1.38), mats.goldMetal, 0, 1.38, 1.56);
      [-0.96, 0.96].forEach((px) => {
        addPart(group, geoCache.cyl(0.11, 0.13, 1.08, 10), mats.goldMetal, px, 0.74, 2.02);
      });

      // Grand marble podium + warm lit lobby
      addPart(group, geoCache.box(3.85, 1.32, 2.85), mats.creamStucco, 0, 0.88, -0.25);
      addPart(group, geoCache.box(2.1, 0.88, 0.14), mats.interiorGlow, 0, 0.66, 1.18, false, false);

      // Champagne-and-glass luxury tower + Art-Deco pilasters
      addPart(group, geoCache.box(2.8, towerH, 2.4), mats.glassFacade, 0, 1.54 + towerH / 2, -0.25);
      [-1.44, 1.44].forEach((px) => {
        addPart(group, geoCache.box(0.3, towerH + 0.38, 1.92), mats.creamStucco, px, 1.54 + towerH / 2, -0.25);
      });

      // Sky-lounge terrace + shimmering rooftop infinity pool
      const roofY = 1.54 + towerH;
      addPart(group, geoCache.box(3.1, 0.24, 2.65), mats.navyTrim, 0, roofY + 0.12, -0.25);
      const pool = addPart(
        group,
        geoCache.box(1.8, 0.12, 1.18),
        mats.fountainWater,
        0,
        roofY + 0.28,
        0.25,
        false,
        true,
      );
      animRefs.pulseParts.push(pool);

      // Gilded Art-Deco crown & rotating crest spire
      addPart(group, geoCache.box(1.55, 0.66, 1.42), mats.goldMetal, 0, roofY + 0.56, -0.58);
      if (lv >= 2) {
        addPart(
          group,
          geoCache.cyl(0.08, 0.22, 1.45 + lv * 0.25, 8),
          mats.goldMetal,
          0,
          roofY + 1.48,
          -0.58,
        );
        const crest = addPart(
          group,
          new THREE.OctahedronGeometry(0.22, 0),
          mats.coinGold,
          0,
          roofY + 2.3 + lv * 0.12,
          -0.58,
          false,
          false,
        );
        animRefs.rotorParts.push(crest);
      }
      break;
    }

    case 'tech_campus': {
      // Twin-Pavilion Innovation Hub with skybridge, solar courtyard & rotating satellite array
      addPart(group, geoCache.box(4.4, 0.2, 4.4), mats.plazaStone, 0, 0.1, 0);
      addPart(group, geoCache.box(3.8, 0.22, 1.3), mats.parkLawn, 0, 0.22, 1.35, false, true);

      const wingH = 2.6 + lv * 0.45;
      // Left & Right sleek glass R&D wings
      addPart(group, geoCache.box(1.5, wingH, 2.85), mats.glassFacade, -1.2, 0.2 + wingH / 2, -0.25);
      addPart(group, geoCache.box(1.5, wingH * 0.88, 2.85), mats.glassFacade, 1.2, 0.2 + (wingH * 0.88) / 2, -0.25);

      // Brushed steel exoskeleton frames
      addPart(group, geoCache.box(1.62, 0.16, 2.98), mats.brushedSteel, -1.2, 0.2 + wingH + 0.08, -0.25);
      addPart(group, geoCache.box(1.62, 0.16, 2.98), mats.brushedSteel, 1.2, 0.2 + wingH * 0.88 + 0.08, -0.25);

      // Elevated glazed skybridge connecting both pavilions
      const bridgeY = 1.65 + lv * 0.15;
      addPart(group, geoCache.box(1.2, 0.68, 1.15), mats.clearGlass, 0, bridgeY, -0.25, true, false);
      addPart(group, geoCache.box(1.28, 0.12, 1.25), mats.skyBlueAccent, 0, bridgeY + 0.38, -0.25);
      addPart(group, geoCache.box(1.28, 0.12, 1.25), mats.navyTrim, 0, bridgeY - 0.38, -0.25);

      // Rooftop solar deck & rotating radar/dish on main wing
      const roofY = 0.2 + wingH + 0.16;
      const dishBase = addPart(group, geoCache.cyl(0.18, 0.25, 0.55, 10), mats.navyTrim, -1.2, roofY + 0.28, -0.3);
      const dish = addPart(group, geoCache.cone(0.52, 0.28, 12), mats.goldMetal, -1.2, roofY + 0.65, -0.3);
      dish.rotation.x = 0.45;
      animRefs.rotorParts.push(dish, dishBase);

      if (lv >= 3) {
        const panel = addPart(group, geoCache.box(1.1, 0.08, 1.4), mats.skyBlueAccent, 1.2, 0.2 + wingH * 0.88 + 0.25, -0.25);
        panel.rotation.x = 0.2;
      }
      break;
    }

    case 'landmark_tower': {
      // Soaring Tapered Gilded Supertall Landmark Spire
      const tier1H = 2.4 + lv * 0.28;
      const tier2H = 2.5 + lv * 0.34;
      const tier3H = 2.1 + lv * 0.38;

      // Grand stepped octagonal plinth & illuminated plaza colonnade
      addPart(group, geoCache.box(4.45, 0.26, 4.45), mats.navyTrim, 0, 0.13, 0);
      addPart(group, geoCache.box(4.15, 0.22, 4.15), mats.plazaStone, 0, 0.34, 0);
      addPart(group, geoCache.cyl(1.9, 2.1, 0.72, 8), mats.interiorGlow, 0, 0.78, 0, false, false);

      // Tier 1: Wide Sapphire-and-Gold Base Tower
      addPart(group, geoCache.cyl(1.58, 1.82, tier1H, 8), mats.glassFacade, 0, 0.45 + tier1H / 2, 0);
      addPart(group, geoCache.cyl(1.66, 1.66, 0.18, 8), mats.goldMetal, 0, 0.45 + tier1H, 0);

      // Tier 2: Mid-rise tapered shaft
      const t2Base = 0.45 + tier1H + 0.09;
      addPart(group, geoCache.cyl(1.12, 1.45, tier2H, 8), mats.glassFacade, 0, t2Base + tier2H / 2, 0);
      addPart(group, geoCache.cyl(1.25, 1.25, 0.24, 16), mats.goldMetal, 0, t2Base + tier2H, 0);

      // Tier 3: Sky Observation Deck & Crown
      const t3Base = t2Base + tier2H + 0.12;
      addPart(group, geoCache.cyl(1.32, 1.18, 0.48, 16), mats.clearGlass, 0, t3Base + 0.24, 0, true, false);
      addPart(group, geoCache.cyl(0.68, 0.98, tier3H, 8), mats.navyTrim, 0, t3Base + 0.48 + tier3H / 2, 0);

      // Gilded Crown Mast + Rotating Gem Beacon
      const spireBase = t3Base + 0.48 + tier3H;
      addPart(group, geoCache.cyl(0.08, 0.28, 1.9 + lv * 0.22, 8), mats.goldMetal, 0, spireBase + 0.95, 0);
      const crownGem = addPart(
        group,
        new THREE.OctahedronGeometry(0.32, 0),
        mats.coinGold,
        0,
        spireBase + 2.05 + lv * 0.22,
        0,
        false,
        false,
      );
      animRefs.rotorParts.push(crownGem);
      animRefs.pulseParts.push(crownGem);
      break;
    }
  }

  return { group, animRefs };
}

export interface AnimatedCar {
  mesh: THREE.Group;
  loopRadius: number;
  speed: number;
  progress: number;
  clockwise: boolean;
}

export interface AnimatedCloud {
  mesh: THREE.Group;
  speed: number;
}

export interface CityWorldAnimations {
  cars: AnimatedCar[];
  clouds: AnimatedCloud[];
  waterJet: THREE.Mesh;
  spireOrb: THREE.Mesh;
  nightStars: THREE.Points;
}

/**
 * Builds the complete static & ambiently animated city world:
 * - Expansive meadow terrain
 * - Elevated sidewalk curbs & asphalt avenues with zebra crosswalks
 * - Central Plaza fountain monument
 * - 4 Cardinal landscaped city parks with benches
 * - Instanced multi-tier trees & swan-neck boulevard streetlamps
 * - Composite mini-cars & drifting low-poly clouds + night starfield
 */
export function createCityWorldStatic(
  scene: THREE.Scene,
  geoCache: CityGeometryCache,
  mats: CityMaterials,
  isLowEndMobile: boolean,
): CityWorldAnimations {
  const worldGroup = new THREE.Group();
  worldGroup.name = 'DigivoraCityWorld';

  // 1. Expansive lush meadow ground (210x210) blending into horizon fog
  const meadow = new THREE.Mesh(geoCache.plane(210, 210), mats.grass);
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.05;
  meadow.receiveShadow = true;
  worldGroup.add(meadow);

  // 2. Elevated travertine sidewalk district deck (43.8 x 43.8)
  const citySlab = new THREE.Mesh(geoCache.box(43.8, 0.14, 43.8), mats.sidewalk);
  citySlab.position.y = -0.05;
  citySlab.receiveShadow = true;
  worldGroup.add(citySlab);

  // 3. Asphalt Road Network (sits cleanly at y = 0.028 above sidewalk deck border with curb trim)
  const addRoad = (w: number, l: number, x: number, z: number, rotate90 = false) => {
    const road = new THREE.Mesh(geoCache.box(w, 0.03, l), mats.asphalt);
    road.position.set(x, 0.028, z);
    if (rotate90) road.rotation.y = Math.PI / 2;
    road.receiveShadow = true;
    worldGroup.add(road);
  };

  // Inner loop & cross avenues at ±4.8
  addRoad(2.4, 42.6, -4.8, 0, false);
  addRoad(2.4, 42.6, 4.8, 0, false);
  addRoad(2.4, 42.6, 0, -4.8, true);
  addRoad(2.4, 42.6, 0, 4.8, true);

  // Outer ring boulevard at ±19.4
  addRoad(2.4, 41.4, -19.4, 0, false);
  addRoad(2.4, 41.4, 19.4, 0, false);
  addRoad(2.4, 41.4, 0, -19.4, true);
  addRoad(2.4, 41.4, 0, 19.4, true);

  // Zebra Crosswalk pads at key plaza & boulevard intersections
  const cwGeo = geoCache.plane(2.3, 1.15);
  const crosswalkSpecs: Array<[number, number, number]> = [
    [-4.8, -2.5, 0],
    [4.8, -2.5, 0],
    [-4.8, 2.5, 0],
    [4.8, 2.5, 0],
    [-2.5, -4.8, Math.PI / 2],
    [2.5, -4.8, Math.PI / 2],
    [-2.5, 4.8, Math.PI / 2],
    [2.5, 4.8, Math.PI / 2],
    [-4.8, -17.2, 0],
    [4.8, -17.2, 0],
    [-4.8, 17.2, 0],
    [4.8, 17.2, 0],
  ];
  crosswalkSpecs.forEach(([cx, cz, rot]) => {
    const cw = new THREE.Mesh(cwGeo, mats.crosswalk);
    cw.rotation.x = -Math.PI / 2;
    cw.rotation.z = rot;
    cw.position.set(cx, 0.045, cz);
    cw.receiveShadow = true;
    worldGroup.add(cw);
  });

  // 4. Four Cardinal Landscaped City Parks at (0, ±12.1) and (±12.1, 0)
  const parkCoords = [
    [0, -12.1],
    [0, 12.1],
    [-12.1, 0],
    [12.1, 0],
  ];
  const benchLocations: Array<[number, number, number]> = [];

  for (const [px, pz] of parkCoords) {
    const lawn = new THREE.Mesh(geoCache.box(6.7, 0.08, 6.7), mats.parkLawn);
    lawn.position.set(px, 0.04, pz);
    lawn.receiveShadow = true;
    worldGroup.add(lawn);

    const pathNS = new THREE.Mesh(geoCache.box(1.15, 0.09, 6.7), mats.plazaStone);
    pathNS.position.set(px, 0.046, pz);
    pathNS.receiveShadow = true;
    worldGroup.add(pathNS);

    const pathEW = new THREE.Mesh(geoCache.box(6.7, 0.09, 1.15), mats.plazaStone);
    pathEW.position.set(px, 0.046, pz);
    pathEW.receiveShadow = true;
    worldGroup.add(pathEW);

    // Central park monument planter
    const planter = new THREE.Mesh(geoCache.cyl(0.92, 1.05, 0.28, 12), mats.creamStucco);
    planter.position.set(px, 0.18, pz);
    planter.castShadow = true;
    planter.receiveShadow = true;
    worldGroup.add(planter);

    const flowerBed = new THREE.Mesh(geoCache.cyl(0.76, 0.76, 0.3, 12), mats.emeraldAccent);
    flowerBed.position.set(px, 0.2, pz);
    worldGroup.add(flowerBed);

    benchLocations.push(
      [px - 1.3, pz - 0.85, 0],
      [px + 1.3, pz + 0.85, Math.PI],
    );
  }

  // 5. Central City Plaza
  const plaza = createCentralPlaza(geoCache, mats);
  worldGroup.add(plaza.group);

  // 6. Instanced Park Benches (Street Furniture)
  const benchSeatGeo = geoCache.box(0.88, 0.1, 0.36);
  const benchBackGeo = geoCache.box(0.88, 0.24, 0.08);
  const benchLegGeo = geoCache.box(0.76, 0.16, 0.28);

  const seatInst = new THREE.InstancedMesh(benchSeatGeo, mats.darkTimber, benchLocations.length);
  const backInst = new THREE.InstancedMesh(benchBackGeo, mats.darkTimber, benchLocations.length);
  const legInst = new THREE.InstancedMesh(benchLegGeo, mats.navyTrim, benchLocations.length);
  seatInst.castShadow = !isLowEndMobile;
  backInst.castShadow = !isLowEndMobile;

  const dummy = new THREE.Object3D();
  benchLocations.forEach(([bx, bz, rot], idx) => {
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(1, 1, 1);

    dummy.position.set(bx, 0.24, bz);
    dummy.updateMatrix();
    seatInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(bx, 0.14, bz);
    dummy.updateMatrix();
    legInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(
      bx - Math.sin(rot) * 0.14,
      0.38,
      bz - Math.cos(rot) * 0.14,
    );
    dummy.updateMatrix();
    backInst.setMatrixAt(idx, dummy.matrix);
  });
  seatInst.instanceMatrix.needsUpdate = true;
  backInst.instanceMatrix.needsUpdate = true;
  legInst.instanceMatrix.needsUpdate = true;
  seatInst.computeBoundingSphere();
  backInst.computeBoundingSphere();
  legInst.computeBoundingSphere();
  worldGroup.add(seatInst, backInst, legInst);

  // 7. Instanced 2-Tier Stylized Trees
  const treeLocations: Array<[number, number, number]> = [];
  for (const [px, pz] of parkCoords) {
    treeLocations.push(
      [px - 2.2, pz - 2.2, 0.96],
      [px + 2.2, pz - 2.2, 1.04],
      [px - 2.2, pz + 2.2, 1.0],
      [px + 2.2, pz + 2.2, 0.92],
    );
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      treeLocations.push(
        [sx * 12.1, sz * 12.1, 0.86],
        [sx * 12.1, sz * 6.9, 0.78],
        [sx * 6.9, sz * 12.1, 0.82],
      );
    }
  }
  const perimeterCount = isLowEndMobile ? 64 : 96;
  for (let i = 0; i < perimeterCount; i++) {
    const angle = (i / perimeterCount) * Math.PI * 2;
    const ring = i % 2 === 0 ? 27.5 + (i % 5) * 2.4 : 36 + (i % 7) * 3.2;
    const tx = Math.cos(angle) * ring + Math.sin(i * 3.1) * 2.0;
    const tz = Math.sin(angle) * ring + Math.cos(i * 2.7) * 2.0;
    const scale = 1.05 + ((i * 17) % 32) / 100;
    treeLocations.push([tx, tz, scale]);
  }

  const trunkGeo = geoCache.cyl(0.13, 0.2, 1.05, 7);
  const trunkMat = mats.darkTimber;
  const canopyGeo1 = new THREE.DodecahedronGeometry(0.84, 1);
  const canopyGeo2 = new THREE.DodecahedronGeometry(0.56, 1);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeLocations.length);
  const canopyInst1 = new THREE.InstancedMesh(canopyGeo1, canopyMat, treeLocations.length);
  const canopyInst2 = new THREE.InstancedMesh(canopyGeo2, canopyMat, treeLocations.length);
  trunkInst.castShadow = true;
  canopyInst1.castShadow = true;
  canopyInst1.receiveShadow = true;
  canopyInst2.castShadow = !isLowEndMobile;

  const color = new THREE.Color();
  const foliagePalette = [0x2d7a4a, 0x3b8f56, 0x4ca363, 0x266c41];

  treeLocations.forEach(([tx, tz, s], idx) => {
    dummy.position.set(tx, 0.52 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, (idx * 1.1) % (Math.PI * 2), 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 1.38 * s, tz);
    dummy.scale.set(s * 1.05, s * 1.12, s * 1.05);
    dummy.updateMatrix();
    canopyInst1.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx + 0.16 * s, 2.02 * s, tz - 0.1 * s);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    canopyInst2.setMatrixAt(idx, dummy.matrix);

    color.setHex(foliagePalette[idx % foliagePalette.length]);
    canopyInst1.setColorAt(idx, color);
    color.offsetHSL(0, 0, 0.04);
    canopyInst2.setColorAt(idx, color);
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst1.instanceMatrix.needsUpdate = true;
  canopyInst2.instanceMatrix.needsUpdate = true;
  if (canopyInst1.instanceColor) canopyInst1.instanceColor.needsUpdate = true;
  if (canopyInst2.instanceColor) canopyInst2.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst1.computeBoundingSphere();
  canopyInst2.computeBoundingSphere();
  worldGroup.add(trunkInst, canopyInst1, canopyInst2);

  // 8. Instanced Boulevard Streetlamps with overhanging arm & lantern globe
  const lampPositions: Array<[number, number, number]> = [];
  [-15, -9, 9, 15].forEach((pos) => {
    lampPositions.push([pos, -3.4, 0], [pos, 3.4, Math.PI], [-3.4, pos, Math.PI / 2], [3.4, pos, -Math.PI / 2]);
  });

  const poleGeo = geoCache.cyl(0.05, 0.09, 1.95, 6);
  const armGeo = geoCache.box(0.08, 0.08, 0.42);
  const bulbGeo = geoCache.sphere(0.14, 8, 8);
  const poleInst = new THREE.InstancedMesh(poleGeo, mats.navyTrim, lampPositions.length);
  const armInst = new THREE.InstancedMesh(armGeo, mats.goldMetal, lampPositions.length);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, mats.lampBulb, lampPositions.length);
  poleInst.castShadow = !isLowEndMobile;

  lampPositions.forEach(([lx, lz, rot], idx) => {
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(1, 1, 1);

    dummy.position.set(lx, 0.97, lz);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    const dx = Math.sin(rot) * 0.2;
    const dz = Math.cos(rot) * 0.2;
    dummy.position.set(lx + dx, 1.92, lz + dz);
    dummy.updateMatrix();
    armInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx + dx * 1.8, 1.85, lz + dz * 1.8);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(idx, dummy.matrix);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  armInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  worldGroup.add(poleInst, armInst, bulbInst);

  // 9. Animated Mini City Vehicles (Sedans, Taxis & Delivery Vans)
  const carColors = [0xd4af37, 0x3b82f6, 0xef4444, 0xf8fafc, 0x10b981, 0xf59e0b, 0x6366f1, 0xe11d48];
  const cars: AnimatedCar[] = [];
  const carCount = isLowEndMobile ? 6 : 8;

  for (let i = 0; i < carCount; i++) {
    const carGroup = new THREE.Group();
    const isVan = i % 3 === 2;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: carColors[i % carColors.length],
      roughness: 0.32,
      metalness: 0.42,
    });

    addPart(carGroup, geoCache.box(0.46, isVan ? 0.32 : 0.2, 0.88), bodyMat, 0, isVan ? 0.24 : 0.18, 0, !isLowEndMobile, false);
    addPart(carGroup, geoCache.box(0.38, 0.18, isVan ? 0.32 : 0.44), mats.clearGlass, 0, isVan ? 0.38 : 0.35, isVan ? 0.18 : -0.04, false, false);
    // Warm glowing headlights
    addPart(carGroup, geoCache.box(0.1, 0.07, 0.04), mats.lampBulb, -0.14, 0.17, 0.45, false, false);
    addPart(carGroup, geoCache.box(0.1, 0.07, 0.04), mats.lampBulb, 0.14, 0.17, 0.45, false, false);

    const wheelGeo = geoCache.cyl(0.09, 0.09, 0.08, 8);
    [
      [-0.23, 0.26],
      [0.23, 0.26],
      [-0.23, -0.26],
      [0.23, -0.26],
    ].forEach(([wx, wz]) => {
      const w = addPart(carGroup, wheelGeo, mats.navyTrim, wx, 0.09, wz, false, false);
      w.rotation.z = Math.PI / 2;
    });

    worldGroup.add(carGroup);
    const onInner = i < carCount / 2;
    cars.push({
      mesh: carGroup,
      loopRadius: onInner ? 4.8 : 19.4,
      speed: onInner ? 0.042 : 0.025,
      progress: (i / carCount) % 1,
      clockwise: i % 2 === 0,
    });
  }

  // 10. Drifting Stylized Low-Poly Clouds high overhead
  const clouds: AnimatedCloud[] = [];
  const cloudCount = isLowEndMobile ? 5 : 8;
  for (let i = 0; i < cloudCount; i++) {
    const cg = new THREE.Group();
    const s = 1.1 + (i % 3) * 0.45;
    addPart(cg, geoCache.sphere(1.6, 8, 7), mats.cloudMat, 0, 0, 0, false, false);
    addPart(cg, geoCache.sphere(1.2, 8, 7), mats.cloudMat, -1.25, -0.25, 0.2, false, false);
    addPart(cg, geoCache.sphere(1.15, 8, 7), mats.cloudMat, 1.3, -0.2, -0.15, false, false);
    cg.scale.set(s * 1.4, s * 0.65, s);
    cg.position.set(-55 + i * 16, 29 + (i % 3) * 3.2, -32 + (i % 4) * 18);
    worldGroup.add(cg);
    clouds.push({
      mesh: cg,
      speed: 0.75 + (i % 3) * 0.35,
    });
  }

  // 11. Subtle Starfield Dome for Nighttime Sky
  const starCount = isLowEndMobile ? 90 : 180;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = (i * 2.39996) % (Math.PI * 2);
    const phi = Math.acos(0.18 + ((i * 0.61803) % 0.78));
    const r = 85;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xfef9c3,
    size: 0.65,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const nightStars = new THREE.Points(starGeo, starMat);
  worldGroup.add(nightStars);

  scene.add(worldGroup);

  return {
    cars,
    clouds,
    waterJet: plaza.waterJet,
    spireOrb: plaza.spireOrb,
    nightStars,
  };
}
