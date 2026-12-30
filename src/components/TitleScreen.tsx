import { X, BookOpen } from 'lucide-react';
import { MoonPhaseId } from '../gameConfig';
import { MoonIcon } from './Icons';
import { HeroStarSproutSvg } from './Artwork';

interface TitleScreenProps {
  hasExistingSave: boolean;
  day: number;
  moonPhase: MoonPhaseId;
  moonName: string;
  onStart: () => void;
  onOpenGuide: () => void;
}

export function TitleScreen({
  hasExistingSave,
  day,
  moonPhase,
  moonName,
  onStart,
  onOpenGuide,
}: TitleScreenProps) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden teahouse-backdrop flex flex-col items-center justify-center px-6 py-10">
      {/* Subtle rice-paper grain overlay */}
      <div className="pointer-events-none fixed inset-0 washi-grain opacity-75" aria-hidden="true" />

      {/* Top-right quick close button back to game */}
      <button
        type="button"
        onClick={onStart}
        aria-label="關閉封面進入遊戲"
        title="回到遊戲"
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#121e25]/80 border border-[#2d434c] text-xs text-[#b9c8cc] hover:text-[#f3eddf] hover:border-[#d9b46a] transition-colors cursor-pointer whitespace-nowrap"
      >
        <X size={15} />
        <span className="hidden sm:inline">回到遊戲</span>
      </button>

      {/* Atmospheric starlit courtyard SVG backdrop */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none fixed inset-0 h-full w-full"
        aria-hidden="true"
      >
        {/* Distant star field */}
        <g fill="#efe9dc" opacity="0.5">
          <circle cx="130" cy="110" r="1.4" />
          <circle cx="290" cy="70" r="1.1" />
          <circle cx="430" cy="145" r="1.7" fill="#a6e3c9" />
          <circle cx="620" cy="88" r="1.1" />
          <circle cx="880" cy="120" r="1.5" fill="#f0d79a" />
          <circle cx="1060" cy="76" r="1.2" />
          <circle cx="1220" cy="165" r="1.8" />
          <circle cx="1340" cy="95" r="1.1" />
          <circle cx="210" cy="260" r="1.2" fill="#f0d79a" />
          <circle cx="1180" cy="275" r="1.3" fill="#a6e3c9" />
          <circle cx="520" cy="230" r="1" fill="#efe9dc" />
          <circle cx="960" cy="210" r="1.2" fill="#a6e3c9" />
        </g>

        {/* Soft lantern ambient wash (left eave) */}
        <g className="animate-lantern-glow" style={{ transformOrigin: '310px 710px' }}>
          <circle cx="310" cy="710" r="150" fill="rgba(217, 180, 106, 0.09)" />
          <circle cx="310" cy="710" r="68" fill="rgba(240, 215, 154, 0.14)" />
        </g>

        {/* Distant ink-green mountain silhouettes */}
        <path
          d="M0 640 C220 530, 440 580, 680 510 C920 440, 1180 560, 1440 480 L1440 900 L0 900 Z"
          fill="#0d1b20"
        />
        <path
          d="M0 712 C280 612, 520 692, 820 622 C1100 558, 1290 662, 1440 612 L1440 900 L0 900 Z"
          fill="#102124"
        />

        {/* Drifting mist layer */}
        <g className="animate-mist-drift">
          <ellipse cx="420" cy="645" rx="480" ry="64" fill="rgba(154,212,199,0.08)" />
          <ellipse cx="1040" cy="595" rx="520" ry="56" fill="rgba(240,215,154,0.06)" />
        </g>

        {/* Minimalist Eastern teahouse eave & lantern (bottom-left) */}
        <g opacity="0.95">
          <path d="M-20 712 L250 658 L355 668 L385 684 L-20 742 Z" fill="#081014" />
          <path d="M160 688 V900 M276 680 V900" stroke="#081014" strokeWidth="14" />
          <line x1="310" y1="674" x2="310" y2="696" stroke="#6d5d3f" strokeWidth="2" />
          <rect x="296" y="696" width="28" height="36" rx="11" fill="#e5c172" opacity="0.92" />
          <rect x="302" y="693" width="16" height="4" fill="#2a241b" />
          <rect x="302" y="732" width="16" height="4" fill="#2a241b" />
          <path d="M310 696v36" stroke="#f7e8c2" strokeWidth="1" opacity="0.5" />
        </g>

        {/* Delicate glowing sprouts (bottom-right) */}
        <g stroke="#294846" strokeWidth="2.4" strokeLinecap="round" opacity="0.72">
          <path d="M1240 900 C1238 820, 1265 775, 1300 755" />
          <path d="M1320 900 C1325 830, 1360 788, 1395 775" />
          <circle cx="1300" cy="755" r="4.5" fill="#a6e3c9" stroke="none" opacity="0.85" />
          <circle cx="1395" cy="775" r="3.8" fill="#f0d79a" stroke="none" opacity="0.75" />
        </g>
      </svg>

      {/* Main title card frame */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-xl w-full animate-soft-in px-4 sm:px-8 py-6">
        {/* Hero Star-Sprout illustration */}
        <div className="mb-2">
          <HeroStarSproutSvg moonPhase={moonPhase} />
        </div>

        {/* Title lockup */}
        <h1 className="font-display text-4xl sm:text-6xl font-semibold tracking-[0.22em] text-[#f6f0e2] pl-[0.22em]">
          星芽茶屋
        </h1>
        <p className="mt-2.5 text-xs sm:text-sm tracking-[0.18em] text-[#d9b46a] font-display">
          月色入茶 · 霧林採芽
        </p>

        <p className="mt-4 text-sm sm:text-base text-[#b5c5c9] leading-relaxed max-w-md">
          於後院澆露養芽，踏入五步霧林採摘稀葉，再回屋迎著月相為夜行旅人沏上一盞暖茶。
        </p>

        {hasExistingSave && (
          <div className="mt-5 flex items-center gap-2.5 text-xs text-[#d6dfe0]">
            <MoonIcon phase={moonPhase} size={20} />
            <span className="tabular-nums">第 {day} 天</span>
            <span aria-hidden="true" className="text-[#566c73]">·</span>
            <span>目前月相：{moonName}</span>
          </div>
        )}

        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={onStart}
            className="w-full sm:w-auto px-10 py-3.5 rounded-lg bg-[#d9b46a] text-[#11181c] font-semibold text-base tracking-[0.12em] hover:bg-[#f0d79a] active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#f0d79a]"
          >
            {hasExistingSave ? '繼續經營' : '進入茶屋'}
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-[#142229]/85 border border-[#324a54] text-[#e6e0d2] text-sm font-medium hover:border-[#6fb5a6] hover:bg-[#1a2c34] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <BookOpen size={16} />
            說明與設定
          </button>
        </div>

        <p className="mt-8 text-xs text-[#7c9299] tracking-wide whitespace-nowrap">
          滑鼠點擊操作 · 1 / 2 / 3 切換頁籤 · Enter 開始
        </p>
      </div>
    </div>
  );
}
