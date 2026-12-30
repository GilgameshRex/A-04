import { useMemo, useState } from 'react';
import {
  GAME_CONFIG,
  SKILL_TREE_CONFIG,
  type GameSaveState,
  type SkillLeafStyle,
  type SkillTreeNodeConfig,
  type UpgradeConfig,
  type UpgradeId,
} from '../gameConfig';
import { ResourceIcon } from './Icons';

interface SkillTreeViewProps {
  state: GameSaveState;
  onBuyUpgrade: (upgrade: UpgradeConfig) => void;
}

/** 依節點風格繪製綻放的葉片／花苞（等級越高，層次越豐盈） */
function BloomLeafArtwork({
  style,
  color,
  glow,
  level,
}: {
  style: SkillLeafStyle;
  color: string;
  glow: string;
  level: number;
}) {
  const extraCount = Math.max(0, Math.min(3, level - 1));

  if (style === 'celadon_willow') {
    return (
      <g>
        {extraCount >= 1 && (
          <path
            d="M0 4 C-18 -2, -30 -16, -24 -26 C-12 -22, -2 -10, 0 4Z"
            fill={color}
            opacity="0.72"
            stroke={glow}
            strokeWidth="0.9"
          />
        )}
        {extraCount >= 2 && (
          <path
            d="M0 4 C18 0, 28 -14, 22 -24 C10 -20, 2 -10, 0 4Z"
            fill={color}
            opacity="0.72"
            stroke={glow}
            strokeWidth="0.9"
          />
        )}
        <path
          d="M0 10 C-14 -4, -14 -26, 0 -36 C14 -26, 14 -4, 0 10Z"
          fill={color}
          stroke={glow}
          strokeWidth="1.2"
        />
        <path d="M0 8 L0 -28" stroke={glow} strokeWidth="1" opacity="0.75" />
        {extraCount >= 3 && (
          <circle cx="0" cy="-16" r="4" fill={glow} opacity="0.88" />
        )}
      </g>
    );
  }

  if (style === 'emerald_sprout') {
    return (
      <g>
        {extraCount >= 1 && (
          <path
            d="M0 8 C-24 2, -28 -18, -14 -24 C-4 -18, -2 -4, 0 8Z"
            fill={color}
            opacity="0.78"
            stroke={glow}
            strokeWidth="1"
          />
        )}
        {extraCount >= 2 && (
          <path
            d="M0 8 C24 2, 28 -18, 14 -24 C4 -18, 2 -4, 0 8Z"
            fill={color}
            opacity="0.78"
            stroke={glow}
            strokeWidth="1"
          />
        )}
        <path
          d="M0 10 C-16 0, -14 -22, 0 -32 C14 -22, 16 0, 0 10Z"
          fill={color}
          stroke={glow}
          strokeWidth="1.2"
        />
        <path d="M0 8 C-2 -6, 2 -16, 0 -24" stroke={glow} strokeWidth="1" opacity="0.8" />
        {extraCount >= 3 && (
          <>
            <circle cx="-12" cy="-10" r="2.2" fill={glow} />
            <circle cx="12" cy="-10" r="2.2" fill={glow} />
          </>
        )}
      </g>
    );
  }

  if (style === 'gold_ginkgo') {
    return (
      <g>
        {extraCount >= 1 && (
          <path
            d="M0 6 L-26 -14 C-22 -28, -8 -30, 0 -18 C8 -30, 22 -28, 26 -14 Z"
            fill={color}
            opacity="0.45"
            stroke={glow}
            strokeWidth="0.9"
            transform="scale(1.16)"
          />
        )}
        <path
          d="M0 10 L-22 -10 C-18 -26, -6 -28, 0 -18 C6 -28, 18 -26, 22 -10 Z"
          fill={color}
          stroke={glow}
          strokeWidth="1.2"
        />
        <path d="M0 8 L-10 -14 M0 8 L0 -15 M0 8 L10 -14" stroke={glow} strokeWidth="0.85" opacity="0.7" />
        {extraCount >= 2 && (
          <circle cx="0" cy="-10" r="3.4" fill={glow} opacity="0.88" />
        )}
        {extraCount >= 3 && (
          <path
            d="M-16 -24 L-14 -20 L-10 -19 L-14 -18 L-16 -14 L-18 -18 L-22 -19 L-18 -20 Z"
            fill={glow}
          />
        )}
      </g>
    );
  }

  if (style === 'moon_blossom') {
    const petalCount = 4 + extraCount;
    return (
      <g>
        {Array.from({ length: petalCount }, (_, i) => {
          const deg = (i * 360) / petalCount;
          return (
            <ellipse
              key={i}
              cx="0"
              cy="-14"
              rx="6.5"
              ry="12"
              fill={i % 2 === 0 ? color : glow}
              opacity={i % 2 === 0 ? 0.92 : 0.72}
              transform={`rotate(${deg})`}
            />
          );
        })}
        <circle cx="0" cy="0" r="6" fill="#fff6da" stroke={color} strokeWidth="1.5" />
      </g>
    );
  }

  // star_lotus (crown heritage node)
  return (
    <g>
      {Array.from({ length: 8 }, (_, i) => {
        const deg = i * 45;
        const inner = i % 2 === 1;
        return (
          <path
            key={i}
            d={
              inner
                ? 'M0 0 C-7 -10, -6 -22, 0 -28 C6 -22, 7 -10, 0 0Z'
                : 'M0 0 C-8 -12, -8 -28, 0 -36 C8 -28, 8 -12, 0 0Z'
            }
            fill={inner ? glow : color}
            opacity={inner ? 0.8 : 0.94}
            stroke="#fff7dc"
            strokeWidth="0.9"
            transform={`rotate(${deg})`}
          />
        );
      })}
      <circle cx="0" cy="0" r="8" fill="#fff5d6" stroke="#d9b46a" strokeWidth="1.8" />
      <path d="M0 -5 L1.5 -1.5 L5 0 L1.5 1.5 L0 5 L-1.5 1.5 L-5 0 L-1.5 -1.5 Z" fill="#6fb5a6" />
    </g>
  );
}

export function SkillTreeView({ state, onBuyUpgrade }: SkillTreeViewProps) {
  const [selectedId, setSelectedId] = useState<UpgradeId>('bigger_satchel');
  const [bloomCounters, setBloomCounters] = useState<Partial<Record<UpgradeId, number>>>({});

  const upgradeMap = useMemo(() => {
    const map = new Map<UpgradeId, UpgradeConfig>();
    for (const u of GAME_CONFIG.UPGRADES) map.set(u.id, u);
    return map;
  }, []);

  const isNodeUnlocked = (node: SkillTreeNodeConfig) => {
    if (node.requiresAny.length === 0) return true;
    return node.requiresAny.some((reqId) => (state.upgrades[reqId] || 0) >= 1);
  };

  const bloomedCount = SKILL_TREE_CONFIG.filter((n) => (state.upgrades[n.id] || 0) >= 1).length;
  const totalLevels = GAME_CONFIG.UPGRADES.reduce((sum, u) => sum + (state.upgrades[u.id] || 0), 0);
  const maxTotalLevels = GAME_CONFIG.UPGRADES.reduce((sum, u) => sum + u.maxLevel, 0);

  const selectedNode =
    SKILL_TREE_CONFIG.find((n) => n.id === selectedId) ?? SKILL_TREE_CONFIG[0];
  const selectedUpgrade = upgradeMap.get(selectedNode.id)!;
  const selectedLevel = state.upgrades[selectedUpgrade.id] || 0;
  const selectedIsMax = selectedLevel >= selectedUpgrade.maxLevel;
  const selectedPrereqMet = isNodeUnlocked(selectedNode);
  const selectedCost = selectedIsMax
    ? 0
    : selectedUpgrade.costs[selectedLevel] ?? selectedUpgrade.costs[selectedUpgrade.costs.length - 1];
  const selectedBalance = selectedUpgrade.currency === 'coins' ? state.coins : state.stardust;
  const selectedCanAfford = selectedPrereqMet && !selectedIsMax && selectedBalance >= selectedCost;

  const handleUpgradeClick = () => {
    if (!selectedCanAfford) return;
    onBuyUpgrade(selectedUpgrade);
    setBloomCounters((prev) => ({
      ...prev,
      [selectedUpgrade.id]: (prev[selectedUpgrade.id] || 0) + 1,
    }));
  };

  return (
    <div className="space-y-6 animate-soft-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#243840] pb-5">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#f3eddf] tracking-wide">
            星芽樹
          </h2>
          <p className="mt-2 text-sm text-[#a5b5ba]">
            以茶資與星塵滋養枯枝，點亮每一枚芽點便會永久綻放葉片，伴隨所有月相輪迴。
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs sm:text-sm tabular-nums text-[#b8c9cc] shrink-0">
          <span>
            已綻放 <strong className="text-[#a6e3c9] font-semibold">{bloomedCount}</strong> / {SKILL_TREE_CONFIG.length}
          </span>
          <span aria-hidden="true" className="text-[#455c64]">·</span>
          <span>
            總葉級 <strong className="text-[#f0d79a] font-semibold">{totalLevels}</strong> / {maxTotalLevels}
          </span>
        </div>
      </div>

      {/* Main Layout: Interactive SVG Tree + Inspector Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Tree Canvas */}
        <section className="lg:col-span-8 rounded-xl bg-[#0e191c]/88 border border-[#2a4242] corner-ornament overflow-hidden p-3 sm:p-4">
          <svg
            viewBox="0 0 640 440"
            className="w-full h-auto block select-none"
            role="group"
            aria-label="星芽樹技能節點"
          >
            <defs>
              <radialGradient id="treeCanopyGlow" cx="50%" cy="46%" r="52%">
                <stop offset="0%" stopColor="#6fb5a6" stopOpacity="0.16" />
                <stop offset="65%" stopColor="#17302d" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#0e191c" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="trunkGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#26201a" />
                <stop offset="48%" stopColor="#463a2e" />
                <stop offset="100%" stopColor="#231d18" />
              </linearGradient>
              <radialGradient id="soilMound" cx="50%" cy="20%" r="75%">
                <stop offset="0%" stopColor="#253b37" />
                <stop offset="100%" stopColor="#0e181a" />
              </radialGradient>
            </defs>

            {/* Ambient canopy glow */}
            <ellipse cx="320" cy="205" rx="255" ry="175" fill="url(#treeCanopyGlow)" />

            {/* Mossy stone sanctuary mound */}
            <ellipse cx="320" cy="404" rx="185" ry="26" fill="url(#soilMound)" opacity="0.9" />
            <path
              d="M170 404 Q320 374 470 404"
              stroke="#46685f"
              strokeWidth="1.2"
              fill="none"
              opacity="0.6"
            />

            {/* Main bare trunk & roots */}
            <path
              d="M276 402 C294 378, 304 348, 306 312 C308 272, 310 246, 314 218 C318 202, 322 202, 326 218 C330 246, 332 272, 334 312 C336 348, 346 378, 364 402 C346 394, 332 396, 320 398 C308 396, 294 394, 276 402 Z"
              fill="url(#trunkGrad)"
              stroke="#5a4b3b"
              strokeWidth="1"
            />
            {/* Secondary anchoring roots */}
            <g stroke="#3f3429" strokeWidth="4" strokeLinecap="round" fill="none">
              <path d="M294 388 C264 392, 232 398, 208 408" />
              <path d="M346 388 C376 392, 408 398, 432 408" />
            </g>
            {/* Subtle bark contour */}
            <g stroke="#6a5946" strokeWidth="0.9" fill="none" opacity="0.45">
              <path d="M312 372 C314 330, 316 286, 318 242" />
              <path d="M326 364 C324 328, 324 290, 322 252" />
            </g>

            {/* Secondary bare decorative twigs so tree reads clearly even at Lv.0 */}
            <g stroke="#3a3f42" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.72">
              <path d="M242 296 C230 284, 224 270, 222 258" />
              <path d="M398 296 C410 284, 416 270, 418 258" />
              <path d="M168 228 C142 218, 128 206, 118 194" />
              <path d="M472 228 C498 218, 512 206, 522 194" />
              <path d="M320 158 C296 146, 280 132, 272 118" />
              <path d="M320 158 C344 146, 360 132, 368 118" />
            </g>

            {/* Skill branches connecting trunk & nodes */}
            {SKILL_TREE_CONFIG.map((node) => {
              const lv = state.upgrades[node.id] || 0;
              const unlocked = isNodeUnlocked(node);
              const lit = lv >= 1;
              return (
                <g key={`branch-${node.id}`}>
                  <path
                    d={node.branchPath}
                    stroke={lit ? '#5e4f3d' : '#3a4142'}
                    strokeWidth={node.id === 'ancient_recipe_book' ? 8 : 7}
                    strokeLinecap="round"
                    fill="none"
                  />
                  {/* Subtle inner luminous vein when lit or ready */}
                  {(lit || unlocked) && (
                    <path
                      d={node.branchPath}
                      stroke={lit ? node.leafColor : '#8c7e58'}
                      strokeWidth={lit ? 2.2 : 1.1}
                      strokeLinecap="round"
                      strokeDasharray={lit ? undefined : '4 8'}
                      opacity={lit ? 0.85 : 0.45}
                      fill="none"
                    />
                  )}
                </g>
              );
            })}

            {/* Clickable Bud / Leaf Nodes */}
            {SKILL_TREE_CONFIG.map((node) => {
              const upg = upgradeMap.get(node.id)!;
              const lv = state.upgrades[node.id] || 0;
              const prereqMet = isNodeUnlocked(node);
              const isSelected = selectedId === node.id;
              const isMax = lv >= upg.maxLevel;
              const cost = isMax ? 0 : upg.costs[lv] ?? upg.costs[upg.costs.length - 1];
              const bal = upg.currency === 'coins' ? state.coins : state.stardust;
              const affordable = prereqMet && !isMax && bal >= cost;
              const bloomKey = bloomCounters[node.id] || 0;

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={() => setSelectedId(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(node.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${upg.name}，目前等級 ${lv} / ${upg.maxLevel}`}
                  className="cursor-pointer outline-none"
                >
                  {/* Soft ambient halo when bloomed or affordable */}
                  {(lv >= 1 || affordable) && (
                    <circle
                      r={lv >= 1 ? 36 : 26}
                      fill={lv >= 1 ? node.leafGlow : '#d9b46a'}
                      opacity={lv >= 1 ? 0.14 : 0.16}
                      className={affordable && lv === 0 ? 'animate-breathe-glow' : undefined}
                    />
                  )}

                  {/* Selected dashed ring */}
                  {isSelected && (
                    <circle
                      r={lv >= 1 ? 34 : 23}
                      fill="none"
                      stroke="#f0d79a"
                      strokeWidth="1.6"
                      strokeDasharray="4 4"
                    />
                  )}

                  {/* Either bare bud marker (lv=0) or bloomed styled leaf (lv>=1) */}
                  {lv === 0 ? (
                    <g>
                      <circle
                        r="14"
                        fill={prereqMet ? '#192a2a' : '#121a1e'}
                        stroke={affordable ? '#f0d79a' : prereqMet ? '#6fb5a6' : '#3a4c52'}
                        strokeWidth={isSelected ? '2.2' : '1.6'}
                      />
                      <circle
                        r="5"
                        fill={affordable ? '#f0d79a' : prereqMet ? '#a6e3c9' : '#4a5c62'}
                      />
                    </g>
                  ) : (
                    <g
                      key={`bloom-${bloomKey}`}
                      className="animate-leaf-bloom"
                      style={{ transformOrigin: '0px 0px' }}
                    >
                      <g transform={`rotate(${node.leafAngle})`}>
                        <BloomLeafArtwork
                          style={node.leafStyle}
                          color={node.leafColor}
                          glow={node.leafGlow}
                          level={lv}
                        />
                      </g>
                    </g>
                  )}

                  {/* Crisp low-clutter label */}
                  <g transform="translate(0, 40)">
                    <text
                      textAnchor="middle"
                      fill={isSelected ? '#f7e9c3' : lv >= 1 ? '#e8ece6' : prereqMet ? '#c1cfd1' : '#6c8087'}
                      fontSize="12"
                      fontFamily="var(--font-serif-tc)"
                      fontWeight={isSelected ? '600' : '500'}
                    >
                      {upg.name}
                    </text>
                    <text
                      y="15"
                      textAnchor="middle"
                      fill={lv >= 1 ? '#a6e3c9' : affordable ? '#f0d79a' : '#73878e'}
                      fontSize="10.5"
                    >
                      {isMax ? '已滿枝' : lv === 0 ? (affordable ? '可點亮' : prereqMet ? '待滋養' : '前置未開') : `Lv.${lv}/${upg.maxLevel}`}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>

          <div className="mt-2 pt-3 border-t border-[#1e3034] flex flex-wrap items-center justify-between gap-2 text-xs text-[#889ea5] px-1">
            <span>點擊枝椏上的芽點或葉片即可檢視與升級</span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#4a5c62]" aria-hidden="true" />
                未開
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#f0d79a]" aria-hidden="true" />
                可點亮
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#a6e3c9]" aria-hidden="true" />
                已長葉
              </span>
            </div>
          </div>
        </section>

        {/* Right Detail & Upgrade Panel */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl bg-[#121e25] border border-[#2c4548] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-[#8fa6ab]">{selectedNode.branchLabel}</div>
                <h3 className="font-display text-xl text-[#f4eee0] mt-0.5">{selectedUpgrade.name}</h3>
              </div>
              <span
                className={`text-xs font-medium shrink-0 tabular-nums ${
                  selectedLevel >= 1
                    ? 'text-[#a6e3c9]'
                    : selectedPrereqMet
                      ? 'text-[#f0d79a]'
                      : 'text-[#7c9299]'
                }`}
              >
                Lv. {selectedLevel} / {selectedUpgrade.maxLevel}
              </span>
            </div>

            {/* Level pips */}
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {Array.from({ length: selectedUpgrade.maxLevel }, (_, i) => (
                <div
                  key={i}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    i < selectedLevel ? 'bg-[#a6e3c9]' : 'bg-[#20333a]'
                  }`}
                />
              ))}
            </div>

            <p className="text-sm text-[#aebfc3] leading-relaxed">{selectedUpgrade.description}</p>

            {/* Effect summary */}
            <div className="rounded-lg bg-[#0d161b] border border-[#22353d] p-3.5 space-y-1.5 text-xs tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#879ca3]">目前效果</span>
                <span className="text-[#e8e3d6]">
                  {selectedLevel === 0 ? '尚未點亮' : selectedUpgrade.effectLabel(selectedLevel)}
                </span>
              </div>
              {!selectedIsMax && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#879ca3]">下一級</span>
                  <span className="text-[#a6e3c9]">
                    {selectedUpgrade.effectLabel(selectedLevel + 1)}
                  </span>
                </div>
              )}
            </div>

            {/* Prerequisite notice */}
            {selectedNode.requiresAny.length > 0 && (
              <div className="text-xs space-y-1">
                <div className="text-[#8da2a8]">
                  前置節點（{selectedNode.requiresAny.length > 1 ? '點亮任一即可' : '需先點亮'}）：
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedNode.requiresAny.map((reqId) => {
                    const reqCfg = upgradeMap.get(reqId)!;
                    const done = (state.upgrades[reqId] || 0) >= 1;
                    return (
                      <button
                        key={reqId}
                        type="button"
                        onClick={() => setSelectedId(reqId)}
                        className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                          done
                            ? 'bg-[#17302c] border-[#437568] text-[#a6e3c9]'
                            : 'bg-[#182328] border-[#31444c] text-[#9cb0b5] hover:border-[#d9b46a]'
                        }`}
                      >
                        {done ? '✓ ' : ''}
                        {reqCfg.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Upgrade Action Button */}
            {selectedIsMax ? (
              <div className="py-2.5 text-center rounded-lg bg-[#162825] border border-[#3a6258] text-sm text-[#a6e3c9] font-medium">
                此枝已滿枝綻放
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="text-[#8ea3a8]">培育所需</span>
                  <span className="inline-flex items-center gap-1.5 text-[#f0d79a] font-semibold">
                    <ResourceIcon id={selectedUpgrade.currency} size={15} />
                    {selectedCost}
                    <span className="text-[#788e95] font-normal">
                      （現有 {selectedBalance}）
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleUpgradeClick}
                  disabled={!selectedCanAfford}
                  className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                    selectedCanAfford
                      ? 'bg-[#d9b46a] text-[#11181c] hover:bg-[#f0d79a] active:scale-[0.98]'
                      : 'bg-[#19262d] text-[#6d8289] border border-[#253840] cursor-not-allowed'
                  }`}
                >
                  {!selectedPrereqMet
                    ? '尚未解鎖前置枝節'
                    : selectedBalance < selectedCost
                      ? `${GAME_CONFIG.RESOURCES[selectedUpgrade.currency].name}不足`
                      : selectedLevel === 0
                        ? '點亮星芽・長出新葉'
                        : `培育升級至 Lv.${selectedLevel + 1}`}
                </button>
              </div>
            )}
          </div>

          {/* Quick node list for accessibility & rapid switching */}
          <div className="rounded-xl bg-[#101a20]/90 border border-[#22343d] divide-y divide-[#1c2d34]">
            {SKILL_TREE_CONFIG.map((node) => {
              const upg = upgradeMap.get(node.id)!;
              const lv = state.upgrades[upg.id] || 0;
              const active = selectedId === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedId(node.id)}
                  className={`w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                    active ? 'bg-[#1b2e33] text-[#f3eddf]' : 'text-[#9bb0b5] hover:bg-[#15242b]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: lv >= 1 ? node.leafColor : isNodeUnlocked(node) ? '#d9b46a' : '#3a4c52',
                      }}
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium">{upg.name}</span>
                  </span>
                  <span className="tabular-nums shrink-0 text-[#88a0a5]">
                    {lv}/{upg.maxLevel}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
