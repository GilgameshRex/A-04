import * as THREE from 'three';
import {
  FPS_CONFIG,
  resolveSlidingCollision,
  shortestAngleDiff,
  type BoxCollider,
  type CircleCollider,
  type InteractableTarget,
  type RectBounds,
} from './worldTypes';

export interface FirstPersonOptions<K extends string> {
  camera: THREE.PerspectiveCamera;
  domElement: HTMLElement;
  bounds: RectBounds;
  circles: CircleCollider[];
  boxes?: BoxCollider[];
  initialX: number;
  initialZ: number;
  initialYaw: number;
  initialPitch?: number;
  interactables: InteractableTarget<K>[];
  raycastObjects: THREE.Object3D[];
  isInputPaused: () => boolean;
  isAutoApproachEnabled: () => boolean;
  isPointerLockWanted?: () => boolean;
  onFocusChange: (target: InteractableTarget<K> | null) => void;
  onInteract: (target: InteractableTarget<K>) => void;
  onPointerLockChange?: (locked: boolean) => void;
  onPointerLockWantedChange?: (wanted: boolean) => void;
  onStep?: () => void;
  onPoseChange?: (x: number, z: number, yaw: number) => void;
}

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _rayCenter = new THREE.Vector2(0, 0);
const _clickNdc = new THREE.Vector2();

/**
 * 第一人稱控制器（防暈眩慢節奏版）：
 * - 眼高約 1.62m，微弱呼吸與極輕步行感，不做劇烈晃動
 * - 轉向支援 Pointer Lock、滑鼠拖曳轉頭、以及鍵盤 Q / 左右方向鍵（無目標時 E 亦可右轉）
 * - 移動支援 WASD / 上下方向鍵 + 圓柱/AABB 滑動碰撞防穿模
 * - 支援「點擊互動物件自動靠近」輔助模式
 * - 中央準星射線 + 距離/面向角度偵測可互動物件
 */
export class FirstPersonController<K extends string> {
  private camera: THREE.PerspectiveCamera;
  private domElement: HTMLElement;
  private bounds: RectBounds;
  private circles: CircleCollider[];
  private boxes: BoxCollider[];
  private interactables: InteractableTarget<K>[];
  private raycastObjects: THREE.Object3D[];
  private opts: FirstPersonOptions<K>;

  public x: number;
  public z: number;
  public yaw: number;
  public pitch: number;

  private keys = new Set<string>();
  private dragging = false;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerLocked = false;
  private walkPhase = 0;
  private lastStepIndex = 0;
  private focusedId: string | null = null;
  private focusedTarget: InteractableTarget<K> | null = null;

  private raycaster = new THREE.Raycaster();
  private autoGoal: { target: InteractableTarget<K>; stopDist: number } | null = null;

  constructor(opts: FirstPersonOptions<K>) {
    this.opts = opts;
    this.camera = opts.camera;
    this.domElement = opts.domElement;
    this.bounds = opts.bounds;
    this.circles = opts.circles;
    this.boxes = opts.boxes ?? [];
    this.interactables = opts.interactables;
    this.raycastObjects = opts.raycastObjects;

    this.x = opts.initialX;
    this.z = opts.initialZ;
    this.yaw = opts.initialYaw;
    this.pitch = opts.initialPitch ?? -0.04;

    this.camera.rotation.order = 'YXZ';
    this.syncCamera(0, false);

    this.bindEvents();

    // 預設嘗試進入視角鎖定（若瀏覽器尚未收到使用者手勢，會在下次點擊畫面時自動鎖定）
    if (this.isLockWanted() && !this.opts.isInputPaused()) {
      this.requestPointerLock();
    }
  }

  private isLockWanted(): boolean {
    return this.opts.isPointerLockWanted ? this.opts.isPointerLockWanted() : true;
  }

  public isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  public requestPointerLock(): void {
    try {
      if (document.pointerLockElement !== this.domElement && this.domElement.requestPointerLock) {
        const res = this.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // iframe 或瀏覽器拒絕 Pointer Lock 時，靜默保持滑鼠拖曳轉頭可用
          });
        }
      }
    } catch {
      // Fallback to drag-to-look
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement === this.domElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch {
      // ignore
    }
  }

  public startAutoApproach(target: InteractableTarget<K>): void {
    this.autoGoal = { target, stopDist: target.approachDistance };
  }

  public clearAutoApproach(): void {
    this.autoGoal = null;
  }

  public setInteractables(
    interactables: InteractableTarget<K>[],
    raycastObjects: THREE.Object3D[]
  ): void {
    this.interactables = interactables;
    this.raycastObjects = raycastObjects;
  }

  public lookAt(tx: number, ty: number, tz: number): void {
    const dx = tx - this.x;
    const dz = tz - this.z;
    const dy = ty - FPS_CONFIG.eyeHeight;
    const hDist = Math.max(0.001, Math.hypot(dx, dz));
    this.yaw = Math.atan2(-dx, -dz);
    this.pitch = THREE.MathUtils.clamp(
      Math.atan2(dy, hDist),
      FPS_CONFIG.minPitch,
      FPS_CONFIG.maxPitch
    );
  }

  private resolveTargetFromObject(obj: THREE.Object3D | null): InteractableTarget<K> | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const id = cur.userData?.interactId as string | undefined;
      if (id) {
        return this.interactables.find((t) => t.id === id) ?? null;
      }
      cur = cur.parent;
    }
    return null;
  }

  private syncCamera(elapsed: number, moving: boolean): void {
    const breathY = Math.sin(elapsed * FPS_CONFIG.breathFreq) * FPS_CONFIG.breathAmp;
    const bobY = moving ? Math.sin(this.walkPhase) * FPS_CONFIG.bobAmp : 0;
    this.camera.position.set(this.x, FPS_CONFIG.eyeHeight + breathY + bobY, this.z);
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    ) {
      return;
    }
    if (this.opts.isInputPaused()) return;

    const code = e.code;

    // Alt 取消或重新開啟視角鎖定
    if ((code === 'AltLeft' || code === 'AltRight') && !e.repeat) {
      e.preventDefault();
      if (this.pointerLocked || this.isLockWanted()) {
        this.opts.onPointerLockWantedChange?.(false);
        this.exitPointerLock();
      } else {
        this.opts.onPointerLockWantedChange?.(true);
        this.requestPointerLock();
      }
      return;
    }

    this.keys.add(code);

    // E triggers interaction immediately if aiming at an interactable;
    // otherwise holding E gently turns right.
    if (code === 'KeyE' && !e.repeat) {
      if (this.focusedTarget) {
        e.preventDefault();
        this.keys.delete('KeyE');
        // 暫時釋放鎖定以便操作面板，但不改變視角鎖定偏好（退出互動後會自動恢復）
        this.exitPointerLock();
        this.opts.onInteract(this.focusedTarget);
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerLockChange = () => {
    const locked = document.pointerLockElement === this.domElement;
    this.pointerLocked = locked;
    this.opts.onPointerLockChange?.(locked);
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.opts.isInputPaused()) return;
    if (this.pointerLocked) {
      this.autoGoal = null;
      this.yaw -= e.movementX * FPS_CONFIG.mouseSensitivity;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - e.movementY * FPS_CONFIG.mouseSensitivity,
        FPS_CONFIG.minPitch,
        FPS_CONFIG.maxPitch
      );
      return;
    }
    if (!this.dragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    if (Math.abs(dx) + Math.abs(dy) > 3) {
      this.dragMoved = true;
    }
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.autoGoal = null;
    this.yaw -= dx * FPS_CONFIG.dragSensitivity;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch - dy * FPS_CONFIG.dragSensitivity,
      FPS_CONFIG.minPitch,
      FPS_CONFIG.maxPitch
    );
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.opts.isInputPaused()) return;
    if (e.button !== 0) return;
    this.dragging = true;
    this.dragMoved = false;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.dragging) return;
    const wasDrag = this.dragMoved;
    this.dragging = false;
    if (this.opts.isInputPaused()) return;

    if (wasDrag) return;

    // Short click in Pointer Lock mode interacts with crosshair target
    if (this.pointerLocked) {
      if (this.focusedTarget) {
        // 暫時釋放游標供面板操作，離開互動後會自動恢復視角鎖定
        this.exitPointerLock();
        this.opts.onInteract(this.focusedTarget);
      }
      return;
    }

    // Raycast from clicked screen coordinates (預設支援滑鼠點擊互動)
    const rect = this.domElement.getBoundingClientRect();
    _clickNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    _clickNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

    this.raycaster.setFromCamera(_clickNdc, this.camera);
    this.raycaster.far = 16;
    const hits = this.raycaster.intersectObjects(this.raycastObjects, true);
    const hitTarget = hits.length > 0 ? this.resolveTargetFromObject(hits[0].object) : null;

    if (hitTarget) {
      const dist = Math.hypot(hitTarget.x - this.x, hitTarget.z - this.z);
      if (dist <= hitTarget.interactRadius + 0.35) {
        this.opts.onInteract(hitTarget);
      } else if (this.opts.isAutoApproachEnabled()) {
        this.startAutoApproach(hitTarget);
      } else if (this.isLockWanted()) {
        this.requestPointerLock();
      }
    } else if (this.isLockWanted()) {
      // 點擊空處且處於預設鎖定模式時，自動進入視角鎖定
      this.requestPointerLock();
    }
  };

  private onBlur = () => {
    this.keys.clear();
    this.dragging = false;
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('pointerup', this.onPointerUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.domElement.addEventListener('pointerdown', this.onPointerDown);
  }

  public dispose(): void {
    this.exitPointerLock();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.domElement.removeEventListener('pointerdown', this.onPointerDown);
  }

  public update(dt: number, elapsed: number): InteractableTarget<K> | null {
    const paused = this.opts.isInputPaused();
    let moving = false;

    if (!paused) {
      // Turn keys (Q left, ArrowLeft/Right, E right only when no target focused)
      let turnDir = 0;
      if (this.keys.has('KeyQ') || this.keys.has('ArrowLeft')) turnDir += 1;
      if (this.keys.has('ArrowRight')) turnDir -= 1;
      if (this.keys.has('KeyE') && !this.focusedTarget) turnDir -= 1;
      if (turnDir !== 0) {
        this.autoGoal = null;
        this.yaw += turnDir * FPS_CONFIG.turnSpeed * dt;
      }

      // WASD / ArrowUp/Down movement in camera-relative XZ plane
      let fwd = 0;
      let strafe = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
      if (this.keys.has('KeyD')) strafe += 1;
      if (this.keys.has('KeyA')) strafe -= 1;

      if (fwd !== 0 || strafe !== 0) {
        this.autoGoal = null;
        const len = Math.hypot(fwd, strafe);
        fwd /= len;
        strafe /= len;

        const sinY = Math.sin(this.yaw);
        const cosY = Math.cos(this.yaw);
        // Forward vector in Three.js (-Z at yaw=0)
        const moveX = (-sinY * fwd + cosY * strafe) * FPS_CONFIG.moveSpeed * dt;
        const moveZ = (-cosY * fwd - sinY * strafe) * FPS_CONFIG.moveSpeed * dt;

        const resolved = resolveSlidingCollision(
          this.x + moveX,
          this.z + moveZ,
          FPS_CONFIG.playerRadius,
          this.bounds,
          this.circles,
          this.boxes
        );
        moving = Math.hypot(resolved.x - this.x, resolved.z - this.z) > 0.002;
        this.x = resolved.x;
        this.z = resolved.z;
      } else if (this.autoGoal) {
        const goal = this.autoGoal.target;
        const dx = goal.x - this.x;
        const dz = goal.z - this.z;
        const dist = Math.hypot(dx, dz);

        // Smoothly turn camera toward goal
        const targetYaw = Math.atan2(-dx, -dz);
        this.yaw += shortestAngleDiff(this.yaw, targetYaw) * (1 - Math.exp(-5.5 * dt));
        const dy = goal.y - FPS_CONFIG.eyeHeight;
        const desiredPitch = THREE.MathUtils.clamp(
          Math.atan2(dy, Math.max(0.4, dist)),
          FPS_CONFIG.minPitch,
          FPS_CONFIG.maxPitch
        );
        this.pitch = THREE.MathUtils.damp(this.pitch, desiredPitch, 5.0, dt);

        if (dist <= this.autoGoal.stopDist) {
          this.autoGoal = null;
          this.opts.onInteract(goal);
        } else {
          const step = Math.min(dist - this.autoGoal.stopDist, FPS_CONFIG.moveSpeed * 1.15 * dt);
          const nx = this.x + (dx / dist) * step;
          const nz = this.z + (dz / dist) * step;
          const resolved = resolveSlidingCollision(
            nx,
            nz,
            FPS_CONFIG.playerRadius,
            this.bounds,
            this.circles,
            this.boxes
          );
          const movedDist = Math.hypot(resolved.x - this.x, resolved.z - this.z);
          this.x = resolved.x;
          this.z = resolved.z;
          moving = movedDist > 0.001;
          // If blocked right next to the target within interact range, go ahead and open
          if (movedDist < 0.002 && dist <= goal.interactRadius + 0.5) {
            this.autoGoal = null;
            this.opts.onInteract(goal);
          }
        }
      }
    } else {
      this.keys.clear();
    }

    if (moving) {
      this.walkPhase += dt * FPS_CONFIG.bobFreq;
      const stepIdx = Math.floor(this.walkPhase / Math.PI);
      if (stepIdx !== this.lastStepIndex) {
        this.lastStepIndex = stepIdx;
        this.opts.onStep?.();
      }
    }

    this.syncCamera(elapsed, moving);
    this.opts.onPoseChange?.(this.x, this.z, this.yaw);

    // Center-crosshair raycast + proximity/facing cone fallback
    let best: InteractableTarget<K> | null = null;
    if (!paused) {
      this.raycaster.setFromCamera(_rayCenter, this.camera);
      this.raycaster.far = FPS_CONFIG.maxRayDistance;
      const hits = this.raycaster.intersectObjects(this.raycastObjects, true);
      if (hits.length > 0) {
        const hitT = this.resolveTargetFromObject(hits[0].object);
        if (hitT) {
          const dist = Math.hypot(hitT.x - this.x, hitT.z - this.z);
          if (dist <= hitT.interactRadius) {
            best = hitT;
          }
        }
      }

      if (!best) {
        // Facing cone + distance detection so nearby plots/guests are easy to target
        this.camera.getWorldDirection(_forward);
        _forward.y = 0;
        if (_forward.lengthSq() > 1e-6) _forward.normalize();

        let bestScore = -Infinity;
        for (let i = 0; i < this.interactables.length; i++) {
          const t = this.interactables[i];
          const dx = t.x - this.x;
          const dz = t.z - this.z;
          const dist = Math.hypot(dx, dz);
          if (dist > t.interactRadius) continue;

          _toTarget.set(dx, 0, dz);
          if (_toTarget.lengthSq() > 1e-6) _toTarget.normalize();
          const dot = _forward.dot(_toTarget);
          if (dot < t.facingMinDot) continue;

          const score = dot * 2.0 - dist * 0.35;
          if (score > bestScore) {
            bestScore = score;
            best = t;
          }
        }
      }
    }

    // Keep unused helper vector referenced cleanly for future strafing extensions
    _right.set(0, 0, 0);

    this.focusedTarget = best;
    const nextId = best?.id ?? null;
    if (nextId !== this.focusedId) {
      this.focusedId = nextId;
      this.opts.onFocusChange(best);
    }

    return best;
  }
}
