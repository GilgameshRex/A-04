import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Crosshair, Footprints, MousePointerClick } from 'lucide-react';
import {
  GAME_CONFIG,
  getCurrentMoon,
  getDerivedStats,
  type DecorationId,
  type GameSaveState,
  type MoonPhaseConfig,
  type MoonPhaseId,
} from '../gameConfig';
import {
  attachStudioEnvironment,
  createBeaconRing,
  createGroundTexture,
  createStudioRenderer,
  detectSoftwareGl,
  disposeSceneTree,
  startFrameLoop,
} from '../three/runtime';
import {
  buildCourtyardTreeGroup,
  buildDewWellGroup,
  buildFloatingDiamondBeacon,
  buildForestGateGroup,
  buildGardenPlotGroup,
  buildShojiDoorGroup,
  buildStoneLanternGroup,
  createCloudPuffTexture,
  updateGardenPlotVisual,
} from '../three/characterFactory';
import { buildDecorationGroup } from '../three/decorationFactory';
import { FirstPersonController } from '../three/firstPersonController';
import {
  type BoxCollider,
  type CircleCollider,
  type InteractableTarget,
  type RectBounds,
  type YardInteractKind,
} from '../three/worldTypes';
import { teaAudio } from '../audio';
import { MoonIcon, ResourceIcon } from './Icons';
import { CenterScrollPanel } from './CenterScrollPanel';
import { projectToMiniMap, SceneMiniMap, type MiniMapMarker } from './SceneMiniMap';

interface Yard3DSceneProps {
  state: GameSaveState;
  moon: MoonPhaseConfig;
  spawnFrom?: 'start' | 'teahouse' | 'forest';
  inputPaused?: boolean;
  dockCollapsed?: boolean;
  pointerLockWanted?: boolean;
  onPointerLockWantedChange?: (wanted: boolean) => void;
  onPlant: (plotId: number) => void;
  onWater: (plotId: number) => void;
  onHarvest: (plotId: number) => void;
  onClaimDew: () => void;
  onEnterTeaHouse: () => void;
  onEnterMistForest: () => void;
}

const YARD_BOUNDS: RectBounds = { minX: -7.6, maxX: 7.6, minZ: -6.2, maxZ: 6.4 };

const PLOT_POSITIONS: Array<{ id: number; x: number; z: number }> = [
  { id: 0, x: -3.1, z: -1.3 },
  { id: 1, x: -0.6, z: -1.3 },
  { id: 2, x: -3.1, z: 1.5 },
  { id: 3, x: -0.6, z: 1.5 },
];

const DEW_WELL_POS = { x: 3.4, z: 1.1 };
const TEAHOUSE_DOOR_POS = { x: 5.5, z: -3.6 };
const FOREST_GATE_POS = { x: -1.85, z: -5.4 };

const YARD_BOX_COLLIDERS: BoxCollider[] = PLOT_POSITIONS.map((p) => ({
  minX: p.x - 0.92,
  maxX: p.x + 0.92,
  minZ: p.z - 0.92,
  maxZ: p.z + 0.92,
}));

const YARD_CIRCLE_COLLIDERS: CircleCollider[] = [
  { x: DEW_WELL_POS.x, z: DEW_WELL_POS.z, r: 0.98 },
  { x: 4.9, z: 3.6, r: 0.42 },
  { x: -5.3, z: -3.6, r: 0.42 },
  { x: 2.1, z: -4.2, r: 0.42 },
];

const YARD_INTERACTABLES: InteractableTarget<YardInteractKind>[] = [
  ...PLOT_POSITIONS.map((p) => ({
    id: `plot_${p.id}`,
    kind: 'plot' as const,
    plotId: p.id,
    x: p.x,
    y: 0.65,
    z: p.z,
    interactRadius: 3.15,
    approachDistance: 1.75,
    facingMinDot: 0.62,
    label: `第 ${p.id + 1} 號苗圃`,
    subLabel: '星芽茶田',
  })),
  {
    id: 'dew_well',
    kind: 'dew_well',
    x: DEW_WELL_POS.x,
    y: 1.0,
    z: DEW_WELL_POS.z,
    interactRadius: 3.25,
    approachDistance: 1.85,
    facingMinDot: 0.6,
    label: '晨露井',
    subLabel: '汲取晨露 · 灌溉水源',
  },
  {
    id: 'door_teahouse',
    kind: 'door_teahouse',
    x: TEAHOUSE_DOOR_POS.x,
    y: 1.35,
    z: TEAHOUSE_DOOR_POS.z,
    interactRadius: 3.4,
    approachDistance: 2.0,
    facingMinDot: 0.58,
    label: '茶屋木門',
    subLabel: '進入 3D 茶屋櫃檯',
  },
  {
    id: 'gate_forest',
    kind: 'gate_forest',
    x: FOREST_GATE_POS.x,
    y: 1.45,
    z: FOREST_GATE_POS.z,
    interactRadius: 3.4,
    approachDistance: 2.1,
    facingMinDot: 0.58,
    label: '霧林木門',
    subLabel: '踏入 2D 動畫霧林',
  },
];

function getMoonPalette(id: MoonPhaseId) {
  if (id === 'full_moon') {
    return {
      sky: 0x162430,
      fog: 0x14222c,
      key: 0xfff0cc,
      keyInt: 2.0,
      hemiSky: 0x9fc0de,
      moonColor: 0xfff4d2,
      starOpacity: 0.42,
      cloudTint: 0xadc2d4,
      cloudOpacity: 0.38,
      shadowOffsetX: 5.5,
    };
  }
  if (id === 'crescent_moon') {
    return {
      sky: 0x101c26,
      fog: 0x101c24,
      key: 0xf2d9a0,
      keyInt: 1.55,
      hemiSky: 0x7ba0bf,
      moonColor: 0xf3dca2,
      starOpacity: 0.72,
      cloudTint: 0x7d99b0,
      cloudOpacity: 0.32,
      shadowOffsetX: 1.35,
    };
  }
  return {
    sky: 0x0c161e,
    fog: 0x0b151c,
    key: 0x9ec8c4,
    keyInt: 1.28,
    hemiSky: 0x5c808f,
    moonColor: 0x9fd0ca,
    starOpacity: 0.94,
    cloudTint: 0x526e7e,
    cloudOpacity: 0.28,
    shadowOffsetX: 0.25,
  };
}

export function Yard3DScene({
  state,
  moon,
  spawnFrom = 'start',
  inputPaused = false,
  dockCollapsed = false,
  pointerLockWanted: pointerLockWantedProp,
  onPointerLockWantedChange,
  onPlant,
  onWater,
  onHarvest,
  onClaimDew,
  onEnterTeaHouse,
  onEnterMistForest,
}: Yard3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playerArrowRef = useRef<SVGGElement | null>(null);
  const controllerRef = useRef<FirstPersonController<YardInteractKind> | null>(null);
  const plotGroupsRef = useRef<Map<number, THREE.Group>>(new Map());
  const plotBeaconsRef = useRef<Map<number, THREE.Group>>(new Map());
  const forestBeaconRef = useRef<THREE.Group | null>(null);
  const yardDecosRef = useRef<Map<DecorationId, THREE.Group>>(new Map());
  const dewGemRef = useRef<THREE.Object3D | null>(null);
  const moonLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const moonDiskMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const moonShadowDiskRef = useRef<THREE.Mesh | null>(null);
  const moonShadowMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const starsMatRef = useRef<THREE.PointsMaterial | null>(null);
  const starBaseOpacityRef = useRef<number>(getMoonPalette(moon.id).starOpacity);
  const cloudMatsRef = useRef<THREE.MeshBasicMaterial[]>([]);
  const sceneRef = useRef<THREE.Scene | null>(null);

  const [focused, setFocused] = useState<InteractableTarget<YardInteractKind> | null>(null);
  const [activeScroll, setActiveScroll] = useState<InteractableTarget<YardInteractKind> | null>(null);
  const [autoApproach, setAutoApproach] = useState(true);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [localLockWanted, setLocalLockWanted] = useState(true);

  const lockWanted = pointerLockWantedProp ?? localLockWanted;
  const setLockWanted = (wanted: boolean) => {
    setLocalLockWanted(wanted);
    onPointerLockWantedChange?.(wanted);
  };

  const lockWantedRef = useRef(lockWanted);
  lockWantedRef.current = lockWanted;

  const setLockWantedRef = useRef(setLockWanted);
  setLockWantedRef.current = setLockWanted;

  const pausedRef = useRef(false);
  pausedRef.current = inputPaused || activeScroll !== null;

  const autoApproachRef = useRef(autoApproach);
  autoApproachRef.current = autoApproach;

  const closeScrollAndRelock = () => {
    setActiveScroll(null);
    if (lockWantedRef.current && !inputPaused) {
      controllerRef.current?.requestPointerLock();
    }
  };

  // Exiting modals (save/guide) restores Pointer Lock if still wanted
  const prevInputPausedRef = useRef(inputPaused);
  useEffect(() => {
    if (prevInputPausedRef.current && !inputPaused && !activeScroll && lockWantedRef.current) {
      controllerRef.current?.requestPointerLock();
    }
    prevInputPausedRef.current = inputPaused;
  }, [inputPaused, activeScroll]);

  const nextMoon = useMemo(() => getCurrentMoon(state.moonIndex + 1), [state.moonIndex]);
  const derived = useMemo(
    () => getDerivedStats(state.upgrades, state.equipment),
    [state.upgrades, state.equipment]
  );

  // Esc closes open scroll panel and restores Pointer Lock when preferred
  useEffect(() => {
    if (!activeScroll) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeScrollAndRelock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeScroll, inputPaused]);

  // Mount Three.js FPS Backyard once per spawn
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = createStudioRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const palette = getMoonPalette(moon.id);
    scene.background = new THREE.Color(palette.sky);
    scene.fog = new THREE.FogExp2(palette.fog, 0.045);

    const camera = new THREE.PerspectiveCamera(
      64,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      80
    );

    attachStudioEnvironment(renderer, scene);

    // Warm/cool moonlit lighting rig
    const hemi = new THREE.HemisphereLight(palette.hemiSky, 0x1c2b22, 0.85);
    hemiLightRef.current = hemi;
    scene.add(hemi);

    const moonKey = new THREE.DirectionalLight(palette.key, palette.keyInt);
    moonKey.position.set(9, 14, -8);
    moonKey.castShadow = !isSoftwareGl;
    moonKey.shadow.mapSize.set(1024, 1024);
    moonKey.shadow.camera.left = -12;
    moonKey.shadow.camera.right = 12;
    moonKey.shadow.camera.top = 12;
    moonKey.shadow.camera.bottom = -12;
    moonKey.shadow.bias = -0.0005;
    moonKey.shadow.normalBias = 0.02;
    moonLightRef.current = moonKey;
    scene.add(moonKey);

    const teaDoorGlow = new THREE.PointLight(0xf0c274, 4.2, 8.5, 2);
    teaDoorGlow.position.set(TEAHOUSE_DOOR_POS.x - 0.6, 2.0, TEAHOUSE_DOOR_POS.z + 1.0);
    scene.add(teaDoorGlow);

    const gateGlow = new THREE.PointLight(0x7cd8b8, 2.8, 7.5, 2);
    gateGlow.position.set(FOREST_GATE_POS.x, 1.8, FOREST_GATE_POS.z + 0.6);
    scene.add(gateGlow);

    // Sky moon disk with phase shadow + soft halo
    const moonGroup = new THREE.Group();
    moonGroup.position.set(10, 13.5, -26);
    moonGroup.lookAt(0, 1.6, 0);

    const moonHalo = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 32),
      new THREE.MeshBasicMaterial({
        color: palette.moonColor,
        transparent: true,
        opacity: 0.14,
        fog: false,
        depthWrite: false,
      })
    );
    moonHalo.position.z = -0.15;
    moonGroup.add(moonHalo);

    const moonDiskMat = new THREE.MeshBasicMaterial({ color: palette.moonColor, fog: false });
    moonDiskMatRef.current = moonDiskMat;
    const moonDisk = new THREE.Mesh(new THREE.CircleGeometry(2.15, 32), moonDiskMat);
    moonGroup.add(moonDisk);

    const moonShadowMat = new THREE.MeshBasicMaterial({ color: palette.sky, fog: false });
    moonShadowMatRef.current = moonShadowMat;
    const moonShadowDisk = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), moonShadowMat);
    moonShadowDisk.position.set(palette.shadowOffsetX, 0.28, 0.06);
    moonShadowDiskRef.current = moonShadowDisk;
    moonGroup.add(moonShadowDisk);
    scene.add(moonGroup);

    // Dynamic twinkling starfield dome
    const starCount = 240;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42 + 0.08; // upper hemisphere
      const r = 36 + Math.random() * 14;
      starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      starPos[i * 3 + 1] = Math.sin(phi) * r + 3;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starsMat = new THREE.PointsMaterial({
      color: 0xeef5ff,
      size: 0.24,
      transparent: true,
      opacity: palette.starOpacity,
      fog: false,
      depthWrite: false,
    });
    starsMatRef.current = starsMat;
    const starField = new THREE.Points(starGeo, starsMat);
    scene.add(starField);

    // Drifting moonlit cloud ribbons
    const cloudTex = createCloudPuffTexture();
    const cloudEntries: Array<{ mesh: THREE.Mesh; speed: number; baseX: number }> = [];
    const cloudMats: THREE.MeshBasicMaterial[] = [];
    const cloudSpecs: Array<[number, number, number, number, number, number]> = [
      [-16, 10.5, -24, 15, 7, 0.35],
      [2, 12.2, -28, 18, 8.5, 0.26],
      [18, 9.6, -22, 14, 6.2, 0.4],
      [-24, 11.4, -12, 16, 7.2, 0.28],
      [22, 11.8, -8, 15, 6.8, 0.3],
      [-6, 13.8, -32, 20, 8.5, 0.22],
    ];
    cloudSpecs.forEach(([cx, cy, cz, cw, ch, spd]) => {
      const cMat = new THREE.MeshBasicMaterial({
        map: cloudTex,
        color: palette.cloudTint,
        transparent: true,
        opacity: palette.cloudOpacity,
        fog: false,
        depthWrite: false,
      });
      cloudMats.push(cMat);
      const cm = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), cMat);
      cm.position.set(cx, cy, cz);
      cm.lookAt(0, cy * 0.4, 0);
      scene.add(cm);
      cloudEntries.push({ mesh: cm, speed: spd, baseX: cx });
    });
    cloudMatsRef.current = cloudMats;

    // Extended natural moss-stone courtyard ground (no boxed outdoor walls!)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const groundTex = createGroundTexture('moss_stone', maxAniso);
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(26, 48),
      new THREE.MeshStandardMaterial({
        map: groundTex,
        roughness: 0.92,
        metalness: 0.04,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Stepping stone path guides (door <-> plots <-> forest gate)
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x4b5c5b, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -1 });
    const stones: Array<[number, number, number]> = [
      [4.2, -2.5, 0.52],
      [3.1, -1.7, 0.48],
      [1.8, -0.9, 0.5],
      [0.8, 0.2, 0.44],
      [2.0, 0.8, 0.46],
      [-1.85, -3.2, 0.52],
      [-1.85, -4.3, 0.56],
      [-1.85, 3.3, 0.48],
    ];
    stones.forEach(([sx, sz, r]) => {
      const slab = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, 0.06, 9), slabMat);
      slab.position.set(sx, 0.02, sz);
      slab.receiveShadow = true;
      scene.add(slab);
    });

    // Subtle low bamboo perimeter fence along east/west/south edges
    const bambooMat = new THREE.MeshStandardMaterial({ color: 0x4a503a, roughness: 0.82 });
    const fenceRail = (x1: number, z1: number, x2: number, z2: number) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 6), bambooMat);
      rail.position.set((x1 + x2) / 2, 0.65, (z1 + z2) / 2);
      rail.rotation.z = Math.PI / 2;
      rail.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      scene.add(rail);
    };
    fenceRail(-7.8, -5.8, -3.5, -5.8);
    fenceRail(-0.2, -5.8, 4.2, -5.8);
    fenceRail(-7.8, -5.8, -7.8, 6.2);
    fenceRail(7.8, -1.8, 7.8, 6.2);

    // Natural dense pine grove perimeter outside playable yard
    const treeRing: Array<[number, number, number, number]> = [
      [-9.8, -7.5, 1.35, 0x1a3832],
      [-6.5, -8.8, 1.45, 0x1e4038],
      [-3.9, -9.6, 1.15, 0x17322d],
      [0.6, -9.2, 1.3, 0x1d3b34],
      [3.8, -8.4, 1.2, 0x1b3730],
      [8.4, -7.2, 1.4, 0x1c3d35],
      [10.2, -2.5, 1.35, 0x1b3831],
      [10.4, 2.2, 1.25, 0x1a342e],
      [9.4, 6.4, 1.4, 0x1e4038],
      [-10.2, -2.8, 1.4, 0x18342e],
      [-10.0, 2.6, 1.25, 0x1c3d35],
      [-8.8, 7.2, 1.35, 0x193630],
      [-3.6, 9.2, 1.15, 0x1b3933],
      [3.2, 9.0, 1.22, 0x17322d],
    ];
    const swayTrees: Array<{ obj: THREE.Group; phase: number; amp: number }> = [];
    treeRing.forEach(([tx, tz, sc, tint], idx) => {
      const tree = buildCourtyardTreeGroup(sc, tint);
      tree.position.set(tx, 0, tz);
      scene.add(tree);
      swayTrees.push({ obj: tree, phase: idx * 0.9, amp: 0.016 + (idx % 3) * 0.005 });
    });

    // Decorative stone lanterns
    const lanternPositions: Array<[number, number]> = [
      [4.9, 3.6],
      [-5.3, -3.6],
      [2.1, -4.2],
    ];
    lanternPositions.forEach(([lx, lz]) => {
      const l = buildStoneLanternGroup();
      l.position.set(lx, 0, lz);
      scene.add(l);
    });

    // Interactive props & raycast list
    const rayTargets: THREE.Object3D[] = [];
    const newPlotMap = new Map<number, THREE.Group>();
    const newBeaconMap = new Map<number, THREE.Group>();

    PLOT_POSITIONS.forEach((p) => {
      const g = buildGardenPlotGroup(p.id, `plot_${p.id}`);
      g.position.set(p.x, 0, p.z);
      const st = state.plots.find((pl) => pl.id === p.id);
      if (st) {
        updateGardenPlotVisual(g, st.planted, st.growth, GAME_CONFIG.STARTING.plotGrowthRequired);
      }
      scene.add(g);
      rayTargets.push(g);
      newPlotMap.set(p.id, g);

      // 3D floating golden diamond beacon shown when ready to harvest
      const beacon = buildFloatingDiamondBeacon(0xf0d79a, 0.14);
      beacon.position.set(p.x, 1.55, p.z);
      beacon.visible = Boolean(st && st.planted && st.growth >= GAME_CONFIG.STARTING.plotGrowthRequired);
      scene.add(beacon);
      newBeaconMap.set(p.id, beacon);
    });
    plotGroupsRef.current = newPlotMap;
    plotBeaconsRef.current = newBeaconMap;

    const dewWell = buildDewWellGroup('dew_well');
    dewWell.position.set(DEW_WELL_POS.x, 0, DEW_WELL_POS.z);
    dewGemRef.current = dewWell.getObjectByName('dew_gem') ?? null;
    scene.add(dewWell);
    rayTargets.push(dewWell);
    const dewBeacon = createBeaconRing(0x89cbda, 1.15);
    dewBeacon.position.set(DEW_WELL_POS.x, 0.03, DEW_WELL_POS.z);
    scene.add(dewBeacon);

    const teaDoor = buildShojiDoorGroup('door_teahouse', 0xe8be72);
    teaDoor.position.set(TEAHOUSE_DOOR_POS.x, 0, TEAHOUSE_DOOR_POS.z);
    teaDoor.rotation.y = -0.62;
    scene.add(teaDoor);
    rayTargets.push(teaDoor);

    // Small tea-house eaves wall framing the door
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 3.2, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x2c241d, roughness: 0.9 })
    );
    wall.position.set(TEAHOUSE_DOOR_POS.x + 0.55, 1.6, TEAHOUSE_DOOR_POS.z - 0.55);
    wall.rotation.y = -0.62;
    scene.add(wall);

    const forestGate = buildForestGateGroup('gate_forest');
    forestGate.position.set(FOREST_GATE_POS.x, 0, FOREST_GATE_POS.z);
    scene.add(forestGate);
    rayTargets.push(forestGate);
    const mistVeil = forestGate.getObjectByName('mist_veil');

    const forestBeacon = buildFloatingDiamondBeacon(0x76e0b8, 0.16);
    forestBeacon.position.set(FOREST_GATE_POS.x, 3.35, FOREST_GATE_POS.z + 0.1);
    forestBeacon.visible = !state.expeditionDoneThisCycle;
    scene.add(forestBeacon);
    forestBeaconRef.current = forestBeacon;

    // Unlockable 3D Backyard decorations (pre-built once, toggled live via visible)
    const decoMap = new Map<DecorationId, THREE.Group>();
    const placedSet = new Set(state.decorations.placed);

    const windChime = buildDecorationGroup('wind_chime_arch');
    windChime.position.set(2.85, 0, -2.55);
    windChime.rotation.y = -0.35;
    windChime.visible = placedSet.has('wind_chime_arch');
    scene.add(windChime);
    decoMap.set('wind_chime_arch', windChime);
    const chimePivot0 = windChime.getObjectByName('chime_pivot_0') ?? null;
    const chimePivot1 = windChime.getObjectByName('chime_pivot_1') ?? null;

    const foxStatue = buildDecorationGroup('fox_statue');
    foxStatue.position.set(-3.85, 0, -4.95);
    foxStatue.rotation.y = 0.25;
    foxStatue.visible = placedSet.has('fox_statue');
    scene.add(foxStatue);
    decoMap.set('fox_statue', foxStatue);

    const fountain = buildDecorationGroup('bamboo_fountain');
    fountain.position.set(5.05, 0, 1.55);
    fountain.rotation.y = -0.55;
    fountain.visible = placedSet.has('bamboo_fountain');
    scene.add(fountain);
    decoMap.set('bamboo_fountain', fountain);
    const bambooRocker = fountain.getObjectByName('bamboo_rocker') ?? null;

    yardDecosRef.current = decoMap;

    // Subtle floating fireflies
    const fireflyCount = 28;
    const ffGeo = new THREE.BufferGeometry();
    const ffPositions = new Float32Array(fireflyCount * 3);
    const ffBaseY = new Float32Array(fireflyCount);
    for (let i = 0; i < fireflyCount; i++) {
      ffPositions[i * 3] = (Math.random() - 0.5) * 14;
      ffBaseY[i] = 0.7 + Math.random() * 2.2;
      ffPositions[i * 3 + 1] = ffBaseY[i];
      ffPositions[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
    const fireflies = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({
        color: 0xcff7df,
        size: 0.11,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    );
    scene.add(fireflies);

    // Determine initial first-person spawn position and yaw
    let initX = 0.8;
    let initZ = 4.2;
    let initYaw = 0.15;
    if (spawnFrom === 'teahouse') {
      initX = 3.9;
      initZ = -2.1;
      initYaw = 0.85;
    } else if (spawnFrom === 'forest') {
      initX = -1.85;
      initZ = -3.4;
      initYaw = Math.PI; // looking south into courtyard
    }

    const controller = new FirstPersonController<YardInteractKind>({
      camera,
      domElement: renderer.domElement,
      bounds: YARD_BOUNDS,
      circles: YARD_CIRCLE_COLLIDERS,
      boxes: YARD_BOX_COLLIDERS,
      initialX: initX,
      initialZ: initZ,
      initialYaw: initYaw,
      interactables: YARD_INTERACTABLES,
      raycastObjects: rayTargets,
      isInputPaused: () => pausedRef.current,
      isAutoApproachEnabled: () => autoApproachRef.current,
      isPointerLockWanted: () => lockWantedRef.current,
      onFocusChange: (target) => setFocused(target),
      onInteract: (target) => {
        setActiveScroll(target);
      },
      onPointerLockChange: (locked) => setPointerLocked(locked),
      onPointerLockWantedChange: (wanted) => setLockWantedRef.current(wanted),
      onStep: () => teaAudio.footstep('stone'),
      onPoseChange: (px, pz, pyaw) => {
        const arrow = playerArrowRef.current;
        if (!arrow) return;
        const proj = projectToMiniMap(px, pz, YARD_BOUNDS);
        const deg = (-pyaw * 180) / Math.PI;
        arrow.setAttribute('transform', `translate(${proj.sx.toFixed(1)}, ${proj.sy.toFixed(1)}) rotate(${deg.toFixed(1)})`);
      },
    });
    controllerRef.current = controller;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const stopLoop = startFrameLoop(renderer, scene, camera, isSoftwareGl, (dt, elapsed) => {
      controller.update(dt, elapsed);

      // Gentle firefly bob
      const posAttr = fireflies.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < fireflyCount; i++) {
        posAttr.setY(i, ffBaseY[i] + Math.sin(elapsed * 1.4 + i * 0.9) * 0.24);
      }
      posAttr.needsUpdate = true;

      // Twinkling starfield shimmer
      if (starsMatRef.current) {
        starsMatRef.current.opacity =
          starBaseOpacityRef.current * (0.86 + Math.sin(elapsed * 1.35) * 0.14);
      }

      // Drifting moonlit clouds
      for (let i = 0; i < cloudEntries.length; i++) {
        const c = cloudEntries[i];
        c.mesh.position.x = c.baseX + Math.sin(elapsed * 0.045 * c.speed + i * 1.3) * 4.2;
      }

      // Gentle wind sway on courtyard pines
      for (let i = 0; i < swayTrees.length; i++) {
        const t = swayTrees[i];
        t.obj.rotation.z = Math.sin(elapsed * 0.72 + t.phase) * t.amp;
        t.obj.rotation.x = Math.cos(elapsed * 0.54 + t.phase * 0.7) * (t.amp * 0.5);
      }

      // Rotating floating beacons above ready plots & forest gate
      plotBeaconsRef.current.forEach((b, id) => {
        if (!b.visible) return;
        b.position.y = 1.56 + Math.sin(elapsed * 2.5 + id) * 0.09;
        b.rotation.y = elapsed * 1.35;
      });
      if (forestBeaconRef.current && forestBeaconRef.current.visible) {
        forestBeaconRef.current.position.y = 3.38 + Math.sin(elapsed * 2.0) * 0.1;
        forestBeaconRef.current.rotation.y = elapsed * 1.1;
      }

      // Dew gem calm float (relative to fixed baseY so it never drifts!)
      if (dewGemRef.current) {
        dewGemRef.current.position.y = 0.96 + Math.sin(elapsed * 2.2) * 0.08;
        dewGemRef.current.rotation.y = elapsed * 0.8;
      }

      if (mistVeil) {
        (mistVeil as THREE.Mesh).rotation.z = Math.sin(elapsed * 0.4) * 0.025;
      }

      // Gentle ambient motion on placed 3D decorations
      if (windChime.visible) {
        if (chimePivot0) chimePivot0.rotation.z = Math.sin(elapsed * 1.9) * 0.09;
        if (chimePivot1) chimePivot1.rotation.z = Math.sin(elapsed * 2.2 + 1.1) * 0.1;
      }
      if (fountain.visible && bambooRocker) {
        const wave = Math.sin(elapsed * 0.85);
        bambooRocker.rotation.x = wave > 0.72 ? (wave - 0.72) * 1.4 - 0.14 : -0.14;
      }
    });

    return () => {
      stopLoop();
      window.removeEventListener('resize', onResize);
      controller.dispose();
      controllerRef.current = null;
      disposeSceneTree(scene, renderer);
    };
  }, [spawnFrom]);

  // Sync plot growth visuals & harvest-ready 3D beacons without rebuilding WebGL
  useEffect(() => {
    state.plots.forEach((p) => {
      const g = plotGroupsRef.current.get(p.id);
      if (g) {
        updateGardenPlotVisual(g, p.planted, p.growth, GAME_CONFIG.STARTING.plotGrowthRequired);
      }
      const b = plotBeaconsRef.current.get(p.id);
      if (b) {
        b.visible = p.planted && p.growth >= GAME_CONFIG.STARTING.plotGrowthRequired;
      }
    });
  }, [state.plots]);

  // Sync moon lighting, starlight, clouds & phase silhouette dynamically
  useEffect(() => {
    const palette = getMoonPalette(moon.id);
    starBaseOpacityRef.current = palette.starOpacity;
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(palette.sky);
      sceneRef.current.fog = new THREE.FogExp2(palette.fog, 0.045);
    }
    if (moonLightRef.current) {
      moonLightRef.current.color.setHex(palette.key);
      moonLightRef.current.intensity = palette.keyInt;
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.setHex(palette.hemiSky);
    }
    if (moonDiskMatRef.current) {
      moonDiskMatRef.current.color.setHex(palette.moonColor);
    }
    if (moonShadowMatRef.current) {
      moonShadowMatRef.current.color.setHex(palette.sky);
    }
    if (moonShadowDiskRef.current) {
      moonShadowDiskRef.current.position.x = palette.shadowOffsetX;
    }
    if (starsMatRef.current) {
      starsMatRef.current.opacity = palette.starOpacity;
    }
    cloudMatsRef.current.forEach((mat) => {
      mat.color.setHex(palette.cloudTint);
      mat.opacity = palette.cloudOpacity;
    });
  }, [moon.id]);

  // Sync dew gem & forest gate beacon visibility
  useEffect(() => {
    if (dewGemRef.current) {
      dewGemRef.current.visible = !state.morningDewClaimed;
    }
  }, [state.morningDewClaimed]);

  useEffect(() => {
    if (forestBeaconRef.current) {
      forestBeaconRef.current.visible = !state.expeditionDoneThisCycle;
    }
  }, [state.expeditionDoneThisCycle]);

  // Live toggle 3D backyard decorations when placed/hidden
  useEffect(() => {
    const placedSet = new Set(state.decorations.placed);
    yardDecosRef.current.forEach((group, id) => {
      group.visible = placedSet.has(id);
    });
  }, [state.decorations.placed]);

  const yardMiniMarkers = useMemo<MiniMapMarker[]>(() => {
    const plotMarkers: MiniMapMarker[] = PLOT_POSITIONS.map((p) => {
      const st = state.plots.find((pl) => pl.id === p.id);
      const ready = Boolean(st && st.planted && st.growth >= GAME_CONFIG.STARTING.plotGrowthRequired);
      const tone = ready ? 'ready' : st?.planted ? 'growing' : 'empty';
      return {
        id: `plot_${p.id}`,
        x: p.x,
        z: p.z,
        label: `苗圃 ${p.id + 1}`,
        tone,
        shape: 'rect',
        w: 1.75,
        h: 1.75,
      };
    });
    return [
      ...plotMarkers,
      {
        id: 'dew_well',
        x: DEW_WELL_POS.x,
        z: DEW_WELL_POS.z,
        label: '晨露井',
        tone: state.morningDewClaimed ? 'empty' : 'dew',
      },
      {
        id: 'door_teahouse',
        x: TEAHOUSE_DOOR_POS.x,
        z: TEAHOUSE_DOOR_POS.z,
        label: '茶屋木門',
        tone: 'door',
      },
      {
        id: 'gate_forest',
        x: FOREST_GATE_POS.x,
        z: FOREST_GATE_POS.z,
        label: '霧林木門',
        tone: state.expeditionDoneThisCycle ? 'growing' : 'forest',
      },
    ];
  }, [state.plots, state.morningDewClaimed, state.expeditionDoneThisCycle]);

  const yardObjective = useMemo(() => {
    const readyPlot = state.plots.find(
      (p) => p.planted && p.growth >= GAME_CONFIG.STARTING.plotGrowthRequired
    );
    if (readyPlot) return `第 ${readyPlot.id + 1} 號苗圃已熟成，可前往採收`;
    if (!state.morningDewClaimed) return '前往東側晨露井汲取今夜晨露';
    const emptyPlot = state.plots.find((p) => !p.planted);
    if (emptyPlot) return `第 ${emptyPlot.id + 1} 號苗圃空置，可播種星芽`;
    if (state.activeExpedition) return '霧林探索進行中，從北門繼續';
    if (!state.expeditionDoneThisCycle) return '踏入北側霧林木門採集稀有茶葉';
    return '可推門回茶屋泡茶並推進月相';
  }, [state.plots, state.morningDewClaimed, state.activeExpedition, state.expeditionDoneThisCycle]);

  const activePlot =
    activeScroll?.kind === 'plot'
      ? state.plots.find((p) => p.id === activeScroll.plotId) ?? null
      : null;

  const isOverlayActive = inputPaused || activeScroll !== null;

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] min-h-[520px] overflow-hidden bg-[#0c161e] select-none">
      {/* Isolated empty mount container for WebGL canvas */}
      <div ref={mountRef} className="absolute inset-0 cursor-crosshair" />

      {/* Top-Left Minimal Scene Badge & Next Moon Omen */}
      <div className="pointer-events-none fixed top-[4.75rem] left-4 z-20 flex flex-col gap-1.5 max-w-[min(320px,62vw)]">
        <div className="px-3.5 py-2 rounded-lg bg-[#0d171d]/90 border border-[#2c444d] shadow-md">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm sm:text-base font-semibold text-[#f3eddf] tracking-wide">
              後院星芽田
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1c2e35] text-[#a6e3c9] border border-[#3a6258]">
              FPS 3D
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#aebfc4]">
            <MoonIcon phase={nextMoon.id} size={14} />
            <span>下輪預兆：{nextMoon.name}</span>
          </div>
        </div>
      </div>

      {/* Top-Right Compact FPS Control Toggles (zero backdrop-filter) */}
      <div className="fixed top-[4.75rem] right-4 z-20 flex flex-wrap justify-end items-center gap-2 max-w-[55vw]">
        <button
          type="button"
          onClick={() => setAutoApproach((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs border transition-colors cursor-pointer ${
            autoApproach
              ? 'bg-[#1a302d]/92 border-[#559482] text-[#c8f2e0]'
              : 'bg-[#0f1a20]/90 border-[#2c444d] text-[#8fa4ab] hover:text-[#f3eddf]'
          }`}
          title="開啟時，點擊遠處的苗圃、晨露井或門會自動走近並展開卷軸"
        >
          <Footprints size={13} />
          <span>自動靠近：{autoApproach ? '開' : '關'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (pointerLocked || lockWanted) {
              setLockWanted(false);
              controllerRef.current?.exitPointerLock();
            } else {
              setLockWanted(true);
              controllerRef.current?.requestPointerLock();
            }
          }}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs border transition-colors cursor-pointer ${
            pointerLocked
              ? 'bg-[#31291b]/95 border-[#c8a258] text-[#f5e3b0]'
              : lockWanted
                ? 'bg-[#1a2930]/92 border-[#5c8691] text-[#dbe8eb]'
                : 'bg-[#0f1a20]/90 border-[#2c444d] text-[#c4d3d6] hover:border-[#d9b46a]'
          }`}
          title="預設開啟視角鎖定；按 Alt 可取消或重新鎖定，不鎖定時亦可拖曳畫面轉頭"
        >
          <MousePointerClick size={13} />
          <span>
            {pointerLocked
              ? '已鎖定視角 (Alt 取消)'
              : lockWanted
                ? '點擊鎖定視角 (Alt 取消)'
                : '視角未鎖定 (Alt 鎖定)'}
          </span>
        </button>
      </div>

      {/* Minimal Center Crosshair + Focus Prompt */}
      {!isOverlayActive && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
          <div
            className={`transition-transform duration-150 flex items-center justify-center ${
              focused ? 'scale-125 text-[#f0d79a]' : 'text-[#dfe8e8]/65'
            }`}
          >
            <Crosshair size={focused ? 24 : 18} strokeWidth={focused ? 2 : 1.5} />
          </div>

          {focused && (
            <div className="mt-4 px-3.5 py-1.5 rounded-lg bg-[#0d161b]/92 border border-[#c8a258]/80 shadow-lg text-center animate-soft-in">
              <div className="text-xs sm:text-sm font-display text-[#f5ebd2] tracking-wide">
                {focused.label}
              </div>
              <div className="text-[11px] text-[#a6e3c9] mt-0.5">
                點擊或按 E 互動{focused.subLabel ? ` · ${focused.subLabel}` : ''}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Subtle Bottom-Left Control Hint */}
      <div className="pointer-events-none fixed bottom-16 sm:bottom-4 left-4 z-20 hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0c151a]/88 border border-[#243840] text-[11px] text-[#9cb0b5]">
        <span>WASD 移動</span>
        <span className="text-[#4a626a]">·</span>
        <span>滑鼠轉向（Alt 取消鎖定）</span>
        <span className="text-[#4a626a]">·</span>
        <span>點擊 / E 互動</span>
      </div>

      {/* Bottom-Right Compact MiniMap + Objective */}
      {!isOverlayActive && (
        <SceneMiniMap
          title="後院地圖"
          bounds={YARD_BOUNDS}
          markers={yardMiniMarkers}
          objectiveText={yardObjective}
          playerArrowRef={playerArrowRef}
          className={dockCollapsed ? 'bottom-4' : 'bottom-[4.85rem] sm:bottom-[4.65rem]'}
        />
      )}

      {/* Center-Expanding Vertical Scroll Panels */}
      {activeScroll?.kind === 'plot' && activePlot && (
        <CenterScrollPanel
          title={`第 ${activePlot.id + 1} 號星芽苗圃`}
          subtitle={
            activePlot.planted
              ? activePlot.growth >= GAME_CONFIG.STARTING.plotGrowthRequired
                ? '葉脈已綻出星輝，可以收成了'
                : `生長進度 ${activePlot.growth} / ${GAME_CONFIG.STARTING.plotGrowthRequired}`
              : '鬆軟溫潤的陶圃土壤，尚未播種'
          }
          badge={
            activePlot.planted && activePlot.growth >= GAME_CONFIG.STARTING.plotGrowthRequired
              ? '可收成'
              : activePlot.planted
                ? '培育中'
                : '空地'
          }
          onClose={closeScrollAndRelock}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#aebfc4] bg-[#16252c] border border-[#263c44] rounded-lg px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1.5">
                <ResourceIcon id="dew" size={16} />
                持有晨露：<strong className="text-[#89cbda] tabular-nums">{state.dew}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ResourceIcon id="star_sprout" size={16} />
                星芽葉：<strong className="text-[#a6e3c9] tabular-nums">{state.leaves.star_sprout}</strong>
              </span>
            </div>

            {activePlot.planted && (
              <div className="space-y-1.5">
                <div className="h-2.5 rounded-full bg-[#0a1317] border border-[#263b42] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      activePlot.growth >= GAME_CONFIG.STARTING.plotGrowthRequired
                        ? 'bg-[#d9b46a]'
                        : 'bg-[#6fb5a6]'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        (activePlot.growth / GAME_CONFIG.STARTING.plotGrowthRequired) * 100
                      )}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-[#9cb0b5]">
                  目前收成倍率：×{derived.harvestMultiplier.toFixed(2)}
                  {moon.yardBonusLeaf > 0 ? ` · ${moon.name}額外 +${moon.yardBonusLeaf} 葉` : ''}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {!activePlot.planted && (
                <button
                  type="button"
                  onClick={() => onPlant(activePlot.id)}
                  className="px-5 py-2.5 rounded-lg bg-[#6fb5a6] text-[#0d1618] text-sm font-semibold hover:bg-[#8ecfc1] transition-colors cursor-pointer"
                >
                  播種星芽
                </button>
              )}

              {activePlot.planted &&
                activePlot.growth < GAME_CONFIG.STARTING.plotGrowthRequired && (
                  <button
                    type="button"
                    disabled={state.dew < 1}
                    onClick={() => onWater(activePlot.id)}
                    className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                      state.dew >= 1
                        ? 'bg-[#6eaec0] text-[#0a1418] hover:bg-[#93cad9]'
                        : 'bg-[#1a282f] text-[#5e747b] cursor-not-allowed'
                    }`}
                  >
                    澆灌晨露（-1）
                  </button>
                )}

              {activePlot.planted &&
                activePlot.growth >= GAME_CONFIG.STARTING.plotGrowthRequired && (
                  <button
                    type="button"
                    onClick={() => onHarvest(activePlot.id)}
                    className="px-6 py-2.5 rounded-lg bg-[#d9b46a] text-[#11181c] text-sm font-semibold hover:bg-[#f0d79a] transition-colors cursor-pointer"
                  >
                    採收星芽葉
                  </button>
                )}

              <button
                type="button"
                onClick={closeScrollAndRelock}
                className="px-4 py-2.5 rounded-lg bg-[#192930] text-[#c8d6d8] text-sm hover:bg-[#233841] cursor-pointer"
              >
                收起
              </button>
            </div>
          </div>
        </CenterScrollPanel>
      )}

      {activeScroll?.kind === 'dew_well' && (
        <CenterScrollPanel
          title="庭院晨露井"
          subtitle="靜水映月，每輪月相可汲取清冽晨露"
          badge={state.morningDewClaimed ? '本輪已汲取' : '可汲取'}
          onClose={closeScrollAndRelock}
        >
          <div className="space-y-4">
            <p className="text-sm text-[#c4d2d5] leading-relaxed">
              目前持有晨露{' '}
              <strong className="text-[#89cbda] tabular-nums">{state.dew}</strong> 滴。本輪{' '}
              <span className="text-[#f0d79a]">{moon.name}</span> 可汲取{' '}
              <strong className="text-[#a6e3c9] tabular-nums">
                +{GAME_CONFIG.STARTING.morningDewPerCycle + moon.dewRegenBonus}
              </strong>{' '}
              滴晨露。
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={state.morningDewClaimed}
                onClick={() => onClaimDew()}
                className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  state.morningDewClaimed
                    ? 'bg-[#1a282f] text-[#667d84] cursor-not-allowed'
                    : 'bg-[#7dc2d4] text-[#0b1518] hover:bg-[#9ed5e3]'
                }`}
              >
                {state.morningDewClaimed ? '靜待下輪月相凝露' : '汲取晨露'}
              </button>
              <button
                type="button"
                onClick={closeScrollAndRelock}
                className="px-4 py-2.5 rounded-lg bg-[#192930] text-[#c8d6d8] text-sm hover:bg-[#233841] cursor-pointer"
              >
                離開井邊
              </button>
            </div>
          </div>
        </CenterScrollPanel>
      )}

      {activeScroll?.kind === 'door_teahouse' && (
        <CenterScrollPanel
          title="星芽茶屋木門"
          subtitle="暖燈映照障子紙窗，屋內茶香正盛"
          onClose={closeScrollAndRelock}
        >
          <div className="space-y-4">
            <p className="text-sm text-[#c4d2d5] leading-relaxed">
              推門步入 3D 茶屋櫃檯，可整理茶壺與香爐、招待坐定的常客並進入慢節奏沏茶小遊戲。
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setActiveScroll(null);
                  onEnterTeaHouse();
                }}
                className="px-6 py-2.5 rounded-lg bg-[#d9b46a] text-[#11181c] text-sm font-semibold hover:bg-[#f0d79a] transition-colors cursor-pointer"
              >
                推門進入茶屋
              </button>
              <button
                type="button"
                onClick={closeScrollAndRelock}
                className="px-4 py-2.5 rounded-lg bg-[#192930] text-[#c8d6d8] text-sm hover:bg-[#233841] cursor-pointer"
              >
                再逛一會
              </button>
            </div>
          </div>
        </CenterScrollPanel>
      )}

      {activeScroll?.kind === 'gate_forest' && (
        <CenterScrollPanel
          title="霧林入口"
          subtitle="紙燈微晃，門後便是五步迷霧茶徑"
          badge={state.activeExpedition ? '探索進行中' : state.expeditionDoneThisCycle ? '本輪已歸' : '可出發'}
          onClose={closeScrollAndRelock}
        >
          <div className="space-y-4">
            <p className="text-sm text-[#c4d2d5] leading-relaxed">
              穿過木門將切換至 <strong>2D 動畫霧林</strong>，進行 5 步節點抉擇與採集結算。結束後可選擇回到後院或前往茶屋。
            </p>
            <div className="text-xs text-[#9cb0b5] flex flex-wrap gap-x-4 gap-y-1 bg-[#15242b] border border-[#253b42] rounded-lg px-3.5 py-2.5">
              <span>體力上限：{derived.staminaMax}</span>
              <span>瘴氣抗性：{derived.miasmaMax}</span>
              <span>行囊容量：{derived.satchelLimit} 葉</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setActiveScroll(null);
                  onEnterMistForest();
                }}
                className="px-6 py-2.5 rounded-lg bg-[#6fb5a6] text-[#0b1518] text-sm font-semibold hover:bg-[#8fd0c2] transition-colors cursor-pointer"
              >
                {state.activeExpedition ? '繼續霧林探索' : '踏入霧林'}
              </button>
              <button
                type="button"
                onClick={closeScrollAndRelock}
                className="px-4 py-2.5 rounded-lg bg-[#192930] text-[#c8d6d8] text-sm hover:bg-[#233841] cursor-pointer"
              >
                先回苗圃
              </button>
            </div>
          </div>
        </CenterScrollPanel>
      )}
    </div>
  );
}
