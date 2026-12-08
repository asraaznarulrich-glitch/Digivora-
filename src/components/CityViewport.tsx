import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CITY_PLOTS, DISTRICT_CENTERS, PLOT_BY_ID, URBAN_EVENTS } from '../data/catalog';
import { computeBuildingFootprint, getConstructionStageInfo } from '../services/economy';
import {
  BuildingAnimRefs,
  CityGeometryCache,
  ConstructionRigRefs,
  createCityWorldStatic,
  createConstructionRig,
  createPlotPad,
  createPropertyMesh,
} from '../three/models';
import { CityMaterials, createCityMaterials } from '../three/materials';
import { createProceduralTextures } from '../three/textures';
import {
  ConstructionStage,
  DistrictDynamicStats,
  DistrictId,
  GameScreenState,
  GameSettings,
  GraphicsQuality,
  LiveEnvironmentInfo,
  PropertyCustomization,
  PropertyProject,
  PropertyType,
  UrbanEventId,
  WeatherSetting,
  WeatherType,
} from '../types/game';

export interface DraftPropertyPreview {
  plotId: string;
  type: PropertyType;
  customization: PropertyCustomization;
}

export interface CityViewportHandle {
  resetCamera: () => void;
  focusPlot: (plotId: string) => void;
  focusDistrict: (districtId: DistrictId) => void;
  zoomCamera: (factor: number) => void;
  rotateCamera: (deltaAngle: number) => void;
  spawnCoinBurst: (plotId: string, label?: string) => void;
}

interface CityViewportProps {
  screenState: GameScreenState;
  ownedPlotIds: string[];
  unlockedPlotIds: string[];
  projects: PropertyProject[];
  draftPreview: DraftPropertyPreview | null;
  placementValid: boolean;
  isMoveMode: boolean;
  selectedPlotId: string | null;
  selectedDistrictId: DistrictId | null;
  districtStats: Record<DistrictId, DistrictDynamicStats>;
  activeUrbanEventId: UrbanEventId | null;
  daylightMode: GameSettings['daylightMode'];
  dayNightCycle: boolean;
  weatherMode: WeatherSetting;
  graphicsQuality: GraphicsQuality;
  showFloatingBadges: boolean;
  onSelectPlot: (plotId: string | null) => void;
  onSelectDistrict: (districtId: DistrictId | null) => void;
  onMoveDraftOffset?: (plotId: string, offsetX: number, offsetZ: number) => void;
  onEnvironmentUpdate?: (info: LiveEnvironmentInfo) => void;
}

interface ProjectedPopup {
  id: string;
  x: number;
  y: number;
  label: string;
}

interface ProjectedPlotBadge {
  plotId: string;
  x: number;
  y: number;
  text: string;
  tone: 'amber' | 'emerald' | 'gold';
}

// Pre-allocated math & color helpers (zero GC inside animation loop)
const _vec3 = new THREE.Vector3();
const _offsetVec = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _badgeProjVec = new THREE.Vector3();
const _dragIntersectVec = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.1);
const _targetCameraPos = new THREE.Vector3(26, 22, 26);
const _targetControlsLook = new THREE.Vector3(0, 0.5, 0);
const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _skyTarget = new THREE.Color();
const _sunTarget = new THREE.Color();
const _hemiSkyTarget = new THREE.Color();
const _hemiGroundTarget = new THREE.Color();
const _ambientTarget = new THREE.Color();
const _overcastSkyColor = new THREE.Color(0x64748b);
const _fogSkyColor = new THREE.Color(0xcbd5e1);
const _pedDummy = new THREE.Object3D();

const WEATHER_SEQUENCE: WeatherType[] = ['sunny', 'cloudy', 'rain', 'fog'];
const WEATHER_CYCLE_SECONDS = 64;

interface LightingKeyframe {
  phase: number;
  sky: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  ambientColor: number;
  ambientIntensity: number;
  nightFactor: number;
}

const DAY_NIGHT_KEYFRAMES: LightingKeyframe[] = [
  {
    // 0.00 — Dawn
    phase: 0.0,
    sky: 0xfde2c8,
    sunColor: 0xfdba74,
    sunIntensity: 1.55,
    hemiSky: 0xfecdd3,
    hemiGround: 0x475569,
    hemiIntensity: 0.65,
    ambientColor: 0xfed7aa,
    ambientIntensity: 0.24,
    nightFactor: 0.35,
  },
  {
    // 0.25 — Crisp Midday
    phase: 0.25,
    sky: 0xe0f2fe,
    sunColor: 0xffffff,
    sunIntensity: 2.25,
    hemiSky: 0xbae6fd,
    hemiGround: 0x526b52,
    hemiIntensity: 0.85,
    ambientColor: 0xf8fafc,
    ambientIntensity: 0.32,
    nightFactor: 0.0,
  },
  {
    // 0.52 — Golden Sunset
    phase: 0.52,
    sky: 0xfec89a,
    sunColor: 0xfb923c,
    sunIntensity: 1.65,
    hemiSky: 0xfde68a,
    hemiGround: 0x4b4252,
    hemiIntensity: 0.68,
    ambientColor: 0xfdba74,
    ambientIntensity: 0.26,
    nightFactor: 0.48,
  },
  {
    // 0.76 — Deep City Night
    phase: 0.76,
    sky: 0x0f1c33,
    sunColor: 0x93c5fd,
    sunIntensity: 0.75,
    hemiSky: 0x1e3a8a,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.44,
    ambientColor: 0x3b82f6,
    ambientIntensity: 0.18,
    nightFactor: 1.0,
  },
];

const DAY_NIGHT_CYCLE_SECONDS = 52;

const MOOD_PALETTES: Record<
  GameSettings['daylightMode'],
  {
    sky: number;
    sunColor: number;
    sunIntensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    ambientColor: number;
    ambientIntensity: number;
    nightFactor: number;
  }
> = {
  golden: {
    sky: 0xdbeafe,
    sunColor: 0xfff1d6,
    sunIntensity: 2.1,
    hemiSky: 0x93c5fd,
    hemiGround: 0x4b634b,
    hemiIntensity: 0.75,
    ambientColor: 0xfff7ed,
    ambientIntensity: 0.26,
    nightFactor: 0.08,
  },
  midday: {
    sky: 0xe0f2fe,
    sunColor: 0xffffff,
    sunIntensity: 2.25,
    hemiSky: 0xbae6fd,
    hemiGround: 0x526b52,
    hemiIntensity: 0.85,
    ambientColor: 0xffffff,
    ambientIntensity: 0.3,
    nightFactor: 0.0,
  },
  twilight: {
    sky: 0x16243d,
    sunColor: 0xfdba74,
    sunIntensity: 1.45,
    hemiSky: 0x3b82f6,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.65,
    ambientColor: 0x60a5fa,
    ambientIntensity: 0.2,
    nightFactor: 0.85,
  },
};

interface PlotRuntime {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  padMesh: THREE.Mesh;
  borderMesh: THREE.Mesh;
  gridMesh: THREE.Mesh;
  footprintMesh: THREE.Mesh;
  forSaleSign: THREE.Group;
  rig: ConstructionRigRefs;
  buildingGroup: THREE.Group | null;
  animRefs: BuildingAnimRefs | null;
  scaffoldMesh: THREE.Mesh;
  meshKey: string | null;
  isDraft: boolean;
  isConstructing: boolean;
  targetProgress: number;
  displayedProgress: number;
  topY: number;
  coinIndicator: THREE.Mesh;
  badgeText: string | null;
  badgeTone: 'amber' | 'emerald' | 'gold';
}

interface CoinParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface RippleEffect {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

function applyStageProgressionToGroup(group: THREE.Group, progressPct: number, isFull: boolean) {
  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const stage = obj.userData.buildStage as ConstructionStage | undefined;
    if (!stage) return;
    const origY = (obj.userData.origY as number) ?? obj.position.y;
    const halfH = (obj.userData.halfH as number) ?? 0.2;

    if (isFull) {
      obj.visible = true;
      obj.scale.y = 1;
      obj.position.y = origY;
      return;
    }

    let localFactor = 0;
    if (stage === 'foundation') {
      localFactor = THREE.MathUtils.clamp((progressPct - 0) / 18, 0.2, 1);
    } else if (stage === 'ground_floor') {
      localFactor = THREE.MathUtils.clamp((progressPct - 18) / 22, 0, 1);
    } else if (stage === 'upper_floors') {
      const floorFrac = (obj.userData.floorFrac as number) ?? 0.5;
      const startP = 38 + Math.max(0, floorFrac - 0.22) * 24;
      localFactor = THREE.MathUtils.clamp((progressPct - startP) / 10, 0, 1);
    } else if (stage === 'roof') {
      localFactor = THREE.MathUtils.clamp((progressPct - 64) / 20, 0, 1);
    } else if (stage === 'finishing') {
      localFactor = THREE.MathUtils.clamp((progressPct - 83) / 16, 0, 1);
    }

    if (localFactor <= 0.01) {
      obj.visible = false;
    } else {
      obj.visible = true;
      obj.scale.y = localFactor;
      obj.position.y = origY - halfH * (1 - localFactor);
    }
  });
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function detectLowEndDevice(isSoftwareGl: boolean): boolean {
  if (isSoftwareGl) return false;
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency ?? 8;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8;
  const isTouchMobile =
    typeof window !== 'undefined' &&
    window.innerWidth < 820 &&
    'ontouchstart' in window;
  return cores <= 4 || mem <= 4 || isTouchMobile;
}

export const CityViewport = React.forwardRef<CityViewportHandle, CityViewportProps>(
  function CityViewport(
    {
      screenState,
      ownedPlotIds,
      unlockedPlotIds,
      projects,
      draftPreview,
      placementValid,
      isMoveMode,
      selectedPlotId,
      selectedDistrictId,
      districtStats,
      activeUrbanEventId,
      daylightMode,
      dayNightCycle,
      weatherMode,
      graphicsQuality,
      showFloatingBadges,
      onSelectPlot,
      onSelectDistrict,
      onMoveDraftOffset,
      onEnvironmentUpdate,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [webglError, setWebglError] = useState<string | null>(null);
    const [popups, setPopups] = useState<ProjectedPopup[]>([]);
    const [plotBadges, setPlotBadges] = useState<ProjectedPlotBadge[]>([]);

    // Mutable refs read inside the stable WebGL loop without tearing down the canvas
    const screenStateRef = useRef(screenState);
    const ownedPlotsRef = useRef(ownedPlotIds);
    const unlockedPlotsRef = useRef(unlockedPlotIds);
    const projectsRef = useRef(projects);
    const draftPreviewRef = useRef(draftPreview);
    const placementValidRef = useRef(placementValid);
    const isMoveModeRef = useRef(isMoveMode);
    const selectedPlotRef = useRef(selectedPlotId);
    const selectedDistrictRef = useRef(selectedDistrictId);
    const districtStatsRef = useRef(districtStats);
    const activeUrbanEventRef = useRef(activeUrbanEventId);
    const daylightRef = useRef(daylightMode);
    const dayNightCycleRef = useRef(dayNightCycle);
    const weatherModeRef = useRef(weatherMode);
    const graphicsQualityRef = useRef(graphicsQuality);
    const badgesRef = useRef(showFloatingBadges);
    const onSelectPlotRef = useRef(onSelectPlot);
    const onSelectDistrictRef = useRef(onSelectDistrict);
    const onMoveDraftOffsetRef = useRef(onMoveDraftOffset);
    const onEnvironmentUpdateRef = useRef(onEnvironmentUpdate);
    const sceneDirtyRef = useRef(true);

    screenStateRef.current = screenState;
    ownedPlotsRef.current = ownedPlotIds;
    unlockedPlotsRef.current = unlockedPlotIds;
    projectsRef.current = projects;
    draftPreviewRef.current = draftPreview;
    placementValidRef.current = placementValid;
    isMoveModeRef.current = isMoveMode;
    selectedPlotRef.current = selectedPlotId;
    selectedDistrictRef.current = selectedDistrictId;
    districtStatsRef.current = districtStats;
    activeUrbanEventRef.current = activeUrbanEventId;
    daylightRef.current = daylightMode;
    dayNightCycleRef.current = dayNightCycle;
    weatherModeRef.current = weatherMode;
    graphicsQualityRef.current = graphicsQuality;
    badgesRef.current = showFloatingBadges;
    onSelectPlotRef.current = onSelectPlot;
    onSelectDistrictRef.current = onSelectDistrict;
    onMoveDraftOffsetRef.current = onMoveDraftOffset;
    onEnvironmentUpdateRef.current = onEnvironmentUpdate;

    useEffect(() => {
      sceneDirtyRef.current = true;
    }, [
      ownedPlotIds,
      unlockedPlotIds,
      projects,
      draftPreview,
      placementValid,
      isMoveMode,
      selectedPlotId,
      selectedDistrictId,
      districtStats,
      activeUrbanEventId,
      showFloatingBadges,
    ]);

    // Imperative hooks into the Three.js scene
    const cameraAnimRef = useRef<{
      active: boolean;
      pos: THREE.Vector3;
      target: THREE.Vector3;
    }>({
      active: false,
      pos: _targetCameraPos.clone(),
      target: _targetControlsLook.clone(),
    });
    const zoomAdjustRef = useRef<number | null>(null);
    const rotateAdjustRef = useRef<number>(0);
    const burstQueueRef = useRef<Array<{ plotId: string; label?: string }>>([]);

    useImperativeHandle(ref, () => ({
      resetCamera: () => {
        cameraAnimRef.current.pos.set(26, 22, 26);
        cameraAnimRef.current.target.set(0, 0.5, 0);
        cameraAnimRef.current.active = true;
      },
      focusPlot: (plotId: string) => {
        const plot = PLOT_BY_ID[plotId];
        if (!plot) return;
        cameraAnimRef.current.target.set(plot.worldX, 0.8, plot.worldZ);
        cameraAnimRef.current.pos.set(plot.worldX + 14.5, 13.5, plot.worldZ + 14.5);
        cameraAnimRef.current.active = true;
      },
      focusDistrict: (districtId: DistrictId) => {
        const center = DISTRICT_CENTERS[districtId];
        if (!center) return;
        cameraAnimRef.current.target.set(center.focusX, 0.8, center.focusZ);
        cameraAnimRef.current.pos.set(center.focusX + 18, 16, center.focusZ + 18);
        cameraAnimRef.current.active = true;
      },
      zoomCamera: (factor: number) => {
        zoomAdjustRef.current = factor;
      },
      rotateCamera: (deltaAngle: number) => {
        rotateAdjustRef.current += deltaAngle;
      },
      spawnCoinBurst: (plotId: string, label?: string) => {
        burstQueueRef.current.push({ plotId, label });
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const isLowEndMobile = detectLowEndDevice(isSoftwareGl);

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: isLowEndMobile ? 'default' : 'high-performance',
        });
      } catch {
        setWebglError('WebGL is unavailable in this browser environment.');
        return;
      }

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      renderer.setSize(width, height);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isLowEndMobile ? 1.25 : 2),
      );
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = isLowEndMobile ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setWebglError('3D graphics context paused. Restoring...');
      };
      const handleContextRestored = () => {
        setWebglError(null);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      const initialMood = MOOD_PALETTES[daylightRef.current];
      scene.background = new THREE.Color(initialMood.sky);
      scene.fog = new THREE.FogExp2(initialMood.sky, 0.0078);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      // Isometric-style Perspective Camera with Full 360 Orbit, Smooth Zoom, and Pan
      const camera = new THREE.PerspectiveCamera(36, width / height, 0.5, 220);
      camera.position.set(26, 22, 26);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.065;
      controls.screenSpacePanning = false;
      controls.enableRotate = true;
      controls.enableZoom = true;
      controls.enablePan = true;
      controls.minDistance = 9;
      controls.maxDistance = 68;
      controls.minPolarAngle = Math.PI / 7;
      controls.maxPolarAngle = Math.PI / 2.2;
      controls.target.set(0, 0.5, 0);
      controls.rotateSpeed = 0.82;
      controls.panSpeed = 0.95;
      controls.zoomSpeed = 1.08;
      controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };

      controls.addEventListener('start', () => {
        cameraAnimRef.current.active = false;
      });

      // Balanced 3-Point Outdoor Lighting Rig + Dynamic Ambient Light
      const ambientLight = new THREE.AmbientLight(
        initialMood.ambientColor,
        initialMood.ambientIntensity,
      );
      scene.add(ambientLight);

      const hemiLight = new THREE.HemisphereLight(
        initialMood.hemiSky,
        initialMood.hemiGround,
        initialMood.hemiIntensity,
      );
      hemiLight.position.set(0, 40, 0);
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(initialMood.sunColor, initialMood.sunIntensity);
      sunLight.position.set(26, 36, 20);
      sunLight.castShadow = !isSoftwareGl;
      const shadowSize = isLowEndMobile ? 1024 : 2048;
      sunLight.shadow.mapSize.set(shadowSize, shadowSize);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 108;
      sunLight.shadow.camera.left = -33;
      sunLight.shadow.camera.right = 33;
      sunLight.shadow.camera.top = 33;
      sunLight.shadow.camera.bottom = -33;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
      scene.add(sunLight);

      const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.52);
      rimLight.position.set(-22, 16, -24);
      scene.add(rimLight);

      // Shared Geometry Cache, Procedural Textures, PBR Materials & City World
      const geoCache = new CityGeometryCache();
      const textures = createProceduralTextures(
        isLowEndMobile ? 2 : renderer.capabilities.getMaxAnisotropy(),
      );
      const mats: CityMaterials = createCityMaterials(textures, isSoftwareGl, isLowEndMobile);
      const worldAnims = createCityWorldStatic(scene, geoCache, mats, isLowEndMobile);

      // Interactive City Plots + Construction Rigs + Snap Grids + Listed Indicators
      const plotRuntimes = new Map<string, PlotRuntime>();
      const clickableMeshes: THREE.Mesh[] = [];
      const coinGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.14, 16);
      coinGeo.rotateX(Math.PI / 2);
      const scaffoldGeo = new THREE.BoxGeometry(1, 1, 1);

      for (const plot of CITY_PLOTS) {
        const pad = createPlotPad(plot.id, geoCache, mats);
        pad.group.position.set(plot.worldX, 0, plot.worldZ);
        scene.add(pad.group);
        clickableMeshes.push(pad.hitMesh);

        const rig = createConstructionRig(geoCache, mats);
        pad.group.add(rig.group);

        const coinIndicator = new THREE.Mesh(coinGeo, mats.coinGold);
        coinIndicator.visible = false;
        coinIndicator.position.set(0, 4.2, 0);
        pad.group.add(coinIndicator);

        const scaffoldMesh = new THREE.Mesh(scaffoldGeo, mats.scaffoldMat);
        scaffoldMesh.visible = false;
        scaffoldMesh.position.set(0, 1.6, 0);
        pad.group.add(scaffoldMesh);

        plotRuntimes.set(plot.id, {
          group: pad.group,
          hitMesh: pad.hitMesh,
          padMesh: pad.padMesh,
          borderMesh: pad.borderMesh,
          gridMesh: pad.gridMesh,
          footprintMesh: pad.footprintMesh,
          forSaleSign: pad.forSaleSign,
          rig,
          buildingGroup: null,
          animRefs: null,
          scaffoldMesh,
          meshKey: null,
          isDraft: false,
          isConstructing: false,
          targetProgress: 100,
          displayedProgress: 100,
          topY: 4.2,
          coinIndicator,
          badgeText: null,
          badgeTone: 'amber',
        });
      }

      // Pooled Coin Burst & Ripple FX
      const burstCoinGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12);
      burstCoinGeo.rotateX(Math.PI / 2);
      const rippleGeo = new THREE.PlaneGeometry(5.2, 5.2);
      rippleGeo.rotateX(-Math.PI / 2);

      const activeParticles: CoinParticle[] = [];
      const activeRipples: RippleEffect[] = [];

      const spawnBurstAtPlot = (plotId: string, label?: string) => {
        const plot = PLOT_BY_ID[plotId];
        if (!plot) return;
        const runtime = plotRuntimes.get(plotId);
        const startY = runtime ? runtime.topY : 3.2;

        const count = isLowEndMobile ? 6 : 10;
        for (let i = 0; i < count; i++) {
          const mesh = new THREE.Mesh(burstCoinGeo, mats.coinGold);
          mesh.position.set(plot.worldX, startY * 0.8, plot.worldZ);
          scene.add(mesh);
          const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
          const speed = 1.6 + Math.random() * 1.5;
          activeParticles.push({
            mesh,
            vx: Math.cos(angle) * speed,
            vy: 5.4 + Math.random() * 2.2,
            vz: Math.sin(angle) * speed,
            life: 0,
            maxLife: 0.88,
          });
        }

        const rippleMesh = new THREE.Mesh(rippleGeo, mats.rippleMat);
        rippleMesh.position.set(plot.worldX, 0.08, plot.worldZ);
        rippleMesh.scale.setScalar(0.35);
        scene.add(rippleMesh);
        activeRipples.push({ mesh: rippleMesh, life: 0, maxLife: 0.65 });

        if (label) {
          _projVec.set(plot.worldX, startY + 0.5, plot.worldZ).project(camera);
          const cw = container.clientWidth || window.innerWidth;
          const ch = container.clientHeight || window.innerHeight;
          const sx = ((_projVec.x + 1) / 2) * cw;
          const sy = ((-_projVec.y + 1) / 2) * ch;
          if (_projVec.z < 1 && sx >= 0 && sx <= cw && sy >= 0 && sy <= ch) {
            const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
            setPopups((prev) => [...prev.slice(-6), { id, x: sx, y: sy, label }]);
            window.setTimeout(() => {
              setPopups((prev) => prev.filter((p) => p.id !== id));
            }, 950);
          }
        }
      };

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Raycasting, Plot & District Selection & Interactive Drag-to-Move Draft Building
      const allClickableMeshes: THREE.Mesh[] = [
        ...clickableMeshes,
        ...worldAnims.clickableDistrictMeshes,
      ];
      const raycaster = new THREE.Raycaster();
      raycaster.layers.set(1);
      const pointerNDC = new THREE.Vector2();
      let hoveredPlotId: string | null = null;
      let hoveredDistrictId: DistrictId | null = null;
      let draggingDraftPlotId: string | null = null;
      let pointerDownX = 0;
      let pointerDownY = 0;
      let lastHoverCheck = 0;

      const updateNDC = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onPointerDown = (e: PointerEvent) => {
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;

        if (
          screenStateRef.current === 'playing' &&
          isMoveModeRef.current &&
          draftPreviewRef.current &&
          onMoveDraftOffsetRef.current
        ) {
          const activePlotId = draftPreviewRef.current.plotId;
          const runtime = plotRuntimes.get(activePlotId);
          if (runtime) {
            updateNDC(e.clientX, e.clientY);
            raycaster.setFromCamera(pointerNDC, camera);
            const hits = raycaster.intersectObject(runtime.hitMesh, false);
            if (hits.length > 0) {
              draggingDraftPlotId = activePlotId;
              controls.enabled = false;
              renderer.domElement.style.cursor = 'move';
            }
          }
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (screenStateRef.current !== 'playing') return;

        // Active building placement drag on owned plot
        if (draggingDraftPlotId && onMoveDraftOffsetRef.current) {
          const plotDef = PLOT_BY_ID[draggingDraftPlotId];
          if (plotDef) {
            updateNDC(e.clientX, e.clientY);
            raycaster.setFromCamera(pointerNDC, camera);
            if (raycaster.ray.intersectPlane(_groundPlane, _dragIntersectVec)) {
              const localX = _dragIntersectVec.x - plotDef.worldX;
              const localZ = _dragIntersectVec.z - plotDef.worldZ;
              onMoveDraftOffsetRef.current(draggingDraftPlotId, localX, localZ);
            }
          }
          return;
        }

        if (e.pointerType === 'touch') return;
        const now = performance.now();
        if (now - lastHoverCheck < 45) return;
        lastHoverCheck = now;

        updateNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(allClickableMeshes, false);
        const hitUser = hits.length > 0 ? hits[0].object.userData : null;
        const nextHoverPlot = hitUser?.plotId ? (hitUser.plotId as string) : null;
        const nextHoverDist =
          !nextHoverPlot && hitUser?.districtId ? (hitUser.districtId as DistrictId) : null;
        if (nextHoverPlot !== hoveredPlotId || nextHoverDist !== hoveredDistrictId) {
          hoveredPlotId = nextHoverPlot;
          hoveredDistrictId = nextHoverDist;
          sceneDirtyRef.current = true;
        }
        renderer.domElement.style.cursor =
          isMoveModeRef.current && nextHoverPlot === draftPreviewRef.current?.plotId
            ? 'move'
            : nextHoverPlot || nextHoverDist
              ? 'pointer'
              : 'grab';
      };

      const onPointerUp = (e: PointerEvent) => {
        if (draggingDraftPlotId) {
          draggingDraftPlotId = null;
          controls.enabled = true;
          renderer.domElement.style.cursor = isMoveModeRef.current ? 'move' : 'grab';
          return;
        }

        if (screenStateRef.current !== 'playing') return;
        const dx = e.clientX - pointerDownX;
        const dy = e.clientY - pointerDownY;
        if (Math.hypot(dx, dy) > 8) return;

        updateNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(allClickableMeshes, false);
        if (hits.length > 0) {
          const u = hits[0].object.userData;
          if (u.plotId) {
            onSelectPlotRef.current(u.plotId as string);
          } else if (u.districtId) {
            onSelectDistrictRef.current(u.districtId as DistrictId);
          }
        } else {
          onSelectPlotRef.current(null);
          onSelectDistrictRef.current(null);
        }
      };

      const onPointerCancel = () => {
        if (draggingDraftPlotId) {
          draggingDraftPlotId = null;
          controls.enabled = true;
          renderer.domElement.style.cursor = 'grab';
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointercancel', onPointerCancel);

      const onResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        if (w <= 0 || h <= 0) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);
      const resizeObserver =
        typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
      resizeObserver?.observe(container);

      // Sync plot ownership, unlock status, active real estate projects, live draft preview, grid & footprint
      const syncSceneState = () => {
        const ownedSet = new Set(ownedPlotsRef.current);
        const unlockedSet = new Set(unlockedPlotsRef.current);
        const projectByPlot = new Map<string, PropertyProject>();
        for (const p of projectsRef.current) {
          projectByPlot.set(p.plotId, p);
        }
        const draft = draftPreviewRef.current;

        plotRuntimes.forEach((runtime, plotId) => {
          const isOwned = ownedSet.has(plotId);
          const isUnlocked = unlockedSet.has(plotId) || isOwned;
          const proj = projectByPlot.get(plotId) ?? null;
          const isDraftHere =
            !proj && isOwned && draft !== null && draft.plotId === plotId;
          const isSelected = selectedPlotRef.current === plotId;

          // Show FOR SALE signpost only on unlocked unowned plots with no project
          runtime.forSaleSign.visible = !isOwned && !proj && isUnlocked;

          // Show blueprint snap grid on owned empty selected plot
          runtime.gridMesh.visible = isDraftHere || (isSelected && isOwned && !proj);

          const activeSpec = proj
            ? { type: proj.type, custom: proj.customization, isDraft: false }
            : isDraftHere
              ? { type: draft.type, custom: draft.customization, isDraft: true }
              : null;

          const targetKey = activeSpec
            ? `${activeSpec.type}_${activeSpec.custom.widthScale}_${activeSpec.custom.depthScale}_${activeSpec.custom.floors}_${activeSpec.custom.heightScale}_${activeSpec.custom.colorTheme}_${activeSpec.custom.facadeStyle}_${activeSpec.custom.finishTier}_${activeSpec.isDraft ? 'D' : 'P'}`
            : null;

          const plotDef = PLOT_BY_ID[plotId];
          const baseFacing = plotDef ? plotDef.facingAngle : 0;

          if (runtime.meshKey !== targetKey) {
            if (runtime.buildingGroup) {
              runtime.group.remove(runtime.buildingGroup);
              runtime.buildingGroup = null;
              runtime.animRefs = null;
            }

            if (activeSpec) {
              const built = createPropertyMesh(
                activeSpec.type,
                activeSpec.custom,
                geoCache,
                mats,
              );
              built.group.rotation.y =
                baseFacing + activeSpec.custom.rotationSteps * (Math.PI / 2);
              built.group.position.set(
                activeSpec.custom.offsetX,
                0,
                activeSpec.custom.offsetZ,
              );

              if (proj && proj.status === 'constructing') {
                runtime.displayedProgress = proj.progress;
                applyStageProgressionToGroup(built.group, proj.progress, false);
              } else {
                runtime.displayedProgress = 100;
                applyStageProgressionToGroup(built.group, 100, true);
              }

              runtime.group.add(built.group);
              runtime.buildingGroup = built.group;
              runtime.animRefs = built.animRefs;

              // Measure full unscaled height for scaffold & floating badges
              applyStageProgressionToGroup(built.group, 100, true);
              const box = new THREE.Box3().setFromObject(built.group);
              if (proj && proj.status === 'constructing') {
                applyStageProgressionToGroup(built.group, runtime.displayedProgress, false);
              }

              const heightSpan = Math.max(2.2, box.max.y - box.min.y);
              runtime.topY = heightSpan + 1.05;
              runtime.coinIndicator.position.set(
                activeSpec.custom.offsetX,
                runtime.topY,
                activeSpec.custom.offsetZ,
              );
            } else {
              runtime.scaffoldMesh.visible = false;
              runtime.rig.group.visible = false;
            }
            runtime.meshKey = targetKey;
          } else if (runtime.buildingGroup && activeSpec) {
            // Instant offset & rotation update without rebuilding geometry
            runtime.buildingGroup.rotation.y =
              baseFacing + activeSpec.custom.rotationSteps * (Math.PI / 2);
            runtime.buildingGroup.position.set(
              activeSpec.custom.offsetX,
              0,
              activeSpec.custom.offsetZ,
            );
            runtime.coinIndicator.position.x = activeSpec.custom.offsetX;
            runtime.coinIndicator.position.z = activeSpec.custom.offsetZ;
          }

          // Footprint overlay & construction rig sizing
          if (activeSpec) {
            const fp = computeBuildingFootprint(activeSpec.type, activeSpec.custom, baseFacing);
            const totalAngle = baseFacing + activeSpec.custom.rotationSteps * (Math.PI / 2);

            if (isDraftHere) {
              runtime.footprintMesh.visible = true;
              runtime.footprintMesh.position.set(
                activeSpec.custom.offsetX,
                0.11,
                activeSpec.custom.offsetZ,
              );
              runtime.footprintMesh.rotation.y = totalAngle;
              runtime.footprintMesh.scale.set(fp.localW, 1, fp.localD);
              runtime.footprintMesh.material = placementValidRef.current
                ? mats.footprintValidMat
                : mats.footprintInvalidMat;
            } else {
              runtime.footprintMesh.visible = false;
            }

            if (proj && proj.status === 'constructing') {
              const heightSpan = Math.max(2.2, runtime.topY - 1.05);
              runtime.rig.group.visible = true;
              runtime.rig.foundationPad.position.set(
                activeSpec.custom.offsetX,
                0.06,
                activeSpec.custom.offsetZ,
              );
              runtime.rig.foundationPad.rotation.y = totalAngle;
              runtime.rig.foundationPad.scale.set(fp.localW * 1.04, 1, fp.localD * 1.04);

              runtime.scaffoldMesh.visible = proj.progress >= 20 && proj.progress < 88;
              runtime.scaffoldMesh.position.set(
                activeSpec.custom.offsetX,
                heightSpan * 0.5,
                activeSpec.custom.offsetZ,
              );
              runtime.scaffoldMesh.rotation.y = totalAngle;
              runtime.scaffoldMesh.scale.set(fp.localW * 1.08, heightSpan, fp.localD * 1.08);
            } else {
              runtime.rig.group.visible = false;
              runtime.scaffoldMesh.visible = false;
            }
          } else {
            runtime.footprintMesh.visible = false;
            runtime.rig.group.visible = false;
            runtime.scaffoldMesh.visible = false;
          }

          runtime.isDraft = isDraftHere;
          runtime.isConstructing = Boolean(proj && proj.status === 'constructing');
          runtime.targetProgress = proj
            ? proj.status === 'constructing'
              ? proj.progress
              : 100
            : 100;

          // Floating gold indicator above listed properties
          const hasOffersOrListed = Boolean(proj && proj.status === 'listed');
          runtime.coinIndicator.visible = badgesRef.current && hasOffersOrListed;

          // World badge label for quick scanning
          const isHovered = hoveredPlotId === plotId;
          if (proj) {
            if (proj.status === 'constructing') {
              const stageHold = proj.progress >= 49.5 && !proj.stage2Funded;
              const stageInfo = getConstructionStageInfo(proj.progress);
              runtime.badgeText = stageHold
                ? `É${stageInfo.index} ${stageInfo.label} · Phase 2 requise`
                : `É${stageInfo.index} ${stageInfo.label} · ${Math.round(proj.progress)}%`;
              runtime.badgeTone = 'amber';
            } else if (proj.status === 'completed') {
              runtime.badgeText = 'Prêt à vendre';
              runtime.badgeTone = 'emerald';
            } else if (proj.status === 'listed') {
              runtime.badgeText =
                proj.offers.length > 0
                  ? `${proj.offers.length} Offre${proj.offers.length > 1 ? 's' : ''}`
                  : 'En vente';
              runtime.badgeTone = 'gold';
            } else {
              runtime.badgeText = null;
            }
          } else if (isDraftHere) {
            runtime.badgeText = placementValidRef.current
              ? 'Aperçu · Valide'
              : 'Hors limites';
            runtime.badgeTone = placementValidRef.current ? 'emerald' : 'amber';
          } else if (!isUnlocked && (isSelected || isHovered) && plotDef) {
            runtime.badgeText = `Verrouillé · Niv ${plotDef.unlockLevel}`;
            runtime.badgeTone = 'amber';
          } else {
            runtime.badgeText = null;
          }

          runtime.padMesh.material = isSelected
            ? mats.plotSelected
            : isHovered
              ? mats.plotHover
              : isOwned
                ? mats.plotOwned
                : isUnlocked
                  ? mats.plotBase
                  : mats.plotLocked;
          runtime.borderMesh.material = isSelected
            ? mats.goldMetal
            : isOwned
              ? mats.emeraldAccent
              : isUnlocked && plotDef
                ? mats.getZoneTrimMat(plotDef.zoneType)
                : mats.slateRoof;
        });
      };

      // Animation Loop with Software-WebGL Pacing, Dynamic Weather & Visibility Pause
      const clock = new THREE.Clock();
      let frameId = 0;
      let disposed = false;
      let isPageHidden = typeof document !== 'undefined' ? document.hidden : false;
      let cycleElapsed = DAY_NIGHT_CYCLE_SECONDS * 0.22;
      let weatherElapsed = 0;
      let currentWetness = 0;
      let currentOvercast = 0;
      let currentFogDensity = 0.0072;
      let lastEnvPushMs = 0;
      let lastBadgeSync = 0;
      let appliedQuality: GraphicsQuality | null = null;
      let activeCarBudget = 10;
      let activePedBudget = 28;
      let activeCloudBudget = 7;
      let activeRainBudget = Math.min(420, worldAnims.rainMaxCount);

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed || isPageHidden) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const tick = () => {
        if (disposed || isPageHidden) return;
        const rawDt = clock.getDelta();
        const dt = Math.min(rawDt, 0.05);
        const elapsed = clock.elapsedTime;
        const lightDamp = 1 - Math.exp(-3.2 * dt);

        // 0. Runtime Graphics Quality Scaling (Low / Medium / High)
        const desiredQuality = graphicsQualityRef.current;
        if (desiredQuality !== appliedQuality) {
          appliedQuality = desiredQuality;
          if (desiredQuality === 'low') {
            renderer.setPixelRatio(1);
            sunLight.castShadow = false;
            activeCarBudget = 6;
            activePedBudget = 14;
            activeCloudBudget = 4;
            activeRainBudget = Math.min(180, worldAnims.rainMaxCount);
          } else if (desiredQuality === 'medium') {
            renderer.setPixelRatio(
              isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5),
            );
            sunLight.castShadow = !isSoftwareGl;
            activeCarBudget = 10;
            activePedBudget = 28;
            activeCloudBudget = 7;
            activeRainBudget = Math.min(420, worldAnims.rainMaxCount);
          } else {
            renderer.setPixelRatio(
              isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
            );
            sunLight.castShadow = !isSoftwareGl;
            activeCarBudget = worldAnims.cars.length;
            activePedBudget = Math.min(46, worldAnims.pedestrians.length);
            activeCloudBudget = worldAnims.clouds.length;
            activeRainBudget = worldAnims.rainMaxCount;
          }

          for (let i = 0; i < worldAnims.cars.length; i++) {
            worldAnims.cars[i].mesh.visible = i < activeCarBudget;
          }
          for (let i = 0; i < worldAnims.clouds.length; i++) {
            worldAnims.clouds[i].mesh.visible = i < activeCloudBudget;
          }
          worldAnims.pedLegsInst.count = activePedBudget;
          worldAnims.pedTorsoInst.count = activePedBudget;
          worldAnims.pedHeadInst.count = activePedBudget;
          worldAnims.rainLines.geometry.setDrawRange(0, activeRainBudget * 2);
        }

        // 1. Dynamic Weather & Day/Night Lighting State Machine
        weatherElapsed = (weatherElapsed + dt) % (WEATHER_CYCLE_SECONDS * WEATHER_SEQUENCE.length);
        const activeWeather: WeatherType =
          weatherModeRef.current === 'auto'
            ? WEATHER_SEQUENCE[Math.floor(weatherElapsed / WEATHER_CYCLE_SECONDS) % WEATHER_SEQUENCE.length]
            : weatherModeRef.current;

        const targetWet = activeWeather === 'rain' ? 1 : 0;
        const targetOvercast =
          activeWeather === 'rain'
            ? 0.92
            : activeWeather === 'cloudy'
              ? 0.62
              : activeWeather === 'fog'
                ? 0.45
                : 0;
        const targetFog =
          activeWeather === 'fog'
            ? 0.0235
            : activeWeather === 'rain'
              ? 0.0128
              : activeWeather === 'cloudy'
                ? 0.0092
                : 0.0068;

        const wxDamp = 1 - Math.exp(-1.35 * dt);
        currentWetness = THREE.MathUtils.lerp(currentWetness, targetWet, wxDamp);
        currentOvercast = THREE.MathUtils.lerp(currentOvercast, targetOvercast, wxDamp);
        currentFogDensity = THREE.MathUtils.lerp(currentFogDensity, targetFog, wxDamp);

        let targetNightFactor = 0;
        let timeLabel: LiveEnvironmentInfo['timeLabel'] = 'Journée';

        if (dayNightCycleRef.current) {
          cycleElapsed = (cycleElapsed + dt) % DAY_NIGHT_CYCLE_SECONDS;
          const phase = cycleElapsed / DAY_NIGHT_CYCLE_SECONDS;
          if (phase < 0.14) timeLabel = 'Aube';
          else if (phase < 0.48) timeLabel = 'Journée';
          else if (phase < 0.66) timeLabel = 'Crépuscule';
          else timeLabel = 'Nuit';

          for (let i = 0; i < DAY_NIGHT_KEYFRAMES.length; i++) {
            const curr = DAY_NIGHT_KEYFRAMES[i];
            const next = DAY_NIGHT_KEYFRAMES[(i + 1) % DAY_NIGHT_KEYFRAMES.length];
            const nextPhase = i + 1 < DAY_NIGHT_KEYFRAMES.length ? next.phase : 1 + next.phase;
            const adjPhase = phase < DAY_NIGHT_KEYFRAMES[0].phase ? phase + 1 : phase;
            if (adjPhase >= curr.phase && adjPhase <= nextPhase) {
              const span = nextPhase - curr.phase || 1;
              const alpha = THREE.MathUtils.clamp((adjPhase - curr.phase) / span, 0, 1);

              _skyTarget.lerpColors(_cA.setHex(curr.sky), _cB.setHex(next.sky), alpha);
              _sunTarget.lerpColors(_cA.setHex(curr.sunColor), _cB.setHex(next.sunColor), alpha);
              _hemiSkyTarget.lerpColors(_cA.setHex(curr.hemiSky), _cB.setHex(next.hemiSky), alpha);
              _hemiGroundTarget.lerpColors(_cA.setHex(curr.hemiGround), _cB.setHex(next.hemiGround), alpha);
              _ambientTarget.lerpColors(_cA.setHex(curr.ambientColor), _cB.setHex(next.ambientColor), alpha);

              const weatherSunDim = 1 - currentOvercast * 0.42;
              sunLight.intensity = THREE.MathUtils.lerp(curr.sunIntensity, next.sunIntensity, alpha) * weatherSunDim;
              hemiLight.intensity = THREE.MathUtils.lerp(curr.hemiIntensity, next.hemiIntensity, alpha) * (1 - currentOvercast * 0.14);
              ambientLight.intensity = THREE.MathUtils.lerp(curr.ambientIntensity, next.ambientIntensity, alpha);
              targetNightFactor = THREE.MathUtils.lerp(curr.nightFactor, next.nightFactor, alpha);
              break;
            }
          }

          if (activeWeather === 'fog') {
            _skyTarget.lerp(_fogSkyColor, 0.55 * (1 - targetNightFactor * 0.7));
          } else if (currentOvercast > 0.05) {
            _skyTarget.lerp(_overcastSkyColor, currentOvercast * 0.45 * (1 - targetNightFactor * 0.6));
          }

          (scene.background as THREE.Color).lerp(_skyTarget, lightDamp);
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.copy(scene.background as THREE.Color);
            scene.fog.density = currentFogDensity;
          }
          sunLight.color.lerp(_sunTarget, lightDamp);
          hemiLight.color.lerp(_hemiSkyTarget, lightDamp);
          hemiLight.groundColor.lerp(_hemiGroundTarget, lightDamp);
          ambientLight.color.lerp(_ambientTarget, lightDamp);

          const sunAngle = phase * Math.PI * 2;
          sunLight.position.set(
            Math.cos(sunAngle) * 30,
            Math.max(12, Math.abs(Math.sin(sunAngle)) * 34 + 12),
            Math.sin(sunAngle) * 24,
          );
          rimLight.intensity = 0.35 + (1 - Math.abs(Math.sin(sunAngle))) * 0.25;
        } else {
          const p = MOOD_PALETTES[daylightRef.current];
          targetNightFactor = p.nightFactor;
          timeLabel = daylightRef.current === 'twilight' ? 'Crépuscule' : 'Journée';

          _skyTarget.setHex(p.sky);
          if (activeWeather === 'fog') {
            _skyTarget.lerp(_fogSkyColor, 0.52 * (1 - targetNightFactor * 0.7));
          } else if (currentOvercast > 0.05) {
            _skyTarget.lerp(_overcastSkyColor, currentOvercast * 0.42 * (1 - targetNightFactor * 0.6));
          }

          (scene.background as THREE.Color).lerp(_skyTarget, lightDamp);
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.copy(scene.background as THREE.Color);
            scene.fog.density = currentFogDensity;
          }
          const weatherSunDim = 1 - currentOvercast * 0.42;
          sunLight.color.lerp(_sunTarget.setHex(p.sunColor), lightDamp);
          sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, p.sunIntensity * weatherSunDim, lightDamp);
          hemiLight.color.lerp(_hemiSkyTarget.setHex(p.hemiSky), lightDamp);
          hemiLight.groundColor.lerp(_hemiGroundTarget.setHex(p.hemiGround), lightDamp);
          hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, p.hemiIntensity * (1 - currentOvercast * 0.14), lightDamp);
          ambientLight.color.lerp(_ambientTarget.setHex(p.ambientColor), lightDamp);
          ambientLight.intensity = THREE.MathUtils.lerp(ambientLight.intensity, p.ambientIntensity, lightDamp);
          sunLight.position.lerp(_vec3.set(26, 36, 20), lightDamp);
          rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, 0.52, lightDamp);
        }

        mats.updateNightEmissive(targetNightFactor);
        mats.updateWeatherMaterials(currentWetness, currentOvercast, targetNightFactor);

        const starMat = worldAnims.nightStars.material as THREE.PointsMaterial;
        const starVisibility = Math.max(0, 1 - currentOvercast * 1.15);
        starMat.opacity = THREE.MathUtils.lerp(
          starMat.opacity,
          Math.max(0, (targetNightFactor - 0.35) * 1.45) * starVisibility,
          lightDamp,
        );
        worldAnims.nightStars.rotation.y = elapsed * 0.006;

        // Rain Streaks & Ground Puddle Ripples
        if (currentWetness > 0.05) {
          worldAnims.rainLines.visible = true;
          worldAnims.rainSplashInst.visible = true;
          const posArr = worldAnims.rainPositions;
          const fallSpeed = 24;
          for (let i = 0; i < activeRainBudget; i++) {
            const idx = i * 6;
            posArr[idx + 0] -= 3.2 * dt;
            posArr[idx + 1] -= fallSpeed * dt;
            posArr[idx + 2] -= 1.5 * dt;
            if (posArr[idx + 1] < 0.05) {
              posArr[idx + 0] = ((i * 17.3 + elapsed * 13) % 66) - 33;
              posArr[idx + 1] = 24 + (i % 6);
              posArr[idx + 2] = ((i * 23.7 + elapsed * 9) % 52) - 26;
            }
            posArr[idx + 3] = posArr[idx + 0] - 0.14;
            posArr[idx + 4] = posArr[idx + 1] - 0.85;
            posArr[idx + 5] = posArr[idx + 2] - 0.08;
          }
          worldAnims.rainLines.geometry.attributes.position.needsUpdate = true;

          for (let i = 0; i < worldAnims.rainSplashPositions.length; i++) {
            const sp = worldAnims.rainSplashPositions[i];
            const cyc = (elapsed * 1.9 + sp.phase) % 1;
            const s = 0.25 + cyc * 1.35;
            _pedDummy.position.set(sp.x, 0.065, sp.z);
            _pedDummy.rotation.set(0, 0, 0);
            _pedDummy.scale.set(s, 1, s);
            _pedDummy.updateMatrix();
            worldAnims.rainSplashInst.setMatrixAt(i, _pedDummy.matrix);
          }
          worldAnims.rainSplashInst.instanceMatrix.needsUpdate = true;
        } else {
          worldAnims.rainLines.visible = false;
          worldAnims.rainSplashInst.visible = false;
        }

        const nowMsEnv = performance.now();
        if (nowMsEnv - lastEnvPushMs > 950 && onEnvironmentUpdateRef.current) {
          lastEnvPushMs = nowMsEnv;
          onEnvironmentUpdateRef.current({
            weather: activeWeather,
            timeLabel,
            nightFactor: targetNightFactor,
          });
        }

        // 2. Sync 3D buildings & plots when dirty
        if (sceneDirtyRef.current) {
          syncSceneState();
          sceneDirtyRef.current = false;
        }
        while (burstQueueRef.current.length > 0) {
          const nextBurst = burstQueueRef.current.shift();
          if (nextBurst) spawnBurstAtPlot(nextBurst.plotId, nextBurst.label);
        }

        // 3. 5-Stage Construction Progression, Crane Animation, Draft Hover Bob & Rotors
        plotRuntimes.forEach((runtime) => {
          if (runtime.buildingGroup) {
            if (runtime.isConstructing) {
              runtime.displayedProgress = THREE.MathUtils.lerp(
                runtime.displayedProgress,
                runtime.targetProgress,
                1 - Math.exp(-6 * dt),
              );
              applyStageProgressionToGroup(
                runtime.buildingGroup,
                runtime.displayedProgress,
                false,
              );
              runtime.buildingGroup.scale.set(1, 1, 1);
              runtime.rig.jibPivot.rotation.y = Math.sin(elapsed * 0.65) * 1.1;
            } else if (runtime.isDraft) {
              applyStageProgressionToGroup(runtime.buildingGroup, 100, true);
              const pulse = 0.985 + Math.sin(elapsed * 3.5) * 0.015;
              runtime.buildingGroup.scale.set(pulse, pulse, pulse);
            } else {
              if (runtime.displayedProgress < 99.9) {
                runtime.displayedProgress = 100;
                applyStageProgressionToGroup(runtime.buildingGroup, 100, true);
              }
              runtime.buildingGroup.scale.set(1, 1, 1);
            }

            if (runtime.animRefs && !runtime.isConstructing && !runtime.isDraft) {
              for (let i = 0; i < runtime.animRefs.rotorParts.length; i++) {
                runtime.animRefs.rotorParts[i].rotation.y += dt * 2.2;
              }
              for (let i = 0; i < runtime.animRefs.pulseParts.length; i++) {
                const s = 1 + Math.sin(elapsed * 3.2 + i) * 0.04;
                runtime.animRefs.pulseParts[i].scale.set(s, 1, s);
              }
            }
          }

          if (runtime.coinIndicator.visible) {
            runtime.coinIndicator.rotation.y = elapsed * 2.6;
            runtime.coinIndicator.position.y = runtime.topY + Math.sin(elapsed * 3.4) * 0.16;
          }
        });

        // 3b. District Totems Evolution & Selection Feedback
        const activeEvt = activeUrbanEventRef.current
          ? URBAN_EVENTS[activeUrbanEventRef.current]
          : null;
        (Object.keys(worldAnims.districtTotems) as DistrictId[]).forEach((did, idx) => {
          const totem = worldAnims.districtTotems[did];
          const stat = districtStatsRef.current[did];
          const devLvl = stat ? stat.developmentLevel : 1;
          const isSel = selectedDistrictRef.current === did;
          const isHov = hoveredDistrictId === did;
          const isEvtTarget = activeEvt?.affectedDistrictId === did;

          const baseScale = 0.85 + (devLvl - 1) * 0.1 + (isSel ? 0.22 : isHov ? 0.12 : 0);
          totem.beaconOrb.scale.setScalar(baseScale);
          totem.beaconOrb.position.y = 2.25 + Math.sin(elapsed * 2.4 + idx) * 0.12;
          totem.beaconOrb.rotation.y = elapsed * (isSel || isEvtTarget ? 2.6 : 1.1);
          totem.ringMesh.rotation.y = -elapsed * 0.9;
          totem.ringMesh.rotation.x = Math.sin(elapsed * 1.4 + idx) * 0.25;
          totem.accentMat.emissiveIntensity = isSel
            ? 1.4
            : isEvtTarget
              ? 0.95 + Math.sin(elapsed * 4) * 0.3
              : isHov
                ? 0.85
                : 0.35 + (devLvl - 1) * 0.12;
        });

        // 4. Central Plaza Fountain & Spire Ambient Motion
        worldAnims.waterJet.scale.y = 0.85 + Math.sin(elapsed * 4.5) * 0.18;
        worldAnims.waterJet.rotation.y = elapsed * 0.9;
        worldAnims.spireOrb.rotation.y = elapsed * 1.2;

        // 5. Drifting Overhead Clouds
        const cloudSpeedBoost = 1 + currentOvercast * 0.55;
        for (let i = 0; i < activeCloudBudget; i++) {
          const cl = worldAnims.clouds[i];
          cl.mesh.position.x += cl.speed * cloudSpeedBoost * dt;
          if (cl.mesh.position.x > 65) {
            cl.mesh.position.x = -65;
          }
        }

        // 6. Coin Burst Particles & Ground Ripple Rings
        for (let i = activeParticles.length - 1; i >= 0; i--) {
          const p = activeParticles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            scene.remove(p.mesh);
            activeParticles.splice(i, 1);
            continue;
          }
          p.vy -= 12.0 * dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;
          p.mesh.rotation.y += dt * 8;
          const s = 1 - p.life / p.maxLife;
          p.mesh.scale.setScalar(Math.max(0.01, s));
        }

        for (let i = activeRipples.length - 1; i >= 0; i--) {
          const r = activeRipples[i];
          r.life += dt;
          if (r.life >= r.maxLife) {
            scene.remove(r.mesh);
            activeRipples.splice(i, 1);
            continue;
          }
          const t = r.life / r.maxLife;
          r.mesh.scale.setScalar(0.35 + t * 1.15);
        }

        // 7. Animated City Vehicles (Inner Loop, Mid Loop, Outer West & East Avenues)
        for (let i = 0; i < activeCarBudget; i++) {
          const car = worldAnims.cars[i];
          car.progress = (car.progress + dt * car.speed) % 1;
          const t = car.clockwise ? car.progress : 1 - car.progress;

          let cx = 0;
          let cz = 0;
          let rotY = 0;

          if (car.routeType === 'west_avenue' || car.routeType === 'east_avenue') {
            const xBase = car.routeType === 'west_avenue' ? -28.0 : 28.0;
            const goingSouth = t < 0.5;
            const segT = goingSouth ? t * 2 : (t - 0.5) * 2;
            const span = 19.2;
            cx = xBase + (goingSouth ? -0.52 : 0.52);
            cz = goingSouth ? -span + segT * span * 2 : span - segT * span * 2;
            rotY = goingSouth ? 0 : Math.PI;
          } else {
            const r = car.loopRadius;
            const seg = t * 4;
            const side = Math.floor(seg) % 4;
            const local = seg - Math.floor(seg);
            const posAlong = -r + local * (2 * r);
            const laneOffset = car.clockwise ? 0.52 : -0.52;

            if (side === 0) {
              cx = posAlong;
              cz = -r + laneOffset;
              rotY = car.clockwise ? Math.PI / 2 : -Math.PI / 2;
            } else if (side === 1) {
              cx = r - laneOffset;
              cz = posAlong;
              rotY = car.clockwise ? 0 : Math.PI;
            } else if (side === 2) {
              cx = -posAlong;
              cz = r - laneOffset;
              rotY = car.clockwise ? -Math.PI / 2 : Math.PI / 2;
            } else {
              cx = -r + laneOffset;
              cz = -posAlong;
              rotY = car.clockwise ? Math.PI : 0;
            }
          }

          car.mesh.position.set(cx, 0.04, cz);
          car.mesh.rotation.y = rotY;
        }

        // 7b. Instanced Walking Pedestrians along Sidewalks, Parks & Commercial Boulevards
        const pedPaceFactor =
          (activeWeather === 'rain' ? 1.25 : 1.0) * (targetNightFactor > 0.65 ? 0.72 : 1.0);
        for (let i = 0; i < activePedBudget; i++) {
          const ped = worldAnims.pedestrians[i];
          const dir = ped.forward ? 1 : -1;
          ped.progress += dt * ped.speed * pedPaceFactor * dir;
          if (ped.progress >= 1) {
            ped.progress = 1;
            ped.forward = false;
          } else if (ped.progress <= 0) {
            ped.progress = 0;
            ped.forward = true;
          }

          const px = THREE.MathUtils.lerp(ped.startX, ped.endX, ped.progress);
          const pz = THREE.MathUtils.lerp(ped.startZ, ped.endZ, ped.progress);
          const dx = (ped.endX - ped.startX) * (ped.forward ? 1 : -1);
          const dz = (ped.endZ - ped.startZ) * (ped.forward ? 1 : -1);
          const yaw = Math.atan2(dx, dz);
          const strideBob = Math.abs(Math.sin(elapsed * 8.5 + ped.phaseOffset)) * 0.045;

          _pedDummy.rotation.set(0, yaw, 0);
          _pedDummy.scale.set(1, 1, 1);

          _pedDummy.position.set(px, 0.14 + strideBob * 0.35, pz);
          _pedDummy.updateMatrix();
          worldAnims.pedLegsInst.setMatrixAt(i, _pedDummy.matrix);

          _pedDummy.position.set(px, 0.35 + strideBob, pz);
          _pedDummy.updateMatrix();
          worldAnims.pedTorsoInst.setMatrixAt(i, _pedDummy.matrix);

          _pedDummy.position.set(px, 0.54 + strideBob, pz);
          _pedDummy.updateMatrix();
          worldAnims.pedHeadInst.setMatrixAt(i, _pedDummy.matrix);
        }
        worldAnims.pedLegsInst.instanceMatrix.needsUpdate = true;
        worldAnims.pedTorsoInst.instanceMatrix.needsUpdate = true;
        worldAnims.pedHeadInst.instanceMatrix.needsUpdate = true;

        // 8. Smooth Camera Orbit / Focus / Quick Zoom & Rotate
        if (zoomAdjustRef.current !== null) {
          _offsetVec.subVectors(camera.position, controls.target);
          const nextDist = THREE.MathUtils.clamp(
            _offsetVec.length() * zoomAdjustRef.current,
            controls.minDistance,
            controls.maxDistance,
          );
          _offsetVec.setLength(nextDist);
          camera.position.copy(controls.target).add(_offsetVec);
          zoomAdjustRef.current = null;
          cameraAnimRef.current.active = false;
        }

        if (Math.abs(rotateAdjustRef.current) > 0.0001) {
          const step = rotateAdjustRef.current * Math.min(1, dt * 10);
          _offsetVec.subVectors(camera.position, controls.target);
          _offsetVec.applyAxisAngle(THREE.Object3D.DEFAULT_UP, step);
          camera.position.copy(controls.target).add(_offsetVec);
          rotateAdjustRef.current -= step;
          cameraAnimRef.current.active = false;
        }

        if (screenStateRef.current === 'title') {
          const orbitAngle = elapsed * 0.14;
          _vec3.set(Math.cos(orbitAngle) * 32, 21, Math.sin(orbitAngle) * 32);
          camera.position.lerp(_vec3, 1 - Math.exp(-3 * dt));
          controls.target.set(0, 1.2, 0);
        } else if (cameraAnimRef.current.active) {
          const damp = 1 - Math.exp(-6.5 * dt);
          camera.position.lerp(cameraAnimRef.current.pos, damp);
          controls.target.lerp(cameraAnimRef.current.target, damp);
          if (
            camera.position.distanceTo(cameraAnimRef.current.pos) < 0.08 &&
            controls.target.distanceTo(cameraAnimRef.current.target) < 0.08
          ) {
            cameraAnimRef.current.active = false;
          }
        }

        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -27, 27);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, -22, 22);
        controls.update();

        renderer.render(scene, camera);

        // 9. Throttled world-to-screen status badges (~7Hz) for active projects
        const nowMs = performance.now();
        if (nowMs - lastBadgeSync > 140) {
          lastBadgeSync = nowMs;
          if (screenStateRef.current === 'playing' && badgesRef.current) {
            const cw = container.clientWidth || window.innerWidth;
            const ch = container.clientHeight || window.innerHeight;
            const nextBadges: ProjectedPlotBadge[] = [];

            plotRuntimes.forEach((runtime, plotId) => {
              if (!runtime.badgeText) return;
              const plotDef = PLOT_BY_ID[plotId];
              if (!plotDef) return;
              const progressFrac = Math.max(0.28, runtime.displayedProgress / 100);
              const anchorY = runtime.isConstructing
                ? Math.max(2.0, runtime.topY * progressFrac + 0.6)
                : runtime.topY + 0.3;
              const bx = plotDef.worldX + (runtime.buildingGroup?.position.x ?? 0);
              const bz = plotDef.worldZ + (runtime.buildingGroup?.position.z ?? 0);
              _badgeProjVec.set(bx, anchorY, bz).project(camera);
              if (_badgeProjVec.z >= 1) return;
              const sx = ((_badgeProjVec.x + 1) / 2) * cw;
              const sy = ((-_badgeProjVec.y + 1) / 2) * ch;
              if (sx >= 24 && sx <= cw - 24 && sy >= 64 && sy <= ch - 90) {
                nextBadges.push({
                  plotId,
                  x: Math.round(sx),
                  y: Math.round(sy),
                  text: runtime.badgeText,
                  tone: runtime.badgeTone,
                });
              }
            });

            setPlotBadges(nextBadges);
          } else {
            setPlotBadges((prev) => (prev.length > 0 ? [] : prev));
          }
        }

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      const onVisibilityChange = () => {
        isPageHidden = document.hidden;
        if (isPageHidden) {
          cancelAnimationFrame(frameId);
          clearTimeout(frameId);
        } else if (!disposed) {
          clock.getDelta();
          frameId = requestAnimationFrame(tick);
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      if (!isPageHidden) {
        frameId = requestAnimationFrame(tick);
      }

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('resize', onResize);
        resizeObserver?.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

        controls.dispose();
        coinGeo.dispose();
        scaffoldGeo.dispose();
        burstCoinGeo.dispose();
        rippleGeo.dispose();
        geoCache.dispose();
        scene.traverse((obj) => {
          if (obj instanceof THREE.InstancedMesh) {
            obj.geometry.dispose();
          }
        });
        worldAnims.nightStars.geometry.dispose();
        (worldAnims.nightStars.material as THREE.Material).dispose();
        worldAnims.rainLines.geometry.dispose();
        (Object.keys(worldAnims.districtTotems) as DistrictId[]).forEach((did) => {
          worldAnims.districtTotems[did].accentMat.dispose();
        });
        envRT.dispose();
        mats.dispose();
        textures.dispose();
        renderer.dispose();
      };
    }, []);

    return (
      <div className="relative w-full h-full overflow-hidden bg-[#081221]">
        <div ref={mountRef} className="digivora-canvas w-full h-full" />

        {/* Projected Real Estate Construction & Market Offer Badges */}
        {screenState === 'playing' && showFloatingBadges && plotBadges.length > 0 && (
          <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
            {plotBadges.map((badge) => (
              <div
                key={badge.plotId}
                style={{ left: `${badge.x}px`, top: `${badge.y}px` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-md border px-2 py-0.5 font-mono-nums text-[10px] font-bold shadow-md whitespace-nowrap ${
                  badge.tone === 'gold'
                    ? 'border-[#FEF08A] bg-[#D4AF37] text-[#081221]'
                    : badge.tone === 'emerald'
                      ? 'border-emerald-300/70 bg-[#065F46]/95 text-emerald-50'
                      : 'border-amber-300/60 bg-[#0A1628]/92 text-[#F5C451]'
                }`}
              >
                {badge.text}
              </div>
            ))}
          </div>
        )}

        {/* Projected World-to-Screen Floating Coin Collection Popups */}
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {popups.map((popup) => (
            <div
              key={popup.id}
              className="animate-coin-float absolute font-mono-nums text-sm sm:text-base font-extrabold text-[#F5C451] drop-shadow-[0_2px_4px_rgba(8,18,33,0.95)]"
              style={{ left: `${popup.x}px`, top: `${popup.y}px` }}
            >
              {popup.label}
            </div>
          ))}
        </div>

        {webglError && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#081221] p-6 text-center">
            <div className="max-w-md rounded-xl border border-amber-400/30 bg-[#0F2038] p-6 shadow-2xl">
              <h2 className="font-display text-xl font-bold text-amber-300">
                Vue 3D indisponible
              </h2>
              <p className="mt-2 text-sm text-slate-300">{webglError}</p>
            </div>
          </div>
        )}
      </div>
    );
  },
);
