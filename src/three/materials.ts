import * as THREE from 'three';
import { ProceduralTextures } from './textures';

export interface CityMaterials {
  grass: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  plazaStone: THREE.MeshStandardMaterial;
  navyTrim: THREE.MeshStandardMaterial;
  goldMetal: THREE.MeshPhysicalMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  creamStucco: THREE.MeshStandardMaterial;
  warmBrick: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  emeraldAccent: THREE.MeshStandardMaterial;
  skyBlueAccent: THREE.MeshStandardMaterial;
  glassFacade: THREE.MeshStandardMaterial;
  warmFacade: THREE.MeshStandardMaterial;
  clearGlass: THREE.MeshPhysicalMaterial;
  fountainWater: THREE.MeshPhysicalMaterial;
  darkTimber: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  plotBase: THREE.MeshStandardMaterial;
  plotHover: THREE.MeshStandardMaterial;
  plotSelected: THREE.MeshStandardMaterial;
  coinGold: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

export function createCityMaterials(
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
): CityMaterials {
  const all: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    all.push(m);
    return m;
  };

  const grass = reg(
    new THREE.MeshStandardMaterial({
      map: textures.grass,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );

  const asphalt = reg(
    new THREE.MeshStandardMaterial({
      map: textures.asphalt,
      roughness: 0.85,
      metalness: 0.05,
    }),
  );

  const sidewalk = reg(
    new THREE.MeshStandardMaterial({
      map: textures.sidewalk,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );

  const plazaStone = reg(
    new THREE.MeshStandardMaterial({
      map: textures.plazaStone,
      roughness: 0.65,
      metalness: 0.05,
    }),
  );

  const navyTrim = reg(
    new THREE.MeshStandardMaterial({
      color: 0x0f2038,
      roughness: 0.45,
      metalness: 0.25,
    }),
  );

  const goldMetal = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9b043,
      roughness: 0.22,
      metalness: 0.92,
      anisotropy: 0.75,
      clearcoat: 0.35,
    }),
  );

  const brushedSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.32,
      metalness: 0.82,
    }),
  );

  const creamStucco = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf1ede4,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );

  const warmBrick = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc26d4d,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );

  const slateRoof = reg(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.62,
      metalness: 0.15,
    }),
  );

  const terracotta = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd97746,
      roughness: 0.76,
      metalness: 0.04,
    }),
  );

  const emeraldAccent = reg(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.48,
      metalness: 0.12,
    }),
  );

  const skyBlueAccent = reg(
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.35,
      metalness: 0.28,
    }),
  );

  const glassFacade = reg(
    new THREE.MeshStandardMaterial({
      map: textures.windowGlass,
      roughness: 0.18,
      metalness: 0.58,
    }),
  );

  const warmFacade = reg(
    new THREE.MeshStandardMaterial({
      map: textures.windowWarm,
      roughness: 0.65,
      metalness: 0.12,
    }),
  );

  const clearGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x9bd1f7,
      roughness: 0.08,
      metalness: 0.1,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.52 : 1.0,
      ior: 1.5,
      thickness: 0.4,
      clearcoat: 1.0,
    }),
  );

  const fountainWater = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.1,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.68,
      transparent: true,
      opacity: isSoftwareGl ? 0.72 : 0.92,
      ior: 1.33,
      clearcoat: 1.0,
    }),
  );

  const darkTimber = reg(
    new THREE.MeshStandardMaterial({
      color: 0x5c3d2e,
      roughness: 0.8,
      metalness: 0.04,
    }),
  );

  const contactShadow = reg(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );

  const plotBase = reg(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.8,
      metalness: 0.05,
    }),
  );

  const plotHover = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xd4af37,
      emissiveIntensity: 0.25,
      roughness: 0.5,
      metalness: 0.2,
    }),
  );

  const plotSelected = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf5c451,
      emissive: 0xd4af37,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.4,
    }),
  );

  const coinGold = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.95,
      clearcoat: 0.6,
    }),
  );

  return {
    grass,
    asphalt,
    sidewalk,
    plazaStone,
    navyTrim,
    goldMetal,
    brushedSteel,
    creamStucco,
    warmBrick,
    slateRoof,
    terracotta,
    emeraldAccent,
    skyBlueAccent,
    glassFacade,
    warmFacade,
    clearGlass,
    fountainWater,
    darkTimber,
    contactShadow,
    plotBase,
    plotHover,
    plotSelected,
    coinGold,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}
