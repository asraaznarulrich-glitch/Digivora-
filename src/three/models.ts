import * as THREE from 'three';
import { DISTRICT_CENTERS, PROPERTY_BY_TYPE } from '../data/catalog';
import { ConstructionStage, DistrictId, PropertyCustomization, PropertyType } from '../types/game';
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
      g.computeBoundingBox();
      this.cache.set(key, g);
    }
    return g;
  }

  public cyl(rt: number, rb: number, h: number, seg = 10): THREE.BufferGeometry {
    const key = `c:${rt.toFixed(3)}:${rb.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    let g = this.cache.get(key);
    if (!g) {
      g = new THREE.CylinderGeometry(rt, rb, h, seg);
      g.computeBoundingBox();
      this.cache.set(key, g);
    }
    return g;
  }

  public cone(r: number, h: number, seg = 8): THREE.BufferGeometry {
    const key = `n:${r.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    let g = this.cache.get(key);
    if (!g) {
      g = new THREE.ConeGeometry(r, h, seg);
      g.computeBoundingBox();
      this.cache.set(key, g);
    }
    return g;
  }

  public sphere(r: number, wSeg = 10, hSeg = 8): THREE.BufferGeometry {
    const key = `s:${r.toFixed(3)}:${wSeg}:${hSeg}`;
    let g = this.cache.get(key);
    if (!g) {
      g = new THREE.SphereGeometry(r, wSeg, hSeg);
      g.computeBoundingBox();
      this.cache.set(key, g);
    }
    return g;
  }

  public plane(w: number, h: number): THREE.BufferGeometry {
    const key = `p:${w.toFixed(3)}:${h.toFixed(3)}`;
    let g = this.cache.get(key);
    if (!g) {
      g = new THREE.PlaneGeometry(w, h);
      g.computeBoundingBox();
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

function addStagePart(
  group: THREE.Group,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  stage: ConstructionStage,
  floorFrac = 0,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = addPart(group, geo, mat, x, y, z, castShadow, receiveShadow);
  if (!geo.boundingBox) geo.computeBoundingBox();
  const halfH = geo.boundingBox ? (geo.boundingBox.max.y - geo.boundingBox.min.y) * 0.5 : 0.25;
  mesh.userData.buildStage = stage;
  mesh.userData.floorFrac = floorFrac;
  mesh.userData.origY = y;
  mesh.userData.halfH = halfH;
  return mesh;
}

function addContactShadow(
  group: THREE.Group,
  geoCache: CityGeometryCache,
  mats: CityMaterials,
  wSize = 4.2,
  dSize = 4.2,
): void {
  const shadow = new THREE.Mesh(geoCache.plane(wSize, dSize), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  shadow.renderOrder = 1;
  group.add(shadow);
}

export function createCentralPlaza(
  geoCache: CityGeometryCache,
  mats: CityMaterials,
): { group: THREE.Group; waterJet: THREE.Mesh; spireOrb: THREE.Mesh } {
  const group = new THREE.Group();
  group.name = 'CentralCityPlaza';

  addPart(group, geoCache.box(7.2, 0.08, 7.2), mats.navyTrim, 0, 0.04, 0, false, true);
  addPart(group, geoCache.box(6.95, 0.14, 6.95), mats.plazaStone, 0, 0.11, 0, false, true);

  [
    [-2.5, -2.5],
    [2.5, -2.5],
    [-2.5, 2.5],
    [2.5, 2.5],
  ].forEach(([px, pz]) => {
    addPart(group, geoCache.box(1.1, 0.22, 1.1), mats.creamStucco, px, 0.27, pz);
    addPart(group, geoCache.box(0.85, 0.26, 0.85), mats.parkLawn, px, 0.3, pz, false, true);
  });

  addPart(group, geoCache.cyl(2.1, 2.25, 0.38, 16), mats.creamStucco, 0, 0.37, 0);
  addPart(group, geoCache.cyl(1.86, 1.86, 0.08, 20), mats.fountainWater, 0, 0.51, 0, false, true);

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

  addPart(group, geoCache.cyl(0.58, 0.78, 1.0, 12), mats.slateRoof, 0, 0.85, 0);
  addPart(group, geoCache.cyl(1.02, 0.45, 0.26, 16), mats.creamStucco, 0, 1.38, 0);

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
 * Interactive real estate parcel pad with corner bollards, FOR SALE parcel post sign,
 * blueprint snap grid overlay, and live footprint validity indicator.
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
  forSaleSign: THREE.Group;
  gridMesh: THREE.Mesh;
  footprintMesh: THREE.Mesh;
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

  const gridMesh = new THREE.Mesh(geoCache.plane(4.32, 4.32), mats.plotGridMat);
  gridMesh.rotation.x = -Math.PI / 2;
  gridMesh.position.y = 0.09;
  gridMesh.renderOrder = 2;
  gridMesh.visible = false;
  group.add(gridMesh);

  const footprintMesh = new THREE.Mesh(geoCache.box(1, 0.06, 1), mats.footprintValidMat);
  footprintMesh.position.y = 0.11;
  footprintMesh.renderOrder = 3;
  footprintMesh.visible = false;
  group.add(footprintMesh);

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

  // Real estate "LAND FOR SALE" corner signpost
  const forSaleSign = new THREE.Group();
  addPart(forSaleSign, geoCache.cyl(0.05, 0.06, 0.9, 8), mats.navyTrim, -1.5, 0.5, 1.5);
  addPart(forSaleSign, geoCache.box(0.86, 0.44, 0.08), mats.forSaleSignMat, -1.5, 0.85, 1.5);
  addPart(forSaleSign, geoCache.box(0.92, 0.07, 0.1), mats.goldMetal, -1.5, 1.09, 1.5);
  forSaleSign.rotation.y = Math.PI / 8;
  group.add(forSaleSign);

  const hitMesh = new THREE.Mesh(
    geoCache.box(4.8, 4.5, 4.8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 2.25;
  hitMesh.layers.set(1);
  hitMesh.userData.plotId = plotId;
  group.add(hitMesh);

  return { group, hitMesh, padMesh, borderMesh, forSaleSign, gridMesh, footprintMesh };
}

export interface ConstructionRigRefs {
  group: THREE.Group;
  craneRoot: THREE.Group;
  jibPivot: THREE.Group;
  foundationPad: THREE.Mesh;
}

export function createConstructionRig(
  geoCache: CityGeometryCache,
  mats: CityMaterials,
): ConstructionRigRefs {
  const group = new THREE.Group();
  group.visible = false;

  const foundationPad = addPart(
    group,
    geoCache.box(1, 0.12, 1),
    mats.concreteFoundationMat,
    0,
    0.06,
    0,
    false,
    true,
  );

  const craneRoot = new THREE.Group();
  craneRoot.position.set(-1.55, 0, -1.55);
  group.add(craneRoot);

  // Concrete crane base & yellow steel mast
  addPart(craneRoot, geoCache.box(0.55, 0.24, 0.55), mats.concreteFoundationMat, 0, 0.12, 0);
  addPart(craneRoot, geoCache.box(0.16, 4.4, 0.16), mats.craneYellowMat, 0, 2.32, 0);

  const jibPivot = new THREE.Group();
  jibPivot.position.set(0, 4.55, 0);
  craneRoot.add(jibPivot);

  // Slewing cab, horizontal boom, counterweight & hanging hook cable
  addPart(jibPivot, geoCache.box(0.32, 0.28, 0.32), mats.navyTrim, 0, 0.14, 0);
  addPart(jibPivot, geoCache.box(3.15, 0.14, 0.14), mats.craneYellowMat, 0.95, 0.18, 0);
  addPart(jibPivot, geoCache.box(0.55, 0.28, 0.24), mats.slateRoof, -0.78, 0.18, 0);
  addPart(jibPivot, geoCache.cyl(0.025, 0.025, 1.15, 6), mats.brushedSteel, 1.85, -0.45, 0, false, false);
  addPart(jibPivot, geoCache.box(0.16, 0.16, 0.16), mats.goldMetal, 1.85, -1.04, 0, false, false);

  return { group, craneRoot, jibPivot, foundationPad };
}

export interface BuildingAnimRefs {
  rotorParts: THREE.Object3D[];
  pulseParts: THREE.Object3D[];
}

function addFacadeAccentRibs(
  group: THREE.Group,
  geoCache: CityGeometryCache,
  mats: CityMaterials,
  facadeStyle: FacadeStyleId,
  accentMat: THREE.Material,
  w: number,
  d: number,
  h: number,
  centerY: number,
  zOffset = 0,
  stage: ConstructionStage = 'finishing',
) {
  if (facadeStyle === 'classic_brick') {
    [-w * 0.48, w * 0.48].forEach((px) => {
      addStagePart(group, geoCache.box(0.16, h + 0.04, d + 0.06), accentMat, px, centerY, zOffset, stage);
    });
  } else if (facadeStyle === 'timber_nordic') {
    const count = 4;
    for (let i = 0; i < count; i++) {
      const fx = -w * 0.36 + (i / (count - 1)) * (w * 0.72);
      addStagePart(
        group,
        geoCache.box(0.08, h * 0.94, 0.08),
        mats.nordicTimber,
        fx,
        centerY,
        zOffset + d * 0.5 + 0.04,
        stage,
        0,
        false,
        false,
      );
    }
  } else if (facadeStyle === 'art_deco') {
    [-w * 0.48, 0, w * 0.48].forEach((px) => {
      addStagePart(
        group,
        geoCache.box(0.14, h + 0.2, 0.12),
        mats.goldMetal,
        px,
        centerY + 0.06,
        zOffset + d * 0.5 + 0.05,
        stage,
      );
    });
  } else {
    // modern_glass horizontal mullion bands
    addStagePart(
      group,
      geoCache.box(w + 0.08, 0.07, d + 0.08),
      accentMat,
      0,
      centerY + h * 0.48,
      zOffset,
      stage,
      0,
      false,
      false,
    );
  }
}

type FacadeStyleId = PropertyCustomization['facadeStyle'];

/**
 * Generates customized, stage-tagged 3D architectural models for all 7 real estate
 * property classes, updating immediately when widthScale, depthScale, floors,
 * heightScale, colorTheme, facadeStyle, or finishTier change.
 */
export function createPropertyMesh(
  type: PropertyType,
  custom: PropertyCustomization,
  geoCache: CityGeometryCache,
  mats: CityMaterials,
): { group: THREE.Group; animRefs: BuildingAnimRefs } {
  const group = new THREE.Group();
  group.name = `Property_${type}`;
  const animRefs: BuildingAnimRefs = { rotorParts: [], pulseParts: [] };

  const cat = PROPERTY_BY_TYPE[type];
  const w = custom.widthScale;
  const d = custom.depthScale;
  const floors = Math.max(cat.minFloors, Math.min(cat.maxFloors, Math.round(custom.floors)));
  const fh = custom.heightScale;

  const isExec = custom.finishTier === 'executive' || custom.finishTier === 'luxury';
  const isLux = custom.finishTier === 'luxury';

  const wallMat = mats.getCustomWallMat(custom.colorTheme, custom.facadeStyle);
  const trimMat = mats.getCustomTrimMat(custom.colorTheme);
  const windowMat =
    custom.facadeStyle === 'modern_glass' || custom.facadeStyle === 'art_deco'
      ? mats.glassFacade
      : mats.warmFacade;
  const accentMat = isLux
    ? mats.goldMetal
    : custom.facadeStyle === 'timber_nordic'
      ? mats.nordicTimber
      : custom.facadeStyle === 'art_deco'
        ? mats.goldMetal
        : trimMat;

  const footW = cat.baseFootprintW * w;
  const footD = cat.baseFootprintD * d;
  addContactShadow(group, geoCache, mats, footW * 1.15, footD * 1.15);

  switch (type) {
    case 'house': {
      const floorH = 0.72 * fh;
      const bodyW = footW * 0.86;
      const bodyD = footD * 0.84;

      // Stage 1: Foundation slab & patio apron
      addStagePart(group, geoCache.box(footW, 0.16, footD), mats.concreteFoundationMat, 0, 0.08, 0, 'foundation');

      // Stage 2: Ground Floor living room + entry + side garage
      addStagePart(group, geoCache.box(bodyW, floorH, bodyD), wallMat, -footW * 0.08, 0.16 + floorH * 0.5, -0.08, 'ground_floor');
      addStagePart(group, geoCache.box(bodyW * 0.66, floorH * 0.62, 0.1), custom.facadeStyle === 'modern_glass' ? mats.clearGlass : windowMat, -footW * 0.08, 0.16 + floorH * 0.52, -0.08 + bodyD * 0.5 + 0.02, 'ground_floor', 0, false, false);
      addStagePart(group, geoCache.box(0.58 * w, 0.56 * fh, 0.12), mats.interiorGlow, -footW * 0.08, 0.16 + 0.28 * fh, -0.08 + bodyD * 0.5 + 0.03, 'ground_floor', 0, false, false);
      addStagePart(group, geoCache.box(0.75 * w, floorH * 0.9, bodyD * 0.68), wallMat, footW * 0.36, 0.16 + floorH * 0.45, 0.06, 'ground_floor');
      addStagePart(group, geoCache.box(0.54 * w, floorH * 0.65, 0.08), mats.brushedSteel, footW * 0.36, 0.16 + floorH * 0.36, 0.06 + bodyD * 0.34 + 0.02, 'ground_floor');

      // Stage 3: Upper Floors (when floors >= 2)
      let currentY = 0.16 + floorH;
      for (let f = 1; f < floors; f++) {
        const frac = f / Math.max(1, floors - 1);
        const uW = bodyW * (f === 1 ? 0.94 : 0.84);
        const uD = bodyD * (f === 1 ? 0.92 : 0.84);
        addStagePart(group, geoCache.box(uW, floorH, uD), wallMat, -footW * 0.08, currentY + floorH * 0.5, -0.08, 'upper_floors', frac);
        addStagePart(group, geoCache.box(uW * 0.7, floorH * 0.62, 0.1), windowMat, -footW * 0.08, currentY + floorH * 0.52, -0.08 + uD * 0.5 + 0.02, 'upper_floors', frac, false, false);
        addStagePart(group, geoCache.box(uW + 0.1, 0.07, uD + 0.1), trimMat, -footW * 0.08, currentY + 0.035, -0.08, 'upper_floors', frac);
        currentY += floorH;
      }

      // Stage 4: Roof (flat cantilevered vs pitched gable)
      if (custom.facadeStyle === 'modern_glass') {
        addStagePart(group, geoCache.box(bodyW + 0.32, 0.16, bodyD + 0.32), trimMat, -footW * 0.08, currentY + 0.08, -0.08, 'roof');
      } else {
        const roof = addStagePart(
          group,
          geoCache.cone(Math.max(bodyW, bodyD) * 0.68, 0.72 * Math.min(1.25, fh), 4),
          isExec ? mats.slateRoof : mats.terracotta,
          -footW * 0.08,
          currentY + 0.36 * Math.min(1.25, fh),
          -0.08,
          'roof',
        );
        roof.rotation.y = Math.PI / 4;
      }

      // Stage 5: Finishing touches (canopy, architectural ribs, solar deck, pool)
      addStagePart(group, geoCache.box(1.1 * w, 0.1, 0.52 * d), accentMat, -footW * 0.08, 0.16 + floorH * 0.78, -0.08 + bodyD * 0.5 + 0.24, 'finishing');
      addFacadeAccentRibs(group, geoCache, mats, custom.facadeStyle, accentMat, bodyW, bodyD, currentY - 0.16, 0.16 + (currentY - 0.16) * 0.5, -0.08, 'finishing');

      if (isExec) {
        const solar = addStagePart(group, geoCache.box(0.65 * w, 0.07, 0.65 * d), mats.skyBlueAccent, footW * 0.36, 0.16 + floorH * 0.94, 0.06, 'finishing');
        solar.rotation.x = 0.18;
      }
      if (isLux) {
        addStagePart(group, geoCache.box(1.15 * w, 0.09, 0.58 * d), mats.fountainWater, -0.15 * w, 0.18, footD * 0.42, 'finishing', 0, false, true);
        addStagePart(group, geoCache.box(1.28 * w, 0.12, 0.68 * d), mats.goldMetal, -0.15 * w, 0.15, footD * 0.42, 'finishing', 0, false, true);
      }
      break;
    }

    case 'duplex': {
      const floorH = 0.76 * fh;
      const unitW = footW * 0.45;
      const unitD = footD * 0.86;

      // Stage 1: Foundation slab
      addStagePart(group, geoCache.box(footW, 0.18, footD), mats.concreteFoundationMat, 0, 0.09, 0, 'foundation');

      // Stage 2: Ground floor twin units
      [-footW * 0.26, footW * 0.26].forEach((ux) => {
        addStagePart(group, geoCache.box(unitW, floorH, unitD), wallMat, ux, 0.18 + floorH * 0.5, -0.06, 'ground_floor');
        addStagePart(group, geoCache.box(unitW * 0.72, floorH * 0.65, 0.1), windowMat, ux, 0.18 + floorH * 0.54, -0.06 + unitD * 0.5 + 0.02, 'ground_floor', 0, false, false);
        addStagePart(group, geoCache.box(0.45 * w, 0.56 * fh, 0.12), mats.interiorGlow, ux, 0.18 + 0.28 * fh, -0.06 + unitD * 0.5 + 0.03, 'ground_floor', 0, false, false);
      });
      addStagePart(group, geoCache.box(0.22, floorH + 0.06, unitD + 0.14), accentMat, 0, 0.18 + floorH * 0.5, -0.06, 'ground_floor');

      // Stage 3: Upper floors
      let currentY = 0.18 + floorH;
      for (let f = 1; f < floors; f++) {
        const frac = f / Math.max(1, floors - 1);
        [-footW * 0.26, footW * 0.26].forEach((ux) => {
          addStagePart(group, geoCache.box(unitW, floorH, unitD), wallMat, ux, currentY + floorH * 0.5, -0.06, 'upper_floors', frac);
          addStagePart(group, geoCache.box(unitW * 0.74, floorH * 0.64, 0.1), windowMat, ux, currentY + floorH * 0.52, -0.06 + unitD * 0.5 + 0.02, 'upper_floors', frac, false, false);
        });
        addStagePart(group, geoCache.box(0.22, floorH + 0.04, unitD + 0.14), accentMat, 0, currentY + floorH * 0.5, -0.06, 'upper_floors', frac);
        currentY += floorH;
      }

      // Stage 4: Roof terrace
      addStagePart(group, geoCache.box(footW * 0.96, 0.18, unitD + 0.22), trimMat, 0, currentY + 0.09, -0.06, 'roof');

      // Stage 5: Finishing balconies, planters & gold crown
      [-footW * 0.26, footW * 0.26].forEach((ux) => {
        addStagePart(group, geoCache.box(unitW * 0.68, 0.09, 0.34), accentMat, ux, 0.18 + floorH, -0.06 + unitD * 0.5 + 0.16, 'finishing');
        if (isExec) {
          addStagePart(group, geoCache.box(unitW * 0.6, 0.26, 0.6 * d), mats.emeraldAccent, ux, currentY + 0.28, -0.06, 'finishing');
        }
      });
      if (isLux) {
        addStagePart(group, geoCache.box(footW * 0.96, 0.12, 0.14), mats.goldMetal, 0, currentY + 0.22, -0.06 + unitD * 0.5, 'finishing');
      }
      break;
    }

    case 'villa': {
      const floorH = 0.8 * fh;

      // Stage 1: Resort stone podium
      addStagePart(group, geoCache.box(footW, 0.18, footD), mats.plazaStone, 0, 0.09, 0, 'foundation');

      // Stage 2: L-shaped Ground Floor Pavilion
      addStagePart(group, geoCache.box(footW * 0.88, floorH, footD * 0.42), wallMat, 0, 0.18 + floorH * 0.5, -footD * 0.24, 'ground_floor');
      addStagePart(group, geoCache.box(footW * 0.36, floorH, footD * 0.62), wallMat, -footW * 0.26, 0.18 + floorH * 0.5, footD * 0.08, 'ground_floor');
      addStagePart(group, geoCache.box(footW * 0.6, floorH * 0.65, 0.1), windowMat, 0.1 * w, 0.18 + floorH * 0.5, -footD * 0.03, 'ground_floor', 0, false, false);

      // Stage 3: Cantilevered Upper Suites (when floors >= 2)
      let currentY = 0.18 + floorH;
      for (let f = 1; f < floors; f++) {
        const frac = f / Math.max(1, floors - 1);
        const uW = footW * (f === 1 ? 0.74 : 0.58);
        const uD = footD * (f === 1 ? 0.48 : 0.4);
        addStagePart(group, geoCache.box(uW, floorH * 0.92, uD), wallMat, footW * 0.08, currentY + floorH * 0.46, -footD * 0.14, 'upper_floors', frac);
        addStagePart(group, geoCache.box(uW * 0.82, floorH * 0.62, uD + 0.06), windowMat, footW * 0.08, currentY + floorH * 0.48, -footD * 0.14, 'upper_floors', frac, false, false);
        addStagePart(group, geoCache.box(uW + 0.16, 0.11, uD + 0.16), trimMat, footW * 0.08, currentY + 0.055, -footD * 0.14, 'upper_floors', frac);
        currentY += floorH * 0.92;
      }

      // Stage 4: Cantilevered flat resort roof slab
      addStagePart(group, geoCache.box(footW * 0.82, 0.14, footD * 0.52), accentMat, footW * 0.06, currentY + 0.07, -footD * 0.14, 'roof');

      // Stage 5: Courtyard pool, timber pergola, greenery & brass trim
      const pool = addStagePart(
        group,
        geoCache.box(footW * 0.46, 0.14, footD * 0.36),
        mats.fountainWater,
        footW * 0.18,
        0.2,
        footD * 0.24,
        'finishing',
        0,
        false,
        true,
      );
      if (isLux) animRefs.pulseParts.push(pool);

      addStagePart(group, geoCache.box(footW * 0.42, 0.09, footD * 0.3), mats.nordicTimber, footW * 0.18, 0.18 + floorH + 0.06, -footD * 0.02, 'finishing');
      if (isExec) {
        addStagePart(group, geoCache.box(footW * 0.28, 0.24, footD * 0.22), mats.emeraldAccent, -footW * 0.26, 0.18 + floorH + 0.12, footD * 0.22, 'finishing');
      }
      if (isLux) {
        addStagePart(group, geoCache.box(footW * 0.55, 0.08, 0.1), mats.goldMetal, footW * 0.08, currentY + 0.2, footD * 0.12, 'finishing');
      }
      break;
    }

    case 'apartment': {
      const floorH = 0.68 * fh;
      const towerW = footW * 0.88;
      const towerD = footD * 0.84;

      // Stage 1: Foundation slab
      addStagePart(group, geoCache.box(footW, 0.2, footD), mats.concreteFoundationMat, 0, 0.1, 0, 'foundation');

      // Stage 2: Ground lobby podium & entrance
      const lobbyH = Math.max(0.75, floorH * 1.1);
      addStagePart(group, geoCache.box(footW * 0.94, lobbyH, footD * 0.9), trimMat, 0, 0.2 + lobbyH * 0.5, 0, 'ground_floor');
      addStagePart(group, geoCache.box(footW * 0.42, lobbyH * 0.7, 0.14), mats.interiorGlow, 0, 0.2 + lobbyH * 0.42, footD * 0.45 + 0.02, 'ground_floor', 0, false, false);

      // Stage 3: Stacked residential condo stories (2..6)
      let currentY = 0.2 + lobbyH;
      const upperCount = Math.max(1, floors - 1);
      for (let f = 0; f < upperCount; f++) {
        const frac = (f + 1) / upperCount;
        addStagePart(group, geoCache.box(towerW, floorH, towerD), wallMat, 0, currentY + floorH * 0.5, 0, 'upper_floors', frac);
        addStagePart(group, geoCache.box(towerW * 0.82, floorH * 0.72, towerD + 0.06), windowMat, 0, currentY + floorH * 0.5, 0, 'upper_floors', frac, false, false);
        addStagePart(group, geoCache.box(towerW + 0.1, 0.06, towerD + 0.1), trimMat, 0, currentY + floorH - 0.03, 0, 'upper_floors', frac);
        currentY += floorH;
      }

      // Stage 4: Roof cornice & penthouse terrace
      addStagePart(group, geoCache.box(towerW + 0.18, 0.18, towerD + 0.18), mats.slateRoof, 0, currentY + 0.09, 0, 'roof');

      // Stage 5: Entry canopy, staggered glass balconies & architectural facade ribs
      addStagePart(group, geoCache.box(footW * 0.54, 0.1, 0.55), accentMat, 0, 0.2 + lobbyH + 0.02, footD * 0.45 + 0.22, 'finishing');
      for (let f = 0; f < upperCount; f++) {
        const y = 0.2 + lobbyH + f * floorH + 0.12;
        const bx = f % 2 === 0 ? -towerW * 0.24 : towerW * 0.24;
        addStagePart(group, geoCache.box(towerW * 0.36, 0.09, 0.38), mats.creamStucco, bx, y, towerD * 0.5 + 0.18, 'finishing');
        addStagePart(group, geoCache.box(towerW * 0.36, 0.2, 0.06), mats.clearGlass, bx, y + 0.14, towerD * 0.5 + 0.35, 'finishing', 0, false, false);
      }
      addFacadeAccentRibs(group, geoCache, mats, custom.facadeStyle, accentMat, towerW, towerD, upperCount * floorH, 0.2 + lobbyH + upperCount * floorH * 0.5, 0, 'finishing');

      if (isExec) {
        addStagePart(group, geoCache.box(towerW * 0.62, 0.42, towerD * 0.58), wallMat, 0, currentY + 0.39, 0, 'finishing');
        addStagePart(group, geoCache.box(towerW * 0.68, 0.1, towerD * 0.64), isLux ? mats.goldMetal : mats.emeraldAccent, 0, currentY + 0.64, 0, 'finishing');
      }
      break;
    }

    case 'office': {
      const floorH = 0.72 * fh;
      const towerW = footW * 0.82;
      const towerD = footD * 0.82;

      // Stage 1: Structural plaza foundation
      addStagePart(group, geoCache.box(footW, 0.24, footD), mats.concreteFoundationMat, 0, 0.12, 0, 'foundation');

      // Stage 2: Glazed ground atrium
      const atriumH = Math.max(0.88, floorH * 1.2);
      addStagePart(group, geoCache.box(footW * 0.9, atriumH, footD * 0.9), mats.clearGlass, 0, 0.24 + atriumH * 0.5, 0, 'ground_floor', 0, true, false);
      addStagePart(group, geoCache.box(footW * 0.56, atriumH * 0.72, footD * 0.56), mats.interiorGlow, 0, 0.24 + atriumH * 0.42, 0, 'ground_floor', 0, false, false);
      addStagePart(group, geoCache.box(footW * 0.95, 0.14, footD * 0.95), trimMat, 0, 0.24 + atriumH + 0.07, 0, 'ground_floor');

      // Stage 3: Stacked corporate office floors (3..8)
      let currentY = 0.24 + atriumH + 0.14;
      const upperCount = Math.max(2, floors - 1);
      for (let f = 0; f < upperCount; f++) {
        const frac = (f + 1) / upperCount;
        addStagePart(group, geoCache.box(towerW, floorH, towerD), windowMat, 0, currentY + floorH * 0.5, 0, 'upper_floors', frac);
        addStagePart(group, geoCache.box(towerW + 0.1, 0.09, towerD + 0.1), wallMat, 0, currentY + floorH - 0.045, 0, 'upper_floors', frac);
        currentY += floorH;
      }

      // Stage 4: Mechanical penthouse & roof deck
      addStagePart(group, geoCache.box(towerW * 0.74, 0.48, towerD * 0.74), trimMat, 0, currentY + 0.24, 0, 'roof');
      addStagePart(group, geoCache.box(towerW * 0.48, 0.22, towerD * 0.48), accentMat, 0, currentY + 0.59, 0, 'roof');

      // Stage 5: Full-height structural corner fins, architectural ribs & beacon spire
      const towerHeight = currentY - (0.24 + atriumH + 0.14);
      const towerMidY = 0.24 + atriumH + 0.14 + towerHeight * 0.5;
      [
        [-towerW * 0.5, -towerD * 0.5],
        [towerW * 0.5, -towerD * 0.5],
        [-towerW * 0.5, towerD * 0.5],
        [towerW * 0.5, towerD * 0.5],
      ].forEach(([fx, fz]) => {
        addStagePart(group, geoCache.box(0.2, towerHeight + 0.24, 0.2), accentMat, fx, towerMidY, fz, 'finishing');
      });
      addFacadeAccentRibs(group, geoCache, mats, custom.facadeStyle, accentMat, towerW, towerD, towerHeight, towerMidY, 0, 'finishing');

      if (isExec) {
        addStagePart(group, geoCache.cyl(0.05, 0.13, 1.35, 8), accentMat, 0, currentY + 1.35, 0, 'finishing');
        if (isLux) {
          const beacon = addStagePart(group, geoCache.sphere(0.17, 10, 8), mats.lampBulb, 0, currentY + 2.1, 0, 'finishing', 0, false, false);
          animRefs.pulseParts.push(beacon);
        }
      }
      break;
    }

    case 'shopping_center': {
      const floorH = 0.96 * fh;
      const hallW = footW * 0.9;
      const hallD = footD * 0.74;

      // Stage 1: Retail parking apron & foundation
      addStagePart(group, geoCache.box(footW, 0.16, footD), mats.concreteFoundationMat, 0, 0.08, 0, 'foundation');

      // Stage 2: Ground anchor hall & storefront atrium
      addStagePart(group, geoCache.box(hallW, floorH, hallD), wallMat, 0, 0.16 + floorH * 0.5, -footD * 0.08, 'ground_floor');
      addStagePart(group, geoCache.box(hallW * 0.55, floorH * 0.85, 0.58), mats.clearGlass, 0, 0.16 + floorH * 0.44, -footD * 0.08 + hallD * 0.5 + 0.22, 'ground_floor', 0, true, false);
      addStagePart(group, geoCache.box(hallW * 0.46, floorH * 0.65, 0.14), mats.interiorGlow, 0, 0.16 + floorH * 0.36, -footD * 0.08 + hallD * 0.5 + 0.04, 'ground_floor', 0, false, false);

      // Stage 3: Upper mall deck / cinema mezzanine levels (when floors >= 2)
      let currentY = 0.16 + floorH;
      for (let f = 1; f < floors; f++) {
        const frac = f / Math.max(1, floors - 1);
        const uW = hallW * 0.92;
        const uD = hallD * 0.9;
        addStagePart(group, geoCache.box(uW, floorH * 0.86, uD), wallMat, 0, currentY + floorH * 0.43, -footD * 0.08, 'upper_floors', frac);
        addStagePart(group, geoCache.box(uW * 0.78, floorH * 0.48, uD + 0.06), windowMat, 0, currentY + floorH * 0.45, -footD * 0.08, 'upper_floors', frac, false, false);
        currentY += floorH * 0.86;
      }

      // Stage 4: Fascia trim & vaulted skylight roof bays
      addStagePart(group, geoCache.box(hallW + 0.14, 0.24, hallD + 0.12), trimMat, 0, currentY - 0.1, -footD * 0.08, 'roof');
      [-hallW * 0.28, 0, hallW * 0.28].forEach((rx) => {
        addStagePart(group, geoCache.box(hallW * 0.2, 0.32, hallD * 0.86), mats.slateRoof, rx, currentY + 0.16, -footD * 0.08, 'roof');
      });

      // Stage 5: Canopy, pylon totem sign, HVAC rotors & solar arrays
      addStagePart(group, geoCache.box(hallW * 0.62, 0.12, 0.82), accentMat, 0, 0.16 + floorH * 0.94, -footD * 0.08 + hallD * 0.5 + 0.28, 'finishing');
      const fan = addStagePart(group, geoCache.box(0.5, 0.06, 0.12), mats.navyTrim, 0, currentY + 0.36, -footD * 0.18, 'finishing', 0, false, false);
      animRefs.rotorParts.push(fan);

      addStagePart(group, geoCache.box(0.28, 1.9, 0.28), trimMat, -footW * 0.4, 1.08, footD * 0.4, 'finishing');
      addStagePart(group, geoCache.box(0.58, 0.42, 0.18), accentMat, -footW * 0.4, 1.92, footD * 0.4, 'finishing');

      if (isExec) {
        [-hallW * 0.25, hallW * 0.25].forEach((sx) => {
          const panel = addStagePart(group, geoCache.box(hallW * 0.24, 0.07, hallD * 0.36), mats.skyBlueAccent, sx, currentY + 0.4, -footD * 0.08, 'finishing');
          panel.rotation.x = 0.22;
        });
      }
      if (isLux) {
        addStagePart(group, geoCache.box(hallW * 0.44, 0.42, hallD * 0.48), mats.clearGlass, 0, currentY + 0.36, -footD * 0.08, 'finishing', 0, false, false);
      }
      break;
    }

    case 'hotel': {
      const floorH = 0.72 * fh;
      const towerW = footW * 0.76;
      const towerD = footD * 0.68;

      // Stage 1: Plaza resort foundation
      addStagePart(group, geoCache.box(footW, 0.2, footD), mats.concreteFoundationMat, 0, 0.1, 0, 'foundation');

      // Stage 2: Grand Lobby Podium & Porte-Cochère columns
      const lobbyH = Math.max(0.95, floorH * 1.25);
      addStagePart(group, geoCache.box(footW * 0.92, lobbyH, footD * 0.68), wallMat, 0, 0.2 + lobbyH * 0.5, -footD * 0.06, 'ground_floor');
      addStagePart(group, geoCache.box(footW * 0.52, lobbyH * 0.68, 0.14), mats.interiorGlow, 0, 0.2 + lobbyH * 0.42, footD * 0.28 + 0.02, 'ground_floor', 0, false, false);
      addStagePart(group, geoCache.box(footW * 0.62, 0.14, 1.02), trimMat, 0, 0.2 + lobbyH * 0.85, footD * 0.36, 'ground_floor');
      [-footW * 0.24, footW * 0.24].forEach((px) => {
        addStagePart(group, geoCache.cyl(0.1, 0.12, lobbyH * 0.78, 10), accentMat, px, 0.2 + lobbyH * 0.39, footD * 0.44, 'ground_floor');
      });

      // Stage 3: Guestroom tower tiers (3..9 floors)
      let currentY = 0.2 + lobbyH;
      const upperCount = Math.max(2, floors - 1);
      for (let f = 0; f < upperCount; f++) {
        const frac = (f + 1) / upperCount;
        addStagePart(group, geoCache.box(towerW, floorH, towerD), windowMat, 0, currentY + floorH * 0.5, -footD * 0.06, 'upper_floors', frac);
        addStagePart(group, geoCache.box(towerW + 0.12, 0.07, towerD + 0.12), trimMat, 0, currentY + floorH - 0.035, -footD * 0.06, 'upper_floors', frac);
        currentY += floorH;
      }

      // Stage 4: Crown parapet & sky lounge roof
      addStagePart(group, geoCache.box(towerW + 0.26, 0.22, towerD + 0.24), trimMat, 0, currentY + 0.11, -footD * 0.06, 'roof');
      addStagePart(group, geoCache.box(towerW * 0.55, 0.52, towerD * 0.55), accentMat, 0, currentY + 0.48, -footD * 0.12, 'roof');

      // Stage 5: Wing piers, porte-cochère gold lip, rooftop infinity pool & rotating crest
      const towerHeight = upperCount * floorH;
      const towerMidY = 0.2 + lobbyH + towerHeight * 0.5;
      [-towerW * 0.5, towerW * 0.5].forEach((px) => {
        addStagePart(group, geoCache.box(0.26, towerHeight + 0.3, towerD * 0.78), wallMat, px, towerMidY, -footD * 0.06, 'finishing');
      });
      addFacadeAccentRibs(group, geoCache, mats, custom.facadeStyle, accentMat, towerW, towerD, towerHeight, towerMidY, -footD * 0.06, 'finishing');
      addStagePart(group, geoCache.box(footW * 0.65, 0.08, 1.08), accentMat, 0, 0.2 + lobbyH * 0.94, footD * 0.36, 'finishing');

      if (isExec) {
        const pool = addStagePart(
          group,
          geoCache.box(towerW * 0.64, 0.11, towerD * 0.42),
          mats.fountainWater,
          0,
          currentY + 0.26,
          footD * 0.08,
          'finishing',
          0,
          false,
          true,
        );
        animRefs.pulseParts.push(pool);
      }

      if (isLux) {
        addStagePart(group, geoCache.cyl(0.08, 0.2, 1.55, 8), mats.goldMetal, 0, currentY + 1.48, -footD * 0.12, 'finishing');
        const crest = addStagePart(
          group,
          new THREE.OctahedronGeometry(0.22, 0),
          mats.coinGold,
          0,
          currentY + 2.38,
          -footD * 0.12,
          'finishing',
          0,
          false,
          false,
        );
        animRefs.rotorParts.push(crest);
      }
      break;
    }
  }

  return { group, animRefs };
}

export interface AnimatedCar {
  mesh: THREE.Group;
  routeType: 'inner_loop' | 'mid_loop' | 'west_avenue' | 'east_avenue';
  loopRadius: number;
  speed: number;
  progress: number;
  clockwise: boolean;
}

export interface AnimatedCloud {
  mesh: THREE.Group;
  speed: number;
}

export interface AnimatedPedestrian {
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  progress: number;
  speed: number;
  forward: boolean;
  phaseOffset: number;
  zoneGroup: 'plaza' | 'commercial' | 'touristic' | 'residential';
}

export interface DistrictTotemRuntime {
  districtId: DistrictId;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  beaconOrb: THREE.Mesh;
  ringMesh: THREE.Mesh;
  accentMat: THREE.MeshStandardMaterial;
}

export interface CityWorldAnimations {
  cars: AnimatedCar[];
  clouds: AnimatedCloud[];
  waterJet: THREE.Mesh;
  spireOrb: THREE.Mesh;
  nightStars: THREE.Points;
  pedestrians: AnimatedPedestrian[];
  pedLegsInst: THREE.InstancedMesh;
  pedTorsoInst: THREE.InstancedMesh;
  pedHeadInst: THREE.InstancedMesh;
  districtTotems: Record<DistrictId, DistrictTotemRuntime>;
  clickableDistrictMeshes: THREE.Mesh[];
  rainLines: THREE.LineSegments;
  rainPositions: Float32Array;
  rainMaxCount: number;
  rainSplashInst: THREE.InstancedMesh;
  rainSplashPositions: Array<{ x: number; z: number; phase: number }>;
}

export function createCityWorldStatic(
  scene: THREE.Scene,
  geoCache: CityGeometryCache,
  mats: CityMaterials,
  isLowEndMobile: boolean,
): CityWorldAnimations {
  const worldGroup = new THREE.Group();
  worldGroup.name = 'DigivoraCityWorld';

  const meadow = new THREE.Mesh(geoCache.plane(210, 210), mats.grass);
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.05;
  meadow.receiveShadow = true;
  worldGroup.add(meadow);

  const citySlab = new THREE.Mesh(geoCache.box(59.2, 0.14, 44.4), mats.sidewalk);
  citySlab.position.y = -0.05;
  citySlab.receiveShadow = true;
  worldGroup.add(citySlab);

  const addRoad = (w: number, l: number, x: number, z: number, rotate90 = false) => {
    const road = new THREE.Mesh(geoCache.box(w, 0.03, l), mats.asphalt);
    road.position.set(x, 0.028, z);
    if (rotate90) road.rotation.y = Math.PI / 2;
    road.receiveShadow = true;
    worldGroup.add(road);
  };

  addRoad(2.4, 42.6, -4.8, 0, false);
  addRoad(2.4, 42.6, 4.8, 0, false);
  addRoad(2.4, 57.6, 0, -4.8, true);
  addRoad(2.4, 57.6, 0, 4.8, true);

  addRoad(2.4, 41.4, -19.4, 0, false);
  addRoad(2.4, 41.4, 19.4, 0, false);
  addRoad(2.4, 57.6, 0, -19.4, true);
  addRoad(2.4, 57.6, 0, 19.4, true);

  // Outer West Industrial & East Touristic boulevard extensions
  addRoad(2.4, 41.4, -28.0, 0, false);
  addRoad(2.4, 41.4, 28.0, 0, false);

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
    [-19.4, -2.5, 0],
    [19.4, -2.5, 0],
    [-19.4, 2.5, 0],
    [19.4, 2.5, 0],
  ];
  crosswalkSpecs.forEach(([cx, cz, rot]) => {
    const cw = new THREE.Mesh(cwGeo, mats.crosswalk);
    cw.rotation.x = -Math.PI / 2;
    cw.rotation.z = rot;
    cw.position.set(cx, 0.045, cz);
    cw.receiveShadow = true;
    worldGroup.add(cw);
  });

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

    const planter = new THREE.Mesh(geoCache.cyl(0.92, 1.05, 0.28, 12), mats.creamStucco);
    planter.position.set(px, 0.18, pz);
    planter.castShadow = true;
    planter.receiveShadow = true;
    worldGroup.add(planter);

    const flowerBed = new THREE.Mesh(geoCache.cyl(0.76, 0.76, 0.3, 12), mats.emeraldAccent);
    flowerBed.position.set(px, 0.2, pz);
    worldGroup.add(flowerBed);

    benchLocations.push(
      [px - 1.35, pz - 0.9, 0],
      [px + 1.35, pz + 0.9, Math.PI],
    );
  }

  // --- NON-BUILDABLE NEIGHBORHOOD SHOPS, GREEN SPACES & DISTRICT LANDMARKS ---
  const addNeighborhoodShop = (
    x: number,
    z: number,
    rotY: number,
    w: number,
    h: number,
    d: number,
    wallMat: THREE.Material,
    awningMat: THREE.Material,
  ) => {
    const sg = new THREE.Group();
    addPart(sg, geoCache.box(w + 0.3, 0.14, d + 0.3), mats.plazaStone, 0, 0.07, 0, false, true);
    addPart(sg, geoCache.box(w, h, d), wallMat, 0, 0.14 + h * 0.5, 0, true, true);
    addPart(sg, geoCache.box(w + 0.14, 0.14, d + 0.14), mats.navyTrim, 0, 0.14 + h + 0.07, 0, true, true);
    // Illuminated shopfront glass + striped awning
    addPart(sg, geoCache.box(w * 0.72, h * 0.45, 0.06), mats.interiorGlow, 0, 0.14 + h * 0.3, d * 0.5 + 0.02, false, false);
    const awning = addPart(sg, geoCache.box(w * 0.86, 0.08, 0.58), awningMat, 0, 0.14 + h * 0.62, d * 0.5 + 0.25, true, false);
    awning.rotation.x = 0.26;
    // Outdoor cafe bistro table
    addPart(sg, geoCache.cyl(0.24, 0.24, 0.05, 8), mats.creamStucco, w * 0.24, 0.52, d * 0.5 + 0.46, false, false);
    addPart(sg, geoCache.cyl(0.04, 0.05, 0.42, 6), mats.navyTrim, w * 0.24, 0.29, d * 0.5 + 0.46, false, false);
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;
    worldGroup.add(sg);
  };

  // East Commercial Boutique Promenade at (24.4, 0) & (24.4, -15.0)
  const eastPlaza = new THREE.Mesh(geoCache.box(5.2, 0.08, 6.2), mats.plazaStone);
  eastPlaza.position.set(24.4, 0.04, 0);
  eastPlaza.receiveShadow = true;
  worldGroup.add(eastPlaza);
  addNeighborhoodShop(23.7, -1.6, Math.PI / 2, 1.9, 1.35, 1.4, mats.creamStucco, mats.shopAwningRed);
  addNeighborhoodShop(24.9, 1.5, -Math.PI / 2, 2.0, 1.65, 1.45, mats.warmBrick, mats.shopAwningBlue);
  const eastCornerGreen = new THREE.Mesh(geoCache.box(5.2, 0.08, 5.2), mats.parkLawn);
  eastCornerGreen.position.set(24.4, 0.04, -15.0);
  eastCornerGreen.receiveShadow = true;
  worldGroup.add(eastCornerGreen);
  addNeighborhoodShop(24.4, -15.0, 0, 2.4, 1.45, 1.6, mats.creamStucco, mats.shopAwningAmber);

  // South Touristic Riviera Pergola & Waterfront Lounge at (24.4, 15.0)
  const rivieraDeck = new THREE.Mesh(geoCache.box(5.2, 0.08, 5.4), mats.plazaStone);
  rivieraDeck.position.set(24.4, 0.04, 15.0);
  rivieraDeck.receiveShadow = true;
  worldGroup.add(rivieraDeck);
  const rivieraPool = new THREE.Mesh(geoCache.box(2.4, 0.14, 1.6), mats.fountainWater);
  rivieraPool.position.set(24.4, 0.11, 15.5);
  worldGroup.add(rivieraPool);
  addNeighborhoodShop(24.4, 13.5, 0, 2.3, 1.25, 1.25, mats.creamStucco, mats.shopAwningBlue);

  // North Residential Pocket Park Gazebo at (0, -12.1)
  const gazeboGroup = new THREE.Group();
  addPart(gazeboGroup, geoCache.cyl(0.95, 1.0, 0.12, 8), mats.nordicTimber, 0, 0.34, 0, false, true);
  [0, 1, 2, 3].forEach((ci) => {
    const a = (ci * Math.PI) / 2 + Math.PI / 4;
    addPart(gazeboGroup, geoCache.cyl(0.05, 0.06, 1.1, 6), mats.creamStucco, Math.cos(a) * 0.72, 0.92, Math.sin(a) * 0.72, true, false);
  });
  addPart(gazeboGroup, geoCache.cone(1.18, 0.65, 8), mats.terracotta, 0, 1.76, 0, true, false);
  gazeboGroup.position.set(1.75, 0, -13.6);
  worldGroup.add(gazeboGroup);

  // West Industrial Logistics Yard & Eco-Buffers at (-24.4, 0), (-24.4, -15), (-24.4, 15)
  const westYard = new THREE.Mesh(geoCache.box(5.2, 0.08, 6.2), mats.plazaStone);
  westYard.position.set(-24.4, 0.04, 0);
  westYard.receiveShadow = true;
  worldGroup.add(westYard);
  const depotGroup = new THREE.Group();
  addPart(depotGroup, geoCache.box(2.6, 1.45, 2.2), mats.brushedSteel, 0, 0.78, -0.9, true, true);
  addPart(depotGroup, geoCache.box(2.74, 0.18, 2.34), mats.navyTrim, 0, 1.56, -0.9, true, false);
  addPart(depotGroup, geoCache.box(1.1, 0.58, 0.65), mats.shopAwningAmber, -0.8, 0.37, 1.4, true, true);
  addPart(depotGroup, geoCache.box(1.1, 0.58, 0.65), mats.emeraldAccent, 0.6, 0.37, 1.4, true, true);
  addPart(depotGroup, geoCache.box(1.1, 0.58, 0.65), mats.skyBlueAccent, -0.1, 0.95, 1.4, true, false);
  depotGroup.position.set(-24.4, 0, 0);
  worldGroup.add(depotGroup);

  const westNorthPark = new THREE.Mesh(geoCache.box(5.0, 0.08, 5.0), mats.parkLawn);
  westNorthPark.position.set(-24.4, 0.04, -15.0);
  westNorthPark.receiveShadow = true;
  worldGroup.add(westNorthPark);

  const westSouthPark = new THREE.Mesh(geoCache.box(5.0, 0.08, 5.0), mats.parkLawn);
  westSouthPark.position.set(-24.4, 0.04, 15.0);
  westSouthPark.receiveShadow = true;
  worldGroup.add(westSouthPark);

  // 4 Street Bus Shelters along boulevard edges
  const shelterSpots: Array<[number, number, number]> = [
    [-12.1, -3.15, 0],
    [12.1, 3.15, Math.PI],
    [-3.15, 12.1, -Math.PI / 2],
    [3.15, -12.1, Math.PI / 2],
  ];
  shelterSpots.forEach(([sx, sz, rot]) => {
    const sh = new THREE.Group();
    addPart(sh, geoCache.box(1.35, 0.06, 0.55), mats.navyTrim, 0, 0.95, 0, true, false);
    addPart(sh, geoCache.box(1.25, 0.85, 0.06), mats.clearGlass, 0, 0.48, -0.22, false, false);
    addPart(sh, geoCache.box(0.06, 0.9, 0.06), mats.brushedSteel, -0.58, 0.48, -0.22, false, false);
    addPart(sh, geoCache.box(0.06, 0.9, 0.06), mats.brushedSteel, 0.58, 0.48, -0.22, false, false);
    addPart(sh, geoCache.box(0.9, 0.1, 0.25), mats.darkTimber, 0, 0.26, 0.05, false, false);
    sh.position.set(sx, 0.06, sz);
    sh.rotation.y = rot;
    worldGroup.add(sh);
  });

  // 4 Interactive Clickable 3D District Totems (Layer 1)
  const districtTotems = {} as Record<DistrictId, DistrictTotemRuntime>;
  const clickableDistrictMeshes: THREE.Mesh[] = [];
  (Object.keys(DISTRICT_CENTERS) as DistrictId[]).forEach((did) => {
    const cfg = DISTRICT_CENTERS[did];
    const tg = new THREE.Group();
    tg.position.set(cfg.totemX, 0.04, cfg.totemZ);

    const accentMat = new THREE.MeshStandardMaterial({
      color: cfg.accentHex,
      emissive: cfg.accentHex,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.35,
    });

    addPart(tg, geoCache.cyl(0.64, 0.74, 0.24, 12), mats.plazaStone, 0, 0.12, 0, true, true);
    addPart(tg, geoCache.cyl(0.14, 0.2, 1.55, 8), mats.navyTrim, 0, 0.95, 0, true, false);
    const ringMesh = addPart(tg, new THREE.TorusGeometry(0.46, 0.055, 8, 20), accentMat, 0, 1.85, 0, false, false);
    const beaconOrb = addPart(tg, new THREE.OctahedronGeometry(0.3, 0), accentMat, 0, 2.28, 0, false, false);

    const hitMesh = new THREE.Mesh(
      geoCache.cyl(0.88, 0.88, 2.9, 10),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitMesh.position.set(0, 1.45, 0);
    hitMesh.layers.set(1);
    hitMesh.userData.districtId = did;
    tg.add(hitMesh);

    worldGroup.add(tg);
    clickableDistrictMeshes.push(hitMesh);
    districtTotems[did] = {
      districtId: did,
      group: tg,
      hitMesh,
      beaconOrb,
      ringMesh,
      accentMat,
    };
  });

  const plaza = createCentralPlaza(geoCache, mats);
  worldGroup.add(plaza.group);

  // Additional park benches on outer green corners
  benchLocations.push(
    [22.4, -14.2, Math.PI / 2],
    [22.4, 15.0, Math.PI / 2],
    [-22.6, -15.0, -Math.PI / 2],
    [-22.6, 15.0, -Math.PI / 2],
  );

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

    dummy.position.set(bx - Math.sin(rot) * 0.14, 0.38, bz - Math.cos(rot) * 0.14);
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

  // Rich Foliage & Blossom Trees
  const treeLocations: Array<[number, number, number, boolean]> = [];
  for (const [px, pz] of parkCoords) {
    const isBlossomPark = pz > 0; // South Riviera blossom accents
    treeLocations.push(
      [px - 2.2, pz - 2.2, 0.96, isBlossomPark],
      [px + 2.2, pz - 2.2, 1.04, false],
      [px - 2.2, pz + 2.2, 1.0, false],
      [px + 2.2, pz + 2.2, 0.92, isBlossomPark],
    );
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      treeLocations.push(
        [sx * 12.1, sz * 12.1, 0.86, false],
        [sx * 12.1, sz * 6.9, 0.78, sz > 0],
        [sx * 6.9, sz * 12.1, 0.82, sz > 0],
      );
    }
  }
  // Outer block corner trees
  treeLocations.push(
    [22.4, -16.6, 0.94, false],
    [26.0, -16.6, 0.88, false],
    [22.4, 16.8, 0.96, true],
    [26.0, 16.8, 1.02, true],
    [-22.4, -16.6, 0.95, false],
    [-26.0, -13.4, 0.9, false],
    [-22.4, 16.6, 0.92, false],
    [-26.0, 13.4, 0.88, false],
  );

  const perimeterCount = isLowEndMobile ? 64 : 96;
  for (let i = 0; i < perimeterCount; i++) {
    const angle = (i / perimeterCount) * Math.PI * 2;
    const ring = i % 2 === 0 ? 33.5 + (i % 5) * 2.4 : 41 + (i % 7) * 3.0;
    const tx = Math.cos(angle) * ring + Math.sin(i * 3.1) * 1.8;
    const tz = Math.sin(angle) * ring + Math.cos(i * 2.7) * 1.8;
    const scale = 1.05 + ((i * 17) % 32) / 100;
    treeLocations.push([tx, tz, scale, false]);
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

  treeLocations.forEach(([tx, tz, s, isBlossom], idx) => {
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

    if (isBlossom) {
      color.setHex(0xf472b6);
    } else {
      color.setHex(foliagePalette[idx % foliagePalette.length]);
    }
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

  // Streetlights across inner + outer avenues
  const lampPositions: Array<[number, number, number]> = [];
  [-15, -9, 9, 15].forEach((pos) => {
    lampPositions.push([pos, -3.4, 0], [pos, 3.4, Math.PI], [-3.4, pos, Math.PI / 2], [3.4, pos, -Math.PI / 2]);
  });
  [-12, -6, 6, 12].forEach((pos) => {
    lampPositions.push([-20.8, pos, -Math.PI / 2], [20.8, pos, Math.PI / 2]);
  });
  [-21, -9, 9, 21].forEach((pos) => {
    lampPositions.push([pos, -20.8, 0], [pos, 20.8, Math.PI]);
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

  // Expanded City Traffic (14 vehicles: sedans, taxis, vans & city buses with headlights)
  const carColors = [
    0xd4af37, 0x3b82f6, 0xef4444, 0xf8fafc, 0x10b981, 0xf59e0b, 0x6366f1,
    0xe11d48, 0xfacc15, 0x0ea5e9, 0xf97316, 0x14b8a6, 0xeab308, 0x8b5cf6,
  ];
  const cars: AnimatedCar[] = [];
  const carCount = 14;

  for (let i = 0; i < carCount; i++) {
    const carGroup = new THREE.Group();
    const isBus = i === 4 || i === 11;
    const isVan = !isBus && i % 3 === 2;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: isBus ? 0x0284c7 : carColors[i % carColors.length],
      roughness: 0.32,
      metalness: 0.42,
    });

    const len = isBus ? 1.38 : 0.88;
    const bodyH = isBus ? 0.42 : isVan ? 0.32 : 0.2;
    const bodyY = isBus ? 0.3 : isVan ? 0.24 : 0.18;
    addPart(carGroup, geoCache.box(0.48, bodyH, len), bodyMat, 0, bodyY, 0, !isLowEndMobile, false);

    if (isBus) {
      addPart(carGroup, geoCache.box(0.49, 0.16, 1.15), mats.clearGlass, 0, 0.38, 0.04, false, false);
      addPart(carGroup, geoCache.box(0.44, 0.05, 1.3), mats.creamStucco, 0, 0.53, 0, false, false);
    } else {
      addPart(
        carGroup,
        geoCache.box(0.38, 0.18, isVan ? 0.32 : 0.44),
        mats.clearGlass,
        0,
        isVan ? 0.38 : 0.35,
        isVan ? 0.18 : -0.04,
        false,
        false,
      );
    }

    const headZ = len * 0.5 + 0.02;
    addPart(carGroup, geoCache.box(0.1, 0.07, 0.04), mats.carHeadlightMat, -0.14, 0.18, headZ, false, false);
    addPart(carGroup, geoCache.box(0.1, 0.07, 0.04), mats.carHeadlightMat, 0.14, 0.18, headZ, false, false);

    const wheelGeo = geoCache.cyl(0.09, 0.09, 0.08, 8);
    const wzOff = isBus ? 0.46 : 0.26;
    [
      [-0.24, wzOff],
      [0.24, wzOff],
      [-0.24, -wzOff],
      [0.24, -wzOff],
    ].forEach(([wx, wz]) => {
      const w = addPart(carGroup, wheelGeo, mats.navyTrim, wx, 0.09, wz, false, false);
      w.rotation.z = Math.PI / 2;
    });

    worldGroup.add(carGroup);
    let routeType: AnimatedCar['routeType'] = 'inner_loop';
    let loopRadius = 4.8;
    let speed = 0.042;
    if (i >= 4 && i < 10) {
      routeType = 'mid_loop';
      loopRadius = 19.4;
      speed = isBus ? 0.019 : 0.025;
    } else if (i >= 10 && i < 12) {
      routeType = 'west_avenue';
      loopRadius = 28.0;
      speed = isBus ? 0.036 : 0.048;
    } else if (i >= 12) {
      routeType = 'east_avenue';
      loopRadius = 28.0;
      speed = 0.046;
    }

    cars.push({
      mesh: carGroup,
      routeType,
      loopRadius,
      speed,
      progress: (i / carCount) % 1,
      clockwise: i % 2 === 0,
    });
  }

  // Instanced Walking Pedestrians (Max 48 — 3 InstancedMeshes total)
  const pedestrianRoutes: Array<{
    sx: number;
    sz: number;
    ex: number;
    ez: number;
    zoneGroup: AnimatedPedestrian['zoneGroup'];
  }> = [
    // Plaza & Inner Sidewalks
    { sx: -3.2, sz: -3.4, ex: 3.2, ez: -3.4, zoneGroup: 'plaza' },
    { sx: 3.2, sz: 3.4, ex: -3.2, ez: 3.4, zoneGroup: 'plaza' },
    { sx: -3.4, sz: -3.2, ex: -3.4, ez: 3.2, zoneGroup: 'plaza' },
    { sx: 3.4, sz: 3.2, ex: 3.4, ez: -3.2, zoneGroup: 'plaza' },
    { sx: -2.6, sz: -2.6, ex: 2.6, ez: -2.6, zoneGroup: 'plaza' },
    { sx: -2.6, sz: 2.6, ex: 2.6, ez: 2.6, zoneGroup: 'plaza' },
    { sx: -2.6, sz: -2.6, ex: -2.6, ez: 2.6, zoneGroup: 'plaza' },
    { sx: 2.6, sz: -2.6, ex: 2.6, ez: 2.6, zoneGroup: 'plaza' },
    // East Commercial Zone
    { sx: 9.2, sz: -3.4, ex: 17.5, ez: -3.4, zoneGroup: 'commercial' },
    { sx: 9.2, sz: 3.4, ex: 17.5, ez: 3.4, zoneGroup: 'commercial' },
    { sx: 11.4, sz: -2.8, ex: 11.4, ez: 2.8, zoneGroup: 'commercial' },
    { sx: 12.8, sz: -2.8, ex: 12.8, ez: 2.8, zoneGroup: 'commercial' },
    { sx: 22.8, sz: -2.6, ex: 22.8, ez: 2.6, zoneGroup: 'commercial' },
    { sx: 25.8, sz: -2.6, ex: 25.8, ez: 2.6, zoneGroup: 'commercial' },
    { sx: 22.4, sz: -13.0, ex: 26.2, ez: -13.0, zoneGroup: 'commercial' },
    { sx: 18.0, sz: -17.5, ex: 18.0, ez: -7.0, zoneGroup: 'commercial' },
    // South Touristic Riviera
    { sx: -3.4, sz: 9.2, ex: -3.4, ez: 17.5, zoneGroup: 'touristic' },
    { sx: 3.4, sz: 9.2, ex: 3.4, ez: 17.5, zoneGroup: 'touristic' },
    { sx: -2.8, sz: 11.5, ex: 2.8, ez: 11.5, zoneGroup: 'touristic' },
    { sx: -2.8, sz: 12.7, ex: 2.8, ez: 12.7, zoneGroup: 'touristic' },
    { sx: 22.4, sz: 16.5, ex: 26.4, ez: 16.5, zoneGroup: 'touristic' },
    { sx: 22.2, sz: 12.6, ex: 26.2, ez: 12.6, zoneGroup: 'touristic' },
    { sx: 6.5, sz: 17.8, ex: 17.5, ez: 17.8, zoneGroup: 'touristic' },
    // North Residential Park & Walkways
    { sx: -3.4, sz: -17.5, ex: -3.4, ez: -9.2, zoneGroup: 'residential' },
    { sx: 3.4, sz: -17.5, ex: 3.4, ez: -9.2, zoneGroup: 'residential' },
    { sx: -2.8, sz: -11.5, ex: 2.8, ez: -11.5, zoneGroup: 'residential' },
    { sx: -2.8, sz: -12.7, ex: 2.8, ez: -12.7, zoneGroup: 'residential' },
    { sx: -17.5, sz: -3.4, ex: -9.2, ez: -3.4, zoneGroup: 'residential' },
    { sx: -17.5, sz: 3.4, ex: -9.2, ez: 3.4, zoneGroup: 'residential' },
  ];

  const maxPedestrians = 48;
  const pedestrians: AnimatedPedestrian[] = [];
  const pedLegsGeo = geoCache.box(0.11, 0.22, 0.1);
  const pedTorsoGeo = geoCache.box(0.16, 0.24, 0.12);
  const pedHeadGeo = geoCache.sphere(0.08, 7, 7);

  const pedLegsInst = new THREE.InstancedMesh(pedLegsGeo, mats.navyTrim, maxPedestrians);
  const pedTorsoInst = new THREE.InstancedMesh(pedTorsoGeo, mats.pedBodyMat, maxPedestrians);
  const pedHeadInst = new THREE.InstancedMesh(pedHeadGeo, mats.pedSkinMat, maxPedestrians);
  pedLegsInst.frustumCulled = false;
  pedTorsoInst.frustumCulled = false;
  pedHeadInst.frustumCulled = false;
  pedTorsoInst.castShadow = !isLowEndMobile;

  const shirtColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xec4899, 0x8b5cf6, 0xf8fafc, 0x0ea5e9];
  const skinColors = [0xfde6c4, 0xe8be94, 0xc98f65, 0x8d5524, 0xf3d1b0];

  for (let i = 0; i < maxPedestrians; i++) {
    const route = pedestrianRoutes[i % pedestrianRoutes.length];
    const progress = ((i * 0.37) % 1);
    const forward = i % 2 === 0;
    pedestrians.push({
      startX: route.sx,
      startZ: route.sz,
      endX: route.ex,
      endZ: route.ez,
      progress,
      speed: 0.085 + (i % 5) * 0.014,
      forward,
      phaseOffset: i * 1.3,
      zoneGroup: route.zoneGroup,
    });

    color.setHex(shirtColors[i % shirtColors.length]);
    pedTorsoInst.setColorAt(i, color);
    color.setHex(skinColors[i % skinColors.length]);
    pedHeadInst.setColorAt(i, color);
  }
  if (pedTorsoInst.instanceColor) pedTorsoInst.instanceColor.needsUpdate = true;
  if (pedHeadInst.instanceColor) pedHeadInst.instanceColor.needsUpdate = true;
  worldGroup.add(pedLegsInst, pedTorsoInst, pedHeadInst);

  // Drifting Overhead Clouds (up to 10 clouds, scaled dynamically in weather/quality loop)
  const clouds: AnimatedCloud[] = [];
  const cloudCount = 10;
  for (let i = 0; i < cloudCount; i++) {
    const cg = new THREE.Group();
    const s = 1.15 + (i % 3) * 0.45;
    addPart(cg, geoCache.sphere(1.6, 8, 7), mats.cloudMat, 0, 0, 0, false, false);
    addPart(cg, geoCache.sphere(1.2, 8, 7), mats.cloudMat, -1.25, -0.25, 0.2, false, false);
    addPart(cg, geoCache.sphere(1.15, 8, 7), mats.cloudMat, 1.3, -0.2, -0.15, false, false);
    cg.scale.set(s * 1.4, s * 0.65, s);
    cg.position.set(-55 + i * 13.5, 28.5 + (i % 3) * 3.2, -34 + (i % 5) * 16.5);
    worldGroup.add(cg);
    clouds.push({
      mesh: cg,
      speed: 0.72 + (i % 4) * 0.3,
    });
  }

  // Dynamic Rain LineSegments & Ground Splash Ripples
  const rainMaxCount = isLowEndMobile ? 340 : 680;
  const rainPositions = new Float32Array(rainMaxCount * 6);
  for (let i = 0; i < rainMaxCount; i++) {
    const rx = (Math.random() - 0.5) * 68;
    const ry = Math.random() * 28;
    const rz = (Math.random() - 0.5) * 54;
    rainPositions[i * 6 + 0] = rx;
    rainPositions[i * 6 + 1] = ry;
    rainPositions[i * 6 + 2] = rz;
    rainPositions[i * 6 + 3] = rx - 0.14;
    rainPositions[i * 6 + 4] = ry - 0.85;
    rainPositions[i * 6 + 5] = rz - 0.08;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainLines = new THREE.LineSegments(rainGeo, mats.rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  worldGroup.add(rainLines);

  const splashCount = 44;
  const splashGeo = new THREE.RingGeometry(0.14, 0.22, 12);
  splashGeo.rotateX(-Math.PI / 2);
  const rainSplashInst = new THREE.InstancedMesh(splashGeo, mats.puddleRippleMat, splashCount);
  rainSplashInst.frustumCulled = false;
  rainSplashInst.visible = false;
  const rainSplashPositions: Array<{ x: number; z: number; phase: number }> = [];
  for (let i = 0; i < splashCount; i++) {
    rainSplashPositions.push({
      x: ((i * 19.7) % 52) - 26,
      z: ((i * 13.3) % 40) - 20,
      phase: (i * 0.29) % 1,
    });
  }
  worldGroup.add(rainSplashInst);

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
    pedestrians,
    pedLegsInst,
    pedTorsoInst,
    pedHeadInst,
    districtTotems,
    clickableDistrictMeshes,
    rainLines,
    rainPositions,
    rainMaxCount,
    rainSplashInst,
    rainSplashPositions,
  };
}
