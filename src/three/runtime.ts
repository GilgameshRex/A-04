import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * 偵測是否為軟體 WebGL（SwiftShader / llvmpipe 等），僅用來調整像素比、陰影與繪製節奏，
 * 不改變場景內容、幾何細節或光線強度。
 */
export function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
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

export function createStudioRenderer(
  container: HTMLElement,
  isSoftwareGl: boolean
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const w = Math.max(1, container.clientWidth);
  const h = Math.max(1, container.clientHeight);
  renderer.setSize(w, h);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);
  return renderer;
}

export function attachStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();
  return envTex;
}

/**
 * 連續動畫迴圈：GPU 使用 rAF；軟體 WebGL 使用 fenceSync + 80ms afterDraw 避免阻塞主執行緒。
 */
export function startFrameLoop(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  isSoftwareGl: boolean,
  onTick: (dt: number, elapsed: number) => void
): () => void {
  let stopped = false;
  let frameId = 0;
  let timeoutId = 0;
  const clock = new THREE.Clock();

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      timeoutId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (stopped) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        timeoutId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        timeoutId = window.setTimeout(cb, 80);
      }
    };
    timeoutId = window.setTimeout(poll, 5);
  };

  const tick = () => {
    if (stopped) return;
    const rawDt = clock.getDelta();
    const dt = Math.min(rawDt, 0.08);
    const elapsed = clock.elapsedTime;
    onTick(dt, elapsed);
    renderer.render(scene, camera);
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  };

  if (isSoftwareGl) tick();
  else frameId = requestAnimationFrame(tick);

  return () => {
    stopped = true;
    cancelAnimationFrame(frameId);
    window.clearTimeout(timeoutId);
  };
}

export function disposeSceneTree(scene: THREE.Scene, renderer: THREE.WebGLRenderer): void {
  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m) return;
        const rec = m as THREE.MeshStandardMaterial;
        rec.map?.dispose();
        rec.normalMap?.dispose();
        rec.roughnessMap?.dispose();
        rec.metalnessMap?.dispose();
        rec.emissiveMap?.dispose();
        m.dispose();
      });
    }
  });
  if (scene.environment) {
    scene.environment.dispose();
    scene.environment = null;
  }
  renderer.dispose();
  if (renderer.domElement.parentNode) {
    renderer.domElement.parentNode.removeChild(renderer.domElement);
  }
}

export function createContactShadow(radius: number, opacity = 0.42): THREE.Mesh {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(4, 9, 12, ${opacity})`);
  grad.addColorStop(0.55, `rgba(4, 9, 12, ${opacity * 0.45})`);
  grad.addColorStop(1, 'rgba(4, 9, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  return mesh;
}

export function createGroundTexture(
  kind: 'moss_stone' | 'hinoki_wood',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'moss_stone') {
    ctx.fillStyle = '#1d2d2a';
    ctx.fillRect(0, 0, size, size);

    // Subtle organic moss patches
    for (let i = 0; i < 140; i++) {
      const x = (i * 97) % size;
      const y = (i * 151) % size;
      const r = 14 + (i % 5) * 8;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(62, 102, 86, 0.24)' : 'rgba(22, 34, 34, 0.36)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine pebble noise
    for (let i = 0; i < 650; i++) {
      const x = (i * 73 + 19) % size;
      const y = (i * 127 + 41) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 160, 148, 0.14)' : 'rgba(10, 18, 18, 0.25)';
      ctx.fillRect(x, y, 3, 2);
    }

    // Stepping stone slabs
    const stones = [
      { x: 40, y: 60, w: 170, h: 120 },
      { x: 260, y: 40, w: 200, h: 135 },
      { x: 90, y: 240, w: 185, h: 125 },
      { x: 310, y: 250, w: 155, h: 145 },
      { x: 180, y: 420, w: 175, h: 72 },
    ];
    stones.forEach((s) => {
      ctx.fillStyle = 'rgba(54, 68, 69, 0.42)';
      ctx.strokeStyle = 'rgba(24, 36, 36, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(s.x, s.y, s.w, s.h, 24);
      ctx.fill();
      ctx.stroke();
    });
  } else {
    // Warm hinoki wood planks
    ctx.fillStyle = '#3b2b20';
    ctx.fillRect(0, 0, size, size);

    const plankH = 64;
    for (let row = 0; row < size / plankH; row++) {
      const y = row * plankH;
      const shade = (row % 3) * 8 - 8;
      ctx.fillStyle = `rgb(${74 + shade}, ${54 + Math.round(shade * 0.7)}, ${38 + Math.round(shade * 0.5)})`;
      ctx.fillRect(0, y + 2, size, plankH - 3);

      // Wood grain streaks
      for (let g = 0; g < 18; g++) {
        ctx.fillStyle = g % 2 === 0 ? 'rgba(38, 25, 16, 0.22)' : 'rgba(130, 96, 66, 0.14)';
        ctx.fillRect(0, y + 4 + g * 3, size, 1.5);
      }

      // Plank seams
      ctx.fillStyle = 'rgba(22, 14, 9, 0.65)';
      ctx.fillRect(0, y, size, 2);
      const seamX = ((row * 173 + 90) % (size - 80)) + 40;
      ctx.fillRect(seamX, y, 2, plankH);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(kind === 'moss_stone' ? 5 : 3.5, kind === 'moss_stone' ? 5 : 3.5);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  return tex;
}

export function createBeaconRing(color: number, radius = 0.72): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(radius * 0.82, radius, 40), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  return mesh;
}
