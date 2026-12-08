import * as THREE from 'three';
import { ProceduralTextures } from './textures';

export interface CityMaterials {
  grass: THREE.MeshStandardMaterial;
  parkLawn: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  crosswalk: THREE.MeshStandardMaterial;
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
  lampBulb: THREE.MeshStandardMaterial;
  interiorGlow: THREE.MeshStandardMaterial;
  cloudMat: THREE.MeshStandardMaterial;
  scaffoldMat: THREE.MeshBasicMaterial;
  rippleMat: THREE.MeshBasicMaterial;
  updateNightEmissive: (nightFactor: number) => void;
  dispose: () => void;
}

export function createCityMaterials(
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
  isLowEndMobile: boolean,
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

  const parkLawn = reg(
    new THREE.MeshStandardMaterial({
      map: textures.parkLawn,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );

  const asphalt = reg(
    new THREE.MeshStandardMaterial({
      map: textures.asphalt,
      roughness: 0.84,
      metalness: 0.05,
    }),
  );

  const crosswalk = reg(
    new THREE.MeshStandardMaterial({
      map: textures.crosswalk,
      roughness: 0.82,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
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
      roughness: 0.42,
      metalness: 0.28,
    }),
  );

  const goldMetal = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9b043,
      roughness: 0.2,
      metalness: 0.92,
      anisotropy: isLowEndMobile ? 0 : 0.75,
      clearcoat: isLowEndMobile ? 0 : 0.35,
    }),
  );

  const brushedSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.3,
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
      roughness: 0.6,
      metalness: 0.16,
    }),
  );

  const terracotta = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd97746,
      roughness: 0.75,
      metalness: 0.04,
    }),
  );

  const emeraldAccent = reg(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.45,
      metalness: 0.14,
    }),
  );

  const skyBlueAccent = reg(
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.34,
      metalness: 0.28,
    }),
  );

  const glassFacade = reg(
    new THREE.MeshStandardMaterial({
      map: textures.windowGlass,
      emissiveMap: textures.windowGlassEmissive,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.15,
      roughness: 0.18,
      metalness: 0.58,
    }),
  );

  const warmFacade = reg(
    new THREE.MeshStandardMaterial({
      map: textures.windowWarm,
      emissiveMap: textures.windowWarmEmissive,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.12,
      roughness: 0.65,
      metalness: 0.12,
    }),
  );

  const useTransmission = !isSoftwareGl && !isLowEndMobile;

  const clearGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x9bd1f7,
      roughness: 0.08,
      metalness: 0.1,
      transmission: useTransmission ? 0.65 : 0,
      transparent: true,
      opacity: useTransmission ? 1.0 : 0.54,
      ior: 1.5,
      thickness: 0.4,
      clearcoat: isLowEndMobile ? 0 : 0.9,
    }),
  );

  const fountainWater = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.09,
      metalness: 0.06,
      transmission: useTransmission ? 0.62 : 0,
      transparent: true,
      opacity: useTransmission ? 0.92 : 0.76,
      ior: 1.33,
      clearcoat: isLowEndMobile ? 0 : 1.0,
    }),
  );

  const darkTimber = reg(
    new THREE.MeshStandardMaterial({
      color: 0x6b442a,
      roughness: 0.8,
      metalness: 0.04,
    }),
  );

  const contactShadow = reg(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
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
      clearcoat: isLowEndMobile ? 0 : 0.5,
    }),
  );

  const lampBulb = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );

  const interiorGlow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    }),
  );

  const cloudMat = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88,
    }),
  );

  const scaffoldMat = reg(
    new THREE.MeshBasicMaterial({
      color: 0xf5c451,
      wireframe: true,
      transparent: true,
      opacity: 0.72,
    }),
  );

  const rippleMat = reg(
    new THREE.MeshBasicMaterial({
      map: textures.rippleRing,
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    }),
  );

  const updateNightEmissive = (nightFactor: number) => {
    const clamped = THREE.MathUtils.clamp(nightFactor, 0, 1);
    glassFacade.emissiveIntensity = 0.12 + clamped * 1.15;
    warmFacade.emissiveIntensity = 0.1 + clamped * 1.1;
    lampBulb.emissiveIntensity = 0.35 + clamped * 1.85;
    interiorGlow.emissiveIntensity = 0.2 + clamped * 1.25;
  };

  return {
    grass,
    parkLawn,
    asphalt,
    crosswalk,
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
    lampBulb,
    interiorGlow,
    cloudMat,
    scaffoldMat,
    rippleMat,
    updateNightEmissive,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}
