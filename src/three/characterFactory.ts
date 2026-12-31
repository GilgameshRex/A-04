import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { GuestId, IncenseId, TeapotId } from '../gameConfig';
import { createContactShadow } from './runtime';

/**
 * GLTF/GLB 模型替換註冊表：
 * 日後若準備好角色 GLB 檔案，只需填入 gltfUrl 即可無縫替換內建低多邊形組合模型，
 * 若載入失敗或尚未設定網址，會自動退回內建程序化模型。
 */
export interface GuestModelSpec {
  id: GuestId;
  gltfUrl?: string;
  scale?: number;
  yOffset?: number;
  robeColor: number;
  sashColor: number;
  skinColor: number;
  hairColor: number;
  accentColor: number;
}

export const GUEST_MODEL_REGISTRY: Record<GuestId, GuestModelSpec> = {
  chen_yan: {
    id: 'chen_yan',
    robeColor: 0x2c4252,
    sashColor: 0x8ea6a2,
    skinColor: 0xe6cbb2,
    hairColor: 0x1c2128,
    accentColor: 0xd9b46a,
  },
  su_ying: {
    id: 'su_ying',
    robeColor: 0x355956,
    sashColor: 0xdfb97a,
    skinColor: 0xedcfb8,
    hairColor: 0x241d21,
    accentColor: 0xa6e3c9,
  },
  gu_he: {
    id: 'gu_he',
    robeColor: 0x4b4238,
    sashColor: 0xc29e62,
    skinColor: 0xdec0a4,
    hairColor: 0xd2d6d8,
    accentColor: 0xf0d79a,
  },
  mist_traveler: {
    id: 'mist_traveler',
    robeColor: 0x2a3b45,
    sashColor: 0x6fb5a6,
    skinColor: 0xd8d6d0,
    hairColor: 0xc2d5d4,
    accentColor: 0xa6e3c9,
  },
};

function tagInteractId(group: THREE.Object3D, interactId: string): void {
  group.userData.interactId = interactId;
  group.traverse((child) => {
    child.userData.interactId = interactId;
  });
}

function enableShadows(group: THREE.Object3D, cast = true, receive = true): void {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/**
 * 載入顧客模型（優先 GLTF/GLB，失敗或未設定時退回低多邊形組合幾何）
 */
export async function loadGuestModelWithFallback(
  guestId: GuestId,
  interactId: string
): Promise<THREE.Group> {
  const spec = GUEST_MODEL_REGISTRY[guestId];
  if (spec.gltfUrl) {
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(spec.gltfUrl);
      const wrap = new THREE.Group();
      const model = gltf.scene;
      model.scale.setScalar(spec.scale ?? 1);
      model.position.y = spec.yOffset ?? 0;
      enableShadows(model, true, true);
      wrap.add(model);
      wrap.add(createContactShadow(0.55, 0.4));
      tagInteractId(wrap, interactId);
      return wrap;
    } catch {
      // Fall through to procedural composite model
    }
  }
  const built = buildGuestModel(guestId);
  tagInteractId(built, interactId);
  return built;
}

/**
 * 坐姿低多邊形／組合幾何顧客模型（底部中心置於 y = 0）
 */
export function buildGuestModel(guestId: GuestId): THREE.Group {
  const spec = GUEST_MODEL_REGISTRY[guestId];
  const group = new THREE.Group();
  group.name = `guest_${guestId}`;

  const robeMat = new THREE.MeshStandardMaterial({
    color: spec.robeColor,
    roughness: 0.86,
    metalness: 0.04,
  });
  const sashMat = new THREE.MeshStandardMaterial({
    color: spec.sashColor,
    roughness: 0.65,
    metalness: 0.12,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: spec.skinColor,
    roughness: 0.68,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: spec.hairColor,
    roughness: 0.82,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: spec.accentColor,
    roughness: 0.35,
    metalness: 0.45,
    emissive: new THREE.Color(spec.accentColor),
    emissiveIntensity: guestId === 'mist_traveler' ? 0.35 : 0.08,
  });

  // Floor cushion (zabuton)
  const cushion = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.12, 0.86),
    new THREE.MeshStandardMaterial({ color: 0x3f2d24, roughness: 0.92, metalness: 0.02 })
  );
  cushion.position.y = 0.06;
  group.add(cushion);

  // Cushion gold trim
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.9), accentMat);
  trim.position.y = 0.09;
  group.add(trim);

  // Seated lap / crossed knees base
  const lap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.34, 8), robeMat);
  lap.position.y = 0.28;
  group.add(lap);

  // Upper body container for gentle breathing
  const torsoPivot = new THREE.Group();
  torsoPivot.name = 'torso_pivot';
  torsoPivot.position.y = 0.42;
  group.add(torsoPivot);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.29, 0.56, 8), robeMat);
  torso.position.y = 0.28;
  torsoPivot.add(torso);

  // Obi / Sash
  const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.275, 0.12, 8), sashMat);
  obi.position.y = 0.16;
  torsoPivot.add(obi);

  // Wide sleeves / folded arms
  const sleeveGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.36, 7);
  const leftSleeve = new THREE.Mesh(sleeveGeo, robeMat);
  leftSleeve.position.set(-0.22, 0.26, 0.12);
  leftSleeve.rotation.set(0.75, 0, -0.35);
  torsoPivot.add(leftSleeve);

  const rightSleeve = new THREE.Mesh(sleeveGeo, robeMat);
  rightSleeve.position.set(0.22, 0.26, 0.12);
  rightSleeve.rotation.set(0.75, 0, 0.35);
  torsoPivot.add(rightSleeve);

  // Hands resting neatly in front
  const handGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const leftHand = new THREE.Mesh(handGeo, skinMat);
  leftHand.position.set(-0.08, 0.16, 0.28);
  torsoPivot.add(leftHand);
  const rightHand = new THREE.Mesh(handGeo, skinMat);
  rightHand.position.set(0.08, 0.16, 0.28);
  torsoPivot.add(rightHand);

  // Head pivot container so seated guests can gently turn & nod toward the player
  const headPivot = new THREE.Group();
  headPivot.name = 'head_pivot';
  headPivot.position.y = 0.72;
  torsoPivot.add(headPivot);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), skinMat);
  head.position.y = 0;
  headPivot.add(head);

  // Subtle calm eyes facing +Z
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1d });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.016, 0.01), eyeMat);
  eyeL.position.set(-0.055, 0.01, 0.158);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.016, 0.01), eyeMat);
  eyeR.position.set(0.055, 0.01, 0.158);
  headPivot.add(eyeL, eyeR);

  // Character-specific silhouettes & accessories
  if (guestId === 'chen_yan') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.14, 10), hairMat);
    cap.position.y = 0.1;
    headPivot.add(cap);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), hairMat);
    bun.position.set(0, 0.19, -0.05);
    headPivot.add(bun);
    const scroll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8),
      new THREE.MeshStandardMaterial({ color: 0xe6dac0, roughness: 0.8 })
    );
    scroll.position.set(0.28, 0.12, 0.24);
    scroll.rotation.z = Math.PI / 2 - 0.15;
    torsoPivot.add(scroll);
  } else if (guestId === 'su_ying') {
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.14), hairMat);
    hairBack.position.set(0, -0.08, -0.11);
    headPivot.add(hairBack);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.185, 10, 8), hairMat);
    crown.position.set(0, 0.04, -0.02);
    headPivot.add(crown);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6), accentMat);
    pin.position.set(0.09, 0.12, -0.05);
    pin.rotation.z = -0.6;
    headPivot.add(pin);
    // Bamboo scroll tube behind shoulder
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.56, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c754d, roughness: 0.78 })
    );
    tube.position.set(-0.24, 0.42, -0.16);
    tube.rotation.z = 0.28;
    torsoPivot.add(tube);
  } else if (guestId === 'gu_he') {
    // Iconic wide bamboo hat (douli)
    const hat = new THREE.Mesh(
      new THREE.ConeGeometry(0.46, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0x8f744b, roughness: 0.86 })
    );
    hat.position.set(0, 0.19, 0);
    headPivot.add(hat);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.028, 0.18, 6), accentMat);
    tassel.position.set(0.38, 0.03, 0.12);
    headPivot.add(tassel);
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), hairMat);
    beard.position.set(0, -0.18, 0.12);
    beard.rotation.x = Math.PI;
    headPivot.add(beard);
  } else {
    // Hidden Mist Traveler with translucent veil & glowing lantern ring
    const cloak = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 0.68, 10),
      new THREE.MeshStandardMaterial({
        color: 0x4b747a,
        roughness: 0.45,
        transparent: true,
        opacity: 0.55,
      })
    );
    cloak.position.set(0, 0.04, -0.02);
    headPivot.add(cloak);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 8, 24), accentMat);
    halo.position.set(0, 0.06, -0.14);
    headPivot.add(halo);
  }

  // Invisible generous raycast proxy box so aiming at a seated guest feels effortless
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.52, 1.35, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 0.68;
  group.add(hitProxy);

  group.add(createContactShadow(0.62, 0.45));
  enableShadows(group, true, true);
  return group;
}

/**
 * 後院苗圃（3 階段生長視覺：空地 / 成長中 / 可收成微光）
 */
export function buildGardenPlotGroup(plotId: number, interactId: string): THREE.Group {
  const group = new THREE.Group();
  group.name = `plot_${plotId}`;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5b402c, roughness: 0.88, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x74543a, roughness: 0.72, metalness: 0.08 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x2a1f18, roughness: 0.96, metalness: 0.02 });

  // Outer raised wooden bed
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.34, 1.78), woodMat);
  frame.position.y = 0.17;
  group.add(frame);

  // Top bevel rim strips
  const rimThickness = 0.12;
  const rN = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.06, rimThickness), rimMat);
  rN.position.set(0, 0.35, -0.87);
  const rS = rN.clone();
  rS.position.z = 0.87;
  const rE = new THREE.Mesh(new THREE.BoxGeometry(rimThickness, 0.06, 1.86), rimMat);
  rE.position.set(0.87, 0.35, 0);
  const rW = rE.clone();
  rW.position.x = -0.87;
  group.add(rN, rS, rE, rW);

  // Soil mound
  const soil = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.56), soilMat);
  soil.position.y = 0.32;
  soil.name = 'soil_bed';
  group.add(soil);

  // Furrow ridges
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x38281e, roughness: 0.95 });
  for (let i = -1; i <= 1; i++) {
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.24), ridgeMat);
    ridge.position.set(0, 0.37, i * 0.44);
    group.add(ridge);
  }

  // Dynamic plant container (toggled by updatePlotVisual)
  const plantStage = new THREE.Group();
  plantStage.name = 'plant_stage';
  plantStage.position.y = 0.38;
  group.add(plantStage);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4b876a, roughness: 0.72 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x6fb5a6,
    roughness: 0.55,
    emissive: new THREE.Color(0x286655),
    emissiveIntensity: 0.25,
  });
  const ripeLeafMat = new THREE.MeshStandardMaterial({
    color: 0xa6e3c9,
    roughness: 0.42,
    emissive: new THREE.Color(0x5ac89d),
    emissiveIntensity: 0.55,
  });
  const budMat = new THREE.MeshStandardMaterial({
    color: 0xf0d79a,
    roughness: 0.28,
    metalness: 0.35,
    emissive: new THREE.Color(0xd9b46a),
    emissiveIntensity: 0.85,
  });

  // Stage 0: freshly planted sprouts (3 tiny shoots)
  const stage0 = new THREE.Group();
  stage0.name = 'stage_0';
  [[-0.36, -0.34], [0.32, 0.14], [-0.14, 0.38]].forEach(([sx, sz]) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.18, 6), stemMat);
    stem.position.set(sx, 0.09, sz);
    const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6), leafMat);
    l1.scale.set(1.2, 0.45, 0.7);
    l1.position.set(sx + 0.05, 0.18, sz);
    stage0.add(stem, l1);
  });
  plantStage.add(stage0);

  // Stage 1: growing bushes
  const stage1 = new THREE.Group();
  stage1.name = 'stage_1';
  [[-0.36, -0.32], [0.34, -0.26], [0, 0.04], [-0.26, 0.36], [0.32, 0.34]].forEach(([sx, sz]) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.34, 6), stemMat);
    stem.position.set(sx, 0.17, sz);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), leafMat);
    bush.position.set(sx, 0.36, sz);
    bush.scale.set(1.05, 0.85, 1.05);
    stage1.add(stem, bush);
  });
  plantStage.add(stage1);

  // Stage 2: ripe harvest-ready glowing star-sprout shrubs
  const stage2 = new THREE.Group();
  stage2.name = 'stage_2';
  [[-0.38, -0.32], [0.36, -0.28], [0, 0], [-0.3, 0.36], [0.34, 0.36]].forEach(([sx, sz], i) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.52, 7), stemMat);
    stem.position.set(sx, 0.26, sz);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), ripeLeafMat);
    bush.position.set(sx, 0.52, sz);
    const bud = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), budMat);
    bud.position.set(sx, 0.78 + (i % 2) * 0.05, sz);
    bud.name = `bud_${i}`;
    stage2.add(stem, bush, bud);
  });
  const ripeRing = new THREE.Mesh(
    new THREE.RingGeometry(1.02, 1.15, 32),
    new THREE.MeshBasicMaterial({
      color: 0xf0d79a,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ripeRing.rotation.x = -Math.PI / 2;
  ripeRing.position.y = -0.34;
  stage2.add(ripeRing);
  plantStage.add(stage2);

  // Generous raycast target box
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 1.15, 1.88),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.y = 0.58;
  group.add(hitBox);

  group.add(createContactShadow(1.32, 0.38));
  tagInteractId(group, interactId);
  enableShadows(group, true, true);
  return group;
}

export function updateGardenPlotVisual(
  group: THREE.Group,
  planted: boolean,
  growth: number,
  required: number
): void {
  const s0 = group.getObjectByName('stage_0');
  const s1 = group.getObjectByName('stage_1');
  const s2 = group.getObjectByName('stage_2');
  if (s0) s0.visible = planted && growth === 0;
  if (s1) s1.visible = planted && growth > 0 && growth < required;
  if (s2) s2.visible = planted && growth >= required;
}

/**
 * 晨露井／澆水台
 */
export function buildDewWellGroup(interactId: string): THREE.Group {
  const group = new THREE.Group();
  group.name = 'dew_well';

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x556266, roughness: 0.88, metalness: 0.06 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5b402c, roughness: 0.84 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.94, 0.56, 10), stoneMat);
  base.position.y = 0.28;
  group.add(base);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.11, 8, 20), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.58;
  group.add(rim);

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.7, 20),
    new THREE.MeshStandardMaterial({
      color: 0x4ba5ba,
      roughness: 0.14,
      metalness: 0.25,
      emissive: new THREE.Color(0x286f84),
      emissiveIntensity: 0.45,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.55;
  water.name = 'well_water';
  group.add(water);

  // Two side posts + crossbeam + bamboo ladle
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.55, 8), woodMat);
  postL.position.set(-0.78, 0.78, 0);
  const postR = postL.clone();
  postR.position.x = 0.78;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.14), woodMat);
  beam.position.set(0, 1.54, 0);
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.08, 0.62), new THREE.MeshStandardMaterial({ color: 0x2c3b3d, roughness: 0.78 }));
  roofL.position.set(0, 1.72, -0.22);
  roofL.rotation.x = 0.42;
  const roofR = roofL.clone();
  roofR.position.z = 0.22;
  roofR.rotation.x = -0.42;
  group.add(postL, postR, beam, roofL, roofR);

  // Floating glowing dew drop indicator
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({
      color: 0x9ce3f2,
      roughness: 0.12,
      metalness: 0.2,
      emissive: new THREE.Color(0x52c2da),
      emissiveIntensity: 0.9,
    })
  );
  gem.position.set(0, 0.95, 0);
  gem.name = 'dew_gem';
  group.add(gem);

  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(1.0, 1.0, 1.7, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.85;
  group.add(hit);

  group.add(createContactShadow(1.15, 0.42));
  tagInteractId(group, interactId);
  enableShadows(group, true, true);
  return group;
}

/**
 * 障子木門（後院 ⇄ 茶屋）
 */
export function buildShojiDoorGroup(interactId: string, labelTint = 0xe8be72): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.84 });
  const shojiMat = new THREE.MeshStandardMaterial({
    color: 0xf4e4c2,
    roughness: 0.65,
    emissive: new THREE.Color(labelTint),
    emissiveIntensity: 0.62,
  });

  // Outer timber frame
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.22), woodMat);
  postL.position.set(-0.92, 1.25, 0);
  const postR = postL.clone();
  postR.position.x = 0.92;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.22, 0.28), woodMat);
  lintel.position.set(0, 2.48, 0);
  const eave = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.14, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x243134, roughness: 0.76 })
  );
  eave.position.set(0, 2.66, 0.14);
  eave.rotation.x = 0.16;

  // Backlit paper panel
  const paper = new THREE.Mesh(new THREE.BoxGeometry(1.66, 2.3, 0.06), shojiMat);
  paper.position.set(0, 1.18, 0);

  // Lattice crossbars
  group.add(postL, postR, lintel, eave, paper);
  for (let i = -1; i <= 1; i++) {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.3, 0.09), woodMat);
    vBar.position.set(i * 0.42, 1.18, 0.02);
    group.add(vBar);
  }
  for (let j = 0; j < 4; j++) {
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.05, 0.09), woodMat);
    hBar.position.set(0, 0.48 + j * 0.52, 0.02);
    group.add(hBar);
  }

  // Warm noren header curtain
  const noren = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 0.34, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x1e383d, roughness: 0.88 })
  );
  noren.position.set(0, 2.18, 0.14);
  group.add(noren);

  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 2.55, 0.65),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.set(0, 1.28, 0.1);
  group.add(hit);

  group.add(createContactShadow(1.3, 0.4));
  tagInteractId(group, interactId);
  enableShadows(group, true, true);
  return group;
}

/**
 * 霧林入口鳥居式木門
 */
export function buildForestGateGroup(interactId: string): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3a2e28, roughness: 0.88 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc2ab76, roughness: 0.85 });

  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.95, 8), woodMat);
  postL.position.set(-1.25, 1.47, 0);
  const postR = postL.clone();
  postR.position.x = 1.25;

  const beamTop = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.2, 0.26), woodMat);
  beamTop.position.set(0, 2.95, 0);
  const beamSub = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.14, 0.18), woodMat);
  beamSub.position.set(0, 2.48, 0);
  const shimenawa = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.38, 8), ropeMat);
  shimenawa.rotation.z = Math.PI / 2;
  shimenawa.position.set(0, 2.26, 0.12);

  // Two hanging glowing mist lanterns
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xa6e3c9,
    emissive: new THREE.Color(0x52c29d),
    emissiveIntensity: 0.95,
    roughness: 0.4,
  });
  [-0.95, 0.95].forEach((lx) => {
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 8), lanternMat);
    lantern.position.set(lx, 2.02, 0.18);
    group.add(lantern);
  });

  // Subtle swirling mist curtain inside gate
  const mistVeil = new THREE.Mesh(
    new THREE.PlaneGeometry(2.25, 2.2),
    new THREE.MeshBasicMaterial({
      color: 0x6fb5a6,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  mistVeil.position.set(0, 1.15, -0.08);
  mistVeil.name = 'mist_veil';
  group.add(mistVeil);

  group.add(postL, postR, beamTop, beamSub, shimenawa);

  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 2.9, 0.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.set(0, 1.45, 0);
  group.add(hit);

  group.add(createContactShadow(1.6, 0.35));
  tagInteractId(group, interactId);
  enableShadows(group, true, true);
  return group;
}

export function buildStoneLanternGroup(): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x5c686a, roughness: 0.9 });
  const glow = new THREE.MeshStandardMaterial({
    color: 0xf4dca0,
    emissive: new THREE.Color(0xd9b46a),
    emissiveIntensity: 1.0,
    roughness: 0.35,
  });

  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.54), stone);
  foot.position.y = 0.07;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.68, 6), stone);
  shaft.position.y = 0.48;
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.42), stone);
  tray.position.y = 0.84;
  const fire = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), glow);
  fire.position.y = 1.0;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.28, 4), stone);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 1.24;

  g.add(foot, shaft, tray, fire, roof);
  g.add(createContactShadow(0.45, 0.36));
  enableShadows(g, true, true);
  return g;
}

export function buildCourtyardTreeGroup(scale = 1, tint = 0x1e4038): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.92 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.84 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.26 * scale, 2.2 * scale, 7), trunkMat);
  trunk.position.y = 1.1 * scale;
  g.add(trunk);

  const layers = [
    { r: 1.35, h: 1.65, y: 2.3 },
    { r: 1.05, h: 1.45, y: 3.3 },
    { r: 0.72, h: 1.2, y: 4.15 },
  ];
  layers.forEach((l) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(l.r * scale, l.h * scale, 7), foliageMat);
    cone.position.y = l.y * scale;
    g.add(cone);
  });

  enableShadows(g, true, true);
  return g;
}

/**
 * 茶屋櫃檯＋茶爐（內含動態替換茶壺與香爐節點）
 */
export function buildTeaStoveCounterGroup(interactId: string): THREE.Group {
  const group = new THREE.Group();
  group.name = 'tea_stove_counter';

  const woodDark = new THREE.MeshStandardMaterial({ color: 0x3f2a1d, roughness: 0.86 });
  const woodTop = new THREE.MeshStandardMaterial({ color: 0x5d412d, roughness: 0.56, metalness: 0.08 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x24292e, roughness: 0.52, metalness: 0.72 });

  // Main counter body
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.86, 1.08), woodDark);
  base.position.y = 0.43;
  group.add(base);

  // Polished counter slab
  const slab = new THREE.Mesh(new THREE.BoxGeometry(4.06, 0.1, 1.24), woodTop);
  slab.position.y = 0.91;
  group.add(slab);

  // Recessed charcoal brazier hearth
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.76), ironMat);
  hearth.position.set(0, 0.96, 0);
  const ember = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.3, 0.04, 12),
    new THREE.MeshStandardMaterial({
      color: 0xcf6a46,
      emissive: new THREE.Color(0xcf562e),
      emissiveIntensity: 1.1,
      roughness: 0.75,
    })
  );
  ember.position.set(0, 1.0, 0);
  group.add(hearth, ember);

  // Tea serving tray
  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.04, 0.58),
    new THREE.MeshStandardMaterial({ color: 0x2b2019, roughness: 0.42, metalness: 0.15 })
  );
  tray.position.set(-1.12, 0.98, 0.06);
  group.add(tray);

  // Two small celadon tea cups on the tray
  const cupMat = new THREE.MeshStandardMaterial({ color: 0x80beb0, roughness: 0.25, metalness: 0.1 });
  [-1.28, -0.96].forEach((cx) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.075, 10), cupMat);
    cup.position.set(cx, 1.04, 0.12);
    group.add(cup);
  });

  // Dynamic Teapot holder
  const potMount = new THREE.Group();
  potMount.name = 'teapot_mount';
  potMount.position.set(0, 1.02, 0);
  group.add(potMount);

  // Dynamic Incense Censer holder
  const censerMount = new THREE.Group();
  censerMount.name = 'incense_mount';
  censerMount.position.set(1.18, 0.96, 0.02);
  group.add(censerMount);

  // Subtle hit box so aiming anywhere along the counter targets the tea stove
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 1.55, 1.35),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.78;
  group.add(hit);

  group.add(createContactShadow(2.15, 0.45));
  tagInteractId(group, interactId);
  enableShadows(group, true, true);
  return group;
}

export function updateCounterEquipmentMeshes(
  counterGroup: THREE.Group,
  teapotId: TeapotId,
  incenseId: IncenseId
): void {
  const potMount = counterGroup.getObjectByName('teapot_mount');
  if (potMount) {
    while (potMount.children.length > 0) {
      potMount.remove(potMount.children[0]);
    }
    const potColor =
      teapotId === 'star_gold_pot'
        ? 0xd9b46a
        : teapotId === 'celadon_pot'
          ? 0x73b9ad
          : 0x6e4736;
    const potMetal = teapotId === 'star_gold_pot' ? 0.78 : teapotId === 'celadon_pot' ? 0.12 : 0.06;
    const potRough = teapotId === 'star_gold_pot' ? 0.24 : teapotId === 'celadon_pot' ? 0.22 : 0.78;

    const potMat = new THREE.MeshStandardMaterial({
      color: potColor,
      metalness: potMetal,
      roughness: potRough,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), potMat);
    body.scale.set(1.1, 0.78, 1.1);
    body.position.y = 0.14;
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.05, 10),
      teapotId === 'star_gold_pot'
        ? new THREE.MeshStandardMaterial({ color: 0xf4dc98, metalness: 0.9, roughness: 0.18 })
        : potMat
    );
    lid.position.y = 0.28;
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.2, 8), potMat);
    spout.position.set(0.2, 0.16, 0);
    spout.rotation.z = -0.9;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 6, 16, Math.PI), potMat);
    handle.position.y = 0.22;
    potMount.add(body, lid, spout, handle);
  }

  const censerMount = counterGroup.getObjectByName('incense_mount');
  if (censerMount) {
    while (censerMount.children.length > 0) {
      censerMount.remove(censerMount.children[0]);
    }
    const censerColor =
      incenseId === 'moon_jade_censer'
        ? 0x9ed7c9
        : incenseId === 'pine_censer'
          ? 0x45604d
          : 0x7e6b4a;
    const censerMat = new THREE.MeshStandardMaterial({
      color: censerColor,
      roughness: incenseId === 'moon_jade_censer' ? 0.26 : 0.72,
      metalness: incenseId === 'moon_jade_censer' ? 0.22 : 0.12,
      emissive: incenseId === 'moon_jade_censer' ? new THREE.Color(0x52a896) : new THREE.Color(0x000000),
      emissiveIntensity: incenseId === 'moon_jade_censer' ? 0.28 : 0,
    });
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.16, 10), censerMat);
    dish.position.y = 0.08;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.02, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0xc8a462, metalness: 0.7, roughness: 0.3 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.16;
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xf4a068 })
    );
    tip.position.y = 0.2;
    censerMount.add(dish, rim, tip);
  }
}

export function buildGuestTableGroup(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x4c3525, roughness: 0.68 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.72), wood);
  top.position.y = 0.38;
  g.add(top);
  [[-0.38, -0.26], [0.38, -0.26], [-0.38, 0.26], [0.38, 0.26]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.07), wood);
    leg.position.set(lx, 0.18, lz);
    g.add(leg);
  });
  // Wooden coaster always rests on table
  const coaster = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.09, 0.016, 12),
    new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.65 })
  );
  coaster.position.set(0.08, 0.418, 0.04);
  g.add(coaster);

  // Served tea cup group (filled warm glowing tea appears once brewed for this guest)
  const servedCup = new THREE.Group();
  servedCup.name = 'served_cup_group';
  servedCup.position.set(0.08, 0.426, 0.04);

  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.044, 0.082, 12),
    new THREE.MeshStandardMaterial({ color: 0x86c4b5, roughness: 0.24, metalness: 0.08 })
  );
  cup.position.y = 0.041;
  const teaSurface = new THREE.Mesh(
    new THREE.CircleGeometry(0.056, 12),
    new THREE.MeshStandardMaterial({
      color: 0xe6b865,
      emissive: new THREE.Color(0xc48b35),
      emissiveIntensity: 0.45,
      roughness: 0.14,
    })
  );
  teaSurface.name = 'tea_liquid';
  teaSurface.rotation.x = -Math.PI / 2;
  teaSurface.position.y = 0.078;
  servedCup.add(cup, teaSurface);
  servedCup.visible = false;
  g.add(servedCup);

  g.add(createContactShadow(0.68, 0.36));
  enableShadows(g, true, true);
  return g;
}

/**
 * 3D 世界空間浮動提示光標（菱形微光 + 細環）
 * 用於：苗圃可收成、霧林入口可探索、顧客等待奉茶
 */
export function buildFloatingDiamondBeacon(color: number, size = 0.14): THREE.Group {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(size, 0),
    new THREE.MeshStandardMaterial({
      color,
      emissive: new THREE.Color(color),
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.92,
    })
  );
  gem.scale.set(0.82, 1.18, 0.82);
  g.add(gem);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(size * 1.45, size * 0.11, 6, 20),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  return g;
}

/**
 * 程序式柔和夜雲紋理（零外部圖片）
 */
export function createCloudPuffTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    { x: 68, y: 74, r: 44, a: 0.28 },
    { x: 112, y: 58, r: 52, a: 0.36 },
    { x: 162, y: 66, r: 46, a: 0.32 },
    { x: 196, y: 78, r: 34, a: 0.22 },
  ];
  puffs.forEach((p) => {
    const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.r);
    grad.addColorStop(0, `rgba(220, 236, 245, ${p.a})`);
    grad.addColorStop(0.55, `rgba(170, 202, 218, ${p.a * 0.42})`);
    grad.addColorStop(1, 'rgba(140, 175, 195, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r * 1.25, p.r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildHangingLanternGroup(): THREE.Group {
  const g = new THREE.Group();
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.75, 6),
    new THREE.MeshBasicMaterial({ color: 0x1e1812 })
  );
  cord.position.y = -0.375;
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.06, 10),
    new THREE.MeshStandardMaterial({ color: 0x2c2017, roughness: 0.8 })
  );
  cap.position.y = -0.76;
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.16, 0.38, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf6dfaa,
      emissive: new THREE.Color(0xdba756),
      emissiveIntensity: 1.05,
      roughness: 0.48,
    })
  );
  shade.position.y = -0.96;
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.12, 0.05, 10),
    new THREE.MeshStandardMaterial({ color: 0x2c2017, roughness: 0.8 })
  );
  base.position.y = -1.16;

  g.add(cord, cap, shade, base);
  return g;
}
