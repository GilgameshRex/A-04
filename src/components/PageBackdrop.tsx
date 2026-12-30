import type { MoonPhaseId, TabId } from '../gameConfig';

interface PageBackdropProps {
  tab: TabId;
  moonPhase: MoonPhaseId;
  /** 霧林目前瘴氣比例（0~1），越高霧氣越深沉 */
  miasmaRatio?: number;
}

/**
 * 五頁專屬低對比背景場景（SVG + 漸層 + 暗角遮罩）
 * 後院：陶圃與遠山、隨月相變光
 * 霧林：三層樹影與緩動霧氣、隨瘴氣加深
 * 茶屋：障子窗與燈籠暖暈
 * 星芽樹：深苔夜色、年輪光圈與根脈暗紋
 * 圖鑑：星盤與書架暗紋
 */
export function PageBackdrop({ tab, moonPhase, miasmaRatio = 0 }: PageBackdropProps) {
  const clampedMiasma = Math.max(0, Math.min(1, miasmaRatio));

  const yardMoonTint =
    moonPhase === 'full_moon'
      ? 'rgba(247, 232, 194, 0.16)'
      : moonPhase === 'crescent_moon'
        ? 'rgba(217, 180, 106, 0.12)'
        : 'rgba(111, 181, 166, 0.12)';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle rice-paper texture */}
      <div className="absolute inset-0 washi-grain opacity-55" />

      {/* -------- 1. 後院：陶圃與遠山（隨月相變光） -------- */}
      {tab === 'yard' && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(ellipse 68% 44% at 78% 12%, ${yardMoonTint}, transparent 68%), linear-gradient(170deg, #0b141c 0%, #0e1e21 56%, #0b1316 100%)`,
          }}
        >
          <svg
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full opacity-55"
            fill="none"
          >
            {/* Ambient moon halo */}
            <circle cx="1120" cy="185" r="175" fill={yardMoonTint} />
            <circle
              cx="1120"
              cy="185"
              r="52"
              fill={moonPhase === 'new_moon' ? '#122026' : '#f4e4bd'}
              opacity={moonPhase === 'full_moon' ? '0.45' : moonPhase === 'crescent_moon' ? '0.32' : '0.4'}
              stroke={moonPhase === 'new_moon' ? '#6fb5a6' : 'none'}
              strokeWidth="1.5"
            />
            {moonPhase === 'crescent_moon' && (
              <circle cx="1102" cy="173" r="46" fill="#0d191f" opacity="0.95" />
            )}

            {/* Distant mountain ridges */}
            <path d="M0 590 C240 470, 480 540, 760 460 C1020 390, 1260 510, 1440 440 L1440 900 L0 900 Z" fill="#0e1c21" />
            <path d="M0 680 C280 590, 560 660, 880 590 C1140 535, 1300 620, 1440 580 L1440 900 L0 900 Z" fill="#102124" />

            {/* Subtle terraced ceramic planters / ridge silhouettes */}
            <g stroke="#294246" strokeWidth="1.4" opacity="0.65">
              <path d="M0 780 Q360 740 720 770 T1440 750" />
              <path d="M0 835 Q380 805 760 830 T1440 812" />
            </g>
            <g fill="#0c171a" opacity="0.72">
              <path d="M100 845h120l-14 44H114l-14-44Z" />
              <path d="M1190 835h138l-16 52h-106l-16-52Z" />
            </g>
            {/* Tiny distant fireflies */}
            <circle cx="240" cy="640" r="2" fill="#a6e3c9" opacity="0.45" />
            <circle cx="960" cy="540" r="1.8" fill="#f0d79a" opacity="0.45" />
            <circle cx="1220" cy="660" r="2" fill="#a6e3c9" opacity="0.35" />
          </svg>
        </div>
      )}

      {/* -------- 2. 霧林：三層樹影與緩動霧氣（隨瘴氣加深） -------- */}
      {tab === 'explore' && (
        <div
          className="absolute inset-0 transition-all duration-500"
          style={{
            background: `radial-gradient(ellipse 70% 55% at 50% 40%, rgba(111, 181, 166, ${0.12 - clampedMiasma * 0.08}), transparent 70%), radial-gradient(ellipse 80% 60% at 50% 100%, rgba(178, 98, 78, ${clampedMiasma * 0.28}), transparent 70%), linear-gradient(175deg, #0b141a 0%, #0d1a1f 55%, #091014 100%)`,
          }}
        >
          <svg
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full opacity-65"
            fill="none"
          >
            {/* Far layer trees */}
            <g fill="#0f1e22" opacity="0.72">
              <path d="M80 900 L110 260 L140 900 Z" />
              <path d="M300 900 L330 220 L360 900 Z" />
              <path d="M560 900 L590 290 L620 900 Z" />
              <path d="M870 900 L900 240 L930 900 Z" />
              <path d="M1160 900 L1190 210 L1220 900 Z" />
              <path d="M1340 900 L1370 280 L1400 900 Z" />
            </g>

            {/* Drifting mist layer 1 */}
            <g className="animate-mist-drift">
              <ellipse
                cx="440"
                cy="540"
                rx="540"
                ry="85"
                fill={clampedMiasma > 0.5 ? `rgba(190,112,92,${0.09 + clampedMiasma * 0.1})` : 'rgba(130,192,184,0.09)'}
              />
              <ellipse
                cx="1060"
                cy="470"
                rx="480"
                ry="76"
                fill={clampedMiasma > 0.5 ? `rgba(176,102,86,${0.08 + clampedMiasma * 0.1})` : 'rgba(166,227,201,0.07)'}
              />
            </g>

            {/* Mid layer trees */}
            <g fill="#0c171b" opacity="0.82">
              <rect x="190" y="160" width="28" height="740" rx="14" />
              <rect x="440" y="120" width="32" height="780" rx="16" />
              <rect x="980" y="140" width="30" height="760" rx="15" />
              <rect x="1250" y="180" width="34" height="720" rx="17" />
            </g>

            {/* Drifting mist layer 2 (lower, deepens with miasma) */}
            <g
              className="animate-mist-drift"
              style={{ animationDuration: '24s', animationDirection: 'reverse' }}
            >
              <ellipse
                cx="720"
                cy="740"
                rx="780"
                ry="110"
                fill={
                  clampedMiasma > 0.35
                    ? `rgba(186, 108, 86, ${0.07 + clampedMiasma * 0.16})`
                    : 'rgba(111, 181, 166, 0.08)'
                }
              />
            </g>

            {/* Near dark framing trunks */}
            <g fill="#080f13" opacity="0.88">
              <path d="M-20 0 H55 C72 280, 48 560, 82 900 H-20 Z" />
              <path d="M1460 0 H1385 C1368 290, 1392 560, 1358 900 H1460 Z" />
            </g>
          </svg>
        </div>
      )}

      {/* -------- 3. 茶屋：障子窗與燈籠暖暈 -------- */}
      {tab === 'teahouse' && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(ellipse 46% 42% at 22% 28%, rgba(229, 186, 102, 0.14), transparent 70%), radial-gradient(ellipse 44% 38% at 80% 24%, rgba(229, 186, 102, 0.11), transparent 72%), linear-gradient(165deg, #10181d 0%, #121c1e 55%, #0b1114 100%)',
          }}
        >
          <svg
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full opacity-45"
            fill="none"
          >
            {/* Shoji wood lattice windows (left & right wings) */}
            <g stroke="#3d3428" strokeWidth="2.5">
              {/* Left screen */}
              <rect x="60" y="90" width="240" height="580" fill="rgba(217,180,106,0.035)" />
              <line x1="140" y1="90" x2="140" y2="670" />
              <line x1="220" y1="90" x2="220" y2="670" />
              <line x1="60" y1="205" x2="300" y2="205" />
              <line x1="60" y1="320" x2="300" y2="320" />
              <line x1="60" y1="435" x2="300" y2="435" />
              <line x1="60" y1="550" x2="300" y2="550" />
              {/* Right screen */}
              <rect x="1140" y="90" width="240" height="580" fill="rgba(217,180,106,0.03)" />
              <line x1="1220" y1="90" x2="1220" y2="670" />
              <line x1="1300" y1="90" x2="1300" y2="670" />
              <line x1="1140" y1="205" x2="1380" y2="205" />
              <line x1="1140" y1="320" x2="1380" y2="320" />
              <line x1="1140" y1="435" x2="1380" y2="435" />
              <line x1="1140" y1="550" x2="1380" y2="550" />
            </g>

            {/* Warm hanging lanterns */}
            <g className="animate-lantern-glow" style={{ transformOrigin: '320px 185px' }}>
              <circle cx="320" cy="185" r="95" fill="rgba(235, 198, 120, 0.08)" />
              <line x1="320" y1="0" x2="320" y2="148" stroke="#534632" strokeWidth="2" />
              <rect x="298" y="148" width="44" height="62" rx="18" fill="rgba(229, 193, 114, 0.34)" stroke="#d9b46a" strokeWidth="1.4" />
            </g>
            <g className="animate-lantern-glow" style={{ transformOrigin: '1120px 165px', animationDelay: '1.2s' }}>
              <circle cx="1120" cy="165" r="88" fill="rgba(235, 198, 120, 0.07)" />
              <line x1="1120" y1="0" x2="1120" y2="130" stroke="#534632" strokeWidth="2" />
              <rect x="1100" y="130" width="40" height="58" rx="16" fill="rgba(229, 193, 114, 0.3)" stroke="#d9b46a" strokeWidth="1.4" />
            </g>
          </svg>
        </div>
      )}

      {/* -------- 4. 星芽樹：深苔夜色、年輪光圈與根脈暗紋 -------- */}
      {tab === 'skilltree' && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(ellipse 52% 48% at 50% 42%, rgba(111, 181, 166, 0.13), transparent 72%), radial-gradient(ellipse 68% 42% at 50% 96%, rgba(217, 180, 106, 0.08), transparent 70%), linear-gradient(175deg, #091217 0%, #0d1d1c 56%, #091114 100%)',
          }}
        >
          <svg
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full opacity-40"
            fill="none"
          >
            {/* Subtle concentric canopy tree-rings */}
            <g stroke="#527b71" strokeWidth="1" opacity="0.55">
              <circle cx="720" cy="390" r="190" strokeDasharray="3 12" />
              <circle cx="720" cy="390" r="295" opacity="0.65" />
              <circle cx="720" cy="390" r="410" strokeDasharray="6 18" opacity="0.45" />
            </g>

            {/* Distant root lines anchoring the sanctuary floor */}
            <g stroke="#2c443f" strokeWidth="2" opacity="0.65">
              <path d="M720 680 C620 715, 470 760, 220 860" />
              <path d="M720 680 C820 715, 970 760, 1220 860" />
              <path d="M720 680 C680 735, 610 795, 510 900" />
              <path d="M720 680 C760 735, 830 795, 930 900" />
            </g>

            {/* Stone terrace horizon */}
            <path
              d="M0 720 Q360 675 720 705 T1440 690 L1440 900 L0 900 Z"
              fill="#0b1517"
              opacity="0.72"
            />

            {/* Gentle star-pollen specks */}
            <g fill="#f0d79a" opacity="0.5">
              <circle cx="340" cy="240" r="2" />
              <circle cx="1120" cy="220" r="1.8" />
              <circle cx="250" cy="510" r="1.5" fill="#a6e3c9" />
              <circle cx="1180" cy="480" r="2" fill="#a6e3c9" />
              <circle cx="540" cy="145" r="1.5" />
              <circle cx="910" cy="160" r="1.6" fill="#a6e3c9" />
            </g>
          </svg>
        </div>
      )}

      {/* -------- 5. 圖鑑：星盤與書架暗紋 -------- */}
      {tab === 'codex' && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(ellipse 60% 55% at 50% 44%, rgba(111, 181, 166, 0.1), transparent 72%), linear-gradient(165deg, #0b131b 0%, #101b24 55%, #0a1016 100%)',
          }}
        >
          <svg
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full opacity-35"
            fill="none"
          >
            {/* Rotating subtle astrolabe rings */}
            <g className="animate-astrolabe" style={{ transformOrigin: '720px 450px' }} stroke="#8eb9b8" strokeWidth="1">
              <circle cx="720" cy="450" r="240" strokeDasharray="4 10" />
              <circle cx="720" cy="450" r="340" opacity="0.7" />
              <circle cx="720" cy="450" r="440" strokeDasharray="2 14" opacity="0.55" />
              <line x1="720" y1="10" x2="720" y2="890" opacity="0.3" />
              <line x1="280" y1="450" x2="1160" y2="450" opacity="0.3" />
              <circle cx="720" cy="110" r="5" fill="#d9b46a" stroke="none" opacity="0.65" />
              <circle cx="1060" cy="450" r="4" fill="#a6e3c9" stroke="none" opacity="0.65" />
              <circle cx="720" cy="790" r="4" fill="#d9b46a" stroke="none" opacity="0.55" />
            </g>

            {/* Subtle archive bookshelf silhouettes flanking left & right */}
            <g stroke="#293a46" strokeWidth="2" opacity="0.65">
              {/* Left shelf */}
              <path d="M24 120h150v720H24zM24 270h150M24 420h150M24 570h150M24 720h150" />
              <rect x="40" y="190" width="16" height="80" fill="#182630" />
              <rect x="64" y="176" width="18" height="94" fill="#15222b" />
              <rect x="92" y="205" width="14" height="65" fill="#1a2a33" />
              <rect x="48" y="340" width="20" height="80" fill="#15222b" />
              <rect x="78" y="352" width="15" height="68" fill="#1b2c36" />
              {/* Right shelf */}
              <path d="M1266 120h150v720h-150zM1266 270h150M1266 420h150M1266 570h150M1266 720h150" />
              <rect x="1286" y="182" width="18" height="88" fill="#16242d" />
              <rect x="1312" y="198" width="14" height="72" fill="#1b2b35" />
              <rect x="1338" y="330" width="22" height="90" fill="#15222b" />
              <rect x="1368" y="350" width="16" height="70" fill="#182630" />
            </g>
          </svg>
        </div>
      )}

      {/* Protective dark vignette mask for crisp foreground card legibility */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 78% at 50% 48%, rgba(10,16,20,0.08) 0%, rgba(6,11,14,0.52) 100%)',
        }}
      />
    </div>
  );
}
