import { useState } from 'react';
import {
  AFFINITY_LEVEL_LABELS,
  AFFINITY_THRESHOLDS,
  CODEX_LEAVES,
  CODEX_MOON_EVENTS,
  CODEX_RECIPES,
  GAME_CONFIG,
  getAffinityLevel,
  GUEST_ROSTER,
  MOOD_META,
  type GameSaveState,
} from '../gameConfig';
import { MoonIcon, NodeIcon, ResourceIcon } from './Icons';
import { TeaCupPreviewSvg } from './Artwork';
import { GuestPortrait } from './GuestPortrait';

type CodexSubTab = 'leaves' | 'recipes' | 'moonEvents' | 'guests';
type EntryState = 'locked' | 'seen' | 'unlocked';

interface CodexViewProps {
  state: GameSaveState;
}

const STATE_META: Record<EntryState, { label: string; textClass: string }> = {
  locked: { label: '未解鎖', textClass: 'text-[#6c828a]' },
  seen: { label: '已見蹤跡', textClass: 'text-[#d9b46a]' },
  unlocked: { label: '已收錄', textClass: 'text-[#9ee0c6]' },
};

export function CodexView({ state }: CodexViewProps) {
  const [subTab, setSubTab] = useState<CodexSubTab>('leaves');
  const { codex } = state;

  // Compute overall progress across all 4 categories
  const leafDone = CODEX_LEAVES.filter((e) => codex.discovered.leaves.includes(e.id)).length;
  const recipeDone = CODEX_RECIPES.filter((e) => codex.crafted.recipes.includes(e.id)).length;
  const moonDone = CODEX_MOON_EVENTS.filter((e) => codex.discovered.moonEvents.includes(e.id)).length;
  const guestDone = GUEST_ROSTER.filter((e) => codex.discovered.guests.includes(e.id)).length;

  const totalCount =
    CODEX_LEAVES.length + CODEX_RECIPES.length + CODEX_MOON_EVENTS.length + GUEST_ROSTER.length;
  const doneCount = leafDone + recipeDone + moonDone + guestDone;
  const progressPct = Math.round((doneCount / Math.max(1, totalCount)) * 100);

  const subTabs: Array<{ id: CodexSubTab; label: string; count: string }> = [
    { id: 'leaves', label: '茶葉', count: `${leafDone}/${CODEX_LEAVES.length}` },
    { id: 'recipes', label: '配方', count: `${recipeDone}/${CODEX_RECIPES.length}` },
    { id: 'moonEvents', label: '月相事件', count: `${moonDone}/${CODEX_MOON_EVENTS.length}` },
    { id: 'guests', label: '常客', count: `${guestDone}/${GUEST_ROSTER.length}` },
  ];

  const getLeafState = (id: (typeof CODEX_LEAVES)[number]['id']): EntryState => {
    if (codex.discovered.leaves.includes(id)) return 'unlocked';
    if (codex.seen.leaves.includes(id)) return 'seen';
    return 'locked';
  };

  const getRecipeState = (id: string): EntryState => {
    if (codex.crafted.recipes.includes(id)) return 'unlocked';
    if (codex.seen.recipes.includes(id)) return 'seen';
    return 'locked';
  };

  const getMoonState = (id: (typeof CODEX_MOON_EVENTS)[number]['id']): EntryState => {
    if (codex.discovered.moonEvents.includes(id)) return 'unlocked';
    if (codex.seen.moonEvents.includes(id)) return 'seen';
    return 'locked';
  };

  const getGuestState = (id: (typeof GUEST_ROSTER)[number]['id']): EntryState => {
    if (codex.discovered.guests.includes(id)) return 'unlocked';
    if (codex.seen.guests.includes(id)) return 'seen';
    return 'locked';
  };

  return (
    <div className="space-y-6 animate-soft-in">
      {/* Header + overall collection progress */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#243840] pb-5">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#f3eddf] tracking-wide">
            星芽圖鑑
          </h2>
          <p className="mt-2 text-sm text-[#a5b5ba]">
            記錄每一次採集、沖泡、月相轉變與夜訪茶客的微光足跡。
          </p>
        </div>

        <div className="w-full md:w-72 space-y-1.5 shrink-0">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-[#9eb1b6]">總收集進度</span>
            <span className="text-[#f0d79a] font-semibold tabular-nums">
              {doneCount} / {totalCount}（{progressPct}%）
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#0d161b] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#6fb5a6] to-[#f0d79a] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4 Sub-tabs */}
      <div
        role="tablist"
        aria-label="圖鑑分類"
        className="flex flex-wrap items-center gap-2 p-1 rounded-xl bg-[#101a20] border border-[#22343d] w-fit"
      >
        {subTabs.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                active
                  ? 'bg-[#1f323b] text-[#f3eddf] shadow-sm'
                  : 'text-[#8ea2a8] hover:text-[#dce4e5]'
              }`}
            >
              <span>{tab.label}</span>
              <span className="text-xs text-[#9cb4b9] tabular-nums">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* Sub-tab 1: 茶葉 */}
      {subTab === 'leaves' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CODEX_LEAVES.map((leaf) => {
            const st = getLeafState(leaf.id);
            const meta = STATE_META[st];
            const own = state.leaves[leaf.id];
            return (
              <article
                key={leaf.id}
                className={`teahouse-card rounded-xl p-5 border flex flex-col gap-4 ${
                  st === 'unlocked'
                    ? 'bg-[#132127] border-[#3d635d]'
                    : st === 'seen'
                      ? 'bg-[#131f25] border-[#5b5138]'
                      : 'bg-[#10181d] border-[#213037]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`h-14 w-14 rounded-xl flex items-center justify-center shrink-0 border ${
                      st === 'unlocked'
                        ? 'bg-[#182c30] border-[#4b7870]'
                        : 'bg-[#0e161b] border-[#26363e]'
                    }`}
                  >
                    <div
                      style={
                        st === 'locked'
                          ? { filter: 'brightness(0.18) saturate(0)' }
                          : st === 'seen'
                            ? { filter: 'brightness(0.5) saturate(0.3)' }
                            : undefined
                      }
                    >
                      <ResourceIcon id={leaf.id} size={32} />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg text-[#f3eddf]">
                        {st === 'locked' ? '？？？' : leaf.name}
                      </h3>
                      <span className={`text-xs ${meta.textClass}`}>{meta.label}</span>
                    </div>
                    <div className="text-xs text-[#889ea5] mt-0.5 tabular-nums">
                      {st === 'locked' ? '未知葉材' : `${leaf.rarity} · 庫存 ${own}`}
                    </div>
                  </div>
                </div>

                {st === 'unlocked' ? (
                  <>
                    <p className="text-xs text-[#b3c4c7] leading-relaxed">{leaf.tastingNote}</p>
                    <div className="pt-3 border-t border-[#21333b] flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#8da2a8] truncate">{leaf.origin}</span>
                      <span className="inline-flex items-center gap-1.5 shrink-0 tabular-nums text-[#cfdadc]">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/20"
                          style={{ backgroundColor: leaf.swatchHex }}
                          aria-hidden="true"
                        />
                        {leaf.swatchLabel}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-[#849aa1] leading-relaxed pt-2 border-t border-[#1e2d34]">
                    {st === 'seen' ? `已見蹤跡，待親手採收：${leaf.unlockHint}` : `線索：${leaf.unlockHint}`}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Sub-tab 2: 配方（含茶湯色票） */}
      {subTab === 'recipes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CODEX_RECIPES.map((rec) => {
            const st = getRecipeState(rec.id);
            const meta = STATE_META[st];
            const cfg = GAME_CONFIG.RECIPES.find((r) => r.id === rec.id);
            return (
              <article
                key={rec.id}
                className={`teahouse-card rounded-xl p-5 border flex items-center gap-4 ${
                  st === 'unlocked'
                    ? 'bg-[#142228] border-[#4c6f67]'
                    : st === 'seen'
                      ? 'bg-[#131e24] border-[#5b5037]'
                      : 'bg-[#10181d] border-[#213037]'
                }`}
              >
                <div className="shrink-0">
                  <TeaCupPreviewSvg
                    recipeId={rec.id}
                    moonPhase={cfg?.affinityMoon ?? 'new_moon'}
                    isAffinity={st === 'unlocked'}
                    locked={st !== 'unlocked'}
                    size={76}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg text-[#f3eddf] truncate">
                      {st === 'locked' ? '？？？秘方' : rec.name}
                    </h3>
                    <span className={`text-xs shrink-0 ${meta.textClass}`}>{meta.label}</span>
                  </div>

                  {st === 'unlocked' ? (
                    <>
                      <p className="text-xs text-[#b0c2c5] leading-relaxed">{rec.aromaNote}</p>
                      <p className="text-xs text-[#91a6ac]">{rec.moonNote}</p>
                      {/* Explicit tea liquor color swatch */}
                      <div className="pt-2 flex items-center gap-2 text-xs tabular-nums">
                        <span
                          className="h-4 w-8 rounded border border-white/20 shrink-0"
                          style={{
                            background: `linear-gradient(90deg, ${rec.swatchHex}, ${rec.accentHex})`,
                          }}
                          aria-hidden="true"
                        />
                        <span className="text-[#dce4e5]">茶湯色票：{rec.liquorName}</span>
                        <span className="text-[#7d9299] font-mono">{rec.swatchHex}</span>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-[#849aa1] leading-relaxed">
                      {st === 'seen' ? `已得知配方，尚未親手沖泡：${rec.unlockHint}` : `線索：${rec.unlockHint}`}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Sub-tab 3: 月相事件 */}
      {subTab === 'moonEvents' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CODEX_MOON_EVENTS.map((evt) => {
            const st = getMoonState(evt.id);
            const meta = STATE_META[st];
            return (
              <article
                key={evt.id}
                className={`teahouse-card rounded-xl p-5 border flex flex-col gap-3 ${
                  st === 'unlocked'
                    ? 'bg-[#142228] border-[#526d6a]'
                    : st === 'seen'
                      ? 'bg-[#131e24] border-[#5b5037]'
                      : 'bg-[#10181d] border-[#213037]'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className="h-12 w-12 rounded-xl bg-[#0e171d] border border-[#283c44] flex items-center justify-center shrink-0"
                    style={st === 'locked' ? { filter: 'brightness(0.22) saturate(0)' } : undefined}
                  >
                    {evt.moonPhase ? (
                      <MoonIcon phase={evt.moonPhase} size={30} />
                    ) : (
                      <NodeIcon type="mist_spirit" size={30} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg text-[#f3eddf]">
                        {st === 'locked' ? '？？？異象' : evt.name}
                      </h3>
                      <span className={`text-xs ${meta.textClass}`}>{meta.label}</span>
                    </div>
                    <div className="text-xs text-[#8ea2a8] mt-0.5">{evt.omenLabel}</div>
                  </div>
                </div>

                {st === 'unlocked' ? (
                  <>
                    <p className="text-xs text-[#f0d79a] leading-relaxed">{evt.effectNote}</p>
                    <p className="text-xs text-[#9cb0b5] leading-relaxed pt-2 border-t border-[#21333b]">
                      {evt.lore}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[#849aa1] leading-relaxed pt-2 border-t border-[#1e2d34]">
                    線索：{evt.unlockHint}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Sub-tab 4: 常客與隱藏霧客 */}
      {subTab === 'guests' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {GUEST_ROSTER.map((guest) => {
            const st = getGuestState(guest.id);
            const meta = STATE_META[st];
            const moodMeta = MOOD_META[guest.defaultMood];
            const favName =
              GAME_CONFIG.RECIPES.find((r) => r.id === guest.favoriteRecipeId)?.name ?? '未知茶飲';

            return (
              <article
                key={guest.id}
                className={`teahouse-card rounded-xl border overflow-hidden flex flex-col justify-between ${
                  st === 'unlocked'
                    ? 'bg-[#121e25] border-[#4f6f6a]'
                    : st === 'seen'
                      ? 'bg-[#121c22] border-[#5b5037]'
                      : 'bg-[#0f171c] border-[#213037]'
                }`}
              >
                <div className="relative pt-2 px-2">
                  <GuestPortrait
                    guestId={guest.id}
                    mood={guest.defaultMood}
                    silhouette={st === 'locked'}
                    seenOnly={st === 'seen'}
                    fadeColor={st === 'unlocked' ? '#121e25' : st === 'seen' ? '#121c22' : '#0f171c'}
                    className="max-w-[180px] mx-auto"
                  />
                  <span
                    className={`absolute top-3 right-3 text-[11px] font-medium ${meta.textClass}`}
                  >
                    {meta.label}
                  </span>
                  {guest.isHidden && (
                    <span className="absolute top-3 left-3 text-[11px] text-[#b5d6e8]">
                      隱藏霧客
                    </span>
                  )}
                </div>

                <div className="px-4 pb-4 pt-1 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-lg text-[#f3eddf]">
                        {st === 'locked' ? '？？？' : guest.name}
                      </h3>
                      <span className="text-xs text-[#8ea2a8]">
                        {st === 'locked' ? '未曾謀面' : guest.title}
                      </span>
                    </div>

                    {st === 'unlocked' ? (
                      <>
                        <p className="mt-2 text-xs text-[#a9bbbf] leading-relaxed">{guest.lore}</p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8fa5ac]">
                          <span>常露情緒：{moodMeta.label}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#f0d79a]">偏愛：{favName}</span>
                        </div>

                        {/* Affinity level & unlockable notes */}
                        {(() => {
                          const pts = state.guestAffinity[guest.id] || 0;
                          const lv = getAffinityLevel(pts);
                          const nextReq = lv < 3 ? AFFINITY_THRESHOLDS[lv + 1] : AFFINITY_THRESHOLDS[3];
                          const pct =
                            lv >= 3 ? 100 : Math.min(100, Math.round((pts / Math.max(1, nextReq)) * 100));
                          return (
                            <div className="mt-3 pt-3 border-t border-[#21333b] space-y-2">
                              <div className="flex items-center justify-between text-[11px] tabular-nums">
                                <span className="text-[#d9b46a] font-medium">
                                  好感 Lv.{lv}/3 · {AFFINITY_LEVEL_LABELS[lv]}
                                </span>
                                <span className="text-[#879ca3]">
                                  {lv >= 3 ? '已滿級' : `${pts}/${nextReq}`}
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#0d161b] overflow-hidden" aria-hidden="true">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#6fb5a6] to-[#f0d79a]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <ul className="space-y-1.5 text-[11px] leading-relaxed">
                                {guest.affinityNotes.map((note, idx) => {
                                  const needLv = idx + 1;
                                  const open = lv >= needLv;
                                  return (
                                    <li
                                      key={needLv}
                                      className={open ? 'text-[#c2d4d1]' : 'text-[#637880]'}
                                    >
                                      {open ? `· ${note}` : `· 好感 Lv.${needLv} 解鎖備註`}
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          );
                        })()}
                      </>
                    ) : (
                      <p className="mt-2 text-xs text-[#849aa1] leading-relaxed">
                        {st === 'seen'
                          ? `曾聞其名，待奉茶結緣：${guest.unlockHint}`
                          : `線索：${guest.unlockHint}`}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
