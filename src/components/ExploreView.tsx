import {
  GAME_CONFIG,
  getDerivedStats,
  getSatchelTotal,
  type ActiveExpedition,
  type GameSaveState,
  type LeafId,
  type MoonPhaseConfig,
  type NodeConfig,
} from '../gameConfig';
import { MoonIcon, NodeIcon, ResourceIcon, StatIcon } from './Icons';
import { NodeIllustration } from './Artwork';

interface ExploreViewProps {
  state: GameSaveState;
  moon: MoonPhaseConfig;
  onStartExpedition: () => void;
  onSelectNode: (node: NodeConfig) => void;
  onSpiritChoice: (choiceId: 'offer_dew' | 'walk_past') => void;
  onContinueStep: () => void;
  onFinishExpedition: (destination?: 'yard' | 'teahouse') => void;
  onGoYard?: () => void;
  onGoTeaHouse: () => void;
  onSettleNow: () => void;
}

const FOREST_SPORES = [
  { left: '8%', top: '76%', delay: '0s', duration: '8.2s', size: 4 },
  { left: '19%', top: '62%', delay: '1.8s', duration: '9.4s', size: 3 },
  { left: '31%', top: '82%', delay: '0.7s', duration: '7.6s', size: 5 },
  { left: '46%', top: '68%', delay: '2.9s', duration: '10.2s', size: 3 },
  { left: '59%', top: '79%', delay: '1.2s', duration: '8.6s', size: 4 },
  { left: '72%', top: '60%', delay: '3.6s', duration: '9.0s', size: 3 },
  { left: '84%', top: '74%', delay: '2.1s', duration: '7.8s', size: 5 },
  { left: '92%', top: '56%', delay: '0.4s', duration: '8.9s', size: 3 },
];

function MistForestAtmosphere({ miasmaRatio }: { miasmaRatio: number }) {
  const sporeColor = miasmaRatio > 0.6 ? '#e8a38d' : miasmaRatio > 0.35 ? '#f0d79a' : '#a6e3c9';
  return (
    <div className="pointer-events-none fixed inset-0 z-[1] overflow-hidden" aria-hidden="true">
      <svg
        viewBox="0 0 240 240"
        className="animate-tree-sway absolute -bottom-6 -left-10 w-44 sm:w-56 opacity-45"
        fill="#081115"
      >
        <path d="M120 24 L152 88 H134 L168 148 H144 L182 220 H58 L96 148 H72 L106 88 H88 Z" />
        <rect x="110" y="210" width="20" height="34" />
      </svg>
      <svg
        viewBox="0 0 240 240"
        className="animate-tree-sway absolute -bottom-8 -right-12 w-48 sm:w-64 opacity-40"
        style={{ animationDelay: '-3.5s', animationDuration: '11s' }}
        fill="#091318"
      >
        <path d="M120 18 L156 84 H136 L174 146 H148 L188 222 H52 L92 146 H66 L104 84 H84 Z" />
        <rect x="110" y="212" width="20" height="32" />
      </svg>
      <div
        className="animate-mist-drift absolute bottom-0 left-[-10%] right-[-10%] h-40 opacity-50"
        style={{
          background:
            miasmaRatio > 0.45
              ? 'radial-gradient(ellipse 65% 70% at 50% 100%, rgba(188, 110, 88, 0.24), transparent 72%)'
              : 'radial-gradient(ellipse 65% 70% at 50% 100%, rgba(111, 181, 166, 0.22), transparent 72%)',
        }}
      />
      {FOREST_SPORES.map((s, idx) => (
        <span
          key={idx}
          className="animate-spore-float absolute rounded-full"
          style={{
            left: s.left,
            top: s.top,
            width: `${s.size}px`,
            height: `${s.size}px`,
            backgroundColor: sporeColor,
            boxShadow: `0 0 10px ${sporeColor}`,
            animationDelay: s.delay,
            animationDuration: s.duration,
          }}
        />
      ))}
    </div>
  );
}

const RISK_STYLE: Record<NodeConfig['riskLabel'], { text: string; bg: string; border: string }> = {
  平穩: { text: 'text-[#a6ebd2]', bg: 'bg-[#17302d]/90', border: 'border-[#3d7367]' },
  微險: { text: 'text-[#f2b8a5]', bg: 'bg-[#35201e]/90', border: 'border-[#7c4940]' },
  奇遇: { text: 'text-[#f6dfa2]', bg: 'bg-[#312b1b]/90', border: 'border-[#7a683f]' },
  休憩: { text: 'text-[#aee6f2]', bg: 'bg-[#162d36]/90', border: 'border-[#3c6f7e]' },
};

function getLootChips(node: NodeConfig): Array<{ icon: LeafId | 'dew' | 'stardust'; text: string }> {
  const chips: Array<{ icon: LeafId | 'dew' | 'stardust'; text: string }> = [];
  for (const [key, val] of Object.entries(node.loot)) {
    if (val && val > 0) {
      const id = key as LeafId;
      chips.push({ icon: id, text: `${GAME_CONFIG.RESOURCES[id].name} +${val}` });
    }
  }
  if (node.dewDelta > 0) chips.push({ icon: 'dew', text: `晨露 +${node.dewDelta}` });
  if (node.stardustRange[1] > 0) {
    chips.push({
      icon: 'stardust',
      text:
        node.stardustRange[0] === node.stardustRange[1]
          ? `星塵 +${node.stardustRange[0]}`
          : `星塵 +${node.stardustRange[0]}~${node.stardustRange[1]}`,
    });
  }
  return chips;
}

function MeterBar({
  icon,
  label,
  value,
  max,
  colorClass,
  note,
}: {
  icon: 'stamina' | 'miasma' | 'satchel';
  label: string;
  value: number;
  max: number;
  colorClass: string;
  note?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round((value / Math.max(1, max)) * 100)));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs gap-2">
        <span className="inline-flex items-center gap-1.5 text-[#aebfc4]">
          <StatIcon id={icon} size={16} />
          {label}
        </span>
        <span className="text-[#efe9dc] tabular-nums">
          {value} / {max}
          {note ? <span className="text-[#e8a895] ml-1.5">· {note}</span> : null}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-[#0c1419] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-200 ${colorClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function StepPath({ currentStep, done }: { currentStep: number; done: boolean }) {
  const total = GAME_CONFIG.EXPEDITION.totalSteps;
  return (
    <div className="flex items-center justify-between gap-2 py-1" aria-label={`探索進度：第 ${currentStep} 步，共 ${total} 步`}>
      {Array.from({ length: total }, (_, idx) => {
        const num = idx + 1;
        const completed = done || num < currentStep;
        const active = !done && num === currentStep;
        return (
          <div key={num} className="flex items-center flex-1 last:flex-none">
            <div
              className={`h-9 w-9 rounded-full flex items-center justify-center text-sm font-medium tabular-nums shrink-0 border transition-colors ${
                completed
                  ? 'bg-[#264943] border-[#6fb5a6] text-[#cbf2e6]'
                  : active
                    ? 'bg-[#d9b46a] border-[#f0d79a] text-[#11181c] font-semibold shadow-[0_0_16px_rgba(217,180,106,0.35)]'
                    : 'bg-[#121e25] border-[#2c4048] text-[#7a9097]'
              }`}
            >
              {num}
            </div>
            {num < total && (
              <div
                className={`h-[1.5px] flex-1 mx-2 ${
                  completed ? 'bg-[#6fb5a6]/75' : 'bg-[#263a42]'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function ExpeditionSummary({
  exp,
  isRetreat,
  onConfirm,
}: {
  exp: ActiveExpedition;
  isRetreat: boolean;
  onConfirm: (destination: 'yard' | 'teahouse') => void;
}) {
  const lootToShow = isRetreat && exp.retreatKeptLoot ? exp.retreatKeptLoot : exp.loot;
  const totalLeaves = getSatchelTotal(lootToShow);

  return (
    <section className="rounded-xl bg-[#121e25] border border-[#2f4650] corner-ornament p-6 sm:p-8 max-w-2xl mx-auto animate-soft-in">
      <div className="flex items-center gap-4 mb-5">
        <NodeIcon type={isRetreat ? 'rest_point' : 'ancient_tree'} size={48} />
        <div>
          <div className="flex items-center gap-2 text-xs text-[#9cb0b5] mb-1">
            <span>{isRetreat ? '提前撤退' : '順利返屋'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">抵達第 {exp.step} / {GAME_CONFIG.EXPEDITION.totalSteps} 步</span>
          </div>
          <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#f3eddf]">
            {isRetreat ? '濃霧漸起，先回屋歇息' : '滿載茶香，平安歸途'}
          </h3>
        </div>
      </div>

      <p className="text-sm text-[#aebfc4] leading-relaxed mb-6">
        {isRetreat
          ? exp.retreatReason === 'miasma'
            ? '瘴氣超過承擔上限，你循著屋簷燈光匆忙折返。所幸保住了部分茶葉與保底星塵，這趟沒有白走。'
            : '體力見底，霧徑愈發沉重。你穩住呼吸提早撤退，帶回保底星塵與半數採得茶葉。'
          : '五步霧林採集順利完成！帶回的嫩芽已收入茶櫃，可前往茶屋趁今夜月相沖泡奉茶。'}
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#243840] mb-6">
        <div>
          <div className="text-xs text-[#83979e] mb-1 inline-flex items-center gap-1">
            <StatIcon id="satchel" size={14} />帶回茶葉
          </div>
          <div className="text-lg font-semibold text-[#efe9dc] tabular-nums">{totalLeaves} 葉</div>
        </div>
        <div>
          <div className="text-xs text-[#83979e] mb-1 inline-flex items-center gap-1">
            <ResourceIcon id="stardust" size={14} />{isRetreat ? '保底星塵' : '獲得星塵'}
          </div>
          <div className="text-lg font-semibold text-[#a6e3c9] tabular-nums">
            +{isRetreat ? exp.retreatFloorStardust ?? 0 : exp.earnedStardust}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#83979e] mb-1 inline-flex items-center gap-1">
            <ResourceIcon id="dew" size={14} />獲得晨露
          </div>
          <div className="text-lg font-semibold text-[#89cbda] tabular-nums">+{exp.earnedDew}</div>
        </div>
        <div>
          <div className="text-xs text-[#83979e] mb-1 inline-flex items-center gap-1">
            <StatIcon id="stamina" size={14} />剩餘體力
          </div>
          <div className="text-lg font-semibold text-[#efe9dc] tabular-nums">{exp.stamina}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#c4d1d4] mb-6">
        {(['star_sprout', 'mist_leaf', 'moon_bud'] as const).map((id) => (
          <div key={id} className="inline-flex items-center gap-1.5">
            <ResourceIcon id={id} size={18} />
            <span>{GAME_CONFIG.RESOURCES[id].name}</span>
            <span className="font-semibold text-[#f3eddf] tabular-nums">+{lootToShow[id] || 0}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onConfirm('teahouse')}
          className="w-full sm:w-auto px-7 py-3 rounded-lg bg-[#d9b46a] text-[#11181c] text-sm font-semibold hover:bg-[#f0d79a] transition-colors cursor-pointer"
        >
          前往茶屋泡茶
        </button>
        <button
          type="button"
          onClick={() => onConfirm('yard')}
          className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#1a2c34] border border-[#3e6166] text-[#dce7e8] text-sm font-medium hover:border-[#6fb5a6] hover:text-[#f3eddf] transition-colors cursor-pointer"
        >
          回到 3D 後院
        </button>
      </div>
    </section>
  );
}

export function ExploreView({
  state,
  moon,
  onStartExpedition,
  onSelectNode,
  onSpiritChoice,
  onContinueStep,
  onFinishExpedition,
  onGoYard,
  onGoTeaHouse,
  onSettleNow,
}: ExploreViewProps) {
  const exp = state.activeExpedition;
  const derived = getDerivedStats(state.upgrades, state.equipment);
  const miasmaRatio = exp ? exp.miasma / Math.max(1, exp.miasmaMax) : 0;

  // Ready / Prep view
  if (!exp) {
    return (
      <div className="relative space-y-6 animate-soft-in">
        <MistForestAtmosphere miasmaRatio={miasmaRatio} />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#243840] pb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#f3eddf] tracking-wide">
              霧林採集
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#a5b5ba]">
              <span>2D 動畫霧林 · 五步節點探索</span>
              <span aria-hidden="true" className="text-[#4a6169]">·</span>
              <span className="inline-flex items-center gap-1.5">
                <MoonIcon phase={moon.id} size={18} />
                {moon.name}：{moon.effectSummary}
              </span>
            </div>
          </div>
          {onGoYard && (
            <button
              type="button"
              onClick={onGoYard}
              className="self-start md:self-auto px-4 py-2 rounded-lg bg-[#16252c] border border-[#2f4951] text-xs sm:text-sm text-[#c8d8db] hover:border-[#6fb5a6] hover:text-[#f3eddf] transition-colors whitespace-nowrap cursor-pointer"
            >
              返回後院
            </button>
          )}
        </div>

        {state.expeditionDoneThisCycle && (
          <div className="relative z-10 rounded-xl bg-[#16272c] border border-[#3f6c64] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#cbe2dc]">
              本輪已外出採集歸來，建議先至「茶屋」依今夜月相泡茶並結算，以推進月相與後院生長。
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onGoYard && (
                <button
                  type="button"
                  onClick={onGoYard}
                  className="px-4 py-2 rounded-lg bg-[#1d2e35] border border-[#365159] text-[#efe9dc] text-sm hover:border-[#6fb5a6] whitespace-nowrap cursor-pointer"
                >
                  回到後院
                </button>
              )}
              <button
                type="button"
                onClick={onGoTeaHouse}
                className="px-4 py-2 rounded-lg bg-[#6fb5a6] text-[#0d1618] text-sm font-semibold hover:bg-[#8ecfc1] whitespace-nowrap cursor-pointer"
              >
                前往茶屋
              </button>
              <button
                type="button"
                onClick={onSettleNow}
                className="px-4 py-2 rounded-lg bg-[#1d2e35] text-[#efe9dc] text-sm hover:bg-[#273d46] whitespace-nowrap cursor-pointer"
              >
                直接推進月相
              </button>
            </div>
          </div>
        )}

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section className="lg:col-span-7 rounded-xl bg-[#121e25] border border-[#263a42] overflow-hidden flex flex-col justify-between">
            <div className="relative">
              <NodeIllustration type="ancient_tree" className="h-36 sm:h-40" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121e25] via-[#121e25]/35 to-transparent" />
              <h3 className="font-display text-2xl text-[#f3eddf] absolute bottom-3 left-6">
                整裝入林
              </h3>
            </div>

            <div className="p-6 pt-3 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-sm text-[#a8b8bd] leading-relaxed mb-6">
                  每趟探索包含 {GAME_CONFIG.EXPEDITION.totalSteps} 個步進節點，每步提供 {GAME_CONFIG.EXPEDITION.choicesPerStep} 張路線插畫卡可選。
                  留意行囊上限、體力與瘴氣；即使提前撤退，仍會保留部分茶葉與保底星塵。
                </p>

                <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#243840] mb-6">
                  <div>
                    <div className="text-xs text-[#889ea5] mb-1.5 inline-flex items-center gap-1.5">
                      <StatIcon id="stamina" size={16} />體力上限
                    </div>
                    <div className="text-xl font-semibold text-[#efe9dc] tabular-nums">{derived.staminaMax}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#889ea5] mb-1.5 inline-flex items-center gap-1.5">
                      <StatIcon id="resistance" size={16} />瘴氣抗性
                    </div>
                    <div className="text-xl font-semibold text-[#efe9dc] tabular-nums">{derived.miasmaMax}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#889ea5] mb-1.5 inline-flex items-center gap-1.5">
                      <StatIcon id="satchel" size={16} />行囊容量
                    </div>
                    <div className="text-xl font-semibold text-[#f0d79a] tabular-nums">{derived.satchelLimit} 葉</div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-[#8fa2a8] tabular-nums">
                  瘴氣倍率：×{moon.exploreMiasmaMultiplier.toFixed(2)} · 撤退保底星塵：{GAME_CONFIG.EXPEDITION.retreatBaseStardust}+
                </div>
                <button
                  type="button"
                  onClick={onStartExpedition}
                  className="px-8 py-3 rounded-lg bg-[#d9b46a] text-[#11181c] text-sm font-semibold hover:bg-[#f0d79a] active:scale-[0.98] transition-all cursor-pointer"
                >
                  出發採集
                </button>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 rounded-xl bg-[#121e25] border border-[#263a42] p-6">
            <h3 className="font-display text-lg text-[#f3eddf] mb-4">霧林節點圖鑑</h3>
            <ul className="space-y-3.5 text-sm">
              {GAME_CONFIG.NODE_POOL.map((node) => {
                const risk = RISK_STYLE[node.riskLabel];
                return (
                  <li key={node.type} className="flex items-start gap-3">
                    <div className="shrink-0 mt-0.5">
                      <NodeIcon type={node.type} size={32} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#efe9dc] font-medium truncate">{node.subtitle}</span>
                        <span className={`text-[11px] shrink-0 ${risk.text}`}>{node.riskLabel}</span>
                      </div>
                      <p className="text-xs text-[#8ca0a6] mt-0.5 truncate">
                        {getLootChips(node).map((c) => c.text).join(' · ') || '依抉擇變化'}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    );
  }

  // Summary screens
  if (exp.phase === 'COMPLETE' || exp.phase === 'RETREAT') {
    return (
      <div className="relative space-y-6 animate-soft-in">
        <MistForestAtmosphere miasmaRatio={miasmaRatio} />
        <div className="relative z-10 border-b border-[#243840] pb-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#f3eddf]">霧林結算</h2>
        </div>
        <div className="relative z-10">
          <ExpeditionSummary
            exp={exp}
            isRetreat={exp.phase === 'RETREAT'}
            onConfirm={(dest) => onFinishExpedition(dest)}
          />
        </div>
      </div>
    );
  }

  const satchelUsed = getSatchelTotal(exp.loot);

  return (
    <div className="relative space-y-6 animate-soft-in">
      <MistForestAtmosphere miasmaRatio={miasmaRatio} />
      {/* Expedition status HUD */}
      <div className="relative z-10 rounded-xl bg-[#121e25]/92 border border-[#263a42] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-2xl font-semibold text-[#f3eddf]">
              霧林第 {exp.step} 步
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#9cb0b5] tabular-nums">
              共 {GAME_CONFIG.EXPEDITION.totalSteps} 步 · <MoonIcon phase={moon.id} size={15} /> {moon.name}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#b5c4c7]">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <ResourceIcon id="star_sprout" size={16} />
              {exp.loot.star_sprout}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <ResourceIcon id="mist_leaf" size={16} />
              {exp.loot.mist_leaf}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <ResourceIcon id="moon_bud" size={16} />
              {exp.loot.moon_bud}
            </span>
            <span className="inline-flex items-center gap-1 text-[#a6e3c9] tabular-nums">
              <ResourceIcon id="stardust" size={16} />+{exp.earnedStardust}
            </span>
          </div>
        </div>

        <StepPath currentStep={exp.step} done={false} />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <MeterBar
            icon="stamina"
            label="體力"
            value={exp.stamina}
            max={exp.staminaMax}
            colorClass={exp.stamina <= 25 ? 'bg-[#cf7c66]' : 'bg-[#6fb5a6]'}
            note={exp.stamina <= 25 ? '吃緊' : undefined}
          />
          <MeterBar
            icon="miasma"
            label="瘴氣"
            value={exp.miasma}
            max={exp.miasmaMax}
            colorClass={exp.miasma >= exp.miasmaMax * 0.72 ? 'bg-[#cf7c66]' : 'bg-[#d9b46a]'}
            note={exp.miasma >= exp.miasmaMax * 0.72 ? '警戒' : undefined}
          />
          <MeterBar
            icon="satchel"
            label="行囊"
            value={satchelUsed}
            max={exp.satchelLimit}
            colorClass={satchelUsed >= exp.satchelLimit ? 'bg-[#f0d79a]' : 'bg-[#89cbda]'}
            note={satchelUsed >= exp.satchelLimit ? '已滿' : undefined}
          />
        </div>
      </div>

      {/* Phase: Illustrated Node Choice Cards */}
      {exp.phase === 'EXPLORING' && (
        <div className="relative z-10 space-y-4">
          <div className="flex items-baseline justify-between">
            <h3 className="font-display text-xl text-[#efe9dc]">擇一路線前進</h3>
            <span className="text-xs text-[#889ca3]">點擊卡片進入該節點</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {exp.choices.map((node, idx) => {
              const adjMiasma =
                node.miasmaDelta > 0
                  ? Math.round(node.miasmaDelta * moon.exploreMiasmaMultiplier)
                  : node.miasmaDelta;
              const risk = RISK_STYLE[node.riskLabel];
              const lootChips = getLootChips(node);

              return (
                <button
                  key={`${node.type}-${idx}`}
                  type="button"
                  onClick={() => onSelectNode(node)}
                  className="teahouse-card teahouse-card-interactive group text-left rounded-xl bg-[#121e25] border border-[#2b4049] overflow-hidden flex flex-col justify-between hover:border-[#d9b46a] hover:shadow-[0_12px_28px_rgba(0,0,0,0.28)] active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0d79a]"
                >
                  {/* Dedicated top illustration banner */}
                  <div className="relative overflow-hidden border-b border-[#22343d]">
                    <NodeIllustration type={node.type} className="transition-transform duration-300 group-hover:scale-[1.03]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#121e25]/75 via-transparent to-transparent" />
                    <span
                      className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${risk.bg} ${risk.border} ${risk.text}`}
                    >
                      {node.riskLabel}
                    </span>
                    <div className="absolute bottom-2 left-3 flex items-center gap-2">
                      <NodeIcon type={node.type} size={28} />
                      <span className="text-xs text-[#d6e0e2] font-medium">{node.subtitle}</span>
                    </div>
                  </div>

                  {/* Card content + forecast badges */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <h4 className="font-display text-xl text-[#f3eddf] mb-2">{node.title}</h4>
                      <div className="flex flex-wrap gap-1.5">
                        {lootChips.length > 0 ? (
                          lootChips.map((chip, cIdx) => (
                            <span
                              key={cIdx}
                              className="inline-flex items-center gap-1 text-xs text-[#c7d7d9] bg-[#182730] px-2 py-1 rounded-md tabular-nums"
                            >
                              <ResourceIcon id={chip.icon} size={14} />
                              {chip.text}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-[#d9c79b] bg-[#21251f] px-2 py-1 rounded-md">
                            觸發隨機霧靈抉擇
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Risk/Cost footer */}
                    <div className="pt-3 border-t border-[#22343c] grid grid-cols-2 gap-2 text-xs tabular-nums">
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          node.staminaDelta >= 0 ? 'text-[#9ce0c7]' : 'text-[#c9b99e]'
                        }`}
                      >
                        <StatIcon id="stamina" size={14} />
                        體力 {node.staminaDelta >= 0 ? `+${node.staminaDelta}` : node.staminaDelta}
                      </span>
                      <span
                        className={`inline-flex items-center justify-end gap-1.5 ${
                          adjMiasma <= 0 ? 'text-[#8fd3e2]' : 'text-[#e8a38d]'
                        }`}
                      >
                        <StatIcon id="miasma" size={14} />
                        瘴氣 {adjMiasma > 0 ? `+${adjMiasma}` : adjMiasma}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Phase: Mist Spirit Dilemma */}
      {exp.phase === 'SPIRIT_CHOICE' && (
        <section className="relative z-10 rounded-xl bg-[#132127]/95 border border-[#4f7770] overflow-hidden max-w-2xl mx-auto animate-soft-in">
          <div className="relative">
            <NodeIllustration type="mist_spirit" className="h-36" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#132127] via-transparent to-transparent" />
            <div className="absolute bottom-3 left-6">
              <div className="text-xs text-[#f0d79a]">霧靈事件</div>
              <h3 className="font-display text-2xl text-[#f3eddf]">燈影霧靈</h3>
            </div>
          </div>

          <div className="p-6 pt-3">
            <p className="text-sm text-[#b4c4c8] leading-relaxed mb-6">
              微黃紙燈緩緩飄至眼前，霧中傳來輕柔鈴聲。若願分予一滴晨露，或許能換得月下珍芽。
              （目前晨露：<span className="tabular-nums text-[#89cbda] font-semibold">{state.dew}</span>）
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GAME_CONFIG.SPIRIT_CHOICES.map((choice) => {
                const disabled = choice.dewCost > state.dew;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSpiritChoice(choice.id)}
                    className={`teahouse-card teahouse-card-interactive text-left rounded-lg p-4 border cursor-pointer ${
                      disabled
                        ? 'bg-[#101a20] border-[#25353c] text-[#61767d] cursor-not-allowed'
                        : 'bg-[#1b2d34] border-[#3d6569] hover:border-[#f0d79a] text-[#efe9dc]'
                    }`}
                  >
                    <div className="font-semibold text-sm mb-1 inline-flex items-center gap-1.5">
                      {choice.dewCost > 0 ? <ResourceIcon id="dew" size={15} /> : <NodeIcon type="mist_spirit" size={18} />}
                      {choice.label}
                    </div>
                    <div className="text-xs text-[#9cb0b5] leading-relaxed">{choice.detail}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Phase: Node Outcome */}
      {exp.phase === 'OUTCOME' && exp.lastOutcome && (
        <section className="relative z-10 rounded-xl bg-[#121e25]/95 border border-[#2f4750] corner-ornament overflow-hidden max-w-2xl mx-auto animate-soft-in">
          {exp.selectedNode && (
            <div className="relative">
              <NodeIllustration type={exp.selectedNode.type} className="h-32" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121e25] via-[#121e25]/30 to-transparent" />
              <div className="absolute bottom-2.5 left-6 flex items-center gap-2.5">
                <NodeIcon type={exp.selectedNode.type} size={32} />
                <div>
                  <div className="text-[11px] text-[#a5b5ba]">第 {exp.step} 步結果</div>
                  <h3 className="font-display text-2xl text-[#f3eddf]">{exp.lastOutcome.title}</h3>
                </div>
              </div>
            </div>
          )}
          <div className="p-6">
            <p className="text-sm text-[#b2c2c6] leading-relaxed mb-5">{exp.lastOutcome.text}</p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm mb-6">
              {exp.lastOutcome.gains.map((g, i) => (
                <span key={i} className="text-[#9fe0c6] tabular-nums">{g}</span>
              ))}
              {exp.lastOutcome.warnings.map((w, i) => (
                <span key={i} className="text-[#e8a38d]">{w}</span>
              ))}
            </div>

            <button
              type="button"
              onClick={onContinueStep}
              className="w-full sm:w-auto px-7 py-3 rounded-lg bg-[#d9b46a] text-[#11181c] text-sm font-semibold hover:bg-[#f0d79a] transition-colors cursor-pointer"
            >
              {exp.step >= GAME_CONFIG.EXPEDITION.totalSteps ? '收起行囊・結算返屋' : '繼續前進'}
            </button>
          </div>
        </section>
      )}

      {/* Compact expedition trail log */}
      {exp.log.length > 0 && (
        <div className="relative z-10 pt-4 border-t border-[#21333b]">
          <div className="text-xs text-[#7d9299] mb-2">此行札記</div>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#9cb0b5]">
            {exp.log.map((item, idx) => (
              <span key={idx} className="tabular-nums">
                {item.step}. {item.title}（{item.summary}）
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
