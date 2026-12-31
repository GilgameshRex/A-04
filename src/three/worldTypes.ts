/**
 * 星芽茶屋 — 第一人稱 3D 共用座標、碰撞滑動與互動偵測型別
 */

export interface RectBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CircleCollider {
  x: number;
  z: number;
  r: number;
}

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type YardInteractKind = 'plot' | 'dew_well' | 'door_teahouse' | 'gate_forest';
export type TeaHouseInteractKind = 'stove' | 'guest' | 'door_yard';

export interface InteractableTarget<K extends string = string> {
  id: string;
  kind: K;
  x: number;
  y: number;
  z: number;
  /** 可互動的最大水平距離（公尺） */
  interactRadius: number;
  /** 自動靠近時停在目標前方的距離 */
  approachDistance: number;
  /** 非準星直接命中時，以面向角度輔助偵測的最小 dot（cos θ） */
  facingMinDot: number;
  label: string;
  subLabel?: string;
  plotId?: number;
  guestId?: string;
}

export const FPS_CONFIG = {
  eyeHeight: 1.62,
  moveSpeed: 3.25, // 輕快舒適的散步速度
  turnSpeed: 1.55, // Q/E 或左右鍵轉頭速度（rad/s）
  mouseSensitivity: 0.0022,
  dragSensitivity: 0.0038,
  minPitch: -0.58,
  maxPitch: 0.62,
  breathAmp: 0.014, // 微弱呼吸起伏
  breathFreq: 1.15,
  bobAmp: 0.011, // 極輕微步行感，避免暈眩
  bobFreq: 5.8,
  playerRadius: 0.42,
  maxRayDistance: 5.2,
} as const;

export function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  return diff - Math.PI;
}

/**
 * 圓柱 + AABB 滑動碰撞解析：
 * 先推離圓柱障礙，再推離矩形障礙，最後限制在可行走邊界內。
 * 執行 2 輪迭代，確保角落與緊鄰家具能平順滑動不穿模。
 */
export function resolveSlidingCollision(
  x: number,
  z: number,
  radius: number,
  bounds: RectBounds,
  circles: CircleCollider[],
  boxes: BoxCollider[] = []
): { x: number; z: number } {
  let rx = x;
  let rz = z;

  for (let pass = 0; pass < 2; pass++) {
    // 1. Circle vs Circle push-out
    for (let i = 0; i < circles.length; i++) {
      const c = circles[i];
      const dx = rx - c.x;
      const dz = rz - c.z;
      const minDist = radius + c.r;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        if (distSq < 1e-6) {
          rx = c.x;
          rz = c.z + minDist;
        } else {
          const dist = Math.sqrt(distSq);
          const push = minDist - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        }
      }
    }

    // 2. Circle vs AABB push-out (allows clean sliding along counters & walls)
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        } else {
          // Inside box: push out along nearest edge
          const left = Math.abs(rx - b.minX);
          const right = Math.abs(b.maxX - rx);
          const front = Math.abs(rz - b.minZ);
          const back = Math.abs(b.maxZ - rz);
          const minEdge = Math.min(left, right, front, back);
          if (minEdge === left) rx = b.minX - radius;
          else if (minEdge === right) rx = b.maxX + radius;
          else if (minEdge === front) rz = b.minZ - radius;
          else rz = b.maxZ + radius;
        }
      }
    }

    // 3. Clamp to room / courtyard playable bounds
    rx = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, rx));
    rz = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, rz));
  }

  return { x: rx, z: rz };
}
