import type { LeafId, MoonPhaseId, NodeType } from '../gameConfig';

export function MoonIcon({
  phase,
  size = 24,
  className = '',
}: {
  phase: MoonPhaseId;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {phase === 'new_moon' && (
        <>
          <circle cx="18" cy="18" r="13.5" fill="rgba(111, 181, 166, 0.08)" />
          <circle cx="18" cy="18" r="10.2" fill="#132028" stroke="#70929b" strokeWidth="1.4" />
          <path
            d="M22.8 10.2a8.8 8.8 0 0 1 0 15.6"
            stroke="#9ed7c9"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.85"
          />
          <circle cx="13.2" cy="14" r="1.2" fill="#a6e3c9" opacity="0.55" />
          <path d="M9.5 23.5c3-1.2 6.5-1.2 9.5 0" stroke="#7899a3" strokeWidth="1" strokeLinecap="round" opacity="0.45" />
        </>
      )}
      {phase === 'crescent_moon' && (
        <>
          <circle cx="18" cy="18" r="14.5" fill="rgba(217, 180, 106, 0.11)" />
          <path
            d="M22.8 8.2a10.4 10.4 0 1 0 4.8 17.5A8.6 8.6 0 0 1 15.2 13.8c0-2.2.8-4.2 2.2-5.8a10.4 10.4 0 0 1 5.4.2Z"
            fill="#f0d79a"
            stroke="#d9b46a"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <circle cx="23.5" cy="13" r="1.2" fill="#fff4d6" opacity="0.85" />
          <path d="M12.5 24.5h5" stroke="#a6e3c9" strokeWidth="1" strokeLinecap="round" opacity="0.4" />
        </>
      )}
      {phase === 'full_moon' && (
        <>
          <circle cx="18" cy="18" r="16" fill="rgba(240, 215, 154, 0.14)" />
          <circle cx="18" cy="18" r="12.5" fill="rgba(240, 215, 154, 0.12)" />
          <circle cx="18" cy="18" r="9.6" fill="#f7e8c2" stroke="#d9b46a" strokeWidth="1.2" />
          <circle cx="14.5" cy="15.2" r="2.2" fill="#d9b46a" opacity="0.22" />
          <circle cx="21.4" cy="20.2" r="1.8" fill="#d9b46a" opacity="0.2" />
          <path d="M9 22.5c2.2-1 4.4-1 6.2.2M21 13.5c2-1 4-1 5.8.2" stroke="#efe4c6" strokeWidth="1" strokeLinecap="round" opacity="0.5" />
        </>
      )}
    </svg>
  );
}

export function ResourceIcon({
  id,
  size = 18,
  className = '',
}: {
  id: LeafId | 'dew' | 'coins' | 'stardust';
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {id === 'star_sprout' && (
        <>
          <path
            d="M12 20.5V11M12 12.2C12 7.6 16.2 4.8 19.8 4.8c0 4.4-2.8 8.2-7.8 8.2ZM12 15.2C12 11.4 8.6 9 4.8 9c0 3.7 2.6 6.8 7.2 6.8Z"
            stroke="#92dfbf"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="rgba(146,223,191,0.22)"
          />
          <circle cx="16.5" cy="7.6" r="1.2" fill="#f0d79a" />
        </>
      )}
      {id === 'mist_leaf' && (
        <>
          <path
            d="M5 17.8C5 10.2 10.4 5 19 4.5 18.8 12.6 13.8 18 6.8 18.2c-.8 0-1.4-.2-1.8-.4Z"
            fill="rgba(111,181,166,0.26)"
            stroke="#7ecfc0"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M6.8 16.8c3.6-2.8 6.8-5.9 9.5-9.2" stroke="#c3f2e6" strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}
      {id === 'moon_bud' && (
        <>
          <path
            d="M12 3.2c3.4 2.5 5.4 6.2 5.4 9.6 0 3.3-2.4 6-5.4 7-3-1-5.4-3.7-5.4-7 0-3.4 2-7.1 5.4-9.6Z"
            fill="rgba(240,215,154,0.26)"
            stroke="#f0d79a"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M12 6.8v11.8" stroke="#fff3d2" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
          <circle cx="12" cy="9.5" r="1.1" fill="#fff6de" />
        </>
      )}
      {id === 'dew' && (
        <>
          <path
            d="M12 3.4c3.5 4.7 6 7.9 6 11.1a6 6 0 1 1-12 0c0-3.2 2.5-6.4 6-11.1Z"
            fill="rgba(130, 198, 212, 0.28)"
            stroke="#89cbda"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M9.6 14.5a2.6 2.6 0 0 0 2 2.5" stroke="#d0f1f8" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
        </>
      )}
      {id === 'coins' && (
        <>
          <circle cx="12" cy="12" r="8.3" fill="rgba(217,180,106,0.22)" stroke="#d9b46a" strokeWidth="1.5" />
          <rect x="9.3" y="9.3" width="5.4" height="5.4" rx="0.6" stroke="#f0d79a" strokeWidth="1.35" />
        </>
      )}
      {id === 'stardust' && (
        <>
          <path
            d="M12 2.8l2.1 6.1 6.1 2.1-6.1 2.1L12 19.2l-2.1-6.1L3.8 11l6.1-2.1L12 2.8Z"
            fill="rgba(166,227,201,0.3)"
            stroke="#a6e3c9"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="11" r="1.4" fill="#f7f0d6" />
        </>
      )}
    </svg>
  );
}

/** 體力 / 行囊 / 瘴氣抗性 專用圖示 */
export function StatIcon({
  id,
  size = 18,
  className = '',
}: {
  id: 'stamina' | 'satchel' | 'miasma' | 'resistance' | 'yield';
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {id === 'stamina' && (
        <>
          <path
            d="M12 19.8s-6.8-4.2-6.8-9.2A3.9 3.9 0 0 1 12 8.2a3.9 3.9 0 0 1 6.8 2.4c0 5-6.8 9.2-6.8 9.2Z"
            fill="rgba(111,181,166,0.22)"
            stroke="#84d2bf"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M9.5 11.2c.8-.9 2-1.1 2.5-.2" stroke="#d1f5ea" strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}
      {id === 'satchel' && (
        <>
          <path d="M8.2 8.5V7a3.8 3.8 0 0 1 7.6 0v1.5" stroke="#d9b46a" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M5 10.2h14l-1.2 8.8c-.2 1.2-1.1 2-2.3 2H8.5c-1.2 0-2.1-.8-2.3-2L5 10.2Z"
            fill="rgba(217,180,106,0.18)"
            stroke="#e4c37b"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M8.5 14h7M9 17.2h6" stroke="#d9b46a" strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
        </>
      )}
      {id === 'miasma' && (
        <>
          <path
            d="M5 10.5c2.2-2.4 5-2.4 7 0s4.8 2.4 7 0"
            stroke="#d8927c"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M4 15.2c2.5-2.2 5.4-2.2 8 0s5.4 2.2 8 0"
            stroke="#cf7c66"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.85"
          />
          <circle cx="17.5" cy="7.5" r="1.4" fill="#e6a693" opacity="0.75" />
        </>
      )}
      {id === 'resistance' && (
        <>
          <path
            d="M12 3.5l7 3v5.4c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6.5l7-3Z"
            fill="rgba(166,227,201,0.18)"
            stroke="#9cd9c6"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M12 8.2v7M8.8 11.4h6.4" stroke="#f0d79a" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
      {id === 'yield' && (
        <>
          <path d="M5 19h14" stroke="#7fb9ac" strokeWidth="1.4" strokeLinecap="round" />
          <path
            d="M12 19V9.5M12 12.2c0-4 3.5-6.2 6.8-6.2 0 4-2.6 6.8-6.8 6.8ZM12 14.4c0-3.2-3-5.2-5.8-5.2 0 3.4 2.2 5.8 5.8 5.8Z"
            fill="rgba(166,227,201,0.2)"
            stroke="#a6e3c9"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

/** 後院星芽田地塊卡片：包含夜空月暈、土壤分層、卵石與四種生長階段 */
export function SproutStageSvg({
  planted,
  growth,
  required,
}: {
  planted: boolean;
  growth: number;
  required: number;
}) {
  const isReady = planted && growth >= required;
  const pct = planted ? Math.min(1, growth / Math.max(1, required)) : 0;

  return (
    <svg viewBox="0 0 180 128" className="w-full h-32 block" fill="none" aria-hidden="true">
      {/* Subtle night-garden horizon backdrop */}
      <rect x="0" y="0" width="180" height="128" rx="10" fill={isReady ? '#14272b' : '#0f1a20'} />
      <ellipse cx="90" cy="40" rx="68" ry="34" fill={isReady ? 'rgba(166, 227, 201, 0.14)' : 'rgba(111, 181, 166, 0.05)'} />

      {/* Distant tiny stars */}
      <circle cx="28" cy="22" r="1.2" fill="#f0d79a" opacity="0.5" />
      <circle cx="152" cy="18" r="1" fill="#a6e3c9" opacity="0.45" />
      <circle cx="140" cy="38" r="1.1" fill="#f0d79a" opacity="0.35" />

      {/* Breathing halo behind mature star-sprout */}
      {isReady && (
        <g className="animate-breathe-glow" style={{ transformOrigin: '90px 44px' }}>
          <circle cx="90" cy="44" r="36" fill="rgba(166, 227, 201, 0.16)" />
          <circle cx="90" cy="44" r="22" fill="rgba(240, 215, 154, 0.16)" />
        </g>
      )}

      {/* Layered garden soil strata */}
      <path d="M0 90 Q45 83 90 88 T180 88 L180 128 L0 128 Z" fill="#182328" />
      <path d="M0 98 Q50 93 102 98 T180 96 L180 128 L0 128 Z" fill="#212826" />
      <path d="M0 109 Q58 104 112 110 T180 108 L180 128 L0 128 Z" fill="#171b1a" />
      {/* Soil contour brushwork */}
      <path d="M16 95c16-3 34-2 52 1M112 96c22-2 38-2 52 0" stroke="#364a4c" strokeWidth="1" strokeLinecap="round" opacity="0.5" />

      {/* Pebbles embedded in lower strata */}
      <ellipse cx="32" cy="112" rx="8" ry="3.4" fill="#2b383b" />
      <ellipse cx="148" cy="114" rx="10" ry="3.8" fill="#273437" />
      <ellipse cx="130" cy="103" rx="4.5" ry="2" fill="#324144" />

      {/* Raised soil mound around stem */}
      <ellipse cx="90" cy="89" rx="34" ry="8" fill="#252c28" stroke={isReady ? '#5a8f82' : '#324244'} strokeWidth="1.2" />
      <ellipse cx="90" cy="87" rx="22" ry="4.5" fill="#1a1f1c" />

      {/* Plant roots peeking into topsoil faintly when planted */}
      {planted && (
        <path
          d="M90 89c-3 6-8 10-13 13M90 89c3 6 9 9 14 12M90 89c-1 7 0 12 1 16"
          stroke="#6fb5a6"
          strokeWidth="1"
          strokeLinecap="round"
          opacity={0.22 + pct * 0.25}
        />
      )}

      {/* Stage 0: Empty tilled soil */}
      {!planted && (
        <g opacity="0.7">
          <path d="M74 87c5-2.5 11-2.5 16 0s11-2.5 16 0" stroke="#465856" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="83" cy="86" r="1.4" fill="#5e726e" />
          <circle cx="96" cy="86" r="1.6" fill="#5e726e" />
        </g>
      )}

      {/* Stage 1 (0/2): Tiny low sprout (~24% height, modest twin cotyledons) */}
      {planted && growth === 0 && (
        <g>
          <path d="M90 88V76" stroke="#62a898" strokeWidth="2.1" strokeLinecap="round" />
          <path
            d="M90 79c-6.5-1-10-4.5-10-8.5 5.5.2 9.5 3.4 10 8.5Z"
            fill="rgba(98,168,152,0.42)"
            stroke="#87cab9"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M90 78c6-1 9.5-4.2 9.5-8-5 .2-9 3.2-9.5 8Z"
            fill="rgba(130,201,182,0.42)"
            stroke="#a2e0cf"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="90" cy="72" r="1.2" fill="#c9eff6" opacity="0.65" />
        </g>
      )}

      {/* Stage 2 (1/2): Mid-height budding stem (~58% height, side leaves + golden bud) */}
      {planted && growth > 0 && !isReady && (
        <g>
          <circle cx="90" cy="52" r="20" fill="rgba(240,215,154,0.08)" />
          <path d="M90 88V48" stroke="#7ec7b4" strokeWidth="2.6" strokeLinecap="round" />
          <path
            d="M90 72c-14-1.8-22-9.5-22-18 12 0 20.5 6.8 22 18Z"
            fill="rgba(111,181,166,0.46)"
            stroke="#9ed7c9"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M90 66c13.5-1.6 21-9 21-17.2-11.2 0-19.8 6.2-21 17.2Z"
            fill="rgba(166,227,201,0.45)"
            stroke="#c1f0e1"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Closed golden bud pointing skyward */}
          <path
            d="M90 48c-5.5-4.2-6.5-10.5-3.2-15 4.8 2.2 6 7.5 3.2 15ZM90 48c5.5-4.2 6.5-10.5 3.2-15-4.8 2.2-6 7.5-3.2 15Z"
            fill="rgba(240,215,154,0.48)"
            stroke="#f0d79a"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="90" cy="40" r="2.8" fill="#fff2cf" opacity="0.9" />
          <circle cx="72" cy="48" r="1.2" fill="#a6e3c9" opacity="0.55" />
        </g>
      )}

      {/* Stage 3 (2/2): Full-height radiant star-sprout (~92% height, golden bloom + glowing crown) */}
      {isReady && (
        <g className="animate-float">
          {/* Radiant golden-celadon aura */}
          <circle cx="90" cy="36" r="28" fill="rgba(240,215,154,0.16)" />
          <path d="M90 88V28" stroke="#c3f4e1" strokeWidth="3.2" strokeLinecap="round" />
          {/* Lower wide leaves */}
          <path
            d="M90 74c-20-1.5-32-12-32-24 17.5 0 30 9 32 24Z"
            fill="rgba(111,181,166,0.56)"
            stroke="#bef5de"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M90 68c20-1.5 31.5-11.5 31.5-23-17 0-29.5 8.5-31.5 23Z"
            fill="rgba(166,227,201,0.58)"
            stroke="#d4fae8"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Upper crown petals */}
          <path
            d="M90 46c-12-5-16-16-10-24 9.5 3 14.5 11.5 10 24Z"
            fill="rgba(240,215,154,0.62)"
            stroke="#f5e2ae"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M90 46c12-5 16-16 10-24-9.5 3-14.5 11.5-10 24Z"
            fill="rgba(240,215,154,0.62)"
            stroke="#f5e2ae"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="90" cy="22" r="5.5" fill="#fff8e0" />
          {/* Sparkling harvest starlight */}
          <path d="M50 26l1.7 4.4L56 32l-4.3 1.6L50 38l-1.7-4.4L44 32l4.3-1.6L50 26Z" fill="#f5e2ae" opacity="0.95" />
          <path d="M132 22l1.4 3.6L137 27l-3.6 1.4L132 32l-1.4-3.6L127 27l3.6-1.4L132 22Z" fill="#a6e3c9" opacity="0.95" />
          <circle cx="66" cy="48" r="1.8" fill="#d8faec" opacity="0.9" />
          <circle cx="116" cy="44" r="1.8" fill="#f7e8bd" opacity="0.9" />
          <circle cx="90" cy="11" r="1.5" fill="#fff8e0" opacity="0.9" />
        </g>
      )}
    </svg>
  );
}

export function NodeIcon({ type, size = 34 }: { type: NodeType; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      {type === 'safe_harvest' && (
        <>
          <circle cx="20" cy="20" r="17" fill="rgba(111,181,166,0.14)" stroke="#4c7a74" strokeWidth="1.3" />
          <path
            d="M20 30V15M20 18c0-5 5.2-8.2 10-8.2 0 5.5-3.8 9.2-10 9.2ZM20 22c0-4.4-4.6-7.2-9-7.2 0 4.6 3.5 8 9 8Z"
            stroke="#9ed7c9"
            strokeWidth="1.6"
            strokeLinejoin="round"
            fill="rgba(154,212,199,0.22)"
          />
        </>
      )}
      {type === 'risky_sprout' && (
        <>
          <circle cx="20" cy="20" r="17" fill="rgba(207,124,102,0.14)" stroke="#89554a" strokeWidth="1.3" />
          <path
            d="M20 9c3.8 3.2 6.2 7.5 6.2 11.8 0 4-2.8 7-6.2 8.2-3.4-1.2-6.2-4.2-6.2-8.2C13.8 16.5 16.2 12.2 20 9Z"
            fill="rgba(240,215,154,0.24)"
            stroke="#f0d79a"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M9 28c3-1.5 6.5 1.5 11 0s8-1.5 11 0" stroke="#cf7c66" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
      {type === 'mist_spirit' && (
        <>
          <circle cx="20" cy="20" r="17" fill="rgba(217,180,106,0.12)" stroke="#6c694a" strokeWidth="1.3" />
          <rect x="14" y="13" width="12" height="14" rx="5.5" fill="rgba(240,215,154,0.24)" stroke="#f0d79a" strokeWidth="1.5" />
          <path d="M16 13h8M17 27h6M20 9v4" stroke="#d9b46a" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="17.8" cy="19.5" r="1" fill="#fff4d6" />
          <circle cx="22.2" cy="19.5" r="1" fill="#fff4d6" />
        </>
      )}
      {type === 'dew_spring' && (
        <>
          <circle cx="20" cy="20" r="17" fill="rgba(137,203,218,0.14)" stroke="#487b8a" strokeWidth="1.3" />
          <path
            d="M20 9.5c4.2 5.4 7 9.1 7 12.7a7 7 0 0 1-14 0c0-3.6 2.8-7.3 7-12.7Z"
            fill="rgba(137,203,218,0.24)"
            stroke="#89cbda"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M12 31h16" stroke="#89cbda" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
        </>
      )}
      {type === 'rest_point' && (
        <>
          <circle cx="20" cy="20" r="17" fill="rgba(217,180,106,0.12)" stroke="#756142" strokeWidth="1.3" />
          <path d="M11 16h18l-3-5H14l-3 5Z" fill="rgba(217,180,106,0.24)" stroke="#d9b46a" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="16" y="16" width="8" height="9" fill="rgba(240,215,154,0.3)" stroke="#f0d79a" strokeWidth="1.3" />
          <path d="M14 29h12M18 25h4v4h-4z" stroke="#d9b46a" strokeWidth="1.4" strokeLinejoin="round" />
        </>
      )}
      {type === 'ancient_tree' && (
        <>
          <circle cx="20" cy="20" r="17" fill="rgba(166,227,201,0.12)" stroke="#5b7866" strokeWidth="1.3" />
          <path d="M20 30V18M20 22l-5-4M20 20l5-3" stroke="#d9b46a" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="20" cy="14" r="6" fill="rgba(166,227,201,0.28)" stroke="#a6e3c9" strokeWidth="1.4" />
          <circle cx="14" cy="18" r="3.5" fill="rgba(111,181,166,0.3)" stroke="#9ed7c9" strokeWidth="1.2" />
          <circle cx="26" cy="17.5" r="3.5" fill="rgba(240,215,154,0.28)" stroke="#f0d79a" strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
}

export function TeaCupSvg({ size = 56, glowing = false }: { size?: number; glowing?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path
        d="M24 22c-2-3 2-6 0-10"
        stroke="#c9dad8"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="animate-steam"
      />
      <path
        d="M32 20c-2.2-3.2 2.2-6.5 0-10.5"
        stroke="#f0d79a"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="animate-steam"
        style={{ animationDelay: '0.7s' }}
      />
      <path
        d="M40 22c-2-3 2-6 0-10"
        stroke="#a6e3c9"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="animate-steam"
        style={{ animationDelay: '1.4s' }}
      />
      <ellipse cx="32" cy="50" rx="22" ry="4.5" fill="#18252c" stroke="#3c5560" strokeWidth="1.4" />
      <path
        d="M16 30h32c0 11.5-6.5 18-16 18s-16-6.5-16-18Z"
        fill={glowing ? '#253d40' : '#1d2e36'}
        stroke={glowing ? '#a6e3c9' : '#6fb5a6'}
        strokeWidth="1.6"
      />
      <ellipse cx="32" cy="30" rx="16" ry="3.8" fill={glowing ? '#c9b06d' : '#5e9688'} opacity="0.72" />
      <ellipse cx="32" cy="30" rx="16" ry="3.8" stroke="#f0d79a" strokeWidth="1.1" opacity="0.65" />
    </svg>
  );
}
