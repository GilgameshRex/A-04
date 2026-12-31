import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, Save, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import {
  AFFINITY_LEVEL_LABELS,
  CODEX_LEAVES,
  CODEX_MOON_EVENTS,
  createInitialState,
  DECORATION_CATALOG,
  EQUIPMENT_CATALOG,
  GAME_CONFIG,
  getAffinityLevel,
  getCurrentMoon,
  getDerivedStats,
  getSatchelTotal,
  GUEST_ROSTER,
  MOON_PHASE_TO_EVENT_ID,
  SKILL_TREE_CONFIG,
  type ActiveExpedition,
  type CodexState,
  type DecorationId,
  type GameSaveState,
  type GuestId,
  type IncenseId,
  type LeafId,
  type MoonEventId,
  type MoonPhaseConfig,
  type NodeConfig,
  type RecipeConfig,
  type TabId,
  type TeapotId,
  type UpgradeConfig,
} from './gameConfig';
import { clearSaveStorage, loadSaveFromStorage, persistSaveToStorage } from './storage';
import { resumeAmbientOnGesture, setAmbientScene, setAudioMuted, teaAudio } from './audio';
import { MoonIcon, ResourceIcon } from './components/Icons';
import { TitleScreen } from './components/TitleScreen';
import { Yard3DScene } from './components/Yard3DScene';
import { ExploreView } from './components/ExploreView';
import { TeaHouse3DScene } from './components/TeaHouse3DScene';
import { type BrewResultInfo } from './components/TeaHouseView';
import { SkillTreeView } from './components/SkillTreeView';
import { CodexView } from './components/CodexView';
import { SaveModal } from './components/SaveModal';
import { GuideModal } from './components/GuideModal';
import { PageBackdrop } from './components/PageBackdrop';
import { BrewMiniGameModal, type BrewMiniGameResult } from './components/BrewMiniGameModal';

function pushUnique<T extends string>(list: T[], value: T): { next: T[]; added: boolean } {
  if (list.includes(value)) return { next: list, added: false };
  return { next: [...list, value], added: true };
}

function recordLeafDiscovery(codex: CodexState, leafId: LeafId): { codex: CodexState; addedLabel: string | null } {
  const s = pushUnique(codex.seen.leaves, leafId);
  const d = pushUnique(codex.discovered.leaves, leafId);
  if (!d.added) return { codex, addedLabel: null };
  const name = CODEX_LEAVES.find((l) => l.id === leafId)?.name ?? leafId;
  return {
    codex: {
      ...codex,
      seen: { ...codex.seen, leaves: s.next },
      discovered: { ...codex.discovered, leaves: d.next },
    },
    addedLabel: `新收錄・茶葉「${name}」`,
  };
}

function recordMoonEventDiscovery(
  codex: CodexState,
  eventId: MoonEventId
): { codex: CodexState; addedLabel: string | null } {
  const s = pushUnique(codex.seen.moonEvents, eventId);
  const d = pushUnique(codex.discovered.moonEvents, eventId);
  if (!d.added) return { codex, addedLabel: null };
  const name = CODEX_MOON_EVENTS.find((m) => m.id === eventId)?.name ?? eventId;
  return {
    codex: {
      ...codex,
      seen: { ...codex.seen, moonEvents: s.next },
      discovered: { ...codex.discovered, moonEvents: d.next },
    },
    addedLabel: `新收錄・月相事件「${name}」`,
  };
}

function pickGuestForBrew(recipe: RecipeConfig, moon: MoonPhaseConfig): GuestId {
  if (recipe.id === 'star_river_heritage') return 'mist_traveler';
  if (recipe.id === 'full_moon_glazed_dew' && moon.id === 'full_moon' && Math.random() < 0.4) {
    return 'mist_traveler';
  }
  const match = GUEST_ROSTER.find((g) => g.favoriteRecipeId === recipe.id);
  return match ? match.id : 'chen_yan';
}

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/** 依 GAME_CONFIG.NODE_POOL 權重抽出不重複的 2~3 張節點卡 */
function rollNodeChoices(step: number, moon: MoonPhaseConfig): NodeConfig[] {
  const count = GAME_CONFIG.EXPEDITION.choicesPerStep;
  const eligible = GAME_CONFIG.NODE_POOL.filter((n) => step >= n.minStep);
  const pool = eligible.map((node) => {
    const isRare = node.type === 'risky_sprout' || node.type === 'ancient_tree';
    return {
      node,
      weight: Math.max(1, node.weight + (isRare ? moon.exploreRareWeightBonus : 0)),
    };
  });

  const picked: NodeConfig[] = [];
  const available = [...pool];

  while (picked.length < count && available.length > 0) {
    const totalWeight = available.reduce((sum, item) => sum + item.weight, 0);
    let r = Math.random() * totalWeight;
    let pickIndex = 0;
    for (let i = 0; i < available.length; i++) {
      r -= available[i].weight;
      if (r <= 0) {
        pickIndex = i;
        break;
      }
    }
    picked.push(available[pickIndex].node);
    available.splice(pickIndex, 1);
  }

  return picked;
}

function addLootWithSatchelLimit(
  currentLoot: Record<LeafId, number>,
  satchelLimit: number,
  additions: Partial<Record<LeafId, number>>
): { nextLoot: Record<LeafId, number>; gained: string[]; fullWarning: boolean } {
  const nextLoot: Record<LeafId, number> = { ...currentLoot };
  let spaceLeft = Math.max(0, satchelLimit - getSatchelTotal(nextLoot));
  const gained: string[] = [];
  let fullWarning = false;

  // 優先裝入稀有芽（月魄芽 -> 霧光葉 -> 星芽葉）
  const order: LeafId[] = ['moon_bud', 'mist_leaf', 'star_sprout'];
  for (const id of order) {
    const want = additions[id] || 0;
    if (want <= 0) continue;
    const take = Math.min(want, spaceLeft);
    if (take > 0) {
      nextLoot[id] += take;
      spaceLeft -= take;
      gained.push(`${GAME_CONFIG.RESOURCES[id].name} +${take}`);
    }
    if (take < want) {
      fullWarning = true;
    }
  }

  return { nextLoot, gained, fullWarning };
}

function finalizeRetreat(
  exp: ActiveExpedition,
  reason: 'stamina' | 'miasma',
  stardustMult: number
): ActiveExpedition {
  const kept: Record<LeafId, number> = {
    star_sprout: Math.ceil(exp.loot.star_sprout * GAME_CONFIG.EXPEDITION.retreatLootKeepRatio),
    mist_leaf: Math.ceil(exp.loot.mist_leaf * GAME_CONFIG.EXPEDITION.retreatLootKeepRatio),
    moon_bud: Math.ceil(exp.loot.moon_bud * GAME_CONFIG.EXPEDITION.retreatLootKeepRatio),
  };
  const floorRaw =
    GAME_CONFIG.EXPEDITION.retreatBaseStardust +
    Math.max(0, exp.step - 1) * GAME_CONFIG.EXPEDITION.retreatStardustPerStep;
  const floorDust = Math.round(floorRaw * stardustMult);

  return {
    ...exp,
    phase: 'RETREAT',
    stamina: reason === 'stamina' ? 0 : exp.stamina,
    miasma: reason === 'miasma' ? exp.miasmaMax : exp.miasma,
    retreatReason: reason,
    retreatKeptLoot: kept,
    retreatFloorStardust: floorDust,
    log: [
      ...exp.log,
      {
        step: exp.step,
        title: reason === 'miasma' ? '瘴氣過盛撤退' : '體力耗盡撤退',
        summary: `保底星塵 +${floorDust}`,
      },
    ],
  };
}

export default function App() {
  const initialLoad = useMemo(() => loadSaveFromStorage(), []);
  const [screen, setScreen] = useState<'TITLE' | 'PLAYING'>('TITLE');
  const [state, setState] = useState<GameSaveState>(initialLoad.state);
  const [hasExistingSave, setHasExistingSave] = useState(initialLoad.hasExistingSave);
  const [activeTab, setActiveTab] = useState<TabId>('yard');
  const [yardSpawnFrom, setYardSpawnFrom] = useState<'start' | 'teahouse' | 'forest'>('start');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [pointerLockWanted, setPointerLockWanted] = useState(true);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [brewingRecipe, setBrewingRecipe] = useState<RecipeConfig | null>(null);
  const [newCodexCount, setNewCodexCount] = useState(0);
  const [toast, setToast] = useState<string | null>(
    initialLoad.recovered
      ? '偵測到舊存檔格式異常，已為你重設為全新茶屋。'
      : initialLoad.migrated
        ? '舊存檔已自動升級至星芽樹版（v3），進度、器具與圖鑑完整保留。'
        : null
  );
  const [lastBrewMessage, setLastBrewMessage] = useState<BrewResultInfo | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const transitionSwapRef = useRef<number | null>(null);
  const transitionEndRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  /**
   * 地圖切換過場：淡入墨霧遮罩後卸載前一張 3D 場景，避免兩張 WebGL 場景同時佔用資源。
   */
  const navigateTo = useCallback(
    (nextTab: TabId, spawnHint?: 'start' | 'teahouse' | 'forest') => {
      if (nextTab === 'codex') setNewCodexCount(0);
      if (nextTab === activeTab && (!spawnHint || spawnHint === yardSpawnFrom)) return;

      const isMapSwap =
        nextTab === 'yard' ||
        nextTab === 'teahouse' ||
        activeTab === 'yard' ||
        activeTab === 'teahouse';

      if (transitionSwapRef.current) window.clearTimeout(transitionSwapRef.current);
      if (transitionEndRef.current) window.clearTimeout(transitionEndRef.current);

      if (!isMapSwap) {
        if (spawnHint) setYardSpawnFrom(spawnHint);
        setActiveTab(nextTab);
        return;
      }

      setIsTransitioning(true);
      transitionSwapRef.current = window.setTimeout(() => {
        if (spawnHint) setYardSpawnFrom(spawnHint);
        setActiveTab(nextTab);
        transitionEndRef.current = window.setTimeout(() => {
          setIsTransitioning(false);
        }, 180);
      }, 160);
    },
    [activeTab, yardSpawnFrom]
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (transitionSwapRef.current) window.clearTimeout(transitionSwapRef.current);
      if (transitionEndRef.current) window.clearTimeout(transitionEndRef.current);
    };
  }, []);

  // Sync audio mute state
  useEffect(() => {
    setAudioMuted(state.muted);
  }, [state.muted]);

  // Sync procedural ambient soundscape per active scene
  useEffect(() => {
    if (screen !== 'PLAYING') {
      setAmbientScene('none');
      return;
    }
    if (activeTab === 'yard') setAmbientScene('yard');
    else if (activeTab === 'teahouse') setAmbientScene('teahouse');
    else if (activeTab === 'explore') setAmbientScene('forest');
    else setAmbientScene('none');
  }, [screen, activeTab]);

  // Unlock AudioContext ambient playback on first click/key gesture
  useEffect(() => {
    const unlock = () => resumeAmbientOnGesture();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Auto-save to localStorage whenever game state updates
  const didMountRef = useRef(false);
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      if (initialLoad.hasExistingSave) return;
      persistSaveToStorage(state);
      return;
    }
    persistSaveToStorage(state);
    setHasExistingSave(true);
  }, [state, initialLoad.hasExistingSave]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === 'Escape') {
        if (brewingRecipe) setBrewingRecipe(null);
        else if (guideModalOpen) setGuideModalOpen(false);
        else if (saveModalOpen) setSaveModalOpen(false);
        return;
      }

      if (
        screen === 'TITLE' &&
        !saveModalOpen &&
        !guideModalOpen &&
        !brewingRecipe &&
        (e.key === 'Enter' || e.key === ' ')
      ) {
        e.preventDefault();
        teaAudio.tap();
        setScreen('PLAYING');
        return;
      }

      if (screen === 'PLAYING' && !saveModalOpen && !guideModalOpen && !brewingRecipe && !typing) {
        if (e.key === '1') {
          teaAudio.tap();
          navigateTo('yard', activeTab === 'teahouse' ? 'teahouse' : activeTab === 'explore' ? 'forest' : 'start');
        } else if (e.key === '2') {
          teaAudio.tap();
          navigateTo('explore');
        } else if (e.key === '3') {
          teaAudio.tap();
          navigateTo('teahouse');
        } else if (e.key === '4') {
          teaAudio.tap();
          navigateTo('skilltree');
        } else if (e.key === '5') {
          teaAudio.tap();
          navigateTo('codex');
        } else if (e.key === 'h' || e.key === 'H') {
          teaAudio.tap();
          setDockCollapsed((prev) => !prev);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, saveModalOpen, guideModalOpen, brewingRecipe, activeTab, navigateTo]);

  const moon = getCurrentMoon(state.moonIndex);

  /* ---------------- 後院操作 ---------------- */

  const handlePlant = (plotId: number) => {
    teaAudio.plant();
    setState((prev) => ({
      ...prev,
      plots: prev.plots.map((p) =>
        p.id === plotId && !p.planted ? { ...p, planted: true, growth: 0 } : p
      ),
    }));
    showToast('已種下一株星芽茶苗。');
  };

  const handleWater = (plotId: number) => {
    setState((prev) => {
      if (prev.dew < 1) return prev;
      const plot = prev.plots.find((p) => p.id === plotId);
      if (!plot || !plot.planted || plot.growth >= GAME_CONFIG.STARTING.plotGrowthRequired) return prev;
      teaAudio.water();
      return {
        ...prev,
        dew: prev.dew - 1,
        plots: prev.plots.map((p) =>
          p.id === plotId
            ? { ...p, growth: Math.min(GAME_CONFIG.STARTING.plotGrowthRequired, p.growth + 1) }
            : p
        ),
      };
    });
  };

  const handleHarvest = (plotId: number) => {
    setState((prev) => {
      const plot = prev.plots.find((p) => p.id === plotId);
      if (!plot || !plot.planted || plot.growth < GAME_CONFIG.STARTING.plotGrowthRequired) return prev;
      const curMoon = getCurrentMoon(prev.moonIndex);
      const derived = getDerivedStats(prev.upgrades, prev.equipment);
      const yieldAmt = Math.max(1, Math.round(1 * derived.harvestMultiplier)) + curMoon.yardBonusLeaf;
      const codexRes = recordLeafDiscovery(prev.codex, 'star_sprout');
      teaAudio.harvest();
      if (codexRes.addedLabel) {
        setNewCodexCount((c) => c + 1);
        showToast(`${codexRes.addedLabel} · 星芽葉 +${yieldAmt}`);
      } else {
        showToast(`採收完成：星芽葉 +${yieldAmt}`);
      }
      return {
        ...prev,
        leaves: {
          ...prev.leaves,
          star_sprout: prev.leaves.star_sprout + yieldAmt,
        },
        plots: prev.plots.map((p) =>
          p.id === plotId ? { ...p, planted: false, growth: 0 } : p
        ),
        stats: {
          ...prev.stats,
          totalHarvested: prev.stats.totalHarvested + yieldAmt,
        },
        codex: codexRes.codex,
      };
    });
  };

  const handleClaimDew = () => {
    setState((prev) => {
      if (prev.morningDewClaimed) return prev;
      const curMoon = getCurrentMoon(prev.moonIndex);
      const amt = GAME_CONFIG.STARTING.morningDewPerCycle + curMoon.dewRegenBonus;
      teaAudio.water();
      showToast(`收集院中晨露 +${amt}`);
      return {
        ...prev,
        dew: prev.dew + amt,
        morningDewClaimed: true,
      };
    });
  };

  /* ---------------- 霧林採集（5 步節點） ---------------- */

  const handleStartExpedition = () => {
    teaAudio.stepNode();
    setState((prev) => {
      const derived = getDerivedStats(prev.upgrades, prev.equipment);
      const curMoon = getCurrentMoon(prev.moonIndex);
      const exp: ActiveExpedition = {
        phase: 'EXPLORING',
        step: 1,
        stamina: derived.staminaMax,
        staminaMax: derived.staminaMax,
        miasma: 0,
        miasmaMax: derived.miasmaMax,
        satchelLimit: derived.satchelLimit,
        loot: { star_sprout: 0, mist_leaf: 0, moon_bud: 0 },
        earnedStardust: 0,
        earnedDew: 0,
        choices: rollNodeChoices(1, curMoon),
        selectedNode: null,
        lastOutcome: null,
        log: [],
      };
      return {
        ...prev,
        activeExpedition: exp,
      };
    });
  };

  const handleSelectNode = (node: NodeConfig) => {
    if (node.type === 'mist_spirit') {
      teaAudio.spirit();
      setState((prev) => {
        if (!prev.activeExpedition || prev.activeExpedition.phase !== 'EXPLORING') return prev;
        const evtRes = recordMoonEventDiscovery(prev.codex, 'spirit_lantern_omen');
        if (evtRes.addedLabel) {
          setNewCodexCount((c) => c + 1);
          showToast(evtRes.addedLabel);
        }
        return {
          ...prev,
          codex: evtRes.codex,
          activeExpedition: {
            ...prev.activeExpedition,
            phase: 'SPIRIT_CHOICE',
            selectedNode: node,
          },
        };
      });
      return;
    }

    teaAudio.stepNode();
    setState((prev) => {
      const exp = prev.activeExpedition;
      if (!exp || exp.phase !== 'EXPLORING') return prev;

      const curMoon = getCurrentMoon(prev.moonIndex);
      const derived = getDerivedStats(prev.upgrades, prev.equipment);
      const miasmaChange =
        node.miasmaDelta > 0 ? Math.round(node.miasmaDelta * curMoon.exploreMiasmaMultiplier) : node.miasmaDelta;

      const nextStamina = Math.max(0, Math.min(exp.staminaMax, exp.stamina + node.staminaDelta));
      const nextMiasma = Math.max(0, exp.miasma + miasmaChange);

      const { nextLoot, gained, fullWarning } = addLootWithSatchelLimit(exp.loot, exp.satchelLimit, node.loot);
      const dustRaw =
        randInt(node.stardustRange[0], node.stardustRange[1]) +
        (node.type === 'risky_sprout' || node.type === 'ancient_tree' ? curMoon.exploreStardustBonus : 0);
      const dustGain = dustRaw > 0 ? Math.round(dustRaw * derived.stardustMultiplier) : 0;

      const warnings: string[] = [];
      if (fullWarning) warnings.push('行囊已滿，多餘茶葉未能裝入');
      if (node.staminaDelta < 0) warnings.push(`體力 ${node.staminaDelta}`);
      if (miasmaChange > 0) warnings.push(`瘴氣 +${miasmaChange}`);

      if (node.staminaDelta > 0) gained.push(`體力 +${node.staminaDelta}`);
      if (miasmaChange < 0) gained.push(`瘴氣 ${miasmaChange}`);
      if (node.dewDelta > 0) gained.push(`晨露 +${node.dewDelta}`);
      if (dustGain > 0) gained.push(`星塵 +${dustGain}`);

      const updated: ActiveExpedition = {
        ...exp,
        stamina: nextStamina,
        miasma: nextMiasma,
        loot: nextLoot,
        earnedStardust: exp.earnedStardust + dustGain,
        earnedDew: exp.earnedDew + Math.max(0, node.dewDelta),
        selectedNode: node,
        log: [
          ...exp.log,
          {
            step: exp.step,
            title: node.title,
            summary: gained.length > 0 ? gained[0] : '平靜通過',
          },
        ],
      };

      if (nextStamina <= 0) {
        teaAudio.retreat();
        return {
          ...prev,
          activeExpedition: finalizeRetreat(updated, 'stamina', derived.stardustMultiplier),
        };
      }
      if (nextMiasma >= exp.miasmaMax) {
        teaAudio.retreat();
        return {
          ...prev,
          activeExpedition: finalizeRetreat(updated, 'miasma', derived.stardustMultiplier),
        };
      }

      return {
        ...prev,
        activeExpedition: {
          ...updated,
          phase: 'OUTCOME',
          lastOutcome: {
            title: node.title,
            text: node.outcomeText,
            gains: gained,
            warnings,
          },
        },
      };
    });
  };

  const handleSpiritChoice = (choiceId: 'offer_dew' | 'walk_past') => {
    teaAudio.spirit();
    setState((prev) => {
      const exp = prev.activeExpedition;
      if (!exp || exp.phase !== 'SPIRIT_CHOICE') return prev;
      const derived = getDerivedStats(prev.upgrades, prev.equipment);

      if (choiceId === 'offer_dew') {
        if (prev.dew < 1) return prev;
        const { nextLoot, gained, fullWarning } = addLootWithSatchelLimit(exp.loot, exp.satchelLimit, {
          moon_bud: 1,
        });
        const dustGain = Math.round(4 * derived.stardustMultiplier);
        const nextMiasma = Math.max(0, exp.miasma - 15);
        gained.push(`星塵 +${dustGain}`, '瘴氣 -15');

        return {
          ...prev,
          dew: prev.dew - 1,
          activeExpedition: {
            ...exp,
            phase: 'OUTCOME',
            miasma: nextMiasma,
            loot: nextLoot,
            earnedStardust: exp.earnedStardust + dustGain,
            lastOutcome: {
              title: '霧靈的回禮',
              text: '燈影輕輕繞了你一圈，收下晨露後，留下一枚散著銀輝的月魄芽便隱入竹林。',
              gains: gained,
              warnings: fullWarning ? ['行囊已滿，月魄芽未能收入'] : [],
            },
            log: [...exp.log, { step: exp.step, title: '燈影霧靈', summary: '獲贈月魄芽與星塵' }],
          },
        };
      }

      // Walk past: gentle random encounter
      const lucky = Math.random() < 0.6;
      if (lucky) {
        const { nextLoot, gained, fullWarning } = addLootWithSatchelLimit(exp.loot, exp.satchelLimit, {
          mist_leaf: 1,
        });
        const dustGain = Math.round(2 * derived.stardustMultiplier);
        gained.push(`星塵 +${dustGain}`);
        return {
          ...prev,
          activeExpedition: {
            ...exp,
            phase: 'OUTCOME',
            loot: nextLoot,
            earnedStardust: exp.earnedStardust + dustGain,
            lastOutcome: {
              title: '靜步相逢',
              text: '你低頭拱手緩步經過，霧靈似是滿意這份禮節，在落葉間留下一片霧光葉。',
              gains: gained,
              warnings: fullWarning ? ['行囊已滿'] : [],
            },
            log: [...exp.log, { step: exp.step, title: '燈影霧靈', summary: '靜步拾得微光' }],
          },
        };
      }

      const miasmaBump = 18;
      const nextMiasma = exp.miasma + miasmaBump;
      const updated: ActiveExpedition = {
        ...exp,
        miasma: nextMiasma,
        log: [...exp.log, { step: exp.step, title: '燈影霧靈', summary: `驚起微霧 +${miasmaBump}` }],
      };

      if (nextMiasma >= exp.miasmaMax) {
        teaAudio.retreat();
        return {
          ...prev,
          activeExpedition: finalizeRetreat(updated, 'miasma', derived.stardustMultiplier),
        };
      }

      return {
        ...prev,
        activeExpedition: {
          ...updated,
          phase: 'OUTCOME',
          lastOutcome: {
            title: '輕霧驚擾',
            text: '竹葉沙沙作響，霧靈受驚化開一團微涼瘴霧。幸好很快散去，仍可繼續前進。',
            gains: [],
            warnings: [`瘴氣 +${miasmaBump}`],
          },
        },
      };
    });
  };

  const handleContinueStep = () => {
    teaAudio.stepNode();
    setState((prev) => {
      const exp = prev.activeExpedition;
      if (!exp || exp.phase !== 'OUTCOME') return prev;
      if (exp.step >= GAME_CONFIG.EXPEDITION.totalSteps) {
        teaAudio.harvest();
        return {
          ...prev,
          activeExpedition: {
            ...exp,
            phase: 'COMPLETE',
          },
        };
      }
      const nextStep = exp.step + 1;
      const curMoon = getCurrentMoon(prev.moonIndex);
      return {
        ...prev,
        activeExpedition: {
          ...exp,
          phase: 'EXPLORING',
          step: nextStep,
          choices: rollNodeChoices(nextStep, curMoon),
          selectedNode: null,
          lastOutcome: null,
        },
      };
    });
  };

  const handleFinishExpedition = (destination: 'yard' | 'teahouse' = 'teahouse') => {
    teaAudio.moonTurn();
    setState((prev) => {
      const exp = prev.activeExpedition;
      if (!exp || (exp.phase !== 'COMPLETE' && exp.phase !== 'RETREAT')) return prev;
      const isRetreat = exp.phase === 'RETREAT';
      const lootToAdd = isRetreat && exp.retreatKeptLoot ? exp.retreatKeptLoot : exp.loot;
      const dustToAdd = isRetreat ? exp.retreatFloorStardust ?? 0 : exp.earnedStardust;

      let nextCodex = prev.codex;
      const newLabels: string[] = [];
      (['star_sprout', 'mist_leaf', 'moon_bud'] as const).forEach((id) => {
        if (lootToAdd[id] > 0) {
          const r = recordLeafDiscovery(nextCodex, id);
          nextCodex = r.codex;
          if (r.addedLabel) newLabels.push(r.addedLabel);
        }
      });
      if (newLabels.length > 0) {
        setNewCodexCount((c) => c + newLabels.length);
        showToast(newLabels[0]);
      } else {
        showToast(
          destination === 'yard'
            ? '已攜帶採集收穫回到後院。'
            : '已返屋，可於茶屋趁今夜月相沖泡茶飲並結算推進月相。'
        );
      }

      return {
        ...prev,
        leaves: {
          star_sprout: prev.leaves.star_sprout + lootToAdd.star_sprout,
          mist_leaf: prev.leaves.mist_leaf + lootToAdd.mist_leaf,
          moon_bud: prev.leaves.moon_bud + lootToAdd.moon_bud,
        },
        stardust: prev.stardust + dustToAdd,
        dew: prev.dew + exp.earnedDew,
        expeditionDoneThisCycle: true,
        activeExpedition: null,
        stats: {
          ...prev.stats,
          totalExpeditions: prev.stats.totalExpeditions + 1,
          totalRetreats: prev.stats.totalRetreats + (isRetreat ? 1 : 0),
        },
        codex: nextCodex,
      };
    });
    if (destination === 'yard') {
      navigateTo('yard', 'forest');
    } else {
      navigateTo('teahouse');
    }
  };

  /* ---------------- 茶屋：泡茶、升級與推進月相 ---------------- */

  const handleStartBrew = (recipe: RecipeConfig) => {
    if (recipe.requiresUpgrade && (state.upgrades[recipe.requiresUpgrade] || 0) < 1) return;
    for (const [key, need] of Object.entries(recipe.ingredients)) {
      const own = key === 'dew' ? state.dew : state.leaves[key as LeafId];
      if (own < (need ?? 0)) return;
    }
    teaAudio.tap();
    setBrewingRecipe(recipe);
  };

  const handleCompleteBrew = (recipe: RecipeConfig, miniResult: BrewMiniGameResult) => {
    setBrewingRecipe(null);
    const tierCfg =
      GAME_CONFIG.BREWING_MINIGAME.TIERS.find((t) => miniResult.totalScore >= t.minScore) ??
      GAME_CONFIG.BREWING_MINIGAME.TIERS[GAME_CONFIG.BREWING_MINIGAME.TIERS.length - 1];

    setState((prev) => {
      if (recipe.requiresUpgrade && (prev.upgrades[recipe.requiresUpgrade] || 0) < 1) return prev;
      for (const [key, need] of Object.entries(recipe.ingredients)) {
        const own = key === 'dew' ? prev.dew : prev.leaves[key as LeafId];
        if (own < (need ?? 0)) return prev;
      }

      const curMoon = getCurrentMoon(prev.moonIndex);
      const derived = getDerivedStats(prev.upgrades, prev.equipment);
      const isAffinity = recipe.affinityMoon === curMoon.id;
      const baseCoin =
        recipe.baseCoins *
        curMoon.teaCoinMultiplier *
        (1 + derived.teaCoinBonusPct) *
        (isAffinity ? recipe.affinityCoinMultiplier ?? 1 : 1);
      const coinGain = Math.round(baseCoin * tierCfg.multiplier);

      const dustBase = Math.round(
        recipe.baseStardust *
          curMoon.teaStardustMultiplier *
          derived.stardustMultiplier *
          (1 + derived.teaStardustBonusPct) *
          (isAffinity ? recipe.affinityStardustMultiplier ?? 1 : 1)
      );
      const bonusDust = tierCfg.bonusStardust;
      const dustGain = dustBase + bonusDust;

      const nextLeaves = { ...prev.leaves };
      let nextDew = prev.dew;
      for (const [key, need] of Object.entries(recipe.ingredients)) {
        const amt = need ?? 0;
        if (key === 'dew') nextDew -= amt;
        else nextLeaves[key as LeafId] -= amt;
      }

      const guestId = pickGuestForBrew(recipe, curMoon);
      const guestProfile = GUEST_ROSTER.find((g) => g.id === guestId) ?? GUEST_ROSTER[0];
      const beforeLine =
        guestProfile.beforeLines[Math.floor(Math.random() * guestProfile.beforeLines.length)];
      const baseAfterLine =
        guestProfile.afterLines[Math.floor(Math.random() * guestProfile.afterLines.length)];
      const afterLine = `${tierCfg.commentPrefix} ${baseAfterLine}`;

      // Guest affinity accumulation (0..3 levels)
      const prevPoints = prev.guestAffinity[guestId] || 0;
      const prevLevel = getAffinityLevel(prevPoints);
      const affinityGain =
        1 + derived.affinityGainBonus + (miniResult.totalScore >= 90 ? 1 : 0);
      const nextPoints = prevPoints + affinityGain;
      const nextLevel = getAffinityLevel(nextPoints);
      const leveledUp = nextLevel > prevLevel;
      const bondLine =
        nextLevel >= 2 && guestProfile.bondLines.length > 0
          ? guestProfile.bondLines[0]
          : undefined;

      // Record recipe crafted + guest discovered in codex
      const rSeen = pushUnique(prev.codex.seen.recipes, recipe.id);
      const rCraft = pushUnique(prev.codex.crafted.recipes, recipe.id);
      const gSeen = pushUnique(prev.codex.seen.guests, guestId);
      const gDisc = pushUnique(prev.codex.discovered.guests, guestId);

      const newItems: string[] = [];
      if (rCraft.added) newItems.push(`配方「${recipe.name}」`);
      if (gDisc.added) newItems.push(`常客「${guestProfile.name}」`);

      if (newItems.length > 0) {
        setNewCodexCount((c) => c + newItems.length);
        showToast(`新收錄・${newItems.join('、')}`);
      } else if (leveledUp) {
        showToast(
          `${guestProfile.name} 好感升至 Lv.${nextLevel}（${AFFINITY_LEVEL_LABELS[nextLevel]}）· 茶資 +${coinGain}`
        );
      } else {
        showToast(
          `${tierCfg.label}（${miniResult.totalScore}%）· 茶資 +${coinGain}${
            bonusDust > 0 ? ` · 額外星塵 +${bonusDust}` : ''
          }`
        );
      }

      teaAudio.brew();
      setLastBrewMessage({
        recipeId: recipe.id,
        teaName: recipe.name,
        guestId,
        beforeMood: guestProfile.defaultMood,
        afterMood: tierCfg.guestMood,
        beforeLine,
        afterLine,
        bondLine,
        coins: coinGain,
        stardust: dustGain,
        bonusStardust: bonusDust,
        completionScore: miniResult.totalScore,
        tierLabel: tierCfg.label,
        tierMultiplier: tierCfg.multiplier,
        affinityPoints: nextPoints,
        affinityLevel: nextLevel,
        affinityLeveledUp: leveledUp,
        timestamp: Date.now(),
      });

      return {
        ...prev,
        dew: nextDew,
        leaves: nextLeaves,
        coins: prev.coins + coinGain,
        stardust: prev.stardust + dustGain,
        stats: {
          ...prev.stats,
          totalBrewed: prev.stats.totalBrewed + 1,
        },
        guestAffinity: {
          ...prev.guestAffinity,
          [guestId]: nextPoints,
        },
        codex: {
          ...prev.codex,
          seen: {
            ...prev.codex.seen,
            recipes: rSeen.next,
            guests: gSeen.next,
          },
          crafted: {
            recipes: rCraft.next,
          },
          discovered: {
            ...prev.codex.discovered,
            guests: gDisc.next,
          },
        },
      };
    });
  };

  const handleToggleAssistMode = () => {
    teaAudio.tap();
    setState((prev) => ({ ...prev, brewAssistMode: !prev.brewAssistMode }));
  };

  const handleEquipTeapot = (id: TeapotId) => {
    teaAudio.tap();
    setState((prev) => {
      if (!prev.equipment.unlockedTeapots.includes(id)) return prev;
      const item = EQUIPMENT_CATALOG.teapots.find((t) => t.id === id);
      if (item) showToast(`已換置茶壺「${item.name}」`);
      return {
        ...prev,
        equipment: { ...prev.equipment, teapot: id },
      };
    });
  };

  const handleUnlockTeapot = (id: TeapotId) => {
    setState((prev) => {
      if (prev.equipment.unlockedTeapots.includes(id)) return prev;
      const item = EQUIPMENT_CATALOG.teapots.find((t) => t.id === id);
      if (!item || !item.unlockCurrency || !item.unlockCost) return prev;
      const bal = item.unlockCurrency === 'coins' ? prev.coins : prev.stardust;
      if (bal < item.unlockCost) return prev;
      teaAudio.upgrade();
      showToast(`已購置並擺上「${item.name}」`);
      return {
        ...prev,
        coins: item.unlockCurrency === 'coins' ? prev.coins - item.unlockCost : prev.coins,
        stardust: item.unlockCurrency === 'stardust' ? prev.stardust - item.unlockCost : prev.stardust,
        equipment: {
          ...prev.equipment,
          teapot: id,
          unlockedTeapots: [...prev.equipment.unlockedTeapots, id],
        },
      };
    });
  };

  const handleEquipIncense = (id: IncenseId) => {
    teaAudio.tap();
    setState((prev) => {
      if (!prev.equipment.unlockedIncenses.includes(id)) return prev;
      const item = EQUIPMENT_CATALOG.incenses.find((c) => c.id === id);
      if (item) showToast(`已換置香爐「${item.name}」`);
      return {
        ...prev,
        equipment: { ...prev.equipment, incense: id },
      };
    });
  };

  const handleUnlockIncense = (id: IncenseId) => {
    setState((prev) => {
      if (prev.equipment.unlockedIncenses.includes(id)) return prev;
      const item = EQUIPMENT_CATALOG.incenses.find((c) => c.id === id);
      if (!item || !item.unlockCurrency || !item.unlockCost) return prev;
      const bal = item.unlockCurrency === 'coins' ? prev.coins : prev.stardust;
      if (bal < item.unlockCost) return prev;
      teaAudio.upgrade();
      showToast(`已購置並點燃「${item.name}」`);
      return {
        ...prev,
        coins: item.unlockCurrency === 'coins' ? prev.coins - item.unlockCost : prev.coins,
        stardust: item.unlockCurrency === 'stardust' ? prev.stardust - item.unlockCost : prev.stardust,
        equipment: {
          ...prev.equipment,
          incense: id,
          unlockedIncenses: [...prev.equipment.unlockedIncenses, id],
        },
      };
    });
  };

  const handleUnlockDecoration = (id: DecorationId) => {
    setState((prev) => {
      if (prev.decorations.unlocked.includes(id)) return prev;
      const item = DECORATION_CATALOG.find((d) => d.id === id);
      if (!item) return prev;
      const bal = item.currency === 'coins' ? prev.coins : prev.stardust;
      if (bal < item.cost) return prev;
      teaAudio.upgrade();
      showToast(`已解鎖並擺放「${item.name}」（${item.sceneLabel}）`);
      return {
        ...prev,
        coins: item.currency === 'coins' ? prev.coins - item.cost : prev.coins,
        stardust: item.currency === 'stardust' ? prev.stardust - item.cost : prev.stardust,
        decorations: {
          unlocked: [...prev.decorations.unlocked, id],
          placed: [...prev.decorations.placed, id],
        },
      };
    });
  };

  const handleToggleDecoration = (id: DecorationId) => {
    teaAudio.tap();
    setState((prev) => {
      if (!prev.decorations.unlocked.includes(id)) return prev;
      const isPlaced = prev.decorations.placed.includes(id);
      const item = DECORATION_CATALOG.find((d) => d.id === id);
      if (item) {
        showToast(isPlaced ? `已收起「${item.name}」` : `已擺放「${item.name}」（${item.sceneLabel}）`);
      }
      return {
        ...prev,
        decorations: {
          ...prev.decorations,
          placed: isPlaced
            ? prev.decorations.placed.filter((x) => x !== id)
            : [...prev.decorations.placed, id],
        },
      };
    });
  };

  const handleBuyUpgrade = (upgrade: UpgradeConfig) => {
    setState((prev) => {
      const nodeCfg = SKILL_TREE_CONFIG.find((n) => n.id === upgrade.id);
      if (nodeCfg && nodeCfg.requiresAny.length > 0) {
        const prereqOk = nodeCfg.requiresAny.some((reqId) => (prev.upgrades[reqId] || 0) >= 1);
        if (!prereqOk) return prev;
      }

      const level = prev.upgrades[upgrade.id] || 0;
      if (level >= upgrade.maxLevel) return prev;
      const cost = upgrade.costs[level] ?? upgrade.costs[upgrade.costs.length - 1];
      const balance = upgrade.currency === 'coins' ? prev.coins : prev.stardust;
      if (balance < cost) return prev;

      let nextCodex = prev.codex;
      if (upgrade.id === 'ancient_recipe_book') {
        const seenR = pushUnique(nextCodex.seen.recipes, 'star_river_heritage');
        nextCodex = {
          ...nextCodex,
          seen: { ...nextCodex.seen, recipes: seenR.next },
        };
      }

      teaAudio.upgrade();
      showToast(
        level === 0
          ? `星芽綻放！「${upgrade.name}」已長出新葉`
          : `已培育「${upgrade.name}」至 Lv.${level + 1}`
      );
      return {
        ...prev,
        coins: upgrade.currency === 'coins' ? prev.coins - cost : prev.coins,
        stardust: upgrade.currency === 'stardust' ? prev.stardust - cost : prev.stardust,
        upgrades: {
          ...prev.upgrades,
          [upgrade.id]: level + 1,
        },
        codex: nextCodex,
      };
    });
  };

  const handleAdvanceMoonCycle = () => {
    teaAudio.moonTurn();
    setState((prev) => {
      const nextMoonIndex = (prev.moonIndex + 1) % GAME_CONFIG.MOON_PHASES.length;
      const nextMoon = getCurrentMoon(nextMoonIndex);
      const evtRes = recordMoonEventDiscovery(prev.codex, MOON_PHASE_TO_EVENT_ID[nextMoon.id]);
      const grewPlots = prev.plots.map((p) =>
        p.planted
          ? { ...p, growth: Math.min(GAME_CONFIG.STARTING.plotGrowthRequired, p.growth + 1) }
          : p
      );
      if (evtRes.addedLabel) {
        setNewCodexCount((c) => c + 1);
        showToast(`${evtRes.addedLabel} · 第 ${prev.day + 1} 天「${nextMoon.name}」`);
      } else {
        showToast(`月轉「${nextMoon.name}」· 第 ${prev.day + 1} 天開始，後院茶苗已悄然生長`);
      }
      return {
        ...prev,
        day: prev.day + 1,
        moonIndex: nextMoonIndex,
        plots: grewPlots,
        morningDewClaimed: false,
        expeditionDoneThisCycle: false,
        codex: evtRes.codex,
      };
    });
  };

  /* ---------------- 存檔操作 ---------------- */

  const handleImportSave = (imported: GameSaveState) => {
    setState(imported);
    persistSaveToStorage(imported);
    setHasExistingSave(true);
    setLastBrewMessage(null);
    showToast('已匯入存檔並套用最新進度。');
  };

  const handleResetSave = () => {
    clearSaveStorage();
    const fresh = createInitialState();
    setState(fresh);
    persistSaveToStorage(fresh);
    setHasExistingSave(false);
    setLastBrewMessage(null);
    setActiveTab('yard');
    showToast('存檔已重置，茶屋從第一天重新啟燈。');
  };

  if (screen === 'TITLE') {
    return (
      <>
        <TitleScreen
          hasExistingSave={
            hasExistingSave &&
            (state.day > 1 || state.stats.totalBrewed > 0 || state.stats.totalExpeditions > 0)
          }
          day={state.day}
          moonPhase={moon.id}
          moonName={moon.name}
          onStart={() => {
            teaAudio.tap();
            setScreen('PLAYING');
          }}
          onOpenGuide={() => {
            teaAudio.tap();
            setGuideModalOpen(true);
          }}
        />
        {guideModalOpen && (
          <GuideModal
            muted={state.muted}
            onToggleMute={() => setState((prev) => ({ ...prev, muted: !prev.muted }))}
            assistMode={state.brewAssistMode}
            onToggleAssist={handleToggleAssistMode}
            onOpenSave={() => {
              setGuideModalOpen(false);
              setSaveModalOpen(true);
            }}
            onClose={() => setGuideModalOpen(false)}
          />
        )}
        {saveModalOpen && (
          <SaveModal
            state={state}
            onClose={() => setSaveModalOpen(false)}
            onImport={handleImportSave}
            onReset={handleResetSave}
          />
        )}
      </>
    );
  }

  const miasmaRatio = state.activeExpedition
    ? state.activeExpedition.miasma / Math.max(1, state.activeExpedition.miasmaMax)
    : 0;

  const is3DView = activeTab === 'yard' || activeTab === 'teahouse';
  const modalOpen = Boolean(brewingRecipe || saveModalOpen || guideModalOpen);

  const navItems: Array<{ id: TabId; label: string; keyHint: string }> = [
    { id: 'yard', label: '後院', keyHint: '1' },
    {
      id: 'explore',
      label: state.activeExpedition ? '霧林・探索中' : '霧林',
      keyHint: '2',
    },
    {
      id: 'teahouse',
      label: state.expeditionDoneThisCycle ? '茶屋・待結算' : '茶屋',
      keyHint: '3',
    },
    { id: 'skilltree', label: '星芽樹', keyHint: '4' },
    {
      id: 'codex',
      label: newCodexCount > 0 ? `圖鑑・新${newCodexCount}` : '圖鑑',
      keyHint: '5',
    },
  ];

  return (
    <div className="relative min-h-screen w-full flex flex-col bg-[#0b1319]">
      {!is3DView && (
        <PageBackdrop tab={activeTab} moonPhase={moon.id} miasmaRatio={miasmaRatio} />
      )}
      {/* Persistent Top Status Header (no backdrop-blur over WebGL) */}
      <header
        className={`sticky top-0 z-30 border-b border-[#22333b] ${
          is3DView ? 'bg-[#0d1418]/96' : 'bg-[#0d1418]/92 backdrop-blur-sm'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand & Day */}
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => {
                teaAudio.tap();
                setScreen('TITLE');
              }}
              className="font-display text-xl font-semibold tracking-[0.14em] text-[#f3eddf] hover:text-[#ebd296] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              星芽茶屋
            </button>
            <span aria-hidden="true" className="text-[#3f555d] hidden sm:inline">·</span>
            <span className="text-xs text-[#9cb0b5] tabular-nums whitespace-nowrap hidden sm:inline">
              第 {state.day} 天
            </span>
          </div>

          {/* Center Moon Phase display */}
          <div className="hidden lg:flex items-center gap-2.5 text-xs min-w-0">
            <MoonIcon phase={moon.id} size={22} className="shrink-0" />
            <span className="text-[#ebd296] font-medium whitespace-nowrap">{moon.name}</span>
            <span aria-hidden="true" className="text-[#3f555d]">·</span>
            <span className="text-[#a5b5ba] truncate">{moon.effectSummary}</span>
          </div>

          {/* Right Resources & Utilities */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="flex items-center gap-3 text-xs sm:text-sm tabular-nums">
              <span className="inline-flex items-center gap-1 text-[#ebd296]" title="茶資">
                <ResourceIcon id="coins" size={16} />
                {state.coins}
              </span>
              <span className="inline-flex items-center gap-1 text-[#a6e3c9]" title="星塵">
                <ResourceIcon id="stardust" size={16} />
                {state.stardust}
              </span>
              <span className="inline-flex items-center gap-1 text-[#89cbda]" title="晨露">
                <ResourceIcon id="dew" size={16} />
                {state.dew}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                teaAudio.tap();
                setGuideModalOpen(true);
              }}
              className="h-9 w-9 rounded-lg flex items-center justify-center text-[#9cb0b5] hover:text-[#f3eddf] hover:bg-[#19262d] transition-colors cursor-pointer shrink-0"
              aria-label="說明與設定"
              title="說明與設定"
            >
              <BookOpen size={17} />
            </button>

            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, muted: !prev.muted }))}
              className="h-9 w-9 rounded-lg flex items-center justify-center text-[#9cb0b5] hover:text-[#f3eddf] hover:bg-[#19262d] transition-colors cursor-pointer shrink-0"
              aria-label={state.muted ? '開啟音效' : '靜音'}
              title={state.muted ? '開啟音效' : '靜音'}
            >
              {state.muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>

            <button
              type="button"
              onClick={() => {
                teaAudio.tap();
                setSaveModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18242b] border border-[#2c4048] text-xs text-[#dce4e5] hover:border-[#6fb5a6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save size={14} />
              <span className="hidden sm:inline">存檔管理</span>
            </button>
          </div>
        </div>

        {/* Mobile/Tablet compact moon bar */}
        <div className="lg:hidden border-t border-[#1c2b32] px-4 py-1.5 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <MoonIcon phase={moon.id} size={16} className="shrink-0" />
            <span className="text-[#ebd296] font-medium whitespace-nowrap">
              第 {state.day} 天 · {moon.name}
            </span>
          </div>
          <span className="text-[#9cb0b5] truncate">{moon.effectSummary}</span>
        </div>
      </header>

      {/* Main Content Workspace: full-bleed for FPS 3D scenes, centered container for 2D pages */}
      {is3DView ? (
        <main className="relative z-10 flex-1 w-full">
          {activeTab === 'yard' && (
            <Yard3DScene
              state={state}
              moon={moon}
              spawnFrom={yardSpawnFrom}
              inputPaused={modalOpen}
              dockCollapsed={dockCollapsed}
              pointerLockWanted={pointerLockWanted}
              onPointerLockWantedChange={setPointerLockWanted}
              onPlant={handlePlant}
              onWater={handleWater}
              onHarvest={handleHarvest}
              onClaimDew={handleClaimDew}
              onEnterTeaHouse={() => {
                teaAudio.tap();
                navigateTo('teahouse');
              }}
              onEnterMistForest={() => {
                teaAudio.tap();
                navigateTo('explore');
              }}
            />
          )}

          {activeTab === 'teahouse' && (
            <TeaHouse3DScene
              state={state}
              moon={moon}
              lastBrewMessage={lastBrewMessage}
              inputPaused={modalOpen}
              dockCollapsed={dockCollapsed}
              pointerLockWanted={pointerLockWanted}
              onPointerLockWantedChange={setPointerLockWanted}
              onStartBrew={handleStartBrew}
              onEquipTeapot={handleEquipTeapot}
              onUnlockTeapot={handleUnlockTeapot}
              onEquipIncense={handleEquipIncense}
              onUnlockIncense={handleUnlockIncense}
              onUnlockDecoration={handleUnlockDecoration}
              onToggleDecoration={handleToggleDecoration}
              onEnterYard={() => {
                teaAudio.tap();
                navigateTo('yard', 'teahouse');
              }}
              onGoSkillTree={() => {
                teaAudio.tap();
                navigateTo('skilltree');
              }}
              onAdvanceMoonCycle={handleAdvanceMoonCycle}
              onDismissBrewBanner={() => setLastBrewMessage(null)}
            />
          )}
        </main>
      ) : (
        <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-28">
          {activeTab === 'explore' && (
            <ExploreView
              state={state}
              moon={moon}
              onStartExpedition={handleStartExpedition}
              onSelectNode={handleSelectNode}
              onSpiritChoice={handleSpiritChoice}
              onContinueStep={handleContinueStep}
              onFinishExpedition={handleFinishExpedition}
              onGoYard={() => {
                teaAudio.tap();
                navigateTo('yard', 'forest');
              }}
              onGoTeaHouse={() => {
                teaAudio.tap();
                navigateTo('teahouse');
              }}
              onSettleNow={handleAdvanceMoonCycle}
            />
          )}

          {activeTab === 'skilltree' && (
            <SkillTreeView state={state} onBuyUpgrade={handleBuyUpgrade} />
          )}

          {activeTab === 'codex' && <CodexView state={state} />}
        </main>
      )}

      {/* Collapsible Bottom Navigation Dock (no backdrop-filter over WebGL) */}
      <nav
        aria-label="茶屋地圖與分頁導覽"
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 max-w-[96vw]"
      >
        {dockCollapsed ? (
          <button
            type="button"
            onClick={() => {
              teaAudio.tap();
              setDockCollapsed(false);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0d161b]/95 border border-[#2f4952] text-xs text-[#dce5e7] hover:border-[#d9b46a] hover:text-[#f3eddf] shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-colors cursor-pointer whitespace-nowrap"
            title="展開導覽列（快捷鍵 H）"
          >
            <ChevronUp size={14} className="text-[#d9b46a]" />
            <span className="font-display tracking-wider">導覽</span>
            <span className="text-[10px] text-[#6d858d] tabular-nums">H</span>
          </button>
        ) : (
          <div className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-[#0d161b]/95 border border-[#2b434c] shadow-[0_10px_28px_rgba(0,0,0,0.5)] overflow-x-auto max-w-[96vw]">
            {navItems.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    teaAudio.tap();
                    navigateTo(
                      tab.id,
                      tab.id === 'yard'
                        ? activeTab === 'teahouse'
                          ? 'teahouse'
                          : activeTab === 'explore'
                            ? 'forest'
                            : 'start'
                        : undefined
                    );
                  }}
                  className={`relative px-3 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#21353d] text-[#f6e3b4] border border-[#b99552]/70'
                      : tab.id === 'codex' && newCodexCount > 0
                        ? 'text-[#f0d79a] hover:bg-[#192830] border border-transparent'
                        : 'text-[#9ab0b6] hover:text-[#f3eddf] hover:bg-[#16252c] border border-transparent'
                  }`}
                >
                  <span className="font-display tracking-wide">{tab.label}</span>
                  <span className="text-[10px] text-[#5e777f] tabular-nums hidden sm:inline">
                    {tab.keyHint}
                  </span>
                </button>
              );
            })}
            <span className="w-[1px] h-5 bg-[#243840] mx-0.5 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => {
                teaAudio.tap();
                setDockCollapsed(true);
              }}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-[#7e959c] hover:text-[#f3eddf] hover:bg-[#192830] transition-colors shrink-0 cursor-pointer"
              aria-label="收合導覽列"
              title="收合導覽列（快捷鍵 H）"
            >
              <ChevronDown size={15} />
            </button>
          </div>
        )}
      </nav>

      {/* Smooth Ink-Mist Map Switch Curtain */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-40 pointer-events-none transition-opacity duration-200 flex items-center justify-center ${
          isTransitioning ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 70% 60% at 50% 50%, #15252b 0%, #091115 100%)',
        }}
      >
        <span className="font-display text-sm tracking-[0.28em] text-[#d9b46a]/80">
          月影流轉…
        </span>
      </div>

      {/* Brewing Mini-Game Modal */}
      {brewingRecipe && (
        <BrewMiniGameModal
          recipe={brewingRecipe}
          assistMode={state.brewAssistMode}
          onToggleAssist={handleToggleAssistMode}
          tempWidthBonus={getDerivedStats(state.upgrades, state.equipment).tempWidthBonus}
          onComplete={(result) => handleCompleteBrew(brewingRecipe, result)}
          onCancel={() => setBrewingRecipe(null)}
        />
      )}

      {/* Transient Toast Banner */}
      {toast && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-40 px-5 py-2.5 rounded-lg bg-[#19282f] border border-[#3d615c] text-xs sm:text-sm text-[#eef3ef] shadow-lg pointer-events-none animate-soft-in whitespace-nowrap max-w-[92vw] truncate ${
            dockCollapsed ? 'bottom-14' : 'bottom-20'
          }`}
        >
          {toast}
        </div>
      )}

      {/* Save Manager Modal */}
      {saveModalOpen && (
        <SaveModal
          state={state}
          onClose={() => setSaveModalOpen(false)}
          onImport={handleImportSave}
          onReset={handleResetSave}
        />
      )}

      {/* Guide & Settings Modal */}
      {guideModalOpen && (
        <GuideModal
          muted={state.muted}
          onToggleMute={() => setState((prev) => ({ ...prev, muted: !prev.muted }))}
          assistMode={state.brewAssistMode}
          onToggleAssist={handleToggleAssistMode}
          onOpenSave={() => {
            setGuideModalOpen(false);
            setSaveModalOpen(true);
          }}
          onClose={() => setGuideModalOpen(false)}
        />
      )}
    </div>
  );
}
