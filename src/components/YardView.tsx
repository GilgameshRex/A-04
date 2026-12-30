import {
  GAME_CONFIG,
  getCurrentMoon,
  getDerivedStats,
  type GameSaveState,
  type MoonPhaseConfig,
  type MoonPhaseId,
} from '../gameConfig';
import { MoonIcon, ResourceIcon, SproutStageSvg, StatIcon } from './Icons';

const NEXT_MOON_ADVICE: Record<MoonPhaseId, string> = {
  new_moon: '建議預備出門採集，下輪瘴氣侵擾減弱、霧光葉較易入手。',
  crescent_moon: '建議先育成熟苗與茶葉，下輪茶屋茶資 +20% 收益最佳。',
  full_moon: '強烈建議先種滿茶苗並留月魄芽，下輪多收 1 葉且滿月茶雙倍星塵。',
};

interface YardViewProps {
  state: GameSaveState;
  moon: MoonPhaseConfig;
  onPlant: (plotId: number) => void;
  onWater: (plotId: number) => void;
  onHarvest: (plotId: number) => void;
  onClaimDew: () => void;
  onGoExplore: () => void;
}

export function YardView({
  state,
  moon,
  onPlant,
  onWater,
  onHarvest,
  onClaimDew,
  onGoExplore,
}: YardViewProps) {
  const derived = getDerivedStats(state.upgrades, state.equipment);
  const nextMoon = getCurrentMoon(state.moonIndex + 1);
  const growthReq = GAME_CONFIG.STARTING.plotGrowthRequired;
  const baseHarvest = Math.max(1, Math.round(1 * derived.harvestMultiplier));
  const totalPreviewYield = baseHarvest + moon.yardBonusLeaf;
  const dewClaimAmount = GAME_CONFIG.STARTING.morningDewPerCycle + moon.dewRegenBonus;

  return (
    <div className="space-y-6 animate-soft-in">
      {/* Header row with Yard overview & Morning Dew gather */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#243840] pb-5">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#f3eddf] tracking-wide">
            後院星芽田
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#a5b5ba]">
            <span className="inline-flex items-center gap-1.5">
              <MoonIcon phase={moon.id} size={20} />
              {moon.name}加持
            </span>
            <span aria-hidden="true" className="text-[#4a6169]">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <StatIcon id="yield" size={16} />
              每盆收成 {totalPreviewYield} 葉
            </span>
            <span aria-hidden="true" className="text-[#4a6169]">·</span>
            <span className="tabular-nums">收成倍率 ×{derived.harvestMultiplier.toFixed(2)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onClaimDew}
            disabled={state.morningDewClaimed}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ad4c7] ${
              state.morningDewClaimed
                ? 'bg-[#152228] text-[#6d828a] border border-[#22333b] cursor-not-allowed'
                : 'bg-[#1c3239] text-[#c4eef6] border border-[#3e6d7a] hover:bg-[#24414a]'
            }`}
          >
            <ResourceIcon id="dew" size={17} />
            {state.morningDewClaimed ? '本輪已採晨露' : `採集晨露 +${dewClaimAmount}`}
          </button>

          <button
            type="button"
            onClick={onGoExplore}
            className="px-4 py-2.5 rounded-lg bg-[#d9b46a] text-[#11181c] text-sm font-semibold hover:bg-[#f0d79a] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0d79a]"
          >
            前往霧林
          </button>
        </div>
      </div>

      {/* 4 Layered Soil-Terrace Planter Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {state.plots.map((plot, index) => {
          const isReady = plot.planted && plot.growth >= growthReq;
          const canWater = plot.planted && !isReady && state.dew >= 1;
          const progressPct = plot.planted ? Math.min(100, Math.round((plot.growth / Math.max(1, growthReq)) * 100)) : 0;

          return (
            <section
              key={plot.id}
              className={`teahouse-card teahouse-card-interactive relative flex flex-col justify-between rounded-xl overflow-hidden border ${
                isReady
                  ? 'bg-[#182628] border-[#d9b46a] shadow-[0_0_26px_rgba(217,180,106,0.22)]'
                  : 'bg-[#121e25] border-[#263a42]'
              }`}
            >
              {/* Soft golden breathing highlight bar when harvestable */}
              {isReady && (
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#f0d79a] to-transparent animate-breathe-glow"
                  aria-hidden="true"
                />
              )}

              <div>
                {/* Scenic layered soil illustration */}
                <div className="relative p-2.5 pb-0">
                  <SproutStageSvg
                    planted={plot.planted}
                    growth={plot.growth}
                    required={growthReq}
                  />
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-[11px] pointer-events-none">
                    <span className="text-[#a5babd]">第 {index + 1} 號苗圃</span>
                    <span
                      className={`tabular-nums font-semibold ${
                        isReady
                          ? 'text-[#f0d79a]'
                          : plot.planted
                            ? 'text-[#9ed7c9]'
                            : 'text-[#7c9299]'
                      }`}
                    >
                      {!plot.planted ? '空土' : isReady ? '可採收 ★' : `${plot.growth}/${growthReq}`}
                    </span>
                  </div>
                </div>

                {/* Plot body & growth bar */}
                <div className="px-4 pt-3 pb-4">
                  <div className="text-center mb-3">
                    <div className={`font-display text-base ${isReady ? 'text-[#f7e7ba]' : 'text-[#efe9dc]'}`}>
                      {!plot.planted
                        ? '素土空盆'
                        : isReady
                          ? '星芽盛開'
                          : plot.growth === 0
                            ? '初萌嫩芽'
                            : '凝光花苞'}
                    </div>
                    <p className="mt-1 text-xs text-[#8ea2a8] leading-relaxed">
                      {!plot.planted
                        ? '可免費播種星芽茶苗'
                        : isReady
                          ? `採收得星芽葉 ×${totalPreviewYield}`
                          : '澆 1 滴晨露推進生長'}
                    </p>
                  </div>

                  {/* Growth progress visual bar */}
                  <div className="h-1.5 w-full rounded-full bg-[#0d161b] overflow-hidden mb-3.5" aria-hidden="true">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isReady ? 'bg-gradient-to-r from-[#a6e3c9] to-[#f0d79a]' : 'bg-[#6fb5a6]'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  {!plot.planted && (
                    <button
                      type="button"
                      onClick={() => onPlant(plot.id)}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#1e3139] text-[#efe9dc] border border-[#2f4954] text-sm font-medium hover:bg-[#27404a] hover:border-[#6fb5a6] transition-colors cursor-pointer"
                    >
                      種植茶苗
                    </button>
                  )}

                  {plot.planted && !isReady && (
                    <button
                      type="button"
                      onClick={() => onWater(plot.id)}
                      disabled={!canWater}
                      className={`w-full py-2.5 px-4 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        canWater
                          ? 'bg-[#203b44] text-[#b4ecf6] border border-[#3d6f7e] hover:bg-[#294b56]'
                          : 'bg-[#152026] text-[#60747b] border border-[#22323a] cursor-not-allowed'
                      }`}
                    >
                      <ResourceIcon id="dew" size={16} />
                      {canWater ? '澆灌晨露 (-1)' : '晨露不足'}
                    </button>
                  )}

                  {isReady && (
                    <button
                      type="button"
                      onClick={() => onHarvest(plot.id)}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#d9b46a] text-[#11181c] text-sm font-semibold hover:bg-[#f0d79a] shadow-[0_0_16px_rgba(217,180,106,0.3)] transition-all cursor-pointer"
                    >
                      立即採收 +{totalPreviewYield}
                    </button>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Inventory, Current Moon & Next Moon Omen */}
      <div className="pt-5 border-t border-[#21333b] grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <div className="rounded-xl bg-[#121e25]/85 border border-[#243740] p-5">
          <h3 className="font-display text-lg text-[#efe9dc] mb-3">茶葉庫存</h3>
          <div className="grid grid-cols-3 gap-3 text-sm">
            {(['star_sprout', 'mist_leaf', 'moon_bud'] as const).map((leafId) => (
              <div key={leafId} className="flex items-center gap-2">
                <ResourceIcon id={leafId} size={22} className="shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] text-[#90a5ac] truncate">{GAME_CONFIG.RESOURCES[leafId].name}</div>
                  <div className="text-base font-semibold text-[#f3eddf] tabular-nums">{state.leaves[leafId]}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-[#121e25]/85 border border-[#243740] p-5 flex items-start gap-3.5">
          <MoonIcon phase={moon.id} size={36} className="shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h3 className="font-display text-base text-[#efe9dc] mb-1">今夜月相：{moon.name}</h3>
            <p className="text-xs text-[#9eb0b5] leading-relaxed">
              {moon.description}
              {moon.yardBonusLeaf > 0
                ? ` 本夜收成額外多得 ${moon.yardBonusLeaf} 枚星芽葉。`
                : ' 結算月相後已種茶苗會自然生長 1 階。'}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#142327]/90 border border-[#44635c] p-5 flex items-start gap-3.5">
          <MoonIcon phase={nextMoon.id} size={36} className="shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <h3 className="font-display text-base text-[#f0d79a]">下輪預兆：{nextMoon.name}</h3>
              <span className="text-[11px] text-[#a6e3c9] shrink-0">預先規劃</span>
            </div>
            <p className="text-xs text-[#c7d6d4] leading-relaxed">
              {NEXT_MOON_ADVICE[nextMoon.id]}
            </p>
            <div className="mt-1.5 text-[11px] text-[#8ca4a8]">
              加成：{nextMoon.effectSummary}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
