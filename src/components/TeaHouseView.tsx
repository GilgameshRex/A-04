import { useEffect, useState } from 'react';
import {
  AFFINITY_LEVEL_LABELS,
  AFFINITY_THRESHOLDS,
  CODEX_RECIPES,
  EQUIPMENT_CATALOG,
  GAME_CONFIG,
  getActiveEquipment,
  getDerivedStats,
  GUEST_ROSTER,
  MOOD_META,
  type GameSaveState,
  type GuestId,
  type GuestMood,
  type IncenseId,
  type LeafId,
  type MoonPhaseConfig,
  type RecipeConfig,
  type TeapotId,
} from '../gameConfig';
import { MoonIcon, ResourceIcon } from './Icons';
import { TeaCupPreviewSvg } from './Artwork';
import { GuestPortrait } from './GuestPortrait';

export interface BrewResultInfo {
  recipeId: string;
  teaName: string;
  guestId: GuestId;
  beforeMood: GuestMood;
  afterMood: GuestMood;
  beforeLine: string;
  afterLine: string;
  bondLine?: string;
  coins: number;
  stardust: number;
  bonusStardust: number;
  completionScore: number;
  tierLabel: string;
  tierMultiplier: number;
  affinityPoints: number;
  affinityLevel: 0 | 1 | 2 | 3;
  affinityLeveledUp: boolean;
  timestamp: number;
}

interface TeaHouseViewProps {
  state: GameSaveState;
  moon: MoonPhaseConfig;
  lastBrewMessage: BrewResultInfo | null;
  onStartBrew: (recipe: RecipeConfig) => void;
  onEquipTeapot: (id: TeapotId) => void;
  onUnlockTeapot: (id: TeapotId) => void;
  onEquipIncense: (id: IncenseId) => void;
  onUnlockIncense: (id: IncenseId) => void;
  onGoSkillTree: () => void;
  onAdvanceMoonCycle: () => void;
}

/** 內建 SVG 茶席器具圖示 */
function EquipmentIcon({ id, size = 30 }: { id: TeapotId | IncenseId; size?: number }) {
  if (id === 'clay_pot' || id === 'celadon_pot' || id === 'star_gold_pot') {
    const body =
      id === 'celadon_pot' ? '#6fb5a6' : id === 'star_gold_pot' ? '#d9b46a' : '#8a6b52';
    const rim =
      id === 'celadon_pot' ? '#b7ebe0' : id === 'star_gold_pot' ? '#fff0be' : '#c9a687';
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <path d="M10 14 C10 8, 26 8, 26 14" stroke={rim} strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="18" cy="22" rx="10" ry="7.5" fill={body} stroke={rim} strokeWidth="1.2" />
        <path d="M8 21 L3 18" stroke={rim} strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="18" cy="15" rx="5.5" ry="2" fill={rim} />
        {id === 'star_gold_pot' && (
          <path d="M18 18 L19.2 21 L22 22 L19.2 23 L18 26 L16.8 23 L14 22 L16.8 21 Z" fill="#fff6da" />
        )}
      </svg>
    );
  }

  const body =
    id === 'pine_censer' ? '#4d7c72' : id === 'moon_jade_censer' ? '#95ccc2' : '#6c7258';
  const rim =
    id === 'pine_censer' ? '#a6e3c9' : id === 'moon_jade_censer' ? '#f0d79a' : '#c5cab2';
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M15 11 C13 8, 17 6, 15 3" stroke={rim} strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
      <path d="M21 12 C19 9, 23 7, 21 4" stroke={rim} strokeWidth="1.3" strokeLinecap="round" opacity="0.6" />
      <path d="M9 17 H27 L25 26 C24 29, 12 29, 11 26 Z" fill={body} stroke={rim} strokeWidth="1.3" />
      <path d="M12 28 L10 32 M24 28 L26 32" stroke={rim} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="11" y="14" width="14" height="3.2" rx="1.5" fill={rim} />
      {id === 'moon_jade_censer' && (
        <circle cx="18" cy="22" r="2.6" fill="#fff4d1" opacity="0.9" />
      )}
    </svg>
  );
}

export function TeaHouseView({
  state,
  moon,
  lastBrewMessage,
  onStartBrew,
  onEquipTeapot,
  onUnlockTeapot,
  onEquipIncense,
  onUnlockIncense,
  onGoSkillTree,
  onAdvanceMoonCycle,
}: TeaHouseViewProps) {
  const [dialogPhase, setDialogPhase] = useState<'before' | 'after' | 'bond'>('after');
  const [previewRecipeId, setPreviewRecipeId] = useState<string>('clear_star_tea');

  useEffect(() => {
    if (lastBrewMessage) {
      setDialogPhase('after');
      setPreviewRecipeId(lastBrewMessage.recipeId);
    }
  }, [lastBrewMessage]);

  const derived = getDerivedStats(state.upgrades, state.equipment);
  const activeGear = getActiveEquipment(state.equipment);

  const getInventory = (id: LeafId | 'dew') => (id === 'dew' ? state.dew : state.leaves[id]);

  const coinMultiplierTotal = moon.teaCoinMultiplier * (1 + derived.teaCoinBonusPct);
  const dustMultiplierTotal =
    moon.teaStardustMultiplier * derived.stardustMultiplier * (1 + derived.teaStardustBonusPct);

  const computePayout = (recipe: RecipeConfig) => {
    const isAffinity = recipe.affinityMoon === moon.id;
    const coinMult =
      coinMultiplierTotal * (isAffinity ? recipe.affinityCoinMultiplier ?? 1 : 1);
    const dustMult =
      dustMultiplierTotal * (isAffinity ? recipe.affinityStardustMultiplier ?? 1 : 1);

    return {
      coins: Math.round(recipe.baseCoins * coinMult),
      stardust: Math.round(recipe.baseStardust * dustMult),
      isAffinity,
    };
  };

  const activeGuest = lastBrewMessage
    ? GUEST_ROSTER.find((g) => g.id === lastBrewMessage.guestId)
    : null;
  const activeMood: GuestMood = lastBrewMessage
    ? dialogPhase === 'before'
      ? lastBrewMessage.beforeMood
      : lastBrewMessage.afterMood
    : 'calm';
  const activeMoodMeta = MOOD_META[activeMood];
  const activeSwatch = lastBrewMessage
    ? CODEX_RECIPES.find((r) => r.id === lastBrewMessage.recipeId)
    : null;

  return (
    <div className="space-y-6 animate-soft-in">
      {/* Header & Moon Settlement CTA */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#243840] pb-5">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#f3eddf] tracking-wide">
            茶屋櫃檯
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#a5b5ba]">
            <span className="inline-flex items-center gap-1.5">
              <MoonIcon phase={moon.id} size={20} />
              {moon.name}
            </span>
            <span aria-hidden="true" className="text-[#4a6169]">·</span>
            <span className="tabular-nums">茶資 ×{coinMultiplierTotal.toFixed(2)}</span>
            <span aria-hidden="true" className="text-[#4a6169]">·</span>
            <span className="tabular-nums">星塵 ×{dustMultiplierTotal.toFixed(2)}</span>
            <span aria-hidden="true" className="text-[#4a6169]">·</span>
            <span className="tabular-nums">已奉茶 {state.stats.totalBrewed} 盞</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onAdvanceMoonCycle}
          className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            state.expeditionDoneThisCycle
              ? 'bg-[#d9b46a] text-[#11181c] hover:bg-[#f0d79a]'
              : 'bg-[#1c2e36] text-[#efe9dc] border border-[#324b55] hover:bg-[#253c46]'
          }`}
        >
          {state.expeditionDoneThisCycle ? '完成結算・推進月相' : '結束本夜・推進月相'}
        </button>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Brewing Counter */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl text-[#f3eddf]">月下泡茶</h3>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#b5c4c7] tabular-nums">
              {(['star_sprout', 'mist_leaf', 'moon_bud', 'dew'] as const).map((id) => (
                <span key={id} className="inline-flex items-center gap-1">
                  <ResourceIcon id={id} size={15} />
                  {GAME_CONFIG.RESOURCES[id].name} {getInventory(id)}
                </span>
              ))}
            </div>
          </div>

          {/* Tea Liquor Color Disk with soft steam */}
          {(() => {
            const diskEntry =
              CODEX_RECIPES.find((r) => r.id === previewRecipeId) ?? CODEX_RECIPES[0];
            return (
              <div className="rounded-xl bg-[#121e25]/90 border border-[#2a4048] p-4 flex items-center gap-5">
                <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
                  {/* Soft rising steam */}
                  <svg viewBox="0 0 80 80" className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
                    <path d="M28 24c-2.5-4 2.5-8 0-12" stroke={diskEntry.accentHex} strokeWidth="1.5" strokeLinecap="round" className="animate-steam" />
                    <path d="M40 20c-2.8-4.5 2.8-8.5 0-13" stroke="#fff3d2" strokeWidth="1.6" strokeLinecap="round" className="animate-steam" style={{ animationDelay: '0.6s' }} />
                    <path d="M52 24c-2.5-4 2.5-8 0-12" stroke={diskEntry.accentHex} strokeWidth="1.5" strokeLinecap="round" className="animate-steam" style={{ animationDelay: '1.2s' }} />
                  </svg>
                  {/* Concentric ceramic tea-liquor disk */}
                  <div
                    className="h-16 w-16 rounded-full border-2 border-[#d9b46a]/65 shadow-inner transition-all duration-300 flex items-center justify-center"
                    style={{
                      background: `radial-gradient(circle at 38% 34%, ${diskEntry.accentHex}cc 0%, ${diskEntry.swatchHex} 52%, #1b282c 100%)`,
                      boxShadow: `0 0 22px ${diskEntry.swatchHex}44`,
                    }}
                  >
                    <div className="h-10 w-10 rounded-full border border-white/25" />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-xs text-[#8ea3aa]">茶湯圓盤預覽</span>
                    <span className="font-display text-base text-[#f3eddf]">{diskEntry.name}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#b4c6ca] tabular-nums">
                    <span>色澤：{diskEntry.liquorName}</span>
                    <span aria-hidden="true" className="text-[#496169]">·</span>
                    <span className="font-mono text-[#889ea5]">{diskEntry.swatchHex}</span>
                    <span aria-hidden="true" className="text-[#496169]">·</span>
                    <span>滑過下方配方即時切換茶色</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Ceremonial Guest Serving Settlement Card */}
          {lastBrewMessage && activeGuest && (
            <div className="relative rounded-xl bg-gradient-to-br from-[#16292d] via-[#122026] to-[#192328] border border-[#4e7a70] corner-ornament overflow-visible animate-soft-in">
              {/* Floating reward popup */}
              <div
                key={lastBrewMessage.timestamp}
                className="pointer-events-none absolute -top-2 left-1/2 z-20 px-3.5 py-1.5 rounded-lg bg-[#1c2e33] border border-[#d9b46a] text-xs font-semibold text-[#f7e8bd] shadow-lg whitespace-nowrap animate-float-gain tabular-nums"
              >
                茶資 +{lastBrewMessage.coins} · 星塵 +{lastBrewMessage.stardust}
                {lastBrewMessage.bonusStardust > 0 ? `（含火候 +${lastBrewMessage.bonusStardust}）` : ''}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch overflow-hidden rounded-xl">
                {/* Guest half-body SVG portrait seamlessly blended into card */}
                <div className="relative sm:w-40 shrink-0 flex items-end justify-center pt-2 bg-[#111f24]/60">
                  <GuestPortrait
                    guestId={activeGuest.id}
                    mood={activeMood}
                    fadeColor="#132127"
                    className="max-w-[155px] sm:max-w-[160px]"
                  />
                </div>

                {/* Guest name, mood badge, score/multiplier, before/after dialogues */}
                <div className="min-w-0 flex-1 p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-display text-xl text-[#f6f0e2]">
                          {activeGuest.name}
                        </span>
                        <span className="text-xs text-[#9cb4b8]">{activeGuest.title}</span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-md border text-xs font-medium ${activeMoodMeta.bgClass} ${activeMoodMeta.borderClass} ${activeMoodMeta.textClass}`}
                      >
                        情緒：{activeMoodMeta.label}
                      </span>
                    </div>

                    {/* Completion % & Multiplier line */}
                    <div className="mb-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums">
                      <span className="text-[#f0d79a] font-semibold">
                        完成度 {lastBrewMessage.completionScore}%
                      </span>
                      <span aria-hidden="true" className="text-[#496169]">·</span>
                      <span className="text-[#d6e4e2]">{lastBrewMessage.tierLabel}</span>
                      <span aria-hidden="true" className="text-[#496169]">·</span>
                      <span className="text-[#a6e3c9]">
                        倍率 {Math.round(lastBrewMessage.tierMultiplier * 100)}%
                      </span>
                      {lastBrewMessage.bonusStardust > 0 && (
                        <>
                          <span aria-hidden="true" className="text-[#496169]">·</span>
                          <span className="text-[#f0d79a]">額外星塵 +{lastBrewMessage.bonusStardust}</span>
                        </>
                      )}
                    </div>

                    {/* Guest Affinity Level & Pips */}
                    <div className="mb-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs tabular-nums">
                      <span className="text-[#dce8e6]">
                        好感 Lv.{lastBrewMessage.affinityLevel} / 3（{AFFINITY_LEVEL_LABELS[lastBrewMessage.affinityLevel]}）
                      </span>
                      <span className="inline-flex items-center gap-1" aria-hidden="true">
                        {[1, 2, 3].map((step) => (
                          <span
                            key={step}
                            className={`h-2 w-2 rounded-full ${
                              lastBrewMessage.affinityLevel >= step
                                ? 'bg-[#f0d79a]'
                                : 'bg-[#2a3f46]'
                            }`}
                          />
                        ))}
                      </span>
                      <span className="text-[#8ba2a8]">
                        {lastBrewMessage.affinityLevel < 3
                          ? `（${lastBrewMessage.affinityPoints}/${AFFINITY_THRESHOLDS[lastBrewMessage.affinityLevel + 1]}）`
                          : '（已臻摯友）'}
                      </span>
                      {lastBrewMessage.affinityLeveledUp && (
                        <span className="text-[#f7e7ba] font-medium">好感提升！</span>
                      )}
                    </div>

                    {/* Toggle before/after/bond sipping dialogue */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setDialogPhase('before')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          dialogPhase === 'before'
                            ? 'bg-[#253b42] text-[#f3eddf]'
                            : 'text-[#889ea5] hover:text-[#cdd8da]'
                        }`}
                      >
                        入座前
                      </button>
                      <button
                        type="button"
                        onClick={() => setDialogPhase('after')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          dialogPhase === 'after'
                            ? 'bg-[#253b42] text-[#f3eddf]'
                            : 'text-[#889ea5] hover:text-[#cdd8da]'
                        }`}
                      >
                        飲罷後
                      </button>
                      {lastBrewMessage.bondLine && (
                        <button
                          type="button"
                          onClick={() => setDialogPhase('bond')}
                          className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                            dialogPhase === 'bond'
                              ? 'bg-[#362f1d] text-[#f7e7ba]'
                              : 'text-[#d9b46a] hover:text-[#f7e7ba]'
                          }`}
                        >
                          熟稔語
                        </button>
                      )}
                    </div>

                    <p className="text-sm text-[#c4d8d4] leading-relaxed font-display">
                      {dialogPhase === 'before'
                        ? lastBrewMessage.beforeLine
                        : dialogPhase === 'bond' && lastBrewMessage.bondLine
                          ? lastBrewMessage.bondLine
                          : lastBrewMessage.afterLine}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#274044] flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
                    <div className="inline-flex items-center gap-2 text-[#dce4e5]">
                      {activeSwatch && (
                        <span
                          className="h-3.5 w-6 rounded border border-white/20 shrink-0"
                          style={{
                            background: `linear-gradient(90deg, ${activeSwatch.swatchHex}, ${activeSwatch.accentHex})`,
                          }}
                          aria-hidden="true"
                        />
                      )}
                      <span>{lastBrewMessage.teaName}</span>
                    </div>
                    <div className="flex items-center gap-3.5">
                      <span className="inline-flex items-center gap-1 text-[#f0d79a] font-semibold">
                        <ResourceIcon id="coins" size={14} />+{lastBrewMessage.coins}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#a6e3c9] font-semibold">
                        <ResourceIcon id="stardust" size={14} />+{lastBrewMessage.stardust}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tea recipe cards with live tea-liquor color preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {GAME_CONFIG.RECIPES.map((recipe) => {
              const locked = Boolean(
                recipe.requiresUpgrade && (state.upgrades[recipe.requiresUpgrade] || 0) < 1
              );
              const payout = computePayout(recipe);
              const hasIngredients = Object.entries(recipe.ingredients).every(
                ([k, need]) => getInventory(k as LeafId | 'dew') >= (need ?? 0)
              );
              const canBrew = !locked && hasIngredients;

              return (
                <article
                  key={recipe.id}
                  onMouseEnter={() => {
                    if (!locked) setPreviewRecipeId(recipe.id);
                  }}
                  className={`teahouse-card teahouse-card-interactive rounded-xl p-5 border flex flex-col justify-between gap-4 ${
                    payout.isAffinity && !locked
                      ? 'bg-[#192629] border-[#8b794a] shadow-[0_0_24px_rgba(217,180,106,0.12)]'
                      : 'bg-[#121e25] border-[#263a42]'
                  }`}
                >
                  <div>
                    {/* Tea liquor preview showcase */}
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <TeaCupPreviewSvg
                        recipeId={recipe.id}
                        moonPhase={moon.id}
                        isAffinity={payout.isAffinity}
                        locked={locked}
                        size={74}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-1.5">
                          <h4 className="font-display text-lg text-[#f3eddf] leading-snug">
                            {recipe.name}
                          </h4>
                        </div>
                        <div className="mt-1 text-xs">
                          {locked ? (
                            <span className="text-[#7c9299]">待解鎖秘方</span>
                          ) : payout.isAffinity ? (
                            <span className="text-[#f0d79a] font-medium inline-flex items-center gap-1">
                              <MoonIcon phase={moon.id} size={14} />今夜月相共鳴
                            </span>
                          ) : (
                            <span className="text-[#859aa1]">茶湯色澤隨月相微變</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#9cb0b6] leading-relaxed mb-3">
                      {recipe.description}
                    </p>

                    {recipe.affinityLabel && !locked && (
                      <div
                        className={`text-xs mb-3 ${
                          payout.isAffinity ? 'text-[#f0d79a]' : 'text-[#849aa1]'
                        }`}
                      >
                        {recipe.affinityLabel}
                      </div>
                    )}

                    {/* Ingredients */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs pt-2.5 border-t border-[#22333b]">
                      {Object.entries(recipe.ingredients).map(([k, need]) => {
                        const resId = k as LeafId | 'dew';
                        const own = getInventory(resId);
                        const enough = own >= (need ?? 0);
                        return (
                          <span
                            key={k}
                            className={`inline-flex items-center gap-1 tabular-nums ${
                              enough ? 'text-[#c3d1d4]' : 'text-[#e09884]'
                            }`}
                          >
                            <ResourceIcon id={resId} size={14} />
                            {GAME_CONFIG.RESOURCES[resId].name} {own}/{need}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="inline-flex items-center gap-1 text-[#f0d79a]">
                        <ResourceIcon id="coins" size={14} />+{payout.coins}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#a6e3c9]">
                        <ResourceIcon id="stardust" size={14} />+{payout.stardust}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartBrew(recipe)}
                      disabled={!canBrew}
                      className={`w-full py-2.5 px-4 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        canBrew
                          ? 'bg-[#6fb5a6] text-[#0c1618] font-semibold hover:bg-[#93d4c6]'
                          : 'bg-[#162127] text-[#667b82] border border-[#22323a] cursor-not-allowed'
                      }`}
                    >
                      {locked ? '需購買古韻茶譜' : hasIngredients ? '開始沏茶' : '茶材不足'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Right: Tea Table Equipment Slots + Star-Sprout Tree Link */}
        <section className="lg:col-span-5 space-y-5">
          {/* Active Equipment Summary */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display text-xl text-[#f3eddf]">茶席器具槽位</h3>
              <span className="text-xs text-[#889ca3]">即時生效</span>
            </div>
            <div className="rounded-xl bg-[#111e24]/90 border border-[#2c4548] p-4 grid grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-10 w-10 rounded-lg bg-[#182830] border border-[#355259] flex items-center justify-center shrink-0">
                  <EquipmentIcon id={activeGear.teapot.id} size={28} />
                </div>
                <div className="min-w-0">
                  <div className="text-[#889ea5]">茶壺槽</div>
                  <div className="font-display text-sm text-[#f3eddf] truncate">{activeGear.teapot.name}</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-10 w-10 rounded-lg bg-[#182830] border border-[#355259] flex items-center justify-center shrink-0">
                  <EquipmentIcon id={activeGear.incense.id} size={28} />
                </div>
                <div className="min-w-0">
                  <div className="text-[#889ea5]">香爐槽</div>
                  <div className="font-display text-sm text-[#f3eddf] truncate">{activeGear.incense.name}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Teapot Selection List */}
          <div className="rounded-xl bg-[#121e25] border border-[#263a42] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#20323a] flex items-center justify-between text-xs">
              <span className="font-display text-sm text-[#f0d79a]">茶壺</span>
              <span className="text-[#889ea5]">影響茶資、星塵與控溫寬度</span>
            </div>
            <div className="divide-y divide-[#1f3138]">
              {EQUIPMENT_CATALOG.teapots.map((item) => {
                const unlocked = state.equipment.unlockedTeapots.includes(item.id);
                const equipped = state.equipment.teapot === item.id;
                const cost = item.unlockCost ?? 0;
                const cur = item.unlockCurrency ?? 'coins';
                const bal = cur === 'coins' ? state.coins : state.stardust;
                const canBuy = !unlocked && bal >= cost;

                return (
                  <div key={item.id} className="p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-[#17262e] border border-[#2b424c] flex items-center justify-center shrink-0">
                      <EquipmentIcon id={item.id} size={28} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-display text-sm text-[#f3eddf] truncate">{item.name}</h4>
                        {equipped && <span className="text-[11px] text-[#a6e3c9] shrink-0">使用中</span>}
                      </div>
                      <p className="text-[11px] text-[#9eb5b2] mt-0.5">{item.effectLabel}</p>
                    </div>
                    {equipped ? (
                      <span className="text-xs text-[#6e8a88] shrink-0">已置</span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => onEquipTeapot(item.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#1e343c] border border-[#3a6168] text-xs text-[#eef4f2] hover:border-[#a6e3c9] transition-colors shrink-0 cursor-pointer"
                      >
                        換置
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUnlockTeapot(item.id)}
                        disabled={!canBuy}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                          canBuy
                            ? 'bg-[#d9b46a] text-[#11181c] hover:bg-[#f0d79a]'
                            : 'bg-[#18242a] text-[#61757c] cursor-not-allowed'
                        }`}
                      >
                        <ResourceIcon id={cur} size={13} />
                        <span className="tabular-nums">{cost}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Incense Selection List */}
          <div className="rounded-xl bg-[#121e25] border border-[#263a42] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#20323a] flex items-center justify-between text-xs">
              <span className="font-display text-sm text-[#a6e3c9]">香爐</span>
              <span className="text-[#889ea5]">影響霧林抗性與客人好感</span>
            </div>
            <div className="divide-y divide-[#1f3138]">
              {EQUIPMENT_CATALOG.incenses.map((item) => {
                const unlocked = state.equipment.unlockedIncenses.includes(item.id);
                const equipped = state.equipment.incense === item.id;
                const cost = item.unlockCost ?? 0;
                const cur = item.unlockCurrency ?? 'coins';
                const bal = cur === 'coins' ? state.coins : state.stardust;
                const canBuy = !unlocked && bal >= cost;

                return (
                  <div key={item.id} className="p-4 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-[#17262e] border border-[#2b424c] flex items-center justify-center shrink-0">
                      <EquipmentIcon id={item.id} size={28} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-display text-sm text-[#f3eddf] truncate">{item.name}</h4>
                        {equipped && <span className="text-[11px] text-[#a6e3c9] shrink-0">使用中</span>}
                      </div>
                      <p className="text-[11px] text-[#9eb5b2] mt-0.5">{item.effectLabel}</p>
                    </div>
                    {equipped ? (
                      <span className="text-xs text-[#6e8a88] shrink-0">已置</span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => onEquipIncense(item.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#1e343c] border border-[#3a6168] text-xs text-[#eef4f2] hover:border-[#a6e3c9] transition-colors shrink-0 cursor-pointer"
                      >
                        換置
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUnlockIncense(item.id)}
                        disabled={!canBuy}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                          canBuy
                            ? 'bg-[#d9b46a] text-[#11181c] hover:bg-[#f0d79a]'
                            : 'bg-[#18242a] text-[#61757c] cursor-not-allowed'
                        }`}
                      >
                        <ResourceIcon id={cur} size={13} />
                        <span className="tabular-nums">{cost}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Link to dedicated Skill Tree tab */}
          <div className="rounded-xl bg-[#102022] border border-[#355650] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-display text-sm text-[#f3eddf]">永久升級已移至「星芽樹」</div>
              <p className="text-xs text-[#8ea8a6] mt-0.5">點擊枯枝芽點綻放葉片，解鎖古韻茶譜與各項加成。</p>
            </div>
            <button
              type="button"
              onClick={onGoSkillTree}
              className="px-3.5 py-2 rounded-lg bg-[#1e3a35] border border-[#5b9286] text-xs font-semibold text-[#c5f2e1] hover:bg-[#274b44] whitespace-nowrap shrink-0 cursor-pointer"
            >
              前往星芽樹
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
