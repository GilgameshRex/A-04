import * as THREE from 'three';
import { createContactShadow } from './runtime';
import type { DecorationId } from '../gameConfig';

function enableShadows(group: THREE.Object3D, cast = true, receive = true): void {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function createMoonScrollTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Aged washi paper ground
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#e9dfc9');
  bg.addColorStop(1, '#d4c6a8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle ink wash sky haze
  const wash = ctx.createRadialGradient(128, 128, 18, 128, 128, 140);
  wash.addColorStop(0, 'rgba(28, 42, 48, 0.08)');
  wash.addColorStop(1, 'rgba(28, 42, 48, 0.34)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);

  // Full moon circle in pale gold-ivory
  ctx.fillStyle = '#faf0d6';
  ctx.beginPath();
  ctx.arc(138, 118, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 150, 96, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Distant ink mountain ridges
  ctx.fillStyle = 'rgba(42, 56, 60, 0.46)';
  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.quadraticCurveTo(75, 222, 150, 265);
  ctx.quadraticCurveTo(210, 218, 256, 255);
  ctx.lineTo(256, 384);
  ctx.lineTo(0, 384);
  ctx.closePath();
  ctx.fill();

  // Foreground dark ink pine branch
  ctx.strokeStyle = '#1f282a';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(256, 200);
  ctx.quadraticCurveTo(175, 190, 92, 220);
  ctx.stroke();

  // Pine needle clusters
  ctx.fillStyle = '#1f2f2b';
  [
    [122, 212],
    [154, 195],
    [188, 192],
    [96, 220],
  ].forEach(([nx, ny]) => {
    ctx.beginPath();
    ctx.ellipse(nx, ny, 24, 9, -0.15, 0, Math.PI * 2);
    ctx.fill();
  });

  // Crimson hanko seal stamp
  ctx.fillStyle = '#a83c32';
  ctx.fillRect(34, 304, 24, 24);
  ctx.fillStyle = '#f5ead6';
  ctx.font = 'bold 14px serif';
  ctx.fillText('星', 39, 321);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFoldingScreenTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#14222b');
  bg.addColorStop(1, '#1d3038');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Gold leaf mountain silhouette
  ctx.fillStyle = 'rgba(217, 180, 106, 0.24)';
  ctx.beginPath();
  ctx.moveTo(0, 310);
  ctx.quadraticCurveTo(95, 210, 175, 268);
  ctx.quadraticCurveTo(222, 200, 256, 232);
  ctx.lineTo(256, 384);
  ctx.lineTo(0, 384);
  ctx.closePath();
  ctx.fill();

  // Scattered gold star specks
  ctx.fillStyle = '#f0d79a';
  for (let i = 0; i < 28; i++) {
    const sx = ((i * 89 + 23) % 230) + 12;
    const sy = ((i * 57 + 19) % 190) + 18;
    const r = i % 5 === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gold horizontal cloud band
  ctx.fillStyle = 'rgba(232, 198, 122, 0.32)';
  ctx.fillRect(0, 176, w, 12);
  ctx.fillRect(28, 224, w - 56, 7);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 1. 月影掛軸（茶屋牆面）
 */
function buildMoonScrollArt(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'deco_moon_scroll_art';

  const silkMat = new THREE.MeshStandardMaterial({ color: 0x3b4847, roughness: 0.85 });
  const rollerMat = new THREE.MeshStandardMaterial({ color: 0x332218, roughness: 0.6 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9b46a, metalness: 0.72, roughness: 0.28 });

  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.56, 0.03), silkMat);
  g.add(mount);

  const artTex = createMoonScrollTexture();
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 1.18),
    new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.78 })
  );
  art.position.set(0, 0.04, 0.018);
  g.add(art);

  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 10), rollerMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(0, 0.78, 0.02);

  const botBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.04, 10), rollerMat);
  botBar.rotation.z = Math.PI / 2;
  botBar.position.set(0, -0.78, 0.02);

  [-0.53, 0.53].forEach((ex) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.06, 10), goldMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(ex, -0.78, 0.02);
    g.add(cap);
  });

  g.add(topBar, botBar);
  return g;
}

/**
 * 2. 白瓷梅枝瓶（茶屋櫃檯右側角落）
 */
function buildPlumVase(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'deco_plum_vase';

  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xe6ece9,
    roughness: 0.18,
    metalness: 0.08,
  });
  const branchMat = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.88 });
  const blossomMat = new THREE.MeshStandardMaterial({
    color: 0xf4cdd6,
    emissive: new THREE.Color(0xd992a5),
    emissiveIntensity: 0.35,
    roughness: 0.45,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), porcelain);
  body.scale.set(0.95, 1.15, 0.95);
  body.position.y = 0.15;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.072, 0.18, 12), porcelain);
  neck.position.y = 0.31;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 8, 14), porcelain);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.4;
  g.add(body, neck, lip);

  // Two slender curving plum branches
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.46, 6), branchMat);
  b1.position.set(0.05, 0.56, 0.02);
  b1.rotation.z = -0.32;
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.012, 0.34, 6), branchMat);
  b2.position.set(-0.07, 0.52, -0.02);
  b2.rotation.z = 0.48;
  g.add(b1, b2);

  // Soft pink blossoms
  [
    [0.09, 0.68, 0.04],
    [0.14, 0.77, 0.02],
    [0.02, 0.62, 0.05],
    [-0.12, 0.63, -0.02],
    [-0.16, 0.58, 0.02],
  ].forEach(([bx, by, bz]) => {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), blossomMat);
    fl.position.set(bx, by, bz);
    g.add(fl);
  });

  enableShadows(g, true, true);
  return g;
}

/**
 * 3. 星金屏風（茶屋角落三折屏風）
 */
function buildStarFoldingScreen(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'deco_star_folding_screen';

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.52, metalness: 0.25 });
  const goldTrim = new THREE.MeshStandardMaterial({ color: 0xd9b46a, metalness: 0.72, roughness: 0.3 });
  const screenTex = createFoldingScreenTexture();
  const panelMat = new THREE.MeshStandardMaterial({ map: screenTex, roughness: 0.42, metalness: 0.14 });

  const makePanel = (x: number, z: number, rotY: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    p.rotation.y = rotY;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.85, 0.06), frameMat);
    body.position.y = 0.94;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.72), panelMat);
    face.position.set(0, 0.94, 0.033);
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.03, 0.072), goldTrim);
    topTrim.position.y = 1.86;
    p.add(body, face, topTrim);
    return p;
  };

  g.add(makePanel(-0.82, 0.16, 0.38));
  g.add(makePanel(0, 0, 0));
  g.add(makePanel(0.82, 0.16, -0.38));

  g.add(createContactShadow(1.3, 0.36));
  enableShadows(g, true, true);
  return g;
}

/**
 * 4. 星璃風鈴架（後院步石旁，含 wind_chime_pivot 供風吹搖曳）
 */
function buildWindChimeArch(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'deco_wind_chime_arch';

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c402c, roughness: 0.84 });
  const footL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.48), woodMat);
  footL.position.set(-0.46, 0.04, 0);
  const footR = footL.clone();
  footR.position.x = 0.46;
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.75, 8), woodMat);
  postL.position.set(-0.46, 0.9, 0);
  const postR = postL.clone();
  postR.position.x = 0.46;
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.1), woodMat);
  topBeam.position.set(0, 1.76, 0);
  g.add(footL, footR, postL, postR, topBeam);

  // Two swaying glass furin chimes
  const chimeSpecs = [
    { x: -0.18, color: 0x9ce3f2 },
    { x: 0.2, color: 0xf4dca0 },
  ];
  chimeSpecs.forEach((spec, idx) => {
    const pivot = new THREE.Group();
    pivot.name = `chime_pivot_${idx}`;
    pivot.position.set(spec.x, 1.72, 0);

    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.28, 5),
      new THREE.MeshBasicMaterial({ color: 0xc9b48a })
    );
    cord.position.y = -0.14;

    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 8),
      new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: new THREE.Color(spec.color),
        emissiveIntensity: 0.65,
        roughness: 0.12,
        transparent: true,
        opacity: 0.85,
      })
    );
    glass.position.y = -0.32;

    const slip = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.22, 0.008),
      new THREE.MeshStandardMaterial({ color: 0xf3e7cf, roughness: 0.72 })
    );
    slip.position.y = -0.56;

    pivot.add(cord, glass, slip);
    g.add(pivot);
  });

  g.add(createContactShadow(0.68, 0.34));
  enableShadows(g, true, true);
  return g;
}

/**
 * 5. 青苔石狐（霧林門畔守護石像）
 */
function buildFoxStatue(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'deco_fox_statue';

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x62706e, roughness: 0.9 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x456b54, roughness: 0.95 });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0xb8463a,
    emissive: new THREE.Color(0x631e18),
    emissiveIntensity: 0.2,
    roughness: 0.78,
  });

  // Pedestal
  const ped = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.36, 0.64), stoneMat);
  ped.position.y = 0.18;
  const mossPatch = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.66), mossMat);
  mossPatch.position.y = 0.36;
  g.add(ped, mossPatch);

  // Seated fox body
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 7), stoneMat);
  body.position.set(0, 0.68, -0.02);
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), stoneMat);
  head.position.set(0, 1.0, 0.06);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 6), stoneMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.97, 0.22);

  // Pointed ears
  [-0.085, 0.085].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.18, 4), stoneMat);
    ear.position.set(ex, 1.18, 0.04);
    g.add(ear);
  });

  // Upright curled tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 7), stoneMat);
  tail.position.set(0, 0.62, -0.22);
  tail.rotation.x = -0.35;

  // Vermilion cloth scarf (yodarekake)
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.036, 6, 14), scarfMat);
  scarf.rotation.x = Math.PI / 2 + 0.16;
  scarf.position.set(0, 0.87, 0.06);

  g.add(body, head, snout, tail, scarf);
  g.add(createContactShadow(0.5, 0.4));
  enableShadows(g, true, true);
  return g;
}

/**
 * 6. 竹筒鹿威し（晨露井側 Zen 水缽，含 bamboo_rocker 供輕微傾擺動畫）
 */
function buildBambooFountain(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'deco_bamboo_fountain';

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x515f5e, roughness: 0.9 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0x597a54, roughness: 0.7 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x56b5c4,
    emissive: new THREE.Color(0x286e7d),
    emissiveIntensity: 0.48,
    roughness: 0.14,
  });

  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.34, 10), stoneMat);
  basin.position.y = 0.17;
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), waterMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.345;
  g.add(basin, pool);

  // Bamboo supply stand
  const standL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.68, 7), bambooMat);
  standL.position.set(-0.28, 0.34, -0.22);
  const standR = standL.clone();
  standR.position.x = 0.28;
  g.add(standL, standR);

  // Animated rocking bamboo tube (shishi-odoshi)
  const rocker = new THREE.Group();
  rocker.name = 'bamboo_rocker';
  rocker.position.set(0, 0.52, -0.18);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.74, 8), bambooMat);
  tube.rotation.x = Math.PI / 2;
  rocker.add(tube);
  g.add(rocker);

  g.add(createContactShadow(0.68, 0.38));
  enableShadows(g, true, true);
  return g;
}

export function buildDecorationGroup(id: DecorationId): THREE.Group {
  switch (id) {
    case 'moon_scroll_art':
      return buildMoonScrollArt();
    case 'plum_vase':
      return buildPlumVase();
    case 'star_folding_screen':
      return buildStarFoldingScreen();
    case 'wind_chime_arch':
      return buildWindChimeArch();
    case 'fox_statue':
      return buildFoxStatue();
    case 'bamboo_fountain':
      return buildBambooFountain();
  }
}
