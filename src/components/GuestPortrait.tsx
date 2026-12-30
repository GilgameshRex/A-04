import { useId } from 'react';
import type { GuestId, GuestMood } from '../gameConfig';

interface GuestPortraitProps {
  guestId: GuestId;
  mood?: GuestMood;
  /** 未解鎖剪影模式 */
  silhouette?: boolean;
  /** 已見未解鎖的淡色描邊模式 */
  seenOnly?: boolean;
  /** 底部漸層融入背景色 */
  fadeColor?: string;
  className?: string;
}

const MOOD_GLOW: Record<GuestMood, { outer: string; inner: string; spark: string }> = {
  calm: {
    outer: 'rgba(111, 181, 166, 0.22)',
    inner: 'rgba(166, 227, 201, 0.16)',
    spark: '#a6e3c9',
  },
  curious: {
    outer: 'rgba(217, 180, 106, 0.24)',
    inner: 'rgba(240, 215, 154, 0.18)',
    spark: '#f0d79a',
  },
  moved: {
    outer: 'rgba(232, 168, 149, 0.26)',
    inner: 'rgba(245, 215, 168, 0.22)',
    spark: '#f7d8b5',
  },
  wary: {
    outer: 'rgba(118, 165, 194, 0.24)',
    inner: 'rgba(166, 206, 224, 0.15)',
    spark: '#a6d2e8',
  },
};

/** 依情緒動態繪製眉毛、眼神與嘴角 */
function FacialExpression({
  mood,
  isVeiled = false,
}: {
  mood: GuestMood;
  isVeiled?: boolean;
}) {
  if (isVeiled) {
    // 無名霧客：透過薄紗透出的微光眼眸
    return (
      <g>
        {mood === 'moved' ? (
          <>
            <path d="M104 114c4-4 8-4 12 0" stroke="#fff4d6" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M126 114c4-4 8-4 12 0" stroke="#fff4d6" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="101" cy="122" r="3.5" fill="#f0d79a" opacity="0.32" />
            <circle cx="141" cy="122" r="3.5" fill="#f0d79a" opacity="0.32" />
          </>
        ) : mood === 'wary' ? (
          <>
            <path d="M103 113l11 2" stroke="#b9e2f0" strokeWidth="2" strokeLinecap="round" />
            <path d="M139 113l-11 2" stroke="#b9e2f0" strokeWidth="2" strokeLinecap="round" />
            <circle cx="110" cy="116" r="2.2" fill="#d9f4ff" />
            <circle cx="132" cy="116" r="2.2" fill="#d9f4ff" />
          </>
        ) : mood === 'curious' ? (
          <>
            <ellipse cx="109" cy="114" rx="2.8" ry="3.4" fill="#fff0c8" />
            <ellipse cx="133" cy="114" rx="2.8" ry="3.4" fill="#fff0c8" />
          </>
        ) : (
          <>
            <circle cx="109" cy="114" r="2.4" fill="#d8f7ea" />
            <circle cx="133" cy="114" r="2.4" fill="#d8f7ea" />
          </>
        )}
      </g>
    );
  }

  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* Eyebrows */}
      {mood === 'calm' && (
        <path d="M98 103c5-2 10-2 14 0M128 103c4-2 9-2 14 0" stroke="#2c3336" strokeWidth="1.8" />
      )}
      {mood === 'curious' && (
        <path d="M98 101c5-3 10-3 14-1M128 99c5-4 10-3 14-1" stroke="#2c3336" strokeWidth="1.8" />
      )}
      {mood === 'moved' && (
        <path d="M98 104c4-3 10-2 14 1M128 105c4-3 10-4 14-1" stroke="#2c3336" strokeWidth="1.8" />
      )}
      {mood === 'wary' && (
        <path d="M98 101c5 1 10 2 14 3M128 104c4-1 9-2 14-3" stroke="#2c3336" strokeWidth="1.9" />
      )}

      {/* Eyes */}
      {mood === 'moved' ? (
        <>
          <path d="M99 114c4-4 8-4 12 0" stroke="#252c2f" strokeWidth="2.1" />
          <path d="M129 114c4-4 8-4 12 0" stroke="#252c2f" strokeWidth="2.1" />
          <circle cx="96" cy="122" r="5" fill="#e89a87" opacity="0.28" />
          <circle cx="144" cy="122" r="5" fill="#e89a87" opacity="0.28" />
        </>
      ) : mood === 'wary' ? (
        <>
          <path d="M99 113h12M129 113h12" stroke="#252c2f" strokeWidth="2" />
          <circle cx="106" cy="115" r="2.2" fill="#252c2f" />
          <circle cx="136" cy="115" r="2.2" fill="#252c2f" />
        </>
      ) : mood === 'curious' ? (
        <>
          <ellipse cx="105" cy="113" rx="3.2" ry="4" fill="#252c2f" />
          <ellipse cx="135" cy="113" rx="3.2" ry="4" fill="#252c2f" />
          <circle cx="106.2" cy="111.5" r="1.2" fill="#f7f0df" />
          <circle cx="136.2" cy="111.5" r="1.2" fill="#f7f0df" />
        </>
      ) : (
        <>
          <ellipse cx="105" cy="113" rx="2.9" ry="3.2" fill="#252c2f" />
          <ellipse cx="135" cy="113" rx="2.9" ry="3.2" fill="#252c2f" />
          <circle cx="106" cy="111.8" r="1" fill="#f7f0df" />
          <circle cx="136" cy="111.8" r="1" fill="#f7f0df" />
        </>
      )}

      {/* Subtle nose line */}
      <path d="M120 116l-1.2 9" stroke="#bfa791" strokeWidth="1.2" opacity="0.65" />

      {/* Mouth */}
      {mood === 'calm' && (
        <path d="M113 135c4 2.5 10 2.5 14 0" stroke="#997468" strokeWidth="1.6" />
      )}
      {mood === 'curious' && (
        <ellipse cx="120" cy="136" rx="2.8" ry="2.6" fill="#a67e72" opacity="0.85" />
      )}
      {mood === 'moved' && (
        <path d="M111 134c5 5 13 5 18 0" stroke="#a66f62" strokeWidth="1.8" />
      )}
      {mood === 'wary' && (
        <path d="M114 136h12" stroke="#8f7268" strokeWidth="1.6" />
      )}
    </g>
  );
}

/**
 * 模組化顧客半身立繪元件（viewBox="0 0 240 280"）
 * 支援 3 位常客 + 1 位隱藏霧客、4 種情緒（calm / curious / moved / wary）與剪影/淡色模式。
 */
export function GuestPortrait({
  guestId,
  mood = 'calm',
  silhouette = false,
  seenOnly = false,
  fadeColor = '#121e25',
  className = '',
}: GuestPortraitProps) {
  const uid = useId().replace(/:/g, '');
  const glow = MOOD_GLOW[mood];
  const isMasked = silhouette || seenOnly;

  return (
    <svg
      viewBox="0 0 240 280"
      className={`block w-full h-auto select-none ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`fade-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fadeColor} stopOpacity="0" />
          <stop offset="68%" stopColor={fadeColor} stopOpacity="0.45" />
          <stop offset="100%" stopColor={fadeColor} stopOpacity="1" />
        </linearGradient>
        <radialGradient id={`halo-${uid}`} cx="0.5" cy="0.42" r="0.48">
          <stop offset="0%" stopColor={isMasked ? 'rgba(130,155,165,0.12)' : glow.outer} />
          <stop offset="55%" stopColor={isMasked ? 'rgba(90,115,125,0.04)' : glow.inner} />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>

      {/* Atmospheric mood halo behind head & shoulders */}
      <circle cx="120" cy="122" r="106" fill={`url(#halo-${uid})`} />

      {/* Decorative mood sparkles when moved or curious */}
      {!isMasked && mood === 'moved' && (
        <g fill={glow.spark} opacity="0.85">
          <path d="M58 88l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" />
          <path d="M184 74l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6 1.6-4Z" />
          <circle cx="176" cy="132" r="2.2" />
        </g>
      )}
      {!isMasked && mood === 'curious' && (
        <g fill={glow.spark} opacity="0.72">
          <circle cx="64" cy="96" r="2.5" />
          <circle cx="178" cy="92" r="2" />
        </g>
      )}

      {/* Character group (rendered as silhouette if locked) */}
      <g
        style={
          silhouette
            ? { filter: 'brightness(0.16) saturate(0)', opacity: 0.72 }
            : seenOnly
              ? { filter: 'brightness(0.45) saturate(0.25)', opacity: 0.75 }
              : undefined
        }
      >
        {/* ---------- 1. 沉硯（夜間抄書人） ---------- */}
        {guestId === 'chen_yan' && (
          <g>
            {/* Back hair */}
            <path d="M78 120c0-38 20-62 42-62s42 24 42 62l4 56H74l4-56Z" fill="#1e2730" />
            {/* Scholar robe */}
            <path d="M44 280c4-58 24-96 52-108h48c28 12 48 50 52 108H44Z" fill="#21313d" stroke="#536e7a" strokeWidth="1.4" />
            {/* Layered inner collar */}
            <path d="M96 172l24 44 24-44" fill="#d8d1c1" opacity="0.9" />
            <path d="M92 172l28 54 28-54" stroke="#d9b46a" strokeWidth="1.8" opacity="0.75" />
            {/* Shoulder cloak */}
            <path d="M56 206c18-24 38-34 64-34s46 10 64 34" stroke="#6f909c" strokeWidth="1.5" opacity="0.6" />
            {/* Neck */}
            <rect x="109" y="148" width="22" height="30" rx="8" fill="#e6d2be" />
            {/* Face */}
            <path d="M84 114c0-26 16-42 36-42s36 16 36 42c0 24-16 42-36 42s-36-18-36-42Z" fill="#eedcc8" />
            {/* Hair bun & jade hairpin */}
            <circle cx="120" cy="54" r="16" fill="#1b242c" />
            <line x1="92" y1="54" x2="152" y2="54" stroke="#6fb5a6" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="152" cy="54" r="3.4" fill="#d9b46a" />
            {/* Front bangs */}
            <path d="M84 112c2-24 14-42 36-42s34 18 36 42c-8-14-18-22-36-22s-28 8-36 22Z" fill="#1e2730" />
            <path d="M84 110c-2 20 0 36 4 46M156 110c2 20 0 36-4 46" stroke="#1e2730" strokeWidth="6" strokeLinecap="round" />
            {!isMasked && <FacialExpression mood={mood} />}
          </g>
        )}

        {/* ---------- 2. 疏影（採藥畫師） ---------- */}
        {guestId === 'su_ying' && (
          <g>
            {/* Flowing braid */}
            <path d="M150 132c14 24 16 56 8 92" stroke="#22302e" strokeWidth="14" strokeLinecap="round" />
            <circle cx="157" cy="212" r="5" fill="#d9b46a" />
            {/* Bamboo scroll cylinder behind shoulder */}
            <rect x="158" y="138" width="18" height="76" rx="6" transform="rotate(14 158 138)" fill="#3b5e54" stroke="#8fd8be" strokeWidth="1.2" />
            {/* Celadon coat */}
            <path d="M44 280c5-58 24-96 52-108h48c28 12 47 50 52 108H44Z" fill="#23413d" stroke="#6fb5a6" strokeWidth="1.4" />
            {/* Warm linen scarf */}
            <path d="M84 176c14 18 58 18 72 0 10 10 16 26 14 44-22-14-78-14-100 0-2-18 4-34 14-44Z" fill="#cfc6b2" stroke="#a89e8a" strokeWidth="1.2" />
            {/* Neck */}
            <rect x="109" y="148" width="22" height="30" rx="8" fill="#ebd6c3" />
            {/* Face */}
            <path d="M85 114c0-25 16-40 35-40s35 15 35 40c0 24-15 41-35 41s-35-17-35-41Z" fill="#f2dfd0" />
            {/* Soft dark hair & leaf hairpin */}
            <path d="M82 114c-2-30 16-50 38-50s40 20 38 50c-8-18-20-26-38-26s-30 8-38 26Z" fill="#212d2c" />
            <path d="M96 74c-8-4-14-10-14-18 8 1 14 7 14 18Z" fill="#6fb5a6" stroke="#c8f2e0" strokeWidth="1.2" />
            <circle cx="96" cy="74" r="2.6" fill="#f0d79a" />
            <path d="M86 112c-4 18-4 32 0 46M154 112c4 18 4 32 0 46" stroke="#212d2c" strokeWidth="6.5" strokeLinecap="round" />
            {!isMasked && <FacialExpression mood={mood} />}
          </g>
        )}

        {/* ---------- 3. 孤鶴（守燈渡客） ---------- */}
        {guestId === 'gu_he' && (
          <g>
            {/* Dark indigo cloak */}
            <path d="M36 280c6-62 28-100 58-112h52c30 12 52 50 58 112H36Z" fill="#18222e" stroke="#6c7e8c" strokeWidth="1.4" />
            {/* Gold-embroidered scarf */}
            <path d="M88 172h64l-14 48h-36l-14-48Z" fill="#2a353d" stroke="#d9b46a" strokeWidth="1.4" />
            {/* Neck */}
            <rect x="109" y="148" width="22" height="30" rx="8" fill="#dfc8b2" />
            {/* Face */}
            <path d="M85 114c0-25 16-40 35-40s35 15 35 40c0 24-15 41-35 41s-35-17-35-41Z" fill="#e8d3be" />
            {/* Silver-tinted side hair */}
            <path d="M84 112c-2 20-2 36 4 46M156 112c2 20 2 36-4 46" stroke="#9aa8ae" strokeWidth="6" strokeLinecap="round" />
            {!isMasked && <FacialExpression mood={mood} />}
            {/* Iconic woven bamboo hat (斗笠) */}
            <path d="M18 106 L120 42 L222 106 Q120 120 18 106 Z" fill="#3a3327" stroke="#d9b46a" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M46 98L120 46l74 52M82 104L120 46l38 58" stroke="#c8a868" strokeWidth="0.9" opacity="0.5" />
            <path d="M22 106 Q120 121 218 106" stroke="#f0d79a" strokeWidth="1.2" opacity="0.65" />
            {/* Hanging silk tassel from brim */}
            <path d="M202 108v34" stroke="#d9b46a" strokeWidth="1.4" />
            <circle cx="202" cy="144" r="3" fill="#f0d79a" />
          </g>
        )}

        {/* ---------- 4. 無名霧客（隱藏霧客） ---------- */}
        {guestId === 'mist_traveler' && (
          <g>
            {/* Ethereal flowing mist mantle */}
            <path d="M38 280c8-64 28-104 56-116h52c28 12 48 52 56 116H38Z" fill="#182b33" stroke="#9ed7c9" strokeWidth="1.4" />
            {/* Outer veiled hood */}
            <path d="M68 158c0-66 22-104 52-104s52 38 52 104l10 26H58l10-26Z" fill="#1e363e" stroke="#a6e3c9" strokeWidth="1.5" />
            {/* Inner shadowed face recess */}
            <ellipse cx="120" cy="120" rx="34" ry="38" fill="#0d171c" />
            {/* Luminous mist scarf & moon emblem */}
            <path d="M84 166c24 14 48 14 72 0 12 22 14 46 8 76-26-14-62-14-88 0-6-30-4-54 8-76Z" fill="#294850" stroke="#f0d79a" strokeWidth="1.2" />
            <path d="M120 184l4 10 10 4-10 4-4 10-4-10-10-4 10-4 4-10Z" fill="#f0d79a" opacity="0.88" />
            {/* Translucent gauze veil draping across forehead */}
            <path d="M86 102c22-10 46-10 68 0l-4 32c-20 8-40 8-60 0l-4-32Z" fill="rgba(166,227,201,0.14)" stroke="#aef0d7" strokeWidth="1" opacity="0.7" />
            {!isMasked && <FacialExpression mood={mood} isVeiled />}
          </g>
        )}
      </g>

      {/* Question mark glyph when strictly locked silhouette */}
      {silhouette && (
        <text
          x="120"
          y="148"
          textAnchor="middle"
          fill="#89a2aa"
          fontSize="38"
          fontFamily="var(--font-serif-tc)"
          opacity="0.75"
        >
          ？
        </text>
      )}

      {/* Seamless bottom blend into teahouse panel background */}
      <rect x="0" y="182" width="240" height="98" fill={`url(#fade-${uid})`} />
    </svg>
  );
}
