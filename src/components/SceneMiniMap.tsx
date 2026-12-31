import type { RefObject } from 'react';
import type { RectBounds } from '../three/worldTypes';

export type MiniMapMarkerTone = 'empty' | 'growing' | 'ready' | 'dew' | 'door' | 'forest' | 'stove' | 'guest' | 'guest_ready' | 'guest_served';

export interface MiniMapMarker {
  id: string;
  x: number;
  z: number;
  label: string;
  tone: MiniMapMarkerTone;
  shape?: 'circle' | 'rect';
  w?: number;
  h?: number;
}

interface SceneMiniMapProps {
  title: string;
  bounds: RectBounds;
  markers: MiniMapMarker[];
  objectiveText: string;
  playerArrowRef: RefObject<SVGGElement | null>;
  className?: string;
}

const SVG_W = 136;
const SVG_H = 114;
const PAD = 11;

export function projectToMiniMap(
  x: number,
  z: number,
  bounds: RectBounds
): { sx: number; sy: number } {
  const spanX = Math.max(0.01, bounds.maxX - bounds.minX);
  const spanZ = Math.max(0.01, bounds.maxZ - bounds.minZ);
  const nx = (x - bounds.minX) / spanX;
  const nz = (z - bounds.minZ) / spanZ;
  return {
    sx: PAD + nx * (SVG_W - PAD * 2),
    sy: PAD + nz * (SVG_H - PAD * 2),
  };
}

function getMarkerStyle(tone: MiniMapMarkerTone): {
  fill: string;
  stroke: string;
  pulse?: boolean;
  r: number;
} {
  switch (tone) {
    case 'ready':
      return { fill: '#f0d79a', stroke: '#fff4cc', pulse: true, r: 5.5 };
    case 'growing':
      return { fill: '#5ea88d', stroke: '#9cdbc3', r: 4.6 };
    case 'empty':
      return { fill: '#3c4a49', stroke: '#6c7d7c', r: 4.2 };
    case 'dew':
      return { fill: '#79cde0', stroke: '#ccf2fa', pulse: true, r: 4.8 };
    case 'door':
      return { fill: '#d9b46a', stroke: '#f7e5b4', r: 4.8 };
    case 'forest':
      return { fill: '#69caa7', stroke: '#c7fae6', pulse: true, r: 5.0 };
    case 'stove':
      return { fill: '#e0a95b', stroke: '#fce7bc', r: 5.0 };
    case 'guest_ready':
      return { fill: '#f0d79a', stroke: '#fff2c2', pulse: true, r: 4.8 };
    case 'guest_served':
      return { fill: '#7cc6a9', stroke: '#d6f5e8', r: 4.3 };
    case 'guest':
    default:
      return { fill: '#c4b89e', stroke: '#ebe4d6', r: 4.1 };
  }
}

/**
 * 右下簡潔小地圖 + 當前目標提示（無 backdrop-filter，避免影響 WebGL 合成效能）
 * 玩家箭頭位置與朝向透過 SVG <g> ref 直接更新，不觸發 React 重繪。
 */
export function SceneMiniMap({
  title,
  bounds,
  markers,
  objectiveText,
  playerArrowRef,
  className = '',
}: SceneMiniMapProps) {
  const spanX = Math.max(0.01, bounds.maxX - bounds.minX);
  const spanZ = Math.max(0.01, bounds.maxZ - bounds.minZ);
  const scaleX = (SVG_W - PAD * 2) / spanX;
  const scaleZ = (SVG_H - PAD * 2) / spanZ;

  return (
    <div
      className={`pointer-events-none fixed right-4 z-20 w-[156px] rounded-xl bg-[#0c151a]/90 border border-[#2c444d] shadow-lg overflow-hidden ${className}`}
    >
      <div className="px-2.5 pt-2 pb-1 flex items-center justify-between text-[10px] text-[#aebfc4] border-b border-[#1d3037]">
        <span className="font-medium tracking-wider text-[#e8dfca]">{title}</span>
        <span className="text-[#78969e]">N ↑</span>
      </div>

      <div className="px-2 py-1.5 flex items-center justify-center bg-[#091014]/75">
        <svg
          width={SVG_W}
          height={SVG_H}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="overflow-visible"
          aria-label={`${title} 小地圖`}
        >
          {/* Walkable area frame */}
          <rect
            x={PAD}
            y={PAD}
            width={SVG_W - PAD * 2}
            height={SVG_H - PAD * 2}
            rx={6}
            fill="#111d22"
            stroke="#2a4048"
            strokeWidth={1.2}
          />

          {/* Landmarks */}
          {markers.map((m) => {
            const p = projectToMiniMap(m.x, m.z, bounds);
            const st = getMarkerStyle(m.tone);
            if (m.shape === 'rect') {
              const rw = (m.w ?? 1.4) * scaleX;
              const rh = (m.h ?? 0.9) * scaleZ;
              return (
                <g key={m.id}>
                  <rect
                    x={p.sx - rw / 2}
                    y={p.sy - rh / 2}
                    width={rw}
                    height={rh}
                    rx={2.5}
                    fill={st.fill}
                    fillOpacity={m.tone === 'empty' ? 0.45 : 0.78}
                    stroke={st.stroke}
                    strokeWidth={st.pulse ? 1.4 : 0.9}
                  />
                </g>
              );
            }
            return (
              <g key={m.id}>
                {st.pulse && (
                  <circle
                    cx={p.sx}
                    cy={p.sy}
                    r={st.r + 3.2}
                    fill="none"
                    stroke={st.stroke}
                    strokeWidth={1}
                    strokeOpacity={0.65}
                  />
                )}
                <circle
                  cx={p.sx}
                  cy={p.sy}
                  r={st.r}
                  fill={st.fill}
                  stroke={st.stroke}
                  strokeWidth={1}
                />
              </g>
            );
          })}

          {/* Player arrow updated imperatively at 60fps */}
          <g ref={playerArrowRef} transform={`translate(${SVG_W / 2}, ${SVG_H / 2}) rotate(0)`}>
            {/* Soft FOV cone */}
            <path
              d="M 0 0 L -8 -16 A 18 18 0 0 1 8 -16 Z"
              fill="#a6e3c9"
              fillOpacity={0.18}
            />
            <polygon
              points="0,-6.5 4.6,4.5 0,2.2 -4.6,4.5"
              fill="#f7f1e1"
              stroke="#0f1d22"
              strokeWidth={1}
            />
          </g>
        </svg>
      </div>

      {/* Live 1-line Objective Hint */}
      <div className="px-2.5 py-1.5 bg-[#0e191f]/95 border-t border-[#1e3239] flex items-start gap-1.5">
        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#f0d79a] shrink-0" />
        <span className="text-[10px] leading-snug text-[#dfd7c5]">{objectiveText}</span>
      </div>
    </div>
  );
}
