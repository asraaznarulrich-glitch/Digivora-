import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CITY_PLOTS, PLOT_BY_ID } from '../data/catalog';
import { createBuildingMesh, createCityWorldStatic, createPlotPad } from '../three/models';
import { CityMaterials, createCityMaterials } from '../three/materials';
import { createProceduralTextures } from '../three/textures';
import { GameScreenState, GameSettings, PlacedBuilding } from '../types/game';

export interface CityViewportHandle {
  resetCamera: () => void;
  focusPlot: (plotId: string) => void;
  spawnCoinBurst: (plotId: string) => void;
}

interface CityViewportProps {
  screenState: GameScreenState;
  buildings: PlacedBuilding[];
  selectedPlotId: string | null;
  daylightMode: GameSettings['daylightMode'];
  dayNightCycle: boolean;
  showFloatingBadges: boolean;
  onSelectPlot: (plotId: string | null) => void;
}

// Pre-allocated math & color helpers (zero GC inside animation loop)
const _vec3 = new THREE.Vector3();
const _targetCameraPos = new THREE.Vector3(27, 23, 27);
const _targetControlsLook = new THREE.Vector3(0, 0.5, 0);
const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _skyTarget = new THREE.Color();
const _sunTarget = new THREE.Color();
const _hemiSkyTarget = new THREE.Color();
const _hemiGroundTarget = new THREE.Color();
const _ambientTarget = new THREE.Color();

interface LightingKeyframe {
  phase: number; // 0..1
  sky: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  ambientColor: number;
  ambientIntensity: number;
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
  },
  {
    // 0.76 — Deep City Night
    phase: 0.76,
    sky: 0x0f1c33,
    sunColor: 0x93c5fd,
    sunIntensity: 0.72,
    hemiSky: 0x1e3a8a,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.42,
    ambientColor: 0x3b82f6,
    ambientIntensity: 0.16,
  },
];

const DAY_NIGHT_CYCLE_SECONDS = 48;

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
  },
};

interface PlotRuntime {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  padMesh: THREE.Mesh;
  borderMesh: THREE.Mesh;
  buildingGroup: THREE.Group | null;
  buildingKey: string | null;
  popProgress: number;
  coinIndicator: THREE.Mesh;
  hasReadyRevenue: boolean;
}

interface CoinParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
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

export const CityViewport = React.forwardRef<CityViewportHandle, CityViewportProps>(
  function CityViewport(
    {
      screenState,
      buildings,
      selectedPlotId,
      daylightMode,
      dayNightCycle,
      showFloatingBadges,
      onSelectPlot,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [webglError, setWebglError] = useState<string | null>(null);

    // Mutable refs read inside the stable WebGL loop without tearing down the canvas
    const screenStateRef = useRef(screenState);
    const buildingsRef = useRef(buildings);
    const selectedPlotRef = useRef(selectedPlotId);
    const daylightRef = useRef(daylightMode);
    const dayNightCycleRef = useRef(dayNightCycle);
    const badgesRef = useRef(showFloatingBadges);
    const onSelectPlotRef = useRef(onSelectPlot);

    screenStateRef.current = screenState;
    buildingsRef.current = buildings;
    selectedPlotRef.current = selectedPlotId;
    daylightRef.current = daylightMode;
    dayNightCycleRef.current = dayNightCycle;
    badgesRef.current = showFloatingBadges;
    onSelectPlotRef.current = onSelectPlot;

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
    const burstQueueRef = useRef<string[]>([]);

    useImperativeHandle(ref, () => ({
      resetCamera: () => {
        cameraAnimRef.current.pos.set(27, 23, 27);
        cameraAnimRef.current.target.set(0, 0.5, 0);
        cameraAnimRef.current.active = true;
      },
      focusPlot: (plotId: string) => {
        const plot = PLOT_BY_ID[plotId];
        if (!plot) return;
        cameraAnimRef.current.target.set(plot.worldX, 0.8, plot.worldZ);
        cameraAnimRef.current.pos.set(plot.worldX + 15, 14, plot.worldZ + 15);
        cameraAnimRef.current.active = true;
      },
      spawnCoinBurst: (plotId: string) => {
        burstQueueRef.current.push(plotId);
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglError('WebGL is unavailable in this browser environment.');
        return;
      }

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      renderer.setSize(width, height);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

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
      scene.fog = new THREE.FogExp2(initialMood.sky, 0.0082);

      // Studio PBR Environment Map on every device
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();

      // Isometric-style Perspective Camera (rich architectural depth with crisp readability)
      const camera = new THREE.PerspectiveCamera(36, width / height, 0.5, 220);
      camera.position.set(27, 23, 27);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.screenSpacePanning = false;
      controls.minDistance = 12;
      controls.maxDistance = 54;
      controls.minPolarAngle = Math.PI / 6;
      controls.maxPolarAngle = Math.PI / 2.28;
      controls.target.set(0, 0.5, 0);
      controls.rotateSpeed = 0.72;
      controls.panSpeed = 0.85;
      controls.zoomSpeed = 0.9;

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
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 95;
      sunLight.shadow.camera.left = -26;
      sunLight.shadow.camera.right = 26;
      sunLight.shadow.camera.top = 26;
      sunLight.shadow.camera.bottom = -26;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
      scene.add(sunLight);

      const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
      rimLight.position.set(-22, 16, -24);
      scene.add(rimLight);

      // Procedural Textures, Materials, and Static City World
      const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
      const mats: CityMaterials = createCityMaterials(textures, isSoftwareGl);
      const animatedCars = createCityWorldStatic(scene, mats);

      // Interactive City Plots + Floating Coin Indicators
      const plotRuntimes = new Map<string, PlotRuntime>();
      const clickableMeshes: THREE.Mesh[] = [];
      const coinGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.14, 16);
      coinGeo.rotateX(Math.PI / 2);

      for (const plot of CITY_PLOTS) {
        const pad = createPlotPad(plot.id, mats);
        pad.group.position.set(plot.worldX, 0, plot.worldZ);
        scene.add(pad.group);
        clickableMeshes.push(pad.hitMesh);

        const coinIndicator = new THREE.Mesh(coinGeo, mats.coinGold);
        coinIndicator.visible = false;
        coinIndicator.position.set(0, 4.2, 0);
        pad.group.add(coinIndicator);

        plotRuntimes.set(plot.id, {
          group: pad.group,
          hitMesh: pad.hitMesh,
          padMesh: pad.padMesh,
          borderMesh: pad.borderMesh,
          buildingGroup: null,
          buildingKey: null,
          popProgress: 1,
          coinIndicator,
          hasReadyRevenue: false,
        });
      }

      // Pooled Particle Coin Bursts
      const burstCoinGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12);
      burstCoinGeo.rotateX(Math.PI / 2);
      const activeParticles: CoinParticle[] = [];

      const spawnBurstAtPlot = (plotId: string) => {
        const plot = PLOT_BY_ID[plotId];
        if (!plot) return;
        for (let i = 0; i < 8; i++) {
          const mesh = new THREE.Mesh(burstCoinGeo, mats.coinGold);
          mesh.position.set(plot.worldX, 2.8, plot.worldZ);
          scene.add(mesh);
          const angle = (i / 8) * Math.PI * 2 + Math.random() * 0.3;
          const speed = 1.6 + Math.random() * 1.4;
          activeParticles.push({
            mesh,
            vx: Math.cos(angle) * speed,
            vy: 5.2 + Math.random() * 2.2,
            vz: Math.sin(angle) * speed,
            life: 0,
            maxLife: 0.85,
          });
        }
      };

      // Pre-warm shaders once on GPU devices
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Raycasting & Pointer Tracking (distinguishes drag from tap)
      const raycaster = new THREE.Raycaster();
      raycaster.layers.set(1);
      const pointerNDC = new THREE.Vector2();
      let hoveredPlotId: string | null = null;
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
      };

      const onPointerMove = (e: PointerEvent) => {
        if (screenStateRef.current !== 'playing') return;
        const now = performance.now();
        if (now - lastHoverCheck < 40) return;
        lastHoverCheck = now;

        updateNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        const nextHover = hits.length > 0 ? (hits[0].object.userData.plotId as string) : null;
        hoveredPlotId = nextHover;
        renderer.domElement.style.cursor = nextHover ? 'pointer' : 'grab';
      };

      const onPointerUp = (e: PointerEvent) => {
        if (screenStateRef.current !== 'playing') return;
        const dx = e.clientX - pointerDownX;
        const dy = e.clientY - pointerDownY;
        if (Math.hypot(dx, dy) > 8) return; // Was a drag/pan, not a tap

        updateNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const plotId = hits[0].object.userData.plotId as string;
          onSelectPlotRef.current(plotId);
        } else {
          onSelectPlotRef.current(null);
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      // Resize Handler
      const onResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      // Sync building state into 3D meshes safely
      const syncBuildings = () => {
        const activeByPlot = new Map<string, PlacedBuilding>();
        for (const b of buildingsRef.current) {
          activeByPlot.set(b.plotId, b);
        }

        plotRuntimes.forEach((runtime, plotId) => {
          const placed = activeByPlot.get(plotId);
          const targetKey = placed ? `${placed.type}_${placed.level}` : null;

          if (runtime.buildingKey !== targetKey) {
            if (runtime.buildingGroup) {
              runtime.group.remove(runtime.buildingGroup);
              runtime.buildingGroup.traverse((obj) => {
                if (obj instanceof THREE.Mesh) {
                  obj.geometry.dispose();
                }
              });
              runtime.buildingGroup = null;
            }

            if (placed) {
              const plotDef = PLOT_BY_ID[plotId];
              const bGroup = createBuildingMesh(placed.type, placed.level, mats);
              bGroup.rotation.y = plotDef ? plotDef.facingAngle : 0;
              bGroup.scale.set(1, 0.05, 1);
              runtime.group.add(bGroup);
              runtime.buildingGroup = bGroup;
              runtime.popProgress = 0;

              // Measure approximate height to position floating coin neatly above roof
              const box = new THREE.Box3().setFromObject(bGroup);
              const topY = Math.max(2.6, box.max.y - box.min.y + 1.1);
              runtime.coinIndicator.position.y = topY;
            }
            runtime.buildingKey = targetKey;
          }

          runtime.hasReadyRevenue = Boolean(placed && placed.storedRevenue >= 15);
          runtime.coinIndicator.visible = badgesRef.current && runtime.hasReadyRevenue;

          // Update pad highlight material
          const isSelected = selectedPlotRef.current === plotId;
          const isHovered = hoveredPlotId === plotId;
          runtime.padMesh.material = isSelected
            ? mats.plotSelected
            : isHovered
              ? mats.plotHover
              : mats.plotBase;
          runtime.borderMesh.material = isSelected ? mats.goldMetal : mats.navyTrim;
        });
      };

      // Animation Loop with Software-WebGL Pacing
      const clock = new THREE.Clock();
      let frameId = 0;
      let disposed = false;
      let cycleElapsed = DAY_NIGHT_CYCLE_SECONDS * 0.22; // Start near bright morning

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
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
        if (disposed) return;
        const rawDt = clock.getDelta();
        const dt = Math.min(rawDt, 0.05);
        const elapsed = clock.elapsedTime;
        const lightDamp = 1 - Math.exp(-3.5 * dt);

        if (dayNightCycleRef.current) {
          // Advance dynamic day/night cycle smoothly
          cycleElapsed = (cycleElapsed + dt) % DAY_NIGHT_CYCLE_SECONDS;
          const phase = cycleElapsed / DAY_NIGHT_CYCLE_SECONDS;

          // Locate surrounding keyframes for smooth wrap-around interpolation
          let k0 = DAY_NIGHT_KEYFRAMES[DAY_NIGHT_KEYFRAMES.length - 1];
          let k1 = DAY_NIGHT_KEYFRAMES[0];
          for (let i = 0; i < DAY_NIGHT_KEYFRAMES.length; i++) {
            const curr = DAY_NIGHT_KEYFRAMES[i];
            const next = DAY_NIGHT_KEYFRAMES[(i + 1) % DAY_NIGHT_KEYFRAMES.length];
            const nextPhase = i + 1 < DAY_NIGHT_KEYFRAMES.length ? next.phase : 1 + next.phase;
            const adjPhase = phase < DAY_NIGHT_KEYFRAMES[0].phase ? phase + 1 : phase;
            if (adjPhase >= curr.phase && adjPhase <= nextPhase) {
              k0 = curr;
              k1 = next;
              const span = nextPhase - curr.phase || 1;
              const alpha = THREE.MathUtils.clamp((adjPhase - curr.phase) / span, 0, 1);

              _skyTarget.lerpColors(_cA.setHex(k0.sky), _cB.setHex(k1.sky), alpha);
              _sunTarget.lerpColors(_cA.setHex(k0.sunColor), _cB.setHex(k1.sunColor), alpha);
              _hemiSkyTarget.lerpColors(_cA.setHex(k0.hemiSky), _cB.setHex(k1.hemiSky), alpha);
              _hemiGroundTarget.lerpColors(_cA.setHex(k0.hemiGround), _cB.setHex(k1.hemiGround), alpha);
              _ambientTarget.lerpColors(_cA.setHex(k0.ambientColor), _cB.setHex(k1.ambientColor), alpha);

              sunLight.intensity = THREE.MathUtils.lerp(k0.sunIntensity, k1.sunIntensity, alpha);
              hemiLight.intensity = THREE.MathUtils.lerp(k0.hemiIntensity, k1.hemiIntensity, alpha);
              ambientLight.intensity = THREE.MathUtils.lerp(k0.ambientIntensity, k1.ambientIntensity, alpha);
              break;
            }
          }

          (scene.background as THREE.Color).lerp(_skyTarget, lightDamp);
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.copy(scene.background as THREE.Color);
          }
          sunLight.color.lerp(_sunTarget, lightDamp);
          hemiLight.color.lerp(_hemiSkyTarget, lightDamp);
          hemiLight.groundColor.lerp(_hemiGroundTarget, lightDamp);
          ambientLight.color.lerp(_ambientTarget, lightDamp);

          // Arc sun/moon position smoothly across the sky
          const sunAngle = phase * Math.PI * 2;
          sunLight.position.set(
            Math.cos(sunAngle) * 30,
            Math.max(12, Math.abs(Math.sin(sunAngle)) * 34 + 12),
            Math.sin(sunAngle) * 24,
          );
          rimLight.intensity = 0.35 + (1 - Math.abs(Math.sin(sunAngle))) * 0.25;
        } else {
          // Static preset mood when cycle is disabled
          const p = MOOD_PALETTES[daylightRef.current];
          (scene.background as THREE.Color).lerp(_skyTarget.setHex(p.sky), lightDamp);
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.copy(scene.background as THREE.Color);
          }
          sunLight.color.lerp(_sunTarget.setHex(p.sunColor), lightDamp);
          sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, p.sunIntensity, lightDamp);
          hemiLight.color.lerp(_hemiSkyTarget.setHex(p.hemiSky), lightDamp);
          hemiLight.groundColor.lerp(_hemiGroundTarget.setHex(p.hemiGround), lightDamp);
          hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, p.hemiIntensity, lightDamp);
          ambientLight.color.lerp(_ambientTarget.setHex(p.ambientColor), lightDamp);
          ambientLight.intensity = THREE.MathUtils.lerp(ambientLight.intensity, p.ambientIntensity, lightDamp);
          sunLight.position.lerp(_vec3.set(26, 36, 20), lightDamp);
          rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, 0.55, lightDamp);
        }

        // Sync 3D buildings & pending bursts
        syncBuildings();
        while (burstQueueRef.current.length > 0) {
          const pid = burstQueueRef.current.shift();
          if (pid) spawnBurstAtPlot(pid);
        }

        // Smooth pop-in animation & floating coin rotation
        plotRuntimes.forEach((runtime) => {
          if (runtime.buildingGroup && runtime.popProgress < 1) {
            runtime.popProgress = Math.min(1, runtime.popProgress + dt * 4.2);
            const t = runtime.popProgress;
            // Elastic ease-out
            const eased = 1 - Math.pow(1 - t, 3);
            runtime.buildingGroup.scale.set(1, 0.1 + 0.9 * eased, 1);
          }
          if (runtime.coinIndicator.visible) {
            runtime.coinIndicator.rotation.y = elapsed * 2.4;
            runtime.coinIndicator.position.y += Math.sin(elapsed * 3.5) * 0.004;
          }
        });

        // Animate pooled burst coins
        for (let i = activeParticles.length - 1; i >= 0; i--) {
          const p = activeParticles[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            scene.remove(p.mesh);
            activeParticles.splice(i, 1);
            continue;
          }
          p.vy -= 11.5 * dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;
          p.mesh.rotation.y += dt * 7;
          const s = 1 - p.life / p.maxLife;
          p.mesh.scale.setScalar(Math.max(0.01, s));
        }

        // Animate city vehicles around square boulevard loops (zero GC)
        for (let i = 0; i < animatedCars.length; i++) {
          const car = animatedCars[i];
          car.progress = (car.progress + dt * car.speed) % 1;
          const t = car.clockwise ? car.progress : 1 - car.progress;
          const r = car.loopRadius;
          const seg = t * 4;
          const side = Math.floor(seg) % 4;
          const local = seg - Math.floor(seg);
          const posAlong = -r + local * (2 * r);
          const laneOffset = car.clockwise ? 0.52 : -0.52;

          let cx = 0;
          let cz = 0;
          let rotY = 0;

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

          car.mesh.position.set(cx, 0.04, cz);
          car.mesh.rotation.y = rotY;
        }

        // Title screen gentle scenic orbit OR smooth focus transition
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

        // Clamp pan target inside city bounds so player never loses the city
        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -22, 22);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, -22, 22);
        controls.update();

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      // Start render loop
      frameId = requestAnimationFrame(tick);

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

        controls.dispose();
        coinGeo.dispose();
        burstCoinGeo.dispose();
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
            obj.geometry.dispose();
          }
        });
        envRT.dispose();
        mats.dispose();
        textures.dispose();
        renderer.dispose();
      };
    }, []);

    return (
      <div className="relative w-full h-full overflow-hidden bg-[#081221]">
        <div ref={mountRef} className="w-full h-full" />
        {webglError && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#081221] p-6 text-center">
            <div className="max-w-md rounded-xl border border-amber-400/30 bg-[#0F2038] p-6 shadow-2xl">
              <h2 className="font-display text-xl font-bold text-amber-300">
                3D Viewport Unavailable
              </h2>
              <p className="mt-2 text-sm text-slate-300">{webglError}</p>
            </div>
          </div>
        )}
      </div>
    );
  },
);
