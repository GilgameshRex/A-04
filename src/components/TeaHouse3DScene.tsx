import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Crosshair, Footprints, MousePointerClick } from 'lucide-react';
import {
  AFFINITY_LEVEL_LABELS,
  AFFINITY_THRESHOLDS,
  CODEX_RECIPES,
  DECORATION_CATALOG,
  EQUIPMENT_CATALOG,
  GAME_CONFIG,
  getActiveEquipment,
  getAffinityLevel,
  getDerivedStats,
  GUEST_ROSTER,
  MOOD_META,
  type DecorationId,
  type GameSaveState,
  type GuestId,
  type IncenseId,
  type LeafId,
  type MoonPhaseConfig,
  type RecipeConfig,
  type TeapotId,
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
  buildFloatingDiamondBeacon,
  buildGuestTableGroup,
  buildHangingLanternGroup,
  buildShojiDoorGroup,
  buildTeaStoveCounterGroup,
  GUEST_MODEL_REGISTRY,
  loadGuestModelWithFallback,
  updateCounterEquipmentMeshes,
} from '../three/characterFactory';
import { buildDecorationGroup } from '../three/decorationFactory';
import { FirstPersonController } from '../three/firstPersonController';
import {
  type BoxCollider,
  type CircleCollider,
  type InteractableTarget,
  type RectBounds,
  type TeaHouseInteractKind,
} from '../three/worldTypes';
import { teaAudio } from '../audio';
import { MoonIcon, ResourceIcon } from './Icons';
import { GuestPortrait } from './GuestPortrait';
import { CenterScrollPanel } from './CenterScrollPanel';
import { projectToMiniMap, SceneMiniMap, type MiniMapMarker } from './SceneMiniMap';
import type { BrewResultInfo } from './TeaHouseView';

interface TeaHouse3DSceneProps {
  state: GameSaveState;
  moon: MoonPhaseConfig;
  lastBrewMessage: BrewResultInfo | null;
  inputPaused?: boolean;
  dockCollapsed?: boolean;
  pointerLockWanted?: boolean;
  onPointerLockWantedChange?: (wanted: boolean) => void;
  onStartBrew: (recipe: RecipeConfig) => void;
  onEquipTeapot: (id: TeapotId) => void;
  onUnlockTeapot: (id: TeapotId) => void;
  onEquipIncense: (id: IncenseId) => void;
  onUnlockIncense: (id: IncenseId) => void;
  onUnlockDecoration: (id: DecorationId) => void;
  onToggleDecoration: (id: DecorationId) => void;
  onEnterYard: () => void;
  onGoSkillTree: () => void;
  onAdvanceMoonCycle: () => void;
  onDismissBrewBanner: () => void;
}

const ROOM_BOUNDS: RectBounds = { minX: -5.8, maxX: 5.8, minZ: -3.2, maxZ: 4.5 };
const STOVE_POS = { x: 0, z: -2.25 };
const DOOR_YARD_POS = { x: -4.9, z: 3.1 };

const GUEST_SEATS: Array<{
  guestId: GuestId;
  x: number;
  z: number;
  yaw: number;
  tableX: number;
  tableZ: number;
}> = [
  { guestId: 'chen_yan', x: -3.5, z: -0.25, yaw: 1.2, tableX: -2.55, tableZ: 0.2 },
  { guestId: 'su_ying', x: 3.5, z: -0.25, yaw: -1.2, tableX: 2.55, tableZ: 0.2 },
  { guestId: 'gu_he', x: 2.9, z: 2.75, yaw: -2.25, tableX: 2.0, tableZ: 2.15 },
];

const MIST_TRAVELER_SEAT = {
  guestId: 'mist_traveler' as GuestId,
  x: -3.5,
  z: -2.4,
  yaw: 0.9,
  tableX: -2.65,
  tableZ: -1.78,
};

export function TeaHouse3DScene({
  state,
  moon,
  lastBrewMessage,
  inputPaused = false,
  dockCollapsed = false,
  pointerLockWanted: pointerLockWantedProp,
  onPointerLockWantedChange,
  onStartBrew,
  onEquipTeapot,
  onUnlockTeapot,
  onEquipIncense,
  onUnlockIncense,
  onUnlockDecoration,
  onToggleDecoration,
  onEnterYard,
  onGoSkillTree,
  onAdvanceMoonCycle,
  onDismissBrewBanner,
}: TeaHouse3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playerArrowRef = useRef<SVGGElement | null>(null);
  const controllerRef = useRef<FirstPersonController<TeaHouseInteractKind> | null>(null);
  const counterRef = useRef<THREE.Group | null>(null);
  const teaDecosRef = useRef<Map<DecorationId, THREE.Group>>(new Map());
  const guestBeaconsRef = useRef<Map<GuestId, THREE.Group>>(new Map());
  const guestCupGroupsRef = useRef<Map<GuestId, THREE.Group>>(new Map());
  const focusedIdRef = useRef<string | null>(null);

  const [focused, setFocused] = useState<InteractableTarget<TeaHouseInteractKind> | null>(null);
  const [activeScroll, setActiveScroll] = useState<InteractableTarget<TeaHouseInteractKind> | null>(null);
  const [stoveTab, setStoveTab] = useState<'brew' | 'gear' | 'deco'>('brew');
  const [autoApproach, setAutoApproach] = useState(true);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [localLockWanted, setLocalLockWanted] = useState(true);
  const [servedGuests, setServedGuests] = useState<Partial<Record<GuestId, string>>>({});
  focusedIdRef.current = focused?.id ?? null;

  // Record served teacup color when a brew completes
  useEffect(() => {
    if (!lastBrewMessage) return;
    const hex =
      CODEX_RECIPES.find((r) => r.id === lastBrewMessage.recipeId)?.swatchHex ?? '#d9b46a';
    setServedGuests((prev) => ({ ...prev, [lastBrewMessage.guestId]: hex }));
  }, [lastBrewMessage]);

  const lockWanted = pointerLockWantedProp ?? localLockWanted;
  const setLockWanted = (wanted: boolean) => {
    setLocalLockWanted(wanted);
    onPointerLockWantedChange?.(wanted);
  };

  const lockWantedRef = useRef(lockWanted);
  lockWantedRef.current = lockWanted;

  const setLockWantedRef = useRef(setLockWanted);
  setLockWantedRef.current = setLockWanted;

  const hasMistTraveler = state.codex.discovered.guests.includes('mist_traveler');
  const activeGear = useMemo(() => getActiveEquipment(state.equipment), [state.equipment]);
  const derived = useMemo(
    () => getDerivedStats(state.upgrades, state.equipment),
    [state.upgrades, state.equipment]
  );

  const pausedRef = useRef(false);
  pausedRef.current = inputPaused || activeScroll !== null || lastBrewMessage !== null;

  const autoApproachRef = useRef(autoApproach);
  autoApproachRef.current = autoApproach;

  const closeScrollAndRelock = () => {
    setActiveScroll(null);
    if (lockWantedRef.current && !inputPaused && !lastBrewMessage) {
      controllerRef.current?.requestPointerLock();
    }
  };

  const dismissBrewAndRelock = () => {
    onDismissBrewBanner();
    if (lockWantedRef.current && !inputPaused) {
      controllerRef.current?.requestPointerLock();
    }
  };

  // Exiting modals (brew cancel / save / guide) restores Pointer Lock if still wanted
  const prevInputPausedRef = useRef(inputPaused);
  useEffect(() => {
    if (
      prevInputPausedRef.current &&
      !inputPaused &&
      !activeScroll &&
      !lastBrewMessage &&
      lockWantedRef.current
    ) {
      controllerRef.current?.requestPointerLock();
    }
    prevInputPausedRef.current = inputPaused;
  }, [inputPaused, activeScroll, lastBrewMessage]);

  // Esc closes open scroll or brew result scroll and restores Pointer Lock when preferred
  useEffect(() => {
    if (!activeScroll && !lastBrewMessage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (lastBrewMessage) dismissBrewAndRelock();
        else closeScrollAndRelock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeScroll, lastBrewMessage, onDismissBrewBanner, inputPaused]);

  // Mount Three.js FPS Tea House Interior
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = createStudioRenderer(container, isSoftwareGl);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x14161a);
    scene.fog = new THREE.FogExp2(0x16171a, 0.036);

    const camera = new THREE.PerspectiveCamera(
      65,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      60
    );

    attachStudioEnvironment(renderer, scene);

    // Warm interior lantern lighting paired with cool shoji fill
    const hemi = new THREE.HemisphereLight(0xaabac4, 0x3f2d20, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffdfb0, 1.45);
    keyLight.position.set(2.5, 6.2, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const stoveWarm = new THREE.PointLight(0xf2a55f, 4.5, 8.5, 2);
    stoveWarm.position.set(STOVE_POS.x, 2.0, STOVE_POS.z + 0.6);
    scene.add(stoveWarm);

    const lampL = new THREE.PointLight(0xf4cf8a, 2.6, 8, 2);
    lampL.position.set(-2.6, 2.8, 0.1);
    scene.add(lampL);
    const lampR = new THREE.PointLight(0xf4cf8a, 2.6, 8, 2);
    lampR.position.set(2.6, 2.8, 0.1);
    scene.add(lampR);

    // Hinoki floor planks
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const floorTex = createGroundTexture('hinoki_wood', maxAniso);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(13.2, 10.6),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.04 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle woven tatami seating mats under guests
    const tatamiMat = new THREE.MeshStandardMaterial({ color: 0x4b5c42, roughness: 0.92 });
    const matTrim = new THREE.MeshStandardMaterial({ color: 0x26312d, roughness: 0.85 });
    [[-3.0, -0.35], [3.0, -0.35], [2.4, 2.35]].forEach(([tx, tz]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.03, 2.4), tatamiMat);
      m.position.set(tx, 0.015, tz);
      m.receiveShadow = true;
      const border = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.024, 2.5), matTrim);
      border.position.set(tx, 0.012, tz);
      scene.add(border, m);
    });

    // Enclosed cozy wooden interior walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x2b231d, roughness: 0.88 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(13.2, 4.4, 0.25), wallMat);
    backWall.position.set(0, 2.2, -3.55);
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(13.2, 4.4, 0.25), wallMat);
    frontWall.position.set(0, 2.2, 4.85);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.4, 9.0), wallMat);
    leftWall.position.set(-6.15, 2.2, 0.65);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.4, 9.0), wallMat);
    rightWall.position.set(6.15, 2.2, 0.65);
    scene.add(backWall, frontWall, leftWall, rightWall);

    // Ceiling timber slats
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(13.2, 9.2),
      new THREE.MeshStandardMaterial({ color: 0x201a15, roughness: 0.92 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 4.35, 0.65);
    scene.add(ceiling);

    for (let i = -2; i <= 2; i++) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.22, 0.22), new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.85 }));
      beam.position.set(0, 4.2, i * 1.6);
      scene.add(beam);
    }

    // Backlit shoji windows along back & right walls
    const shojiGlow = new THREE.MeshStandardMaterial({
      color: 0xf4e3be,
      emissive: new THREE.Color(0xdba85a),
      emissiveIntensity: 0.34,
      roughness: 0.65,
    });
    const winBack = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 0.08), shojiGlow);
    winBack.position.set(0, 2.35, -3.4);
    const winRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 3.6), shojiGlow);
    winRight.position.set(6.0, 2.35, -0.2);
    scene.add(winBack, winRight);

    // Decorative lattice over back shoji window
    const latticeMat = new THREE.MeshStandardMaterial({ color: 0x3d2a1d, roughness: 0.84 });
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 0.1), latticeMat);
      bar.position.set(i * 0.72, 2.35, -3.38);
      scene.add(bar);
    }

    // Hanging lanterns
    const lanterns: THREE.Group[] = [];
    [[-2.5, 4.15, 0.15], [2.5, 4.15, 0.15], [0, 4.15, -1.7]].forEach(([lx, ly, lz]) => {
      const lan = buildHangingLanternGroup();
      lan.position.set(lx, ly, lz);
      scene.add(lan);
      lanterns.push(lan);
    });

    // Stove Counter + live equipped teapot & incense meshes
    const counter = buildTeaStoveCounterGroup('stove');
    counter.position.set(STOVE_POS.x, 0, STOVE_POS.z);
    updateCounterEquipmentMeshes(counter, state.equipment.teapot, state.equipment.incense);
    counterRef.current = counter;
    scene.add(counter);
    const stoveBeacon = createBeaconRing(0xd9b46a, 0.78);
    stoveBeacon.position.set(STOVE_POS.x, 0.03, STOVE_POS.z + 1.05);
    scene.add(stoveBeacon);

    // Unlockable 3D Tea House decorations (toggled live without rebuilding WebGL)
    const decoMap = new Map<DecorationId, THREE.Group>();
    const placedSet = new Set(state.decorations.placed);

    const scrollArt = buildDecorationGroup('moon_scroll_art');
    scrollArt.position.set(-4.15, 2.34, -3.39);
    scrollArt.visible = placedSet.has('moon_scroll_art');
    scene.add(scrollArt);
    decoMap.set('moon_scroll_art', scrollArt);

    const plumVase = buildDecorationGroup('plum_vase');
    plumVase.position.set(1.68, 0.96, -2.28);
    plumVase.visible = placedSet.has('plum_vase');
    scene.add(plumVase);
    decoMap.set('plum_vase', plumVase);

    const screen = buildDecorationGroup('star_folding_screen');
    screen.position.set(4.55, 0, -2.18);
    screen.rotation.y = -0.72;
    screen.visible = placedSet.has('star_folding_screen');
    scene.add(screen);
    decoMap.set('star_folding_screen', screen);

    teaDecosRef.current = decoMap;

    // Gentle rising steam particles from teapot
    const steamCount = 16;
    const steamGeo = new THREE.BufferGeometry();
    const steamPos = new Float32Array(steamCount * 3);
    const steamSeed = new Float32Array(steamCount);
    for (let i = 0; i < steamCount; i++) {
      steamSeed[i] = Math.random();
      steamPos[i * 3] = STOVE_POS.x + (Math.random() - 0.5) * 0.18;
      steamPos[i * 3 + 1] = 1.32 + steamSeed[i] * 0.9;
      steamPos[i * 3 + 2] = STOVE_POS.z + (Math.random() - 0.5) * 0.18;
    }
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
    const steam = new THREE.Points(
      steamGeo,
      new THREE.PointsMaterial({
        color: 0xf4eee0,
        size: 0.16,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      })
    );
    scene.add(steam);

    // Door back to backyard
    const yardDoor = buildShojiDoorGroup('door_yard', 0x93d4c4);
    yardDoor.position.set(DOOR_YARD_POS.x, 0, DOOR_YARD_POS.z);
    yardDoor.rotation.y = Math.PI * 0.68;
    scene.add(yardDoor);

    const rayTargets: THREE.Object3D[] = [counter, yardDoor];

    const interactables: InteractableTarget<TeaHouseInteractKind>[] = [
      {
        id: 'stove',
        kind: 'stove',
        x: STOVE_POS.x,
        y: 1.15,
        z: STOVE_POS.z,
        interactRadius: 3.3,
        approachDistance: 1.65,
        facingMinDot: 0.55,
        label: '茶爐與櫃檯',
        subLabel: '沖泡茗茶 · 更換器具 · 推進月相',
      },
      {
        id: 'door_yard',
        kind: 'door_yard',
        x: DOOR_YARD_POS.x,
        y: 1.35,
        z: DOOR_YARD_POS.z,
        interactRadius: 3.2,
        approachDistance: 1.85,
        facingMinDot: 0.55,
        label: '後院木門',
        subLabel: '返回 3D 後院星芽田',
      },
    ];

    const boxColliders: BoxCollider[] = [
      { minX: STOVE_POS.x - 2.02, maxX: STOVE_POS.x + 2.02, minZ: STOVE_POS.z - 0.68, maxZ: STOVE_POS.z + 0.68 },
    ];
    const circleColliders: CircleCollider[] = [];

    const activeSeats = hasMistTraveler ? [...GUEST_SEATS, MIST_TRAVELER_SEAT] : GUEST_SEATS;
    const guestActors: Array<{
      guestId: GuestId;
      interactId: string;
      x: number;
      z: number;
      baseYaw: number;
      torso: THREE.Object3D | null;
      head: THREE.Object3D | null;
    }> = [];
    const cupMap = new Map<GuestId, THREE.Group>();
    const beaconMap = new Map<GuestId, THREE.Group>();
    let disposed = false;

    activeSeats.forEach((seat) => {
      const table = buildGuestTableGroup();
      table.position.set(seat.tableX, 0, seat.tableZ);
      scene.add(table);
      const cupGroup = table.getObjectByName('served_cup_group') as THREE.Group | undefined;
      if (cupGroup) {
        cupMap.set(seat.guestId, cupGroup);
      }
      circleColliders.push({ x: seat.tableX, z: seat.tableZ, r: 0.58 });
      circleColliders.push({ x: seat.x, z: seat.z, r: 0.56 });

      const profile = GUEST_ROSTER.find((g) => g.id === seat.guestId);
      const iid = `guest_${seat.guestId}`;
      interactables.push({
        id: iid,
        kind: 'guest',
        guestId: seat.guestId,
        x: seat.x,
        y: 0.95,
        z: seat.z,
        interactRadius: 3.2,
        approachDistance: 1.9,
        facingMinDot: 0.56,
        label: profile?.name ?? seat.guestId,
        subLabel: profile ? `${profile.title} · 交談與奉茶` : '交談',
      });

      // 3D floating waiting-for-tea diamond beacon
      const beacon = buildFloatingDiamondBeacon(0xf0d79a, 0.11);
      beacon.position.set(seat.x, 1.72, seat.z);
      beacon.visible = false;
      scene.add(beacon);
      beaconMap.set(seat.guestId, beacon);

      // Async GLTF-first loader with built-in composite low-poly fallback
      void loadGuestModelWithFallback(seat.guestId, iid).then((model) => {
        if (disposed) return;
        model.position.set(seat.x, 0, seat.z);
        model.rotation.y = seat.yaw;
        scene.add(model);
        rayTargets.push(model);
        const torso = model.getObjectByName('torso_pivot') ?? null;
        const head = model.getObjectByName('head_pivot') ?? null;
        guestActors.push({
          guestId: seat.guestId,
          interactId: iid,
          x: seat.x,
          z: seat.z,
          baseYaw: seat.yaw,
          torso,
          head,
        });
      });
    });
    guestCupGroupsRef.current = cupMap;
    guestBeaconsRef.current = beaconMap;

    const controller = new FirstPersonController<TeaHouseInteractKind>({
      camera,
      domElement: renderer.domElement,
      bounds: ROOM_BOUNDS,
      circles: circleColliders,
      boxes: boxColliders,
      initialX: -0.6,
      initialZ: 2.35,
      initialYaw: 0.02, // Facing straight toward the warm tea stove counter!
      initialPitch: -0.05,
      interactables,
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
      onStep: () => teaAudio.footstep('wood'),
      onPoseChange: (px, pz, pyaw) => {
        const arrow = playerArrowRef.current;
        if (!arrow) return;
        const proj = projectToMiniMap(px, pz, ROOM_BOUNDS);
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

      // Gentle lantern sway & warm candlelight breath
      lanterns.forEach((l, idx) => {
        l.rotation.z = Math.sin(elapsed * 0.9 + idx * 1.4) * 0.035;
      });
      lampL.intensity = 2.5 + Math.sin(elapsed * 2.1) * 0.16;
      lampR.intensity = 2.5 + Math.cos(elapsed * 1.9 + 0.7) * 0.16;
      stoveWarm.intensity = 4.35 + Math.sin(elapsed * 3.1) * 0.28;

      // Subtle seated guest breathing, gaze turning toward player & welcoming nod
      guestActors.forEach((actor, idx) => {
        if (actor.torso) {
          actor.torso.position.y = 0.42 + Math.sin(elapsed * 1.25 + idx * 1.7) * 0.014;
        }
        if (actor.head) {
          const dx = controller.x - actor.x;
          const dz = controller.z - actor.z;
          const dist = Math.hypot(dx, dz);
          const isFocused = focusedIdRef.current === actor.interactId;
          let targetYaw = 0;
          let targetPitch = Math.sin(elapsed * 0.7 + idx * 2.1) * 0.04;
          if (dist < 4.2 || isFocused) {
            const worldYawToPlayer = Math.atan2(dx, dz);
            let rel = (worldYawToPlayer - actor.baseYaw + Math.PI) % (Math.PI * 2);
            if (rel < 0) rel += Math.PI * 2;
            rel -= Math.PI;
            targetYaw = THREE.MathUtils.clamp(rel, -0.58, 0.58);
            if (isFocused) {
              targetPitch = -0.08 + Math.sin(elapsed * 2.4) * 0.06;
            }
          }
          actor.head.rotation.y = THREE.MathUtils.damp(actor.head.rotation.y, targetYaw, 4.2, dt);
          actor.head.rotation.x = THREE.MathUtils.damp(actor.head.rotation.x, targetPitch, 4.2, dt);
        }
      });

      // Float waiting-for-tea diamond beacons
      guestBeaconsRef.current.forEach((b, gid) => {
        if (!b.visible) return;
        const idx = gid === 'chen_yan' ? 0 : gid === 'su_ying' ? 1 : gid === 'gu_he' ? 2 : 3;
        b.position.y = 1.7 + Math.sin(elapsed * 2.6 + idx * 1.1) * 0.075;
        b.rotation.y = elapsed * 1.3;
      });

      // Rising steam particles
      const attr = steam.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < steamCount; i++) {
        let y = attr.getY(i) + dt * 0.34;
        if (y > 2.28) y = 1.32;
        attr.setY(i, y);
        attr.setX(i, STOVE_POS.x + Math.sin(elapsed * 1.5 + steamSeed[i] * 10) * 0.09);
      }
      attr.needsUpdate = true;
    });

    return () => {
      disposed = true;
      stopLoop();
      window.removeEventListener('resize', onResize);
      controller.dispose();
      controllerRef.current = null;
      disposeSceneTree(scene, renderer);
    };
  }, [hasMistTraveler]);

  // Live update equipped 3D teapot & incense meshes when switched
  useEffect(() => {
    if (counterRef.current) {
      updateCounterEquipmentMeshes(counterRef.current, state.equipment.teapot, state.equipment.incense);
    }
  }, [state.equipment.teapot, state.equipment.incense]);

  // Live toggle 3D tea house decorations when placed/hidden
  useEffect(() => {
    const placedSet = new Set(state.decorations.placed);
    teaDecosRef.current.forEach((group, id) => {
      group.visible = placedSet.has(id);
    });
  }, [state.decorations.placed]);

  const canCraftRecipe = (recipe: RecipeConfig) => {
    if (recipe.requiresUpgrade && (state.upgrades[recipe.requiresUpgrade] || 0) < 1) return false;
    for (const [k, need] of Object.entries(recipe.ingredients)) {
      const own = k === 'dew' ? state.dew : state.leaves[k as LeafId];
      if (own < (need ?? 0)) return false;
    }
    return true;
  };

  // Sync guest waiting-for-tea beacons & served teacup colors on low tables
  useEffect(() => {
    const seats = hasMistTraveler ? [...GUEST_SEATS, MIST_TRAVELER_SEAT] : GUEST_SEATS;
    seats.forEach((seat) => {
      const servedHex = servedGuests[seat.guestId];
      const cupGroup = guestCupGroupsRef.current.get(seat.guestId);
      if (cupGroup) {
        cupGroup.visible = Boolean(servedHex);
        if (servedHex) {
          const liquid = cupGroup.getObjectByName('tea_liquid') as THREE.Mesh | undefined;
          if (liquid && liquid.material instanceof THREE.MeshStandardMaterial) {
            liquid.material.color.set(servedHex);
            liquid.material.emissive.set(servedHex);
          }
        }
      }
      const beacon = guestBeaconsRef.current.get(seat.guestId);
      if (beacon) {
        const profile = GUEST_ROSTER.find((g) => g.id === seat.guestId);
        const fav = profile
          ? GAME_CONFIG.RECIPES.find((r) => r.id === profile.favoriteRecipeId)
          : undefined;
        const canFav = fav ? canCraftRecipe(fav) : false;
        beacon.visible = !servedHex && canFav;
      }
    });
  }, [servedGuests, state.dew, state.leaves, state.upgrades, hasMistTraveler]);

  const teaMiniMarkers = useMemo<MiniMapMarker[]>(() => {
    const seats = hasMistTraveler ? [...GUEST_SEATS, MIST_TRAVELER_SEAT] : GUEST_SEATS;
    const guestMarkers: MiniMapMarker[] = seats.map((seat) => {
      const served = Boolean(servedGuests[seat.guestId]);
      const profile = GUEST_ROSTER.find((g) => g.id === seat.guestId);
      const fav = profile
        ? GAME_CONFIG.RECIPES.find((r) => r.id === profile.favoriteRecipeId)
        : undefined;
      const canFav = fav ? canCraftRecipe(fav) : false;
      return {
        id: `guest_${seat.guestId}`,
        x: seat.x,
        z: seat.z,
        label: profile?.name ?? seat.guestId,
        tone: served ? 'guest_served' : canFav ? 'guest_ready' : 'guest',
      };
    });
    return [
      {
        id: 'stove',
        x: STOVE_POS.x,
        z: STOVE_POS.z,
        label: '茶爐',
        tone: 'stove',
        shape: 'rect',
        w: 3.8,
        h: 1.0,
      },
      {
        id: 'door_yard',
        x: DOOR_YARD_POS.x,
        z: DOOR_YARD_POS.z,
        label: '後院木門',
        tone: 'door',
      },
      ...guestMarkers,
    ];
  }, [hasMistTraveler, servedGuests, state.dew, state.leaves, state.upgrades]);

  const teaObjective = useMemo(() => {
    const seats = hasMistTraveler ? [...GUEST_SEATS, MIST_TRAVELER_SEAT] : GUEST_SEATS;
    for (const seat of seats) {
      if (servedGuests[seat.guestId]) continue;
      const profile = GUEST_ROSTER.find((g) => g.id === seat.guestId);
      const fav = profile
        ? GAME_CONFIG.RECIPES.find((r) => r.id === profile.favoriteRecipeId)
        : undefined;
      if (fav && canCraftRecipe(fav)) {
        return `可為「${profile?.name ?? ''}」沖泡 ${fav.name}`;
      }
    }
    if (state.expeditionDoneThisCycle) return '於茶爐結算後，可推進下一輪月相';
    return '材料不足時，可推門回後院或霧林採集';
  }, [hasMistTraveler, servedGuests, state.dew, state.leaves, state.upgrades, state.expeditionDoneThisCycle]);

  const activeGuestProfile = useMemo(() => {
    if (activeScroll?.kind !== 'guest' || !activeScroll.guestId) return null;
    return GUEST_ROSTER.find((g) => g.id === activeScroll.guestId) ?? null;
  }, [activeScroll]);

  const activeGuestFavRecipe = useMemo(() => {
    if (!activeGuestProfile) return null;
    return GAME_CONFIG.RECIPES.find((r) => r.id === activeGuestProfile.favoriteRecipeId) ?? null;
  }, [activeGuestProfile]);

  const isOverlayActive = inputPaused || activeScroll !== null || lastBrewMessage !== null;

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] min-h-[520px] overflow-hidden bg-[#14161a] select-none">
      {/* Isolated empty mount container for WebGL canvas */}
      <div ref={mountRef} className="absolute inset-0 cursor-crosshair" />

      {/* Top-Left Compact Scene Badge & Equipped Gear Summary */}
      <div className="pointer-events-none fixed top-[4.75rem] left-4 z-20 max-w-[min(340px,62vw)]">
        <div className="px-3.5 py-2 rounded-lg bg-[#10161a]/90 border border-[#3a332a] shadow-md">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm sm:text-base font-semibold text-[#f3eddf] tracking-wide">
              星芽茶屋櫃檯
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#2a2319] text-[#f0d79a] border border-[#6e5630]">
              FPS 3D
            </span>
          </div>
          <div className="mt-1 text-[11px] text-[#c2b8a3] truncate">
            {activeGear.teapot.name} · {activeGear.incense.name}
          </div>
        </div>
      </div>

      {/* Top-Right Compact FPS Control Toggles */}
      <div className="fixed top-[4.75rem] right-4 z-20 flex flex-wrap justify-end items-center gap-2 max-w-[55vw]">
        <button
          type="button"
          onClick={() => setAutoApproach((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs border transition-colors cursor-pointer ${
            autoApproach
              ? 'bg-[#2a2419]/92 border-[#a88546] text-[#f5e3b0]'
              : 'bg-[#12161a]/90 border-[#34302a] text-[#9b9a96] hover:text-[#f3eddf]'
          }`}
          title="開啟時，點擊遠處的茶爐、顧客或木門會自動走近並展開卷軸"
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
              ? 'bg-[#31291b]/95 border-[#d9b46a] text-[#f5e3b0]'
              : lockWanted
                ? 'bg-[#1a2930]/92 border-[#8c7344] text-[#ebe3cf]'
                : 'bg-[#12161a]/90 border-[#3a332a] text-[#d5cdc0] hover:border-[#d9b46a]'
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
              focused ? 'scale-125 text-[#f0d79a]' : 'text-[#efe9dc]/65'
            }`}
          >
            <Crosshair size={focused ? 24 : 18} strokeWidth={focused ? 2 : 1.5} />
          </div>

          {focused && (
            <div className="mt-4 px-3.5 py-1.5 rounded-lg bg-[#111519]/92 border border-[#c8a258]/80 shadow-lg text-center animate-soft-in">
              <div className="text-xs sm:text-sm font-display text-[#f5ebd2] tracking-wide">
                {focused.label}
              </div>
              <div className="text-[11px] text-[#f0d79a] mt-0.5">
                點擊或按 E 互動{focused.subLabel ? ` · ${focused.subLabel}` : ''}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Subtle Bottom-Left Control Hint */}
      <div className="pointer-events-none fixed bottom-16 sm:bottom-4 left-4 z-20 hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0d1316]/88 border border-[#302d28] text-[11px] text-[#b4b0a5]">
        <span>WASD 移動</span>
        <span className="text-[#595247]">·</span>
        <span>滑鼠轉向（Alt 取消鎖定）</span>
        <span className="text-[#595247]">·</span>
        <span>點擊 / E 互動</span>
      </div>

      {/* Bottom-Right Compact MiniMap + Objective */}
      {!isOverlayActive && (
        <SceneMiniMap
          title="茶屋地圖"
          bounds={ROOM_BOUNDS}
          markers={teaMiniMarkers}
          objectiveText={teaObjective}
          playerArrowRef={playerArrowRef}
          className={dockCollapsed ? 'bottom-4' : 'bottom-[4.85rem] sm:bottom-[4.65rem]'}
        />
      )}

      {/* Stove / Counter Scroll Panel (Brewing + Equipment + Moon Advance) */}
      {activeScroll?.kind === 'stove' && !lastBrewMessage && (
        <CenterScrollPanel
          title="茶爐與櫃檯"
          subtitle={`今夜月相：${moon.name} · ${moon.effectSummary}`}
          badge={`茶資加成 +${Math.round(derived.teaCoinBonusPct * 100)}%`}
          widthClass="max-w-2xl"
          onClose={closeScrollAndRelock}
        >
          <div className="space-y-4">
            {/* Sub-tabs */}
            <div className="flex items-center justify-between gap-2 border-b border-[#253a42] pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStoveTab('brew')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                    stoveTab === 'brew'
                      ? 'bg-[#d9b46a] text-[#11181c] font-semibold'
                      : 'bg-[#17262d] text-[#a5b5ba] hover:text-[#f3eddf]'
                  }`}
                >
                  月下泡茶
                </button>
                <button
                  type="button"
                  onClick={() => setStoveTab('gear')}
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                    stoveTab === 'gear'
                      ? 'bg-[#d9b46a] text-[#11181c] font-semibold'
                      : 'bg-[#17262d] text-[#a5b5ba] hover:text-[#f3eddf]'
                  }`}
                >
                  茶席器具
                </button>
                <button
                  type="button"
                  onClick={() => setStoveTab('deco')}
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                    stoveTab === 'deco'
                      ? 'bg-[#d9b46a] text-[#11181c] font-semibold'
                      : 'bg-[#17262d] text-[#a5b5ba] hover:text-[#f3eddf]'
                  }`}
                >
                  擺飾陳設
                </button>
              </div>

              <button
                type="button"
                onClick={onAdvanceMoonCycle}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1d3138] border border-[#3e6a6f] text-xs text-[#cde8e3] hover:border-[#d9b46a] cursor-pointer whitespace-nowrap"
              >
                <MoonIcon phase={moon.id} size={14} />
                推進月相
              </button>
            </div>

            {stoveTab === 'brew' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {GAME_CONFIG.RECIPES.map((recipe) => {
                  const locked =
                    Boolean(recipe.requiresUpgrade) &&
                    (state.upgrades[recipe.requiresUpgrade!] || 0) < 1;
                  const ready = !locked && canCraftRecipe(recipe);
                  const codexEntry = CODEX_RECIPES.find((c) => c.id === recipe.id);
                  const isAffinity = recipe.affinityMoon === moon.id;

                  return (
                    <div
                      key={recipe.id}
                      className={`rounded-lg border p-3.5 flex flex-col justify-between gap-2.5 ${
                        locked
                          ? 'bg-[#10181d] border-[#25353c] opacity-75'
                          : isAffinity
                            ? 'bg-[#1c2824] border-[#b39552]'
                            : 'bg-[#142229] border-[#2a3f48]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 font-display text-base text-[#f3eddf]">
                            <span
                              className="w-3 h-3 rounded-full shrink-0 border border-white/20"
                              style={{ backgroundColor: codexEntry?.swatchHex ?? '#7ec4a8' }}
                            />
                            {recipe.name}
                          </span>
                          {isAffinity && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#362f1a] text-[#f5df9c] border border-[#8e743c]">
                              月相聯動
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#9cb0b5] mt-1 leading-relaxed">
                          {recipe.description}
                        </p>
                        <div className="flex flex-wrap gap-2 mt-2 text-[11px] text-[#c8d7d9] tabular-nums">
                          {Object.entries(recipe.ingredients).map(([k, v]) => {
                            const own = k === 'dew' ? state.dew : state.leaves[k as LeafId];
                            const lack = own < (v ?? 0);
                            return (
                              <span
                                key={k}
                                className={`inline-flex items-center gap-1 ${
                                  lack ? 'text-[#e89f8b]' : 'text-[#a6e3c9]'
                                }`}
                              >
                                <ResourceIcon id={k as LeafId | 'dew'} size={13} />
                                {v}/{own}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {locked ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveScroll(null);
                            onGoSkillTree();
                          }}
                          className="w-full py-2 rounded-lg bg-[#1c2b33] border border-[#3a555e] text-xs text-[#c7d5d8] hover:border-[#d9b46a] cursor-pointer"
                        >
                          前往星芽樹解鎖
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => {
                            setActiveScroll(null);
                            onStartBrew(recipe);
                          }}
                          className={`w-full py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                            ready
                              ? 'bg-[#d9b46a] text-[#11181c] hover:bg-[#f0d79a]'
                              : 'bg-[#19262c] text-[#60767e] cursor-not-allowed'
                          }`}
                        >
                          {ready ? '開始慢節奏沏茶' : '材料不足'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : stoveTab === 'gear' ? (
              <div className="space-y-4">
                <div>
                  <div className="text-xs text-[#f0d79a] mb-2">茶壺槽位（即時反映於 3D 茶爐）</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {EQUIPMENT_CATALOG.teapots.map((pot) => {
                      const unlocked = state.equipment.unlockedTeapots.includes(pot.id);
                      const equipped = state.equipment.teapot === pot.id;
                      const bal = pot.unlockCurrency === 'stardust' ? state.stardust : state.coins;
                      const canBuy = !unlocked && bal >= (pot.unlockCost ?? 0);
                      return (
                        <div
                          key={pot.id}
                          className={`rounded-lg border p-3 flex flex-col justify-between gap-2 ${
                            equipped
                              ? 'bg-[#21332e] border-[#78bda7]'
                              : 'bg-[#142229] border-[#283e47]'
                          }`}
                        >
                          <div>
                            <div className="font-display text-sm text-[#f3eddf]">{pot.name}</div>
                            <div className="text-[11px] text-[#9cb0b5] mt-1">{pot.effectLabel}</div>
                          </div>
                          {equipped ? (
                            <div className="text-[11px] text-[#a6e3c9] font-medium">目前擺放</div>
                          ) : unlocked ? (
                            <button
                              type="button"
                              onClick={() => onEquipTeapot(pot.id)}
                              className="py-1.5 rounded bg-[#1f343c] text-xs text-[#dce8ea] hover:bg-[#2b4752] cursor-pointer"
                            >
                              換上此壺
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canBuy}
                              onClick={() => onUnlockTeapot(pot.id)}
                              className={`py-1.5 rounded text-xs font-medium cursor-pointer ${
                                canBuy
                                  ? 'bg-[#d9b46a] text-[#11181c] hover:bg-[#f0d79a]'
                                  : 'bg-[#19262c] text-[#5e747b] cursor-not-allowed'
                              }`}
                            >
                              {pot.unlockCurrency === 'stardust' ? '星塵' : '茶資'} {pot.unlockCost} 解鎖
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#a6e3c9] mb-2">香爐槽位（即時反映於 3D 櫃檯）</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {EQUIPMENT_CATALOG.incenses.map((cen) => {
                      const unlocked = state.equipment.unlockedIncenses.includes(cen.id);
                      const equipped = state.equipment.incense === cen.id;
                      const bal = cen.unlockCurrency === 'stardust' ? state.stardust : state.coins;
                      const canBuy = !unlocked && bal >= (cen.unlockCost ?? 0);
                      return (
                        <div
                          key={cen.id}
                          className={`rounded-lg border p-3 flex flex-col justify-between gap-2 ${
                            equipped
                              ? 'bg-[#21332e] border-[#78bda7]'
                              : 'bg-[#142229] border-[#283e47]'
                          }`}
                        >
                          <div>
                            <div className="font-display text-sm text-[#f3eddf]">{cen.name}</div>
                            <div className="text-[11px] text-[#9cb0b5] mt-1">{cen.effectLabel}</div>
                          </div>
                          {equipped ? (
                            <div className="text-[11px] text-[#a6e3c9] font-medium">目前點燃</div>
                          ) : unlocked ? (
                            <button
                              type="button"
                              onClick={() => onEquipIncense(cen.id)}
                              className="py-1.5 rounded bg-[#1f343c] text-xs text-[#dce8ea] hover:bg-[#2b4752] cursor-pointer"
                            >
                              換上此爐
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canBuy}
                              onClick={() => onUnlockIncense(cen.id)}
                              className={`py-1.5 rounded text-xs font-medium cursor-pointer ${
                                canBuy
                                  ? 'bg-[#d9b46a] text-[#11181c] hover:bg-[#f0d79a]'
                                  : 'bg-[#19262c] text-[#5e747b] cursor-not-allowed'
                              }`}
                            >
                              {cen.unlockCurrency === 'stardust' ? '星塵' : '茶資'} {cen.unlockCost} 解鎖
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {(['teahouse', 'yard'] as const).map((groupScene) => (
                  <div key={groupScene}>
                    <div
                      className={`text-xs mb-2 ${
                        groupScene === 'teahouse' ? 'text-[#f0d79a]' : 'text-[#a6e3c9]'
                      }`}
                    >
                      {groupScene === 'teahouse'
                        ? '茶屋擺飾（解鎖後即時陳列於目前 3D 茶屋）'
                        : '後院擺飾（步出至 3D 後院即可欣賞）'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {DECORATION_CATALOG.filter((d) => d.scene === groupScene).map((deco) => {
                        const unlocked = state.decorations.unlocked.includes(deco.id);
                        const placed = state.decorations.placed.includes(deco.id);
                        const bal = deco.currency === 'stardust' ? state.stardust : state.coins;
                        const canBuy = !unlocked && bal >= deco.cost;
                        return (
                          <div
                            key={deco.id}
                            className={`rounded-lg border p-3 flex flex-col justify-between gap-2 ${
                              placed
                                ? 'bg-[#21332e] border-[#78bda7]'
                                : 'bg-[#142229] border-[#283e47]'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-display text-sm text-[#f3eddf]">
                                  {deco.name}
                                </span>
                              </div>
                              <div className="text-[10px] text-[#8ea6ad] mt-0.5">
                                {deco.sceneLabel}
                              </div>
                              <div className="text-[11px] text-[#a5b5ba] mt-1 leading-relaxed">
                                {deco.description}
                              </div>
                            </div>
                            {unlocked ? (
                              <button
                                type="button"
                                onClick={() => onToggleDecoration(deco.id)}
                                className={`py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                                  placed
                                    ? 'bg-[#2d5247] border border-[#78bda7] text-[#dff7ee] hover:bg-[#356355]'
                                    : 'bg-[#1f343c] text-[#dce8ea] hover:bg-[#2b4752]'
                                }`}
                              >
                                {placed ? '擺放中（點擊收起）' : '已收起（點擊擺放）'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={!canBuy}
                                onClick={() => onUnlockDecoration(deco.id)}
                                className={`py-1.5 rounded text-xs font-medium cursor-pointer ${
                                  canBuy
                                    ? 'bg-[#d9b46a] text-[#11181c] hover:bg-[#f0d79a]'
                                    : 'bg-[#19262c] text-[#5e747b] cursor-not-allowed'
                                }`}
                              >
                                {deco.currency === 'stardust' ? '星塵' : '茶資'} {deco.cost} 解鎖
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CenterScrollPanel>
      )}

      {/* Seated 3D Guest Dialogue Scroll */}
      {activeScroll?.kind === 'guest' && activeGuestProfile && !lastBrewMessage && (() => {
        const pts = state.guestAffinity[activeGuestProfile.id] || 0;
        const lv = getAffinityLevel(pts);
        const nextThreshold = AFFINITY_THRESHOLDS[Math.min(3, lv + 1)];
        const mood = MOOD_META[activeGuestProfile.defaultMood];
        const canFavBrew = activeGuestFavRecipe ? canCraftRecipe(activeGuestFavRecipe) : false;
        const hasGltf = Boolean(GUEST_MODEL_REGISTRY[activeGuestProfile.id].gltfUrl);

        return (
          <CenterScrollPanel
            title={activeGuestProfile.name}
            subtitle={activeGuestProfile.title}
            badge={`好感 Lv.${lv} · ${AFFINITY_LEVEL_LABELS[lv]}`}
            widthClass="max-w-xl"
            onClose={closeScrollAndRelock}
          >
            <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
              <div className="w-28 h-32 shrink-0 rounded-lg overflow-hidden bg-[#132127] border border-[#2c444d]">
                <GuestPortrait
                  guestId={activeGuestProfile.id}
                  mood={activeGuestProfile.defaultMood}
                  className="w-full h-full"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-2.5 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded border ${mood.bgClass} ${mood.borderClass} ${mood.textClass}`}
                  >
                    情緒：{mood.label}
                  </span>
                  <span className="text-[11px] text-[#9cb0b5] tabular-nums">
                    羈絆點數 {pts}{lv < 3 ? ` / ${nextThreshold}` : '（已滿）'}
                  </span>
                  {hasGltf && (
                    <span className="text-[10px] text-[#a6e3c9]">GLTF 模型</span>
                  )}
                </div>

                <p className="text-sm text-[#f0e9d8] leading-relaxed">
                  {activeGuestProfile.beforeLines[0]}
                </p>

                {lv >= 2 && activeGuestProfile.bondLines[0] && (
                  <p className="text-xs text-[#f0d79a] bg-[#2a2417] border border-[#6e5a30] rounded-lg px-3 py-2">
                    {activeGuestProfile.bondLines[0]}
                  </p>
                )}

                <p className="text-xs text-[#9cb0b5] leading-relaxed">
                  {activeGuestProfile.lore}
                </p>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2">
                  {activeGuestFavRecipe && (
                    <button
                      type="button"
                      disabled={!canFavBrew}
                      onClick={() => {
                        setActiveScroll(null);
                        onStartBrew(activeGuestFavRecipe);
                      }}
                      className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        canFavBrew
                          ? 'bg-[#d9b46a] text-[#11181c] hover:bg-[#f0d79a]'
                          : 'bg-[#1a272d] text-[#60767e] cursor-not-allowed'
                      }`}
                    >
                      {canFavBrew
                        ? `為他沖泡「${activeGuestFavRecipe.name}」`
                        : `缺少「${activeGuestFavRecipe.name}」材料`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setStoveTab('brew');
                      setActiveScroll({
                        id: 'stove',
                        kind: 'stove',
                        x: STOVE_POS.x,
                        y: 1.15,
                        z: STOVE_POS.z,
                        interactRadius: 3.3,
                        approachDistance: 1.65,
                        facingMinDot: 0.55,
                        label: '茶爐與櫃檯',
                      });
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#192b33] border border-[#32515a] text-xs text-[#dce7e8] hover:border-[#6fb5a6] cursor-pointer"
                  >
                    前往茶爐選茶
                  </button>
                </div>
              </div>
            </div>
          </CenterScrollPanel>
        );
      })()}

      {/* Backyard Door Scroll */}
      {activeScroll?.kind === 'door_yard' && !lastBrewMessage && (
        <CenterScrollPanel
          title="通往後院木門"
          subtitle="夜風微涼，星芽田在月光下靜靜呼吸"
          onClose={closeScrollAndRelock}
        >
          <div className="space-y-4">
            <p className="text-sm text-[#c4d2d5] leading-relaxed">
              推門走出茶屋，回到 <strong>3D 後院</strong> 照料苗圃、汲取晨露，或從北側木門進入霧林。
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setActiveScroll(null);
                  onEnterYard();
                }}
                className="px-6 py-2.5 rounded-lg bg-[#6fb5a6] text-[#0b1518] text-sm font-semibold hover:bg-[#8fd0c2] transition-colors cursor-pointer"
              >
                步出至後院
              </button>
              <button
                type="button"
                onClick={closeScrollAndRelock}
                className="px-4 py-2.5 rounded-lg bg-[#192930] text-[#c8d6d8] text-sm hover:bg-[#233841] cursor-pointer"
              >
                留在茶屋
              </button>
            </div>
          </div>
        </CenterScrollPanel>
      )}

      {/* Brew Settlement Scroll */}
      {lastBrewMessage && (() => {
        const gProfile = GUEST_ROSTER.find((g) => g.id === lastBrewMessage.guestId) ?? GUEST_ROSTER[0];
        const afterMood = MOOD_META[lastBrewMessage.afterMood];
        return (
          <CenterScrollPanel
            title={`奉茶結算 · ${lastBrewMessage.teaName}`}
            subtitle={`${gProfile.name}（${lastBrewMessage.tierLabel} · 完成度 ${lastBrewMessage.completionScore}%）`}
            badge={`茶資 ×${lastBrewMessage.tierMultiplier.toFixed(1)}`}
            widthClass="max-w-xl"
            onClose={dismissBrewAndRelock}
          >
            <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
              <div className="w-24 h-28 shrink-0 rounded-lg overflow-hidden bg-[#132127] border border-[#2c444d]">
                <GuestPortrait
                  guestId={lastBrewMessage.guestId}
                  mood={lastBrewMessage.afterMood}
                  className="w-full h-full"
                />
              </div>
              <div className="flex-1 space-y-2.5 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded border ${afterMood.bgClass} ${afterMood.borderClass} ${afterMood.textClass}`}
                  >
                    {afterMood.label}
                  </span>
                  <span className="text-[11px] text-[#f0d79a] tabular-nums">
                    好感 Lv.{lastBrewMessage.affinityLevel}（{AFFINITY_LEVEL_LABELS[lastBrewMessage.affinityLevel]}）
                    {lastBrewMessage.affinityLeveledUp ? ' · 提升！' : ''}
                  </span>
                </div>

                <p className="text-sm text-[#f3eddf] leading-relaxed">
                  {lastBrewMessage.afterLine}
                </p>

                {lastBrewMessage.bondLine && (
                  <p className="text-xs text-[#f0d79a] bg-[#2a2417] border border-[#6e5a30] rounded-lg px-3 py-1.5">
                    {lastBrewMessage.bondLine}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-1 text-sm tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-[#ebd296] font-semibold">
                    <ResourceIcon id="coins" size={16} />+{lastBrewMessage.coins}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#a6e3c9] font-semibold">
                    <ResourceIcon id="stardust" size={16} />+{lastBrewMessage.stardust}
                    {lastBrewMessage.bonusStardust > 0 && (
                      <span className="text-xs font-normal">（含額外 +{lastBrewMessage.bonusStardust}）</span>
                    )}
                  </span>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={dismissBrewAndRelock}
                    className="px-6 py-2 rounded-lg bg-[#d9b46a] text-[#11181c] text-sm font-semibold hover:bg-[#f0d79a] cursor-pointer"
                  >
                    收下茶資
                  </button>
                </div>
              </div>
            </div>
          </CenterScrollPanel>
        );
      })()}
    </div>
  );
}
