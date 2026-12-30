import type { MoonPhaseId, NodeType } from '../gameConfig';

/** 封面專屬主視覺：月下青瓷盆星芽與懸燈 */
export function HeroStarSproutSvg({ moonPhase }: { moonPhase: MoonPhaseId }) {
  return (
    <svg
      viewBox="0 0 260 220"
      className="w-52 sm:w-64 h-auto block mx-auto"
      fill="none"
      aria-hidden="true"
    >
      {/* Concentric soft aura */}
      <g className="animate-breathe-glow" style={{ transformOrigin: '130px 104px' }}>
        <circle cx="130" cy="104" r="88" fill="rgba(111, 181, 166, 0.08)" />
        <circle cx="130" cy="104" r="62" fill="rgba(240, 215, 154, 0.08)" />
      </g>

      {/* Delicate celestial ring */}
      <circle cx="130" cy="104" r="76" stroke="#d9b46a" strokeWidth="0.9" strokeDasharray="3 7" opacity="0.45" />
      <circle cx="130" cy="104" r="64" stroke="#6fb5a6" strokeWidth="0.8" opacity="0.35" />

      {/* Subtle moon crest behind the sprout */}
      <g opacity="0.9">
        <circle cx="130" cy="70" r="24" fill="rgba(247, 232, 194, 0.14)" />
        {moonPhase === 'full_moon' && <circle cx="130" cy="70" r="17" fill="#f7e8c2" opacity="0.86" />}
        {moonPhase === 'crescent_moon' && (
          <path
            d="M139 55a17 17 0 1 0 7 28 14 14 0 0 1-19-19 16 16 0 0 1 12-9Z"
            fill="#f0d79a"
            opacity="0.9"
          />
        )}
        {moonPhase === 'new_moon' && (
          <>
            <circle cx="130" cy="70" r="16" fill="#101d24" stroke="#7da3aa" strokeWidth="1.2" />
            <path d="M138 58a14 14 0 0 1 0 24" stroke="#a6e3c9" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          </>
        )}
      </g>

      {/* Floating wisps of night mist */}
      <path d="M44 128c22-8 46-4 68 2M148 122c24-8 48-4 68 4" stroke="#9ed7c9" strokeWidth="1.2" strokeLinecap="round" opacity="0.28" />

      {/* Hand-drawn celadon teacup planter */}
      <path
        d="M78 142h104l-13 38c-1.8 5.2-6.6 8.5-12 8.5h-54c-5.4 0-10.2-3.3-12-8.5l-13-38Z"
        fill="#15272d"
        stroke="#7bc2b4"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <ellipse cx="130" cy="142" rx="52" ry="9.5" fill="#1d3238" stroke="#9ed7c9" strokeWidth="1.4" />
      <ellipse cx="130" cy="142" rx="40" ry="5.5" fill="#131f21" />
      {/* Gold kintsugi-inspired rim band */}
      <path d="M92 162c22 4 54 4 76 0" stroke="#d9b46a" strokeWidth="1.2" strokeLinecap="round" opacity="0.58" />
      <ellipse cx="130" cy="193" rx="64" ry="8" fill="rgba(10, 17, 21, 0.72)" />

      {/* Glowing central Star-Sprout */}
      <g className="animate-float">
        <path d="M130 142V82" stroke="#a6e3c9" strokeWidth="3.2" strokeLinecap="round" />
        <path
          d="M130 124c-24-3-38-18-38-34 21 0 36 12 38 34Z"
          fill="rgba(111, 181, 166, 0.5)"
          stroke="#aef0d7"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M130 116c24-3 38-17 38-32.5-20.5 0-36 11.5-38 32.5Z"
          fill="rgba(166, 227, 201, 0.54)"
          stroke="#cef7e5"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Inner golden crown buds */}
        <path
          d="M130 92c-11-7-15-19-9-28 9 3 14 13 9 28Z"
          fill="rgba(240, 215, 154, 0.56)"
          stroke="#f0d79a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M130 92c11-7 15-19 9-28-9 3-14 13-9 28Z"
          fill="rgba(240, 215, 154, 0.56)"
          stroke="#f0d79a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="130" cy="64" r="5.5" fill="#fff6db" />
        <path d="M130 48l1.9 5.3 5.3 1.9-5.3 1.9L130 62l-1.9-4.9-5.3-1.9 5.3-1.9L130 48Z" fill="#fff3cf" opacity="0.88" />
        {/* Floating stardust specks */}
        <circle cx="80" cy="68" r="2.2" fill="#f0d79a" opacity="0.85" />
        <circle cx="182" cy="62" r="2" fill="#a6e3c9" opacity="0.9" />
        <circle cx="96" cy="48" r="1.4" fill="#d4f6e8" opacity="0.8" />
        <circle cx="164" cy="46" r="1.6" fill="#f0d79a" opacity="0.75" />
      </g>
    </svg>
  );
}

/** 霧林節點卡片頂部獨立插畫區（280×126 手繪感夜幕剪影） */
export function NodeIllustration({
  type,
  className = '',
}: {
  type: NodeType;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 280 126"
      preserveAspectRatio="xMidYMid slice"
      className={`w-full h-30 block ${className}`}
      fill="none"
      aria-hidden="true"
    >
      {type === 'safe_harvest' && (
        <>
          <rect width="280" height="126" fill="#102124" />
          <ellipse cx="140" cy="24" rx="115" ry="52" fill="rgba(111,181,166,0.16)" />
          <circle cx="222" cy="30" r="14" fill="rgba(240,215,154,0.18)" />
          <circle cx="222" cy="30" r="8" fill="#f0d79a" opacity="0.6" />
          {/* Gentle moss ridges */}
          <path d="M0 84 Q70 62 140 78 T280 70 L280 126 L0 126 Z" fill="#152b2b" />
          <path d="M0 98 Q85 82 175 94 T280 86 L280 126 L0 126 Z" fill="#1a3431" />
          {/* Lush tea bushes with glowing sprouts */}
          <g>
            <path d="M90 100V68M90 78c-12-2-19-10-19-19 10 0 18 7 19 19ZM90 72c12-2 18-9 18-17-9.5 0-17 6.5-18 17Z" fill="rgba(111,181,166,0.48)" stroke="#9ed7c9" strokeWidth="1.6" strokeLinejoin="round" />
            <circle cx="90" cy="56" r="2.8" fill="#f0d79a" />
            <path d="M168 104V58M168 74c-15-2-24-12-24-22 13 0 22.5 8.5 24 22ZM168 68c15-2 23-11 23-21-12 0-21.5 8-23 21Z" fill="rgba(166,227,201,0.46)" stroke="#c2f4e2" strokeWidth="1.7" strokeLinejoin="round" />
            <circle cx="168" cy="44" r="3.4" fill="#fff2cf" />
            <circle cx="128" cy="50" r="1.6" fill="#a6e3c9" opacity="0.85" />
            <circle cx="204" cy="58" r="1.4" fill="#f0d79a" opacity="0.75" />
          </g>
          <path d="M22 88c38-6 78-4 114 4" stroke="#9ed7c9" strokeWidth="1" opacity="0.24" strokeLinecap="round" />
        </>
      )}

      {type === 'risky_sprout' && (
        <>
          <rect width="280" height="126" fill="#1c181d" />
          <ellipse cx="148" cy="36" rx="110" ry="50" fill="rgba(207,124,102,0.18)" />
          {/* Jagged misty cliffs */}
          <path d="M0 126 L0 86 L68 58 L112 78 L168 42 L212 66 L280 48 L280 126 Z" fill="#231f24" />
          <path d="M0 126 L0 100 L85 82 L145 96 L218 72 L280 92 L280 126 Z" fill="#1b1a1f" />
          {/* Swirling miasma ribbons */}
          <path d="M12 92c34-10 68 8 106-2s76-12 118 0 28-2 42-6" stroke="#d8927c" strokeWidth="2.2" strokeLinecap="round" opacity="0.52" />
          <path d="M0 106c44-8 84 6 130-2s94-8 150 2" stroke="#cf7c66" strokeWidth="1.6" strokeLinecap="round" opacity="0.4" />
          {/* Luminous rare moon-bud perched on peak */}
          <circle cx="168" cy="34" r="24" fill="rgba(240,215,154,0.16)" />
          <path d="M168 46V26" stroke="#f0d79a" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M168 13c6.5 5 10.2 11.5 10.2 17.5 0 6-4.2 10.2-10.2 12-6-1.8-10.2-6-10.2-12 0-6 3.7-12.5 10.2-17.5Z"
            fill="rgba(240,215,154,0.48)"
            stroke="#fff0c8"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="168" cy="24" r="2.8" fill="#fff8e0" />
          <circle cx="118" cy="40" r="1.6" fill="#e8a895" opacity="0.7" />
          <circle cx="212" cy="32" r="1.5" fill="#f0d79a" opacity="0.8" />
        </>
      )}

      {type === 'mist_spirit' && (
        <>
          <rect width="280" height="126" fill="#121e25" />
          <ellipse cx="142" cy="60" rx="90" ry="52" fill="rgba(240,215,154,0.14)" />
          {/* Bamboo silhouettes */}
          <g stroke="#243c41" strokeWidth="6" strokeLinecap="round" opacity="0.75">
            <path d="M36 126 L44 0" />
            <path d="M74 126 L68 0" />
            <path d="M214 126 L220 0" />
            <path d="M248 126 L238 0" />
          </g>
          {/* Floating lantern spirit */}
          <g className="animate-float">
            <circle cx="142" cy="58" r="34" fill="rgba(240,215,154,0.18)" />
            <path d="M142 20v16" stroke="#d9b46a" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.65" />
            <rect x="124" y="36" width="36" height="42" rx="16" fill="rgba(240,215,154,0.34)" stroke="#f0d79a" strokeWidth="1.7" />
            <path d="M130 36h24M132 78h20" stroke="#d9b46a" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="135" cy="56" r="2.2" fill="#fff8e0" />
            <circle cx="149" cy="56" r="2.2" fill="#fff8e0" />
            <path d="M137 64c3 2.6 7 2.6 10 0" stroke="#fff3d2" strokeWidth="1.4" strokeLinecap="round" />
          </g>
          <path d="M0 104c60-8 118 8 182-2s76-6 98 0 L280 126 L0 126 Z" fill="#182c31" opacity="0.85" />
          <circle cx="102" cy="44" r="2" fill="#a6e3c9" opacity="0.8" />
          <circle cx="186" cy="48" r="1.8" fill="#f0d79a" opacity="0.85" />
        </>
      )}

      {type === 'dew_spring' && (
        <>
          <rect width="280" height="126" fill="#0f1f29" />
          <ellipse cx="140" cy="68" rx="115" ry="48" fill="rgba(137,203,218,0.16)" />
          {/* Moon reflection */}
          <circle cx="140" cy="24" r="12" fill="#eaf6f8" opacity="0.72" />
          {/* Pool basin */}
          <path d="M0 78 Q70 70 140 76 T280 72 L280 126 L0 126 Z" fill="#142d3b" />
          <ellipse cx="140" cy="94" rx="88" ry="20" fill="rgba(137,203,218,0.22)" stroke="#7cc2d1" strokeWidth="1.3" />
          <ellipse cx="140" cy="94" rx="52" ry="11" stroke="#b6e7f0" strokeWidth="1.1" opacity="0.6" />
          <ellipse cx="140" cy="94" rx="22" ry="4.5" stroke="#def7fb" strokeWidth="1.2" opacity="0.85" />
          {/* Falling luminous dew drop */}
          <path
            d="M140 38c7 9.5 11.5 15.5 11.5 21.5a11.5 11.5 0 0 1-23 0c0-6 4.5-12 11.5-21.5Z"
            fill="rgba(155,222,235,0.42)"
            stroke="#c6f1f8"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="136" cy="59" r="2.2" fill="#effdff" opacity="0.85" />
          {/* Stones flanking spring */}
          <ellipse cx="44" cy="84" rx="28" ry="12" fill="#1d2f35" />
          <ellipse cx="238" cy="86" rx="30" ry="13" fill="#1b2d33" />
        </>
      )}

      {type === 'rest_point' && (
        <>
          <rect width="280" height="126" fill="#141e22" />
          <ellipse cx="140" cy="70" rx="108" ry="50" fill="rgba(217,180,106,0.16)" />
          {/* Quiet stone path */}
          <path d="M0 100 Q80 90 160 96 T280 94 L280 126 L0 126 Z" fill="#1d2626" />
          {/* Eastern stone lantern */}
          <g>
            <path d="M104 42h72l-14-18h-44l-14 18Z" fill="#28312f" stroke="#d9b46a" strokeWidth="1.4" strokeLinejoin="round" />
            <rect x="122" y="42" width="36" height="32" rx="3" fill="rgba(240,215,154,0.3)" stroke="#f0d79a" strokeWidth="1.5" />
            <circle cx="140" cy="58" r="28" fill="rgba(240,215,154,0.18)" />
            <rect x="128" y="74" width="24" height="22" fill="#25302f" stroke="#6d7868" strokeWidth="1.2" />
            <rect x="114" y="96" width="52" height="10" rx="3" fill="#2d3837" stroke="#5d685c" strokeWidth="1.2" />
            {/* Lattice window */}
            <path d="M140 42v32M122 58h36" stroke="#b09255" strokeWidth="1.2" opacity="0.7" />
          </g>
          {/* Floating warm sparks */}
          <circle cx="96" cy="58" r="1.8" fill="#f0d79a" opacity="0.8" />
          <circle cx="188" cy="52" r="1.6" fill="#a6e3c9" opacity="0.75" />
          <circle cx="198" cy="70" r="1.3" fill="#f0d79a" opacity="0.65" />
        </>
      )}

      {type === 'ancient_tree' && (
        <>
          <rect width="280" height="126" fill="#101d21" />
          <ellipse cx="140" cy="48" rx="112" ry="52" fill="rgba(166,227,201,0.16)" />
          {/* Hilltop ground */}
          <path d="M0 102 Q70 84 140 94 T280 90 L280 126 L0 126 Z" fill="#162926" />
          {/* Gnarled trunk */}
          <path d="M132 104 C132 82, 128 66, 140 50 C150 66, 150 82, 148 104 Z" fill="#3b3428" stroke="#d9b46a" strokeWidth="1.3" />
          <path d="M138 66 C122 56, 108 52, 92 50 M143 62 C162 50, 178 46, 194 48" stroke="#c8a868" strokeWidth="2.4" strokeLinecap="round" />
          {/* Glowing starlit canopy */}
          <circle cx="140" cy="36" r="28" fill="rgba(111,181,166,0.34)" stroke="#a6e3c9" strokeWidth="1.4" />
          <circle cx="96" cy="46" r="22" fill="rgba(166,227,201,0.28)" stroke="#9ed7c9" strokeWidth="1.3" />
          <circle cx="186" cy="44" r="24" fill="rgba(240,215,154,0.24)" stroke="#f0d79a" strokeWidth="1.3" />
          {/* Hanging fireflies / star-buds */}
          <circle cx="102" cy="64" r="2.2" fill="#f0d79a" />
          <circle cx="140" cy="32" r="3" fill="#fff5d6" />
          <circle cx="176" cy="58" r="2.2" fill="#a6e3c9" />
          <circle cx="122" cy="44" r="1.8" fill="#d8f8ec" />
          <circle cx="160" cy="30" r="1.8" fill="#f0d79a" />
        </>
      )}
    </svg>
  );
}

/** 茶湯顏色預覽（依配方與當前月相動態變化茶色、杯釉與光暈） */
const TEA_PALETTES: Record<
  string,
  { liquor: string; highlight: string; cup: string; rim: string; glow: string; steam: string }
> = {
  clear_star_tea: {
    liquor: '#7ec4a8',
    highlight: '#c8f2e0',
    cup: '#1f3237',
    rim: '#82cbb8',
    glow: 'rgba(130, 203, 184, 0.22)',
    steam: '#c9e8df',
  },
  mist_celadon_tea: {
    liquor: '#59a6a8',
    highlight: '#bdeaf0',
    cup: '#1a2f36',
    rim: '#79c2cf',
    glow: 'rgba(121, 194, 207, 0.24)',
    steam: '#c4e6ee',
  },
  full_moon_glazed_dew: {
    liquor: '#dfd09d',
    highlight: '#fff6da',
    cup: '#253138',
    rim: '#f0d79a',
    glow: 'rgba(240, 215, 154, 0.3)',
    steam: '#f6e7bd',
  },
  star_river_heritage: {
    liquor: '#c89b54',
    highlight: '#ffe8a8',
    cup: '#1d2433',
    rim: '#e8c474',
    glow: 'rgba(217, 180, 106, 0.34)',
    steam: '#f4dfad',
  },
};

export function TeaCupPreviewSvg({
  recipeId,
  moonPhase,
  isAffinity = false,
  size = 86,
  locked = false,
}: {
  recipeId: string;
  moonPhase: MoonPhaseId;
  isAffinity?: boolean;
  size?: number;
  locked?: boolean;
}) {
  const palette = TEA_PALETTES[recipeId] ?? TEA_PALETTES.clear_star_tea;
  const moonAura =
    moonPhase === 'full_moon'
      ? 'rgba(247, 232, 194, 0.22)'
      : moonPhase === 'crescent_moon'
        ? 'rgba(217, 180, 106, 0.16)'
        : 'rgba(111, 181, 166, 0.16)';

  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
      {/* Glow halo reflecting tea color + moon resonance */}
      {!locked && (
        <g className={isAffinity ? 'animate-breathe-glow' : ''} style={{ transformOrigin: '48px 50px' }}>
          <circle cx="48" cy="50" r="38" fill={isAffinity ? moonAura : palette.glow} />
          {isAffinity && <circle cx="48" cy="50" r="29" fill={palette.glow} />}
        </g>
      )}

      {/* Animated steam ribbons */}
      {!locked && (
        <>
          <path d="M36 32c-3-5 3-9 0-15" stroke={palette.steam} strokeWidth="1.7" strokeLinecap="round" className="animate-steam" />
          <path
            d="M48 30c-3.5-5.5 3.5-10 0-16.5"
            stroke={isAffinity ? '#fff2cc' : palette.steam}
            strokeWidth="1.8"
            strokeLinecap="round"
            className="animate-steam"
            style={{ animationDelay: '0.65s' }}
          />
          <path
            d="M60 32c-3-5 3-9 0-15"
            stroke={palette.steam}
            strokeWidth="1.6"
            strokeLinecap="round"
            className="animate-steam"
            style={{ animationDelay: '1.3s' }}
          />
        </>
      )}

      {/* Ceramic saucer */}
      <ellipse cx="48" cy="76" rx="34" ry="7" fill="#131e24" stroke={locked ? '#324248' : palette.rim} strokeWidth="1.3" opacity="0.9" />

      {/* Cup body */}
      <path
        d="M21 44h54c0 17-10 27-27 27S21 61 21 44Z"
        fill={locked ? '#182126' : palette.cup}
        stroke={locked ? '#3e4e54' : palette.rim}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Delicate brushwork on cup */}
      {!locked && (
        <path d="M31 58c10 3 24 3 34 0" stroke={palette.rim} strokeWidth="1" strokeLinecap="round" opacity="0.45" />
      )}

      {/* Tea liquor top surface */}
      <ellipse
        cx="48"
        cy="44"
        rx="27"
        ry="7"
        fill={locked ? '#232e33' : palette.liquor}
        opacity={locked ? 0.6 : 0.92}
      />
      {/* Light reflection crescent inside cup */}
      {!locked && (
        <>
          <ellipse cx="42" cy="43" rx="13" ry="2.6" fill={palette.highlight} opacity="0.52" />
          <ellipse cx="48" cy="44" rx="27" ry="7" stroke={palette.highlight} strokeWidth="1.1" opacity="0.7" />
        </>
      )}
      {isAffinity && !locked && (
        <>
          <circle cx="24" cy="30" r="2" fill="#fff2cc" opacity="0.9" />
          <circle cx="74" cy="33" r="1.7" fill="#a6e3c9" opacity="0.9" />
        </>
      )}
    </svg>
  );
}
