import * as THREE from 'three';
import { BuildingType } from '../types/game';
import { CityMaterials } from './materials';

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

function addContactShadow(group: THREE.Group, mats: CityMaterials, size = 4.6): void {
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mats.contactShadow);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  shadow.renderOrder = 1;
  group.add(shadow);
}

/**
 * Builds the Central City Plaza at (0, 0) with stepped stone plinth,
 * circular tiered fountain, gold clock-spire monument, and 4 corner lanterns.
 */
export function createCentralPlaza(mats: CityMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = 'CentralCityPlaza';

  // Base travertine terrace (7.2 x 7.2)
  addPart(group, new THREE.BoxGeometry(7.0, 0.14, 7.0), mats.plazaStone, 0, 0.07, 0, false, true);
  // Gold perimeter trim curb
  addPart(group, new THREE.BoxGeometry(7.16, 0.08, 7.16), mats.navyTrim, 0, 0.04, 0, false, true);

  // Outer octagonal fountain rim
  addPart(group, new THREE.CylinderGeometry(2.15, 2.3, 0.36, 16), mats.creamStucco, 0, 0.32, 0);
  // Water basin
  addPart(group, new THREE.CylinderGeometry(1.9, 1.9, 0.08, 24), mats.fountainWater, 0, 0.44, 0, false, true);
  // Inner pedestal
  addPart(group, new THREE.CylinderGeometry(0.65, 0.85, 0.9, 12), mats.slateRoof, 0, 0.72, 0);
  // Upper bowl
  addPart(group, new THREE.CylinderGeometry(1.05, 0.45, 0.25, 16), mats.creamStucco, 0, 1.2, 0);
  // Gold monument spire
  addPart(group, new THREE.CylinderGeometry(0.14, 0.32, 2.1, 8), mats.goldMetal, 0, 2.35, 0);
  addPart(group, new THREE.OctahedronGeometry(0.28, 0), mats.goldMetal, 0, 3.6, 0);

  // 4 corner lamp bollards
  const corners = [
    [-2.75, -2.75],
    [2.75, -2.75],
    [-2.75, 2.75],
    [2.75, 2.75],
  ];
  for (const [cx, cz] of corners) {
    addPart(group, new THREE.CylinderGeometry(0.12, 0.16, 0.9, 8), mats.navyTrim, cx, 0.59, cz);
    addPart(group, new THREE.SphereGeometry(0.18, 12, 10), mats.coinGold, cx, 1.12, cz, false, false);
  }

  return group;
}

/**
 * Builds a single interactive empty plot pad with corner survey posts.
 */
export function createPlotPad(plotId: string, mats: CityMaterials): {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  padMesh: THREE.Mesh;
  borderMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = `Plot_${plotId}`;

  // Recessed concrete pad
  const padGeo = new THREE.BoxGeometry(4.6, 0.08, 4.6);
  const padMesh = new THREE.Mesh(padGeo, mats.plotBase);
  padMesh.position.y = 0.04;
  padMesh.receiveShadow = true;
  group.add(padMesh);

  // Subtle gold/navy border frame
  const borderGeo = new THREE.BoxGeometry(4.76, 0.05, 4.76);
  const borderMesh = new THREE.Mesh(borderGeo, mats.navyTrim);
  borderMesh.position.y = 0.025;
  borderMesh.receiveShadow = true;
  group.add(borderMesh);

  // 4 corner markers
  const markerGeo = new THREE.BoxGeometry(0.2, 0.22, 0.2);
  [
    [-2.2, -2.2],
    [2.2, -2.2],
    [-2.2, 2.2],
    [2.2, 2.2],
  ].forEach(([mx, mz]) => {
    const m = new THREE.Mesh(markerGeo, mats.goldMetal);
    m.position.set(mx, 0.15, mz);
    m.castShadow = true;
    group.add(m);
  });

  // Invisible raycast proxy box covering plot footprint + generous vertical height
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 3.5, 4.8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.75;
  hitMesh.layers.set(1);
  hitMesh.userData.plotId = plotId;
  group.add(hitMesh);

  return { group, hitMesh, padMesh, borderMesh };
}

/**
 * Generates a composite 5-12 part procedural 3D building group
 * whose vertical massing & luxury details scale up cleanly with upgrade level (1..5).
 */
export function createBuildingMesh(
  type: BuildingType,
  level: number,
  mats: CityMaterials,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `Building_${type}_Lv${level}`;
  addContactShadow(group, mats, 4.5);

  const clampedLevel = Math.max(1, Math.min(5, level));

  switch (type) {
    case 'shop': {
      // 1. Stone storefront plinth
      addPart(group, new THREE.BoxGeometry(3.6, 0.2, 3.4), mats.sidewalk, 0, 0.1, 0);
      // 2. Main boutique body
      const bodyH = 1.65 + (clampedLevel >= 3 ? 0.55 : 0);
      addPart(group, new THREE.BoxGeometry(3.2, bodyH, 2.8), mats.creamStucco, 0, 0.2 + bodyH / 2, -0.15);
      // 3. Large front display glass
      addPart(group, new THREE.BoxGeometry(2.3, 0.95, 0.12), mats.clearGlass, 0, 0.8, 1.25, false, false);
      // 4. Navy & Gold cantilevered awning
      addPart(group, new THREE.BoxGeometry(3.35, 0.14, 0.85), mats.navyTrim, 0, 1.42, 1.5);
      addPart(group, new THREE.BoxGeometry(3.38, 0.06, 0.12), mats.goldMetal, 0, 1.38, 1.92);
      // 5. Parapet roof coping
      addPart(group, new THREE.BoxGeometry(3.36, 0.16, 2.96), mats.slateRoof, 0, 0.2 + bodyH + 0.08, -0.15);
      // 6. Rooftop HVAC unit
      addPart(group, new THREE.BoxGeometry(0.75, 0.36, 0.65), mats.brushedSteel, -0.8, 0.2 + bodyH + 0.32, -0.5);
      // 7. Front signage board (upgrades to gold crest at lv 2+)
      addPart(
        group,
        new THREE.BoxGeometry(1.9, 0.38, 0.14),
        clampedLevel >= 2 ? mats.goldMetal : mats.terracotta,
        0,
        0.2 + bodyH + 0.32,
        1.15,
      );
      if (clampedLevel >= 4) {
        addPart(group, new THREE.BoxGeometry(2.8, 0.42, 2.2), mats.warmFacade, 0, 0.2 + bodyH + 0.38, -0.2);
        addPart(group, new THREE.BoxGeometry(2.96, 0.1, 2.36), mats.goldMetal, 0, 0.2 + bodyH + 0.62, -0.2);
      }
      break;
    }

    case 'residential': {
      const floors = 2 + clampedLevel; // 3 to 7 stories visual height
      const towerH = floors * 0.72;
      // 1. Podium base
      addPart(group, new THREE.BoxGeometry(3.8, 0.26, 3.6), mats.sidewalk, 0, 0.13, 0);
      // 2. Ground lobby with canopy
      addPart(group, new THREE.BoxGeometry(3.3, 0.8, 3.0), mats.navyTrim, 0, 0.66, 0);
      addPart(group, new THREE.BoxGeometry(1.6, 0.1, 0.7), mats.goldMetal, 0, 1.05, 1.75);
      // 3. Main residential tower
      addPart(group, new THREE.BoxGeometry(3.15, towerH, 2.85), mats.warmFacade, 0, 1.06 + towerH / 2, 0);
      // 4. Alternating protruding balconies
      for (let f = 0; f < Math.min(floors, 4); f++) {
        const y = 1.45 + f * 0.82;
        addPart(group, new THREE.BoxGeometry(1.15, 0.12, 0.48), mats.creamStucco, f % 2 === 0 ? -0.75 : 0.75, y, 1.55);
        addPart(group, new THREE.BoxGeometry(1.15, 0.22, 0.06), mats.clearGlass, f % 2 === 0 ? -0.75 : 0.75, y + 0.15, 1.77, false, false);
      }
      // 5. Roof crown & garden pergola
      addPart(group, new THREE.BoxGeometry(3.3, 0.18, 3.0), mats.slateRoof, 0, 1.06 + towerH + 0.09, 0);
      if (clampedLevel >= 3) {
        addPart(group, new THREE.BoxGeometry(1.9, 0.52, 1.7), mats.creamStucco, 0, 1.06 + towerH + 0.44, 0);
        addPart(group, new THREE.BoxGeometry(2.05, 0.1, 1.85), mats.emeraldAccent, 0, 1.06 + towerH + 0.73, 0);
      }
      break;
    }

    case 'restaurant': {
      // 1. Stone dining terrace apron
      addPart(group, new THREE.BoxGeometry(4.1, 0.18, 4.1), mats.plazaStone, 0, 0.09, 0);
      // 2. Main bistro hall
      const hallH = 1.85 + (clampedLevel >= 4 ? 0.55 : 0);
      addPart(group, new THREE.BoxGeometry(3.1, hallH, 2.5), mats.warmBrick, 0, 0.18 + hallH / 2, -0.45);
      // 3. Arched glass storefront bay
      addPart(group, new THREE.BoxGeometry(2.4, 1.2, 0.18), mats.clearGlass, 0, 0.85, 0.84, false, false);
      // 4. Striped gold & terracotta patio awning
      addPart(group, new THREE.BoxGeometry(3.2, 0.14, 1.05), mats.terracotta, 0, 1.52, 1.25);
      // 5. Pitched mansard roof + gold trim
      addPart(group, new THREE.ConeGeometry(2.35, 1.05, 4), mats.slateRoof, 0, 0.18 + hallH + 0.52, -0.45);
      group.children[group.children.length - 1].rotation.y = Math.PI / 4;
      // 6. Outdoor bistro patio umbrellas (2x)
      [-1.0, 1.0].forEach((ux) => {
        addPart(group, new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), mats.brushedSteel, ux, 0.68, 1.45);
        addPart(
          group,
          new THREE.ConeGeometry(0.62, 0.28, 8),
          clampedLevel >= 2 ? mats.goldMetal : mats.creamStucco,
          ux,
          1.22,
          1.45,
        );
      });
      // 7. Rooftop lantern cupola at level 3+
      if (clampedLevel >= 3) {
        addPart(group, new THREE.CylinderGeometry(0.35, 0.45, 0.45, 8), mats.goldMetal, 0, 0.18 + hallH + 1.15, -0.45);
      }
      break;
    }

    case 'office': {
      const floors = 3 + clampedLevel;
      const towerH = floors * 0.85;
      // 1. Granite podium
      addPart(group, new THREE.BoxGeometry(4.0, 0.28, 4.0), mats.slateRoof, 0, 0.14, 0);
      // 2. Double-height glass atrium lobby
      addPart(group, new THREE.BoxGeometry(3.5, 1.05, 3.5), mats.clearGlass, 0, 0.8, 0, true, false);
      addPart(group, new THREE.BoxGeometry(3.62, 0.12, 3.62), mats.navyTrim, 0, 1.36, 0);
      // 3. Sleek curtain wall tower
      addPart(group, new THREE.BoxGeometry(3.05, towerH, 3.05), mats.glassFacade, 0, 1.42 + towerH / 2, 0);
      // 4. Vertical structural gold/navy architectural fins on 4 corners
      const finH = towerH + 0.35;
      [
        [-1.52, -1.52],
        [1.52, -1.52],
        [-1.52, 1.52],
        [1.52, 1.52],
      ].forEach(([fx, fz]) => {
        addPart(
          group,
          new THREE.BoxGeometry(0.24, finH, 0.24),
          clampedLevel >= 3 ? mats.goldMetal : mats.brushedSteel,
          fx,
          1.42 + towerH / 2,
          fz,
        );
      });
      // 5. Stepped mechanical penthouse + spire
      addPart(group, new THREE.BoxGeometry(2.1, 0.55, 2.1), mats.navyTrim, 0, 1.42 + towerH + 0.27, 0);
      if (clampedLevel >= 2) {
        addPart(group, new THREE.CylinderGeometry(0.06, 0.14, 1.5 + clampedLevel * 0.25, 8), mats.goldMetal, 0, 1.42 + towerH + 1.25, 0);
      }
      break;
    }

    case 'supermarket': {
      // 1. Wide paved parking/shopping apron
      addPart(group, new THREE.BoxGeometry(4.3, 0.16, 4.3), mats.sidewalk, 0, 0.08, 0);
      // 2. Main wide-span retail hall
      const hallH = 1.7 + (clampedLevel >= 3 ? 0.35 : 0);
      addPart(group, new THREE.BoxGeometry(3.9, hallH, 3.1), mats.creamStucco, 0, 0.16 + hallH / 2, -0.35);
      // 3. Emerald & gold fascia band
      addPart(group, new THREE.BoxGeometry(3.98, 0.32, 3.18), mats.emeraldAccent, 0, 0.16 + hallH - 0.18, -0.35);
      // 4. Grand glass entrance vestibule
      addPart(group, new THREE.BoxGeometry(2.1, 1.2, 0.7), mats.clearGlass, 0, 0.76, 1.45, true, false);
      addPart(group, new THREE.BoxGeometry(2.4, 0.14, 0.95), mats.goldMetal, 0, 1.42, 1.5);
      // 5. Curved/vaulted roof ribs (3 parallel ribs)
      [-1.1, 0, 1.1].forEach((rx) => {
        addPart(group, new THREE.BoxGeometry(0.75, 0.38, 2.8), mats.slateRoof, rx, 0.16 + hallH + 0.18, -0.35);
      });
      // 6. Rooftop solar panels at level 2+
      if (clampedLevel >= 2) {
        [-0.95, 0.95].forEach((sx) => {
          const panel = addPart(group, new THREE.BoxGeometry(1.1, 0.08, 1.3), mats.skyBlueAccent, sx, 0.16 + hallH + 0.45, -0.35);
          panel.rotation.x = 0.22;
        });
      }
      // 7. Illuminated pylon sign at front corner
      addPart(group, new THREE.BoxGeometry(0.32, 1.9, 0.32), mats.navyTrim, -1.7, 1.1, 1.7);
      addPart(group, new THREE.BoxGeometry(0.55, 0.42, 0.18), mats.goldMetal, -1.7, 1.95, 1.7);
      break;
    }

    case 'hotel': {
      const floors = 4 + clampedLevel;
      const towerH = floors * 0.9;
      // 1. Marble arrival plaza
      addPart(group, new THREE.BoxGeometry(4.3, 0.22, 4.3), mats.plazaStone, 0, 0.11, 0);
      // 2. Grand Porte-Cochère driveway canopy
      addPart(group, new THREE.BoxGeometry(2.4, 0.16, 1.3), mats.navyTrim, 0, 1.25, 1.55);
      addPart(group, new THREE.BoxGeometry(2.48, 0.08, 1.36), mats.goldMetal, 0, 1.35, 1.55);
      [-0.95, 0.95].forEach((px) => {
        addPart(group, new THREE.CylinderGeometry(0.11, 0.13, 1.05, 10), mats.goldMetal, px, 0.72, 2.0);
      });
      // 3. Symmetrical twin-wing podium
      addPart(group, new THREE.BoxGeometry(3.8, 1.3, 2.8), mats.creamStucco, 0, 0.87, -0.25);
      // 4. Soaring champagne-and-glass luxury tower
      addPart(group, new THREE.BoxGeometry(2.75, towerH, 2.35), mats.glassFacade, 0, 1.52 + towerH / 2, -0.25);
      // 5. Side Art-Deco vertical pilasters
      [-1.4, 1.4].forEach((px) => {
        addPart(group, new THREE.BoxGeometry(0.28, towerH + 0.35, 1.9), mats.creamStucco, px, 1.52 + towerH / 2, -0.25);
      });
      // 6. Sky-lounge terrace + rooftop infinity pool
      const roofY = 1.52 + towerH;
      addPart(group, new THREE.BoxGeometry(3.05, 0.24, 2.6), mats.navyTrim, 0, roofY + 0.12, -0.25);
      addPart(group, new THREE.BoxGeometry(1.7, 0.12, 1.2), mats.fountainWater, 0, roofY + 0.28, 0.25, false, true);
      // 7. Gilded Art-Deco crown & spire
      addPart(group, new THREE.BoxGeometry(1.5, 0.65, 1.4), mats.goldMetal, 0, roofY + 0.55, -0.55);
      if (clampedLevel >= 2) {
        addPart(group, new THREE.CylinderGeometry(0.08, 0.22, 1.4 + clampedLevel * 0.25, 8), mats.goldMetal, 0, roofY + 1.45, -0.55);
      }
      break;
    }
  }

  return group;
}

/**
 * Builds the static city ground, roads, sidewalks, parks, instanced trees,
 * instanced streetlights, and returns animated vehicle meshes + update data.
 */
export interface AnimatedCar {
  mesh: THREE.Group;
  loopRadius: number;
  speed: number;
  progress: number; // 0..1 around square loop
  clockwise: boolean;
}

export function createCityWorldStatic(
  scene: THREE.Scene,
  mats: CityMaterials,
): AnimatedCar[] {
  const worldGroup = new THREE.Group();
  worldGroup.name = 'DigivoraCityWorld';

  // 1. Expansive lush meadow ground extending into horizon fog (180x180)
  const meadow = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), mats.grass);
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.04;
  meadow.receiveShadow = true;
  worldGroup.add(meadow);

  // 2. Urban elevated travertine city district island (44 x 44)
  const citySlab = new THREE.Mesh(new THREE.BoxGeometry(43.2, 0.16, 43.2), mats.sidewalk);
  citySlab.position.y = -0.06;
  citySlab.receiveShadow = true;
  worldGroup.add(citySlab);

  // 3. Road Network (offset slightly on Y = 0.025 to prevent Z-fighting)
  const addRoad = (w: number, l: number, x: number, z: number, rotate90 = false) => {
    const road = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, l), mats.asphalt);
    road.position.set(x, 0.025, z);
    if (rotate90) road.rotation.y = Math.PI / 2;
    road.receiveShadow = true;
    worldGroup.add(road);
  };

  // Inner loop & cross avenues at ±4.8 (length 42.4)
  addRoad(2.4, 42.4, -4.8, 0, false);
  addRoad(2.4, 42.4, 4.8, 0, false);
  addRoad(2.4, 42.4, 0, -4.8, true);
  addRoad(2.4, 42.4, 0, 4.8, true);

  // Outer perimeter ring boulevard at ±19.4 (length 41.2)
  addRoad(2.4, 41.2, -19.4, 0, false);
  addRoad(2.4, 41.2, 19.4, 0, false);
  addRoad(2.4, 41.2, 0, -19.4, true);
  addRoad(2.4, 41.2, 0, 19.4, true);

  // 4. Four Cardinal City Parks at (0, ±12.1) and (±12.1, 0)
  const parkCoords = [
    [0, -12.1],
    [0, 12.1],
    [-12.1, 0],
    [12.1, 0],
  ];
  for (const [px, pz] of parkCoords) {
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.06, 6.6), mats.grass);
    lawn.position.set(px, 0.04, pz);
    lawn.receiveShadow = true;
    worldGroup.add(lawn);

    const path = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 6.6), mats.plazaStone);
    path.position.set(px, 0.045, pz);
    path.receiveShadow = true;
    worldGroup.add(path);

    const crossPath = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.07, 1.1), mats.plazaStone);
    crossPath.position.set(px, 0.045, pz);
    crossPath.receiveShadow = true;
    worldGroup.add(crossPath);

    // Park centerpiece bench/planter
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.25, 12), mats.creamStucco);
    planter.position.set(px, 0.16, pz);
    planter.castShadow = true;
    planter.receiveShadow = true;
    worldGroup.add(planter);
  }

  // 5. Central City Plaza
  worldGroup.add(createCentralPlaza(mats));

  // 6. Instanced Stylized Trees (park trees + lush surrounding forest perimeter)
  const treeLocations: Array<[number, number, number]> = [];
  // Trees in the 4 cardinal parks
  for (const [px, pz] of parkCoords) {
    treeLocations.push(
      [px - 2.1, pz - 2.1, 0.95],
      [px + 2.1, pz - 2.1, 1.05],
      [px - 2.1, pz + 2.1, 1.0],
      [px + 2.1, pz + 2.1, 0.9],
    );
  }
  // Trees in quadrant alleyways
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      treeLocations.push(
        [sx * 12.1, sz * 12.1, 0.85],
        [sx * 12.1, sz * 6.9, 0.78],
        [sx * 6.9, sz * 12.1, 0.82],
      );
    }
  }
  // Lush natural perimeter grove surrounding the city island
  for (let i = 0; i < 96; i++) {
    const angle = (i / 96) * Math.PI * 2;
    const ring = i % 2 === 0 ? 27.5 + (i % 5) * 2.4 : 36 + (i % 7) * 3.1;
    const tx = Math.cos(angle) * ring + Math.sin(i * 3.1) * 2.0;
    const tz = Math.sin(angle) * ring + Math.cos(i * 2.7) * 2.0;
    const scale = 1.05 + ((i * 17) % 30) / 100;
    treeLocations.push([tx, tz, scale]);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.0, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
  const canopyGeo = new THREE.DodecahedronGeometry(0.85, 1);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeLocations.length);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeLocations.length);
  trunkInst.castShadow = true;
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const foliagePalette = [0x2f7d4c, 0x3b8f56, 0x4ca363, 0x2a6f44];

  treeLocations.forEach(([tx, tz, s], idx) => {
    dummy.position.set(tx, 0.5 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = (idx * 1.1) % (Math.PI * 2);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, 1.42 * s, tz);
    dummy.scale.set(s * 1.05, s * 1.15, s * 1.05);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(idx, dummy.matrix);

    color.setHex(foliagePalette[idx % foliagePalette.length]);
    canopyInst.setColorAt(idx, color);
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();

  worldGroup.add(trunkInst);
  worldGroup.add(canopyInst);

  // 7. Instanced Boulevard Streetlamps along avenues
  const lampPositions: Array<[number, number]> = [];
  [-15, -9, 9, 15].forEach((pos) => {
    lampPositions.push([pos, -3.4], [pos, 3.4], [-3.4, pos], [3.4, pos]);
  });

  const poleGeo = new THREE.CylinderGeometry(0.05, 0.08, 1.85, 6);
  const bulbGeo = new THREE.SphereGeometry(0.14, 8, 8);
  const poleInst = new THREE.InstancedMesh(poleGeo, mats.navyTrim, lampPositions.length);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, mats.coinGold, lampPositions.length);
  poleInst.castShadow = true;

  lampPositions.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, 0.92, lz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 1.9, lz);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(idx, dummy.matrix);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();

  worldGroup.add(poleInst);
  worldGroup.add(bulbInst);

  // 8. Animated Mini City Vehicles (6 composite vehicles on inner & outer avenue loops)
  const carColors = [0xd4af37, 0x3b82f6, 0xef4444, 0xf8fafc, 0x10b981, 0xf59e0b];
  const cars: AnimatedCar[] = [];

  for (let i = 0; i < 6; i++) {
    const carGroup = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: carColors[i % carColors.length],
      roughness: 0.3,
      metalness: 0.45,
    });
    // Chassis
    addPart(carGroup, new THREE.BoxGeometry(0.46, 0.22, 0.88), bodyMat, 0, 0.18, 0);
    // Cabin
    addPart(carGroup, new THREE.BoxGeometry(0.38, 0.18, 0.44), mats.clearGlass, 0, 0.36, -0.04, true, false);
    // 4 wheels
    const wheelGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10);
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
    const onInner = i < 3;
    cars.push({
      mesh: carGroup,
      loopRadius: onInner ? 4.8 : 19.4,
      speed: onInner ? 0.042 : 0.025,
      progress: (i / 6) % 1,
      clockwise: i % 2 === 0,
    });
  }

  scene.add(worldGroup);
  return cars;
}
