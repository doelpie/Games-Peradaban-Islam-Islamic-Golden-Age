import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../game/audio';
import { INITIAL_VEHICLES, WORLD_LANDMARKS } from '../game/content';
import { computeHumanoidPose, computeVehicleBodyDynamics } from '../game/locomotion';
import {
  buildWorldColliders,
  resolveCircleAabbMove,
  stepVehicleKinematics,
} from '../game/rules';
import {
  BuildableType,
  BuildPlot,
  CharacterGender,
  GameScreenState,
  PrayerTimeId,
  VehicleState,
  WorldLandmark,
} from '../game/types';
import { Canvas3DFallbackRenderer } from '../three/canvas3dFallback';
import {
  applyHumanoidPose,
  ArticulatedCharacterRig,
  createArticulatedCharacter,
  createFabricBumpTexture,
} from '../three/humanoidRig';
import {
  AnimatedEnvironmentHandles,
  createBuildableStructureMesh,
  createLandmarkMesh,
  createSharedMaterials,
  createUnbuiltPlotMarker,
  createVehicleMesh,
  populateEnvironmentInstancing,
  SharedWorldMaterials,
  VehicleRig,
} from '../three/proceduralAssets';

import {
  evaluateCityTimeState,
  INITIAL_SUPPLY_DELIVERY,
  resetSupplyDelivery,
  stepSupplyDelivery,
  SupplyMissionPhase,
} from '../game/cityCycle';
import {
  buildCoastalMetropolis,
  CoastalMetropolisHandles,
} from '../three/coastalMetropolis';

export interface ProximityContext {
  nearbyLandmark: WorldLandmark | null;
  nearbyPlot: BuildPlot | null;
  nearbyVehicleId: string | null;
  activeVehicleId: string | null;
  activeVehicleLabel: string | null;
  speedKmh: number;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  formattedClock: string;
  livePrayerTime: PrayerTimeId;
  isAdzanActive: boolean;
  isNight: boolean;
  supplyPhase: SupplyMissionPhase;
  supplyTimeRemainingSec: number;
  supplyCompletedCount: number;
}

interface WorldViewportProps {
  screenState: GameScreenState;
  gender: CharacterGender;
  prayerTime: PrayerTimeId;
  plots: BuildPlot[];
  missionTargetPos: { x: number; z: number } | null;
  interactionModalOpen: boolean;
  supplyResetToken: number;
  onProximityUpdate: (ctx: ProximityContext) => void;
  onInteractLandmark: (landmark: WorldLandmark) => void;
  onInteractPlot: (plot: BuildPlot) => void;
  onSupplyEvent: (event: 'picked_up' | 'delivered' | 'expired') => void;
  onHisbahTrafficWarning: () => void;
}

const PRAYER_SKY_THEMES: Record<
  PrayerTimeId,
  {
    skyHex: number;
    fogHex: number;
    sunHex: number;
    sunIntensity: number;
    hemiIntensity: number;
    lampGlow: number;
  }
> = {
  Subuh: {
    skyHex: 0x5c7c92,
    fogHex: 0xa99b91,
    sunHex: 0xffc694,
    sunIntensity: 1.55,
    hemiIntensity: 0.62,
    lampGlow: 1.2,
  },
  Dzuhur: {
    skyHex: 0x82b9df,
    fogHex: 0xd9d2c3,
    sunHex: 0xfff2d6,
    sunIntensity: 2.1,
    hemiIntensity: 0.72,
    lampGlow: 0.35,
  },
  Ashar: {
    skyHex: 0xcab796,
    fogHex: 0xdec8a4,
    sunHex: 0xffc278,
    sunIntensity: 1.9,
    hemiIntensity: 0.64,
    lampGlow: 0.75,
  },
  Maghrib: {
    skyHex: 0x804f42,
    fogHex: 0xb27358,
    sunHex: 0xff8247,
    sunIntensity: 1.45,
    hemiIntensity: 0.54,
    lampGlow: 1.65,
  },
  Isya: {
    skyHex: 0x13222e,
    fogHex: 0x162430,
    sunHex: 0x8db2dc,
    sunIntensity: 0.78,
    hemiIntensity: 0.38,
    lampGlow: 2.2,
  },
};

function probeWebGlCapabilities(): { available: boolean; isSoftwareGl: boolean } {
  if (typeof window !== 'undefined') {
    const forceNoWebGl = new URLSearchParams(window.location.search).get('webgl') === '0';
    if (forceNoWebGl) {
      return { available: false, isSoftwareGl: true };
    }
  }
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      (probeCanvas.getContext('webgl2') as WebGLRenderingContext | WebGL2RenderingContext | null) ||
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null) ||
      (probeCanvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { available: false, isSoftwareGl: true };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl =
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Disabled/i.test(gpu);
    return { available: true, isSoftwareGl };
  } catch {
    return { available: false, isSoftwareGl: true };
  }
}

function tryCreateWebGLRenderer(isSoftwareGl: boolean): THREE.WebGLRenderer | null {
  const attempts: THREE.WebGLRendererParameters[] = [
    {
      antialias: !isSoftwareGl,
      powerPreference: isSoftwareGl ? 'default' : 'high-performance',
    },
    {
      antialias: false,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    },
  ];

  for (const params of attempts) {
    try {
      return new THREE.WebGLRenderer(params);
    } catch {
      // Try next configuration
    }
  }
  return null;
}

// Pre-allocated scratch math helpers (Zero GC in loop)
const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _particleDummy = new THREE.Object3D();
const _sunDir = new THREE.Vector3();
const _swayMat = new THREE.Matrix4();
const _frondMat = new THREE.Matrix4();

export const WorldViewport: React.FC<WorldViewportProps> = ({
  screenState,
  gender,
  prayerTime,
  plots,
  missionTargetPos,
  interactionModalOpen,
  supplyResetToken,
  onProximityUpdate,
  onInteractLandmark,
  onInteractPlot,
  onSupplyEvent,
  onHisbahTrafficWarning,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    screenState,
    gender,
    prayerTime,
    plots,
    missionTargetPos,
    interactionModalOpen,
    onProximityUpdate,
    onInteractLandmark,
    onInteractPlot,
    onSupplyEvent,
    onHisbahTrafficWarning,
  });
  propsRef.current = {
    screenState,
    gender,
    prayerTime,
    plots,
    missionTargetPos,
    interactionModalOpen,
    onProximityUpdate,
    onInteractLandmark,
    onInteractPlot,
    onSupplyEvent,
    onHisbahTrafficWarning,
  };

  const sceneSyncRef = useRef<{
    rebuildPlayerGender?: (g: CharacterGender) => void;
    syncPlots?: (p: BuildPlot[]) => void;
    syncPrayerLighting?: (pt: PrayerTimeId) => void;
    syncWaypoint?: (pos: { x: number; z: number } | null) => void;
    resetSupply?: () => void;
  }>({});

  useEffect(() => {
    sceneSyncRef.current.rebuildPlayerGender?.(gender);
  }, [gender]);

  useEffect(() => {
    sceneSyncRef.current.syncPlots?.(plots);
  }, [plots]);

  useEffect(() => {
    sceneSyncRef.current.syncPrayerLighting?.(prayerTime);
  }, [prayerTime]);

  useEffect(() => {
    sceneSyncRef.current.syncWaypoint?.(missionTargetPos);
  }, [missionTargetPos]);

  useEffect(() => {
    if (supplyResetToken > 0) {
      sceneSyncRef.current.resetSupply?.();
    }
  }, [supplyResetToken]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initW = container.clientWidth || window.innerWidth || 1280;
    const initH = container.clientHeight || window.innerHeight || 720;

    const camera = new THREE.PerspectiveCamera(56, initW / initH, 0.2, 520);
    camera.position.set(0, 3.8, 25);

    const capability = probeWebGlCapabilities();
    const webglRenderer = capability.available
      ? tryCreateWebGLRenderer(capability.isSoftwareGl)
      : null;
    const isSoftwareGl = capability.isSoftwareGl;
    let contextLost = false;

    container.dataset.rendererMode = webglRenderer ? 'webgl' : 'canvas2d-fallback';

    let fallbackRenderer: Canvas3DFallbackRenderer | null = null;
    if (!webglRenderer) {
      fallbackRenderer = new Canvas3DFallbackRenderer();
      fallbackRenderer.setSize(initW, initH);
      container.appendChild(fallbackRenderer.domElement);
    }

    // Shared gameplay simulation state — Golden-hour vista spawn looking northeast toward harbor mosque & monorail
    const playerState = {
      x: -2.2,
      y: 0,
      z: 20,
      vy: 0,
      heading: -0.34,
      turnRate: 0,
      speedNorm: 0,
      onGround: true,
      coyoteTimer: 0,
      walkPhase: 0,
      footstepAccum: 0,
      scaleXZ: 1,
      scaleY: 1,
      limbAngle: 0,
      strideBob: 0,
      activeVehicleId: null as string | null,
    };

    // GTA-style interactive orbit camera offsets (mouse drag + wheel zoom)
    const camOrbit = {
      yawOffset: 0.14,
      pitchOffset: 0.16,
      distance: 6.4,
      dragging: false,
      lastX: 0,
      lastY: 0,
      idleReturnTimer: 0,
    };

    const vehiclesData: VehicleState[] = INITIAL_VEHICLES.map((v) => ({ ...v }));
    // Three autonomous ambient city EVs + Al-Muhtasib (Hisbah) Patrol EV cruising coastal boulevard & ring
    const trafficCars: Array<{
      state: VehicleState;
      progress: number;
      speed: number;
      isHisbahPatrol?: boolean;
      laneX?: number;
      laneDir?: number;
      laneZ?: number;
      rig: VehicleRig | null;
    }> = [
      {
        state: {
          id: 'traffic_hisbah',
          label: 'Patroli Al-Muhtasib',
          kind: 'sedan',
          x: 2.8,
          z: 8,
          heading: Math.PI,
          speed: 7.4,
          colorHex: 0x162a35,
        },
        progress: 0,
        speed: 7.4,
        isHisbahPatrol: true,
        laneX: 2.8,
        laneDir: -1,
        laneZ: 8,
        rig: null,
      },
      {
        state: {
          id: 'traffic_1',
          label: 'Sedan Warga EV',
          kind: 'sedan',
          x: -52,
          z: -20,
          heading: Math.PI,
          speed: 7.5,
          colorHex: 0xd0c6b4,
        },
        progress: 0.12,
        speed: 8.2,
        rig: null,
      },
      {
        state: {
          id: 'traffic_2',
          label: 'Sedan Niaga EV',
          kind: 'sedan',
          x: 52,
          z: 16,
          heading: 0,
          speed: 7.2,
          colorHex: 0x38586b,
        },
        progress: 0.62,
        speed: 7.6,
        rig: null,
      },
    ];

    // Live 24-hour city cycle (starts at 17:08 golden hour matching reference image!)
    let cityHourFloat = 17.13;
    let lastAdzanState = false;
    let hisbahWarnCooldown = 0;
    let supplyState = { ...INITIAL_SUPPLY_DELIVERY };

    const plotAnimScales = new Map<string, number>();
    const plotPrevTypes = new Map<string, BuildableType | null>();
    for (const pl of propsRef.current.plots) {
      plotAnimScales.set(pl.id, 1.0);
      plotPrevTypes.set(pl.id, pl.builtType);
    }

    const citizenSpecs: Array<[CharacterGender, number, number, number, number, number]> = [
      ['pria', 0xeae3d2, 0x244638, -7.1, -30, 26],
      ['pria', 0x26465c, 0xd9c5a0, -14.2, -20, 28],
      ['pria', 0x4b4237, 0xe8dec8, -7.4, 8, 44],
      ['wanita', 0x233845, 0xe6dac6, 7.1, -26, 28],
      ['wanita', 0x45303c, 0xdfd3c3, 14.2, -22, 24],
      ['wanita', 0x1e4a40, 0xede2cf, 7.4, 10, 44],
    ];

    const citizensSim = citizenSpecs.map(([cg, c1, c2, bx, minZ, maxZ], idx) => ({
      gender: cg,
      primaryHex: c1,
      accentHex: c2,
      baseX: bx,
      minZ,
      maxZ,
      z: minZ + idx * 7.5,
      dir: idx % 2 === 0 ? 1 : -1,
      speed: 1.75 + (idx % 3) * 0.22,
      walkPhase: idx * 1.4,
      swing: 0,
      rig: null as ArticulatedCharacterRig | null,
    }));

    let scene: THREE.Scene | null = null;
    let playerContainer: THREE.Group | null = null;
    let playerRig: ArticulatedCharacterRig | null = null;
    let wpRing: THREE.Mesh | null = null;
    let waypointGroup: THREE.Group | null = null;
    let particleMesh: THREE.InstancedMesh | null = null;
    let envHandles: AnimatedEnvironmentHandles | null = null;
    let coastalHandles: CoastalMetropolisHandles | null = null;
    let skySunLight: THREE.DirectionalLight | null = null;
    let skyHemiLight: THREE.HemisphereLight | null = null;
    const vehicleMeshes = new Map<string, VehicleRig>();
    const renderedPlotGroups = new Map<string, THREE.Group>();

    const PARTICLE_CAP = 48;
    const particles = Array.from({ length: PARTICLE_CAP }, () => ({
      x: 0,
      y: -100,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
    }));
    let particleCursor = 0;

    const spawnBurst = (bx: number, by: number, bz: number, count: number) => {
      if (!particleMesh) return;
      for (let i = 0; i < count; i++) {
        const p = particles[particleCursor];
        particleCursor = (particleCursor + 1) % PARTICLE_CAP;
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.6 + Math.random() * 1.8;
        p.x = bx;
        p.y = by;
        p.z = bz;
        p.vx = Math.cos(ang) * spd;
        p.vy = 0.9 + Math.random() * 1.7;
        p.vz = Math.sin(ang) * spd;
        p.maxLife = 0.32 + Math.random() * 0.25;
        p.life = p.maxLife;
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      container.dataset.rendererMode = 'canvas2d-fallback';
      if (!fallbackRenderer && container) {
        fallbackRenderer = new Canvas3DFallbackRenderer();
        fallbackRenderer.setSize(
          container.clientWidth || window.innerWidth,
          container.clientHeight || window.innerHeight,
        );
        if (webglRenderer && webglRenderer.domElement.parentNode === container) {
          webglRenderer.domElement.style.display = 'none';
        }
        container.appendChild(fallbackRenderer.domElement);
      }
    };

    const onContextRestored = () => {
      contextLost = false;
      container.dataset.rendererMode = 'webgl';
      if (webglRenderer) {
        webglRenderer.domElement.style.display = '';
      }
      if (fallbackRenderer && fallbackRenderer.domElement.parentNode === container) {
        container.removeChild(fallbackRenderer.domElement);
        fallbackRenderer = null;
      }
    };

    if (webglRenderer) {
      webglRenderer.outputColorSpace = THREE.SRGBColorSpace;
      webglRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      webglRenderer.toneMappingExposure = 0.78;
      webglRenderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      webglRenderer.setSize(initW, initH);
      webglRenderer.shadowMap.enabled = !isSoftwareGl;
      webglRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
      webglRenderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
      webglRenderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);
      container.appendChild(webglRenderer.domElement);

      scene = new THREE.Scene();
      const initTheme = PRAYER_SKY_THEMES[propsRef.current.prayerTime];
      scene.background = new THREE.Color(initTheme.skyHex);
      scene.fog = new THREE.FogExp2(initTheme.fogHex, 0.0036);

      try {
        const pmremGenerator = new THREE.PMREMGenerator(webglRenderer);
        scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
        pmremGenerator.dispose();
      } catch {
        // Proceed gracefully if PMREM fails on restricted WebGL1 contexts
      }

      const hemiLight = new THREE.HemisphereLight(0x88c2f2, 0xa88a60, initTheme.hemiIntensity);
      hemiLight.position.set(0, 60, 0);
      scene.add(hemiLight);
      skyHemiLight = hemiLight;

      const sunLight = new THREE.DirectionalLight(initTheme.sunHex, initTheme.sunIntensity);
      sunLight.position.set(45, 58, 35);
      sunLight.castShadow = !isSoftwareGl;
      sunLight.shadow.mapSize.set(2048, 2048);
      const d = 62;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 175;
      sunLight.shadow.bias = -0.0004;
      sunLight.shadow.normalBias = 0.025;
      scene.add(sunLight);
      skySunLight = sunLight;

      const rimLight = new THREE.DirectionalLight(0x9dc7ec, 0.52);
      rimLight.position.set(-42, 26, -48);
      scene.add(rimLight);

      const mats: SharedWorldMaterials = createSharedMaterials(webglRenderer, isSoftwareGl);
      const fabricBumpTex = createFabricBumpTexture();
      const charPack = { contactShadowTex: mats.contactShadowTex, fabricBumpTex };

      // Ground valley strictly on west/shoreline side (x <= 14.5) so turquoise coastal harbor sea shines openly!
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(185, 340),
        new THREE.MeshStandardMaterial({
          color: 0xc9b086,
          bumpMap: mats.bumpTex,
          bumpScale: 0.028,
          roughness: 0.94,
          metalness: 0.01,
        }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(-78, 0, 0);
      ground.receiveShadow = true;
      scene.add(ground);

      const centralPlaza = new THREE.Mesh(new THREE.PlaneGeometry(42, 56), mats.courtyardTile);
      centralPlaza.rotation.x = -Math.PI / 2;
      centralPlaza.position.set(-6.5, 0.02, -12);
      centralPlaza.receiveShadow = true;
      scene.add(centralPlaza);

      // Realistic Asphalt Coastal Boulevard & Causeway
      const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 132), mats.asphaltRoad);
      roadNS.rotation.x = -Math.PI / 2;
      roadNS.position.set(0, 0.035, 0);
      roadNS.receiveShadow = true;
      scene.add(roadNS);

      const roadEWMat = mats.asphaltRoad.clone();
      const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 96), roadEWMat);
      roadEW.rotation.x = -Math.PI / 2;
      roadEW.rotation.z = Math.PI / 2;
      roadEW.position.set(-10, 0.038, 4);
      roadEW.receiveShadow = true;
      scene.add(roadEW);

      for (const rz of [-52, 52]) {
        const r = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 72), mats.asphaltRoad);
        r.rotation.x = -Math.PI / 2;
        r.rotation.z = Math.PI / 2;
        r.position.set(-18, 0.032, rz);
        r.receiveShadow = true;
        scene.add(r);
      }
      const westRing = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 114), mats.asphaltRoad);
      westRing.rotation.x = -Math.PI / 2;
      westRing.position.set(-52, 0.034, 0);
      westRing.receiveShadow = true;
      scene.add(westRing);

      for (const lm of WORLD_LANDMARKS) {
        const mesh = createLandmarkMesh(lm.kind, mats);
        mesh.position.set(lm.x, 0, lm.z);
        scene.add(mesh);
      }

      envHandles = populateEnvironmentInstancing(scene, mats, isSoftwareGl);
      coastalHandles = buildCoastalMetropolis(scene, mats, isSoftwareGl);

      const syncPrayerLighting = (pt: PrayerTimeId) => {
        if (!scene) return;
        const theme = PRAYER_SKY_THEMES[pt];
        scene.background = new THREE.Color(theme.skyHex);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(theme.fogHex);
        }
        sunLight.color.setHex(theme.sunHex);
        sunLight.intensity = theme.sunIntensity;
        hemiLight.intensity = theme.hemiIntensity;
        if (envHandles) {
          envHandles.updateSkyForPrayer(pt, _sunDir);
          sunLight.position.copy(_sunDir).multiplyScalar(75);
          sunLight.position.y = Math.max(12, sunLight.position.y);
          envHandles.lampHeadMat.emissiveIntensity = theme.lampGlow;
        }
      };
      syncPrayerLighting(propsRef.current.prayerTime);

      const plotsRoot = new THREE.Group();
      scene.add(plotsRoot);

      const rebuildWebGlPlots = (nextPlots: BuildPlot[]) => {
        for (const plot of nextPlots) {
          const prevType = plotPrevTypes.get(plot.id);
          const existingGroup = renderedPlotGroups.get(plot.id);
          if (!existingGroup || prevType !== plot.builtType) {
            if (existingGroup) {
              plotsRoot.remove(existingGroup);
            }
            const meshGroup =
              plot.builtType === null
                ? createUnbuiltPlotMarker(mats)
                : createBuildableStructureMesh(plot.builtType, mats);
            meshGroup.position.set(plot.x, 0, plot.z);
            meshGroup.rotation.y = plot.rotationY;
            const startScale = plot.builtType !== null && existingGroup ? 0.15 : 1.0;
            meshGroup.scale.set(1, startScale, 1);
            plotsRoot.add(meshGroup);
            renderedPlotGroups.set(plot.id, meshGroup);
            plotAnimScales.set(plot.id, startScale);
            plotPrevTypes.set(plot.id, plot.builtType);
          }
        }
      };
      rebuildWebGlPlots(propsRef.current.plots);

      waypointGroup = new THREE.Group();
      wpRing = new THREE.Mesh(
        new THREE.RingGeometry(1.4, 1.85, 32),
        new THREE.MeshBasicMaterial({
          color: 0xf5c451,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        }),
      );
      wpRing.rotation.x = -Math.PI / 2;
      wpRing.position.y = 0.08;
      waypointGroup.add(wpRing);

      const wpPillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.9, 14, 14, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xf5c451,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      wpPillar.position.y = 7;
      waypointGroup.add(wpPillar);
      scene.add(waypointGroup);

      const syncWaypoint = (pos: { x: number; z: number } | null) => {
        if (!waypointGroup) return;
        if (!pos) {
          waypointGroup.visible = false;
        } else {
          waypointGroup.visible = true;
          waypointGroup.position.set(pos.x, 0, pos.z);
        }
      };
      syncWaypoint(propsRef.current.missionTargetPos);

      // Articulated Realistic Protagonist — Tariq (olive field jacket) & Layla (slate-teal abaya + cream hijab)
      playerContainer = new THREE.Group();
      scene.add(playerContainer);
      playerRig = createArticulatedCharacter(
        propsRef.current.gender,
        propsRef.current.gender === 'pria' ? 0x4c5844 : 0x1f3f4a,
        propsRef.current.gender === 'pria' ? 0x2d362c : 0xe8dfd0,
        charPack,
      );
      playerContainer.add(playerRig.root);
      playerContainer.position.set(playerState.x, 0, playerState.z);

      const rebuildPlayerGender = (g: CharacterGender) => {
        if (!playerContainer || !playerRig) return;
        playerContainer.remove(playerRig.root);
        playerRig = createArticulatedCharacter(
          g,
          g === 'pria' ? 0x4c5844 : 0x1f3f4a,
          g === 'pria' ? 0x2d362c : 0xe8dfd0,
          charPack,
        );
        playerContainer.add(playerRig.root);
      };

      for (const v of vehiclesData) {
        const vm = createVehicleMesh(v, mats);
        vm.root.position.set(v.x, 0, v.z);
        vm.root.rotation.y = v.heading;
        scene.add(vm.root);
        vehicleMeshes.set(v.id, vm);
      }

      for (const tc of trafficCars) {
        const vm = createVehicleMesh(tc.state, mats);
        if (tc.isHisbahPatrol && coastalHandles) {
          // Attach flashing blue/red Al-Muhtasib lightbar on roof
          const barBase = new THREE.Mesh(
            new THREE.BoxGeometry(1.15, 0.08, 0.24),
            mats.darkIron,
          );
          barBase.position.set(0, 1.56, 0.05);
          vm.bodyPivot.add(barBase);
          const lampL = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 0.12, 0.2),
            coastalHandles.hisbahBeaconMatL,
          );
          lampL.position.set(-0.32, 1.62, 0.05);
          vm.bodyPivot.add(lampL);
          const lampR = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 0.12, 0.2),
            coastalHandles.hisbahBeaconMatR,
          );
          lampR.position.set(0.32, 1.62, 0.05);
          vm.bodyPivot.add(lampR);
        }
        vm.root.position.set(tc.state.x, 0, tc.state.z);
        scene.add(vm.root);
        tc.rig = vm;
      }

      for (const c of citizensSim) {
        const rig = createArticulatedCharacter(c.gender, c.primaryHex, c.accentHex, charPack);
        rig.root.position.set(c.baseX, 0, c.z);
        scene.add(rig.root);
        c.rig = rig;
      }

      const particleGeo = new THREE.SphereGeometry(0.11, 6, 6);
      const particleMat = new THREE.MeshBasicMaterial({
        color: 0xefe0bc,
        transparent: true,
        opacity: 0.72,
      });
      particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_CAP);
      particleMesh.frustumCulled = false;
      scene.add(particleMesh);

      if (!isSoftwareGl) {
        webglRenderer.compile(scene, camera);
      }

      sceneSyncRef.current = {
        rebuildPlayerGender,
        syncPlots: rebuildWebGlPlots,
        syncPrayerLighting,
        syncWaypoint,
        resetSupply: () => {
          supplyState = resetSupplyDelivery(supplyState);
        },
      };
    } else {
      sceneSyncRef.current = {
        syncPlots: (nextPlots: BuildPlot[]) => {
          for (const pl of nextPlots) {
            const prevType = plotPrevTypes.get(pl.id);
            if (prevType !== pl.builtType) {
              plotAnimScales.set(pl.id, pl.builtType !== null ? 0.15 : 1.0);
              plotPrevTypes.set(pl.id, pl.builtType);
            }
          }
        },
        resetSupply: () => {
          supplyState = resetSupplyDelivery(supplyState);
        },
      };
    }

    // Unified Keyboard + GTA-style Mouse Orbit Input Hub
    const keysHeld = new Set<string>();
    const keysJustPressed = new Set<string>();

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const code = e.code;
      if (!keysHeld.has(code)) {
        keysJustPressed.add(code);
      }
      keysHeld.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeld.delete(e.code);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (propsRef.current.screenState !== 'playing' || propsRef.current.interactionModalOpen) {
        return;
      }
      camOrbit.dragging = true;
      camOrbit.lastX = e.clientX;
      camOrbit.lastY = e.clientY;
      camOrbit.idleReturnTimer = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!camOrbit.dragging) return;
      const dx = e.clientX - camOrbit.lastX;
      const dy = e.clientY - camOrbit.lastY;
      camOrbit.lastX = e.clientX;
      camOrbit.lastY = e.clientY;
      camOrbit.yawOffset -= dx * 0.0055;
      camOrbit.pitchOffset = THREE.MathUtils.clamp(
        camOrbit.pitchOffset + dy * 0.004,
        -0.12,
        0.65,
      );
      camOrbit.idleReturnTimer = 0;
    };

    const onPointerUp = () => {
      camOrbit.dragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (propsRef.current.screenState !== 'playing' || propsRef.current.interactionModalOpen) {
        return;
      }
      camOrbit.distance = THREE.MathUtils.clamp(camOrbit.distance + e.deltaY * 0.004, 4.4, 11.5);
    };

    const clearInputs = () => {
      keysHeld.clear();
      keysJustPressed.clear();
      camOrbit.dragging = false;
    };

    const onVisibilityChange = () => {
      if (document.hidden) clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', onVisibilityChange);
    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    container.addEventListener('wheel', onWheel, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        webglRenderer?.setSize(w, h);
        fallbackRenderer?.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let timerId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      if (!webglRenderer || contextLost) {
        timerId = window.setTimeout(cb, 50);
        return;
      }
      const gl = webglRenderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        timerId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        timerId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        }
      };
      timerId = window.setTimeout(poll, 5);
    }

    let lastTimeMs = performance.now();
    let elapsedSec = 0;
    let hudSyncAccum = 0;
    let tourAngle = 0.35;

    // Helper: Perimeter Ring Road Position (perimeter = 4 * 104m = 416m around ±52m)
    const sampleRingLoop = (progress: number) => {
      const p = ((progress % 1) + 1) % 1;
      const side = p * 4;
      const half = 52;
      if (side < 1) {
        return { x: -half + side * 104, z: -half, heading: -Math.PI / 2 };
      } else if (side < 2) {
        return { x: half, z: -half + (side - 1) * 104, heading: Math.PI };
      } else if (side < 3) {
        return { x: half - (side - 2) * 104, z: half, heading: Math.PI / 2 };
      } else {
        return { x: -half, z: half - (side - 3) * 104, heading: 0 };
      }
    };

    function tick() {
      if (disposed) return;
      const nowMs = performance.now();
      const rawDt = (nowMs - lastTimeMs) / 1000;
      lastTimeMs = nowMs;
      const dt = Math.min(Math.max(0.001, rawDt), 0.05);
      elapsedSec += dt;
      const curProps = propsRef.current;

      // Animate newly constructed buildings popping up smoothly
      plotAnimScales.forEach((sc, id) => {
        if (sc < 0.999) {
          const nextSc = THREE.MathUtils.damp(sc, 1.0, 8, dt);
          plotAnimScales.set(id, nextSc);
          const grp = renderedPlotGroups.get(id);
          if (grp) grp.scale.set(1, nextSc, 1);
        }
      });

      if (wpRing && waypointGroup?.visible) {
        wpRing.rotation.z += dt * 1.1;
      }

      // Living environment animations (clouds, marble fountain spray, wind-swaying palm fronds)
      if (envHandles && curProps.screenState !== 'paused') {
        for (let i = 0; i < envHandles.cloudSprites.length; i++) {
          const cl = envHandles.cloudSprites[i];
          cl.position.x += dt * (1.2 + (i % 3) * 0.35);
          if (cl.position.x > 135) cl.position.x = -135;
        }

        // Animated sparkling water arcs rising from the courtyard fountain (12.2, 0, -16.2)
        for (let i = 0; i < 24; i++) {
          const phase = ((elapsedSec * 1.35 + i / 24) % 1);
          const ang = (i % 8) * ((Math.PI * 2) / 8) + elapsedSec * 0.25;
          const rad = 0.22 + phase * 1.65;
          const arcY = 1.92 + Math.sin(phase * Math.PI) * 1.15 - phase * 1.32;
          _particleDummy.position.set(
            12.2 + Math.cos(ang) * rad,
            Math.max(0.58, arcY),
            -16.2 + Math.sin(ang) * rad,
          );
          _particleDummy.scale.setScalar(0.75 + Math.sin(phase * Math.PI) * 0.6);
          _particleDummy.updateMatrix();
          envHandles.fountainStreams.setMatrixAt(i, _particleDummy.matrix);
        }
        envHandles.fountainStreams.instanceMatrix.needsUpdate = true;

        // Gentle wind sway on palm fronds (active on GPUs for lush realism)
        if (!isSoftwareGl) {
          const baseMats = envHandles.frondBaseMatrices;
          for (let i = 0; i < baseMats.length; i++) {
            const sway = Math.sin(elapsedSec * 1.85 + i * 0.41) * 0.065;
            _swayMat.makeRotationX(sway);
            _frondMat.copy(baseMats[i]).multiply(_swayMat);
            envHandles.frondPivotInst.setMatrixAt(i, _frondMat);
          }
          envHandles.frondPivotInst.instanceMatrix.needsUpdate = true;
        }
      }

      // Continuous 24h coastal day/sunset/night cycle + Adzan mood trigger
      if (curProps.screenState === 'playing') {
        cityHourFloat = (cityHourFloat + dt * 0.045) % 24;
      }
      const timeState = evaluateCityTimeState(cityHourFloat);
      if (timeState.isAdzanActive && !lastAdzanState && curProps.screenState === 'playing') {
        soundEngine.playAdzanCue();
      }
      lastAdzanState = timeState.isAdzanActive;

      if (hisbahWarnCooldown > 0) {
        hisbahWarnCooldown = Math.max(0, hisbahWarnCooldown - dt);
      }

      if (scene && skySunLight && skyHemiLight) {
        scene.background = new THREE.Color(timeState.skyTopHex);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(timeState.skyHorizonHex);
          scene.fog.density = timeState.isNight ? 0.0044 : 0.0029;
        }
        skySunLight.color.setHex(timeState.sunHex);
        skySunLight.intensity = timeState.sunIntensity;
        skyHemiLight.intensity = timeState.hemiIntensity;
        const elevRad = (timeState.sunElevationDeg * Math.PI) / 180;
        const azim = (cityHourFloat / 24) * Math.PI * 2 - Math.PI * 0.5;
        skySunLight.position.set(
          Math.cos(azim) * 70,
          Math.max(10, Math.sin(elevRad) * 68),
          Math.sin(azim) * 50,
        );
        if (envHandles) {
          envHandles.lampHeadMat.emissiveIntensity = timeState.lampGlow;
          const phi = Math.PI * 0.5 - elevRad;
          const theta = azim;
          _sunDir.setFromSphericalCoords(1, phi, theta);
          envHandles.sky.material.uniforms['sunPosition'].value.copy(_sunDir);
        }
      }

      if (coastalHandles && curProps.screenState !== 'paused') {
        coastalHandles.updateAnimations(
          elapsedSec,
          timeState.isNight,
          timeState.lampGlow,
          supplyState.phase,
        );
      }

      // Autonomous ambient traffic + Al-Muhtasib patrol EV (calms down during Adzan)
      if (curProps.screenState !== 'paused') {
        const pace = timeState.trafficPaceMultiplier;
        for (const tc of trafficCars) {
          const effSpeed = tc.speed * pace;
          if (tc.isHisbahPatrol && tc.laneX !== undefined && tc.laneZ !== undefined) {
            tc.laneZ += (tc.laneDir ?? -1) * effSpeed * dt;
            if (tc.laneZ < -54) {
              tc.laneZ = -54;
              tc.laneDir = 1;
            } else if (tc.laneZ > 54) {
              tc.laneZ = 54;
              tc.laneDir = -1;
            }
            tc.state.x = tc.laneX;
            tc.state.z = tc.laneZ;
            tc.state.heading = (tc.laneDir ?? -1) > 0 ? 0 : Math.PI;
          } else {
            tc.progress = (tc.progress + (effSpeed * dt) / 416) % 1;
            const sample = sampleRingLoop(tc.progress);
            tc.state.x = Math.min(8.5, sample.x);
            tc.state.z = sample.z;
            tc.state.heading = sample.heading;
          }
          if (tc.rig) {
            tc.rig.root.position.set(tc.state.x, 0, tc.state.z);
            tc.rig.root.rotation.y = tc.state.heading;
            tc.rig.bodyPivot.position.y = Math.sin(elapsedSec * 10 + tc.progress * 20) * 0.008;
            for (const w of tc.rig.wheels) {
              w.rotation.x -= effSpeed * dt * 2.2;
            }
          }
        }
      }

      // Lively articulated citizens strolling sidewalks
      for (const c of citizensSim) {
        if (curProps.screenState === 'paused') break;
        c.z += c.dir * c.speed * dt;
        if (c.z > c.maxZ) {
          c.z = c.maxZ;
          c.dir = -1;
        } else if (c.z < c.minZ) {
          c.z = c.minZ;
          c.dir = 1;
        }
        c.walkPhase += c.speed * dt * 2.35;
        c.swing = Math.sin(c.walkPhase) * 0.45;
        if (c.rig) {
          c.rig.root.position.set(c.baseX, 0, c.z);
          c.rig.root.rotation.y = c.dir > 0 ? Math.PI : 0;
          const cPose = computeHumanoidPose({
            timeSec: elapsedSec + c.baseX,
            walkPhase: c.walkPhase,
            speedNorm: 0.58,
            turnRate: 0,
            onGround: true,
            verticalVel: 0,
            isSprinting: false,
          });
          applyHumanoidPose(c.rig, cPose);
        }
      }

      if (curProps.screenState === 'title') {
        tourAngle += dt * 0.1;
        const camX = -10 + Math.sin(tourAngle) * 20;
        const camZ = 42 + Math.cos(tourAngle) * 10;
        camera.position.set(camX, 13.5, camZ);
        camera.lookAt(34, 8.5, -18);
      } else if (curProps.screenState === 'playing') {
        const canControl = !curProps.interactionModalOpen;
        const colliders = buildWorldColliders(curProps.plots);

        let nearbyLandmark: WorldLandmark | null = null;
        let bestLmDist = Infinity;
        for (const lm of WORLD_LANDMARKS) {
          const dist = Math.hypot(playerState.x - lm.x, playerState.z - lm.z);
          if (dist <= lm.radius && dist < bestLmDist) {
            bestLmDist = dist;
            nearbyLandmark = lm;
          }
        }

        let nearbyPlot: BuildPlot | null = null;
        let bestPlotDist = Infinity;
        for (const pl of curProps.plots) {
          const dist = Math.hypot(playerState.x - pl.x, playerState.z - pl.z);
          if (dist <= 8.5 && dist < bestPlotDist) {
            bestPlotDist = dist;
            nearbyPlot = pl;
          }
        }

        let nearbyVehicle: VehicleState | null = null;
        let bestVehDist = Infinity;
        for (const v of vehiclesData) {
          const dist = Math.hypot(playerState.x - v.x, playerState.z - v.z);
          if (dist <= 4.4 && dist < bestVehDist) {
            bestVehDist = dist;
            nearbyVehicle = v;
          }
        }

        // One-shot [F] Enter / Exit Vehicle
        if (canControl && keysJustPressed.has('KeyF')) {
          if (playerState.activeVehicleId) {
            const curVeh = vehiclesData.find((v) => v.id === playerState.activeVehicleId);
            playerState.activeVehicleId = null;
            if (curVeh) {
              curVeh.speed = 0;
              playerState.x = curVeh.x + Math.cos(curVeh.heading) * 2.4;
              playerState.z = curVeh.z - Math.sin(curVeh.heading) * 2.4;
            }
            if (playerContainer) playerContainer.visible = true;
            soundEngine.playVehicleToggle(false);
          } else if (nearbyVehicle) {
            playerState.activeVehicleId = nearbyVehicle.id;
            if (playerContainer) playerContainer.visible = false;
            soundEngine.playVehicleToggle(true);
          }
        }

        // One-shot [E] Interact with Landmark or Build Plot
        if (canControl && keysJustPressed.has('KeyE')) {
          if (nearbyLandmark) {
            curProps.onInteractLandmark(nearbyLandmark);
          } else if (nearbyPlot) {
            curProps.onInteractPlot(nearbyPlot);
          }
        }

        let activeSpeedKmh = 0;

        if (playerState.activeVehicleId) {
          const vehIdx = vehiclesData.findIndex((v) => v.id === playerState.activeVehicleId);
          if (vehIdx >= 0) {
            let throttle = 0;
            let steer = 0;
            if (canControl) {
              if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) throttle += 1;
              if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) throttle -= 1;
              if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) steer += 1;
              if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) steer -= 1;
            }

            const stepped = stepVehicleKinematics(
              vehiclesData[vehIdx],
              throttle,
              steer,
              dt,
              colliders,
            );
            vehiclesData[vehIdx] = stepped.next;
            const vNow = stepped.next;
            activeSpeedKmh = Math.round(Math.abs(vNow.speed) * 3.6);

            playerState.x = vNow.x;
            playerState.z = vNow.z;
            playerState.heading = vNow.heading;

            const dyn = computeVehicleBodyDynamics(throttle, steer, vNow.speed, elapsedSec);

            const vm = vehicleMeshes.get(vNow.id);
            if (vm) {
              vm.root.position.set(vNow.x, 0, vNow.z);
              vm.root.rotation.y = vNow.heading;
              vm.bodyPivot.position.y = dyn.heaveY;
              vm.bodyPivot.rotation.x = THREE.MathUtils.damp(
                vm.bodyPivot.rotation.x,
                dyn.pitch,
                10,
                dt,
              );
              vm.bodyPivot.rotation.z = THREE.MathUtils.damp(
                vm.bodyPivot.rotation.z,
                dyn.roll,
                9,
                dt,
              );
              for (const fp of vm.frontWheelPivots) {
                fp.rotation.y = THREE.MathUtils.damp(fp.rotation.y, dyn.steerAngle, 14, dt);
              }
              for (const w of vm.wheels) {
                w.rotation.x -= vNow.speed * dt * 2.5;
              }
              const braking = throttle < 0 && vNow.speed > 0.5;
              vm.tailLightMat.emissiveIntensity = braking ? 2.4 : 0.75;
            }

            if (Math.abs(vNow.speed) > 4 && Math.random() < 0.35) {
              spawnBurst(vNow.x, 0.15, vNow.z, 1);
            }

            // Mild Hisbah warning if driving recklessly close to strolling citizens
            if (Math.abs(vNow.speed) > 5.0 && hisbahWarnCooldown <= 0) {
              for (const c of citizensSim) {
                if (Math.hypot(vNow.x - c.baseX, vNow.z - c.z) < 2.2) {
                  hisbahWarnCooldown = 7.0;
                  curProps.onHisbahTrafficWarning();
                  break;
                }
              }
            }

            const targetFov = 56 + Math.min(13, Math.abs(vNow.speed) * 0.52);
            camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, dt);
            camera.updateProjectionMatrix();

            if (!camOrbit.dragging && Math.abs(vNow.speed) > 1.2) {
              camOrbit.yawOffset = THREE.MathUtils.damp(camOrbit.yawOffset, 0, 2.2, dt);
            }

            const chaseDist = camOrbit.distance + 3.2;
            const totalYaw = vNow.heading + camOrbit.yawOffset;
            const chaseHeight = 2.4 + Math.sin(camOrbit.pitchOffset + 0.16) * chaseDist * 0.52;
            _desiredCamPos.set(
              vNow.x + Math.sin(totalYaw) * chaseDist,
              Math.max(1.4, chaseHeight),
              vNow.z + Math.cos(totalYaw) * chaseDist,
            );
            const alpha = 1 - Math.exp(-6.5 * dt);
            camera.position.lerp(_desiredCamPos, alpha);
            _camTarget.set(
              vNow.x - Math.sin(vNow.heading) * 3.8,
              1.45,
              vNow.z - Math.cos(vNow.heading) * 3.8,
            );
            camera.lookAt(_camTarget);
          }
        } else {
          let moveForward = 0;
          let turnInput = 0;
          let strafeInput = 0;

          if (canControl) {
            if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) moveForward += 1;
            if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) moveForward -= 1;
            if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) turnInput += 1;
            if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) turnInput -= 1;
            if (keysHeld.has('KeyQ')) strafeInput -= 1;
            if (keysHeld.has('KeyR')) strafeInput += 1;
          }

          const targetTurnRate = turnInput * 2.55;
          playerState.turnRate = THREE.MathUtils.damp(playerState.turnRate, targetTurnRate, 12, dt);
          if (Math.abs(turnInput) > 0.01) {
            playerState.heading += targetTurnRate * dt;
          }

          const isSprinting =
            canControl &&
            (keysHeld.has('ShiftLeft') || keysHeld.has('ShiftRight')) &&
            Math.abs(moveForward) > 0.1;
          const walkSpeed = isSprinting ? 10.6 : 5.8;

          const fwdX = -Math.sin(playerState.heading);
          const fwdZ = -Math.cos(playerState.heading);
          const rightX = Math.cos(playerState.heading);
          const rightZ = -Math.sin(playerState.heading);

          const vx = (fwdX * moveForward + rightX * strafeInput) * walkSpeed;
          const vz = (fwdZ * moveForward + rightZ * strafeInput) * walkSpeed;

          const resolved = resolveCircleAabbMove(
            playerState.x,
            playerState.z,
            playerState.x + vx * dt,
            playerState.z + vz * dt,
            0.65,
            colliders,
          );

          const stepDist = Math.hypot(resolved.x - playerState.x, resolved.z - playerState.z);
          playerState.x = resolved.x;
          playerState.z = resolved.z;
          const instantSpeed = stepDist / Math.max(0.001, dt);
          activeSpeedKmh = Math.round(instantSpeed * 3.6);

          const targetSpeedNorm = Math.min(1, instantSpeed / 9.8);
          playerState.speedNorm = THREE.MathUtils.damp(
            playerState.speedNorm,
            targetSpeedNorm,
            10,
            dt,
          );

          playerState.walkPhase += stepDist * (isSprinting ? 2.15 : 2.65);
          playerState.footstepAccum += stepDist;

          if (playerState.onGround && playerState.footstepAccum > (isSprinting ? 2.5 : 2.1)) {
            playerState.footstepAccum = 0;
            soundEngine.playFootstep();
            spawnBurst(playerState.x, 0.06, playerState.z, 2);
          }

          if (playerState.onGround) {
            playerState.coyoteTimer = 0.1;
          } else {
            playerState.coyoteTimer = Math.max(0, playerState.coyoteTimer - dt);
          }

          if (canControl && keysJustPressed.has('Space') && playerState.coyoteTimer > 0) {
            playerState.vy = 6.8;
            playerState.onGround = false;
            playerState.coyoteTimer = 0;
            playerState.scaleXZ = 0.92;
            playerState.scaleY = 1.09;
            soundEngine.playJump();
            spawnBurst(playerState.x, 0.1, playerState.z, 5);
          }

          if (!playerState.onGround) {
            playerState.vy -= 18.5 * dt;
            playerState.y += playerState.vy * dt;
            if (playerState.y <= 0) {
              playerState.y = 0;
              playerState.vy = 0;
              playerState.onGround = true;
              playerState.scaleXZ = 1.1;
              playerState.scaleY = 0.9;
              spawnBurst(playerState.x, 0.08, playerState.z, 4);
            }
          }

          playerState.scaleXZ = THREE.MathUtils.damp(playerState.scaleXZ, 1, 14, dt);
          playerState.scaleY = THREE.MathUtils.damp(playerState.scaleY, 1, 14, dt);

          // Full Articulated Humanoid Pose Solver (Idle breathing, realistic bipedal stride, sprint lean, jump tuck)
          const pose = computeHumanoidPose({
            timeSec: elapsedSec,
            walkPhase: playerState.walkPhase,
            speedNorm: playerState.speedNorm,
            turnRate: playerState.turnRate,
            onGround: playerState.onGround,
            verticalVel: playerState.vy,
            isSprinting,
          });
          playerState.limbAngle = pose.leftHipPitch;
          playerState.strideBob = pose.pelvisY;

          if (playerRig && playerContainer) {
            applyHumanoidPose(playerRig, pose);
            playerContainer.position.set(playerState.x, playerState.y, playerState.z);
            playerContainer.rotation.y = playerState.heading;
            playerRig.bodyGroup.scale.set(
              playerState.scaleXZ,
              playerState.scaleY,
              playerState.scaleXZ,
            );
          }

          // Cinematic GTA-style third-person over-shoulder / follow camera with dynamic sprint FOV & gentle stride sway
          const targetFov = isSprinting ? 63 : 56;
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5.5, dt);
          camera.updateProjectionMatrix();

          if (!camOrbit.dragging && playerState.speedNorm > 0.2) {
            camOrbit.idleReturnTimer += dt;
            if (camOrbit.idleReturnTimer > 1.2) {
              camOrbit.yawOffset = THREE.MathUtils.damp(camOrbit.yawOffset, 0, 2.4, dt);
            }
          }

          const totalYaw = playerState.heading + camOrbit.yawOffset;
          const camDist = camOrbit.distance;
          const camHeight =
            1.85 + Math.sin(camOrbit.pitchOffset + 0.14) * camDist * 0.65;
          const subtleBob =
            Math.sin(playerState.walkPhase * 2) * (isSprinting ? 0.055 : 0.022) * playerState.speedNorm;

          _desiredCamPos.set(
            playerState.x + Math.sin(totalYaw) * camDist,
            Math.max(1.2, playerState.y + camHeight + subtleBob),
            playerState.z + Math.cos(totalYaw) * camDist,
          );
          const camAlpha = 1 - Math.exp(-8.5 * dt);
          camera.position.lerp(_desiredCamPos, camAlpha);
          _camTarget.set(
            playerState.x - Math.sin(totalYaw) * 2.8,
            playerState.y + 1.52 + subtleBob * 0.4,
            playerState.z - Math.cos(totalYaw) * 2.8,
          );
          camera.lookAt(_camTarget);
        }

        // Step Port Warehouse -> Dapur Umum Baitul Mal Supply Delivery Mission
        const supplyStep = stepSupplyDelivery(supplyState, playerState.x, playerState.z, dt);
        supplyState = supplyStep.next;
        if (supplyStep.event) {
          curProps.onSupplyEvent(supplyStep.event);
        }

        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.12) {
          hudSyncAccum = 0;
          const activeVeh = playerState.activeVehicleId
            ? vehiclesData.find((v) => v.id === playerState.activeVehicleId) || null
            : null;
          curProps.onProximityUpdate({
            nearbyLandmark,
            nearbyPlot,
            nearbyVehicleId: nearbyVehicle?.id || null,
            activeVehicleId: playerState.activeVehicleId,
            activeVehicleLabel: activeVeh?.label || null,
            speedKmh: activeSpeedKmh,
            playerX: playerState.x,
            playerZ: playerState.z,
            playerHeading: playerState.heading,
            formattedClock: timeState.formattedClock,
            livePrayerTime: timeState.prayerTime,
            isAdzanActive: timeState.isAdzanActive,
            isNight: timeState.isNight,
            supplyPhase: supplyState.phase,
            supplyTimeRemainingSec: supplyState.timeRemainingSec,
            supplyCompletedCount: supplyState.completedCount,
          });
        }
      }

      if (particleMesh) {
        for (let i = 0; i < PARTICLE_CAP; i++) {
          const p = particles[i];
          if (p.life > 0) {
            p.life -= dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            p.vy -= 6.5 * dt;
            const s = Math.max(0.01, p.life / p.maxLife);
            _particleDummy.position.set(p.x, Math.max(0.05, p.y), p.z);
            _particleDummy.scale.setScalar(s);
          } else {
            _particleDummy.position.set(0, -100, 0);
            _particleDummy.scale.setScalar(0.001);
          }
          _particleDummy.updateMatrix();
          particleMesh.setMatrixAt(i, _particleDummy.matrix);
        }
        particleMesh.instanceMatrix.needsUpdate = true;
      }

      keysJustPressed.clear();

      if (webglRenderer && scene && !contextLost) {
        webglRenderer.render(scene, camera);
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          rafId = requestAnimationFrame(tick);
        }
      } else if (fallbackRenderer) {
        const skyHex = PRAYER_SKY_THEMES[curProps.prayerTime].skyHex;
        fallbackRenderer.render(camera, {
          timeSec: elapsedSec,
          prayerTime: curProps.prayerTime,
          skyHex,
          plots: curProps.plots,
          plotScales: plotAnimScales,
          missionTargetPos: curProps.missionTargetPos,
          vehicles: [...vehiclesData, ...trafficCars.map((t) => t.state)],
          player: {
            x: playerState.x,
            y: playerState.y,
            z: playerState.z,
            heading: playerState.heading,
            gender: curProps.gender,
            visible: playerState.activeVehicleId === null,
            limbSwing: playerState.limbAngle,
            strideBob: playerState.strideBob,
          },
          citizens: citizensSim.map((c) => ({
            x: c.baseX,
            z: c.z,
            heading: c.dir > 0 ? Math.PI : 0,
            gender: c.gender,
            primaryHex: c.primaryHex,
            accentHex: c.accentHex,
            limbSwing: c.swing,
          })),
        });
        timerId = window.setTimeout(tick, 65);
      }
    }

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('wheel', onWheel);
      if (webglRenderer) {
        webglRenderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        webglRenderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        webglRenderer.dispose();
        if (webglRenderer.domElement.parentNode === container) {
          container.removeChild(webglRenderer.domElement);
        }
      }
      if (fallbackRenderer) {
        fallbackRenderer.dispose();
        if (fallbackRenderer.domElement.parentNode === container) {
          container.removeChild(fallbackRenderer.domElement);
        }
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="world-canvas-mount"
      className="fixed inset-0 w-full h-full overflow-hidden cursor-grab active:cursor-grabbing"
    />
  );
};
